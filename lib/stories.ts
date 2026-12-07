import type { SupabaseClient } from '@supabase/supabase-js';
import { supabaseAdmin } from '@/lib/supabase/admin';
import type { StoryGroup } from '@/components/Stories';

/** Une publication du Fil d'un membre, prête à afficher (lien signé). */
export type PublicationFiche = { id: string; url: string; kind: 'photo' | 'video' | 'texte'; texte?: string | null; fond?: number };

type Ligne = { user_id: string; prenom: string; story_id: string; path: string | null; created_at: string; est_moi: boolean; kind: string; texte: string | null; fond: number; destination: string; legende: string | null };

/** Stories actives visibles par le membre connecté, regroupées par auteur, avec liens signés. */
export async function chargerStories(supabase: SupabaseClient): Promise<StoryGroup[]> {
  const { data } = await supabase.rpc('stories_actives');
  const lignes = (data ?? []) as Ligne[];
  if (!lignes.length) return [];
  const adm = supabaseAdmin();
  const sign = async (bucket: string, video: boolean) => {
    const ch = lignes.filter((l) => l.path && (l.kind === 'video') === video).map((l) => l.path as string);
    return ch.length ? (await adm.storage.from(bucket).createSignedUrls(ch, 3600)).data ?? [] : [];
  };
  const [photos, clips] = await Promise.all([sign('photos', false), sign('clips', true)]);
  const signees = [...photos, ...clips];
  const groupes: StoryGroup[] = [];
  for (const l of lignes) {
    const url = l.kind === 'texte' ? '' : signees.find((s) => s.path === l.path)?.signedUrl ?? undefined;
    if (url === undefined) continue;
    let g = groupes.find((x) => x.user_id === l.user_id);
    if (!g) groupes.push((g = { user_id: l.user_id, prenom: l.prenom, est_moi: l.est_moi, items: [] }));
    g.items.push({ id: l.story_id, url, created_at: l.created_at, kind: l.kind === 'video' ? 'video' : l.kind === 'texte' ? 'texte' : 'photo', texte: l.texte, fond: l.fond, path: l.path ?? undefined, destination: l.destination === 'fil' ? 'fil' : 'story', legende: l.legende });
  }
  return groupes;
}

/**
 * `limite` dernières publications du Fil d'un membre (mêmes règles de visibilité que `stories_actives` : compte actif,
 * non masqué, non expiré, pas de blocage), liens signés. Seuls les fichiers retenus sont signés.
 */
export async function chargerPublicationsMembre(supabase: SupabaseClient, userId: string, limite = 3): Promise<PublicationFiche[]> {
  const { data } = await supabase.rpc('stories_actives');
  const lignes = ((data ?? []) as Ligne[])
    .filter((l) => l.user_id === userId && l.destination === 'fil' && (l.kind === 'texte' || Boolean(l.path)))
    .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))
    .slice(0, limite);
  if (!lignes.length) return [];
  const adm = supabaseAdmin();
  const sign = async (bucket: string, video: boolean) => {
    const ch = lignes.filter((l) => l.path && (l.kind === 'video') === video).map((l) => l.path as string);
    return ch.length ? (await adm.storage.from(bucket).createSignedUrls(ch, 3600)).data ?? [] : [];
  };
  const [photos, clips] = await Promise.all([sign('photos', false), sign('clips', true)]);
  const signees = [...photos, ...clips];
  const out: PublicationFiche[] = [];
  for (const l of lignes) {
    const url = l.kind === 'texte' ? '' : signees.find((x) => x.path === l.path)?.signedUrl ?? undefined;
    if (url === undefined) continue;
    out.push({ id: l.story_id, url, kind: l.kind === 'video' ? 'video' : l.kind === 'texte' ? 'texte' : 'photo', texte: l.texte ?? null, fond: l.fond });
  }
  return out;
}
