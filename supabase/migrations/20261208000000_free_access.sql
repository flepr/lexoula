-- Accès libre (08/12/2026, décision de Fabien) : des proches qui apprennent le grec sans suivre de cours
-- peuvent utiliser Λεξούλα sans rejoindre de classe. Ils y révisent les mots qu'ils saisissent eux-mêmes.
--
-- * profiles.free_access : le compte a accès à l'appli sans classe. Colonne non modifiable par l'élève
--   (les droits UPDATE sur profiles sont accordés colonne par colonne depuis la migration initiale).
-- * Un seul « code d'accès libre » (app_config « free_code »), que seul l'admin voit, partage et renouvelle.
--   Saisi à la place d'un code de classe (écran du code, onboarding, lien ?join=), il ouvre l'accès libre.
--   Renouveler le code n'enlève rien aux comptes déjà ouverts.
-- * L'admin peut aussi ouvrir ou fermer l'accès libre d'un compte depuis la fiche « Modifier ».
-- * Niveau des mots d'un compte sans classe : profiles.settings.level (A1 à C2), choisi par l'élève ;
--   B1 (palier avancé) s'il n'en a pas choisi, comme avant.
-- Les garde-fous de coût restent : 300 nouveaux mots personnels par semaine et par élève.

alter table public.profiles add column if not exists free_access boolean not null default false;

-- codes : jamais le même qu'une classe ni que le code d'accès libre
create or replace function public.gen_invite_code()
returns text
language plpgsql
volatile
set search_path = public
as $$
declare v_code text;
begin
  loop
    select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ', 1 + floor(random() * 24)::int, 1), '')
      into v_code from generate_series(1, 6);
    exit when not exists (select 1 from public.groups where invite_code = v_code)
          and not exists (select 1 from public.app_config where key = 'free_code' and value #>> '{}' = v_code);
  end loop;
  return v_code;
end;
$$;

insert into public.app_config (key, value) values ('free_code', to_jsonb(public.gen_invite_code()))
on conflict (key) do nothing;

create or replace function private.free_code()
returns text language sql stable security definer set search_path = public as $$
  select value #>> '{}' from public.app_config where key = 'free_code';
$$;

-- accès à l'appli : staff, membre d'une classe, ou accès libre
create or replace function public.has_access()
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_staff()
      or exists (select 1 from public.group_members m where m.user_id = auth.uid())
      or exists (select 1 from public.profiles p where p.id = auth.uid() and p.free_access);
$$;
grant execute on function public.has_access() to authenticated;

-- un code saisi par l'élève : classe (comme join_group) ou accès libre
create or replace function public.use_code(p_code text)
returns table (kind text, id uuid, name text)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  v_code text := upper(trim(coalesce(p_code, '')));
  v_group public.groups;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select * into v_group from public.groups g where g.invite_code = v_code and not g.archived;
  if v_group.id is not null then
    insert into public.group_members (group_id, user_id) values (v_group.id, auth.uid())
    on conflict do nothing;
    return query select 'class'::text, v_group.id, v_group.name;
    return;
  end if;
  if v_code <> '' and v_code = private.free_code() then
    update public.profiles p set free_access = true where p.id = auth.uid();
    return query select 'free'::text, null::uuid, null::text;
    return;
  end if;
  raise exception 'invalid_code';
end;
$$;

-- aperçu d'un code avant connexion (carte d'invitation) : classe ou accès libre
create or replace function public.peek_code(p_code text)
returns table (kind text, name text, level text, teacher text)
language sql stable security definer set search_path = public as $$
  select 'class'::text, g.name, g.level, p.display_name
  from public.groups g left join public.profiles p on p.id = g.teacher_id
  where g.invite_code = upper(trim(p_code)) and not g.archived
  union all
  select 'free'::text, null, null, null
  where upper(trim(p_code)) <> '' and upper(trim(p_code)) = private.free_code()
    and not exists (select 1 from public.groups g where g.invite_code = upper(trim(p_code)) and not g.archived);
$$;

-- administration
create or replace function public.admin_free_code()
returns text language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return private.free_code();
end;
$$;

create or replace function public.admin_new_free_code()
returns text language plpgsql security definer set search_path = public as $$
declare v_code text;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  v_code := public.gen_invite_code();
  insert into public.app_config (key, value) values ('free_code', to_jsonb(v_code))
  on conflict (key) do update set value = excluded.value;
  return v_code;
end;
$$;

create or replace function public.admin_set_free_access(p_user uuid, p_on boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update public.profiles set free_access = coalesce(p_on, false) where id = p_user;
end;
$$;

-- la liste des comptes indique aussi l'accès libre
drop function if exists public.admin_list_users();
create function public.admin_list_users()
returns table (id uuid, email text, display_name text, role public.app_role, created_at timestamptz, groups text,
               group_ids uuid[], free_access boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return query
  select p.id, p.email, p.display_name, p.role, p.created_at,
         (select string_agg(g.name, ', ' order by g.name) from public.group_members m join public.groups g on g.id = m.group_id where m.user_id = p.id),
         coalesce((select array_agg(m.group_id) from public.group_members m where m.user_id = p.id), '{}'),
         p.free_access
  from public.profiles p order by p.created_at desc;
end;
$$;

-- niveau des mots personnels d'un compte sans classe : celui qu'il a choisi (settings.level)
create or replace function private.own_level(p_user uuid)
returns text language sql stable security definer set search_path = public as $$
  select p.settings ->> 'level' from public.profiles p
  where p.id = p_user and p.settings ->> 'level' in ('A1', 'A2', 'B1', 'B2', 'C1', 'C2');
$$;

create or replace function private.user_tier(p_user uuid)
returns text language sql stable security definer set search_path = public as $$
  select case
    when exists (select 1 from public.group_members m join public.groups g on g.id = m.group_id
                 where m.user_id = p_user and public.level_tier(g.level) = 'adv') then 'adv'
    when exists (select 1 from public.group_members m where m.user_id = p_user) then 'beg'
    else coalesce(public.level_tier(private.own_level(p_user)), 'adv') end;
$$;

create or replace function private.user_level(p_user uuid)
returns text language sql stable security definer set search_path = public as $$
  select coalesce(
    (select max(g.level) from public.group_members m join public.groups g on g.id = m.group_id
     where m.user_id = p_user and public.level_tier(g.level) = private.user_tier(p_user)),
    private.own_level(p_user),
    'B1');
$$;

revoke execute on function private.free_code(), private.own_level(uuid) from public, anon, authenticated;
revoke execute on function public.use_code(text), public.peek_code(text), public.admin_free_code(),
  public.admin_new_free_code(), public.admin_set_free_access(uuid, boolean), public.admin_list_users()
  from public, anon;
grant execute on function public.use_code(text), public.peek_code(text), public.admin_free_code(),
  public.admin_new_free_code(), public.admin_set_free_access(uuid, boolean), public.admin_list_users()
  to authenticated;
grant execute on function public.peek_code(text) to anon;
