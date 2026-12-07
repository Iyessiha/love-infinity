import { getT } from '@/lib/lang';
import { NextResponse } from 'next/server';
import { Etape4, SCHEMAS } from '@/lib/profile';
import { supabaseServer } from '@/lib/supabase/server';

const rep = (status: number, body: Record<string, unknown>) => NextResponse.json(body, { status });

const estColonneManquante = (code?: string) =>
  code === '42703' || code === 'PGRST204' || code === '42501';

/** Enregistre une étape du profil. RLS : chacun ne modifie que son profil, et seulement les colonnes autorisées. */
export async function POST(req: Request) {
  const t = await getT();
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return rep(401, { ok: false, message: t('err.login') });

  const body = await req.json().catch(() => null);
  const step = Number(body?.step) as 1 | 2 | 3 | 4;
  const schema = SCHEMAS[step];
  if (!schema) return rep(400, { ok: false, message: t('err.step') });

  const parsed = schema.safeParse(body.data);
  if (!parsed.success) {
    return rep(400, { ok: false, message: t('err.fields'), champs: parsed.error.flatten().fieldErrors });
  }

  const donnees: Record<string, unknown> = { ...parsed.data };
  // Le nombre d'enfants n'a de sens que pour « J'en ai » : on l'efface sinon, côté serveur (clients anciens compris).
  if (step === 3 && donnees.enfants !== 'jai') donnees.enfants_nb = null;
  // Racines & prochain séjour : réservés aux profils certifiés (pièce d'identité validée, niveau 3).
  if (step === 4 && (donnees.origine_pays || donnees.sejour_pays)) {
    const { data: pr } = await supabase.from('profiles').select('verification_level').eq('id', user.id).maybeSingle();
    if ((pr?.verification_level ?? 0) < 3) {
      donnees.origine_pays = null;
      donnees.sejour_pays = null;
      donnees.sejour_ville = null;
      donnees.sejour_fin = null;
    }
  }

  const { error } = await supabase.from('profiles').update(donnees).eq('id', user.id);
  if (error) {
    if (step === 3 && estColonneManquante(error.code)) {
      // Repli transparent si la migration 0070 (enfants_nb) n'est pas encore appliquée : le reste de l'étape est sauvegardé.
      const { enfants_nb: _ignore, ...reste } = donnees;
      const { error: err3 } = await supabase.from('profiles').update(reste).eq('id', user.id);
      if (!err3) return rep(200, { ok: true });
    }
    if (step === 4 && estColonneManquante(error.code)) {
      // Repli transparent si la migration 0050 n'est pas encore appliquée : conserve origines & séjour dans lieux_favoris (0049)
      const d4 = donnees as unknown as z.infer<typeof Etape4>;
      const aDiaspora = Boolean(d4.origine_pays || d4.sejour_pays || d4.sejour_ville || d4.sejour_fin);
      const lieuxAvecMeta = aDiaspora
        ? [
            ...d4.lieux_favoris,
            {
              nom: JSON.stringify({
                op: d4.origine_pays ?? null,
                sp: d4.sejour_pays ?? null,
                sv: d4.sejour_ville ?? null,
                sf: d4.sejour_fin ?? null,
              }),
              type: '__diaspora',
            },
          ]
        : d4.lieux_favoris;

      const { error: err49 } = await supabase
        .from('profiles')
        .update({
          style_vie: d4.style_vie,
          premier_rdv: d4.premier_rdv,
          musique: d4.musique,
          lieux_favoris: lieuxAvecMeta,
        })
        .eq('id', user.id);

      if (!err49 || estColonneManquante(err49.code)) return rep(200, { ok: true });
    }
    return rep(500, { ok: false, message: t('err.save') });
  }
  return rep(200, { ok: true });
}

import type { z } from 'zod';
