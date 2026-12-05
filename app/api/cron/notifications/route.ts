import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { pousser, type Categorie, type ContenuNotif } from '@/lib/push';
import { estAnniversaire } from '@/lib/anniversaire';
import { URL_SITE, emailRelanceInscription, envoyer, mailRelanceInscription, type Dest } from '@/lib/email';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;
const H = 3600 * 1000;
/** Push marketing / relances d'inscription : envoyés mais tenus hors de la cloche (réservée à l'essentiel). */
const pousserHorsCloche = (uid: string, cat: Categorie, contenu: ContenuNotif, cle?: string) => pousser(uid, cat, contenu, cle, { cloche: false });
type EtapeInscription = 'email' | 'telephone' | 'identite' | 'photos';
/** Opportunités proposées aux membres (cron 7) : [FR, EN], par type renvoyé par `opportunites_candidates`. */
const OPPORTUNITES: Record<string, { url: string; corps: [string, string] }> = {
  profil: { url: '/moi/modifier', corps: ['Ton profil mérite mieux : ajoute 3 photos et une bio. Les profils complets sont les plus vus — et reçoivent les cadeaux.', 'Your profile deserves better: add 3 photos and a bio. Complete profiles get seen most — and receive the gifts.'] },
  like: { url: '/decouvrir', corps: ['5 likes offerts chaque jour : like ton premier profil. Si c’est réciproque, la conversation s’ouvre.', '5 free likes every day: like your first profile. If it’s mutual, the conversation opens.'] },
  story: { url: '/fil', corps: ['Montre ton quotidien : une story de 24 h ou un post sur le Fil, et les membres te découvrent.', 'Show your day: a 24 h story or a post on the feed, and members discover you.'] },
  recharge: { url: '/moi/portefeuille', corps: ['Offre un cadeau, dès 50 FCFA : recharge ton portefeuille par Mobile Money. Un cadeau met en avant, et 80 % revient à la personne qui le reçoit.', 'Send a gift from 50 FCFA: top up your wallet via Mobile Money. A gift puts you first, and 80 % goes to the person who receives it.'] },
  cadeau: { url: '/decouvrir', corps: ['Ton solde t’attend : offre ton premier cadeau à un profil, une publication ou dans une conversation.', 'Your balance is waiting: send your first gift to a profile, a post or in a conversation.'] },
  ambassadeur: { url: '/moi/ambassadeur', corps: ['Deviens ambassadeur : 50 FCFA par inscription vérifiée et 5 % sur le premier abonnement de tes filleuls, retirés par Mobile Money.', 'Become an ambassador: 50 FCFA per verified signup and 5 % on your referrals’ first subscription, withdrawn via Mobile Money.'] },
  parrainage: { url: '/moi', corps: ['Invite tes amis avec ton code : 7 jours d’Essentiel offerts pour chaque filleul qui fait vérifier son selfie.', 'Invite your friends with your code: 7 days of Essential for every referral who verifies their selfie.'] },
  certifie: { url: '/verification/document', corps: ['Certifie ton identité : badge « Certifié », visibilité prioritaire et 7 jours d’Essentiel offerts. C’est aussi requis pour retirer tes gains.', 'Certify your identity: « Certified » badge, priority visibility and 7 free days of Essential. It’s also required to withdraw your earnings.'] },
  abo: { url: '/abonnement', corps: ['Passe Essentiel ou Premium : likes illimités, profil mis en avant et vois qui t’a liké. Sans prélèvement automatique.', 'Go Essential or Premium: unlimited likes, a boosted profile and see who liked you. No automatic withdrawal.'] },
};
const RELANCE_PUSH: Record<Exclude<EtapeInscription, 'email'>, { titre: [string, string]; corps: [string, string] }> = {
  telephone: { titre: ['Plus que 2 minutes : ton numéro, ton profil, tes photos', '2 minutes left: your number, your profile, your photos'], corps: ['Termine ton inscription pour voir tes premiers profils.', 'Finish signing up to see your first profiles.'] },
  identite: { titre: ['Présente-toi en 1 minute', 'Introduce yourself in 1 minute'], corps: ['Ton numéro est vérifié : il te reste ton profil.', 'Your number is verified: your profile is left.'] },
  photos: { titre: ['Il ne te reste plus que tes photos', 'Only your photos are left'], corps: ['Ajoute tes photos pour voir tes premiers profils.', 'Add your photos to see your first profiles.'] },
};

