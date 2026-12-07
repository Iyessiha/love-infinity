import { InfoPage } from '@/components/InfoPage';
import { SITE } from '@/lib/site';
import { href, tr, type Lang } from '@/lib/i18n';

export function ReglesCommunaute({ lang }: { lang: Lang }) {
  const t = tr(lang);
  return (
    <InfoPage lang={lang} path="/regles-communaute" titre={t('Règles de la communauté', 'Community guidelines')} maj={SITE.maj[lang]} cta={false} intro={t('Ici, tout le monde est vrai. Ces règles protègent chaque membre.', 'Here, everyone is real. These rules protect every member.')}>
      <h2 className="lp-doc-h2">{t('Sois toi-même', 'Be yourself')}</h2>
      <ul>
        <li>{t('Un seul compte, à ton nom, avec des photos récentes de toi.', 'One account, in your own name, with recent photos of you.')}</li>
        <li>{t('Pas de faux profil, pas d’usurpation d’identité, pas de photos volées.', 'No fake profiles, no impersonation, no stolen photos.')}</li>
        <li>{t('Tu dois avoir 18 ans révolus.', 'You must be 18 or older.')}</li>
      </ul>

      <h2 className="lp-doc-h2">{t('Respecte les autres', 'Respect others')}</h2>
      <ul>
        <li>{t('Aucun harcèlement, menace, insulte, propos haineux ou discriminatoire.', 'No harassment, threats, insults, hateful or discriminatory speech.')}</li>
        <li>{t('Un « non » ou un silence se respecte. N’insiste pas après un refus.', 'A “no” or a silence is to be respected. Do not insist after a refusal.')}</li>
        <li>{t('Un cadeau met en avant, il n’achète rien. Demander des cadeaux, ou conditionner une réponse ou une rencontre à un cadeau, est interdit.', 'A gift puts you forward, it buys nothing. Asking for gifts, or making a reply or a date conditional on a gift, is prohibited.')}</li>
        <li>{t('Pas de contenu sexuellement explicite, violent ou choquant, y compris dans les photos, les stories et le Fil.', 'No sexually explicit, violent or shocking content, including in photos, stories and the Fil.')}</li>
      </ul>

      <h2 className="lp-doc-h2">{t('Protège-toi et protège les autres', 'Protect yourself and others')}</h2>
      <ul>
        <li>{t('N’envoie jamais d’argent, de carte de recharge ou de code, quelle que soit la raison. Quelqu’un qui en demande est probablement un escroc : signale-le.', 'Never send money, top-up cards or codes, whatever the reason. Someone asking for them is probably a scammer: report them.')}</li>
        <li>{t('Ne publie pas de coordonnées (téléphone, réseaux sociaux, liens) dans ton profil, tes stories ou le Fil.', 'Do not post contact details (phone, social media, links) in your profile, stories or the Fil.')}</li>
        <li>{t('Aucune relation avec une personne mineure. Tout signalement de ce type est traité en priorité et peut être transmis aux autorités.', 'No contact with a minor. Any report of this kind is handled as a priority and may be passed to the authorities.')}</li>
        <li>{t('Pas de prospection, de vente ni de promotion de service. loveinfinity n’est pas un outil commercial.', 'No solicitation, selling or promotion of services. loveinfinity is not a commercial tool.')}</li>
      </ul>

      <h2 className="lp-doc-h2">{t('Signaler et bloquer', 'Report and block')}</h2>
      <p>{t('Tu peux bloquer ou signaler n’importe quel profil à tout moment, depuis son profil, une discussion ou le Fil. Le membre bloqué ne le sait pas. Nous examinons chaque signalement.', 'You can block or report any profile at any time, from their profile, a chat or the Fil. The blocked member is not told. We review every report.')}</p>

      <h2 className="lp-doc-h2">{t('Ce qui peut arriver', 'What can happen')}</h2>
      <p>{t('Selon la gravité : un avertissement, le retrait d’un contenu ou d’un badge, une limitation, la suspension ou la suppression du compte. Les faits graves peuvent être transmis aux autorités. Voir les ', 'Depending on severity: a warning, removal of a content or badge, a restriction, suspension or deletion of the account. Serious matters may be passed to the authorities. See the ')}<a href={href(lang, '/conditions')}>{t('conditions d’utilisation', 'terms of use')}</a>.</p>

      <h2 className="lp-doc-h2">{t('Avant une rencontre', 'Before meeting')}</h2>
      <p>{t('Retrouve-toi dans un lieu public, préviens un proche, et garde la discussion dans l’application jusqu’à ce que tu sois à l’aise. Nos conseils détaillés sont sur la page ', 'Meet in a public place, tell someone close to you, and keep chatting in the app until you feel comfortable. Our detailed advice is on the ')}<a href={href(lang, '/securite')}>{t('sécurité', 'safety page')}</a>.</p>
    </InfoPage>
  );
}
