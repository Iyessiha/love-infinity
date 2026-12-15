import { HeartIcon, PinIcon, ShieldIcon } from '@/components/Icons';
import type { Lang } from '@/lib/i18n';
import type { MEDIA } from '@/lib/media';

type Exemple = (typeof MEDIA.profils)[number];

/**
 * Carte d'exemple de profil (illustration) du rail « Des profils de partout, qui te ressemblent » — et, dans le hero,
 * le même rail pour montrer tout de suite des profils vérifiés. `copie` : duplicata masqué qui permet au rail de boucler.
 */
export function CarteProfil({ m, lang, t, copie = false, parallaxe = false }: {
  m: Exemple; lang: Lang; t: (fr: string, en: string) => string; copie?: boolean; parallaxe?: boolean;
}) {
  return (
    <li
      className={`pf-carte${copie ? ' pf-copie' : ''}`}
      aria-hidden={copie ? true : undefined}
      data-gsap-parallaxe={parallaxe ? '0.14' : undefined}
      data-gsap-parallaxe-cible={parallaxe ? 'img' : undefined}
    >
      <img src={`https://images.unsplash.com/${m.id}?auto=format&fit=crop&crop=faces,top&w=520&h=700&q=72`} alt="" width={520} height={700} loading="lazy" decoding="async" />
      <span className="pf-badge"><ShieldIcon size={12} /> {m.niveau >= 3 ? t('Identité vérifiée', 'Identity verified') : t('Selfie vérifié', 'Selfie verified')}</span>
      <div className="pf-info">
        <b>{m.nom} <em>{m.age}</em></b>
        <span><PinIcon size={13} /> {m.ville}, {lang === 'en' ? m.pays[1] : m.pays[0]} <span aria-hidden="true">{m.fl}</span></span>
        <div>{(lang === 'en' ? m.en : m.fr).map((x, i) => <i key={x}><span aria-hidden="true">{m.emo[i]}</span> {x}</i>)}</div>
      </div>
      <span className="pf-coeur" aria-hidden="true"><HeartIcon size={20} /></span>
    </li>
  );
}
