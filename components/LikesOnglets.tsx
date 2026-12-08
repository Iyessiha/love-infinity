'use client';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { useT } from '@/components/I18n';
import { LikesGrille, type LikeRecu } from '@/components/LikesGrille';
import { LikesEnvoyes, type LikeEnvoye } from '@/components/LikesEnvoyes';

/**
 * Écran Likes, deux onglets : « Reçus » (les membres qui m'ont liké — comme avant) et « Envoyés »
 * (les profils que j'ai likés). L'encart Premium ne concerne que les likes reçus : il reste sur cet onglet.
 */
export function LikesOnglets({ likes, envoyes, premium, moi, upsell }: {
  likes: LikeRecu[];
  envoyes: LikeEnvoye[];
  premium: boolean;
  upsell?: ReactNode;
  moi?: { prenom: string; photo: string | null; interets?: string[]; langues?: string[] };
}) {
  const t = useT();
  // Rien de reçu mais des likes envoyés : on ouvre directement sur « Envoyés » (sinon l'écran semble vide).
  const [onglet, setOnglet] = useState<'recus' | 'envoyes'>(() => (likes.length === 0 && envoyes.length > 0 ? 'envoyes' : 'recus'));
  const recus = onglet === 'recus';
  return (
    <>
      <div className="fil-comp-tabs lk-onglets" role="tablist" aria-label={t('likes.title')}>
        <button type="button" role="tab" aria-selected={recus} className={recus ? 'on' : ''} onClick={() => setOnglet('recus')}>
          {t('likes.tabRecus')} <small>{likes.length}</small>
        </button>
        <button type="button" role="tab" aria-selected={!recus} className={!recus ? 'on' : ''} onClick={() => setOnglet('envoyes')}>
          {t('likes.tabEnvoyes')} <small>{envoyes.length}</small>
        </button>
      </div>

      {recus ? (
        <>
          <p className="sec-intro">{t('likes.sub')}</p>
          {upsell}
          {likes.length === 0 ? (
            <div className="vide vide-compact">
              <p>{t('likes.emptyP')}</p>
              <Link className="cta" style={{ maxWidth: 300 }} href="/decouvrir">{t('likes.keepSwiping')}</Link>
            </div>
          ) : (
            <LikesGrille likes={likes} premium={premium} moi={moi} />
          )}
        </>
      ) : (
        <>
          <p className="sec-intro">{t('likes.sentSub')}</p>
          <LikesEnvoyes envoyes={envoyes} />
        </>
      )}
    </>
  );
}
