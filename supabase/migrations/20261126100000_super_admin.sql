-- Super admin (retour du prof du 19 nov) : suivre l'activité du site avec des chiffres d'ensemble.
-- Jamais de données personnelles (pas d'e-mails, pas de coordonnées, pas de contenu de messages).

-- 1. La liste des admins : personne ne peut la lire ni la modifier depuis le site (aucune règle = tout refusé).
--    L'admin est ajouté à la main dans Supabase (SQL), pas dans ce fichier : son identifiant n'a rien à faire sur GitHub.
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

-- 2. « Est-ce que la personne connectée est admin ? » (pour afficher ou non le bouton et la page).
create function public.est_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;
revoke all on function public.est_admin() from public;
grant execute on function public.est_admin() to authenticated;

-- 3. Les chiffres du tableau de bord admin. La fonction vérifie elle-même que c'est l'admin, sinon elle refuse.
--    periode = nombre de jours (7 ou 30) ; 0 = depuis le début.
create function public.stats_admin(periode integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  debut timestamptz;
  jours integer;
begin
  if not public.est_admin() then
    raise exception 'Accès réservé à l''administrateur' using errcode = '42501';
  end if;

  if periode in (7, 30) then
    debut := date_trunc('day', now()) - make_interval(days => periode - 1);
  else
    debut := coalesce((select date_trunc('day', min(created_at)) from auth.users), date_trunc('day', now()));
  end if;
  jours := least(greatest((date_trunc('day', now())::date - debut::date) + 1, 1), 120);

  return jsonb_build_object(
    'inscrits', (select count(*) from auth.users),
    'inscrits_periode', (select count(*) from auth.users where created_at >= debut),
    'annonces_actives', (select count(*) from public.annonces where statut = 'active'),
    'annonces_pourvues', (select count(*) from public.annonces where statut = 'pourvue'),
    'annonces_periode', (select count(*) from public.annonces where created_at >= debut),
    'demandes', (select count(*) from public.demandes_contact),
    'demandes_acceptees', (select count(*) from public.demandes_contact where statut = 'acceptee'),
    'messages', (select count(*) from public.messages),
    'comptes_etudiants', (select count(*) from auth.users where split_part(lower(email), '@', 2) in ('mail-esd.com', 'mail-esp.com')),
    'comptes_ecole', (select count(*) from auth.users where split_part(lower(email), '@', 2) = 'ecole-digital.com'),
    'profils_complets', (
      select count(*) from public.profils p
      where p.campus is not null and exists (select 1 from public.coordonnees c where c.user_id = p.id)
    ),
    'profils_competences', (select count(*) from public.profils where cardinality(competences) > 0),
    'profils_photo', (select count(*) from public.profils where photo is not null),
    'par_campus', (
      select coalesce(jsonb_object_agg(campus, n), '{}'::jsonb)
      from (select campus, count(*) as n from public.profils where campus is not null group by campus) t
    ),
    'par_categorie', (
      select coalesce(jsonb_object_agg(categorie, n), '{}'::jsonb)
      from (select categorie, count(*) as n from public.annonces where statut = 'active' group by categorie) t
    ),
    'par_jour', (
      select coalesce(jsonb_agg(jsonb_build_object('jour', j.jour, 'inscriptions', j.inscriptions, 'annonces', j.annonces) order by j.jour), '[]'::jsonb)
      from (
        select d::date as jour,
          (select count(*) from auth.users u where u.created_at >= d and u.created_at < d + interval '1 day') as inscriptions,
          (select count(*) from public.annonces a where a.created_at >= d and a.created_at < d + interval '1 day') as annonces
        from generate_series(date_trunc('day', now()) - make_interval(days => jours - 1), date_trunc('day', now()), interval '1 day') as d
      ) j
    )
  );
end;
$$;
revoke all on function public.stats_admin(integer) from public;
grant execute on function public.stats_admin(integer) to authenticated;

-- Supabase donne d'office aux visiteurs (rôle anon) le droit d'appeler les nouvelles fonctions :
-- « revoke … from public » ne suffit pas, on le retire explicitement (trouvé par le test admin-rls).
revoke execute on function public.est_admin() from anon;
revoke execute on function public.stats_admin(integer) from anon;
