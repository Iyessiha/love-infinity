-- 0067 : le Fil en direct — nouvelles publications, cadeau reçu, solde du portefeuille.
--
-- Trois tables entrent dans la publication Realtime. Le serveur ne renvoie à chaque membre que les lignes qu'il a le
-- droit de lire (RLS) : `cadeaux` (expéditeur ou destinataire) et `portefeuilles` (sa ligne) ont déjà leur politique ;
-- `stories` n'était lisible que par son auteur, elle reçoit une politique de lecture qui reprend exactement la
-- visibilité de `stories_actives()` (profils actifs compatibles ou officiels, non en pause, non bloqués, publication
-- non masquée et non expirée). Aucune écriture directe n'est ajoutée.

create or replace function public.story_est_visible(p_story uuid)
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.profiles me
    join public.stories s on s.id = p_story and s.expires_at > now() and not s.masque
    join public.profiles p on p.id = s.user_id
    where me.id = auth.uid() and me.account_status = 'active'
      and (s.user_id = me.id or (
        p.account_status = 'active' and not p.en_pause
        and (p.is_official or (p.genre = me.recherche and p.recherche = me.genre))
        and not exists (select 1 from public.blocks b
                        where (b.blocker = me.id and b.blocked = p.id) or (b.blocker = p.id and b.blocked = me.id)))))
$$;
revoke execute on function public.story_est_visible(uuid) from public, anon;
grant execute on function public.story_est_visible(uuid) to authenticated;

drop policy if exists "story_lecture_fil" on public.stories;
create policy "story_lecture_fil" on public.stories for select to authenticated using (public.story_est_visible(id));

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'stories') then
    alter publication supabase_realtime add table public.stories;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'cadeaux') then
    alter publication supabase_realtime add table public.cadeaux;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'portefeuilles') then
    alter publication supabase_realtime add table public.portefeuilles;
  end if;
end $$;
