-- Vérification des textes avant publication (26/12/2026, demande de Fabien)
-- Un texte n'est traduit, lu et publié qu'une fois validé par la chaîne de vérification du worker (_shared/textqa.js).
-- S'il garde des fautes après réécriture, il est retenu (status « held », raison et détail dans texts.qa) : invisible
-- pour les élèves, listé dans l'onglet Τάξεις de l'admin, qui reçoit aussi une notification.

alter table public.texts add column if not exists qa jsonb;
alter table public.texts drop constraint if exists texts_status_check;
alter table public.texts add constraint texts_status_check check (status in ('translating', 'ready', 'error', 'held'));
alter table public.notif_log drop constraint if exists notif_log_kind_check;
alter table public.notif_log add constraint notif_log_kind_check check (kind in ('daily', 'words', 'texts', 'test', 'held'));

-- textes à examiner : retenus, en échec, ou en ligne avec une revérification non concluante
create or replace function public.admin_held_texts()
returns table (id uuid, title text, kind text, status text, group_name text, created_at timestamptz, qa jsonb, paragraphs jsonb)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return query
    select t.id, t.title, t.kind, t.status, g.name, t.created_at, t.qa,
           (select jsonb_agg(p.value -> 'gr' order by p.ord) from jsonb_array_elements(t.paragraphs) with ordinality as p(value, ord))
    from public.texts t left join public.groups g on g.id = t.group_id
    where t.status in ('held', 'error') or t.qa is not null
    order by t.created_at desc;
end;
$$;
revoke execute on function public.admin_held_texts() from public, anon;
grant execute on function public.admin_held_texts() to authenticated;

-- recheck : repasse par toute la vérification ; publish : publié tel quel (traduit d'abord) ; delete : supprimé
create or replace function public.admin_text_action(p_text uuid, p_action text)
returns void language plpgsql security definer set search_path = public as $$
declare t public.texts; v_scope jsonb;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select * into t from public.texts where id = p_text for update;
  if t.id is null then return; end if;
  v_scope := case when t.group_id is not null then jsonb_build_object('group_id', t.group_id) else jsonb_build_object('owner_id', t.owner_id) end
             || jsonb_build_object('text_id', t.id);
  if p_action = 'delete' then
    delete from public.texts where id = t.id;
  elsif exists (select 1 from public.jobs j where j.type in ('text', 'proofread', 'translate')
                and j.status in ('pending', 'running', 'batched') and j.payload ->> 'text_id' = t.id::text) then
    return; -- déjà en cours (double appui)
  elsif p_action = 'recheck' then
    if t.status = 'ready' then
      update public.texts set qa = null where id = t.id;
      insert into public.jobs (type, mode, payload) values ('proofread', 'batch', v_scope || '{"round": 1, "existing": true}');
    else
      update public.texts set qa = null, status = 'translating' where id = t.id;
      insert into public.jobs (type, mode, payload) values ('proofread', 'batch', v_scope || '{"round": 1, "rewritten": true}');
    end if;
  elsif p_action = 'publish' then
    if t.status = 'ready' then
      update public.texts set qa = null where id = t.id;
    else
      update public.texts set qa = null, status = 'translating' where id = t.id;
      insert into public.jobs (type, mode, payload) values
        ('translate', 'batch', v_scope || '{"langs": ["en", "fr", "de", "es"]}'),
        ('translate', 'batch', v_scope || '{"langs": ["it", "ru", "pl", "tr"]}');
    end if;
  else
    raise exception 'unknown action';
  end if;
end;
$$;
revoke execute on function public.admin_text_action(uuid, text) from public, anon;
grant execute on function public.admin_text_action(uuid, text) to authenticated;
