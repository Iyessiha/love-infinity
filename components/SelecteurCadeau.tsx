'use client';
import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { useT } from '@/components/I18n';
import { CrownIcon, LockIcon, XIcon } from '@/components/Icons';
import { iconeCadeau, imageCadeau, PALIERS, PALIERS_ANIMES, palierCadeau, type CadeauCatalogue, type Palier } from '@/lib/cadeaux';
import { useMontant } from '@/components/Devise';

/**
 * Sélecteur de stickers du catalogue, compact : un onglet par palier (petites attentions → prestige), une seule
 * rangée de tuiles à la fois. Partagé par le Fil (cadeau sur une publication), Découvrir (cadeau d'attention joint à
 * un like), les fiches membre et les conversations.
 * `verifie = false` (profil non certifié) : les tuiles Prestige sont verrouillées (🔒 « Certifié requis ») — la base
 * refuse de toute façon (`certification_requise`). Un tap sur une tuile verrouillée affiche pourquoi sous la grille,
 * avec un lien vers la vérification (au lieu de ne rien faire).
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
  const paliers = PALIERS.filter((p) => trie.some((c) => palierCadeau(c.prix_xof) === p));
  const palierDuChoisi = choisi ? trie.find((c) => c.id === choisi) : undefined;
  const [palier, setPalier] = useState<Palier>(palierDuChoisi ? palierCadeau(palierDuChoisi.prix_xof) : paliers[0] ?? 'petit');
  // Un cadeau pré-sélectionné par l'écran : on affiche son palier.
  useEffect(() => { if (palierDuChoisi) setPalier(palierCadeau(palierDuChoisi.prix_xof)); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [choisi]);
  const idOnglets = useId();
  const refOnglets = useRef<HTMLDivElement>(null);
  // La rangée d'onglets défile sur petit écran : l'onglet actif reste toujours visible.
  useEffect(() => {
    const conteneur = refOnglets.current;
    const actif = conteneur?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!conteneur || !actif) return;
    const g = actif.offsetLeft, d = g + actif.offsetWidth;
    if (g < conteneur.scrollLeft) conteneur.scrollTo({ left: Math.max(0, g - 4), behavior: 'smooth' });
    else if (d > conteneur.scrollLeft + conteneur.clientWidth) conteneur.scrollTo({ left: d - conteneur.clientWidth + 4, behavior: 'smooth' });
  }, [palier]);
  /** Tuile verrouillée touchée en dernier : l'explication s'ouvre juste sous la grille (là où le doigt est). */
  const [verrouTouche, setVerrouTouche] = useState<string | null>(null);
  const visibles = trie.filter((c) => palierCadeau(c.prix_xof) === palier);

  return (
    <div className="fil-cadeaux">
      <div className="fil-cadeaux-onglets" role="tablist" aria-label={t('fil.tiers')} ref={refOnglets}
        onKeyDown={(ev) => {
          // Motif onglets : flèches gauche/droite (et Début/Fin) changent d'onglet et déplacent le focus.
          const i = paliers.indexOf(palier);
          const suivant = ev.key === 'ArrowRight' ? paliers[(i + 1) % paliers.length]
            : ev.key === 'ArrowLeft' ? paliers[(i - 1 + paliers.length) % paliers.length]
            : ev.key === 'Home' ? paliers[0] : ev.key === 'End' ? paliers[paliers.length - 1] : null;
          if (!suivant) return;
          ev.preventDefault();
          setPalier(suivant); setVerrouTouche(null);
          ev.currentTarget.querySelector<HTMLElement>(`[data-palier="${suivant}"]`)?.focus();
        }}>
        {paliers.map((p) => (
          <button key={p} type="button" role="tab" id={`${idOnglets}-${p}`} aria-selected={palier === p} aria-controls={`${idOnglets}-grille`}
            tabIndex={palier === p ? 0 : -1} data-palier={p}
            className={`fil-cadeaux-onglet${palier === p ? ' on' : ''}${p === 'prestige' ? ' prestige' : ''}`}
            onClick={() => { setPalier(p); setVerrouTouche(null); }}>
            {p === 'prestige' && <CrownIcon size={11} />}{t(`fil.tier.${p}`)}
          </button>
        ))}
      </div>
      <div className="fil-cadeaux-grille" role="tabpanel" id={`${idOnglets}-grille`} aria-labelledby={`${idOnglets}-${palier}`}>
        {visibles.map((c) => {
          const palierTuile = palierCadeau(c.prix_xof);
          const illustration = imageCadeau(c.icone, 192);
          const verrou = palierTuile === 'prestige' && !verifie;
          const classes = ['fil-cadeau-choix'];
          if (palierTuile !== 'petit' && palierTuile !== 'moyen') classes.push('grand');
          if (palierTuile === 'xl' || palierTuile === 'prestige') classes.push('xl');
          if (palierTuile === 'prestige') classes.push('prestige');
          if (choisi === c.id) classes.push('on');
          if (PALIERS_ANIMES.includes(palierTuile)) classes.push('anim');
          if (verrou) classes.push('verrou');
          return (
            <button
              key={c.id}
              type="button"
              className={classes.join(' ')}
              data-cadeau={c.icone}
              aria-pressed={choisi === c.id}
              aria-disabled={verrou || undefined}
              title={verrou ? t('fil.giftVerif') : undefined}
              onClick={() => { if (verrou) { setVerrouTouche(verrouTouche === c.id ? null : c.id); return; } onChoisir(c.id); }}
            >
              {palierTuile === 'prestige' && <span className="fil-cadeau-couronne" aria-hidden="true"><CrownIcon size={11} /></span>}
              {illustration
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={illustration} alt="" width={56} height={56} loading="lazy" decoding="async" />
                : <i aria-hidden="true">{iconeCadeau(c.icone)}</i>}
              <b>{c.nom}</b>
              {verrou
                ? <small className="fil-cadeau-verrou"><LockIcon size={11} /> {t('fil.giftLocked')}</small>
                : <small>{montant(c.prix_xof)}</small>}
            </button>
          );
        })}
        {catalogue && trie.length === 0 && <p>{t('fil.giftEmpty')}</p>}
      </div>
      {verrouTouche && (
        <div className="fil-cadeau-verrou-info" role="status">
          <LockIcon size={14} />
          <span>{t('fil.giftVerif')}</span>
          <Link href="/verification">{t('fil.giftVerifCta')}</Link>
          <button type="button" aria-label={t('fil.cancel')} onClick={() => setVerrouTouche(null)}><XIcon size={14} /></button>
        </div>
      )}
    </div>
  );
}

