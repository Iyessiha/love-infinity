import type { SupabaseClient } from '@supabase/supabase-js';
import { signeAstro, type SigneAstro } from '@/lib/astro';
import type { LieuFavori } from '@/lib/profile';
import { supabaseAdmin } from '@/lib/supabase/admin';

export type EnrichiProfil = {
  astro?: SigneAstro;
  en_ligne?: boolean;
  presence_visible?: boolean;
  booste?: boolean;
  premium?: boolean;
  style_vie?: string | null;
  premier_rdv?: string | null;
  musique?: string | null;
  enfants?: string | null;
  religion?: string | null;
  lieux_favoris?: LieuFavori[];
};

function normaliserLieux(raw: unknown): LieuFavori[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((x): x is { nom: string; type: string } => Boolean(x && typeof x === 'object' && typeof (x as { nom?: unknown }).nom === 'string' && typeof (x as { type?: unknown }).type === 'string'))
    .map((x) => ({ nom: x.nom.trim(), type: x.type.trim() }))
    .filter((x) => x.nom && x.type)
    .slice(0, 4);
}

/**
 * Enrichit une liste de profils côté serveur (signe astro dérivé de birth_date sans exposer la date,
 * statut Premium réel, boost actif, préférence de présence, infos En bref et lieux favoris).
 * Tolère l'absence éventuelle de migrations récentes.
 */
export async function enrichirProfils(ids: string[], clientFallback?: SupabaseClient): Promise<Map<string, EnrichiProfil>> {
  const out = new Map<string, EnrichiProfil>();
  const uniques = Array.from(new Set(ids.filter(Boolean)));
  if (!uniques.length) return out;

  const aCleAdmin = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  const db = aCleAdmin ? supabaseAdmin() : clientFallback;
  if (!db) return out;

  try {
    type Row = {
      id: string;
      birth_date?: string | null;
      enfants?: string | null;
      religion?: string | null;
      updated_at?: string | null;
      presence_visible?: boolean | null;
      style_vie?: string | null;
      premier_rdv?: string | null;
      musique?: string | null;
      lieux_favoris?: unknown;
    };

    const nowIso = new Date().toISOString();
    const seuilMs = Date.now() - 15 * 60 * 1000;
    const seuilIso = new Date(seuilMs).toISOString();

    const [{ data: full, error }, { data: boosts }, { data: abos }, { data: swipesRecents }] = await Promise.all([
      db.from('profiles')
        .select('id,birth_date,enfants,religion,updated_at,presence_visible,style_vie,premier_rdv,musique,lieux_favoris')
        .in('id', uniques),
      db.from('boosts')
        .select('user_id')
        .in('user_id', uniques)
        .gt('fin', nowIso),
      db.from('subscriptions')
        .select('user_id')
        .in('user_id', uniques)
        .eq('plan', 'premium')
        .gt('expires_at', nowIso),
      db.from('swipes')
        .select('from_user')
        .in('from_user', uniques)
        .gte('created_at', seuilIso),
    ]);

    let rows = (full ?? []) as Row[];
    if (error) {
      const { data: mid, error: errMid } = await db
        .from('profiles')
        .select('id,birth_date,enfants,religion,updated_at,presence_visible')
        .in('id', uniques);
      if (!errMid) {
        rows = (mid ?? []) as Row[];
      } else {
        const { data: base } = await db
          .from('profiles')
          .select('id,birth_date,enfants,religion,updated_at')
          .in('id', uniques);
        rows = (base ?? []) as Row[];
      }
    }

    const boostSet = new Set((boosts ?? []).map((b: { user_id: string }) => b.user_id));
    const premSet = new Set((abos ?? []).map((s: { user_id: string }) => s.user_id));
    const actifsSet = new Set((swipesRecents ?? []).map((s: { from_user: string }) => s.from_user));

    for (const r of rows) {
      const visible = r.presence_visible !== false;
      const majRecente = Boolean(r.updated_at && new Date(r.updated_at).getTime() >= seuilMs);
      out.set(r.id, {
        astro: signeAstro(r.birth_date),
        presence_visible: visible,
        en_ligne: visible && (majRecente || actifsSet.has(r.id)),
        booste: boostSet.has(r.id),
        ...(aCleAdmin ? { premium: premSet.has(r.id) } : {}),
        style_vie: r.style_vie ?? null,
        premier_rdv: r.premier_rdv ?? null,
        musique: r.musique ?? null,
        enfants: r.enfants ?? null,
        religion: r.religion ?? null,
        lieux_favoris: normaliserLieux(r.lieux_favoris),
      });
    }
  } catch {
    // Enrichissement facultatif : ne bloque jamais l'affichage d'un profil.
  }

  return out;
}
