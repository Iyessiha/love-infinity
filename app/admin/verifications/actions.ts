'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { emailDecisions, emailSelfieNonRecu, type Decision } from '@/lib/email';
import { pousser } from '@/lib/push';
import { requireAdmin } from '@/lib/admin';
import { supabaseServer } from '@/lib/supabase/server';
import { RAISONS_PAR_TYPE, type Kind } from '@/lib/verification';

type Client = Awaited<ReturnType<typeof supabaseServer>>;

/** Applique une décision, puis supprime les fichiers sensibles de la demande. Seul un administrateur peut aboutir. */
async function appliquer(supabase: Client, id: string, decision: 'approved' | 'rejected', raison: string | null): Promise<'ok' | 'sans_element' | 'erreur'> {
  const { data: fichiers } = await supabase.from('verification_files').select('file_path').eq('verification_id', id);
  // Chemins des photos en attente, lus avant la décision (la base les retire de la file au refus).
  const { data: enAttente } = await supabaseAdmin().from('verifications').select('user_id, kind').eq('id', id).maybeSingle();
  const refusees: string[] = [];
  if (decision === 'rejected' && enAttente?.kind === 'photos') {
    const { data: lignes } = await supabaseAdmin().from('photos_en_attente').select('path').eq('user_id', enAttente.user_id);
    refusees.push(...(lignes ?? []).map((l) => l.path));
  }
  const { error } = await supabase.rpc('decider_verification', { p_id: id, p_decision: decision, p_reason: raison });
  if (error) return error.message.includes('sans_element') ? 'sans_element' : 'erreur';
  const { data: v } = await supabaseAdmin().from('verifications').select('user_id, kind').eq('id', id).maybeSingle();
  // Photos refusées : on efface aussi les fichiers du stockage (elles étaient retirées de la file par la base).
  if (decision === 'rejected' && v?.kind === 'photos' && refusees.length) await supabaseAdmin().storage.from('photos').remove(refusees);
  if (v?.user_id) {
    after(() => pousser(v.user_id, 'compte', (l) => (decision === 'approved'
      ? { titre: 'Love Infinity', corps: l === 'en' ? 'Your profile is verified. Your badge is now visible.' : 'Ton profil est vérifié. Ton badge est maintenant visible.', url: '/moi', tag: 'verif' }
      : { titre: 'Love Infinity', corps: l === 'en' ? 'Your verification needs another try. Open the app to see why.' : 'Ta vérification n’a pas pu être validée. Ouvre l’app pour voir pourquoi.', url: '/verification', tag: 'verif' }), `verif:${id}`));
  }
  const chemins = (fichiers ?? []).map((f) => f.file_path);
  if (chemins.length) await supabase.storage.from('verifications').remove(chemins);
  await supabase.from('verification_files').delete().eq('verification_id', id);
  return 'ok';
}

/** Après une décision : dossier suivant dans la file (même filtre), ou retour à la file si elle est vide. */
async function suite(supabase: Client, userId: string, kind: string, msg: string) {
  revalidatePath('/admin', 'layout');
  const k = ['photos', 'selfie', 'document'].includes(kind) ? kind : null;
  const { data: suivant } = await supabase.rpc('admin_verif_suivant', { p_exclure: userId, p_kind: k });
  const q = `m=${msg}${k ? `&kind=${k}` : ''}`;
  redirect(suivant ? `/admin/verifications/${suivant}?${q}` : `/admin/verifications?${q}&fini=1`);
}

/** Valide ou refuse une demande précise (photos, selfie ou pièce). */
export async function decider(formData: FormData) {
  const id = String(formData.get('id'));
  const userId = String(formData.get('userId'));
  const lu = formData.get('decision');
  // Jamais de refus par défaut : si la décision est absente, on ne fait rien et on signale l’erreur.
  if (lu !== 'approved' && lu !== 'rejected') redirect(`/admin/verifications/${userId}?m=erreur`);
  const decision = lu;
  const kind = String(formData.get('kind')) as Kind;
  const filtre = String(formData.get('filtre') || '');
  const choisie = String(formData.get('raison') || 'Autre');
  const raison = decision === 'rejected' ? (RAISONS_PAR_TYPE[kind]?.includes(choisie) ? choisie : 'Autre') : null;
  const supabase = await supabaseServer();
  const ok = await appliquer(supabase, id, decision, raison);
  if (ok !== 'ok') redirect(`/admin/verifications/${userId}?m=${ok === 'sans_element' ? 'sanselement' : 'erreur'}`);

  // Un seul mail pour cette décision.
  const decisions: Decision[] = [{ kind, decision, raison }];
  after(() => emailDecisions(userId, decisions));

  // Reste-t-il d'autres demandes pour ce membre ? Alors on reste sur son dossier.
  const { count } = await supabase.from('verifications').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('status', 'pending');
  if ((count ?? 0) > 0) {
    revalidatePath('/admin', 'layout');
    redirect(`/admin/verifications/${userId}?m=${decision}${filtre ? `&kind=${filtre}` : ''}`);
  }
  await suite(supabase, userId, filtre, decision);
}

/** Boutons séparés : la décision est fixée par le bouton lui-même, sans dépendre du navigateur. */
export async function valider(formData: FormData) {
  formData.set('decision', 'approved');
  return decider(formData);
}

export async function refuser(formData: FormData) {
  formData.set('decision', 'rejected');
  return decider(formData);
}

/** Valide d'un coup toutes les demandes en attente d'un membre : un seul mail récapitulatif. */
export async function toutValider(formData: FormData) {
  const userId = String(formData.get('userId'));
  const filtre = String(formData.get('filtre') || '');
  const supabase = await supabaseServer();
  const { data: demandes } = await supabase.from('verifications').select('id, kind').eq('user_id', userId).eq('status', 'pending');
  let echec = false;
  const decisions: Decision[] = [];
  for (const d of demandes ?? []) {
    if ((await appliquer(supabase, d.id, 'approved', null)) === 'ok') decisions.push({ kind: d.kind as Kind, decision: 'approved' });
    else echec = true;
  }
  if (decisions.length) after(() => emailDecisions(userId, decisions));
  if (echec) redirect(`/admin/verifications/${userId}?m=erreur`);
  await suite(supabase, userId, filtre, 'approved');
}

/** Envoie au membre le mail « vidéo non reçue » et annule sa demande vide (selfie sans fichier) : il peut recommencer tout de suite. */
export async function mailSelfieNonRecu(formData: FormData) {
  const userId = String(formData.get('userId'));
  await requireAdmin();
  const ok = await emailSelfieNonRecu(userId);
  await supabaseAdmin().rpc('annuler_demandes_vides', { p_user: userId, p_kind: 'selfie' });
  revalidatePath('/admin', 'layout');
  redirect(`/admin/verifications/${userId}?m=${ok ? 'mail' : 'mailerr'}`);
}

/** Annule les demandes vides (aucun fichier reçu) d'un membre : il peut recommencer immédiatement. */
export async function annulerDemandesVides(formData: FormData) {
  const userId = String(formData.get('userId'));
  const kindRaw = String(formData.get('kind') || 'selfie');
  const kind = kindRaw === 'document' ? 'document' : 'selfie';
  await requireAdmin();
  const { error } = await supabaseAdmin().rpc('annuler_demandes_vides', { p_user: userId, p_kind: kind });
  revalidatePath('/admin', 'layout');
  redirect(`/admin/verifications/${userId}?m=${error ? 'erreur' : 'annulee'}`);
}
