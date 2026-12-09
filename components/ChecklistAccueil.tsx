'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Check, LockIcon } from '@/components/Icons';
import { useT } from '@/components/I18n';
import { chargeBrouillon, datePourAge, effaceBrouillon } from '@/lib/funnel';
import '@/app/accueil/accueil.css';

/** Une petite illustration par étape (même palette que le parcours d'inscription). */
const IMAGE_ETAPPE: Record<string, string> = {
  telephone: '/illus/etape-telephone.webp',
  profil: '/illus/etape-profil.webp',
  verification: '/illus/etape-verification.webp',
  like: '/illus/etape-like.webp',
};

export type ItemAccueil = {
  id: string;
  etat: 'fait' | 'cours' | 'afaire' | 'verrou';
  href: string;
  titre: string;
  texte: string;
};

/**
 * Checklist d'accueil. Au montage, les réponses données pendant l'inscription sont reportées dans le profil :
 * celles du brouillon conservé dans ce navigateur (compte créé), sinon celles enregistrées avec le compte à la
 * création (lien de confirmation ouvert dans un autre navigateur ou sur un autre appareil). Le brouillon est ensuite
 * effacé. Rien à signaler si aucune réponse n'était à reporter.
 */
export function ChecklistAccueil({ items }: { items: ItemAccueil[] }) {
  const t = useT();
  const router = useRouter();
  const [applique, setApplique] = useState(false);

  useEffect(() => {
    const b = chargeBrouillon();
    const corps: Record<string, unknown> = {};
    if (b.compte && b.prenom) corps.prenom = b.prenom;
    if (b.compte && b.age) corps.birth_date = datePourAge(b.age);
    if (b.compte && b.ville) corps.ville = b.ville;
    if (b.compte && b.pays) corps.pays = b.pays;
    if (b.compte && b.genre) corps.genre = b.genre;
    if (b.compte && b.recherche) corps.recherche = b.recherche;
    if (b.compte && b.intention) corps.intention = b.intention;
    if (b.compte && b.qualites?.length) corps.qualites = b.qualites;
    if (b.compte && b.ageMin) corps.recherche_age_min = b.ageMin;
    if (b.compte && b.rire) corps.rire = b.rire;

    let actif = true;
    // Sans brouillon local, un corps vide : le serveur reporte alors les réponses enregistrées avec le compte.
    fetch('/api/profile/funnel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) })
      .then((r) => r.json())
      .then((j: { ok?: boolean; champs?: string[]; signature?: boolean }) => {
        if (!actif || !j.ok) return;
        if (b.compte) effaceBrouillon();
        if ((j.champs?.length ?? 0) === 0 && !j.signature) return;
        setApplique(true);
        router.refresh();
      })
      .catch(() => { /* réseau : le brouillon reste, on réessayera à la prochaine visite */ });
    return () => { actif = false; };
  }, [router]);

  const faits = items.filter((i) => i.etat === 'fait').length;
  const toutFait = faits === items.length;
  const prochain = items.find((i) => i.etat === 'afaire') ?? items.find((i) => i.etat === 'cours');

  return (
    <section className="acc-liste" aria-labelledby="acc-t">
      <h2 id="acc-t" className="acc-titre">{t('ac.progress', { n: faits })}</h2>
      <div className="acc-barre" role="progressbar" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={faits}
        aria-label={t('ac.progress', { n: faits })}>
        <i style={{ width: `${Math.round((faits / items.length) * 100)}%` }} />
      </div>
      {applique && <p className="acc-applique" role="status">{t('ac.applied')}</p>}
      <ol className="acc-items">
        {items.map((it, i) => {
          const pastille = it.etat === 'fait' ? <Check size={16} /> : it.etat === 'cours' ? '…' : it.etat === 'verrou' ? <LockIcon size={14} /> : String(i + 1);
          const texte = (<><b>{it.titre}</b><span>{it.texte}</span></>);
          const suivant = prochain?.id === it.id;
          return (
            <li key={it.id} className={`acc-item ${it.etat}${suivant ? ' suivant' : ''}`} aria-current={suivant ? 'step' : undefined}>
              <span className="acc-visuel">
                {IMAGE_ETAPPE[it.id] && <img src={IMAGE_ETAPPE[it.id]} alt="" width={56} height={56} loading="lazy" decoding="async" />}
                <span className="acc-pastille" aria-hidden="true">{pastille}</span>
              </span>
              {it.etat === 'verrou' ? (
                <div className="acc-texte">{texte}<span className="acc-apres">{t('ac.after')}</span></div>
              ) : (
                <Link className="acc-lien" href={it.href}>
                  <span className="acc-texte">{texte}</span>
                  <span className="acc-cta">{it.etat === 'fait' ? t('ac.review') : it.etat === 'cours' ? t('ac.3.cours') : t('fu.next')}</span>
                </Link>
              )}
            </li>
          );
        })}
      </ol>
      {toutFait && (
        <div className="acc-fini" role="status">
          <b>{t('ac.done.t')}</b>
          <p className="small">{t('ac.done.p')}</p>
          <Link className="btn gold" href="/decouvrir">{t('vf.discover')}</Link>
        </div>
      )}
    </section>
  );
}
