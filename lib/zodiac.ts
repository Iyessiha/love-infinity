/** Signe astrologique à partir d'une date de naissance (calcul indicatif, pour le fun). */
export type Signe = { cle: string; emoji: string; compat: string[] };

const SIGNES: { cle: string; emoji: string; debut: [number, number]; compat: string[] }[] = [
  { cle: 'capricorne', emoji: '♑', debut: [12, 22], compat: ['taureau', 'vierge'] },
  { cle: 'verseau', emoji: '♒', debut: [1, 20], compat: ['gemeaux', 'balance'] },
  { cle: 'poissons', emoji: '♓', debut: [2, 19], compat: ['cancer', 'scorpion'] },
  { cle: 'belier', emoji: '♈', debut: [3, 21], compat: ['lion', 'sagittaire'] },
  { cle: 'taureau', emoji: '♉', debut: [4, 20], compat: ['vierge', 'capricorne'] },
  { cle: 'gemeaux', emoji: '♊', debut: [5, 21], compat: ['balance', 'verseau'] },
  { cle: 'cancer', emoji: '♋', debut: [6, 21], compat: ['scorpion', 'poissons'] },
  { cle: 'lion', emoji: '♌', debut: [7, 23], compat: ['belier', 'sagittaire'] },
  { cle: 'vierge', emoji: '♍', debut: [8, 23], compat: ['taureau', 'capricorne'] },
  { cle: 'balance', emoji: '♎', debut: [9, 23], compat: ['gemeaux', 'verseau'] },
  { cle: 'scorpion', emoji: '♏', debut: [10, 23], compat: ['cancer', 'poissons'] },
  { cle: 'sagittaire', emoji: '♐', debut: [11, 22], compat: ['belier', 'lion'] },
];

/** @param birthDate ISO (yyyy-mm-dd) ou objet Date */
export function signeZodiaque(birthDate: string | Date): Signe {
  const d = typeof birthDate === 'string' ? new Date(birthDate + 'T00:00:00Z') : birthDate;
  const mois = d.getUTCMonth() + 1;
  const jour = d.getUTCDate();
  // Les plages sont triées par mois de début ; on prend le dernier signe dont le début précède ou égale la date.
  let trouve = SIGNES[0];
  for (const s of SIGNES) {
    const [sm, sj] = s.debut;
    if (mois > sm || (mois === sm && jour >= sj)) trouve = s;
  }
  return trouve;
}
