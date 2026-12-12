import { NextResponse, after } from 'next/server';
import { emailBienvenue } from '@/lib/email';
import { supabaseServer } from '@/lib/supabase/server';

/**
 * Lien cliqué dans un email : échange le code contre une session, puis renvoie vers la suite de l'inscription.
 *  • Mot de passe oublié (next=/nouveau-mot-de-passe) : destination inchangée.
 *  • Inscription : /espace calcule la première étape non faite (téléphone, profil, à propos, style de vie,
 *    vérification, découverte). Un membre déjà connecté (double clic, lien déjà utilisé) repart aussi de là.
 *  • Code inutilisable — typiquement lien ouvert dans un autre navigateur ou sur un autre appareil que celui de
 *    l'inscription (le vérificateur PKCE manque) : l'email a malgré tout été confirmé par Supabase au clic, on
 *    propose donc de se connecter (message dédié) plutôt que de revenir au formulaire d'inscription.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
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
      // Connexion Google : cette route est appelée à chaque connexion, l'email de bienvenue ne part donc que
      // pour un compte tout juste créé (sinon il repartirait à chaque reconnexion).
      const compteToutJuste = user ? Date.now() - new Date(user.created_at).getTime() < 5 * 60_000 : false;
      if (user && (user.app_metadata?.provider !== 'google' || compteToutJuste)) after(() => emailBienvenue(user.id));
      return vers('/espace');
    }
  }

  // Pas de code exploitable : une session déjà présente suffit à reprendre ; sinon (lien ouvert ailleurs que
  // lors de l'inscription) l'email est confirmé mais il faut se connecter ; sans code du tout, lien expiré.
  const { data: { user } } = await supabase.auth.getUser();
  return vers(user ? '/espace' : code ? '/connexion?confirme=1' : '/inscription?lien=invalide');
}
