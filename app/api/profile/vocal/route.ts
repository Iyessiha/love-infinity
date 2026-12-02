import { NextResponse } from 'next/server';
import { getT } from '@/lib/lang';
import { QUESTIONS_VOCALES, type QuestionVocale } from '@/lib/profile';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { supabaseServer } from '@/lib/supabase/server';

const MAX_BYTES = 2_600_000;
const MIMES_AUTORISES = new Map<string, string>([
  ['audio/webm', 'webm'],
  ['audio/mp4', 'm4a'],
  ['audio/ogg', 'ogg'],
  ['audio/mpeg', 'mp3'],
  ['audio/aac', 'aac'],
]);

const rep = (status: number, body: Record<string, unknown>) => NextResponse.json(body, { status });

/** Enregistre la présentation vocale de 15 s du profil (stockée en privé dans le bucket `chat` sous `profil-vocal/{userId}/`). */
export async function POST(req: Request) {
  const t = await getT();
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return rep(401, { ok: false, message: t('err.login') });

  const form = await req.formData().catch(() => null);
  if (!form) return rep(400, { ok: false, message: t('err.badreq') });

  const fichier = form.get('audio');
  if (!(fichier instanceof Blob) || fichier.size < 400 || fichier.size > MAX_BYTES) {
    return rep(400, { ok: false, message: t('err.badreq') });
  }

  const mimeBase = (fichier.type || 'audio/webm').split(';')[0].trim().toLowerCase();
  const ext = MIMES_AUTORISES.get(mimeBase);
  if (!ext) return rep(400, { ok: false, message: t('err.badreq') });

  const msRaw = Number(form.get('ms') ?? 5000);
  const ms = Math.max(800, Math.min(16000, Math.round(Number.isFinite(msRaw) ? msRaw : 5000)));
  const qRaw = String(form.get('question') ?? 'voix').trim();
  const question: QuestionVocale = (QUESTIONS_VOCALES as readonly string[]).includes(qRaw)
    ? (qRaw as QuestionVocale)
    : 'voix';

  const admin = supabaseAdmin();
  const dossier = `profil-vocal/${user.id}`;

  // Nettoie tout ancien vocal du profil avant d'enregistrer le nouveau
  try {
    const { data: anciens } = await admin.storage.from('chat').list(dossier, { limit: 20 });
    if (anciens?.length) {
      await admin.storage.from('chat').remove(anciens.map((f) => `${dossier}/${f.name}`));
    }
  } catch {
    // Dossier pas encore créé : ignoré
  }

  const nomFichier = `intro_${ms}_${question}_${Date.now()}.${ext}`;
  const chemin = `${dossier}/${nomFichier}`;
  const buf = Buffer.from(await fichier.arrayBuffer());

  const { error: upErr } = await admin.storage.from('chat').upload(chemin, buf, {
    contentType: mimeBase,
    upsert: true,
  });
  if (upErr) return rep(500, { ok: false, message: t('err.save') });

  // Met aussi à jour les colonnes dédiées si la migration 0050 est présente (tolère son absence)
  try {
    await admin
      .from('profiles')
      .update({ vocal_path: chemin, vocal_question: question, vocal_ms: ms })
      .eq('id', user.id);
  } catch {
    // Colonnes optionnelles tant que 0050 n'est pas jouée
  }

  const { data: signe } = await admin.storage.from('chat').createSignedUrl(chemin, 3600);
  return rep(200, {
    ok: true,
    url: signe?.signedUrl ?? null,
    ms,
    question,
  });
}

/** Supprime la présentation vocale du profil. */
export async function DELETE() {
  const t = await getT();
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return rep(401, { ok: false, message: t('err.login') });

  const admin = supabaseAdmin();
  const dossier = `profil-vocal/${user.id}`;

  try {
    const { data: anciens } = await admin.storage.from('chat').list(dossier, { limit: 20 });
    if (anciens?.length) {
      await admin.storage.from('chat').remove(anciens.map((f) => `${dossier}/${f.name}`));
    }
  } catch {
    // Rien à supprimer
  }

  try {
    await admin
      .from('profiles')
      .update({ vocal_path: null, vocal_question: null, vocal_ms: null })
      .eq('id', user.id);
  } catch {
    // Colonnes optionnelles
  }

  return rep(200, { ok: true });
}
