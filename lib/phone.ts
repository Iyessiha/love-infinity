import { parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js';
import { estPays } from '@/lib/pays';

/** Tous les pays sont ouverts : un numéro valide du pays choisi suffit. */
export const estCodePays = estPays;

/** Numéro au format international (E.164), ou null s'il est invalide. */
export function normalizePhone(input: string, country: string): string | null {
  const p = parsePhoneNumberFromString(input, country as CountryCode);
  return p && p.isValid() && p.country === country ? p.number : null;
}
