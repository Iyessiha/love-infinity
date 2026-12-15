import { NextResponse, after } from 'next/server';
import { emailBienvenueUneFois } from '@/lib/email';
import { supabaseServer } from '@/lib/supabase/server';

/**
 * Lien cliqué dans un email : échange le code contre une session, puis renvoie vers la suite de l'inscription.
 *  • Mot de passe oublié (next=/nouveau-mot-de-passe) : destination inchangée.
 *  • Inscription : /espace calcule la première étape non faite (téléphone, profil, à propos, style de vie,
 *    vérification, découverte). Un membre déjà connecté (double clic, lien déjà utilisé) repart aussi de là.
 *  • Code inutilisable — typiquement lien ouvert dans un autre navigateur ou sur un autre appareil que celui de
 *    l'inscription (le vérificateur PKCE manque) : l'email a malgré tout été confirmé par Supabase au clic, on
 *    propose donc de se connecter (message dédié) plutôt que de revenir au formulaire d'inscription.
 *  • Connexion Google : même échange de code (PKCE) ; sans code et avec ?error (annulation ou refus côté Google),
 *    retour à la connexion avec un message. La ligne de profil est créée par le trigger base comme pour tout
 *    compte ; le prénom et le nom fournis par Google sont recopiés une seule fois, si le profil est encore vide.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  // Après connexion (Google depuis la landing ou l'inscription) : page de CE site où reprendre, jamais une adresse externe.
  const next = url.searchParams.get('next');
  const suite = next && next.startsWith('/') && !next.startsWith('//') ? next : '/espace';
  const code = url.searchParams.get('code');
  const vers = (path: string) => NextResponse.redirect(new URL(path, url.origin));
  const supabase = await supabaseServer();

  if (url.searchParams.get('next') === '/nouveau-mot-de-passe') {
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return vers('/nouveau-mot-de-passe');
    }
    return vers('/mot-de-passe-oublie?lien=invalide');
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        after(() => emailBienvenueUneFois(user));
        if (user.app_metadata?.provider === 'google') await recopierNomGoogle(supabase, user.id, user.user_metadata ?? {});
      }
      return vers(suite);
    }
  }

  // Pas de code exploitable : une session déjà présente suffit à reprendre ; sinon (lien ouvert ailleurs que
  // lors de l'inscription) l'email est confirmé mais il faut se connecter ; sans code du tout, lien expiré.
  const { data: { user } } = await supabase.auth.getUser();
  if (user) return vers(suite);
  if (url.searchParams.get('error')) return vers('/connexion?erreur=google');
  return vers(code ? '/connexion?confirme=1' : '/inscription?lien=invalide');
}

/** Prénom et nom annoncés par Google, recopiés seulement si le profil n'en a pas encore (idempotent, un compte = un profil). */
async function recopierNomGoogle(supabase: Awaited<ReturnType<typeof supabaseServer>>, id: string, meta: Record<string, unknown>) {
  const nomComplet = String(meta.name ?? meta.full_name ?? '').trim();
  if (!nomComplet) return;
  const [prenom, ...reste] = nomComplet.split(/\s+/);
  await supabase.from('profiles')
    .update({ prenom, ...(reste.length ? { nom: reste.join(' ') } : {}) })
    .eq('id', id)
    .is('prenom', null);
}
