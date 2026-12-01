import type { SupabaseClient } from '@supabase/supabase-js';
import type { Carte } from '@/components/Pile';
import { signeAstro, type SigneAstro } from '@/lib/astro';
import { urlsPhotos } from '@/lib/photos';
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

function calculerAge(birthDate?: string | null): number {
  if (!birthDate) return 0;
  const d = new Date(birthDate);
  if (Number.isNaN(d.getTime())) return 0;
  const now = new Date();
  let age = now.getUTCFullYear() - d.getUTCFullYear();
  const m = now.getUTCMonth() - d.getUTCMonth();
  if (m < 0 || (m === 0 && now.getUTCDate() < d.getUTCDate())) age--;
  return Math.max(18, age);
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

export type BaseCarteSecours = {
  id: string;
  prenom: string;
  age?: number;
  ville?: string;
  pays?: string;
  verification_level?: number;
  photo_path?: string | null;
};

/**
 * Construit côté serveur des fiches `Carte` complètes (sans exposer birth_date ni téléphone)
 * uniquement pour des profils déjà autorisés (ex. match confirmé ou likes reçus d'un abonné Premium).
 */
export async function chargerCartesProfils(
  bases: BaseCarteSecours[],
  client: SupabaseClient,
): Promise<Map<string, Carte>> {
  const out = new Map<string, Carte>();
  if (!bases.length) return out;
  const ids = Array.from(new Set(bases.map((b) => b.id).filter(Boolean)));
  const aCleAdmin = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  const db = aCleAdmin ? supabaseAdmin() : client;

  type ProfilRow = {
    id: string;
    prenom: string;
    birth_date?: string | null;
    ville: string | null;
    pays?: string | null;
    bio: string | null;
    intention: string | null;
    profession: string | null;
    interets: string[] | null;
    langues: string[] | null;
    verification_level: number | null;
    taille_cm: number | null;
    etudes: string | null;
    created_at: string | null;
    theme?: string | null;
    prompts?: { q: string; a: string }[] | null;
  };

  let profilsParId = new Map<string, ProfilRow>();
  let photosParId = new Map<string, string[]>();

  try {
    const [{ data: rows }, { data: phRows }] = await Promise.all([
      db.from('profiles')
        .select('id,prenom,birth_date,ville,pays,bio,intention,profession,interets,langues,verification_level,taille_cm,etudes,created_at,theme,prompts')
        .in('id', ids),
      db.from('profile_photos')
        .select('user_id,path,position')
        .in('user_id', ids)
        .order('position', { ascending: true }),
    ]);
    for (const r of (rows ?? []) as ProfilRow[]) profilsParId.set(r.id, r);
    for (const ph of (phRows ?? []) as { user_id: string; path: string }[]) {
      const l = photosParId.get(ph.user_id) ?? [];
      l.push(ph.path);
      photosParId.set(ph.user_id, l);
    }
  } catch {
    // Repli gracieux sur les données de base issues du RPC.
  }

  const tousChemins: (string | null | undefined)[] = [];
  for (const b of bases) {
    const phs = photosParId.get(b.id);
    if (phs?.length) tousChemins.push(...phs);
    else if (b.photo_path) tousChemins.push(b.photo_path);
  }

  const [urls, extras] = await Promise.all([
    urlsPhotos(db, tousChemins),
    enrichirProfils(ids, client),
  ]);

  for (const b of bases) {
    const r = profilsParId.get(b.id);
    const extra = extras.get(b.id);
    const chemins = photosParId.get(b.id)?.length ? photosParId.get(b.id)! : (b.photo_path ? [b.photo_path] : []);
    const photos = chemins.map((p) => urls.get(p)).filter((u): u is string => Boolean(u));
    const estPrem = Boolean(extra?.premium);
    out.set(b.id, {
      id: b.id,
      prenom: r?.prenom ?? b.prenom,
      age: b.age && b.age >= 18 ? b.age : calculerAge(r?.birth_date),
      ville: r?.ville ?? b.ville ?? '',
      pays: r?.pays ?? b.pays ?? undefined,
      bio: r?.bio ?? null,
      intention: r?.intention ?? null,
      profession: r?.profession ?? null,
      interets: r?.interets ?? [],
      langues: r?.langues ?? [],
      verification_level: r?.verification_level ?? b.verification_level ?? 0,
      taille_cm: r?.taille_cm ?? null,
      etudes: r?.etudes ?? null,
      membre_depuis: r?.created_at ?? '',
      photos,
      theme: estPrem && r?.theme ? r.theme : 'classique',
      prompts: Array.isArray(r?.prompts) ? r!.prompts! : [],
      ...(extra ?? {}),
      premium: estPrem,
    });
  }

  return out;
}
