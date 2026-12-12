import Link from 'next/link';
import { BellIcon, Check, GiftIcon, GlobeIcon, HeartIcon, MegaphoneIcon, MsgIcon, ShieldIcon, WalletIcon } from '@/components/Icons';
import { SiteFooter, SiteNav } from '@/components/SiteChrome';
import { Offres } from '@/components/Offres';
import { href, tr, type Lang } from '@/lib/i18n';
import { lireTarifs } from '@/lib/tarifs';
import { MEDIA } from '@/lib/media';
import { StickyCta } from '@/components/StickyCta';
import '@/app/futur.css';

/** Les 14 stickers du catalogue (public/cadeaux/<code>-192.webp), du plus petit au plus grand — mêmes noms et prix que l'app. */
const CATALOGUE: { code: string; fr: string; en: string; prix: number }[] = [
  { code: 'etoile', fr: 'Étoile', en: 'Star', prix: 50 }, { code: 'cerises', fr: 'Cerises', en: 'Cherries', prix: 100 }, { code: 'ourson', fr: 'Ourson', en: 'Teddy bear', prix: 250 },
  { code: 'rose', fr: 'Rose', en: 'Rose', prix: 500 }, { code: 'coeur', fr: 'Cœur', en: 'Heart', prix: 1000 }, { code: 'papillon', fr: 'Papillon', en: 'Butterfly', prix: 1500 },
  { code: 'bouquet', fr: 'Bouquet', en: 'Bouquet', prix: 2000 }, { code: 'renard', fr: 'Renard', en: 'Fox', prix: 3000 }, { code: 'parfum', fr: 'Parfum', en: 'Perfume', prix: 5000 },
  { code: 'couronne', fr: 'Couronne', en: 'Crown', prix: 7500 }, { code: 'baleine', fr: 'Baleine galactique', en: 'Galactic whale', prix: 10000 }, { code: 'dragon', fr: 'Dragon galactique', en: 'Galactic dragon', prix: 20000 },
  { code: 'phenix', fr: 'Phénix', en: 'Phoenix', prix: 30000 }, { code: 'licorne', fr: 'Licorne galactique', en: 'Galactic unicorn', prix: 50000 },
  { code: 'diamant', fr: 'Diamant', en: 'Diamond', prix: 75000 }, { code: 'elephant', fr: 'Éléphant d’or', en: 'Golden elephant', prix: 100000 },
  { code: 'bague', fr: 'Bague de diamants', en: 'Diamond ring', prix: 150000 }, { code: 'voiture', fr: 'Voiture de luxe', en: 'Luxury car', prix: 200000 },
  { code: 'jet', fr: 'Jet privé', en: 'Private jet', prix: 300000 }, { code: 'chateau', fr: 'Château', en: 'Castle', prix: 500000 },
];
const fmt = (n: number) => n.toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, '\u2009');
const unsplash = (id: string, w: number, h: number) => `https://images.unsplash.com/${id}?auto=format&fit=crop&crop=faces,top&w=${w}&h=${h}&q=75`;

/**
 * Proposition de landing « futuriste » (/futur, /en/futur) : la marque sur fond sombre — ciel prune étoilé, verre dépoli,
 * halos or/orange, cadeaux en orbite autour d'un profil vérifié, ticker des cadeaux et des chiffres, portefeuille en vitrine.
 * Mêmes règles de fond que la landing actuelle : hero en deux phrases, un cadeau « met en avant, il n'achète rien »,
 * chiffres concrets, aucune promesse de réponse. Page statique, sans base de données (prix par défaut).
 */
