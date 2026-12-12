import Link from 'next/link';
import { getT } from '@/lib/lang';

export type Apercu = { id: string; prenom: string; age: number; ville: string | null; intention: string | null; verification_level: number; photo: string | null };


/** Aperçu en lecture seule pour un membre en attente de validation : on regarde, on ne peut pas encore liker ni écrire. */
export async function ApercuProfils({ profils }: { profils: Apercu[] }) {
  const t = await getT();
  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="card col" style={{ gap: 6, background: '#FBF0D9', borderColor: '#E8CF9A' }} role="note">
        <b>{t('ap.noteT')}</b>
        <p className="small">{t('ap.noteP', { n: profils.length })}</p>
      </div>
      {profils.length === 0 && <p className="sub">{t('ap.none')}</p>}
      {profils.map((p) => (
        <article key={p.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {p.photo
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={p.photo} alt={t('pile.photoN', { n: 1, name: p.prenom })} style={{ width: '100%', aspectRatio: '4 / 5', objectFit: 'cover', display: 'block' }} />
            : <div style={{ aspectRatio: '4 / 5', background: 'var(--surface-2)' }} />}
          <div className="col" style={{ padding: 16, gap: 4 }}>
            <b style={{ fontSize: 20 }}>{p.prenom}, {p.age}</b>
            <span className="small">{[p.ville, p.intention ? t.v(p.intention) : null].filter(Boolean).join(' · ')}</span>
            {p.verification_level > 0 && <span className="small" style={{ color: 'var(--ok)' }}>{t(p.verification_level === 2 ? 'badge.verif2' : `lvl.${p.verification_level}`)}</span>}
          </div>
        </article>
      ))}
      <Link className="btn ghost" href="/verification">{t('ap.back')}</Link>
    </div>
  );
}
