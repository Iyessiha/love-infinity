import { supabaseAdmin } from '@/lib/supabase/admin';

/** Envoi d'emails via Resend (API REST, sans SDK). Sans RESEND_API_KEY, rien n'est envoyé et rien ne casse. */
const SITE = () => (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://loveinfinity.app').replace(/\/$/, '');
const RESEAUX = {
  youtube: 'https://www.youtube.com/channel/UChNE3tvkL6qruHGMuXat6Xg',
  facebook: 'https://www.facebook.com/loveinfinityapp',
  tiktok: 'https://www.tiktok.com/@loveinfinityapp',
  instagram: 'https://www.instagram.com/loveinfinity.app/',
};
/** Adresses d'envoi : avec EMAIL_DOMAIN (domaine vérifié dans Resend), noreply@ / bienvenue@ ; les réponses vont à contact@. Sinon EMAIL_FROM, sinon l'adresse d'essai de Resend. */
type Expediteur = 'noreply' | 'bienvenue';
const DE = (e: Expediteur) => {
  const d = process.env.EMAIL_DOMAIN;
  return d ? `Love Infinity <${e}@${d}>` : (process.env.EMAIL_FROM ?? 'Love Infinity <onboarding@resend.dev>');
};
const REPONDRE = () => (process.env.EMAIL_DOMAIN ? `contact@${process.env.EMAIL_DOMAIN}` : undefined);

export type Mail = { de?: Expediteur; lang?: 'fr' | 'en'; to: string; sujet: string; titre: string; texte: string; etapes?: string[]; astuce?: string; bouton?: { label: string; href: string } };

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));

function html(m: Mail) {
  const etapes = m.etapes?.length
    ? `<ol style="margin:20px 0 0;padding-left:22px;font-size:15px;line-height:1.6;color:#2B1B22">${m.etapes.map((e) => `<li style="margin-bottom:10px">${esc(e)}</li>`).join('')}</ol>`
    : '';
  const astuce = m.astuce
    ? `<p style="margin:22px 0 0;padding:14px 16px;background:#FBF1E3;border-radius:12px;font-size:14px;line-height:1.5;color:#6B4A3A">${esc(m.astuce)}</p>`
    : '';
  const bouton = m.bouton ? `<p style="margin:26px 0 0"><a href="${esc(m.bouton.href)}" style="display:inline-block;background:#E8873A;color:#33081F;font-weight:800;text-decoration:none;border-radius:999px;padding:14px 28px">${esc(m.bouton.label)}</a></p>` : '';
  return `<!doctype html><html lang="${m.lang ?? 'fr'}"><body style="margin:0;background:#FBF6EE;font-family:Nunito,Arial,sans-serif;color:#2B1B22">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" style="max-width:520px;background:#fff;border-radius:20px;overflow:hidden">
<tr><td style="background:#4A0E2E;padding:18px 28px"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="padding-right:12px"><img src="${SITE()}/icon-192.png" width="44" height="44" alt="Love Infinity" style="display:block;border-radius:11px"></td><td style="color:#F7B042;font:700 22px Georgia,serif">Love Infinity</td></tr></table></td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 12px;font:700 24px Georgia,serif;color:#4A0E2E">${esc(m.titre)}</h1>
<p style="margin:0;font-size:16px;line-height:1.55">${esc(m.texte).replace(/\n/g, '<br>')}</p>${etapes}${astuce}${bouton}
</td></tr>
<tr><td style="padding:16px 28px 24px;font-size:12px;color:#8A7780">${m.lang === 'en' ? 'Here, everyone is real. You are receiving this email because you have a Love Infinity account.' : 'Ici, tout le monde est vrai. Tu reçois cet email parce que tu as un compte Love Infinity.'}
<div style="margin-top:12px"><a href="${RESEAUX.youtube}" style="color:#8A7780;text-decoration:underline;margin-right:14px">YouTube</a><a href="${RESEAUX.facebook}" style="color:#8A7780;text-decoration:underline;margin-right:14px">Facebook</a><a href="${RESEAUX.tiktok}" style="color:#8A7780;text-decoration:underline;margin-right:14px">TikTok</a><a href="${RESEAUX.instagram}" style="color:#8A7780;text-decoration:underline">Instagram</a></div>
</td></tr>
</table></td></tr></table></body></html>`;
}

