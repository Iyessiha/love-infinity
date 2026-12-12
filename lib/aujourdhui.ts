/**
 * Contenu du jour du Fil : défi et sondage express. Aucune table pour les énoncés — ils sont choisis par la date
 * (jour UTC), donc tout le monde a le même défi et le même sondage le même jour. Les votes du sondage, eux, sont
 * enregistrés en base (migration 0068) : les résultats affichés sont les vrais.
 */

export type Defi = { emoji: string; titre: [string, string]; amorce: [string, string] };
export type Sondage = { question: [string, string]; choix: [string, string][] };

/** [FR, EN]. L'amorce est la phrase déjà commencée dans le composeur (texte du post : 200 caractères max). */
export const DEFIS: Defi[] = [
  { emoji: '🎵', titre: ['Ta chanson du moment', 'Your song of the moment'], amorce: ['Ma chanson du moment : ', 'My song of the moment: '] },
  { emoji: '🍜', titre: ['Ton plat préféré', 'Your favourite dish'], amorce: ['Mon plat préféré : ', 'My favourite dish: '] },
  { emoji: '📍', titre: ['Ton coin préféré dans ta ville', 'Your favourite spot in town'], amorce: ['Mon coin préféré : ', 'My favourite spot: '] },
  { emoji: '😂', titre: ['La dernière chose qui t’a fait sourire', 'The last thing that made you smile'], amorce: ['Ça m’a fait sourire : ', 'It made me smile: '] },
  { emoji: '🌅', titre: ['Matin ou soir ? Et pourquoi', 'Early bird or night owl? Why'], amorce: ['Je suis plutôt… ', 'I’m more of a… '] },
  { emoji: '🎬', titre: ['Un film à regarder à deux', 'A film to watch together'], amorce: ['À regarder à deux : ', 'To watch together: '] },
  { emoji: '⚽', titre: ['Ton équipe ou ton sport du cœur', 'Your team or sport of heart'], amorce: ['Mon cœur balance pour… ', 'My heart goes to… '] },
  { emoji: '✈️', titre: ['Ta prochaine destination de rêve', 'Your next dream destination'], amorce: ['Mon prochain voyage : ', 'My next trip: '] },
  { emoji: '☕', titre: ['Café, thé ou jus ? Et avec qui ?', 'Coffee, tea or juice? And with whom?'], amorce: ['Moi c’est… ', 'For me it’s… '] },
  { emoji: '🎁', titre: ['Le plus beau cadeau qu’on t’ait fait', 'The nicest gift you ever received'], amorce: ['Le plus beau cadeau : ', 'The nicest gift: '] },
  { emoji: '🗣️', titre: ['Un mot qui te décrit aujourd’hui', 'One word that describes you today'], amorce: ['Aujourd’hui je suis : ', 'Today I am: '] },
  { emoji: '🌙', titre: ['Ton samedi soir parfait', 'Your perfect Saturday night'], amorce: ['Samedi soir parfait : ', 'Perfect Saturday night: '] },
  { emoji: '💪', titre: ['Un défi que tu t’es lancé ce mois-ci', 'A challenge you set yourself this month'], amorce: ['Ce mois-ci je me lance : ', 'This month I’m going for: '] },
  { emoji: '📸', titre: ['Ta semaine en une phrase', 'Your week in one sentence'], amorce: ['Ma semaine : ', 'My week: '] },
];

/** [FR, EN] pour la question et pour chacun des choix (trois par sondage). */
export const SONDAGES: Sondage[] = [
  { question: ['Premier rendez-vous idéal ?', 'Ideal first date?'], choix: [['☕ Un café', '☕ A coffee'], ['🍽 Un dîner', '🍽 Dinner'], ['🚶 Une balade', '🚶 A walk']] },
  { question: ['Tu préfères quand…', 'You prefer when…'], choix: [['😄 On rit tout le temps', '😄 We laugh all the time'], ['🤝 On se comprend sans parler', '🤝 We understand each other without words'], ['✨ On découvre ensemble', '✨ We discover things together']] },
  { question: ['Le message le plus séduisant ?', 'The most attractive message?'], choix: [['👋 Simple et sincère', '👋 Simple and sincere'], ['😏 Un peu de mystère', '😏 A bit of mystery'], ['🎯 Direct : on se voit ?', '🎯 Direct: shall we meet?']] },
  { question: ['Pour toi, la confiance vient…', 'For you, trust comes…'], choix: [['🗣 En parlant', '🗣 By talking'], ['⏳ Avec le temps', '⏳ With time'], ['🛡 Quand le profil est vérifié', '🛡 When the profile is verified']] },
  { question: ['Week-end idéal ?', 'Ideal weekend?'], choix: [['🏠 Cocooning', '🏠 Cosy at home'], ['🎉 Sortir entre amis', '🎉 Out with friends'], ['🏖 Partir à la plage', '🏖 Off to the beach']] },
  { question: ['Ton petit plaisir du matin ?', 'Your little morning pleasure?'], choix: [['☕ Le café', '☕ Coffee'], ['🥐 Un bon petit-déj', '🥐 A good breakfast'], ['😴 Rester au lit', '😴 Staying in bed']] },
  { question: ['Tu es plutôt…', 'You’re more of a…'], choix: [['🌙 Couche-tard', '🌙 Night owl'], ['🌄 Lève-tôt', '🌄 Early bird'], ['🎲 Selon l’humeur', '🎲 Depends on the mood']] },
  { question: ['La qualité n° 1 chez quelqu’un ?', 'The n° 1 quality in someone?'], choix: [['💛 La gentillesse', '💛 Kindness'], ['😄 L’humour', '😄 Humour'], ['🔥 L’ambition', '🔥 Ambition']] },
  { question: ['Tu préfères qu’on te contacte…', 'You prefer to be contacted…'], choix: [['📝 Par un mot écrit', '📝 With a written note'], ['📞 En audio', '📞 By voice message'], ['🎥 En vidéo', '🎥 By video']] },
  { question: ['Ta musique pour danser ?', 'Your dance music?'], choix: [['🥁 Coupé-décalé', '🥁 Coupé-décalé'], ['🎸 Zouglou', '🎸 Zouglou'], ['🌍 Afro-pop', '🌍 Afrobeats']] },
];

/** Nombre de jours écoulés depuis le 1er janvier 1970 (UTC) : un entier par jour, le même partout. */
export const jourUTC = (maintenant = new Date()) => Math.floor(maintenant.getTime() / 86400000);

/** Date du jour au format YYYY-MM-DD (UTC), telle qu'attendue par `sondage_voter` / `sondage_resultats`. */
export const dateUTC = (maintenant = new Date()) => maintenant.toISOString().slice(0, 10);

export const defiDuJour = (maintenant = new Date()): Defi => DEFIS[jourUTC(maintenant) % DEFIS.length];
export const sondageDuJour = (maintenant = new Date()): Sondage => SONDAGES[jourUTC(maintenant) % SONDAGES.length];

/** Idées proposées quand le Fil est vide : le défi du jour puis deux autres, dans l'ordre du calendrier. */
export const ideesDuJour = (maintenant = new Date()): Defi[] => {
  const n = jourUTC(maintenant);
  return [0, 5, 9].map((d) => DEFIS[(n + d) % DEFIS.length]);
};
