import Link from 'next/link';
import { InstallLanding } from '@/components/InstallLanding';
import { BellIcon, Check, CrownIcon, GiftIcon, HeartIcon, MsgIcon, ShieldIcon, WalletIcon, XIcon, PinIcon } from '@/components/Icons';
import { SiteFooter, SiteNav } from '@/components/SiteChrome';
import { Offres } from '@/components/Offres';
import { href, tr, type Lang } from '@/lib/i18n';
import { lireTarifs } from '@/lib/tarifs';
import { HeroVideo } from '@/components/HeroVideo';
import { HeroTel } from '@/components/HeroTel';
import { ProfilRail } from '@/components/ProfilRail';
import { MEDIA } from '@/lib/media';
import { StickyCta } from '@/components/StickyCta';
import { PRESTIGE_MIN } from '@/lib/cadeaux';

/** Les 20 stickers du catalogue (public/cadeaux/<code>-192.webp), du plus petit au plus grand : l'aperçu de la section cadeaux. Mêmes noms et prix que l'app. */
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

export async function Home({ lang }: { lang: Lang }) {
  const t = tr(lang);
  const tarifs = await lireTarifs();
  const niveau = (m: (typeof MEDIA.profils)[number]) => (m.niveau >= 3 ? t('Identité vérifiée', 'Identity verified') : t('Selfie vérifié', 'Selfie verified'));
  const heroProfils = [
    {
      src: MEDIA.aicha.src, alt: MEDIA.aicha.alt, nom: 'Aïcha', age: 27,
      badge: t('Identité vérifiée', 'Identity verified'), lieu: `Abidjan · ${t('Architecte', 'Architect')}`,
      tags: [t('Relation sérieuse', 'Serious relationship'), t('Cuisine', 'Cooking'), t('Voyages', 'Travel')],
    },
    {
      src: `https://images.unsplash.com/${MEDIA.profils[3].id}?auto=format&fit=crop&crop=faces,top&w=700&h=1100&q=75`, alt: '',
      nom: MEDIA.profils[3].nom, age: MEDIA.profils[3].age, badge: niveau(MEDIA.profils[3]),
      lieu: `${MEDIA.profils[3].ville} ${MEDIA.profils[3].fl}`, tags: lang === 'en' ? MEDIA.profils[3].en : MEDIA.profils[3].fr,
    },
    {
      src: `https://images.unsplash.com/${MEDIA.profils[4].id}?auto=format&fit=crop&crop=faces,top&w=700&h=1100&q=75`, alt: '',
      nom: MEDIA.profils[4].nom, age: MEDIA.profils[4].age, badge: niveau(MEDIA.profils[4]),
      lieu: `${MEDIA.profils[4].ville} ${MEDIA.profils[4].fl}`, tags: lang === 'en' ? MEDIA.profils[4].en : MEDIA.profils[4].fr,
    },
  ];
  const piste = [...heroProfils, heroProfils[0]]; // la dernière carte répète la première, pour un défilement sans à-coup
  return (
    <main className="lp lp2">
      <header className="lp2-hero">
        <HeroVideo src={MEDIA.heroVideo} poster={MEDIA.heroPoster} />
        <div className="lp-wrap">
          <SiteNav lang={lang} path="/" />
          <div className="lp2-hero-grille">
            <div className="lp2-hero-txt">
              <a href="#cadeaux" className="lp2-nouveau"><b>{t('Nouveau', 'New')}</b> {t('Les cadeaux qu’on t’envoie se retirent en Mobile Money', 'The gifts you receive can be withdrawn via Mobile Money')}</a>
              <h1>{t('Du vrai. Et ça rapporte.', 'Real people. And it pays.')}</h1>
              <p className="lp2-sous">{t('Des profils vérifiés un par un — pas de faux comptes. Et si tu plais, ça peut rapporter : 80 % des cadeaux que tu reçois vont sur ton portefeuille, retirables en Mobile Money.', 'Profiles verified one by one — no fake accounts. And if they like you, it can pay: 80 % of the gifts you receive land in your wallet, withdrawable via Mobile Money.')}</p>
              <div className="lp-actions">
                <Link href="/inscription" className="lp-btn or">{t('Créer mon compte gratuit', 'Create my free account')}</Link>
                <InstallLanding lang={lang} />
                <Link href={href(lang, '/comment-ca-marche')} className="lp-lien">{t('Voir comment ça marche', 'See how it works')}</Link>
              </div>
              <ul className="lp2-garanties">
                <li><Check size={15} /> {t('80 % des cadeaux reçus, pour toi', '80 % of gifts received, yours')}</li>
                <li><Check size={15} /> {t('Retrait Mobile Money dès 10 000 FCFA', 'Mobile Money withdrawal from 10,000 FCFA')}</li>
                <li><Check size={15} /> {t('Inscription gratuite, sans carte bancaire', 'Free to join, no card needed')}</li>
                <li><Check size={15} /> {t('5 likes par jour offerts', '5 likes a day, on us')}</li>
              </ul>
            </div>

            <div className="lp2-scene" aria-label={t('Aperçu de l’application', 'App preview')}>
              <HeroTel
                labels={{ d: t('Découvrir', 'Discover'), f: t('Fil', 'Feed') }}
                decouvrir={(
                  <div className="lp2-ecran">
                  <div className="lp2-haut"><span /></div>
                  <div className="pd-vitrine" aria-label={t('Exemples de profils à découvrir', 'Example profiles to discover')}>
                    <div className="pd-piste">
                      {piste.map((p, i) => (
                        <div className="pd-carte" key={i} aria-hidden={i === piste.length - 1}>
                          <div className="lp2-portrait"><img src={p.src} alt={p.alt} width={700} height={1100} {...(i === 0 ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const })} /></div>
                          <span className="lp2-badge"><ShieldIcon size={13} /> {p.badge}</span>
                          <div className="lp2-info">
                            <b>{p.nom} <em>{p.age}</em></b>
                            <span><PinIcon size={14} /> {p.lieu}</span>
                            <div>{p.tags.map((x) => <i key={x}>{x}</i>)}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="lp2-actions"><span className="x"><XIcon size={22} /></span><span className="m"><MsgIcon size={20} /></span><span className="c"><HeartIcon size={26} /></span></div>
                </div>
                )}
                fil={(
                  <div className="fl-ecran">
                    <div className="fl-piste">
                      <div className="fl-slide">
                        <img src={`https://images.unsplash.com/${MEDIA.profils[7].id}?auto=format&fit=crop&crop=faces,top&w=540&h=1000&q=72`} alt="" width={540} height={1000} />
                        <div className="fl-degrade" />
                        <div className="fl-rail"><span><HeartIcon size={22} /></span><span><MsgIcon size={22} /></span><span>⚑</span></div>
                        <div className="fl-bas">
                          <strong>{MEDIA.profils[7].nom} <em><ShieldIcon size={11} /> {t('Identité vérifiée', 'Identity verified')}</em></strong>
                          <p>{t('Samedi au marché de Ouaga 🌶️', 'Saturday at the Ouaga market 🌶️')}</p>
                          <small>{t('Il y a 2 h', '2 h ago')}</small>
                        </div>
                      </div>
                      <div className="fl-slide">
                        <img src={`https://images.unsplash.com/${MEDIA.profils[8].id}?auto=format&fit=crop&crop=faces,top&w=540&h=1000&q=72`} alt="" width={540} height={1000} loading="lazy" />
                        <div className="fl-degrade" />
                        <div className="fl-rail"><span><HeartIcon size={22} /></span><span><MsgIcon size={22} /></span><span>⚑</span></div>
                        <div className="fl-bas">
                          <strong>{MEDIA.profils[8].nom} <em><ShieldIcon size={11} /> {t('Selfie vérifié', 'Selfie verified')}</em></strong>
                          <p>{t('Pause café à Accra ☕', 'Coffee break in Accra ☕')}</p>
                          <small>{t('Il y a 5 h', '5 h ago')}</small>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              />
              <div className="lp2-flotte f1"><span className="ok"><Check size={14} /></span><div><b>{t('Selfie vérifié', 'Selfie verified')}</b><small>{t('Par notre équipe', 'By our team')}</small></div></div>
              <div className="lp2-flotte f2"><span className="coeur"><HeartIcon size={16} /></span><div><b>{t('C’est un match !', 'It’s a match!')}</b><small>{t('Aïcha et Moussa', 'Aïcha and Moussa')}</small></div></div>
              <div className="lp2-flotte f3"><small>{t('Mon dimanche idéal…', 'My ideal Sunday…')}</small><b>{t('Marché, attiéké poisson, plage.', 'Market, grilled fish, beach.')}</b></div>
              <p className="lp2-scene-note">{t('Aperçu de l’application · profils d’illustration', 'App preview · illustration profiles')}</p>
            </div>
          </div>
        </div>
      </header>

      <section className="cf-bande" aria-label={t('Nos engagements', 'Our commitments')}>
        <div className="lp-wrap">
          <ul>
            <li><span><ShieldIcon size={18} /></span><div><b>{t('Profils vérifiés par une équipe', 'Profiles verified by a team')}</b><small>{t('Photos et selfie vidéo contrôlés à la main ; pièce d’identité en option pour le badge Certifié.', 'Photos and video selfie checked by hand; ID document optional, for the Certified badge.')}</small></div></li>
            <li><span><Check size={18} /></span><div><b>{t('Ta vie privée protégée', 'Your privacy protected')}</b><small>{t('Ton nom et ton numéro ne sont jamais affichés sur ton profil.', 'Your name and number are never shown on your profile.')}</small></div></li>
            <li><span><HeartIcon size={18} /></span><div><b>{t('Gratuit pour commencer', 'Free to start')}</b><small>{t('5 likes par jour, sans carte bancaire. Abonnement sans renouvellement automatique.', '5 likes a day, no card needed. Subscriptions never renew automatically.')}</small></div></li>
          </ul>
        </div>
      </section>

      <section id="fil" className="fl-section" aria-labelledby="fl1">
        <div className="lp-wrap fl-grille">
                    <div>
            <h2 id="fl1" className="lp2-h2">{t('Un Fil à la TikTok, pour de vraies rencontres', 'A TikTok-style feed, for real connections')}</h2>
            <p className="lp-intro">{t('Fais défiler les photos et vidéos des membres, du haut vers le bas. Un geste pour aimer, un autre pour écrire.', 'Scroll through members’ photos and videos, top to bottom. One tap to like, one to write.')}</p>
            <ul className="fl-liste">
              <li><span><MsgIcon size={20} /></span><div><b>{t('Un membre par écran', 'One member per screen')}</b><small>{t('Plein écran, avec le son des vidéos quand tu le veux.', 'Full screen, with video sound when you want it.')}</small></div></li>
              <li><span><HeartIcon size={20} /></span><div><b>{t('Stories de 24 h, posts de 7 jours', '24-hour stories, 7-day posts')}</b><small>{t('Montre ton quotidien, ou publie un moment à garder plus longtemps avec une légende.', 'Share your day, or post a moment that stays longer with a caption.')}</small></div></li>
              <li><span><ShieldIcon size={20} /></span><div><b>{t('Rien d’anonyme', 'Nothing anonymous')}</b><small>{t('Seuls les profils à identité ou selfie vérifié y apparaissent, et chaque publication se signale en un tap.', 'Only profiles with a verified ID or selfie appear, and every post can be reported in one tap.')}</small></div></li>
            </ul>
            <div className="lp-actions" style={{ marginTop: 24 }}><Link href="/inscription" className="lp-btn or">{t('Voir le Fil', 'See the feed')}</Link></div>
          </div>
        </div>
      </section>

      <section className="cd-section" id="cadeaux" aria-labelledby="cd1">
        <div className="lp-wrap">
          <span className="cd-pastille"><GiftIcon size={14} /> {t('Catalogue · 20 cadeaux illustrés, de 50 à 500 000 FCFA', 'Catalogue · 20 illustrated gifts, 50 to 500,000 FCFA')}</span>
          <h2 id="cd1" className="lp2-h2">{t('Ici, séduire a de la valeur', 'Here, courting has value')}</h2>
          <p className="lp-intro">{t('Un like peut venir avec un cadeau : de 50 à 500 000 FCFA, payé par Mobile Money, il se transforme en revenu pour la personne qui le reçoit. Visibilité pour l’un, revenu pour l’autre — et jamais une réponse due.', 'A like can come with a gift: 50 to 500,000 FCFA, paid via Mobile Money, it turns into income for the person who receives it. Visibility for one, income for the other — and never a reply owed.')}</p>
          <div className="cd-vitrine" role="group" aria-label={t('Les cadeaux du catalogue, en aperçu', 'The gift catalogue, a preview')}>
            <div className="cd-vitrine-masque">
              <ul className="cd-rail">
                {[...CATALOGUE, ...CATALOGUE].map((c, i) => (
                  <li key={`${c.code}-${i}`} className={`cd-sticker${c.prix >= PRESTIGE_MIN ? ' prestige' : ''}`} aria-hidden={i >= CATALOGUE.length ? true : undefined}>
                    {c.prix >= PRESTIGE_MIN && <span className="cd-couronne"><CrownIcon size={11} /></span>}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/cadeaux/${c.code}-192.webp`} alt="" width={76} height={76} loading="lazy" decoding="async" />
                    <b>{lang === 'en' ? c.en : c.fr}</b>
                    <small>{lang === 'en' ? c.prix.toLocaleString('en-US') : c.prix.toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, '\u2009')} FCFA</small>
                  </li>
                ))}
              </ul>
            </div>
            <p className="cd-vitrine-note">{t('Un avant-goût du catalogue, du plus petit au plus grand : chacun met en avant, aucun n’achète une réponse. Les six Prestige (dès 75 000 FCFA) sont réservés aux profils certifiés. Les cadeaux reçus arrivent sur ton portefeuille, 80 % pour toi.', 'A taste of the catalogue, from the smallest to the greatest: each one puts you first, none buys a reply. The six Prestige gifts (from 75,000 FCFA) are reserved for certified profiles. Gifts you receive land in your wallet, 80 % yours.')}</p>
          </div>
          <ul className="cd-grille">
            <li><span><GiftIcon size={20} /></span><b>{t('Tu offres', 'You give')}</b><small>{t('Ton like passe en tête de sa file, avec ton cadeau et un mot. Tu es vu avant les autres — sans jamais forcer une réponse.', 'Your like goes to the top of their list, with your gift and a word. You’re seen before the others — without ever forcing a reply.')}</small></li>
            <li><span><WalletIcon size={20} /></span><b>{t('Tu reçois', 'You receive')}</b><small>{t('80 % de chaque cadeau arrive sur ton portefeuille. Tu le retires par Mobile Money (Wave, Orange Money, MTN MoMo, Moov) dès 10 000 FCFA, sous 7 jours, une fois ton identité certifiée.', '80 % of every gift lands in your wallet. Withdraw via Mobile Money (Wave, Orange Money, MTN MoMo, Moov) from 10,000 FCFA, within 7 days, once your identity is verified.')}</small></li>
            <li><span><ShieldIcon size={20} /></span><b>{t('Rien n’est dû', 'Nothing owed')}</b><small>{t('Un cadeau achète de la visibilité, pas une réponse. Si ton like n’est pas ouvert sous 72 h, tu es remboursé à 100 %, automatiquement.', 'A gift buys visibility, not a reply. If your like isn’t opened within 72 h, you get 100 % back, automatically.')}</small></li>
          </ul>
          <p className="cd-transparence">{t('Clair pour tout le monde : la plateforme conserve 20 % de chaque cadeau pour l’héberger, le sécuriser et verser les retraits. Plafonds : 5 cadeaux et 1 000 000 FCFA par jour et par membre, un seul cadeau par profil et par semaine ; les cadeaux Prestige (dès 75 000 FCFA) sont réservés aux profils certifiés. Chaque mouvement figure dans ton portefeuille, au FCFA près.', 'Clear for everyone: the platform keeps 20 % of each gift to host, secure and pay out withdrawals. Caps: 5 gifts and 1,000,000 FCFA per day per member, one gift per profile per week; Prestige gifts (from 75,000 FCFA) are reserved for certified profiles. Every movement shows in your wallet, to the FCFA.')}</p>
          <p className="cd-transparence">{t('Les cadeaux restent facultatifs : tu peux matcher, discuter et construire une vraie relation sans jamais en envoyer ni en recevoir. Et comme toujours, ne verse jamais d’argent en dehors du portefeuille loveinfinity à une personne rencontrée ici.', 'Gifts stay entirely optional: you can match, chat and build a real relationship without ever sending or receiving one. And as always, never send money outside the loveinfinity wallet to someone you met here.')}</p>
          <div className="lp-actions"><Link href="/inscription" className="lp-btn or">{t('Je crée mon profil', 'Create my profile')}</Link></div>
        </div>
      </section>

      <section className="pf-section" aria-labelledby="pf1">
        <div className="lp-wrap">
          <h2 id="pf1" className="lp2-h2">{t('Des profils de partout, qui te ressemblent', 'Profiles from everywhere, people like you')}</h2>
          <p className="lp-intro">{t('Un aperçu du style de profils que tu croiseras une fois inscrit(e) : chaque membre réel passe par la même vérification avant d’apparaître.', 'A preview of the kind of profiles you’ll meet once you join: every real member goes through the same verification before appearing.')}</p>
        </div>
        <ProfilRail className="pf-rail" ariaLabel={t('Exemples de profils', 'Example profiles')}>
          {MEDIA.profils.map((m) => (
            <li key={m.nom} className="pf-carte">
              <img src={`https://images.unsplash.com/${m.id}?auto=format&fit=crop&crop=faces,top&w=520&h=700&q=72`} alt="" width={520} height={700} loading="lazy" decoding="async" />
              <span className="pf-badge"><ShieldIcon size={12} /> {m.niveau >= 3 ? t('Identité vérifiée', 'Identity verified') : t('Selfie vérifié', 'Selfie verified')}</span>
              <div className="pf-info">
                <b>{m.nom} <em>{m.age}</em></b>
                <span><PinIcon size={13} /> {m.ville}, {lang === 'en' ? m.pays[1] : m.pays[0]} <span aria-hidden="true">{m.fl}</span></span>
                <div>{(lang === 'en' ? m.en : m.fr).map((x, i) => <i key={x}><span aria-hidden="true">{m.emo[i]}</span> {x}</i>)}</div>
              </div>
              <span className="pf-coeur" aria-hidden="true"><HeartIcon size={20} /></span>
            </li>
          ))}
          {/* Copie masquée (desktop + lecteurs d'écran) : permet au rail de boucler sans à-coup sur mobile */}
          {MEDIA.profils.map((m) => (
            <li key={`${m.nom}-copie`} className="pf-carte pf-copie" aria-hidden="true">
              <img src={`https://images.unsplash.com/${m.id}?auto=format&fit=crop&crop=faces,top&w=520&h=700&q=72`} alt="" width={520} height={700} loading="lazy" decoding="async" />
              <span className="pf-badge"><ShieldIcon size={12} /> {m.niveau >= 3 ? t('Identité vérifiée', 'Identity verified') : t('Selfie vérifié', 'Selfie verified')}</span>
              <div className="pf-info">
                <b>{m.nom} <em>{m.age}</em></b>
                <span><PinIcon size={13} /> {m.ville}, {lang === 'en' ? m.pays[1] : m.pays[0]} <span aria-hidden="true">{m.fl}</span></span>
                <div>{(lang === 'en' ? m.en : m.fr).map((x, i) => <i key={x}><span aria-hidden="true">{m.emo[i]}</span> {x}</i>)}</div>
              </div>
              <span className="pf-coeur" aria-hidden="true"><HeartIcon size={20} /></span>
            </li>
          ))}
        </ProfilRail>
        <div className="lp-wrap">
          <p className="pf-note">{t('Ci-dessus : photos et prénoms d’illustration, pour montrer le style de l’app — pas des membres inscrits. Une fois sur loveinfinity, tu rencontres de vraies personnes d’Afrique, d’Europe et d’ailleurs, vérifiées une par une.', 'Above: illustration photos and first names, to show the app’s style — not actual members. Once on loveinfinity, you meet real people from Africa, Europe and beyond, verified one by one.')}</p>
          <div className="lp-actions" style={{ marginTop: 18 }}>
            <Link href="/inscription" className="lp-btn or">{t('Créer mon profil gratuit', 'Create my free profile')}</Link>
          </div>
        </div>
      </section>

      <section className="lp2-section it-section" aria-labelledby="it1">
        <div className="lp-wrap">
          <h2 id="it1" className="lp2-h2">{t('Qu’est-ce que tu cherches ?', 'What are you looking for?')}</h2>
          <p className="lp-intro">{t('Choisis ton intention à l’inscription : tu ne vois que des personnes qui cherchent la même chose.', 'Pick your intention when you sign up: you only see people who want the same thing.')}</p>
          <ul className="it-grille">
            <li><Link href="/inscription"><span aria-hidden="true">💍</span><b>{t('Relation sérieuse', 'Serious relationship')}</b><small>{t('Construire quelque chose de durable.', 'Build something that lasts.')}</small></Link></li>
            <li><Link href="/inscription"><span aria-hidden="true">💒</span><b>{t('Mariage', 'Marriage')}</b><small>{t('Trouver la personne avec qui avancer.', 'Find the person to share a life with.')}</small></Link></li>
            <li><Link href="/inscription"><span aria-hidden="true">🤝</span><b>{t('Amitié', 'Friendship')}</b><small>{t('Rencontrer des gens près de chez toi.', 'Meet people near you.')}</small></Link></li>
            <li><Link href="/inscription"><span aria-hidden="true">✨</span><b>{t('Découverte', 'Discovery')}</b><small>{t('Voir ce qui se présente, sans pression.', 'See what comes your way, no pressure.')}</small></Link></li>
          </ul>
        </div>
      </section>

      <section className="lp2-section" aria-labelledby="d1">
        <div className="lp-wrap">
          <h2 id="d1" className="lp2-h2">{t('Ce qu’on fait autrement', 'What we do differently')}</h2>
          <p className="lp-intro">{t('Pas de faux profils, pas de messages vides. Chaque détail est pensé pour que tu rencontres des personnes réelles, et que la conversation démarre bien.', 'No fake profiles, no empty messages. Every detail is built so you meet real people and the conversation starts well.')}</p>
          <div className="lp2-bento">
            <article className="b a">
              <h3>{t('Chaque profil est vérifié', 'Every profile is verified')}</h3>
              <p>{t('Les badges se gagnent, ils ne se déclarent pas. Une personne sans vérification ne peut pas t’écrire.', 'Badges are earned, not claimed. Someone without verification can’t message you.')}</p>
              <ol className="lp2-echelle">
                <li><span><Check size={14} /></span><b>{t('Photos contrôlées', 'Photos checked')}</b><small>{t('Pour entrer', 'To get in')}</small></li>
                <li><span><Check size={14} /></span><b>{t('Selfie vidéo', 'Video selfie')}</b><small>{t('Pour écrire', 'To message')}</small></li>
                <li><span><Check size={14} /></span><b>{t('Pièce d’identité', 'ID document')}</b><small>{t('Le badge le plus fort', 'The strongest badge')}</small></li>
              </ol>
            </article>
            <article className="b">
              <h3>{t('Des questions qui font parler', 'Questions that get people talking')}</h3>
              <p>{t('Réponds à tes questions signature : ton premier message s’écrit presque tout seul.', 'Answer your signature questions: your first message almost writes itself.')}</p>
              <div className="lp2-qa"><small>{t('Ce qui me fait rire…', 'What makes me laugh…')}</small><b>{t('Les imitations de ma grand-mère.', 'My grandmother’s impressions.')}</b></div>
            </article>
            <article className="b">
              <h3>{t('Un profil à ton image', 'A profile that looks like you')}</h3>
              <p>{t('Thèmes Premium à motifs africains : Berbère, Zellige, Kente, Mandala…', 'Premium African pattern themes: Berber, Zellige, Kente, Mandala…')}</p>
              <div className="lp2-themes">
                {[['t1', t('Berbère', 'Berber')], ['t2', 'Kente'], ['t3', 'Zellige'], ['t4', 'Mandala']].map(([c, n], i) => (
                  <figure key={c} className={c}>
                    <div className="th-carte">
                      <img src={`https://images.unsplash.com/${MEDIA.profils[[1,3,2,4][i]].id}?auto=format&fit=crop&crop=faces,top&w=120&h=120&q=70`} alt="" width={120} height={120} loading="lazy" />
                      <span /><span />
                    </div>
                    <figcaption>{n}</figcaption>
                  </figure>
                ))}
              </div>
            </article>
            <article className="b">
              <h3>{t('Un message avec ton like', 'A message with your like')}</h3>
              <p>{t('Si c’est réciproque, ton message devient le début de la conversation.', 'If it’s mutual, your message becomes the start of the conversation.')}</p>
              <div className="lk-bloc">
                <div className="lk-ligne">
                  <img src={`https://images.unsplash.com/${MEDIA.profils[0].id}?auto=format&fit=crop&crop=faces,top&w=120&h=120&q=70`} alt="" width={120} height={120} loading="lazy" />
                  <div className="lp2-bulle">{t('Ton profil m’a fait sourire. Ta semaine ?', 'Your profile made me smile. How’s your week?')}</div>
                </div>
                <p className="lk-match"><HeartIcon size={14} /> {t('C’est réciproque : la conversation s’ouvre', 'It’s mutual: the conversation opens')}</p>
              </div>
            </article>
            <article className="b">
              <h3>{t('Stories de 24 h', '24-hour Stories')}</h3>
              <p>{t('Montre ton quotidien en photo, en vidéo de 60 s ou en texte. Ça disparaît tout seul.', 'Share your day in a photo, a 60 s video or text. It disappears on its own.')}</p>
              <div className="lp2-stories">
                {[[0, 'Awa', '🍲'], [1, 'Éric', '▶ 60 s'], [2, 'Camille', '☕'], [4, 'Fatou', '📷']].map(([i, n, b]) => (
                  <figure key={String(n)}>
                    <span className="st-anneau"><img src={`https://images.unsplash.com/${MEDIA.profils[i as number].id}?auto=format&fit=crop&crop=faces,top&w=140&h=140&q=70`} alt="" width={70} height={70} loading="lazy" /><em>{b}</em></span>
                    <figcaption>{n}</figcaption>
                  </figure>
                ))}
              </div>
            </article>
            <article className="b g">
              <div className="lp2-cadeau-txt">
                <h3>{t('Un cadeau qui a de la valeur — pour les deux', 'A gift that carries value — for both')}</h3>
                <p>{t('Accroche un sticker à ton like, de 50 à 500 000 FCFA : il passe en tête de sa file, et la personne reçoit 80 % du montant, à retirer par Mobile Money. Un cadeau met en avant, il n’achète rien : la réponse reste libre.', 'Attach a sticker to your like, from 50 to 500,000 FCFA: it goes to the top of their list, and they receive 80 % of the amount, withdrawable via Mobile Money. A gift puts you forward; it buys nothing: the reply stays free.')}</p>
                <ul className="lp2-cadeau-faits">
                  <li><b>50 → 500 000</b><small>{t('FCFA, payé par Mobile Money', 'FCFA, paid via Mobile Money')}</small></li>
                  <li><b>80 %</b><small>{t('pour la personne qui reçoit', 'to the person who receives it')}</small></li>
                  <li><b>72 h</b><small>{t('non ouvert → remboursé à 100 %', 'unopened → 100 % refunded')}</small></li>
                </ul>
              </div>
              <div className="lp2-cadeau-visuel" aria-hidden="true">
                <figure className="lp2-lk">
                  <img src={`https://images.unsplash.com/${MEDIA.profils[2].id}?auto=format&fit=crop&crop=faces,top&w=360&h=480&q=72`} alt="" width={180} height={240} loading="lazy" />
                  <span className="lp2-lk-pill"><img src="/cadeaux/rose-192.webp" alt="" width={20} height={20} /> {t('Rose', 'Rose')} · 500</span>
                  <figcaption><b>{MEDIA.profils[2].nom}, {MEDIA.profils[2].age}</b><small>{t('« Ton sourire m’a fait craquer 😍 »', '“Your smile got me 😍”')}</small></figcaption>
                </figure>
                <div className="lp2-portefeuille">
                  <span><WalletIcon size={14} /> {t('Ton portefeuille', 'Your wallet')}</span>
                  <b>+400 FCFA</b>
                  <small>{t('80 % de la rose · retrait Wave', '80 % of the rose · Wave withdrawal')}</small>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="mt-bande" id="matchs" aria-labelledby="mt1">
        <div className="lp-wrap mt-grille">
          <div className="mt-duo" aria-hidden="true">
            <img src={`https://images.unsplash.com/${MEDIA.profils[0].id}?auto=format&fit=crop&crop=faces,top&w=360&h=480&q=72`} alt="" width={360} height={480} loading="lazy" />
            <span className="mt-coeur"><HeartIcon size={26} /></span>
            <img src={`https://images.unsplash.com/${MEDIA.profils[1].id}?auto=format&fit=crop&crop=faces,top&w=360&h=480&q=72`} alt="" width={360} height={480} loading="lazy" />
          </div>
          <div>
            <h2 id="mt1" className="lp2-h2">{t('C’est un match, et tu sais quand écrire', 'It’s a match, and you know when to write')}</h2>
            <div className="mt-chat">
              <p className="n"><i aria-hidden="true"><BellIcon size={16} /></i><span><b>loveinfinity · {t('à l’instant', 'now')}</b><small>{t('Awa est en ligne, va lui écrire 💬', 'Awa is online — go say hi 💬')}</small></span></p>
              <p className="a">{t('Ton profil m’a fait sourire. Ta semaine ?', 'Your profile made me smile. How’s your week?')}</p>
              <p className="b">{t('Chargée, mais je cherche un café sympa pour samedi ☕', 'Busy, but I’m looking for a nice café for Saturday ☕')}</p>
              <p className="g"><img src="/cadeaux/rose-192.webp" alt="" width={44} height={44} loading="lazy" /><span><b>{t('Rose · 500 FCFA', 'Rose · 500 FCFA')}</b><small>{t('« Pour ton sourire 😊 »', '“For your smile 😊”')}</small></span></p>
              <p className="s">{t('📅 Sortie proposée : Café du coin, samedi 16 h', '📅 Outing suggested: Café du coin, Saturday 4 pm')}</p>
            </div>
            <div className="lp-actions" style={{ marginTop: 24 }}><Link href="/inscription" className="lp-btn or">{t('Je crée mon profil', 'Create my profile')}</Link></div>
          </div>
        </div>
        <div className="lp-wrap">
          <ul className="cd-grille mt-atouts">
            <li><span><MsgIcon size={20} /></span><b>{t('Écris au bon moment', 'Write at the right moment')}</b><small>{t('Dès que l’un de tes matchs se connecte, tu reçois « Awa est en ligne, va lui écrire 💬 ». Un tap ouvre la conversation, au moment où la personne est là.', 'As soon as one of your matches logs in, you get “Awa is online — go say hi 💬”. One tap opens the conversation, while they’re still there.')}</small></li>
            <li><span><BellIcon size={20} /></span><b>{t('Rien ne se perd, même app fermée', 'Nothing gets lost, even with the app closed')}</b><small>{t('Messages, cadeaux, sorties, matchs qui se connectent : chaque alerte arrive sur ton téléphone et se retrouve dans la cloche 🔔 de Messages. Tu choisis ce que tu veux recevoir.', 'Messages, gifts, outings, matches coming online: every alert reaches your phone and shows up in the 🔔 bell in Messages. You choose what you want to receive.')}</small></li>
            <li><span><GiftIcon size={20} /></span><b>{t('Un cadeau au cœur de la conversation', 'A gift right in the conversation')}</b><small>{t('Offre un sticker, de 50 à 500 000 FCFA, directement dans la discussion : il s’affiche comme un message, et 80 % du montant arrive sur le portefeuille de l’autre. Un cadeau ne t’achète rien : la réponse reste libre.', 'Send a sticker, from 50 to 500,000 FCFA, right in the chat: it shows as a message, and 80 % of the amount lands in their wallet. A gift buys you nothing: the reply stays free.')}</small></li>
          </ul>
        </div>
      </section>

      <section className="lp2-sombre" aria-labelledby="d2">
        <div className="lp-wrap">
          <h2 id="d2" className="lp2-h2">{t('Trois étapes, et tu es dedans', 'Three steps and you’re in')}</h2>
          <ol className="lp2-etapes">
            <li><b>1</b><h3>{t('Crée ton profil', 'Create your profile')}</h3><p>{t('Âge, ville, ce que tu cherches : relation sérieuse, mariage, amitié ou découverte.', 'Age, city, what you’re looking for: serious relationship, marriage, friendship or discovery.')}</p></li>
            <li><b>2</b><h3>{t('Fais-toi vérifier', 'Get verified')}</h3><p>{t('Tes photos et un selfie vidéo débloquent toute l’application. La pièce d’identité, facultative, donne le badge Certifié et 7 jours offerts. Notre équipe contrôle, puis supprime la vidéo et la pièce.', 'Your photos and a video selfie unlock the whole app. An ID, optional, earns the Certified badge and 7 free days. Our team checks, then deletes the video and the ID.')}</p></li>
            <li><b>3</b><h3>{t('Rencontre', 'Meet')}</h3><p>{t('Fais défiler, like, écris. Quand c’est réciproque, la conversation s’ouvre.', 'Swipe, like, write. When it’s mutual, the conversation opens.')}</p></li>
          </ol>
          <Link href={href(lang, '/securite')} className="lp-lien">{t('Comment nous vérifions', 'How we verify')}</Link>
        </div>
      </section>

      <section className="lp2-section" aria-labelledby="d3">
        <div className="lp-wrap">
          <h2 id="d3" className="lp2-h2">{t('Gratuit pour commencer. Premium pour te démarquer.', 'Free to start. Premium to stand out.')}</h2>
          <p className="lp-intro">{t('Mobile Money ou carte. Pas de pièces qui expirent, pas de renouvellement caché.', 'Mobile Money or card. No coins that expire, no hidden renewal.')}</p>
          <div style={{ marginTop: 40 }}>
            <Offres lang={lang} plans={tarifs.plans} remises={tarifs.remises}
              cta={(code) => <Link className={`of-cta${code === 'premium' ? ' or' : ''}`} href="/inscription">{code === 'gratuit' ? t('Commencer gratuitement', 'Start for free') : t('Créer mon compte', 'Create my account')}</Link>} />
          </div>
        </div>
      </section>


      <section className="lp2-section" aria-labelledby="q1">
        <div className="lp-wrap">
          <h2 id="q1" className="lp2-h2">{t('Avant de te lancer', 'Before you start')}</h2>
          <div className="qs-liste">
            <details><summary>{t('C’est vraiment gratuit ?', 'Is it really free?')}</summary><p>{t('Oui. Le plan Gratuit te donne 5 likes par jour, tous les profils vérifiés, tes matchs et tes messages. Essentiel et Premium sont facultatifs.', 'Yes. The Free plan gives you 5 likes a day, every verified profile, your matches and your messages. Essential and Premium are optional.')}</p></details>
            <details><summary>{t('Pourquoi dois-je me faire vérifier ?', 'Why do I have to be verified?')}</summary><p>{t('Pour que chacun sache qu’il parle à une vraie personne. Notre équipe contrôle tes photos et ton selfie vidéo, puis supprime la vidéo. La pièce d’identité est facultative : elle donne le badge Certifié, une visibilité prioritaire, 7 jours d’Essentiel offerts, les cadeaux Prestige et le retrait de tes gains, et elle est supprimée après contrôle.', 'So everyone knows they are talking to a real person. Our team checks your photos and video selfie, then deletes the video. The ID is optional: it gives the Certified badge, priority visibility, 7 free days of Essential, Prestige gifts and the withdrawal of your earnings, and is deleted after the check.')}</p></details>
            <details><summary>{t('Mon nom et mon numéro sont-ils visibles ?', 'Are my name and number visible?')}</summary><p>{t('Non. Seul ton prénom apparaît. Ton nom et ton numéro de téléphone restent privés.', 'No. Only your first name appears. Your last name and phone number stay private.')}</p></details>
            <details><summary>{t('Comment payer un abonnement ?', 'How do I pay for a subscription?')}</summary><p>{t('Par Mobile Money (Wave, Orange Money, MTN, Moov) ou par carte bancaire. Pas de renouvellement automatique : tu choisis 1, 3, 6 ou 12 mois.', 'By Mobile Money (Wave, Orange Money, MTN, Moov) or bank card. No automatic renewal: you choose 1, 3, 6 or 12 months.')}</p></details>
            <details><summary>{t('Comment fonctionnent les cadeaux ?', 'How do gifts work?')}</summary><p>{t('Tu recharges ton portefeuille (jusqu’à 500 000 FCFA, par Mobile Money ou carte), puis tu offres un sticker avec ton like, sur une publication ou dans une discussion. La personne reçoit 80 % du montant sur son portefeuille, retirable dès 10 000 FCFA une fois certifiée. Un cadeau met en avant, il n’achète rien. Envoyé depuis un profil ou Découvrir, il est remboursé à 100 % si ton like n’est pas ouvert sous 72 h ; envoyé sur une publication ou dans une conversation, il est remis aussitôt et n’est pas remboursable. Les cadeaux Prestige (dès 75 000 FCFA) sont réservés aux profils certifiés.', 'You top up your wallet (up to 500,000 FCFA, by Mobile Money or card), then attach a sticker to your like, to a post or in a chat. The other person receives 80 % of the amount on their wallet, withdrawable from 10,000 FCFA once certified. A gift puts you forward, it buys nothing. Sent from a profile or Discover, it’s refunded in full if your like isn’t opened within 72 h; sent on a post or in a chat, it’s delivered right away and isn’t refundable. Prestige gifts (from 75,000 FCFA) are reserved for certified profiles.')}</p></details>
          </div>
          <div className="lp-actions" style={{ marginTop: 28 }}><Link href={href(lang, '/faq')} className="lp-lien">{t('Voir toutes les questions', 'See all questions')}</Link></div>
        </div>
      </section>

      <section className="lp-section lp-ville" aria-labelledby="t5">
        <div className="lp-wrap lp-ville-grille">
          <div>
            <h2 id="t5">{t('Une communauté qui s’agrandit', 'A growing community')}</h2>
            <p className="lp-intro">{t('Ouvert à tous les pays : tu choisis ton pays et ta ville, et tu peux rencontrer des profils près de chez toi ou ailleurs dans le monde.', 'Open to every country: you choose your country and city, and you can meet people near you or anywhere in the world.')}</p>
            <div className="lp-actions" style={{ marginTop: 28 }}><Link href="/inscription" className="lp-btn or">{t('Rejoindre loveinfinity', 'Join loveinfinity')}</Link></div>
          </div>
          <div className="lp-pays" aria-label={t('Pays', 'Countries')}>
            {([['ci', 'Côte d’Ivoire', 'Côte d’Ivoire'], ['bf', 'Burkina Faso', 'Burkina Faso'], ['sn', 'Sénégal', 'Senegal'], ['ml', 'Mali', 'Mali'], ['tg', 'Togo', 'Togo'], ['bj', 'Bénin', 'Benin'], ['gh', 'Ghana', 'Ghana'], ['ng', 'Nigeria', 'Nigeria'], ['cm', 'Cameroun', 'Cameroon'], ['fr', 'France', 'France'], ['be', 'Belgique', 'Belgium'], ['ca', 'Canada', 'Canada'], ['us', 'États-Unis', 'United States'], ['gb', 'Royaume-Uni', 'United Kingdom'], ['ma', 'Maroc', 'Morocco'], ['br', 'Brésil', 'Brazil']] as const).map(([c, fr, en]) => (
              // eslint-disable-next-line @next/next/no-img-element
              <span key={c} className={`fg${c === 'ci' ? ' on' : ''}`} title={lang === 'en' ? en : fr}><img src={`/flags/${c}.svg`} width={40} height={27} alt={lang === 'en' ? en : fr} loading="lazy" />{c === 'ci' && <b>{t('ouvert', 'open')}</b>}</span>
            ))}
            <span className="fg" title={t('Le monde entier', 'Worldwide')}><span aria-hidden="true" style={{ fontSize: 24, lineHeight: 1 }}>🌍</span><b>{t('Le monde entier', 'Worldwide')}</b></span>
          </div>
        </div>
      </section>

      <section id="cta-final" className="lp-final" aria-labelledby="t6">
        <div className="lp-wrap">
          <h2 id="t6">{t('Prêt(e) à rencontrer quelqu’un de vrai ?', 'Ready to meet someone real?')}</h2>
          <div className="lp-actions" style={{ marginTop: 30 }}>
            <Link href="/inscription" className="lp-btn or">{t('Créer mon compte gratuit', 'Create my free account')}</Link>
            <Link href={href(lang, '/faq')} className="lp-lien">{t('Une question ? Voir la FAQ', 'A question? See the FAQ')}</Link>
          </div>
        </div>
      </section>

      <SiteFooter lang={lang} path="/" />
      <StickyCta label={t('Créer mon compte gratuit', 'Create my free account')} />
    </main>
  );
}