export async function envoyer(m: Mail): Promise<boolean> {
  const cle = process.env.RESEND_API_KEY;
  if (!cle) { console.warn('[email] RESEND_API_KEY absente : mail non envoyé'); return false; }
  try {
    const etapesTexte = m.etapes?.length ? `\n\n${m.etapes.map((e, i) => `${i + 1}. ${e}`).join('\n')}` : '';
    const astuceTexte = m.astuce ? `\n\n${m.astuce}` : '';
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: DE(m.de ?? 'noreply'), reply_to: REPONDRE(), to: [m.to], subject: m.sujet, html: html(m), text: `${m.titre}\n\n${m.texte}${etapesTexte}${astuceTexte}${m.bouton ? `\n\n${m.bouton.label} : ${m.bouton.href}` : ''}\n\nYouTube : ${RESEAUX.youtube}\nFacebook : ${RESEAUX.facebook}\nTikTok : ${RESEAUX.tiktok}\nInstagram : ${RESEAUX.instagram}` }),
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

export async function emailBienvenue(userId: string) {
  const a = await adresse(userId); if (!a) return;
  await envoyer({ de: 'bienvenue', lang: a.lang, to: a.email,
    sujet: choix(a, 'Bienvenue sur Love Infinity', 'Welcome to Love Infinity'),
    titre: choix(a, 'Bienvenue !', 'Welcome!'),
    texte: `${salut(a)}\n${choix(a, 'Ton compte est créé. Ici, tout le monde est vrai : chaque profil passe par une vérification, pour des rencontres sans mauvaises surprises. Il te reste quelques étapes rapides avant de commencer :', 'Your account is created. Here, everyone is real: every profile goes through verification, for dates without bad surprises. A few quick steps remain before you start:')}`,
    etapes: [
      choix(a, 'Vérifie ton numéro de téléphone (l’étape suivante).', 'Verify your phone number (the next step).'),
      choix(a, 'Complète ton profil : une photo claire, ta bio, tes centres d’intérêt.', 'Complete your profile: a clear photo, your bio, your interests.'),
      choix(a, 'Vérifie ton identité pour obtenir le badge « Vérifié » et inspirer confiance.', 'Verify your identity to get the “Verified” badge and build trust.'),
      choix(a, 'Découvre des profils près de toi et fais tes premiers matchs.', 'Discover profiles near you and make your first matches.'),
    ],
    astuce: choix(a,
      '💡 Pour ta sécurité : ne partage jamais d’informations bancaires ou de mots de passe avec un autre membre, et signale tout comportement suspect directement depuis son profil.',
      '💡 For your safety: never share banking details or passwords with another member, and report any suspicious behaviour directly from their profile.'),
    bouton: { label: choix(a, 'Continuer mon inscription', 'Continue signing up'), href: `${SITE()}/espace` } });
}
export async function emailMatch(userId: string, avec: string, matchId: string | null) {
  const a = await adresse(userId); if (!a) return;
  await envoyer({ lang: a.lang, to: a.email,
    sujet: choix(a, `Vous avez un match avec ${avec} 💕`, `You have a match with ${avec} 💕`),
    titre: choix(a, 'C’est un match !', 'It’s a match!'),
    texte: `${salut(a)}\n${choix(a, `Toi et ${avec} vous êtes plu. Brise la glace, un premier message suffit.`, `You and ${avec} liked each other. Break the ice, one message is enough.`)}`,
    etapes: [
      choix(a, `Jette un œil au profil de ${avec} : une photo ou un centre d’intérêt commun est souvent le meilleur point de départ.`, `Take a look at ${avec}’s profile: a photo or a shared interest is often the best conversation starter.`),
      choix(a, 'Pose une question ouverte plutôt qu’un simple « salut ».', 'Ask an open question rather than a simple “hi”.'),
      choix(a, 'Reste toi-même : c’est ce qui a plu la première fois.', 'Be yourself: that’s what worked the first time.'),
    ],
    astuce: choix(a,
      '💡 Pour ta sécurité, garde la conversation sur Love Infinity tant que vous ne vous connaissez pas encore, et ne partage pas d’informations personnelles sensibles trop tôt.',
      '💡 For your safety, keep the conversation on Love Infinity until you know each other, and avoid sharing sensitive personal details too early.'),
    bouton: { label: choix(a, `Écrire à ${avec}`, `Message ${avec}`), href: `${SITE()}/matchs${matchId ? `/${matchId}` : ''}` } });
}
export type Decision = { kind: 'photos' | 'selfie' | 'document'; decision: 'approved' | 'rejected'; raison?: string | null };

