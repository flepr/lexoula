-- Option « Écrire des textes avec ces mots » à l'import d'une liste (14/12/2026, demande de Fabien)
-- Cochée par défaut. Cochée : texte court dès que les mots sont prêts, puis texte long le dimanche suivant, tous deux
-- centrés sur ces mots (le worker prend comme « mots récents » ceux des listes arrivées depuis le dernier texte du
-- même type). Décochée : la liste ne déclenche aucun texte et ne compte pas comme « nouveaux mots » pour les textes
-- programmés ; ses mots restent dans le vivier des textes suivants.

alter table public.lists add column if not exists texts boolean not null default true;

-- seules les listes « avec textes » comptent comme nouveaux mots
create or replace function private.new_words_since_text(p_group uuid, p_kind text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.lists l
    where l.group_id = p_group and l.texts
      and l.created_at > coalesce((select max(t.created_at) from public.texts t
                                   where t.group_id = p_group and t.kind = p_kind), '-infinity'::timestamptz)
  );
$$;

-- nouvelle signature (p_texts) : l'ancienne est supprimée pour éviter toute ambiguïté d'appel
drop function if exists public.submit_list(uuid, text, date, jsonb, boolean);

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
    values (p_group, trim(p_title), coalesce(p_date, current_date), auth.uid(), coalesce(p_texts, true)) returning id into v_list;
  else
    -- garde-fou de coût : 300 nouveaux mots personnels par semaine et par élève
    select count(*) into v_recent
    from public.list_items li join public.lists l on l.id = li.list_id
    where l.owner_id = auth.uid() and l.created_at > now() - interval '7 days';
    if v_recent + jsonb_array_length(p_items) > 300 and not public.is_staff() then
      raise exception 'weekly_limit';
    end if;
    v_level := private.user_level(auth.uid());
    insert into public.lists (owner_id, title, lesson_date, created_by)
    values (auth.uid(), trim(p_title), coalesce(p_date, current_date), auth.uid()) returning id into v_list;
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
    if p_group is not null and coalesce(p_texts, true) then
      insert into public.jobs (type, mode, payload)
      values ('text', v_mode, jsonb_build_object('group_id', p_group, 'kind', 'short', 'reason', 'new_list', 'list_id', v_list));
    end if;
  end if;
  -- mots déjà prêts dont la phrase d'exemple n'est pas du palier de cette liste : phrase de l'autre palier
  perform private.queue_examples(v_mode);
  return v_list;
end;
$$;

revoke execute on function public.submit_list(uuid, text, date, jsonb, boolean, boolean) from public, anon;
grant execute on function public.submit_list(uuid, text, date, jsonb, boolean, boolean) to authenticated, service_role;
