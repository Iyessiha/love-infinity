import type { SupabaseClient } from '@supabase/supabase-js';
import type { Carte } from '@/components/Pile';
import { signeAstro, type SigneAstro } from '@/lib/astro';
import { urlsPhotos } from '@/lib/photos';
import type { LieuFavori } from '@/lib/profile';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { estAnniversaire } from '@/lib/anniversaire';

export type EnrichiProfil = {
  astro?: SigneAstro;
  /** Jour J de l'anniversaire (heure d'Abidjan) : badge « 🎂 » sur la carte et la fiche. */
  anniversaire?: boolean;
  /** Situation professionnelle actuelle (salarié, indépendant, étudiant…), distincte du métier. */
  situation_pro?: string | null;
  en_ligne?: boolean;
  presence_visible?: boolean;
  booste?: boolean;
  premium?: boolean;
  style_vie?: string | null;
  premier_rdv?: string | null;
  musique?: string | null;
  enfants?: string | null;
  /** Combien d'enfants (1 à 3, 4 = 4 et plus), quand « J'en ai ». */
  enfants_nb?: number | null;
  tabac?: string | null;
  alcool?: string | null;
  religion?: string | null;
  lieux_favoris?: LieuFavori[];
  origine_pays?: string | null;
  sejour_pays?: string | null;
  sejour_ville?: string | null;
  sejour_fin?: string | null;
  vocal_url?: string | null;
  vocal_ms?: number | null;
  vocal_question?: string | null;
};

type MetaDiaspora = {
  op?: string | null;
  sp?: string | null;
  sv?: string | null;
  sf?: string | null;
};

function extraireLieuxEtDiaspora(raw: unknown): { lieux: LieuFavori[]; meta: MetaDiaspora | null } {
  if (!Array.isArray(raw)) return { lieux: [], meta: null };
  let meta: MetaDiaspora | null = null;
  const lieux: LieuFavori[] = [];
  for (const x of raw) {
    if (!x || typeof x !== 'object') continue;
    const nom = typeof (x as { nom?: unknown }).nom === 'string' ? (x as { nom: string }).nom.trim() : '';
    const type = typeof (x as { type?: unknown }).type === 'string' ? (x as { type: string }).type.trim() : '';
    if (!nom || !type) continue;
    if (type === '__diaspora') {
      try {
        const parsed = JSON.parse(nom) as MetaDiaspora;
        if (parsed && typeof parsed === 'object') meta = parsed;
      } catch {
        // Ignore métadonnée malformée
      }
      continue;
    }
    if (lieux.length < 4) lieux.push({ nom, type });
  }
  return { lieux, meta };
}

