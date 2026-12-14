-- Textes personnels (14/12/2026, demande de Fabien)
-- Un élève qui ajoute ses propres mots (case « Écrire des textes avec ces mots », cochée par défaut) reçoit un texte
-- court dès que les mots sont prêts (au plus un par jour, heure de Paris) puis un texte long le dimanche suivant,
-- écrits pour lui seul (texts.owner_id), à son niveau, centrés sur ces mots et complétés par ceux de ses classes.
-- Les listes de classe donnent toujours des textes (la case de l'espace professeur est retirée).
-- La pause générale des textes (admin) arrête aussi les textes personnels.

alter table public.texts alter column group_id drop not null;
alter table public.texts add column if not exists owner_id uuid references public.profiles (id) on delete cascade;
alter table public.texts drop constraint if exists texts_group_or_owner;
alter table public.texts add constraint texts_group_or_owner check ((group_id is null) <> (owner_id is null));
create index if not exists texts_owner_idx on public.texts (owner_id, created_at desc) where owner_id is not null;

-- l'élève lit et peut supprimer ses textes personnels
drop policy if exists texts_select on public.texts;
create policy texts_select on public.texts for select to authenticated using (
  owner_id = auth.uid()
  or (group_id is not null and (public.is_member(group_id) or public.is_teacher_of(group_id)))
);
drop policy if exists texts_delete on public.texts;
create policy texts_delete on public.texts for delete to authenticated using (
  owner_id = auth.uid()
  or (group_id is not null and public.is_teacher_of(group_id))
);

-- les listes de classe existantes comptent toutes (la case n'existe plus côté professeur)
update public.lists set texts = true where group_id is not null and not texts;

-- nouveaux mots personnels depuis le dernier texte personnel du même type
create or replace function private.new_personal_words_since_text(p_owner uuid, p_kind text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.lists l
    where l.owner_id = p_owner and l.texts
      and l.created_at > now() - interval '7 days'
      and l.created_at > coalesce((select max(t.created_at) from public.texts t
                                   where t.owner_id = p_owner and t.kind = p_kind), '-infinity'::timestamptz)
  );
$$;

-- niveau d'un élève, pour le worker (seul service_role peut l'appeler)
create or replace function public.user_level_of(p_user uuid)
returns text language sql stable security definer set search_path = public as $$
  select private.user_level(p_user);
$$;
revoke execute on function public.user_level_of(uuid) from public, anon, authenticated;
grant execute on function public.user_level_of(uuid) to service_role;

-- garde-fou unique (déclencheur sur public.jobs)
create or replace function private.skip_paused_texts()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_owner text; v_reason text;
begin
  if new.type <> 'text' then return new; end if;
  v_reason := coalesce(new.payload ->> 'reason', '');
  v_owner := new.payload ->> 'owner_id';
  if v_owner is not null then
    -- texte personnel
    if v_reason in ('schedule', 'new_list') and public.texts_paused() then return null; end if;
    if v_reason = 'new_list' and (
      exists (select 1 from public.texts t where t.owner_id = v_owner::uuid and t.kind = 'short'
              and (t.created_at at time zone 'Europe/Paris')::date = (now() at time zone 'Europe/Paris')::date)
      or exists (select 1 from public.jobs j where j.type in ('text', 'proofread', 'translate')
                 and j.status in ('pending', 'running', 'batched') and j.payload ->> 'owner_id' = v_owner)
    ) then
      return null; -- un texte court par jour : les mots suivants iront dans le texte long du dimanche
    end if;
    if v_reason = 'schedule' and not private.new_personal_words_since_text(v_owner::uuid,
         case when new.payload ->> 'kind' = 'long' then 'long' else 'short' end) then
      return null;
    end if;
    return new;
  end if;
  -- texte de classe
  if v_reason in ('schedule', 'new_list')
     and not public.auto_texts_on((new.payload ->> 'group_id')::uuid) then
    return null;
  end if;
  if v_reason = 'schedule'
     and not private.new_words_since_text((new.payload ->> 'group_id')::uuid,
                                          case when new.payload ->> 'kind' = 'long' then 'long' else 'short' end) then
    return null;
  end if;
  return new;
end;
$$;

-- programmation : classes (jeudi court, dimanche long) et, le dimanche, textes longs personnels
create or replace function public.schedule_texts(p_kind text)
returns int
language plpgsql security definer set search_path = public as $$
declare v_count int := 0; r record;
begin
  for r in
    select g.id from public.groups g
    where not g.archived and g.texts_enabled
      and exists (select 1 from public.group_members m where m.group_id = g.id)
      and (select count(distinct li.lexeme_id) from public.lists ls join public.list_items li on li.list_id = ls.id
           join public.lexemes lx on lx.id = li.lexeme_id where ls.group_id = g.id and lx.status = 'ready') >= 8
      and private.new_words_since_text(g.id, case when p_kind = 'long' then 'long' else 'short' end)
  loop
    if not exists (select 1 from public.jobs where type in ('text', 'proofread', 'translate') and status in ('pending', 'running', 'batched')
                   and payload ->> 'group_id' = r.id::text and not coalesce((payload ->> 'existing')::boolean, false)) then
      insert into public.jobs (type, payload)
      values ('text', jsonb_build_object('group_id', r.id, 'kind', p_kind, 'reason', 'schedule'));
      v_count := v_count + 1;
    end if;
  end loop;

  if p_kind = 'long' and not public.texts_paused() then
    for r in
      select distinct l.owner_id as id from public.lists l
      where l.owner_id is not null and l.texts and l.created_at > now() - interval '7 days'
        and private.new_personal_words_since_text(l.owner_id, 'long')
    loop
      if not exists (select 1 from public.jobs where type in ('text', 'proofread', 'translate') and status in ('pending', 'running', 'batched')
                     and payload ->> 'owner_id' = r.id::text) then
        insert into public.jobs (type, payload)
        values ('text', jsonb_build_object('owner_id', r.id, 'kind', 'long', 'reason', 'schedule'));
        v_count := v_count + 1;
      end if;
    end loop;
  end if;
  return v_count;
end;
$$;
revoke execute on function private.new_personal_words_since_text(uuid, text) from public, anon, authenticated;
revoke execute on function public.schedule_texts(text) from public, anon, authenticated;

create or replace function public.submit_list(p_group uuid, p_title text, p_date date, p_items jsonb, p_fast boolean default false,
                                          p_texts boolean default true)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_list uuid;
  v_item jsonb;
  v_key text;
  v_lex uuid;
  v_pos int := 0;
  v_level text;
  v_pending uuid[];
  v_recent int;
  v_mode text;
  i int;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if not public.has_access() then raise exception 'no_class'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'empty_list'; end if;
  if jsonb_array_length(p_items) > 200 then raise exception 'too_many_words'; end if;
  v_mode := case when coalesce(p_fast, false) and public.is_staff() then 'sync' else 'batch' end;

  if p_group is not null then
    if not public.is_teacher_of(p_group) then raise exception 'forbidden'; end if;
    select level into v_level from public.groups where id = p_group;
    insert into public.lists (group_id, title, lesson_date, created_by, texts)
    values (p_group, trim(p_title), coalesce(p_date, current_date), auth.uid(), true) returning id into v_list;
  else
    -- garde-fou de coût : 300 nouveaux mots personnels par semaine et par élève
    select count(*) into v_recent
    from public.list_items li join public.lists l on l.id = li.list_id
    where l.owner_id = auth.uid() and l.created_at > now() - interval '7 days';
    if v_recent + jsonb_array_length(p_items) > 300 and not public.is_staff() then
      raise exception 'weekly_limit';
    end if;
    v_level := private.user_level(auth.uid());
    insert into public.lists (owner_id, title, lesson_date, created_by, texts)
    values (auth.uid(), trim(p_title), coalesce(p_date, current_date), auth.uid(), coalesce(p_texts, true)) returning id into v_list;
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_key := public.normalize_key(v_item ->> 'input');
    continue when v_key = '' or length(v_key) > 200;
    insert into public.lexemes (key, input, hint)
    values (v_key, trim(v_item ->> 'input'), nullif(trim(coalesce(v_item ->> 'hint', '')), ''))
    on conflict (key) do update set
      hint = coalesce(public.lexemes.hint, excluded.hint),
      status = case when public.lexemes.status = 'error' then 'pending' else public.lexemes.status end,
      updated_at = now()
    returning id into v_lex;
    insert into public.list_items (list_id, lexeme_id, position) values (v_list, v_lex, v_pos)
    on conflict do nothing;
    v_pos := v_pos + 1;
  end loop;

  -- mots à traiter par l'IA, par paquets de 4
  select array_agg(l.id order by li.position) into v_pending
  from public.list_items li join public.lexemes l on l.id = li.lexeme_id
  where li.list_id = v_list and l.status = 'pending'
    and not exists (
      select 1 from public.jobs j
      where j.type = 'enrich' and j.status in ('pending', 'running', 'batched')
        and j.payload -> 'lexeme_ids' ? l.id::text
    );
  if v_pending is not null then
    i := 1;
    while i <= array_length(v_pending, 1) loop
      insert into public.jobs (type, mode, payload) values ('enrich', v_mode, jsonb_build_object(
        'lexeme_ids', to_jsonb(v_pending[i:least(i + 3, array_length(v_pending, 1))]),
        'list_id', v_list,
        'level', coalesce(v_level, 'B1')
      ));
      i := i + 4;
    end loop;
  else
    -- tous les mots existaient déjà : on peut directement proposer un texte
    if p_group is not null then
      insert into public.jobs (type, mode, payload)
      values ('text', v_mode, jsonb_build_object('group_id', p_group, 'kind', 'short', 'reason', 'new_list', 'list_id', v_list));
    elsif coalesce(p_texts, true) then
      -- mots personnels déjà connus du dictionnaire : texte personnel tout de suite (au plus un par jour, voir le déclencheur)
      insert into public.jobs (type, mode, payload)
      values ('text', v_mode, jsonb_build_object('owner_id', auth.uid(), 'kind', 'short', 'reason', 'new_list', 'list_id', v_list));
    end if;
  end if;
  -- mots déjà prêts dont la phrase d'exemple n'est pas du palier de cette liste : phrase de l'autre palier
  perform private.queue_examples(v_mode);
  return v_list;
end;
$$;

revoke execute on function public.submit_list(uuid, text, date, jsonb, boolean, boolean) from public, anon;
grant execute on function public.submit_list(uuid, text, date, jsonb, boolean, boolean) to authenticated, service_role;
