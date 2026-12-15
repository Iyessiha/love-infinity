import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Chevron } from '@/components/Icons';
import { AttenteConfirmation } from '@/components/AttenteConfirmation';
import { CodeConfirmation } from '@/components/CodeConfirmation';
import { RenvoyerConfirmation } from '@/components/RenvoyerConfirmation';
import { getT } from '@/lib/lang';
import { supabaseServer } from '@/lib/supabase/server';

/** Domaines Apple : les emails de confirmation y atterrissent souvent dans « Indésirables » (Junk), surtout sans DMARC côté expéditeur. */
const DOMAINES_APPLE = ['icloud.com', 'me.com', 'mac.com', 'privaterelay.appleid.apple.com'];

export default async function ConfirmerEmail({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  const t = await getT();
  const email = (e ?? '').trim().toLowerCase();
  const masque = email ? email.replace(/^(.).*(@.*)$/, '$1***$2') : t('ce.addr');
  const domaine = email.includes('@') ? email.split('@')[1] : '';
  const estApple = DOMAINES_APPLE.includes(domaine);

  // Le lien a déjà été ouvert dans ce navigateur (autre onglet) : on ne fait pas attendre.
  // (redirect() en dehors du try : son interruption ne doit pas être avalée par le catch.)
  let connecte = false;
  try {
    const supabase = await supabaseServer();
    const { data: { user } } = await supabase.auth.getUser();
    connecte = Boolean(user);
  } catch { /* base indisponible : la page reste utile (conseils, renvoi) */ }
  if (connecte) redirect('/espace');

  return (
    <main className="ph">
      <Link className="back" href="/inscription"><Chevron /> {t('c.back')}</Link>
      <div className="bar"><i className="on"></i><i className="on"></i><i></i><i></i><i></i></div>
      <div className="col center" style={{ flex: 1, justifyContent: 'center', gap: 18 }}>
        <h1 style={{ textAlign: 'center' }}>{t('ce.title')}</h1>
        {email ? <CodeConfirmation email={email} /> : <AttenteConfirmation />}
        <p className="sub" style={{ textAlign: 'center' }}>{t('ce.t1')}<b>{masque}</b>{t('ce.t2')}</p>
        <p className="small" style={{ textAlign: 'center' }}>{t('ce.spam')}</p>
        {estApple && (
          <p className="small" style={{ textAlign: 'center', padding: '10px 14px', borderRadius: 12, background: 'var(--fond-2)', border: '1px solid #E6D6CC' }} role="note">
            {t('ce.icloud')}
          </p>
        )}
        {email && (
          <RenvoyerConfirmation
            email={email}
            labels={{ bouton: t('ce.resend'), ok: t('ce.resendOk'), err: t('ce.resendErr') }}
          />
        )}
      </div>
    </main>
  );
}
