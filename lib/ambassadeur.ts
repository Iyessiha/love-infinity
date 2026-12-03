/** Listes et règles partagées du programme Ambassadeur (formulaire membre + administration). */
export const CEDEAO = new Set(['CI', 'SN', 'ML', 'BF', 'BJ', 'TG', 'NE', 'GN', 'GW', 'CV', 'GM', 'GH', 'LR', 'NG', 'SL']);
export const PLATEFORMES = ['TikTok', 'Instagram', 'YouTube', 'Facebook', 'Snapchat', 'X / Twitter', 'Communauté / Blog'];
export const AUDIENCES = ['Moins de 1 000', '1 000 – 10 000', '10 000 – 50 000', '50 000+'];
export const PAIEMENTS_CEDEAO = ['Wave', 'Orange Money', 'MTN MoMo', 'Moov Money'];
export const PAIEMENTS_INTL = ['USDT (TRC20)', 'USDT (BEP20)'];

export const STATUT_AMBASSADEUR: Record<string, string> = { en_attente: 'En attente', actif: 'Actif', refuse: 'Refusé', suspendu: 'Suspendu' };

/** Retrouve les deux parties d'une valeur composée « Wave : +225 07… » ou « TikTok · @fatou » : [partie connue, reste]. */
export function scinder(valeur: string | null | undefined, connu: readonly string[], sep = ' · '): [string, string] {
  const v = (valeur ?? '').trim();
  if (!v) return ['', ''];
  if (connu.includes(v)) return [v, ''];
  const i = v.indexOf(sep);
  const tete = i > 0 ? v.slice(0, i).trim() : v;
  if (connu.includes(tete)) return [tete, i > 0 ? v.slice(i + sep.length).trim() : ''];
  return ['', v];
}
