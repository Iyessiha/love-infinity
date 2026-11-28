import { supabaseAdmin } from '@/lib/supabase/admin';

/** Envoi d'emails via Resend (API REST, sans SDK). Sans RESEND_API_KEY, rien n'est envoyé et rien ne casse. */
const SITE = () => (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://loveinfinity.app').replace(/\/$/, '');
const DE = () => process.env.EMAIL_FROM ?? 'Love Infinity <onboarding@resend.dev>';

export type Mail = { to: string; sujet: string; titre: string; texte: string; bouton?: { label: string; href: string } };

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));

function html(m: Mail) {
  const bouton = m.bouton ? `<p style="margin:26px 0 0"><a href="${esc(m.bouton.href)}" style="display:inline-block;background:#E8873A;color:#33081F;font-weight:800;text-decoration:none;border-radius:999px;padding:14px 28px">${esc(m.bouton.label)}</a></p>` : '';
  return `<!doctype html><html lang="fr"><body style="margin:0;background:#FBF6EE;font-family:Nunito,Arial,sans-serif;color:#2B1B22">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" style="max-width:520px;background:#fff;border-radius:20px;overflow:hidden">
<tr><td style="background:#4A0E2E;padding:22px 28px;color:#F7B042;font:700 22px Georgia,serif">Love Infinity</td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 12px;font:700 24px Georgia,serif;color:#4A0E2E">${esc(m.titre)}</h1>
<p style="margin:0;font-size:16px;line-height:1.55">${esc(m.texte).replace(/\n/g, '<br>')}</p>${bouton}
</td></tr>
<tr><td style="padding:16px 28px 24px;font-size:12px;color:#8A7780">Ici, tout le monde est vrai. Tu reçois cet email parce que tu as un compte Love Infinity.</td></tr>
</table></td></tr></table></body></html>`;
}

export async function envoyer(m: Mail): Promise<boolean> {
  const cle = process.env.RESEND_API_KEY;
  if (!cle) return false;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: DE(), to: [m.to], subject: m.sujet, html: html(m), text: `${m.titre}\n\n${m.texte}${m.bouton ? `\n\n${m.bouton.label} : ${m.bouton.href}` : ''}` }),
    });
    return r.ok;
  } catch { return false; }
}

async function adresse(userId: string): Promise<{ email: string; prenom: string } | null> {
  try {
    const db = supabaseAdmin();
    const [{ data: u }, { data: p }] = await Promise.all([db.auth.admin.getUserById(userId), db.from('profiles').select('prenom').eq('id', userId).maybeSingle()]);
    return u.user?.email ? { email: u.user.email, prenom: p?.prenom ?? '' } : null;
  } catch { return null; }
}

const salut = (prenom: string) => (prenom ? `Bonjour ${prenom},` : 'Bonjour,');

export async function emailBienvenue(userId: string) {
  const a = await adresse(userId); if (!a) return;
  await envoyer({ to: a.email, sujet: 'Bienvenue sur Love Infinity', titre: 'Bienvenue !', texte: `${salut(a.prenom)}\nTon compte est créé. Il te reste à vérifier ton numéro, puis ton profil : c’est ce qui rend Love Infinity différent. Ici, tout le monde est vrai.`, bouton: { label: 'Continuer mon inscription', href: `${SITE()}/espace` } });
}
export async function emailMatch(userId: string, avec: string, matchId: string | null) {
  const a = await adresse(userId); if (!a) return;
  await envoyer({ to: a.email, sujet: `Vous avez un match avec ${avec} 💕`, titre: 'C’est un match !', texte: `${salut(a.prenom)}\nToi et ${avec} vous êtes plu. Brise la glace, un premier message suffit.`, bouton: { label: `Écrire à ${avec}`, href: `${SITE()}/matchs${matchId ? `/${matchId}` : ''}` } });
}
export async function emailVerification(userId: string) {
  const a = await adresse(userId); if (!a) return;
  await envoyer({ to: a.email, sujet: 'Ta vérification est validée', titre: 'Vérification validée ✔', texte: `${salut(a.prenom)}\nBonne nouvelle : ta vérification est validée. Ton profil gagne en confiance et tu peux aller plus loin dans l’application.`, bouton: { label: 'Ouvrir Love Infinity', href: `${SITE()}/decouvrir` } });
}
export async function emailPaiement(userId: string, plan: string, jusquau: string) {
  const a = await adresse(userId); if (!a) return;
  await envoyer({ to: a.email, sujet: 'Paiement reçu, merci !', titre: 'Paiement confirmé', texte: `${salut(a.prenom)}\nNous avons bien reçu ton paiement. Ton offre ${plan} est active jusqu’au ${jusquau}.`, bouton: { label: 'Voir mon abonnement', href: `${SITE()}/abonnement` } });
}
