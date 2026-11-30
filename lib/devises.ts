/**
 * Le FCFA est la référence : tous les prix sont fixés en FCFA et c'est ce qui est débité.
 * Les équivalents en euro et en dollar sont dérivés de ce prix, à titre indicatif.
 * EUR : parité fixe officielle du franc CFA (1 € = 655,957 FCFA).
 * USD : taux de référence interne, à ajuster ici de temps en temps (1 $ = USD_FCFA FCFA).
 */
export const EUR_FCFA = 655.957;
export const USD_FCFA = 590;

export function equivalents(fcfa: number, locale: string): { eur: string; usd: string } {
  const f = (n: number, cur: string) => new Intl.NumberFormat(locale, { style: 'currency', currency: cur, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
  return { eur: f(fcfa / EUR_FCFA, 'EUR'), usd: f(fcfa / USD_FCFA, 'USD') };
}
