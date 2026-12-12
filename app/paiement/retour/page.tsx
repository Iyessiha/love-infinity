import Link from 'next/link';
import { getLang } from '@/lib/lang';

/**
 * Retour après paiement GeniusPay. Page publique (hors middleware) : le paiement s'ouvre dans le navigateur,
 * qui ne partage pas la session de l'app installée. Le crédit ne dépend pas de cette page : il est fait par le webhook.
 */
export default async function RetourPaiement({ searchParams }: { searchParams: Promise<{ paiement?: string }> }) {
  const { paiement } = await searchParams;
  const lang = await getLang();
  const ok = paiement !== 'echec';
  const fr = lang === 'fr';

  const titre = ok
    ? (fr ? 'Paiement reçu' : 'Payment received')
    : (fr ? 'Paiement non abouti' : 'Payment not completed');
  const texte = ok
    ? (fr
      ? 'Ton solde est mis à jour automatiquement, en général en quelques minutes. Tu peux fermer cette page et revenir dans l’application installée sur ton écran d’accueil.'
      : 'Your balance updates automatically, usually within a few minutes. You can close this page and go back to the app on your home screen.')
    : (fr
      ? 'Le paiement n’a pas été finalisé. Tu peux fermer cette page et réessayer depuis l’application.'
      : 'The payment was not completed. You can close this page and try again from the app.');

  return (
    <main className="mb" style={{ justifyContent: 'center', textAlign: 'center', minHeight: '100dvh' }}>
      <h1>{titre}</h1>
      <p>{texte}</p>
      <Link className="cta or" href="/decouvrir" style={{ marginTop: 8 }}>
        {fr ? 'Ouvrir l’application' : 'Open the app'}
      </Link>
    </main>
  );
}