/** Tâche horaire : rappels de sorties, sécurité après la sortie, abonnement bientôt expiré, vues de stories, anniversaires, relances d'inscription. */
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ ok: false }, { status: 401 });
  const db = supabaseAdmin();
  const now = Date.now();
  const iso = (ms: number) => new Date(ms).toISOString();
  const stats = { rappels: 0, securite: 0, abo: 0, vues: 0, relances: 0, marketing: 0, anniversaires: 0, annivMatchs: 0, inscriptions: 0, opportunites: 0 };

  // 1) Sorties acceptées : rappel 24 h avant et 2 h avant ; vérification de sécurité 2 à 14 h après le début.
  const { data: sorties } = await db.from('sorties').select('id,match_id,lieu,quand').eq('statut', 'accepte').gte('quand', iso(now - 14 * H)).lte('quand', iso(now + 25 * H));
  if (sorties?.length) {
    const { data: ms } = await db.from('matches').select('id,user_a,user_b').in('id', [...new Set(sorties.map((s) => s.match_id))]);
    const par = new Map((ms ?? []).map((m) => [m.id, m]));
    for (const s of sorties) {
      const m = par.get(s.match_id); if (!m) continue;
      const dans = (new Date(s.quand).getTime() - now) / H;
      for (const uid of [m.user_a, m.user_b]) {
        const url = `/matchs/${s.match_id}`;
        if (dans <= 24 && dans > 23) stats.rappels += await pousser(uid, 'sorties', (l) => ({ titre: l === 'en' ? 'Outing tomorrow' : 'Sortie demain', corps: l === 'en' ? 'You have an outing planned tomorrow. Share the plan with a friend.' : 'Tu as une sortie prévue demain. Pense à prévenir un proche.', url, tag: `rappel-${s.id}` }), `rappel24:${s.id}`);
        else if (dans <= 2 && dans > 0) stats.rappels += await pousser(uid, 'sorties', (l) => ({ titre: l === 'en' ? 'Outing in 2 hours' : 'Sortie dans 2 h', corps: l === 'en' ? 'Your outing starts soon. Meet in a public place.' : 'Ta sortie approche. Retrouvez-vous dans un lieu public.', url, tag: `rappel-${s.id}` }), `rappel2:${s.id}`);
        else if (dans <= -2 && dans > -14) stats.securite += await pousser(uid, 'sorties', (l) => ({ titre: l === 'en' ? 'How did it go?' : 'Tout s’est bien passé ?', corps: l === 'en' ? 'Confirm that you are fine, or ask for help.' : 'Confirme que tout va bien, ou demande de l’aide.', url, tag: `bilan-${s.id}` }), `bilan:${s.id}`);
      }
    }
  }

  // 2) Abonnement qui expire dans moins de 3 jours (une seule alerte par échéance).
  const { data: abos } = await db.from('subscriptions').select('user_id,plan,expires_at').gt('expires_at', iso(now)).lte('expires_at', iso(now + 3 * 24 * H));
  for (const a of abos ?? []) {
    stats.abo += await pousser(a.user_id, 'compte', (l) => ({ titre: 'Love Infinity', corps: l === 'en' ? 'Your subscription ends soon. Renew to keep your benefits.' : 'Ton abonnement se termine bientôt. Renouvelle pour garder tes avantages.', url: '/abonnement', tag: 'abo' }), `abo:${a.expires_at}`);
  }

  // 3) Vues de stories : au plus un récapitulatif par jour et par membre.
  const { data: vues } = await db.from('story_vues').select('viewer_id,story_id,vu_le').gte('vu_le', iso(now - 1 * H));
  if (vues?.length) {
    const { data: st } = await db.from('stories').select('id,user_id').in('id', [...new Set(vues.map((v) => v.story_id))]);
    const proprio = new Map((st ?? []).map((s) => [s.id, s.user_id]));
    const nb = new Map<string, number>();
    for (const v of vues) { const u = proprio.get(v.story_id); if (u) nb.set(u, (nb.get(u) ?? 0) + 1); }
    const jour = new Date(now).toISOString().slice(0, 10);
    for (const [uid, n] of nb) {
      stats.vues += await pousser(uid, 'compte', (l) => ({ titre: 'Love Infinity', corps: l === 'en' ? `${n} ${n > 1 ? 'people' : 'person'} viewed your story.` : `${n} ${n > 1 ? 'personnes ont vu' : 'personne a vu'} ta story.`, url: '/moi', tag: 'vues' }), `vues:${jour}`);
    }
  }

  // 4) Relance douce des matchs silencieux (24 à 48 h sans aucun message).
  try {
    const { data: silencieux } = await db
      .from('matches')
      .select('id,user_a,user_b,created_at')
      .is('unmatched_at', null)
      .gte('created_at', iso(now - 48 * H))
      .lte('created_at', iso(now - 24 * H))
      .limit(50);
    if (silencieux?.length) {
      const ids = silencieux.map((m) => m.id);
      const { data: msgs } = await db.from('messages').select('match_id').in('match_id', ids);
      const avecMsg = new Set((msgs ?? []).map((x) => x.match_id));
      for (const m of silencieux) {
        if (avecMsg.has(m.id)) continue;
        for (const uid of [m.user_a, m.user_b]) {
          stats.relances += await pousser(
            uid,
            'messages',
            (l) => ({
              titre: l === 'en' ? 'Your match is waiting ✨' : 'Ton match attend ton premier mot ✨',
              corps: l === 'en' ? 'Break the ice with a quick message or the 2-player game!' : 'Brise la glace avec un petit mot ou le jeu à 2 !',
              url: `/matchs/${m.id}`,
              tag: `relance-${m.id}`,
            }),
            `relance:${m.id}`,
          );
        }
      }
    }
  } catch { /* relance non critique */ }

  // 5) Marketing & Rétention : Coup de Cœur du Jour, likes en attente, intro vocale, conversion abonnement, réactivation J+3/J+7, parrainage.
  try {
    const heureUtc = new Date(now).getUTCHours();
    const jour = new Date(now).toISOString().slice(0, 10);
    const semaine = `${new Date(now).getUTCFullYear()}-W${Math.ceil((new Date(now).getUTCDate() + 6) / 7)}`;

    const [{ data: actifs }, { data: abosActifs }] = await Promise.all([
      db.from('profiles').select('id,ville,verification_level,created_at,vocal_path,last_seen_at').eq('account_status', 'active').eq('en_pause', false).limit(200),
      db.from('subscriptions').select('user_id').gt('expires_at', iso(now)),
    ]);
    const estAbo = new Set((abosActifs ?? []).map((x) => x.user_id));

    for (const u of actifs ?? []) {
      const lastSeenMs = u.last_seen_at ? new Date(u.last_seen_at).getTime() : 0;
      const joursInactif = lastSeenMs ? (now - lastSeenMs) / (24 * H) : 0;
      const ageCompteJ = (now - new Date(u.created_at).getTime()) / (24 * H);

      // Réactivation J+3 et J+7
      if (joursInactif >= 7 && joursInactif < 8) {
        stats.marketing += await pousserHorsCloche(
          u.id,
          'compte',
          (l) => ({
            titre: l === 'en' ? 'Your next match might be waiting ✨' : 'Ton prochain match est peut-être déjà là ✨',
            corps: l === 'en' ? 'Come back and discover compatible profiles near you.' : 'Reviens découvrir les nouveaux profils compatibles autour de toi.',
            url: '/decouvrir',
            tag: 'reactivation-7j',
          }),
          `inactif7:${jour}`,
        );
      } else if (joursInactif >= 3 && joursInactif < 4) {
        stats.marketing += await pousserHorsCloche(
          u.id,
          'compte',
          (l) => ({
            titre: l === 'en' ? `New profiles in ${u.ville || 'your city'}` : `Nouveaux profils à ${u.ville || 'découvrir'}`,
            corps: l === 'en' ? 'Check out today’s compatible members on Love Infinity.' : 'Découvre les membres compatibles qui viennent de nous rejoindre.',
            url: '/decouvrir',
            tag: 'reactivation-3j',
          }),
          `inactif3:${jour}`,
        );
      } else if (heureUtc === 18 && joursInactif >= 0.5) {
        // Coup de Cœur du Jour à 18h UTC pour ceux qui ne se sont pas encore connectés aujourd'hui
        stats.marketing += await pousserHorsCloche(
          u.id,
          'compte',
          (l) => ({
            titre: l === 'en' ? 'Your Daily Pick is ready ✨' : 'Ton Coup de Cœur du Jour est prêt ✨',
            corps: l === 'en' ? 'Selected today based on your values and affinity.' : 'Sélectionné aujourd’hui selon tes valeurs et ton affinité.',
            url: '/decouvrir',
            tag: 'cdc-jour',
          }),
          `cdc:${jour}`,
        );
      }

      // Nudge Intro Vocale (1x/semaine max si pas encore de vocal)
      if (!u.vocal_path && ageCompteJ >= 1) {
        stats.marketing += await pousserHorsCloche(
          u.id,
          'compte',
          (l) => ({
            titre: l === 'en' ? 'Stand out with your Voice Intro 🎙️' : 'Démarque-toi avec ta Voix du Profil 🎙️',
            corps: l === 'en' ? 'Add a 15s voice intro to get more meaningful matches.' : 'Ajoute 15 s de voix sur ton profil pour multiplier tes matchs.',
            url: '/moi/modifier',
            tag: 'vocal-nudge',
          }),
          `vocal_nudge:${semaine}`,
        );
      }

      // Conversion Abonnement (1x/semaine max pour les membres gratuits actifs > 3 jours)
      if (!estAbo.has(u.id) && ageCompteJ >= 3) {
        stats.marketing += await pousserHorsCloche(
          u.id,
          'compte',
          (l) => ({
            titre: l === 'en' ? 'Unlock unlimited likes & see who likes you 💛' : 'Débloque les likes illimités & vois qui t’aime 💛',
            corps: l === 'en' ? 'Upgrade to Essential or Premium to boost your chances.' : 'Passe à Essentiel ou Premium pour multiplier tes rencontres.',
            url: '/abonnement',
            tag: 'abo-promo',
          }),
          `abo_promo:${semaine}`,
        );
      }

      // Amplification Parrainage (1x/semaine max pour les membres vérifiés >= 2)
      if ((u.verification_level ?? 0) >= 2 && ageCompteJ >= 2) {
        stats.marketing += await pousserHorsCloche(
          u.id,
          'compte',
          (l) => ({
            titre: l === 'en' ? 'Earn 7 free days of Essential 🤝' : 'Gagne 7 jours Essentiel offerts 🤝',
            corps: l === 'en' ? 'Invite a friend with your Trusted Circle code!' : 'Invite un(e) ami(e) avec ton code Cercle de Confiance !',
            url: '/moi',
            tag: 'parrainage-nudge',
          }),
          `ref_nudge:${semaine}`,
        );
      }

      // Certification (niveau 3) : 1x/semaine max pour les membres actifs encore au niveau 2
      if ((u.verification_level ?? 0) === 2) {
        stats.marketing += await pousserHorsCloche(
          u.id,
          'compte',
          (l) => ({
            titre: l === 'en' ? 'Certify your profile 🛡️' : 'Certifie ton profil 🛡️',
            corps: l === 'en' ? 'Certified badge, priority visibility and 7 free days of Essential.' : 'Badge Certifié, visibilité prioritaire et 7 jours d’Essentiel offerts.',
            url: '/verification/document',
            tag: 'certif-nudge',
          }),
          `certif:${semaine}`,
        );
      }
    }
  } catch { /* marketing non critique */ }

  // 5b) Anniversaires (heure d'Abidjan = UTC) : 9 h → vœux + Boost de 2 h à activer sur /moi ; 10 h → ses matchs (30 j) sont prévenus.
  try {
    const heureUtc = new Date(now).getUTCHours();
    if (heureUtc === 9 || heureUtc === 10) {
      const annee = new Date(now).getUTCFullYear();
      const { data: anniv } = await db
        .from('profiles')
        .select('id,prenom,lang,birth_date')
        .eq('account_status', 'active')
        .eq('en_pause', false)
        .not('birth_date', 'is', null)
        .limit(5000);
      const fetes = (anniv ?? []).filter((m) => estAnniversaire(m.birth_date));
      for (const m of fetes) {
        if (heureUtc === 9) {
          stats.anniversaires += await pousser(m.id, 'compte', (l) => ({
            titre: 'Love Infinity',
            corps: l === 'en'
              ? `Happy birthday ${m.prenom ?? ''}! 🎉 A 2-hour Boost is waiting for you: open the app to activate it.`
              : `Joyeux anniversaire ${m.prenom ?? ''} ! 🎉 Un Boost de 2 h t’attend : ouvre l’app pour l’activer.`,
            url: '/moi', tag: 'anniversaire',
          }), `anniv:${annee}`);
        } else {
          const { data: ms } = await db.from('matches').select('id,user_a,user_b').is('unmatched_at', null)
            .or(`user_a.eq.${m.id},user_b.eq.${m.id}`).gte('created_at', iso(now - 30 * 24 * H));
          for (const x of ms ?? []) {
            const autre = x.user_a === m.id ? x.user_b : x.user_a;
            stats.annivMatchs += await pousser(autre, 'compte', (l) => ({
              titre: 'Love Infinity',
              corps: l === 'en'
                ? `It’s ${m.prenom ?? 'your match'}’s birthday today 🎂 A little message?`
                : `C’est l’anniversaire de ${m.prenom ?? 'ton match'} aujourd’hui 🎂 Un petit message ?`,
              url: `/matchs/${x.id}`, tag: 'anniversaire-match',
            }), `anniv-match:${annee}:${x.id}`);
          }
        }
      }
    }
  } catch { /* anniversaires non critiques */ }

  // 6) Relances d'inscription, J+1 puis J+3 (fenêtres de 2 h : le cron horaire passe deux fois, d'où la déduplication).
  //    • email non confirmé → mail « Il ne te reste qu’un clic » avec un lien de confirmation frais (generateLink, même modèle que l'inscription).
  //    • profil « pending » → mail selon l'étape (numéro / profil / photos) + push, bouton « Reprendre mon inscription » → /espace.
  //    • rien pour les dossiers en attente de validation ('dossier'), ni pour les comptes actifs / suspendus.
  try {
    const { data: candidats } = await db.rpc('inscriptions_a_relancer');
    const liste = (candidats ?? []) as { user_id: string; email: string; lang: string; etape: string; cree_le: string }[];
    const ids = liste.filter((c) => c.etape !== 'email' && c.etape !== 'dossier').map((c) => c.user_id);
    const { data: profs } = ids.length ? await db.from('profiles').select('id,account_status').in('id', ids) : { data: null };
    const statut = new Map((profs ?? []).map((p) => [p.id, p.account_status as string]));
    for (const c of liste) {
      const ageJ = (now - new Date(c.cree_le).getTime()) / (24 * H);
      const palier = ageJ >= 23 / 24 && ageJ < 25 / 24 ? 'j1' : ageJ >= 71 / 24 && ageJ < 73 / 24 ? 'j3' : null;
      if (!palier || c.etape === 'dossier') continue;
      if (c.etape !== 'email' && statut.get(c.user_id) !== 'pending') continue;
      const cle = `inscription:${c.etape}:${palier}`;
      const { error: deja } = await db.from('notif_envoyees').insert({ user_id: c.user_id, cle });
      if (deja) continue; // déjà relancé pour cette étape à ce palier
      let envoye = false;
      if (c.etape === 'email') {
        // Le compte a pu être confirmé entre la requête et l'envoi : on revérifie juste avant.
        const { data: u } = await db.auth.admin.getUserById(c.user_id);
        if (!u.user?.email_confirmed_at) {
          // generateLink 'signup' : pour un compte existant non confirmé, GoTrue rafraîchit juste le jeton de confirmation
          // (le mot de passe n'est utilisé que si le compte n'existe pas — impossible ici, on vient de le lire).
          const { data: lien } = await db.auth.admin.generateLink({ type: 'signup', email: c.email, password: crypto.randomUUID(), options: { redirectTo: `${URL_SITE()}/auth/callback` } });
          if (lien?.properties?.action_link) {
            const dest: Dest = { email: c.email, prenom: '', lang: c.lang === 'en' ? 'en' : 'fr' };
            envoye = await envoyer(mailRelanceInscription(dest, 'email', lien.properties.action_link));
          }
        }
      } else {
        const etape = c.etape as Exclude<EtapeInscription, 'email'>;
        envoye = await emailRelanceInscription(c.user_id, etape);
        await pousserHorsCloche(c.user_id, 'compte', (l) => ({ titre: RELANCE_PUSH[etape].titre[l === 'en' ? 1 : 0], corps: RELANCE_PUSH[etape].corps[l === 'en' ? 1 : 0], url: '/espace', tag: 'inscription' }), `inscription:push:${etape}:${palier}`);
      }
      if (envoye) stats.inscriptions++;
      else await db.from('notif_envoyees').delete().eq('user_id', c.user_id).eq('cle', cle); // envoi en échec : le passage suivant réessaie
    }
  } catch { /* relances d'inscription non critiques */ }

  // 7) Opportunités (une fois par jour, 10 h UTC) : à chaque membre actif, la première action qu'il n'a jamais faite
  //    (profil, premier like, Fil, portefeuille, cadeau, ambassadeur, parrainage, identité, Premium) — poussée sur le
  //    téléphone ET journalisée dans la cloche. La RPC garantit : jamais deux fois la même, au plus une par 24 h.
  if (new Date().getUTCHours() === 10) {
    try {
      const { data: cands } = await db.rpc('opportunites_candidates', { p_limite: 500 });
      for (const c of (cands ?? []) as { user_id: string; type: string }[]) {
        const o = OPPORTUNITES[c.type];
        if (!o) continue;
        stats.opportunites += await pousser(c.user_id, 'compte', (l) => ({ titre: 'Love Infinity', corps: o.corps[l === 'en' ? 1 : 0], url: o.url, tag: 'opportunite' }), `opp:${c.type}:${c.user_id}`);
      }
    } catch { /* opportunités non critiques */ }
  }

  // 8) Ménage : clés de dédoublonnage de plus de 10 jours, journal de la cloche de plus de 30 jours.
  await db.from('notif_envoyees').delete().lt('created_at', iso(now - 10 * 24 * H));
  try { await db.rpc('purger_notifications'); } catch { /* purge non critique */ }
  return NextResponse.json({ ok: true, ...stats });
}