function decoderNomVocal(fileName: string): { ms: number; question: string } {
  // Format : intro_{ms}_{question}_{timestamp}.{ext}
  const m = /^intro_(\d+)_([a-z]+)_/i.exec(fileName);
  if (!m) return { ms: 6000, question: 'voix' };
  const ms = Math.max(800, Math.min(16000, Number(m[1]) || 6000));
  return { ms, question: m[2].toLowerCase() };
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
 * statut Premium réel, boost actif, préférence de présence, infos En bref, lieux favoris,
 * origines/séjour Diaspora et présentation vocale signée).
 * Tolère l'absence éventuelle des migrations récentes (0049 / 0050).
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
      situation_pro?: string | null;
      enfants?: string | null;
      enfants_nb?: number | null;
      tabac?: string | null;
      alcool?: string | null;
      religion?: string | null;
      updated_at?: string | null;
      presence_visible?: boolean | null;
      style_vie?: string | null;
      premier_rdv?: string | null;
      musique?: string | null;
      lieux_favoris?: unknown;
      origine_pays?: string | null;
      sejour_pays?: string | null;
      sejour_ville?: string | null;
      sejour_fin?: string | null;
      vocal_path?: string | null;
      vocal_question?: string | null;
      vocal_ms?: number | null;
      verification_level?: number | null;
    };

    const nowIso = new Date().toISOString();
    const seuilMs = Date.now() - 15 * 60 * 1000;
    const seuilIso = new Date(seuilMs).toISOString();

    const [{ data: full50, error: err50 }, { data: boosts }, { data: abos }, { data: swipesRecents }] = await Promise.all([
      db.from('profiles')
        .select('id,birth_date,situation_pro,enfants,enfants_nb,tabac,alcool,religion,updated_at,presence_visible,style_vie,premier_rdv,musique,lieux_favoris,origine_pays,sejour_pays,sejour_ville,sejour_fin,vocal_path,vocal_question,vocal_ms,verification_level')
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

    let rows = (full50 ?? []) as Row[];
    let migration50Active = !err50;

    if (err50) {
      const { data: full49, error: err49 } = await db
        .from('profiles')
        .select('id,birth_date,enfants,religion,updated_at,presence_visible,style_vie,premier_rdv,musique,lieux_favoris,verification_level')
        .in('id', uniques);
      if (!err49) {
        rows = (full49 ?? []) as Row[];
      } else {
        const { data: mid, error: errMid } = await db
          .from('profiles')
          .select('id,birth_date,enfants,religion,updated_at,presence_visible,verification_level')
          .in('id', uniques);
        if (!errMid) {
          rows = (mid ?? []) as Row[];
        } else {
          const { data: base } = await db
            .from('profiles')
            .select('id,birth_date,enfants,religion,updated_at,verification_level')
            .in('id', uniques);
          rows = (base ?? []) as Row[];
        }
      }
    }

    // Résolution des vocaux de profil (via colonne 0050 ou inspection légère du dossier Storage si <= 16 profils)
    const vocauxChemins = new Map<string, { path: string; ms: number; question: string }>();
    for (const r of rows) {
      if (r.vocal_path) {
        vocauxChemins.set(r.id, {
          path: r.vocal_path,
          ms: r.vocal_ms ?? 6000,
          question: r.vocal_question ?? 'voix',
        });
      }
    }

    if (aCleAdmin && !migration50Active && uniques.length <= 16) {
      await Promise.all(
        uniques.map(async (uid) => {
          if (vocauxChemins.has(uid)) return;
          try {
            const { data: files } = await db.storage.from('chat').list(`profil-vocal/${uid}`, { limit: 3 });
            const f = (files ?? []).find((x) => x.name.startsWith('intro_'));
            if (f) {
              const info = decoderNomVocal(f.name);
              vocauxChemins.set(uid, {
                path: `profil-vocal/${uid}/${f.name}`,
                ms: info.ms,
                question: info.question,
              });
            }
          } catch {
            // Pas de vocal
          }
        }),
      );
    }

    const urlsVocaux = new Map<string, string>();
    if (aCleAdmin && vocauxChemins.size > 0) {
      const chemins = Array.from(vocauxChemins.values()).map((v) => v.path);
      try {
        const { data: signees } = await db.storage.from('chat').createSignedUrls(chemins, 3600);
        for (const s of signees ?? []) {
          if (s.path && s.signedUrl) urlsVocaux.set(s.path, s.signedUrl);
        }
      } catch {
        // Signature optionnelle
      }
    }

    const boostSet = new Set((boosts ?? []).map((b: { user_id: string }) => b.user_id));
    const premSet = new Set((abos ?? []).map((s: { user_id: string }) => s.user_id));
    const actifsSet = new Set((swipesRecents ?? []).map((s: { from_user: string }) => s.from_user));

    for (const r of rows) {
      const visible = r.presence_visible !== false;
      const majRecente = Boolean(r.updated_at && new Date(r.updated_at).getTime() >= seuilMs);
      const { lieux, meta } = extraireLieuxEtDiaspora(r.lieux_favoris);
      const voc = vocauxChemins.get(r.id);
      const vocUrl = voc ? urlsVocaux.get(voc.path) ?? null : null;
      // Racines & prochain séjour : réservés aux profils certifiés (pièce d'identité validée, niveau 3).
      const certifie = (r.verification_level ?? 0) >= 3;

      out.set(r.id, {
        astro: signeAstro(r.birth_date),
        anniversaire: estAnniversaire(r.birth_date),
        situation_pro: r.situation_pro ?? null,
        presence_visible: visible,
        en_ligne: visible && (majRecente || actifsSet.has(r.id)),
        booste: boostSet.has(r.id),
        ...(aCleAdmin ? { premium: premSet.has(r.id) } : {}),
        style_vie: r.style_vie ?? null,
        premier_rdv: r.premier_rdv ?? null,
        musique: r.musique ?? null,
        enfants: r.enfants ?? null,
        enfants_nb: r.enfants_nb ?? null,
        tabac: r.tabac ?? null,
        alcool: r.alcool ?? null,
        religion: r.religion ?? null,
        lieux_favoris: lieux,
        origine_pays: certifie ? (r.origine_pays ?? meta?.op ?? null) : null,
        sejour_pays: certifie ? (r.sejour_pays ?? meta?.sp ?? null) : null,
        sejour_ville: certifie ? (r.sejour_ville ?? meta?.sv ?? null) : null,
        sejour_fin: certifie ? (r.sejour_fin ?? meta?.sf ?? null) : null,
        vocal_url: vocUrl,
        vocal_ms: vocUrl && voc ? voc.ms : null,
        vocal_question: vocUrl && voc ? voc.question : null,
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

  const profilsParId = new Map<string, ProfilRow>();
  const photosParId = new Map<string, string[]>();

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
