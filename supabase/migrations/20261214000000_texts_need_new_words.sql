-- Textes programmés seulement s'il y a de nouveaux mots (14/12/2026, demande de Fabien)
-- Le texte court du jeudi et le texte long du dimanche (reason = 'schedule') ne sont écrits que si la classe a reçu
-- une nouvelle liste depuis le dernier texte du même type (court ou long), quelle que soit son origine (après une
-- liste, programmé ou demandé à la main). En pratique : après chaque leçon, un texte court (dès que les mots sont
-- prêts) puis un texte long le dimanche suivant, et plus rien jusqu'à la leçon suivante.
-- Le texte court écrit après une liste (reason = 'new_list') et les textes demandés à la main ne changent pas.

create or replace function private.new_words_since_text(p_group uuid, p_kind text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.lists l
    where l.group_id = p_group
      and l.created_at > coalesce((select max(t.created_at) from public.texts t
                                   where t.group_id = p_group and t.kind = p_kind), '-infinity'::timestamptz)
  );
$$;

-- garde-fou unique (déclencheur sur public.jobs) : pause des textes automatiques + nouveaux mots pour les textes programmés
create or replace function private.skip_paused_texts()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.type = 'text'
     and coalesce(new.payload ->> 'reason', '') in ('schedule', 'new_list')
     and not public.auto_texts_on((new.payload ->> 'group_id')::uuid) then
    return null;
  end if;
  if new.type = 'text'
     and coalesce(new.payload ->> 'reason', '') = 'schedule'
     and not private.new_words_since_text((new.payload ->> 'group_id')::uuid,
                                          case when new.payload ->> 'kind' = 'long' then 'long' else 'short' end) then
    return null;
  end if;
  return new;
end;
$$;

-- même condition dans la programmation, pour que le nombre de textes lancés soit exact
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
  return v_count;
end;
$$;

revoke execute on function private.new_words_since_text(uuid, text) from public, anon, authenticated;
grant execute on function private.new_words_since_text(uuid, text) to service_role;
revoke execute on function public.schedule_texts(text) from public, anon, authenticated;
