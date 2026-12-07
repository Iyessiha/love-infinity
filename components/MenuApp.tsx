'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { SettingsIcon, XIcon } from '@/components/Icons';
import { Groupe, Lien, Deconnexion } from '@/components/MenuMoi';

/**
 * Bouton réglages de l'en-tête de « Mon profil » : ouvre une feuille (bas d'écran) avec le menu de l'application —
 * Paramètres, Sécurité, Aide, tutoriel, déconnexion — accessible d'un geste où que l'on soit dans la page.
 * Fermeture : voile, croix ou touche Échap.
 */
export function MenuApp({
  label,
  titre,
  fermer,
  lignes,
  deconnexion,
}: {
  label: string;
  titre: string;
  fermer: string;
  lignes: { href: string; icone: ReactNode; label: string }[];
  deconnexion: string;
}) {
  const [ouvert, setOuvert] = useState(false);

  useEffect(() => {
    if (!ouvert) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOuvert(false); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [ouvert]);

  return (
    <>
      <button
        type="button"
        className="mb-ico"
        aria-label={label}
        title={label}
        aria-haspopup="dialog"
        aria-expanded={ouvert}
        onClick={() => setOuvert(true)}
      >
        <SettingsIcon />
      </button>
      {ouvert && (
        <div className="voile" onClick={() => setOuvert(false)}>
          <div className="feuille moi-menu" role="dialog" aria-modal="true" aria-label={titre} onClick={(e) => e.stopPropagation()}>
            <span className="poignee" aria-hidden="true" />
            <div className="moi-menu-tete">
              <h2>{titre}</h2>
              <button type="button" className="mb-ico" aria-label={fermer} onClick={() => setOuvert(false)}><XIcon size={20} /></button>
            </div>
            <Groupe>
              {lignes.map((l) => <Lien key={l.href} href={l.href} icone={l.icone}>{l.label}</Lien>)}
              <Deconnexion label={deconnexion} />
            </Groupe>
          </div>
        </div>
      )}
    </>
  );
}
