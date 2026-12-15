import Link from 'next/link';
import { InstallLanding } from '@/components/InstallLanding';
import { BellIcon, Check, GiftIcon, HeartIcon, MsgIcon, ShieldIcon, XIcon, PinIcon } from '@/components/Icons';
import { SiteFooter, SiteNav } from '@/components/SiteChrome';
import { AnimationLanding } from '@/components/AnimationLanding';
import { href, tr, type Lang } from '@/lib/i18n';
import { HeroVideo } from '@/components/HeroVideo';
import { HeroTel } from '@/components/HeroTel';
import { ProfilRail } from '@/components/ProfilRail';
import { MEDIA } from '@/lib/media';
import { StickyCta } from '@/components/StickyCta';

/** Quelques stickers d'ambiance, sans prix : les règles complètes vivent dans Tarifs, pas sur la landing. */
const STICKERS: { code: string; fr: string; en: string }[] = [
  { code: 'etoile', fr: 'Étoile', en: 'Star' },
  { code: 'cerises', fr: 'Cerises', en: 'Cherries' },
  { code: 'rose', fr: 'Rose', en: 'Rose' },
  { code: 'coeur', fr: 'Cœur', en: 'Heart' },
  { code: 'papillon', fr: 'Papillon', en: 'Butterfly' },
  { code: 'bouquet', fr: 'Bouquet', en: 'Bouquet' },
  { code: 'renard', fr: 'Renard', en: 'Fox' },
  { code: 'licorne', fr: 'Licorne galactique', en: 'Galactic unicorn' },
];

