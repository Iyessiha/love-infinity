import { supabaseAdmin } from '@/lib/supabase/admin';
import { SITE } from '@/lib/site';
import { REACTIVATIONS, VOEUX, type Campagne } from '@/lib/reactivationTextes';

/** Envoi d'emails via Resend (API REST, sans SDK). Sans RESEND_API_KEY, rien n'est envoyé et rien ne casse. */
export const URL_SITE = (): string => (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.loveinfinity.app').replace(/\/+$/, '');
const RESEAUX = SITE.reseaux;
const SOCIAUX: [string, string][] = [
  ['YouTube', RESEAUX.youtube], ['Facebook', RESEAUX.facebook], ['Instagram', RESEAUX.instagram],
  ['TikTok', RESEAUX.tiktok], ['Snapchat', RESEAUX.snapchat],
];
/** Adresses d'envoi : avec EMAIL_DOMAIN (domaine vérifié dans Resend), noreply@ / bienvenue@ ; les réponses vont à contact@. Sinon EMAIL_FROM, sinon l'adresse d'essai de Resend. */
type Expediteur = 'noreply' | 'bienvenue';
const DE = (e: Expediteur) => {
  const d = process.env.EMAIL_DOMAIN;
  return d ? `loveinfinity <${e}@${d}>` : (process.env.EMAIL_FROM ?? 'loveinfinity <onboarding@resend.dev>');
};
const REPONDRE = () => (process.env.EMAIL_DOMAIN ? `contact@${process.env.EMAIL_DOMAIN}` : undefined);

export type Mail = {
  de?: Expediteur; lang?: 'fr' | 'en'; to: string; sujet: string; titre: string; texte: string;
  etapes?: string[]; astuce?: string; bouton?: { label: string; href: string };
  /** Aperçu affiché par la boîte mail après l'objet (sinon déduit du texte). */
  apercu?: string;
  /** Lien « Se désinscrire » (relances) : affiché en pied de mail et transmis à la messagerie. */
  desinscription?: string;
};

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));

// Palette Crème & Prune (identité loveinfinity)
const COUL = { prune: '#4A0E2E', prune2: '#6B1744', or: '#F7B042', orange: '#E8873A', creme: '#FBF6EE', texte: '#2B1B22', mute: '#8A7780' };