export async function Futur({ lang }: { lang: Lang }) {
  const t = tr(lang);
  const tarifs = await lireTarifs();
  const wa = MEDIA.profils[0];
  const stickers = (codes: string[]) => codes.map((c) => CATALOGUE.find((x) => x.code === c)!);
  const ctaOffres = (code: 'gratuit' | 'essentiel' | 'premium') => (
    <Link className={`of-cta${code === 'premium' ? ' or' : ''}`} href="/inscription">
      {code === 'gratuit' ? t('Commencer gratuitement', 'Start for free') : t('Créer mon compte', 'Sign up')}
    </Link>
  );
  const ticks: { img?: string; txt: string }[] = [
    ...stickers(['etoile', 'rose', 'coeur', 'bouquet', 'couronne', 'dragon', 'licorne']).map((c) => ({ img: `/cadeaux/${c.code}-192.webp`, txt: `${lang === 'en' ? c.en : c.fr} · ${fmt(c.prix)} FCFA` })),
    { txt: t('80 % de chaque cadeau au destinataire', '80 % of every gift to the recipient') },
    { img: '/brand/mark-blanc.png', txt: t('Profils vérifiés un par un', 'Profiles verified one by one') },
    { txt: t('Retrait Mobile Money dès 10 000 FCFA', 'Mobile Money withdrawal from 10,000 FCFA') },
    { txt: t('Versé sous 7 jours après validation', 'Paid within 7 days of approval') },
    { txt: t('Stories de 24 h · Fil à la TikTok', '24-hour Stories · TikTok-style feed') },
    { txt: t('Ambassadeur : 50 FCFA par inscription vérifiée', 'Ambassador: 50 FCFA per verified signup') },
  ];
  const tickerItems = ticks.map((k, i) => (
    <li key={i} className="fz-tick">
      {k.img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={k.img} alt="" width={24} height={24} loading="lazy" decoding="async" />
      ) : <span className="fz-point" style={{ animation: 'none' }} />}
      {k.txt}
    </li>
  ));
  return (
    <main className="fz">
      <div className="fz-ciel" aria-hidden="true"><div className="fz-etoiles" /><div className="fz-grille" /></div>

      <header className="fz-hero">
        <div className="fz-wrap">
          <SiteNav lang={lang} path="/futur" sombre />
          <div className="fz-hero-grille">
            <div>
              <span className="fz-pastille"><span className="fz-point" /> <b>{t('Nouveau', 'New')}</b> {t('Les cadeaux qu’on t’envoie se retirent en Mobile Money', 'Gifts you receive can be withdrawn via Mobile Money')}</span>
              <h1 className="fz-h1">{t('Du vrai. Et ça rapporte.', 'Real people. And it pays.')}</h1>
              <p className="fz-sous">{t('Des profils vérifiés un par un — pas de faux comptes. Et si tu plais, ça peut rapporter : 80 % des cadeaux que tu reçois vont sur ton portefeuille, retirables en Mobile Money.', 'Profiles verified one by one — no fake accounts. And if they like you, it can pay: 80 % of the gifts you receive land in your wallet, withdrawable via Mobile Money.')}</p>
              <div className="fz-actions">
                <Link href="/inscription" className="fz-btn">{t('Créer mon compte gratuit', 'Create my free account')}</Link>
                <Link href={href(lang, '/comment-ca-marche')} className="fz-btn verre">{t('Voir comment ça marche', 'See how it works')}</Link>
              </div>
              <ul className="fz-confiance">
                <li><ShieldIcon size={16} /> {t('Profils vérifiés un par un', 'Profiles verified one by one')}</li>
                <li><GiftIcon size={16} /> {t('80 % des cadeaux pour toi', '80 % of gifts go to you')}</li>
                <li><WalletIcon size={16} /> {t('Retrait Mobile Money dès 10 000 FCFA', 'Mobile Money from 10,000 FCFA')}</li>
              </ul>
            </div>

            {/* Aperçu : un profil vérifié au centre, les cadeaux en orbite, le solde qui monte. */}
            <div className="fz-orbite" role="img" aria-label={t('Aperçu : un profil vérifié, des cadeaux, un portefeuille', 'Preview: a verified profile, gifts, a wallet')}>
              <div className="fz-halo" />
              <div className="fz-anneau a1" /><div className="fz-anneau a2" /><div className="fz-anneau i1" />
              <div className="fz-tel">
                <div className="fz-tel-encoche" />
                <div className="fz-ecran">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={MEDIA.aicha.src} alt="" width={700} height={1100} fetchPriority="high" decoding="async" />
                  <div className="fz-fiche-actions"><span><HeartIcon size={16} /></span><span><MsgIcon size={16} /></span></div>
                  <div className="fz-fiche">
                    <small><ShieldIcon size={12} /> {t('Identité vérifiée', 'Identity verified')}</small>
                    <b>Aïcha, 27</b>
                    <span>{t('Abidjan · Architecte', 'Abidjan · Architect')}</span>
                    <div className="fz-fiche-tags"><i>{t('Relation sérieuse', 'Serious relationship')}</i><i>{t('Cuisine', 'Cooking')}</i><i>{t('Voyages', 'Travel')}</i></div>
                  </div>
                </div>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="fz-sticker s1" src="/cadeaux/etoile-192.webp" alt="" width={64} height={64} decoding="async" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="fz-sticker s2" src="/cadeaux/rose-192.webp" alt="" width={56} height={56} decoding="async" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="fz-sticker s3" src="/cadeaux/coeur-192.webp" alt="" width={64} height={64} decoding="async" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="fz-sticker s4" src="/cadeaux/papillon-192.webp" alt="" width={64} height={64} decoding="async" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="fz-sticker s5" src="/cadeaux/licorne-192.webp" alt="" width={60} height={60} decoding="async" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="fz-sticker s6" src="/cadeaux/bouquet-192.webp" alt="" width={48} height={48} decoding="async" />
              <div className="fz-flottant f1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/cadeaux/rose-192.webp" alt="" width={26} height={26} decoding="async" />
                <span>{t('Rose reçue', 'Rose received')}<small className="or">+400 FCFA · {t('sur ton solde', 'to your balance')}</small></span>
              </div>
              <div className="fz-flottant f2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={unsplash(wa.id, 96, 96)} alt="" width={26} height={26} decoding="async" />
                <span>{wa.nom} · {wa.ville}<small><span className="vivant" /> {t('Ton match est en ligne', 'Your match is online')}</small></span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Ticker : les cadeaux et les chiffres, qui défilent comme un cours. */}
      <div className="fz-ticker" aria-hidden="true">
        <div className="fz-ticker-in">
          <ul>{tickerItems}</ul>
          <ul aria-hidden="true">{tickerItems}</ul>
        </div>
      </div>

      {/* Ce qu'on fait autrement : bento en verre dépoli. */}
      <section className="fz-section" aria-labelledby="fz1">
        <div className="fz-wrap">
          <div className="fz-tete fz-reveal">
            <span className="fz-surtitre">{t('Ce qu’on fait autrement', 'What we do differently')}</span>
            <h2 id="fz1" className="fz-h2">{t('Une app de rencontres, pas un catalogue', 'A dating app, not a catalogue')}</h2>
            <p className="fz-intro">{t('Tout part d’une règle : ici, tout le monde est vrai. Le reste — cadeaux, portefeuille, matchs — est construit autour de ça.', 'It all starts with one rule: here, everyone is real. Everything else — gifts, wallet, matches — is built around that.')}</p>
          </div>
          <div className="fz-bento">
            <article className="fz-tuile fz-verre fz-surbrillance large fz-reveal">
              <div className="fz-tuile-ico"><ShieldIcon size={22} /></div>
              <h3>{t('Chaque profil est vérifié', 'Every profile is verified')}</h3>
              <p>{t('Selfie vidéo avec un geste tiré au hasard, puis pièce d’identité. Un par un, par l’équipe — pas un badge acheté.', 'A video selfie with a randomly drawn gesture, then an ID. One by one, by the team — not a badge you can buy.')}</p>
              <div className="fz-mini fz-niveaux">
                <div className="fz-niveau"><span className="n">1</span><small>{t('Photos', 'Photos')}</small><span>{t('3 photos, bio', '3 photos, bio')}</span></div>
                <div className="fz-niveau"><span className="n">2</span><small>{t('Selfie vidéo', 'Video selfie')}</small><span>{t('Le geste demandé', 'The drawn gesture')}</span></div>
                <div className="fz-niveau"><span className="n">3</span><small>{t('Identité', 'Identity')}</small><span>{t('Badge, visibilité, 7 j d’Essentiel, retrait débloqué', 'Badge, visibility, 7 days of Essential, withdrawals unlocked')}</span></div>
              </div>
            </article>
            <article className="fz-tuile fz-verre etroit fz-reveal">
              <div className="fz-tuile-ico"><HeartIcon size={22} /></div>
              <h3>{t('Un Fil à la TikTok', 'A TikTok-style feed')}</h3>
              <p>{t('Des profils qui défilent, des stories de 24 h, des gens près de chez toi ou de partout.', 'Profiles that scroll by, 24-hour Stories, people near you or anywhere.')}</p>
              <div className="fz-mini fz-stories" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((i) => (
                  <i key={i}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={unsplash(MEDIA.profils[i].id, 96, 96)} alt="" width={46} height={46} loading="lazy" decoding="async" /></i>
                ))}
              </div>
            </article>
            <article className="fz-tuile fz-verre etroit fz-reveal">
              <div className="fz-tuile-ico"><MsgIcon size={22} /></div>
              <h3>{t('Un message avec ton like', 'A message with your like')}</h3>
              <p>{t('Pas besoin d’attendre un match pour dire quelque chose de vrai.', 'No need to wait for a match to say something real.')}</p>
              <div className="fz-mini fz-bulles" aria-hidden="true">
                <span className="fz-bulle">{t('Ton profil m’a fait sourire. Ta semaine ?', 'Your profile made me smile. How’s your week?')}</span>
                <span className="fz-bulle moi">{t('Un peu longue. Ça se arrange ce soir ?', 'A bit long. Tonight fixes it?')}</span>
              </div>
            </article>
            <article className="fz-tuile fz-verre etroit fz-reveal">
              <div className="fz-tuile-ico"><BellIcon size={22} /></div>
              <h3>{t('C’est un match, tu sais quand écrire', 'It’s a match, you know when to write')}</h3>
              <p>{t('« Ton match est en ligne, va lui écrire » : tu le sais au bon moment, pas trois jours trop tard.', '“Your match is online, go say hi”: you know at the right time, not three days late.')}</p>
              <ul className="fz-mini fz-confiance" aria-hidden="true" style={{ margin: 0 }}>
                <li><span className="vivant" /> {t('Awa est en ligne', 'Awa is online')}</li>
              </ul>
            </article>
            <article className="fz-tuile fz-verre etroit fz-reveal">
              <div className="fz-tuile-ico"><GiftIcon size={22} /></div>
              <h3>{t('Un cadeau qui a de la valeur — pour les deux', 'A gift with value — for both')}</h3>
              <p>{t('Il met ton profil en avant. Et 80 % de sa valeur va à qui le reçoit.', 'It puts your profile forward. And 80 % of its value goes to whoever receives it.')}</p>
              <ul className="fz-mini fz-confiance" aria-hidden="true" style={{ margin: 0 }}>
                {stickers(['etoile', 'rose', 'coeur']).map((c) => (
                  <li key={c.code}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={`/cadeaux/${c.code}-192.webp`} alt="" width={40} height={40} loading="lazy" decoding="async" style={{ filter: 'drop-shadow(0 8px 12px rgba(0,0,0,.6))' }} /></li>
                ))}
              </ul>
            </article>
            <article className="fz-tuile fz-verre etroit fz-reveal">
              <div className="fz-tuile-ico"><GlobeIcon size={22} /></div>
              <h3>{t('Tes montants dans ta devise', 'Your amounts in your currency')}</h3>
              <p>{t('FCFA, EUR ou USD : solde, cadeaux et prix suivent ton réglage.', 'FCFA, EUR or USD: balance, gifts and prices follow your setting.')}</p>
            </article>
            <article className="fz-tuile fz-verre fz-surbrillance large fz-reveal">
              <div className="fz-tuile-ico"><WalletIcon size={22} /></div>
              <h3>{t('Un portefeuille à deux compartiments', 'A wallet with two compartments')}</h3>
              <p>
                {t('D’un côté tes ', 'On one side your ')}<b>{t('recharges', 'top-ups')}</b>{t(', pour offrir. De l’autre tes ', ', to send gifts. On the other your ')}<b>{t('gains', 'earnings')}</b>
                {t(', à retirer en Mobile Money dès 10 000 FCFA, versés sous 7 jours après validation.', ', withdrawable via Mobile Money from 10,000 FCFA, paid within 7 days of approval.')}
              </p>
              <div className="fz-mini fz-comp-kpi" aria-hidden="true">
                <span>{t('Recharges', 'Top-ups')} · 5 000 FCFA</span>
                <span>{t('Gains', 'Earnings')} · 16 000 FCFA</span>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Cadeaux : le catalogue complet, prix en clair. */}
      <section className="fz-section" id="cadeaux" aria-labelledby="fz2">
        <div className="fz-wrap">
          <div className="fz-tete fz-reveal">
            <span className="fz-surtitre">{t('Les cadeaux', 'The gifts')}</span>
            <h2 id="fz2" className="fz-h2">{t('Ici, séduire a de la valeur', 'Here, courting has value')}</h2>
            <p className="fz-intro">{t('20 cadeaux, de 50 à 500 000 FCFA, envoyés en une seconde sur le Fil, dans Découvrir ou en conversation. Un cadeau met ton profil en avant — 24 h à 14 jours selon sa valeur.', '20 gifts, from 50 to 500,000 FCFA, sent in a second on the feed, in Discover or in a chat. A gift puts your profile forward — 24 h to 14 days depending on its value.')}</p>
          </div>
          <ul className="fz-cadeaux" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {CATALOGUE.map((c) => (
              <li key={c.code} className="fz-cadeau fz-verre">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/cadeaux/${c.code}-192.webp`} alt="" width={64} height={64} loading="lazy" decoding="async" />
                <b>{lang === 'en' ? c.en : c.fr}</b>
                <small>{fmt(c.prix)} FCFA</small>
              </li>
            ))}
          </ul>
          <div className="fz-credo fz-reveal">
            <p>{t('Un cadeau met en avant, il n’achète rien.', 'A gift puts you forward, it buys nothing.')}</p>
            <small>{t('Et 80 % de chaque cadeau reçu arrive sur ton portefeuille.', 'And 80 % of every gift you receive lands in your wallet.')}</small>
          </div>
        </div>
      </section>

      {/* Portefeuille : ce que ça donne côté gains. */}
      <section className="fz-section" aria-labelledby="fz3">
        <div className="fz-wrap fz-deux">
          <div className="fz-reveal">
            <span className="fz-surtitre">{t('Ton portefeuille', 'Your wallet')}</span>
            <h2 id="fz3" className="fz-h2">{t('Tes gains, en vrai', 'Your earnings, for real')}</h2>
            <p className="fz-intro">
              {t('Ce qu’on t’envoie ne reste pas en jetons : ', 'What you receive doesn’t stay as tokens: ')}<b>80 %</b>{t(' de chaque cadeau deviennent du solde, retirable en ', ' of every gift becomes balance, withdrawable via ')}<b>Mobile Money</b>{t(' dès ', ' from ')}<b>10 000 FCFA</b>{t(', versé sous ', ', paid within ')}<b>7 jours</b>{t(' après validation.', ' of approval.')}
            </p>
            <ul className="fz-liste">
              <li><Check size={18} /> {t('Deux compartiments séparés : recharges (pour offrir) et gains (à retirer).', 'Two separate compartments: top-ups (to send) and earnings (to withdraw).')}</li>
              <li><Check size={18} /> {t('Retrait Mobile Money : Orange Money, Wave, MTN MoMo, Moov. Un retrait à la fois, 7 jours au plus.', 'Mobile Money withdrawal: Orange Money, Wave, MTN MoMo, Moov. One at a time, 7 days at most.')}</li>
              <li><Check size={18} /> {t('Identité certifiée (niveau 3) requise pour retirer — badge et visibilité en bonus.', 'Certified identity (level 3) required to withdraw — badge and visibility as a bonus.')}</li>
            </ul>
          </div>
          <div className="fz-montre fz-verre fz-surbrillance fz-reveal" aria-label={t('Aperçu du portefeuille', 'Wallet preview')}>
            <div className="fz-carte-solde">
              <small>{t('Solde disponible', 'Available balance')}</small>
              <b>16 000 FCFA</b>
              <div className="fz-stats">
                <div><small>{t('En attente', 'Pending')}</small><span>0</span></div>
                <div><small>{t('Rechargé', 'Topped up')}</small><span>5 000</span></div>
                <div><small>{t('Reçu', 'Received')}</small><span>16 000</span></div>
              </div>
            </div>
            <div className="fz-comp recharge">
              <div className="fz-comp-tete"><b>{t('Mes recharges', 'My top-ups')}</b><small>{t('Pour offrir', 'To send gifts')}</small></div>
              <div className="fz-comp-kpi"><span>{t('Total rechargé', 'Total topped up')}</span> 5 000 FCFA</div>
              <div className="fz-ligne"><span>{t('Recharge · GeniusPay', 'Top-up · GeniusPay')}</span><small>{t('Crédité', 'Credited')}</small></div>
              <span className="fz-btn petit">{t('Recharger mes crédits', 'Top up my credits')}</span>
            </div>
            <div className="fz-comp gains">
              <div className="fz-comp-tete"><b>{t('Mes gains', 'My earnings')}</b><small>{t('Retirable', 'Withdrawable')}</small></div>
              <div className="fz-comp-kpi"><span>{t('Dragon galactique reçu', 'Galactic dragon received')}</span> +16 000 FCFA</div>
              <div className="fz-ligne"><span>MTN MoMo · 16 000 FCFA</span><small>{t('Versé sous 7 j', 'Paid within 7 d')}</small></div>
              <span className="fz-btn petit">{t('Retirer mes gains', 'Withdraw my earnings')}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Programme ambassadeur. */}
      <section className="fz-section" style={{ paddingTop: 0 }} aria-labelledby="fz4">
        <div className="fz-wrap">
          <div className="fz-amb fz-verre fz-reveal">
            <div>
              <span className="fz-surtitre" style={{ marginBottom: 10 }}><MegaphoneIcon size={16} /> {t('Programme ambassadeur', 'Ambassador programme')}</span>
              <b>{t('Fais connaître loveinfinity, ça rapporte', 'Spread the word about loveinfinity, it pays')}</b>
              <p><b>50 FCFA</b>{t(' par inscription vérifiée, plus ', ' per verified signup, plus ')}<b>5 %</b>{t(' du premier abonnement de tes filleuls — suivis dans ton espace ambassadeur.', ' of your referrals’ first subscription — tracked in your ambassador space.')}</p>
            </div>
            <Link href={href(lang, '/ambassadeurs')} className="fz-btn verre">{t('Devenir ambassadeur', 'Become an ambassador')}</Link>
          </div>
        </div>
      </section>

      {/* Trois étapes. */}
      <section className="fz-section" style={{ paddingTop: 0 }} aria-labelledby="fz5">
        <div className="fz-wrap">
          <div className="fz-tete fz-reveal">
            <span className="fz-surtitre">{t('Pour commencer', 'To get started')}</span>
            <h2 id="fz5" className="fz-h2">{t('Trois étapes, et tu es dedans', 'Three steps and you’re in')}</h2>
          </div>
          <ol className="fz-etapes" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            <li className="fz-etape fz-verre fz-reveal"><span className="n">01</span><h3>{t('Crée ton profil', 'Create your profile')}</h3><p>{t('Trois photos, une bio, ce qui te fait rire. Trois minutes.', 'Three photos, a bio, what makes you laugh. Three minutes.')}</p></li>
            <li className="fz-etape fz-verre fz-reveal"><span className="n">02</span><h3>{t('Fais-toi vérifier', 'Get verified')}</h3><p>{t('Selfie vidéo avec geste, puis pièce d’identité. Niveau 3 : badge, plus de visibilité, ', 'Video selfie with a gesture, then your ID. Level 3: badge, more visibility, ')}<b>{t('7 jours d’Essentiel', '7 days of Essential')}</b>{t(' offerts et le retrait débloqué.', ' offered and withdrawals unlocked.')}</p></li>
            <li className="fz-etape fz-verre fz-reveal"><span className="n">03</span><h3>{t('Rencontre', 'Meet')}</h3><p>{t('Like avec un mot, story, cadeau si tu veux te démarquer. Le reste, c’est toi.', 'Like with a note, a story, a gift if you want to stand out. The rest is you.')}</p></li>
          </ol>
        </div>
      </section>

      {/* Offres : mêmes prix que /tarifs (lus en base, valeurs par défaut sinon). */}
      <section className="fz-section" style={{ paddingTop: 0 }} aria-labelledby="fz6">
        <div className="fz-wrap">
          <div className="fz-tete fz-reveal">
            <span className="fz-surtitre">{t('Les offres', 'Plans')}</span>
            <h2 id="fz6" className="fz-h2">{t('Gratuit pour commencer. Premium pour te démarquer.', 'Free to start. Premium to stand out.')}</h2>
            <p className="fz-intro">{t('Mobile Money ou carte. Pas de pièces qui expirent, pas de renouvellement caché.', 'Mobile Money or card. No coins that expire, no hidden renewal.')}</p>
          </div>
          <div style={{ marginTop: 36 }}>
            <Offres lang={lang} plans={tarifs.plans} remises={tarifs.remises} cta={ctaOffres} actif={null} />
          </div>
        </div>
      </section>

      {/* Appel final. */}
      <section id="cta-final" className="fz-final" aria-labelledby="fz7">
        <div className="fz-wrap">
          <div className="fz-final-in fz-verre fz-surbrillance">
            <h2 id="fz7">{t('Prêt(e) à rencontrer quelqu’un de vrai ?', 'Ready to meet someone real?')}</h2>
            <p>{t('Inscription gratuite, profils vérifiés un par un. Et si tu plais, ça peut rapporter.', 'Free to join, profiles verified one by one. And if they like you, it can pay.')}</p>
            <div className="fz-actions">
              <Link href="/inscription" className="fz-btn">{t('Créer mon compte gratuit', 'Create my free account')}</Link>
              <Link href={href(lang, '/faq')} className="fz-lien">{t('Une question ? Voir la FAQ', 'A question? See the FAQ')}</Link>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter lang={lang} path="/" />
      <StickyCta label={t('Créer mon compte gratuit', 'Create my free account')} />
    </main>
  );
}