export async function Home({ lang }: { lang: Lang }) {
  const t = tr(lang);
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
              <a href="#fil" className="lp2-nouveau"><b>{t('Nouveau', 'New')}</b> <span>{t('Le Fil', 'The Feed')}<span className="lp2-nouveau-suite">{t(' : ton quotidien, en photos et vidéos', ': your everyday life, in photos and videos')}</span></span></a>
              <h1>{t('Trouve ton amour infini.', 'Find your infinite love.')}</h1>
              <p className="lp2-sous">{t('Des personnes réelles, vérifiées une à une, pour une relation sérieuse.', 'Real people, verified one by one, for a serious relationship.')}<span className="lp2-sous-suite">{t('Et si ton cœur a de la place pour plus que toi, partage-le : ta famille, tes amis, tous ceux qui t’entourent.', 'And if your heart has room for more than yourself, share it: your family, your friends, everyone around you.')}</span></p>
              {/* Sur téléphone, la preuve visuelle arrive avant le bouton : des profils vérifiés, pas seulement des mots. */}
              <ul className="lp2-preuves" aria-label={t('Exemples de profils vérifiés', 'Examples of verified profiles')}>
                {heroProfils.map((p) => (
                  <li key={p.nom}>
                    <img src={p.src} alt="" width={180} height={240} loading="lazy" decoding="async" />
                    <span><ShieldIcon size={11} /> {p.badge}</span>
                    <b>{p.nom}, {p.age}</b>
                  </li>
                ))}
              </ul>
              <div className="lp-actions">
                <Link href="/inscription" className="lp-btn or">{t('Créer mon compte gratuit', 'Create my free account')}</Link>
                <InstallLanding lang={lang} />
                <Link href={href(lang, '/comment-ca-marche')} className="lp-lien">{t('Voir comment ça marche', 'See how it works')}</Link>
              </div>
              <p className="lp-micro">{t('Sans carte bancaire. Tu commences quand tu veux.', 'No card needed. Start whenever you like.')}</p>
              <ul className="lp2-garanties">
                <li><Check size={15} /> {t('Profils vérifiés à la main', 'Profiles checked by hand')}</li>
                <li><Check size={15} /> {t('Vie privée protégée', 'Privacy protected')}</li>
                <li><Check size={15} /> {t('Gratuit pour commencer', 'Free to start')}</li>
                <li><Check size={15} /> {t('5 likes offerts chaque jour', '5 likes on us, every day')}</li>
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
                          <div className="lp2-portrait"><img src={p.src} data-gsap-parallaxe="0.08" data-gsap-parallaxe-zoom="1.15" alt={p.alt} width={700} height={1100} {...(i === 0 ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const })} /></div>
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
                        <img src={`https://images.unsplash.com/${MEDIA.profils[7].id}?auto=format&fit=crop&crop=faces,top&w=540&h=1000&q=72`} alt="" width={540} height={1000} data-gsap-parallaxe="0.1" data-gsap-parallaxe-zoom="1.15" />
                        <div className="fl-degrade" />
                        <div className="fl-rail"><span><HeartIcon size={22} /></span><span><MsgIcon size={22} /></span><span>⚑</span></div>
                        <div className="fl-bas">
                          <strong>{MEDIA.profils[7].nom} <em><ShieldIcon size={11} /> {t('Identité vérifiée', 'Identity verified')}</em></strong>
                          <p>{t('Samedi au marché de Ouaga 🌶️', 'Saturday at the Ouaga market 🌶️')}</p>
                          <small>{t('Il y a 2 h', '2 h ago')}</small>
                        </div>
                      </div>
                      <div className="fl-slide">
                        <img src={`https://images.unsplash.com/${MEDIA.profils[8].id}?auto=format&fit=crop&crop=faces,top&w=540&h=1000&q=72`} alt="" width={540} height={1000} loading="lazy" data-gsap-parallaxe="0.1" data-gsap-parallaxe-zoom="1.15" />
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
            <li><span><ShieldIcon size={18} /></span><div><b>{t('Des profils vérifiés', 'Verified profiles')}</b><small>{t('Photos et selfie vidéo contrôlés à la main, pour que chacun parle à une vraie personne.', 'Photos and video selfie checked by hand, so everyone talks to a real person.')}</small></div></li>
            <li><span><Check size={18} /></span><div><b>{t('Ta vie privée protégée', 'Your privacy protected')}</b><small>{t('Ton nom et ton numéro ne sont jamais affichés sur ton profil.', 'Your name and number are never shown on your profile.')}</small></div></li>
            <li><span><HeartIcon size={18} /></span><div><b>{t('Inscription gratuite', 'Free to join')}</b><small>{t('Sans carte bancaire. Tu commences quand tu veux.', 'No card needed. Start whenever you like.')}</small></div></li>
          </ul>
        </div>
      </section>

      <section id="fil" className="fl-section" aria-labelledby="fl1">
        <div className="lp-wrap fl-grille">
          <div>
            <h2 id="fl1" className="lp2-h2">{t('Ton Fil, façon TikTok — mais pour de vraies rencontres', 'Your feed, TikTok-style — but for real connections')}</h2>
            <p className="lp-intro">{t('Fais défiler les photos et vidéos des membres, du haut vers le bas. Un geste pour aimer, un autre pour écrire.', 'Scroll through members’ photos and videos, top to bottom. One tap to like, one to write.')}</p>
            <ul className="fl-liste">
              <li><span><MsgIcon size={20} /></span><div><b>{t('Un membre par écran', 'One member per screen')}</b><small>{t('Plein écran, son activable quand tu veux.', 'Full screen, with sound whenever you want it.')}</small></div></li>
              <li><span><HeartIcon size={20} /></span><div><b>{t('Stories de 24 h, posts de 7 jours', '24-hour stories, 7-day posts')}</b><small>{t('Partage ton quotidien, ou garde un moment plus longtemps avec une légende.', 'Share your day, or keep a moment longer with a caption.')}</small></div></li>
              <li><span><ShieldIcon size={20} /></span><div><b>{t('Rien d’anonyme', 'Nothing anonymous')}</b><small>{t('Seuls les profils à identité ou selfie vérifié y apparaissent, et tout se signale en un geste.', 'Only profiles with a verified ID or selfie appear, and everything can be reported in one tap.')}</small></div></li>
            </ul>
            <div className="lp-actions" style={{ marginTop: 24 }}><Link href="/inscription" className="lp-btn or">{t('Voir le Fil', 'See the feed')}</Link></div>
          </div>
        </div>
      </section>

      <section className="cd-section" id="gestes" aria-labelledby="cd1">
        <div className="lp-wrap">
          <span className="cd-pastille"><GiftIcon size={14} /> {t('Des gestes qui se remarquent', 'Gestures that get noticed')}</span>
          <h2 id="cd1" className="lp2-h2">{t('Un petit geste, et on pense à toi', 'A small gesture, and they think of you')}</h2>
          <p className="lp-intro">{t('Joins un sticker à ton like pour dire ce que tu ressens, sans un mot de trop. Un geste doux, jamais une obligation : tu matches, tu discutes, tu construis, avec ou sans lui.', 'Attach a sticker to your like to say what you feel, without one word too many. A gentle gesture, never an obligation: you match, you chat, you build, with or without it.')}</p>
          <div className="cd-vitrine" role="group" aria-label={t('Quelques stickers', 'A few stickers')}>
            <div className="cd-vitrine-masque">
              <ul className="cd-rail">
                {[...STICKERS, ...STICKERS].map((c, i) => (
                  <li key={`${c.code}-${i}`} className="cd-sticker" aria-hidden={i >= STICKERS.length ? true : undefined}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/cadeaux/${c.code}-192.webp`} alt="" width={76} height={76} loading="lazy" decoding="async" />
                    <b>{lang === 'en' ? c.en : c.fr}</b>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="cd-transparence">{t('Les règles des gestes (options, conditions, remboursements) sont détaillées dans Tarifs, avant toute utilisation.', 'The rules for gestures (options, terms, refunds) are detailed in Pricing, before any use.')}</p>
          <div className="lp-actions">
            <Link href="/inscription" className="lp-btn or">{t('Je crée mon profil', 'Create my profile')}</Link>
            <Link href={href(lang, '/tarifs')} className="lp-lien">{t('Voir les règles', 'See the rules')}</Link>
          </div>
        </div>
      </section>

      <section className="pf-section" aria-labelledby="pf1">
        <div className="lp-wrap">
          <h2 id="pf1" className="lp2-h2">{t('Des profils de partout, qui te ressemblent', 'Profiles from everywhere, people like you')}</h2>
          <p className="lp-intro">{t('Un avant-goût du style de profils que tu croiseras une fois inscrit(e) : chaque membre réel passe par la même vérification avant d’apparaître.', 'A taste of the kind of profiles you’ll meet once you join: every real member goes through the same verification before appearing.')}</p>
        </div>
        <ProfilRail className="pf-rail" ariaLabel={t('Exemples de profils', 'Example profiles')}>
          {MEDIA.profils.map((m) => (
            <li key={m.nom} className="pf-carte" data-gsap-parallaxe="0.14" data-gsap-parallaxe-cible="img">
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
          <p className="pf-note">{t('Ci-dessus, des exemples illustrés pour montrer le style de l’app — pas des membres inscrits. Sur loveinfinity, tu rencontres de vraies personnes d’Afrique, d’Europe et d’ailleurs, vérifiées une par une.', 'Above, illustrated examples to show the app’s style — not actual members. On loveinfinity, you meet real people from Africa, Europe and beyond, verified one by one.')}</p>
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
          <p className="lp-intro">{t('Pas de faux profils, pas de messages vides. Chaque détail est pensé pour que tu rencontres de vraies personnes, et que la conversation démarre bien.', 'No fake profiles, no empty messages. Every detail is built so you meet real people, and the conversation starts well.')}</p>
          <div className="lp2-bento">
            <article className="b a">
              <h3>{t('Chaque profil est vérifié', 'Every profile is verified')}</h3>
              <p>{t('Les badges se gagnent, ils ne se déclarent pas. Sans vérification, impossible de t’écrire.', 'Badges are earned, not claimed. Without verification, no one can message you.')}</p>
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
          </div>
        </div>
      </section>

      <section className="mt-bande" id="matchs" aria-labelledby="mt1">
        <div className="lp-wrap mt-grille">
          <div className="mt-duo" aria-hidden="true">
            <img src={`https://images.unsplash.com/${MEDIA.profils[0].id}?auto=format&fit=crop&crop=faces,top&w=360&h=480&q=72`} alt="" width={360} height={480} loading="lazy" data-gsap-parallaxe="0.12" data-gsap-parallaxe-zoom="1" />
            <span className="mt-coeur"><HeartIcon size={26} /></span>
            <img src={`https://images.unsplash.com/${MEDIA.profils[1].id}?auto=format&fit=crop&crop=faces,top&w=360&h=480&q=72`} alt="" width={360} height={480} loading="lazy" data-gsap-parallaxe="0.12" data-gsap-parallaxe-zoom="1" />
          </div>
          <div>
            <h2 id="mt1" className="lp2-h2">{t('C’est un match, et tu sais quand écrire', 'It’s a match, and you know when to write')}</h2>
            <div className="mt-chat">
              <p className="n"><i aria-hidden="true"><BellIcon size={16} /></i><span><b>loveinfinity · {t('à l’instant', 'now')}</b><small>{t('Awa est en ligne, va lui écrire 💬', 'Awa is online — go say hi 💬')}</small></span></p>
              <p className="a">{t('Ton profil m’a fait sourire. Ta semaine ?', 'Your profile made me smile. How’s your week?')}</p>
              <p className="b">{t('Chargée, mais je cherche un café sympa pour samedi ☕', 'Busy, but I’m looking for a nice café for Saturday ☕')}</p>
              <p className="g"><img src="/cadeaux/rose-192.webp" alt="" width={44} height={44} loading="lazy" /><span><b>{t('Un sticker pour ton sourire', 'A sticker for your smile')}</b><small>{t('« Pour ton sourire 😊 »', '“For your smile 😊”')}</small></span></p>
              <p className="s">{t('📅 Sortie proposée : Café du coin, samedi 16 h', '📅 Outing suggested: Café du coin, Saturday 4 pm')}</p>
            </div>
            <div className="lp-actions" style={{ marginTop: 24 }}><Link href="/inscription" className="lp-btn or">{t('Je crée mon profil', 'Create my profile')}</Link></div>
          </div>
        </div>
        <div className="lp-wrap">
          <ul className="cd-grille mt-atouts">
            <li><span><MsgIcon size={20} /></span><b>{t('Écris au bon moment', 'Write at the right moment')}</b><small>{t('Dès que l’un de tes matchs se connecte, tu reçois une alerte. Un tap ouvre la conversation, au moment où la personne est là.', 'As soon as one of your matches logs in, you get an alert. One tap opens the conversation, while they’re still there.')}</small></li>
            <li><span><BellIcon size={20} /></span><b>{t('Rien ne se perd, même app fermée', 'Nothing gets lost, even with the app closed')}</b><small>{t('Messages, sorties, matchs qui se connectent : chaque alerte arrive sur ton téléphone et se retrouve dans la cloche 🔔. Tu choisis ce que tu reçois.', 'Messages, outings, matches coming online: every alert reaches your phone and shows up in the 🔔 bell. You choose what you receive.')}</small></li>
            <li><span><GiftIcon size={20} /></span><b>{t('Un geste dans la conversation', 'A gesture right in the chat')}</b><small>{t('Envoie un sticker directement dans la discussion : un petit mot en image, sans pression. La réponse reste toujours libre.', 'Send a sticker right in the chat: a small word in image form, no pressure. The reply always stays free.')}</small></li>
          </ul>
        </div>
      </section>

      <section className="lp2-sombre" aria-labelledby="d2">
        <div className="lp-wrap">
          <h2 id="d2" className="lp2-h2">{t('Trois étapes, et tu es dedans', 'Three steps and you’re in')}</h2>
          <ol className="lp2-etapes">
            <li><b>1</b><h3>{t('Crée ton profil', 'Create your profile')}</h3><p>{t('Âge, ville, ce que tu cherches : relation sérieuse, mariage, amitié ou découverte.', 'Age, city, what you’re looking for: serious relationship, marriage, friendship or discovery.')}</p></li>
            <li><b>2</b><h3>{t('Fais-toi vérifier', 'Get verified')}</h3><p>{t('Tes photos et un selfie vidéo débloquent l’application. Une pièce d’identité, facultative, ajoute le badge Certifié.', 'Your photos and a video selfie unlock the app. An ID, optional, adds the Certified badge.')}</p></li>
            <li><b>3</b><h3>{t('Rencontre', 'Meet')}</h3><p>{t('Fais défiler, like, écris. Quand c’est réciproque, la conversation s’ouvre.', 'Swipe, like, write. When it’s mutual, the conversation opens.')}</p></li>
          </ol>
          <div className="lp-actions" style={{ marginTop: 0 }}>
            <Link href="/inscription" className="lp-btn or">{t('Je crée mon profil', 'Create my profile')}</Link>
            <Link href={href(lang, '/securite')} className="lp-lien">{t('Comment nous vérifions', 'How we verify')}</Link>
          </div>
        </div>
      </section>

      <section className="lp2-section" aria-labelledby="d3">
        <div className="lp-wrap">
          <h2 id="d3" className="lp2-h2">{t('Commence gratuitement', 'Start for free')}</h2>
          <p className="lp-intro">{t('Inscription, vérification et découverte des profils sont gratuites. Pour aller plus loin, des options existent : elles sont toutes détaillées dans nos tarifs, avant toute utilisation.', 'Signing up, getting verified and discovering profiles are free. To go further, options exist: all of them are detailed in our pricing, before any use.')}</p>
          <div className="lp-actions" style={{ marginTop: 28 }}>
            <Link href="/inscription" className="lp-btn or">{t('Commencer gratuitement', 'Start for free')}</Link>
            <Link href={href(lang, '/tarifs')} className="lp-lien">{t('Voir les tarifs', 'See the pricing')}</Link>
          </div>
        </div>
      </section>

      <section className="lp2-section" aria-labelledby="q1">
        <div className="lp-wrap">
          <h2 id="q1" className="lp2-h2">{t('Avant de te lancer', 'Before you start')}</h2>
          <div className="qs-liste">
            <details><summary>{t('C’est vraiment gratuit ?', 'Is it really free?')}</summary><p>{t('Oui, pour t’inscrire, te faire vérifier et découvrir des profils. Les options payantes sont facultatives et détaillées dans nos tarifs.', 'Yes, to sign up, get verified and discover profiles. Paid options are optional and detailed in our pricing.')}</p></details>
            <details><summary>{t('Pourquoi dois-je me faire vérifier ?', 'Why do I have to be verified?')}</summary><p>{t('Pour que chacun sache qu’il parle à une vraie personne. Notre équipe contrôle tes photos et ton selfie vidéo, puis supprime la vidéo.', 'So everyone knows they are talking to a real person. Our team checks your photos and video selfie, then deletes the video.')}</p></details>
            <details><summary>{t('Mon nom et mon numéro sont-ils visibles ?', 'Are my name and number visible?')}</summary><p>{t('Non. Seul ton prénom apparaît. Ton nom et ton numéro de téléphone restent privés.', 'No. Only your first name appears. Your last name and phone number stay private.')}</p></details>
          </div>
          <div className="lp-actions" style={{ marginTop: 28 }}><Link href={href(lang, '/faq')} className="lp-lien">{t('Voir toutes les questions', 'See all questions')}</Link></div>
        </div>
      </section>

      <section className="lp-section lp-ville" aria-labelledby="t5">
        <div className="lp-wrap lp-ville-grille">
          <div>
            <h2 id="t5">{t('Une communauté qui s’agrandit', 'A growing community')}</h2>
            <p className="lp-intro">{t('Ouvert à tous les pays : choisis le tien, et rencontre des profils près de chez toi — ou ailleurs dans le monde.', 'Open to every country: pick yours, and meet people near you — or anywhere else in the world.')}</p>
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
          <p className="lp-micro">{t('Gratuit, sans carte bancaire.', 'Free, no card needed.')}</p>
        </div>
      </section>

      <AnimationLanding />
      <SiteFooter lang={lang} path="/" />
      <StickyCta label={t('Créer mon compte gratuit', 'Create my free account')} />
    </main>
  );
}
