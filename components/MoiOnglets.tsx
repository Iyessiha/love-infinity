'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useT } from '@/components/I18n';

export type OngletMoi = { id: string; label: string; icone: ReactNode; contenu: ReactNode };

/**
 * Onglets de « Mon profil » : Profil · Visibilité · Parrainage (ambassadeur, amis invités ; les cadeaux reçus sont sur le portefeuille Gains). Barre collante en haut quand on fait défiler, une seule
 * section affichée à la fois. L'onglet ouvert se lit et s'écrit dans l'URL (#gains) : un lien depuis une autre page
 * arrive sur la bonne section, un rechargement garde l'onglet. Flèches gauche/droite pour changer d'onglet au clavier.
 */
export function MoiOnglets({ onglets, initial = 'profil' }: { onglets: OngletMoi[]; initial?: string }) {
  const t = useT();
  const [actif, setActif] = useState(initial);
  const barre = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = window.location.hash.replace('#', '');
    if (h && onglets.some((o) => o.id === h)) setActif(h);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function choisir(id: string) {
    setActif(id);
    try { window.history.replaceState(null, '', `#${id}`); } catch { /* historique indisponible */ }
  }

  function clavier(e: React.KeyboardEvent) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const i = onglets.findIndex((o) => o.id === actif);
    const suiv = onglets[(i + (e.key === 'ArrowRight' ? 1 : onglets.length - 1)) % onglets.length];
    choisir(suiv.id);
    barre.current?.querySelector<HTMLButtonElement>(`#moi-tab-${suiv.id}`)?.focus();
  }

  const ouvert = onglets.find((o) => o.id === actif) ?? onglets[0];

  return (
    <div className="moi-tabs-wrap">
      <div className="moi-tabs" role="tablist" aria-label={t('moi.tabsAria')} ref={barre} onKeyDown={clavier}>
        {onglets.map((o) => (
          <button
            key={o.id}
            type="button"
            role="tab"
            id={`moi-tab-${o.id}`}
            aria-selected={actif === o.id}
            aria-controls="moi-tab-panel"
            tabIndex={actif === o.id ? 0 : -1}
            className={`moi-tab${actif === o.id ? ' on' : ''}`}
            onClick={() => choisir(o.id)}
          >
            {o.icone}
            <span>{o.label}</span>
          </button>
        ))}
      </div>
      <div className="moi-tab-panel" role="tabpanel" id="moi-tab-panel" aria-labelledby={`moi-tab-${ouvert?.id}`}>
        {ouvert?.contenu}
      </div>
    </div>
  );
}
