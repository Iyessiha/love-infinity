/** Logos des moyens de paiement acceptés (fichiers dans /public/paiement). */
const LOGOS = [
  { src: '/paiement/wave.svg', nom: 'Wave' },
  { src: '/paiement/orange-money.svg', nom: 'Orange Money' },
  { src: '/paiement/mtn.svg', nom: 'MTN Money' },
  { src: '/paiement/moov.svg', nom: 'Moov Money' },
  { src: '/paiement/carte.svg', nom: 'Carte bancaire (Visa, Mastercard)' },
];

export function MoyensPaiement() {
  return (
    <ul
      aria-label="Moyens de paiement acceptés"
      style={{ display: 'flex', flexWrap: 'wrap', gap: 12, listStyle: 'none', padding: 0, margin: '8px 0', alignItems: 'center' }}
    >
      {LOGOS.map((l) => (
        <li key={l.src}>
          <img src={l.src} alt={l.nom} width={44} height={44} loading="lazy" />
        </li>
      ))}
    </ul>
  );
}

/** Badge « paiement sécurisé », affiché près du bouton de paiement. */
export function BadgePaiementSecurise() {
  return (
    <img
      src="/paiement/paiement-securise.svg"
      alt="Paiement sécurisé"
      width={160}
      height={36}
      loading="lazy"
      style={{ display: 'block', margin: '8px auto 0', height: 36, width: 'auto' }}
    />
  );
}