export function html(m: Mail) {
  const en = (m.lang ?? 'fr') === 'en';
  const sansSalut = m.texte.split('\n').slice(1).join(' ').replace(/\s+/g, ' ').trim();
  const apercu = esc((m.apercu ?? sansSalut ?? m.texte).slice(0, 140));

  const etapes = m.etapes?.length
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:22px;width:100%">${m.etapes.map((e, i) => `
<tr><td width="38" valign="top" style="padding-bottom:12px"><div style="width:30px;height:30px;border-radius:15px;background:${COUL.prune};color:${COUL.or};font:bold 14px Arial,Helvetica,sans-serif;text-align:center;line-height:30px">${i + 1}</div></td><td valign="top" style="padding:3px 0 12px;font-size:15px;line-height:1.55;color:${COUL.texte}">${esc(e)}</td></tr>`).join('')}
</table>`
    : '';
  const astuce = m.astuce
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:22px;width:100%"><tr><td style="padding:14px 16px;background:#FFF6EC;border-left:4px solid ${COUL.orange};border-radius:12px;font-size:14px;line-height:1.55;color:#6B4A3A">${esc(m.astuce)}</td></tr></table>`
    : '';
  const bouton = m.bouton
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:28px"><tr><td align="center" bgcolor="${COUL.orange}" style="border-radius:999px"><a href="${esc(m.bouton.href)}" style="display:inline-block;padding:15px 34px;color:#33081F;font:bold 16px Arial,Helvetica,sans-serif;text-decoration:none;border-radius:999px">${esc(m.bouton.label)}</a></td></tr></table>`
    : '';
  const liensSociaux = SOCIAUX.map(([nom, url]) => `<a href="${esc(url)}" style="color:${COUL.mute};text-decoration:none;margin:0 8px">${nom}</a>`).join('');

  return `<!doctype html>
<html lang="${en ? 'en' : 'fr'}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(m.sujet)}</title></head>
<body style="margin:0;padding:0;background:#F3EBE3;font-family:Arial,Helvetica,sans-serif;color:${COUL.texte}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${apercu}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#F3EBE3"><tr><td align="center" style="padding:32px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border-radius:24px;overflow:hidden">
<tr><td bgcolor="${COUL.prune}" style="background:linear-gradient(135deg,${COUL.prune} 0%,${COUL.prune2} 60%,#8A2470 100%);padding:26px 36px">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="padding-right:14px"><img src="${URL_SITE()}/brand/mark-blanc.png" width="42" height="42" alt="" style="display:block;width:42px;height:42px;border-radius:10px"></td>
<td><div style="color:${COUL.or};font:700 22px Georgia,'Times New Roman',serif;line-height:1.2">loveinfinity</div>
<div style="color:rgba(251,246,238,.78);font-size:12.5px;margin-top:2px">${en ? 'Verified dating, wherever we open.' : 'Des rencontres vérifiées, partout où nous ouvrons.'}</div></td>
</tr></table>
</td></tr>
<tr><td style="padding:34px 36px 10px">
<h1 style="margin:0 0 14px;font:700 26px Georgia,'Times New Roman',serif;line-height:1.25;color:${COUL.prune}">${esc(m.titre)}</h1>
<p style="margin:0;font-size:16px;line-height:1.6;color:${COUL.texte}">${esc(m.texte).replace(/\n/g, '<br>')}</p>
${etapes}${astuce}${bouton}
</td></tr>
<tr><td style="padding:26px 36px 30px;background:${COUL.creme};border-top:1px solid #EFE3DA">
<div style="color:${COUL.prune};font-weight:bold;font-size:13px">${en ? 'Here, everyone is real.' : 'Ici, tout le monde est vrai.'}</div>
<div style="margin-top:8px;font-size:12px;line-height:1.6;color:${COUL.mute}">${en ? 'You are receiving this email because you have a loveinfinity account. Manage your email preferences in ' : 'Tu reçois cet email parce que tu as un compte loveinfinity. Gère tes préférences d’emails dans '}<a href="${URL_SITE()}/moi/parametres" style="color:${COUL.mute};text-decoration:underline">${en ? 'Settings' : 'Paramètres'}</a>.${m.desinscription ? ` <a href="${esc(m.desinscription)}" style="color:${COUL.mute};text-decoration:underline">${en ? 'Unsubscribe from reminders' : 'Se désinscrire des relances'}</a>.` : ''}</div>
<div style="margin-top:16px;font-size:12.5px">${liensSociaux}</div>
<div style="margin-top:16px;font-size:11px;line-height:1.5;color:#A7959D">${esc(SITE.editeur)} · ${esc(SITE.siege.join(', '))}</div>
</td></tr>
</table>
</td></tr></table>
</body></html>`;
}

