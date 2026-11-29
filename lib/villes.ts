/** Grandes villes par pays, pour suggérer la ville (saisie libre conservée pour les autres). */
const VILLES_PAR_PAYS: Record<string, string[]> = {
  CI: [
    'Abidjan', 'Bouaké', 'Daloa', 'Yamoussoukro', 'San-Pédro', 'Korhogo', 'Man', 'Gagnoa', 'Abengourou',
    'Divo', 'Grand-Bassam', 'Agboville', 'Dabou', 'Soubré', 'Odienné', 'Bondoukou', 'Ferkessédougou',
    'Sinfra', 'Katiola', 'Séguéla', 'Dimbokro', 'Boundiali', 'Agnibilékrou', 'Tiassalé', 'Toumodi',
    'Guiglo', 'Issia', 'Adzopé', 'Aboisso', 'Danané', 'Bouaflé', 'Tabou', 'Vavoua', 'Bingerville',
    'Anyama', 'Bongouanou', 'Zuénoula', 'Oumé', 'Lakota', 'Sassandra', 'Touba', 'Biankouma', 'Daoukro',
  ],
  BF: [
    'Ouagadougou', 'Bobo-Dioulasso', 'Koudougou', 'Banfora', 'Ouahigouya', 'Kaya', 'Tenkodogo',
    'Fada N’Gourma', 'Dédougou', 'Houndé', 'Djibo', 'Dori', 'Gaoua', 'Pouytenga', 'Réo', 'Manga',
    'Ziniaré', 'Boromo', 'Nouna', 'Diébougou', 'Kongoussi', 'Tougan', 'Yako', 'Léo',
  ],
  SN: [
    'Dakar', 'Thiès', 'Saint-Louis', 'Touba', 'Rufisque', 'Kaolack', 'Ziguinchor', 'Diourbel',
    'Louga', 'Tambacounda', 'Mbour', 'Richard-Toll', 'Kolda', 'Pikine', 'Guédiawaye', 'Dagana',
    'Vélingara', 'Kédougou', 'Matam', 'Fatick', 'Kaffrine', 'Sédhiou', 'Joal-Fadiouth', 'Bignona',
  ],
  ML: [
    'Bamako', 'Sikasso', 'Mopti', 'Ségou', 'Kayes', 'Koutiala', 'Gao', 'Kati', 'San', 'Tombouctou',
    'Niono', 'Kidal', 'Koulikoro', 'Bougouni', 'Markala', 'Banamba', 'Kita', 'Bandiagara',
  ],
  TG: [
    'Lomé', 'Sokodé', 'Kara', 'Kpalimé', 'Atakpamé', 'Dapaong', 'Tsévié', 'Aného', 'Bassar',
    'Mango', 'Notsé', 'Vogan', 'Tabligbo', 'Sotouboua',
  ],
  BJ: [
    'Cotonou', 'Porto-Novo', 'Parakou', 'Abomey-Calavi', 'Djougou', 'Bohicon', 'Kandi', 'Ouidah',
    'Abomey', 'Natitingou', 'Lokossa', 'Pobè', 'Savalou', 'Save', 'Dassa-Zoumè', 'Comè',
  ],
  GH: [
    'Accra', 'Kumasi', 'Tamale', 'Takoradi', 'Sekondi', 'Ashaiman', 'Sunyani', 'Cape Coast',
    'Obuasi', 'Koforidua', 'Techiman', 'Ho', 'Wa', 'Bolgatanga', 'Tema', 'Nungua', 'Tarkwa',
    'Madina', 'Berekum',
  ],
  NG: [
    'Lagos', 'Abuja', 'Kano', 'Ibadan', 'Port Harcourt', 'Benin City', 'Kaduna', 'Maiduguri',
    'Zaria', 'Aba', 'Jos', 'Ilorin', 'Oyo', 'Enugu', 'Abeokuta', 'Onitsha', 'Warri', 'Calabar',
    'Uyo', 'Sokoto', 'Ikeja', 'Owerri', 'Katsina', 'Bauchi', 'Akure', 'Minna', 'Makurdi', 'Ikorodu',
  ],
  NE: ['Niamey', 'Zinder', 'Maradi', 'Tahoua', 'Agadez', 'Dosso', 'Diffa', 'Arlit'],
  GN: [
    'Conakry', 'Kankan', 'Labé', 'Nzérékoré', 'Kindia', 'Mamou', 'Boké', 'Faranah', 'Siguiri',
    'Guéckédou', 'Kissidougou', 'Dalaba',
  ],
  CM: [
    'Douala', 'Yaoundé', 'Garoua', 'Bamenda', 'Maroua', 'Bafoussam', 'Ngaoundéré', 'Bertoua',
    'Kumba', 'Edéa', 'Kribi', 'Ebolowa', 'Dschang', 'Buea', 'Limbé', 'Foumban', 'Guider',
  ],
  GA: ['Libreville', 'Port-Gentil', 'Franceville', 'Oyem', 'Lambaréné', 'Mouila', 'Tchibanga', 'Moanda'],
  CG: ['Brazzaville', 'Pointe-Noire', 'Dolisie', 'Nkayi', 'Ouesso', 'Owando'],
  CD: [
    'Kinshasa', 'Lubumbashi', 'Mbuji-Mayi', 'Kananga', 'Kisangani', 'Goma', 'Bukavu', 'Tshikapa',
    'Kolwezi', 'Likasi', 'Matadi', 'Uvira', 'Bunia', 'Kikwit', 'Mbandaka',
  ],
  MA: [
    'Casablanca', 'Rabat', 'Fès', 'Marrakech', 'Tanger', 'Agadir', 'Meknès', 'Oujda', 'Kénitra',
    'Tétouan', 'Safi', 'Mohammedia', 'El Jadida', 'Béni Mellal', 'Nador', 'Khouribga', 'Salé',
  ],
  DZ: [
    'Alger', 'Oran', 'Constantine', 'Annaba', 'Blida', 'Batna', 'Sétif', 'Sidi Bel Abbès',
    'Biskra', 'Tlemcen', 'Béjaïa', 'Tizi Ouzou', 'Ouargla',
  ],
  TN: [
    'Tunis', 'Sfax', 'Sousse', 'Kairouan', 'Bizerte', 'Gabès', 'Ariana', 'Gafsa', 'Monastir',
    'Nabeul', 'Kasserine', 'Médenine',
  ],
  FR: [
    'Paris', 'Marseille', 'Lyon', 'Toulouse', 'Nice', 'Nantes', 'Strasbourg', 'Montpellier',
    'Bordeaux', 'Lille', 'Rennes', 'Reims', 'Le Havre', 'Saint-Étienne', 'Toulon', 'Grenoble',
    'Dijon', 'Angers', 'Nîmes', 'Villeurbanne', 'Clermont-Ferrand', 'Le Mans', 'Aix-en-Provence',
    'Brest', 'Tours', 'Limoges', 'Amiens', 'Metz', 'Besançon', 'Orléans', 'Rouen', 'Mulhouse',
  ],
  BE: ['Bruxelles', 'Anvers', 'Gand', 'Charleroi', 'Liège', 'Bruges', 'Namur', 'Louvain', 'Mons', 'Schaerbeek'],
  CH: ['Genève', 'Zurich', 'Lausanne', 'Bâle', 'Berne', 'Lucerne', 'Fribourg', 'Neuchâtel', 'Sion', 'Lugano'],
  CA: [
    'Montréal', 'Toronto', 'Ottawa', 'Québec', 'Vancouver', 'Calgary', 'Edmonton', 'Winnipeg',
    'Laval', 'Gatineau', 'Longueuil', 'Brampton', 'Mississauga',
  ],
  US: [
    'New York', 'Los Angeles', 'Chicago', 'Houston', 'Washington', 'Atlanta', 'Dallas', 'Boston',
    'Miami', 'Philadelphia', 'San Francisco', 'Minneapolis', 'Seattle', 'Charlotte', 'Baltimore',
    'Columbus', 'Phoenix', 'Detroit', 'San Diego', 'New Orleans',
  ],
  GB: [
    'Londres', 'Manchester', 'Birmingham', 'Leeds', 'Glasgow', 'Liverpool', 'Bristol', 'Sheffield',
    'Edinburgh', 'Cardiff', 'Leicester', 'Coventry', 'Nottingham',
  ],
};

/** Villes suggérées pour un pays (liste vide si aucune donnée) : à utiliser dans une liste cliquable, jamais pour valider la saisie. */
export const villesPays = (code: string | null | undefined): string[] => (code ? VILLES_PAR_PAYS[code.toUpperCase()] ?? [] : []);
