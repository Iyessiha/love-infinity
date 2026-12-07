'use client';
import { Fragment } from 'react';
import { useT } from '@/components/I18n';
import { CrownIcon, LockIcon } from '@/components/Icons';
import { iconeCadeau, imageCadeau, PALIERS_ANIMES, palierCadeau, type CadeauCatalogue } from '@/lib/cadeaux';
import { useMontant } from '@/components/Devise';

/**
 * Grille des stickers du catalogue, triés par prix et regroupés par palier (petites attentions → prestige).
 * Partagée par le Fil (cadeau sur une publication), Découvrir (cadeau d'attention joint à un like) et les conversations.
 * `verifie = false` (profil non certifié) : les tuiles Prestige sont verrouillées (🔒 « Certifié requis ») — la base
 * refuse de toute façon (`certification_requise`).
 */
export function SelecteurCadeau({ catalogue, choisi, onChoisir, verifie = true }: {
  catalogue: CadeauCatalogue[] | null;
  choisi: string | null;
  onChoisir: (id: string) => void;
  verifie?: boolean;
}) {
  const t = useT();
  const montant = useMontant();
  const trie = [...(catalogue ?? [])].sort((a, b) => a.prix_xof - b.prix_xof);
  return (
    <div className="fil-cadeaux-grille">
      {trie.map((c, i) => {
        const palier = palierCadeau(c.prix_xof);
        const nouveauPalier = i === 0 || palierCadeau(trie[i - 1].prix_xof) !== palier;
        const illustation = imageCadeau(c.icone, 640);
        const verrou = palier === 'prestige' && !verifie;
        return (
          <Fragment key={c.id}>
            {nouveauPalier && <h3 className={`fil-cadeau-palier${palier === 'prestige' ? ' prestige' : ''}`}>{palier === 'prestige' && <CrownIcon size={12} />}{t(`fil.tier.${palier}`)}</h3>}
            <button
              type="button"
              className={`fil-cadeau-choix${palier === 'grand' || palier === 'xl' || palier === 'prestige' ? ' grand' : ''}${palier === 'xl' || palier === 'prestige' ? ' xl' : ''}${palier === 'prestige' ? ' prestige' : ''}${PALIERS_ANIMES.includes(palier) && !verrou ? ' anim' : ''}${verrou ? ' verrou' : ''}${choisi === c.id ? ' on' : ''}`}
              data-cadeau={c.icone}
              aria-pressed={choisi === c.id}
              aria-disabled={verrou || undefined}
              title={verrou ? t('fil.giftVerif') : undefined}
              onClick={() => { if (!verrou) onChoisir(c.id); }}
            >
              {palier === 'prestige' && <span className="fil-cadeau-couronne" aria-hidden="true"><CrownIcon size={11} /></span>}
              {illustation
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={illustation} alt="" width={76} height={76} loading="lazy" style={{ animationDelay: `${(i % 3) * -0.85}s` }} />
                : <i aria-hidden="true">{iconeCadeau(c.icone)}</i>}
              <b>{c.nom}</b>
              {verrou
                ? <small className="fil-cadeau-verrou"><LockIcon size={11} /> {t('fil.giftLocked')}</small>
                : <small>{montant(c.prix_xof)}</small>}
            </button>
          </Fragment>
        );
      })}
      {catalogue && catalogue.length === 0 && <p>{t('fil.giftEmpty')}</p>}
    </div>
  );
}
