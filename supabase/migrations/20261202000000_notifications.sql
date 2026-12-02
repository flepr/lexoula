-- Λεξούλα — notifications (décision du 02/12/2026) : rappel quotidien, nouveaux mots du cours, nouveaux textes.
--  * public.push_subs : un abonnement Web Push par appareil (adresse fournie par le navigateur, clés de chiffrement).
--    L'appli l'enregistre par save_push_sub() ; l'élève voit et supprime les siens.
--  * Les préférences sont dans profiles.settings.notif : { on, time "17:00", tz, words, texts, since }.
--  * public.notif_log : un envoi par (élève, type, référence) — date locale pour le rappel, liste ou texte sinon ;
--    sert à ne jamais envoyer deux fois la même chose et à espacer les rappels.
--  * Clés VAPID : créées une seule fois par la fonction « notify » et gardées dans private.secrets (aucune action
--    manuelle, aucune échéance) ; la clé publique est lisible par l'appli (vapid_public_key()).
--  * public.kick_notify(), toutes les 5 minutes par pg_cron, réveille la fonction « notify ».

create table if not exists public.push_subs (
  endpoint text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  p256dh text not null,
  auth text not null,
  ua text,
  created_at timestamptz not null default now(),
  last_ok_at timestamptz,
  fails int not null default 0
);
create index if not exists push_subs_user_idx on public.push_subs (user_id);

alter table public.push_subs enable row level security;
drop policy if exists push_subs_read on public.push_subs;
create policy push_subs_read on public.push_subs for select to authenticated using (user_id = auth.uid());
drop policy if exists push_subs_delete on public.push_subs;
create policy push_subs_delete on public.push_subs for delete to authenticated using (user_id = auth.uid());
grant all on public.push_subs to service_role;
grant select, delete on public.push_subs to authenticated;

-- un appareil peut changer de compte : l'abonnement suit le dernier compte connecté
create or replace function public.save_push_sub(p_endpoint text, p_p256dh text, p_auth text, p_ua text default null)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if p_endpoint !~ '^https://' or length(p_endpoint) > 2000 then raise exception 'bad endpoint'; end if;
  insert into public.push_subs (endpoint, user_id, p256dh, auth, ua)
  values (p_endpoint, auth.uid(), p_p256dh, p_auth, left(p_ua, 300))
  on conflict (endpoint) do update
    set user_id = auth.uid(), p256dh = excluded.p256dh, auth = excluded.auth, ua = excluded.ua, fails = 0;
end;
$$;
revoke execute on function public.save_push_sub(text, text, text, text) from public, anon;
grant execute on function public.save_push_sub(text, text, text, text) to authenticated;

create table if not exists public.notif_log (
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('daily', 'words', 'texts', 'test')),
  ref text not null,
  sent_at timestamptz not null default now(),
  result text,
  primary key (user_id, kind, ref)
);
create index if not exists notif_log_sent_idx on public.notif_log (sent_at);
alter table public.notif_log enable row level security;
grant all on public.notif_log to service_role;

-- ───────────────────────────── clés VAPID
create or replace function public.vapid_public_key()
returns text
language sql stable security definer set search_path = public, private as $$
  select value from private.secrets where name = 'vapid_public';
$$;
grant execute on function public.vapid_public_key() to anon, authenticated;

create or replace function public.notify_vapid()
returns jsonb
language sql stable security definer set search_path = public, private as $$
  select jsonb_build_object(
    'publicKey', (select value from private.secrets where name = 'vapid_public'),
    'privateJwk', (select value from private.secrets where name = 'vapid_private'));
$$;

-- première fois seulement : si deux réveils se croisent, le premier gagne et les deux repartent avec les mêmes clés
create or replace function public.notify_set_vapid(p_public text, p_private text)
returns jsonb
language plpgsql security definer set search_path = public, private as $$
begin
  if not exists (select 1 from private.secrets where name = 'vapid_public') then
    insert into private.secrets (name, value) values ('vapid_public', p_public), ('vapid_private', p_private)
    on conflict (name) do nothing;
  end if;
  return public.notify_vapid();
end;
$$;
revoke execute on function public.notify_vapid(), public.notify_set_vapid(text, text) from public, anon, authenticated;
grant execute on function public.notify_vapid(), public.notify_set_vapid(text, text) to service_role;

-- ───────────────────────────── réveil toutes les 5 minutes (seulement s'il y a au moins un abonnement)
create or replace function public.kick_notify()
returns void
language plpgsql security definer set search_path = public, private, extensions as $$
declare v_secret text;
begin
  if not exists (select 1 from public.push_subs) then return; end if;
  select value into v_secret from private.secrets where name = 'cron_secret';
  perform net.http_post(
    url := 'https://bffjndnxeynyoseryfzs.supabase.co/functions/v1/notify',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', v_secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 5000
  );
end;
$$;
revoke execute on function public.kick_notify() from public, anon, authenticated;

select cron.unschedule('lexoula-notify') where exists (select 1 from cron.job where jobname = 'lexoula-notify');
select cron.schedule('lexoula-notify', '*/5 * * * *', $$ select public.kick_notify(); $$);

-- journal : 90 jours suffisent (l'espacement regarde 14 jours en arrière)
select cron.unschedule('lexoula-notify-cleanup') where exists (select 1 from cron.job where jobname = 'lexoula-notify-cleanup');
select cron.schedule('lexoula-notify-cleanup', '40 3 * * *', $$ delete from public.notif_log where sent_at < now() - interval '90 days'; $$);
