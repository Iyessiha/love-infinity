import Link from 'next/link';
import type { ReactNode } from 'react';
import { LogoutIcon } from '@/components/Icons';

/** Chevron de fin de ligne (grisé). */
function Fleche() {
  return <svg className="mm-chev" viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>;
}

/**
 * Menu de « Mon profil » : des groupes de lignes (icône, libellé, valeur à droite, chevron), façon réglages de téléphone.
 * Composants serveur (aucun état) : la page transmet libellés et valeurs déjà traduits.
 */
export function Groupe({ titre, children }: { titre?: string; children: ReactNode }) {
  return (
    <section className="mm-groupe">
      {titre && <h3 className="mm-titre">{titre}</h3>}
      <div className="mm-liste">{children}</div>
    </section>
  );
}

export function Lien({ href, icone, children, fin }: { href: string; icone: ReactNode; children: ReactNode; fin?: ReactNode }) {
  return (
    <Link href={href} className="mm-lien">
      <span className="mm-ico" aria-hidden="true">{icone}</span>
      <span className="mm-txt">{children}</span>
      {fin ? <span className="mm-fin">{fin}</span> : null}
      <Fleche />
    </Link>
  );
}

/** Déconnexion : même ligne que les autres, en rouge ; le formulaire ne compte pas dans la mise en page (display:contents). */
export function Deconnexion({ label }: { label: string }) {
  return (
    <form action="/auth/signout" method="post" className="mm-form">
      <button type="submit" className="mm-lien mm-deco">
        <span className="mm-ico" aria-hidden="true"><LogoutIcon size={20} /></span>
        <span className="mm-txt">{label}</span>
        <Fleche />
      </button>
    </form>
  );
}
