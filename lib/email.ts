import { supabaseAdmin } from '@/lib/supabase/admin';

/** Envoi d'emails via Resend (API REST, sans SDK). Sans RESEND_API_KEY, rien n'est envoyé et rien ne casse. */
const SITE = () => (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://loveinfinity.app').replace(/\/$/, '');
/** Adresses d'envoi : avec EMAIL_DOMAIN (domaine vérifié dans Resend), noreply@ / bienvenue@ ; les réponses vont à contact@. Sinon EMAIL_FROM, sinon l'adresse d'essai de Resend. */
type Expediteur = 'noreply' | 'bienvenue';
const DE = (e: Expediteur) => {
  const d = process.env.EMAIL_DOMAIN;
  return d ? `Love Infinity <${e}@${d}>` : (process.env.EMAIL_FROM ?? 'Love Infinity <onboarding@resend.dev>');
};
const REPONDRE = () => (process.env.EMAIL_DOMAIN ? `contact@${process.env.EMAIL_DOMAIN}` : undefined);

export type Mail = { de?: Expediteur; lang?: 'fr' | 'en'; to: string; sujet: string; titre: string; texte: string; bouton?: { label: string; href: string } };

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));

function html(m: Mail) {
  const bouton = m.bouton ? `<p style="margin:26px 0 0"><a href="${esc(m.bouton.href)}" style="display:inline-block;background:#E8873A;color:#33081F;font-weight:800;text-decoration:none;border-radius:999px;padding:14px 28px">${esc(m.bouton.label)}</a></p>` : '';
  return `<!doctype html><html lang="${m.lang ?? 'fr'}"><body style="margin:0;background:#FBF6EE;font-family:Nunito,Arial,sans-serif;color:#2B1B22">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" style="max-width:520px;background:#fff;border-radius:20px;overflow:hidden">
<tr><td style="background:#4A0E2E;padding:18px 28px"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="padding-right:12px"><img src="${SITE()}/icon-192.png" width="44" height="44" alt="Love Infinity" style="display:block;border-radius:11px"></td><td style="color:#F7B042;font:700 22px Georgia,serif">Love Infinity</td></tr></table></td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 12px;font:700 24px Georgia,serif;color:#4A0E2E">${esc(m.titre)}</h1>
<p style="margin:0;font-size:16px;line-height:1.55">${esc(m.texte).replace(/\n/g, '<br>')}</p>${bouton}
</td></tr>
<tr><td style="padding:16px 28px 24px;font-size:12px;color:#8A7780">${m.lang === 'en' ? 'Here, everyone is real. You are receiving this email because you have a Love Infinity account.' : 'Ici, tout le monde est vrai. Tu reçois cet email parce que tu as un compte Love Infinity.'}</td></tr>
</table></td></tr></table></body></html>`;
}

export async function envoyer(m: Mail): Promise<boolean> {
  const cle = process.env.RESEND_API_KEY;
  if (!cle) return false;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: DE(m.de ?? 'noreply'), reply_to: REPONDRE(), to: [m.to], subject: m.sujet, html: html(m), text: `${m.titre}\n\n${m.texte}${m.bouton ? `\n\n${m.bouton.label} : ${m.bouton.href}` : ''}` }),
    });
    return r.ok;
  } catch { return false; }
}

type Dest = { email: string; prenom: string; lang: 'fr' | 'en' };
async function adresse(userId: string): Promise<Dest | null> {
  try {
    const db = supabaseAdmin();
    const [{ data: u }, { data: p }] = await Promise.all([db.auth.admin.getUserById(userId), db.from('profiles').select('prenom,lang').eq('id', userId).maybeSingle()]);
    return u.user?.email ? { email: u.user.email, prenom: p?.prenom ?? '', lang: p?.lang === 'en' ? 'en' : 'fr' } : null;
  } catch { return null; }
}

const salut = (a: Dest) => (a.lang === 'en' ? (a.prenom ? `Hi ${a.prenom},` : 'Hi,') : (a.prenom ? `Bonjour ${a.prenom},` : 'Bonjour,'));
const choix = <T,>(a: Dest, fr: T, en: T) => (a.lang === 'en' ? en : fr);

export async function emailBienvenue(userId: string) {
  const a = await adresse(userId); if (!a) return;
  await envoyer({ de: 'bienvenue', lang: a.lang, to: a.email,
    sujet: choix(a, 'Bienvenue sur Love Infinity', 'Welcome to Love Infinity'),
    titre: choix(a, 'Bienvenue !', 'Welcome!'),
    texte: `${salut(a)}\n${choix(a, 'Ton compte est créé. Il te reste à vérifier ton numéro, puis ton profil : c’est ce qui rend Love Infinity différent. Ici, tout le monde est vrai.', 'Your account is created. You still need to verify your number, then your profile: that is what makes Love Infinity different. Here, everyone is real.')}`,
    bouton: { label: choix(a, 'Continuer mon inscription', 'Continue signing up'), href: `${SITE()}/espace` } });
}
export async function emailMatch(userId: string, avec: string, matchId: string | null) {
  const a = await adresse(userId); if (!a) return;
  await envoyer({ lang: a.lang, to: a.email,
    sujet: choix(a, `Vous avez un match avec ${avec} 💕`, `You have a match with ${avec} 💕`),
    titre: choix(a, 'C’est un match !', 'It’s a match!'),
    texte: `${salut(a)}\n${choix(a, `Toi et ${avec} vous êtes plu. Brise la glace, un premier message suffit.`, `You and ${avec} liked each other. Break the ice, one message is enough.`)}`,
    bouton: { label: choix(a, `Écrire à ${avec}`, `Message ${avec}`), href: `${SITE()}/matchs${matchId ? `/${matchId}` : ''}` } });
}
export async function emailVerification(userId: string) {
  const a = await adresse(userId); if (!a) return;
  await envoyer({ lang: a.lang, to: a.email,
    sujet: choix(a, 'Ta vérification est validée', 'Your verification is approved'),
    titre: choix(a, 'Vérification validée ✔', 'Verification approved ✔'),
    texte: `${salut(a)}\n${choix(a, 'Bonne nouvelle : ta vérification est validée. Ton profil gagne en confiance et tu peux aller plus loin dans l’application.', 'Good news: your verification is approved. Your profile gains trust and you can go further in the app.')}`,
    bouton: { label: choix(a, 'Ouvrir Love Infinity', 'Open Love Infinity'), href: `${SITE()}/decouvrir` } });
}
export async function emailPaiement(userId: string, planCode: 'essentiel' | 'premium', expire: string) {
  const a = await adresse(userId); if (!a) return;
  const plan = planCode === 'premium' ? 'Premium' : choix(a, 'Essentiel', 'Essential');
  const jusquau = new Date(expire).toLocaleDateString(a.lang === 'en' ? 'en-GB' : 'fr-FR', { timeZone: 'Africa/Abidjan' });
  await envoyer({ lang: a.lang, to: a.email,
    sujet: choix(a, 'Paiement reçu, merci !', 'Payment received, thank you!'),
    titre: choix(a, 'Paiement confirmé', 'Payment confirmed'),
    texte: `${salut(a)}\n${choix(a, `Nous avons bien reçu ton paiement. Ton offre ${plan} est active jusqu’au ${jusquau}.`, `We have received your payment. Your ${plan} plan is active until ${jusquau}.`)}`,
    bouton: { label: choix(a, 'Voir mon abonnement', 'View my subscription'), href: `${SITE()}/abonnement` } });
}
