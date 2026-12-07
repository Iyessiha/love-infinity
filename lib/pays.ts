import { getCountries, getCountryCallingCode, type CountryCode } from 'libphonenumber-js';

export type LangPays = 'fr' | 'en';

/** Pays proposés en tête de liste (Afrique de l'Ouest et centrale, Maghreb, diaspora), puis tous les autres par ordre alphabétique. */
const PRIORITE = ['CI', 'BF', 'SN', 'ML', 'TG', 'BJ', 'GH', 'NG', 'NE', 'GN', 'CM', 'GA', 'CG', 'CD', 'MA', 'DZ', 'TN', 'FR', 'BE', 'CH', 'CA', 'US', 'GB'];

const noms = new Map<string, Intl.DisplayNames>();
export function nomPays(code: string | null | undefined, lang: LangPays = 'fr'): string {
  if (!code) return '';
  try {
    let d = noms.get(lang);
    if (!d) { d = new Intl.DisplayNames([lang], { type: 'region' }); noms.set(lang, d); }
    return d.of(code.toUpperCase()) ?? code;
  } catch { return code; }
}

export const CODES_PAYS = getCountries() as readonly string[];
export const estPays = (code: string | null | undefined): code is string => Boolean(code && CODES_PAYS.includes(code.toUpperCase()));
export const indicatifPays = (code: string) => `+${getCountryCallingCode(code as CountryCode)}`;

/** Tous les pays, triés (priorité d'abord), avec leur nom dans la langue demandée. */
export function listePays(lang: LangPays = 'fr') {
  const tous = CODES_PAYS.map((code) => ({ code, nom: nomPays(code, lang), indicatif: indicatifPays(code) }));
  const tete = PRIORITE.map((c) => tous.find((p) => p.code === c)).filter((p): p is (typeof tous)[number] => Boolean(p));
  const reste = tous.filter((p) => !PRIORITE.includes(p.code)).sort((a, b) => a.nom.localeCompare(b.nom, lang));
  return { tete, reste };
}

/** Drapeau emoji d'un pays (code ISO à 2 lettres) : « CI » → 🇨🇮. Chaîne vide si le code est inconnu. */
export function drapeau(code: string | null | undefined): string {
  const c = code?.trim().toUpperCase() ?? '';
  if (!/^[A-Z]{2}$/.test(c)) return '';
  return String.fromCodePoint(...[...c].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65));
}

/** « Abidjan, Côte d'Ivoire » : ville et pays d'un membre. Avec `avecDrapeau` : « Abidjan, 🇨🇮 Côte d'Ivoire ». */
export function lieu(ville: string | null | undefined, pays: string | null | undefined, lang: LangPays = 'fr', avecDrapeau = false): string {
  const p = nomPays(pays, lang);
  const paysComplet = [avecDrapeau ? drapeau(pays) : '', p].filter(Boolean).join(' ');
  return [ville?.trim(), paysComplet].filter(Boolean).join(', ');
}
