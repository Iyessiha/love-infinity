import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { estPays } from '@/lib/pays';
import { AGE_MAX, AGE_MIN, QUALITES } from '@/lib/funnel';

/**
 * Réponses du parcours d'inscription, côté serveur. Elles sont enregistrées avec le compte dès la création
 * (métadonnées d'authentification) puis reportées dans le profil une fois l'email confirmé — ainsi rien ne se
 * perd si le lien de confirmation est ouvert dans un autre navigateur ou sur un autre appareil.
 * Toutes facultatives, validées comme dans le formulaire du profil.
 */
export const SchemaReponsesFunnel = z.object({
  prenom: z.string().trim().min(2).max(40).optional(),
  birth_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => {
    const n = new Date(d);
    const limite = new Date();
    limite.setFullYear(limite.getFullYear() - 18);
    return !Number.isNaN(n.getTime()) && n <= limite && n.getFullYear() > 1930;
  }, '18 ans minimum').optional(),
  ville: z.string().trim().min(2).max(60).optional(),
  pays: z.string().toUpperCase().refine(estPays).optional(),
  genre: z.enum(['homme', 'femme']).optional(),
  recherche: z.enum(['homme', 'femme']).optional(),
  intention: z.enum(['relation_serieuse', 'mariage', 'amitie', 'decouverte']).optional(),
  qualites: z.array(z.enum(QUALITES)).max(3).optional(),
  recherche_age_min: z.number().int().min(AGE_MIN).max(AGE_MAX).optional(),
  rire: z.string().trim().min(1).max(160).optional(),
});
export type ReponsesFunnel = z.infer<typeof SchemaReponsesFunnel>;

const COLONNES_BASE = 'prenom, birth_date, ville, pays, genre, recherche, intention, prompts';
const COLONNES_NOUVELLES = 'qualites, recherche_age_min';
const NOUVELLES = ['qualites', 'recherche_age_min'];

export const estColonneManquante = (code?: string) => code === '42703' || code === 'PGRST204' || code === 'PGRST205' || code === '42501';
const vide = (v: unknown) => v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0);

/**
 * Reporte dans le profil les réponses données pendant l'inscription. Ne complète que les champs vides : ce que le
 * membre a déjà renseigné ailleurs n'est jamais écrasé. La réponse « Ce qui me fait rire » devient une question
 * signature si le profil n'en a aucune.
 */
export async function appliquerReponsesFunnel(supabase: SupabaseClient, userId: string, reponses: ReponsesFunnel): Promise<{ champs: string[]; signature: boolean } | { erreur: true }> {
  const { rire, ...donnees } = reponses;
  if (Object.keys(donnees).length === 0 && !rire) return { champs: [], signature: false };

  // État actuel (deux lectures : les colonnes de la migration 0074 peuvent ne pas exister encore).
  const lire = async (colonnes: string) => {
    const r = await supabase.from('profiles').select(colonnes).eq('id', userId).maybeSingle();
    return r.error && estColonneManquante(r.error.code) ? null : (r.data as Record<string, unknown> | null);
  };
  let actuel = await lire(`${COLONNES_BASE}, ${COLONNES_NOUVELLES}`);
  const nouvellesDisponibles = actuel !== null;
  if (actuel === null) actuel = await lire(COLONNES_BASE);

  const champs: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(donnees)) {
    if (v === undefined) continue;
    if (NOUVELLES.includes(k) && !nouvellesDisponibles) continue;
    if (vide(actuel?.[k])) champs[k] = v;
  }

  if (Object.keys(champs).length > 0) {
    const { error } = await supabase.from('profiles').update(champs).eq('id', userId);
    if (error) {
      // Repli si la migration 0074 n'est pas appliquée : le reste est enregistré quand même.
      const reste = Object.fromEntries(Object.entries(champs).filter(([k]) => !NOUVELLES.includes(k)));
      if (!estColonneManquante(error.code) || Object.keys(reste).length === 0) return { erreur: true };
      const { error: err2 } = await supabase.from('profiles').update(reste).eq('id', userId);
      if (err2) return { erreur: true };
      for (const k of NOUVELLES) delete champs[k];
    }
  }

  let signature = false;
  if (rire && vide(actuel?.prompts)) {
    const { error } = await supabase.rpc('maj_style', { p_theme: 'classique', p_prompts: [{ q: 'rire', a: rire }] });
    signature = !error;
  }
  return { champs: Object.keys(champs), signature };
}