export async function envoyer(m: Mail): Promise<boolean> {
  const cle = process.env.RESEND_API_KEY;
  if (!cle) { console.warn('[email] RESEND_API_KEY absente : mail non envoyé'); return false; }
  try {
    const etapesTexte = m.etapes?.length ? `\n\n${m.etapes.map((e, i) => `${i + 1}. ${e}`).join('\n')}` : '';
    const astuceTexte = m.astuce ? `\n\n${m.astuce}` : '';
    const sociauxTexte = SOCIAUX.map(([nom, url]) => `${nom} : ${url}`).join('\n');
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: DE(m.de ?? 'noreply'), reply_to: REPONDRE(), to: [m.to], subject: m.sujet,
        html: html(m),
        ...(m.desinscription ? { headers: { 'List-Unsubscribe': `<${m.desinscription}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } } : {}),
        text: `${m.titre}\n\n${m.texte}${etapesTexte}${astuceTexte}${m.bouton ? `\n\n${m.bouton.label} : ${m.bouton.href}` : ''}${m.desinscription ? `\n\n${(m.lang ?? 'fr') === 'en' ? 'Unsubscribe' : 'Se désinscrire'} : ${m.desinscription}` : ''}\n\n${sociauxTexte}\n${SITE.editeur} · ${SITE.siege.join(', ')}`,
      }),
    });
    if (!r.ok) console.error('[email] envoi refusé', r.status, await r.text().catch(() => ''));
    return r.ok;
  } catch (e) { console.error('[email] erreur réseau', e); return false; }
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

export function mailBienvenue(a: Dest): Mail {
  return { de: 'bienvenue', lang: a.lang, to: a.email,
    sujet: choix(a, 'Bienvenue sur loveinfinity', 'Welcome to loveinfinity'),
    titre: choix(a, 'Bienvenue !', 'Welcome!'),
    texte: `${salut(a)}\n${choix(a, 'Ton compte est créé. Ici, tout le monde est vrai : chaque profil passe par une vérification, pour des rencontres sans mauvaises surprises. Il te reste quelques étapes rapides avant de commencer :', 'Your account is created. Here, everyone is real: every profile goes through verification, for dates without bad surprises. A few quick steps remain before you start:')}`,
    etapes: [
      choix(a, 'Vérifie ton numéro de téléphone (l’étape suivante).', 'Verify your phone number (the next step).'),
      choix(a, 'Complète ton profil : une photo claire, ta bio, tes centres d’intérêt.', 'Complete your profile: a clear photo, your bio, your interests.'),
      choix(a, 'Fais ta vidéo selfie : validée, elle débloque toute l’application et donne le badge « Vérifié ».', 'Record your video selfie: once approved, it unlocks the whole app and gives the “Verified” badge.'),
      choix(a, 'Facultatif : ta pièce d’identité donne le badge « Certifié », une visibilité prioritaire et 7 jours d’Essentiel offerts.', 'Optional: your ID document gives the “Certified” badge, priority visibility and 7 free days of Essential.'),
      choix(a, 'Découvre des profils près de toi et fais tes premiers matchs.', 'Discover profiles near you and make your first matches.'),
    ],
    astuce: choix(a,
      '💡 Pour ta sécurité : ne partage jamais d’informations bancaires ou de mots de passe avec un autre membre, et signale tout comportement suspect directement depuis son profil.',
      '💡 For your safety: never share banking details or passwords with another member, and report any suspicious behaviour directly from their profile.'),
    bouton: { label: choix(a, 'Continuer mon inscription', 'Continue signing up'), href: `${URL_SITE()}/espace` } };
}
export async function emailBienvenue(userId: string) {
  const a = await adresse(userId); if (!a) return;
  await envoyer(mailBienvenue(a));
}

/** Email de bienvenue envoyé une seule fois par compte (marque `bienvenue` dans les métadonnées), quel que soit le chemin : lien, code, Google. */
export async function emailBienvenueUneFois(user: { id: string; user_metadata?: Record<string, unknown> }) {
  if (user.user_metadata?.bienvenue) return;
  await emailBienvenue(user.id);
  await supabaseAdmin().auth.admin.updateUserById(user.id, { user_metadata: { bienvenue: true } });
}
export function mailMatch(a: Dest, avec: string, matchId: string | null): Mail {
  return { lang: a.lang, to: a.email,
    sujet: choix(a, `Vous avez un match avec ${avec} 💕`, `You have a match with ${avec} 💕`),
    titre: choix(a, 'C’est un match !', 'It’s a match!'),
    texte: `${salut(a)}\n${choix(a, `Toi et ${avec} vous êtes plu. Brise la glace, un premier message suffit.`, `You and ${avec} liked each other. Break the ice, one message is enough.`)}`,
    etapes: [
      choix(a, `Jette un œil au profil de ${avec} : une photo ou un centre d’intérêt commun est souvent le meilleur point de départ.`, `Take a look at ${avec}’s profile: a photo or a shared interest is often the best conversation starter.`),
      choix(a, 'Pose une question ouverte plutôt qu’un simple « salut ».', 'Ask an open question rather than a simple “hi”.'),
      choix(a, 'Reste toi-même : c’est ce qui a plu la première fois.', 'Be yourself: that’s what worked the first time.'),
    ],
    astuce: choix(a,
      '💡 Pour ta sécurité, garde la conversation sur loveinfinity tant que vous ne vous connaissez pas encore, et ne partage pas d’informations personnelles sensibles trop tôt.',
      '💡 For your safety, keep the conversation on loveinfinity until you know each other, and avoid sharing sensitive personal details too early.'),
    bouton: { label: choix(a, `Écrire à ${avec}`, `Message ${avec}`), href: `${URL_SITE()}/matchs${matchId ? `/${matchId}` : ''}` } };
}
export async function emailMatch(userId: string, avec: string, matchId: string | null) {
  const a = await adresse(userId); if (!a) return;
  await envoyer(mailMatch(a, avec, matchId));
}
export type Decision = { kind: 'photos' | 'selfie' | 'document'; decision: 'approved' | 'rejected'; raison?: string | null };

const KIND_FR: Record<Decision['kind'], string> = { photos: 'Tes photos', selfie: 'Ta vidéo selfie', document: 'Ta pièce d’identité' };
const KIND_EN: Record<Decision['kind'], string> = { photos: 'Your photos', selfie: 'Your selfie video', document: 'Your ID document' };

/** Un seul mail par décision de l'administrateur (même si plusieurs demandes sont validées d'un coup). */
export function mailDecisions(a: Dest, decisions: Decision[]): Mail {
  const ok = decisions.filter((d) => d.decision === 'approved');
  const ko = decisions.filter((d) => d.decision === 'rejected');
  const lib = (d: Decision) => (a.lang === 'en' ? KIND_EN : KIND_FR)[d.kind];
  const sujet = ko.length === 0
    ? choix(a, 'Ta vérification est validée', 'Your verification is approved')
    : ok.length === 0
      ? choix(a, 'Ta vérification n’a pas été validée', 'Your verification was not approved')
      : choix(a, 'Mise à jour de ta vérification', 'Update on your verification');
  const titre = ko.length === 0
    ? choix(a, 'Vérification validée ✔', 'Verification approved ✔')
    : ok.length === 0
      ? choix(a, 'Vérification non validée', 'Verification not approved')
      : choix(a, 'Mise à jour de ta vérification', 'Update on your verification');
  const lignes = decisions.map((d) => d.decision === 'approved'
    ? `✔ ${lib(d)} : ${choix(a, 'validé', 'approved')}`
    : `✖ ${lib(d)} : ${choix(a, 'non validé', 'not approved')}${d.raison ? ` (${choix(a, 'motif', 'reason')} : ${d.raison})` : ''}`).join('\n');
  const intro = ko.length === 0
    ? choix(a, 'Bonne nouvelle, ta vérification avance. Chaque étape validée renforce la confiance des autres membres envers ton profil.', 'Good news, your verification is moving forward. Every approved step builds trust with other members.')
    : choix(a, 'Une ou plusieurs de tes demandes n’ont pas pu être validées. Tu peux corriger le point indiqué et renvoyer ta demande depuis l’appli.', 'One or more of your requests could not be approved. You can fix the point below and send it again from the app.');
  const certifie = ok.some((d) => d.kind === 'document');
  const astuce = certifie
    ? choix(a,
      '🎁 Bienvenue dans le cercle des profils Certifiés : badge « Certifié », visibilité prioritaire dans Découvrir, label Diaspora / séjour et 7 jours d’Essentiel offerts.',
      '🎁 Welcome to the Certified circle: “Certified” badge, priority visibility in Discover, Diaspora / trip label and 7 free days of Essential.')
    : ok.some((d) => d.kind === 'selfie') && ko.length === 0
      ? choix(a,
        '🔓 Ton compte est débloqué : découverte, matchs et messages sont ouverts. Étape facultative suivante : ta pièce d’identité, pour le badge « Certifié », une visibilité prioritaire et 7 jours d’Essentiel offerts.',
        '🔓 Your account is unlocked: discovery, matches and messages are open. Optional next step: your ID document, for the “Certified” badge, priority visibility and 7 free days of Essential.')
      : undefined;
  const etapes = ko.length === 0
    ? [
        choix(a, 'Ton profil gagne en visibilité auprès des autres membres vérifiés.', 'Your profile gains visibility with other verified members.'),
        choix(a, 'Complète-le encore si besoin : photos, bio et centres d’intérêt font toute la différence.', 'Complete it further if needed: photos, bio and interests make all the difference.'),
      ]
    : [
        choix(a, 'Ouvre Vérification dans l’appli.', 'Open Verification in the app.'),
        choix(a, 'Corrige le point indiqué ci-dessus.', 'Fix the point mentioned above.'),
        choix(a, 'Renvoie ta demande.', 'Send your request again.'),
      ];
  return { lang: a.lang, to: a.email, sujet, titre,
    texte: `${salut(a)}\n${intro}\n\n${lignes}`,
    etapes,
    astuce,
    bouton: ko.length === 0
      ? { label: choix(a, 'Ouvrir loveinfinity', 'Open loveinfinity'), href: `${URL_SITE()}/decouvrir` }
      : { label: choix(a, 'Voir ma vérification', 'View my verification'), href: `${URL_SITE()}/verification` } };
}
export async function emailDecisions(userId: string, decisions: Decision[]) {
  const a = await adresse(userId); if (!a || decisions.length === 0) return false;
  return envoyer(mailDecisions(a, decisions));
}

export function mailPaiement(a: Dest, planCode: 'essentiel' | 'premium', expire: string): Mail {
  const plan = planCode === 'premium' ? 'Premium' : choix(a, 'Essentiel', 'Essential');
  const jusquau = new Date(expire).toLocaleDateString(a.lang === 'en' ? 'en-GB' : 'fr-FR', { timeZone: 'Africa/Abidjan' });
  const avantages = planCode === 'premium'
    ? [
        choix(a, 'Voir qui t’a liké.', 'See who liked you.'),
        choix(a, 'Un boost en tête de la découverte chaque semaine.', 'A weekly boost to the top of discovery.'),
        choix(a, 'Des thèmes de profil exclusifs et une vue anonyme des stories.', 'Exclusive profile themes and anonymous story viewing.'),
        choix(a, 'Modifier ou supprimer un message envoyé.', 'Edit or delete a sent message.'),
      ]
    : [
        choix(a, 'Des likes illimités.', 'Unlimited likes.'),
        choix(a, 'Le retour en arrière (annuler un swipe).', 'Go back (undo a swipe).'),
        choix(a, 'Des filtres de recherche avancés.', 'Advanced search filters.'),
        choix(a, '5 stories de 24 h par jour, avec qui les a vues.', '5 daily 24-hour stories, with who viewed them.'),
      ];
  return { lang: a.lang, to: a.email,
    sujet: choix(a, 'Paiement reçu, merci !', 'Payment received, thank you!'),
    titre: choix(a, 'Paiement confirmé', 'Payment confirmed'),
    texte: `${salut(a)}\n${choix(a, `Nous avons bien reçu ton paiement. Ton offre ${plan} est active jusqu’au ${jusquau}, avec :`, `We have received your payment. Your ${plan} plan is active until ${jusquau}, with:`)}`,
    etapes: avantages,
    astuce: choix(a,
      `💡 Pas de renouvellement automatique : pense à renouveler avant le ${jusquau} pour garder tes avantages sans interruption. Si tu renouvelles avant la fin, tes jours restants sont conservés.`,
      `💡 No automatic renewal: remember to renew before ${jusquau} to keep your benefits without interruption. If you renew before the end, your remaining days are kept.`),
    bouton: { label: choix(a, 'Voir mon abonnement', 'View my subscription'), href: `${URL_SITE()}/abonnement` } };
}
export async function emailPaiement(userId: string, planCode: 'essentiel' | 'premium', expire: string) {
  const a = await adresse(userId); if (!a) return;
  await envoyer(mailPaiement(a, planCode, expire));
}

/** Mail manuel (admin) : la vidéo selfie n'a pas été reçue, le membre peut recommencer. */
export function mailSelfieNonRecu(a: Dest): Mail {
  return { lang: a.lang, to: a.email,
    sujet: choix(a, 'Ta vidéo de vérification n’a pas été reçue', 'Your verification video was not received'),
    titre: choix(a, 'Ta vidéo n’a pas été reçue', 'Your video was not received'),
    texte: `${salut(a)}\n${choix(a, 'Ta demande de vérification par selfie vidéo n’a pas pu être envoyée jusqu’au bout. Ce n’est pas de ta faute : une connexion instable peut interrompre l’envoi.', 'Your selfie video verification could not be sent through. This is not your fault: an unstable connection can interrupt the upload.')}`,
    etapes: [
      choix(a, 'Ouvre Vérification, puis Selfie vidéo.', 'Open Verification, then Selfie video.'),
      choix(a, 'Refais l’enregistrement de quelques secondes en suivant le geste demandé.', 'Record a few seconds again, following the requested gesture.'),
      choix(a, 'Si l’envoi échoue encore, essaie avec une meilleure connexion.', 'If the upload fails again, try a better connection.'),
    ],
    bouton: { label: choix(a, 'Refaire ma vérification', 'Redo my verification'), href: `${URL_SITE()}/verification/selfie` } };
}
export async function emailSelfieNonRecu(userId: string) {
  const a = await adresse(userId); if (!a) return false;
  return envoyer(mailSelfieNonRecu(a));
}

/**
 * Relance d'inscription, par étape. `bouton.href` = « Reprendre mon inscription » (vers /espace, qui reprend à la bonne étape).
 * L'étape 'dossier' (photos envoyées, en attente de validation) n'est jamais relancée : le cron filtre avant.
 * Pour 'email', `lien` est un lien de confirmation frais (auth.admin.generateLink) : sans lui, pas de bouton.
 */
export function mailRelanceInscription(a: Dest, etape: 'email' | 'telephone' | 'identite' | 'photos', lien?: string): Mail {
  const reprise = { label: choix(a, 'Reprendre mon inscription', 'Resume signing up'), href: `${URL_SITE()}/espace` };
  if (etape === 'email') {
    return { de: 'bienvenue', lang: a.lang, to: a.email,
      sujet: choix(a, 'Il ne te reste qu’un clic pour confirmer ton email', 'One click left to confirm your email'),
      titre: choix(a, 'Il ne te reste qu’un clic', 'One click left'),
      texte: `${salut(a)}\n${choix(a, 'Ton compte est presque prêt ! Il te reste juste à confirmer ton adresse email pour continuer ton inscription.', 'Your account is almost ready! Just confirm your email address to continue signing up.')}`,
      bouton: lien ? { label: choix(a, 'Confirmer mon email', 'Confirm my email'), href: lien } : undefined };
  }
  if (etape === 'telephone') {
    return { lang: a.lang, to: a.email,
      sujet: choix(a, 'Plus que 2 minutes : ton numéro, ton profil, tes photos', '2 minutes left: your number, your profile, your photos'),
      titre: choix(a, 'Plus que 2 minutes', '2 minutes left'),
      texte: `${salut(a)}\n${choix(a, 'Ton inscription est bien lancée. Il te reste ton numéro de téléphone, ton profil et tes photos pour voir tes premiers profils.', 'Your sign-up is underway. Your phone number, your profile and your photos are all that remain before you see your first profiles.')}`,
      etapes: [
        choix(a, 'Ton numéro de téléphone, vérifié par code SMS.', 'Your phone number, verified by SMS code.'),
        choix(a, 'Ton profil : prénom, date de naissance, ce que tu cherches.', 'Your profile: first name, date of birth, what you are looking for.'),
        choix(a, 'Tes photos, puis ta vidéo selfie de vérification.', 'Your photos, then your selfie verification video.'),
      ],
      bouton: reprise };
  }
  if (etape === 'identite') {
    return { lang: a.lang, to: a.email,
      sujet: choix(a, 'Présente-toi en 1 minute', 'Introduce yourself in 1 minute'),
      titre: choix(a, 'Présente-toi en 1 minute', 'Introduce yourself'),
      texte: `${salut(a)}\n${choix(a, 'Ton numéro est vérifié. Il te reste à remplir ton profil pour que les autres membres sachent qui tu es : prénom, date de naissance, ce que tu cherches.', 'Your number is verified. Fill in your profile so other members know who you are: first name, date of birth, what you are looking for.')}`,
      bouton: reprise };
  }
  // 'photos'
  return { lang: a.lang, to: a.email,
    sujet: choix(a, 'Il ne te reste plus que tes photos pour voir tes premiers profils', 'Only your photos are left before you see your first profiles'),
    titre: choix(a, 'Plus que tes photos', 'Only your photos left'),
    texte: `${salut(a)}\n${choix(a, 'Ton profil est prêt. Ajoute tes photos et fais ta vidéo selfie : une fois validées, tu verras tes premiers profils.', 'Your profile is ready. Add your photos and record your selfie video: once approved, you will see your first profiles.')}`,
    bouton: reprise };
}
export async function emailRelanceInscription(userId: string, etape: 'email' | 'telephone' | 'identite' | 'photos') {
  const a = await adresse(userId); if (!a) return false;
  return envoyer(mailRelanceInscription(a, etape));
}

/** Relance de réactivation (Nouvel An, un mois d'absence, Saint-Valentin) : textes de lib/reactivationTextes. */
export function mailReactivation(a: Dest, type: Campagne, desinscription: string, voeux = false): Mail {
  const bouton = { label: choix(a, 'Ouvrir loveinfinity', 'Open loveinfinity'), href: `${URL_SITE()}/decouvrir` };
  if (type === 'reveillon' || (voeux && type === 'nouvel_an')) {
    const v = VOEUX[type][a.lang];
    return { lang: a.lang, to: a.email, sujet: v.objet, titre: v.titre, texte: `${salut(a)}\n\n${v.email}`, desinscription, bouton };
  }
  const r = REACTIVATIONS[type]; const [accroche, suite] = r[a.lang];
  return { lang: a.lang, to: a.email, sujet: accroche.replace(/\.$/, ''), titre: accroche, texte: `${salut(a)}\n${suite}`, desinscription, bouton };
}
export async function emailReactivation(userId: string, type: Campagne, desinscription: string, voeux = false) {
  const a = await adresse(userId); if (!a) return false;
  return envoyer(mailReactivation(a, type, desinscription, voeux));
}
export type { Dest };

/** Aperçus (admin) : un exemple de chaque email, pour vérifier la mise en forme réelle. */
export const APERCUS: { cle: string; nom: string; mail: (a: Dest) => Mail }[] = [
  { cle: 'bienvenue', nom: 'Bienvenue', mail: (a) => mailBienvenue(a) },
  { cle: 'match', nom: 'Nouveau match', mail: (a) => mailMatch(a, 'Awa', null) },
  { cle: 'verif-selfie', nom: 'Vérification validée (selfie vidéo)', mail: (a) => mailDecisions(a, [{ kind: 'selfie', decision: 'approved' }]) },
  { cle: 'verif-certifie', nom: 'Certification (pièce d’identité)', mail: (a) => mailDecisions(a, [{ kind: 'document', decision: 'approved' }]) },
  { cle: 'verif-refus', nom: 'Vérification refusée', mail: (a) => mailDecisions(a, [{ kind: 'photos', decision: 'rejected', raison: 'Visage non visible' }]) },
  { cle: 'paiement', nom: 'Paiement Essentiel', mail: (a) => mailPaiement(a, 'essentiel', new Date(Date.now() + 30 * 864e5).toISOString()) },
  { cle: 'paiement-premium', nom: 'Paiement Premium', mail: (a) => mailPaiement(a, 'premium', new Date(Date.now() + 30 * 864e5).toISOString()) },
  { cle: 'selfie-non-recu', nom: 'Vidéo selfie non reçue', mail: (a) => mailSelfieNonRecu(a) },
  { cle: 'relance-email', nom: 'Relance inscription · email non confirmé (J+1 / J+3)', mail: (a) => mailRelanceInscription(a, 'email', `${URL_SITE()}/auth/callback`) },
  { cle: 'relance-telephone', nom: 'Relance inscription · numéro (J+1 / J+3)', mail: (a) => mailRelanceInscription(a, 'telephone') },
  { cle: 'relance-identite', nom: 'Relance inscription · profil (J+1 / J+3)', mail: (a) => mailRelanceInscription(a, 'identite') },
  { cle: 'relance-photos', nom: 'Relance inscription · photos (J+1 / J+3)', mail: (a) => mailRelanceInscription(a, 'photos') },
  { cle: 'voeux-reveillon', nom: 'Vœux · 31 décembre', mail: (a) => mailReactivation(a, 'reveillon', `${URL_SITE()}/api/email/desinscription`) },
  { cle: 'voeux-nouvel-an', nom: 'Vœux · 1er janvier', mail: (a) => mailReactivation(a, 'nouvel_an', `${URL_SITE()}/api/email/desinscription`, true) },
  ...(['nouvel_an', 'mois', 'saint_valentin'] as const).map((k) => ({ cle: `reactivation-${k}`, nom: `Réactivation · ${REACTIVATIONS[k].nom}`, mail: (a: Dest) => mailReactivation(a, k, `${URL_SITE()}/api/email/desinscription`) })),
];
