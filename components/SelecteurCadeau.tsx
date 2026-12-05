'use client';
import { Fragment } from 'react';
import { useT } from '@/components/I18n';
import { iconeCadeau, imageCadeau, PALIERS_ANIMES, palierCadeau, type CadeauCatalogue } from '@/lib/cadeaux';
import { useMontant } from '@/components/Devise';

/**
 * Grille des stickers du catalogue, triés par prix et regroupés par palier (petites attentions → exceptionnels).
 * Partagée par le Fil (cadeau sur une publication) et Découvrir (cadeau d'attention joint à un like).
 */
export function SelecteurCadeau({ catalogue, choisi, onChoisir }: {
  catalogue: CadeauCatalogue[] | null;
  choisi: string | null;
  onChoisir: (id: string) => void;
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
        return (
          <Fragment key={c.id}>
            {nouveauPalier && <h3 className="fil-cadeau-palier">{t(`fil.tier.${palier}`)}</h3>}
            <button
              type="button"
              className={`fil-cadeau-choix${palier === 'grand' || palier === 'xl' ? ' grand' : ''}${palier === 'xl' ? ' xl' : ''}${PALIERS_ANIMES.includes(palier) ? ' anim' : ''}${choisi === c.id ? ' on' : ''}`}
              aria-pressed={choisi === c.id}
              onClick={() => onChoisir(c.id)}
            >
              {illustation
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={illustation} alt="" width={76} height={76} loading="lazy" style={{ animationDelay: `${(i % 3) * -0.85}s` }} />
                : <i aria-hidden="true">{iconeCadeau(c.icone)}</i>}
              <b>{c.nom}</b>
              <small>{montant(c.prix_xof)}</small>
            </button>
          </Fragment>
        );
      })}
      {catalogue && catalogue.length === 0 && <p>{t('fil.giftEmpty')}</p>}
    </div>
  );
}