const KIND_FR: Record<Decision['kind'], string> = { photos: 'Tes photos', selfie: 'Ta vidéo selfie', document: 'Ta pièce d’identité' };
const KIND_EN: Record<Decision['kind'], string> = { photos: 'Your photos', selfie: 'Your selfie video', document: 'Your ID document' };

/** Un seul mail par décision de l'administrateur (même si plusieurs demandes sont validées d'un coup). */
export async function emailDecisions(userId: string, decisions: Decision[]) {
  const a = await adresse(userId); if (!a || decisions.length === 0) return false;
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
  return envoyer({ lang: a.lang, to: a.email, sujet, titre,
    texte: `${salut(a)}\n${intro}\n\n${lignes}`,
    etapes,
    bouton: ko.length === 0
      ? { label: choix(a, 'Ouvrir Love Infinity', 'Open Love Infinity'), href: `${SITE()}/decouvrir` }
      : { label: choix(a, 'Voir ma vérification', 'View my verification'), href: `${SITE()}/verification` } });
}

export async function emailPaiement(userId: string, planCode: 'essentiel' | 'premium', expire: string) {
  const a = await adresse(userId); if (!a) return;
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
  await envoyer({ lang: a.lang, to: a.email,
    sujet: choix(a, 'Paiement reçu, merci !', 'Payment received, thank you!'),
    titre: choix(a, 'Paiement confirmé', 'Payment confirmed'),
    texte: `${salut(a)}\n${choix(a, `Nous avons bien reçu ton paiement. Ton offre ${plan} est active jusqu’au ${jusquau}, avec :`, `We have received your payment. Your ${plan} plan is active until ${jusquau}, with:`)}`,
    etapes: avantages,
    astuce: choix(a,
      `💡 Pas de renouvellement automatique : pense à renouveler avant le ${jusquau} pour garder tes avantages sans interruption. Si tu renouvelles avant la fin, tes jours restants sont conservés.`,
      `💡 No automatic renewal: remember to renew before ${jusquau} to keep your benefits without interruption. If you renew before the end, your remaining days are kept.`),
    bouton: { label: choix(a, 'Voir mon abonnement', 'View my subscription'), href: `${SITE()}/abonnement` } });
}

/** Mail manuel (admin) : la vidéo selfie n'a pas été reçue, le membre peut recommencer. */
export async function emailSelfieNonRecu(userId: string) {
  const a = await adresse(userId); if (!a) return false;
  return envoyer({ lang: a.lang, to: a.email,
    sujet: choix(a, 'Ta vidéo de vérification n’a pas été reçue', 'Your verification video was not received'),
    titre: choix(a, 'Ta vidéo n’a pas été reçue', 'Your video was not received'),
    texte: `${salut(a)}\n${choix(a, 'Ta demande de vérification par selfie vidéo n’a pas pu être envoyée jusqu’au bout. Ce n’est pas de ta faute : une connexion instable peut interrompre l’envoi.', 'Your selfie video verification could not be sent through. This is not your fault: an unstable connection can interrupt the upload.')}`,
    etapes: [
      choix(a, 'Ouvre Vérification, puis Selfie vidéo.', 'Open Verification, then Selfie video.'),
      choix(a, 'Refais l’enregistrement de quelques secondes en suivant le geste demandé.', 'Record a few seconds again, following the requested gesture.'),
      choix(a, 'Si l’envoi échoue encore, essaie avec une meilleure connexion.', 'If the upload fails again, try a better connection.'),
    ],
    bouton: { label: choix(a, 'Refaire ma vérification', 'Redo my verification'), href: `${SITE()}/verification/selfie` } });
}
