/** Grandes villes par pays, pour suggérer la ville (saisie libre conservée pour les autres). */
const VILLES_PAR_PAYS: Record<string, string[]> = {
  CI: ['Abidjan', 'Bouaké', 'Yamoussoukro', 'San-Pédro', 'Korhogo', 'Daloa', 'Man', 'Gagnoa', 'Abengourou', 'Bingerville', 'Divo', 'Anyama', 'Grand-Bassam'],
  BF: ['Ouagadougou', 'Bobo-Dioulasso', 'Koudougou', 'Banfora', 'Ouahigouya'],
  SN: ['Dakar', 'Thiès', 'Saint-Louis', 'Touba', 'Rufisque'],
  ML: ['Bamako', 'Sikasso', 'Mopti', 'Ségou', 'Kayes'],
  TG: ['Lomé', 'Sokodé', 'Kara', 'Kpalimé'],
  BJ: ['Cotonou', 'Porto-Novo', 'Parakou', 'Abomey-Calavi'],
  GH: ['Accra', 'Kumasi', 'Tamale', 'Takoradi'],
  NG: ['Lagos', 'Abuja', 'Kano', 'Ibadan', 'Port Harcourt'],
  NE: ['Niamey', 'Zinder', 'Maradi'],
  GN: ['Conakry', 'Kankan', 'Labé'],
  CM: ['Douala', 'Yaoundé', 'Garoua', 'Bamenda'],
  GA: ['Libreville', 'Port-Gentil'],
  CG: ['Brazzaville', 'Pointe-Noire'],
  CD: ['Kinshasa', 'Lubumbashi', 'Goma'],
  MA: ['Casablanca', 'Rabat', 'Marrakech', 'Fès', 'Tanger'],
  DZ: ['Alger', 'Oran', 'Constantine'],
  TN: ['Tunis', 'Sfax', 'Sousse'],
  FR: ['Paris', 'Marseille', 'Lyon', 'Toulouse', 'Lille'],
  BE: ['Bruxelles', 'Anvers', 'Liège'],
  CH: ['Genève', 'Zurich', 'Lausanne'],
  CA: ['Montréal', 'Toronto', 'Ottawa'],
  US: ['New York', 'Washington', 'Atlanta', 'Houston'],
  GB: ['Londres', 'Manchester'],
};

/** Villes suggérées pour un pays (liste vide si aucune donnée) : à utiliser dans un `<datalist>`, jamais pour valider la saisie. */
export const villesPays = (code: string | null | undefined): string[] => (code ? VILLES_PAR_PAYS[code.toUpperCase()] ?? [] : []);
