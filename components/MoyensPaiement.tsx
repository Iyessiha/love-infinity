/** Bloc unique des moyens de paiement acceptés et du paiement sécurisé (fichier dans /public/paiement). */
export function MoyensPaiement() {
  return (
    <img
      src="/paiement/paiement-securise.svg"
      alt="Moyens de paiement acceptés : Wave, Orange Money, MTN Money, Moov Money, cartes Visa et Mastercard. Paiement sécurisé."
      width={320}
      height={72}
      loading="lazy"
      style={{ display: 'block', margin: '12px auto', maxWidth: '100%', height: 'auto' }}
    />
  );
}
