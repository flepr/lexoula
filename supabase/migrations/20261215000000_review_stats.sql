-- Λεξούλα — chiffres de la semaine pour le widget iPhone de Fabien (fonction « stats »)
-- © 2026 Φοίβος Λεπέρ (Fabien Lepère). Tous droits réservés.
--
-- Mots révisés (réponses données, table activity) par tous les comptes sauf l'admin, sur les 7 derniers jours
-- (aujourd'hui compris, heure de Paris), jour par jour, avec le nombre d'apprenants actifs,
-- et les 7 jours d'avant pour comparer.
-- Uniquement des totaux : aucun nom, aucune donnée par élève. Appelée par la fonction « stats » (service_role).

create or replace function public.review_stats()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with bounds as (
    select (now() at time zone 'Europe/Paris')::date as today
  ),
  days as (
    select (b.today - g)::date as day, g >= 7 as prev
    from bounds b, generate_series(13, 0, -1) as g
  ),
  act as (
    select a.day, a.user_id, a.n, a.day < (select today - 6 from bounds) as prev
    from activity a
    join profiles p on p.id = a.user_id
    where p.role <> 'admin'
      and a.day between (select today - 13 from bounds) and (select today from bounds)
  ),
  per_day as (
    select d.day, d.prev,
      coalesce((select sum(n) from act where act.day = d.day), 0) as n,
      (select count(distinct user_id) from act where act.day = d.day) as learners
    from days d
  )
  select jsonb_build_object(
    'today', (select today from bounds),
    'total', coalesce((select sum(n) from act where not prev), 0),
    'learners', (select count(distinct user_id) from act where not prev),
    'prev_total', coalesce((select sum(n) from act where prev), 0),
    'days', (select jsonb_agg(jsonb_build_object('day', day, 'n', n, 'learners', learners) order by day) from per_day where not prev),
    'prev_days', (select jsonb_agg(jsonb_build_object('day', day, 'n', n) order by day) from per_day where prev)
  );
$$;

revoke all on function public.review_stats() from public, anon, authenticated;
grant execute on function public.review_stats() to service_role;
