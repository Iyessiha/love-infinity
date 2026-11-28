-- Sorties : proposer un rendez-vous (café, bar, événement…) dans une conversation, l'accepter, le partager à un proche, faire le point après.
create table public.sorties (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  proposeur uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('cafe','restaurant','bar','balade','evenement','autre')),
  lieu text not null check (char_length(lieu) between 3 and 120),
  quand timestamptz not null,
  note text check (note is null or char_length(note) <= 200),
  statut text not null default 'propose' check (statut in ('propose','accepte','refuse','annule')),
  bilan_proposeur text check (bilan_proposeur in ('ok','aide')),
  bilan_autre text check (bilan_autre in ('ok','aide')),
  created_at timestamptz not null default now()
);
create index sorties_match_idx on public.sorties (match_id, quand);
alter table public.sorties enable row level security;
create policy sorties_lecture on public.sorties for select to authenticated using (public.est_participant(match_id));

-- Refuse numéros, liens et adresses e-mail dans le lieu et la note (même esprit que le filtre des messages).
create or replace function public.texte_sortie_ok(p text)
returns boolean language sql immutable set search_path = '' as $$
  select p is null or (p !~* '(https?://|www\.|@|\.(com|net|org|co|ci)\b)' and p !~ '(\d[\s.\-]*){7,}')
$$;

create or replace function public.proposer_sortie(p_match uuid, p_type text, p_lieu text, p_quand timestamptz, p_note text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare m public.matches; moi public.profiles; autre uuid; nouvel uuid;
begin
  select * into m from public.matches where id = p_match;
  if m.id is null or auth.uid() not in (m.user_a, m.user_b) then raise exception 'indisponible'; end if;
  autre := case when m.user_a = auth.uid() then m.user_b else m.user_a end;
  if public.bloque_entre(auth.uid(), autre) then raise exception 'indisponible'; end if;
  select * into moi from public.profiles where id = auth.uid();
  if moi.account_status <> 'active' then raise exception 'compte_inactif'; end if;
  if moi.verification_level < 2 then raise exception 'verification_requise'; end if;
  p_lieu := btrim(p_lieu); p_note := nullif(btrim(coalesce(p_note, '')), '');
  if p_type not in ('cafe','restaurant','bar','balade','evenement','autre') then raise exception 'donnees_invalides'; end if;
  if char_length(p_lieu) not between 3 and 120 or char_length(coalesce(p_note, '')) > 200 then raise exception 'donnees_invalides'; end if;
  if not public.texte_sortie_ok(p_lieu) or not public.texte_sortie_ok(p_note) then raise exception 'contact_externe'; end if;
  if p_quand < now() + interval '30 minutes' or p_quand > now() + interval '60 days' then raise exception 'date_invalide'; end if;
  if exists (select 1 from public.sorties where match_id = p_match and statut = 'propose') then raise exception 'deja_propose'; end if;
  insert into public.sorties (match_id, proposeur, type, lieu, quand, note) values (p_match, auth.uid(), p_type, p_lieu, p_quand, p_note) returning id into nouvel;
  insert into public.messages (match_id, sender_id, body) values (p_match, auth.uid(), '📅 Sortie proposée');
  return nouvel;
end $$;
revoke execute on function public.proposer_sortie(uuid, text, text, timestamptz, text) from public, anon;
grant execute on function public.proposer_sortie(uuid, text, text, timestamptz, text) to authenticated;

create or replace function public.repondre_sortie(p_id uuid, p_accepter boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare s public.sorties;
begin
  select * into s from public.sorties where id = p_id for update;
  if s.id is null or not public.est_participant(s.match_id) or s.proposeur = auth.uid() then raise exception 'indisponible'; end if;
  if s.statut <> 'propose' or s.quand < now() then raise exception 'deja_traite'; end if;
  update public.sorties set statut = case when p_accepter then 'accepte' else 'refuse' end where id = p_id;
  insert into public.messages (match_id, sender_id, body) values (s.match_id, auth.uid(), case when p_accepter then '📅 Sortie acceptée' else '📅 Sortie refusée' end);
end $$;
revoke execute on function public.repondre_sortie(uuid, boolean) from public, anon;
grant execute on function public.repondre_sortie(uuid, boolean) to authenticated;

create or replace function public.annuler_sortie(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare s public.sorties;
begin
  select * into s from public.sorties where id = p_id for update;
  if s.id is null or not public.est_participant(s.match_id) then raise exception 'indisponible'; end if;
  if s.statut not in ('propose','accepte') then raise exception 'deja_traite'; end if;
  update public.sorties set statut = 'annule' where id = p_id;
  insert into public.messages (match_id, sender_id, body) values (s.match_id, auth.uid(), '📅 Sortie annulée');
end $$;
revoke execute on function public.annuler_sortie(uuid) from public, anon;
grant execute on function public.annuler_sortie(uuid) to authenticated;

-- Point de sécurité après le rendez-vous : « tout va bien » ou « j'ai besoin d'aide » (chacun pour soi).
create or replace function public.bilan_sortie(p_id uuid, p_etat text)
returns void language plpgsql security definer set search_path = '' as $$
declare s public.sorties;
begin
  if p_etat not in ('ok','aide') then raise exception 'donnees_invalides'; end if;
  select * into s from public.sorties where id = p_id for update;
  if s.id is null or not public.est_participant(s.match_id) or s.statut <> 'accepte' or s.quand > now() then raise exception 'indisponible'; end if;
  if s.proposeur = auth.uid() then update public.sorties set bilan_proposeur = p_etat where id = p_id;
  else update public.sorties set bilan_autre = p_etat where id = p_id; end if;
end $$;
revoke execute on function public.bilan_sortie(uuid, text) from public, anon;
grant execute on function public.bilan_sortie(uuid, text) to authenticated;
