import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import { getLang } from '@/lib/lang';

/** Page protégée : renvoie l'utilisateur connecté ou redirige vers la connexion. */
export async function requireUser() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/connexion');
  return { supabase, user };
}

/** Page réservée aux comptes complets : sans pays et numéro de téléphone enregistrés, retour à l'étape téléphone. */
export async function requireComplet() {
  const { supabase, user } = await requireUser();
  const { data: profil } = await supabase.from('profiles').select('phone_e164, account_status, lang').eq('id', user.id).maybeSingle();
  if (profil?.account_status === 'suspended' || profil?.account_status === 'banned') redirect('/compte-suspendu');
  if (!profil?.phone_e164) redirect('/telephone');
  // La langue utilisée devient celle du membre (e-mails inclus).
  const lang = await getLang();
  if (profil.lang !== lang) await supabase.rpc('definir_langue', { p_lang: lang });
  return { supabase, user, profil };
}

/** Pages de découverte : seuls les comptes actifs (photo et vidéo selfie validées, ou pièce exigée par l'équipe) y accèdent. Les autres vont à la page Vérification. */
export async function requireActif() {
  const ctx = await requireComplet();
  if (ctx.profil?.account_status !== 'active') redirect('/verification');
  return ctx;
}
