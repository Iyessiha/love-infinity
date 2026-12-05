--
-- 0056 : Relances d'inscription (cron) + entonnoir d'inscription (admin)
--  • inscriptions_a_relancer() : comptes créés depuis 10 jours, non bannis, avec ce qui manque à l'inscription —
--    'email' (email non confirmé), 'telephone', 'identite', 'photos' (aucune photo envoyée), 'dossier'
--    (rien à relancer : photos envoyées / vérification en attente de validation, ou inscription terminée).
--    Réservée au service_role (tâche horaire) : expose l'adresse email.
--  • admin_entonnoir(p_jours) + admin_stats().entonnoir : cohorte des comptes créés depuis 7 j / 30 j :
--    inscrits → email confirmé → téléphone → identité (prénom) → photos envoyées → actifs.

create or replace function public.inscriptions_a_relancer()
returns table(user_id uuid, email text, lang text, etape text, cree_le timestamptz)
language sql stable security definer set search_path to '' as $$
  select u.id, u.email, coalesce(p.lang, 'fr'),
    case
      when u.email_confirmed_at is null then 'email'
      when p.phone_e164 is null then 'telephone'
      when p.prenom is null then 'identite'
      when not exists (select 1 from public.profile_photos pp where pp.user_id = u.id)
       and not exists (select 1 from public.photos_en_attente pa where pa.user_id = u.id)
       and not exists (select 1 from public.verifications v where v.user_id = u.id and v.kind = 'photos') then 'photos'
      else 'dossier'
    end,
    u.created_at
  from auth.users u
  left join public.profiles p on p.id = u.id
  where u.created_at > now() - interval '10 days'
    and u.deleted_at is null
    and (u.banned_until is null or u.banned_until < now())
    and coalesce(p.account_status, 'pending') <> 'banned'
$$;
revoke execute on function public.inscriptions_a_relancer() from public, anon, authenticated;
grant execute on function public.inscriptions_a_relancer() to service_role;

-- Entonnoir d'inscription d'une cohorte (comptes créés depuis p_jours). Chaque étape est comptée indépendamment
-- dans la cohorte ; elles sont naturellement cumulées (on ne fait pas l'étape n sans la n-1).
create or replace function public.admin_entonnoir(p_jours int)
returns jsonb language sql stable security definer set search_path to '' as $$
  with u as (select id, email_confirmed_at from auth.users
             where created_at > now() - make_interval(days => least(greatest(p_jours, 1), 365))),
       p as (select id, phone_e164, prenom, account_status from public.profiles)
  select jsonb_build_object(
    'jours', p_jours,
    'inscrits',  (select count(*) from u),
    'confirmes', (select count(*) from u where email_confirmed_at is not null),
    'telephone', (select count(*) from u join p on p.id = u.id where p.phone_e164 is not null),
    'identite',  (select count(*) from u join p on p.id = u.id where p.prenom is not null),
    'photos',    (select count(*) from u where exists (select 1 from public.verifications v where v.user_id = u.id and v.kind = 'photos')
                                         or exists (select 1 from public.profile_photos pp where pp.user_id = u.id)),
    'actifs',    (select count(*) from u join p on p.id = u.id where p.account_status = 'active')
  )
$$;
revoke execute on function public.admin_entonnoir(int) from public, anon, authenticated;

create or replace function public.admin_stats()
returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare r jsonb;
begin
  if not public.is_admin() then raise exception 'interdit'; end if;
  select jsonb_build_object(
    'kpis', jsonb_build_object(
      'profils',      (select count(*) from public.profiles),
      'actifs',       (select count(*) from public.profiles where account_status = 'active'),
      'en_attente',   (select count(*) from public.profiles where account_status = 'pending'),
      'suspendus',    (select count(*) from public.profiles where account_status in ('suspended', 'banned')),
      'niveau1',      (select count(*) from public.profiles where verification_level >= 1),
      'niveau2',      (select count(*) from public.profiles where verification_level >= 2),
      'niveau3',      (select count(*) from public.profiles where verification_level >= 3),
      'inscrits_7j',  (select count(*) from public.profiles where created_at > now() - interval '7 days'),
      'verifs',       (select count(*) from public.verifications where status = 'pending'),
      'signalements', (select count(*) from public.reports where status = 'open'),
      'matchs',       (select count(*) from public.matches),
      'messages',     (select count(*) from public.messages),
      'abonnes',      (select count(*) from public.subscriptions where expires_at > now()),
      'revenus',      (select coalesce(sum(montant_xof), 0) from public.paiements where statut = 'paid'),
      'revenus_30j',  (select coalesce(sum(montant_xof), 0) from public.paiements where statut = 'paid' and paye_le > now() - interval '30 days'),
      'liste_attente',(select count(*) from public.waitlist)
    ),
    'inscriptions', coalesce((select jsonb_agg(jsonb_build_object('jour', to_char(j, 'YYYY-MM-DD'), 'n', coalesce(c.n, 0)) order by j)
      from generate_series((now() - interval '29 days')::date, now()::date, interval '1 day') j
      left join (select created_at::date d, count(*) n from public.profiles group by 1) c on c.d = j::date), '[]'),
    'verifs', coalesce((select jsonb_agg(jsonb_build_object('kind', kind, 'n', n, 'heures', h) order by kind)
      from (select kind, count(*) n, round(extract(epoch from (now() - min(created_at))) / 3600) h
            from public.verifications where status = 'pending' group by kind) x), '[]'),
    'signalements', coalesce((select jsonb_agg(jsonb_build_object('reason', reason, 'n', n) order by n desc)
      from (select reason, count(*) n from public.reports where status = 'open' group by reason) x), '[]'),
    'revenus_mois', coalesce((select jsonb_agg(jsonb_build_object('mois', mois, 'n', n, 'xof', xof) order by mois desc)
      from (select to_char(paye_le, 'YYYY-MM') mois, count(*) n, sum(montant_xof) xof
            from public.paiements where statut = 'paid' group by 1 order by 1 desc limit 12) x), '[]'),
    'pays', coalesce((select jsonb_agg(jsonb_build_object('country', phone_country, 'n', n) order by n desc)
      from (select phone_country, count(*) n from public.profiles where phone_country is not null group by 1 order by 2 desc limit 10) x), '[]'),
    'attente_pays', coalesce((select jsonb_agg(jsonb_build_object('country', country, 'n', n) order by n desc)
      from (select country, count(*) n from public.waitlist group by 1 order by 2 desc limit 10) x), '[]'),
    -- Entonnoir d'inscription : cohortes des comptes créés depuis 7 j et 30 j.
    'entonnoir', jsonb_build_object('j7', public.admin_entonnoir(7), 'j30', public.admin_entonnoir(30))
  ) into r;
  return r;
end;
$$;
revoke execute on function public.admin_stats() from public, anon;
grant execute on function public.admin_stats() to authenticated;
