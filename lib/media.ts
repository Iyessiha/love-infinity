// Médias libres de droit, temporaires, en attendant nos propres images et vidéos.
// Pour les remplacer : changer les adresses ici, rien d'autre.
export const MEDIA = {
  heroVideo: 'https://assets.mixkit.co/videos/44490/44490-720.mp4', // Mixkit – licence Mixkit (usage commercial permis)
  heroPoster: 'https://images.unsplash.com/photo-1497414826197-4166f61a8e14?auto=format&fit=crop&w=1400&q=70', // Unsplash – Nathan Dumlao
  heroAmbience: '/sons/vagues.wav', // Reprise de la vidéo du héros si elle est muette (générée par scripts/sons_hero.py)
  photoPlage1: { src: 'https://images.unsplash.com/photo-1497414826197-4166f61a8e14?auto=format&fit=crop&w=900&q=75', alt: 'Un couple se tient la main au bord de l’eau, au coucher du soleil' },
  photoPlage2: { src: 'https://images.unsplash.com/photo-1588632258523-26242d0a8c2c?auto=format&fit=crop&w=900&q=75', alt: 'Un couple marche main dans la main sur la plage' },
  // Mosaïque « toutes les origines » (à remplacer par vos propres photos)
  galerie: [
    { src: 'https://images.unsplash.com/photo-1655683576616-c40706fa79f2?auto=format&fit=crop&w=800&q=75', alt: 'Un couple africain qui s’enlace', altEn: 'An African couple embracing', credit: 'Iwaria' },
    { src: 'https://images.unsplash.com/photo-1644041852210-4873f99366be?auto=format&fit=crop&w=800&q=75', alt: 'Deux couples souriants qui s’enlacent', altEn: 'Two smiling couples hugging', credit: 'Francis Odeyemi' },
    { src: 'https://images.unsplash.com/photo-1510932742089-bef92acabb5b?auto=format&fit=crop&w=800&q=75', alt: 'Une femme embrasse un homme sur la tête', altEn: 'A woman kissing a man on the head', credit: 'Justin Follis' },
    { src: 'https://images.unsplash.com/photo-1644042282339-767092de616b?auto=format&fit=crop&w=800&q=75', alt: 'Un couple sourit dans la rue', altEn: 'A couple smiling in the street', credit: 'Francis Odeyemi' },
    { src: 'https://images.unsplash.com/photo-1710897537655-4934864e5c63?auto=format&fit=crop&w=800&q=75', alt: 'Un homme et une femme côte à côte', altEn: 'A man and a woman standing side by side', credit: 'Jeferson Santu' },
  ],
  // Profils d'illustration de la landing (personnes réelles photographiées, noms et villes fictifs)
  profils: [
    { id: 'photo-1508002366005-75a695ee2d17', nom: 'Awa', age: 26, ville: 'Abidjan', pays: ['Côte d’Ivoire','Ivory Coast'], fl: '🇨🇮', fr: ['Cuisine','Voyages'], en: ['Cooking','Travel'], emo: ['🍲','✈️'], niveau: 3 },
    { id: 'photo-1759300063434-482e4d65f9bf', nom: 'Éric', age: 29, ville: 'Douala', pays: ['Cameroun','Cameroon'], fl: '🇨🇲', fr: ['Entrepreneuriat','Musique'], en: ['Business','Music'], emo: ['💼','🎧'], niveau: 3 },
    { id: 'photo-1572863141204-83031c77e65a', nom: 'Camille', age: 27, ville: 'Paris', pays: ['France','France'], fl: '🇫🇷', fr: ['Art','Randonnée'], en: ['Art','Hiking'], emo: ['🎨','🥾'], niveau: 2 },
    { id: 'photo-1659422440915-d516c6dc932e', nom: 'Moussa', age: 29, ville: 'Bouaké', pays: ['Côte d’Ivoire','Ivory Coast'], fl: '🇨🇮', fr: ['Football','Musique'], en: ['Football','Music'], emo: ['⚽','🎧'], niveau: 3 },
    { id: 'photo-1573497019189-90a00bb1f26f', nom: 'Fatou', age: 28, ville: 'Dakar', pays: ['Sénégal','Senegal'], fl: '🇸🇳', fr: ['Mode','Cuisine'], en: ['Fashion','Cooking'], emo: ['👗','🍛'], niveau: 3 },
    { id: 'photo-1764084051711-45a3b7c84c06', nom: 'Oliver', age: 32, ville: 'Londres', pays: ['Angleterre','England'], fl: '🇬🇧', fr: ['Cinéma','Voyages'], en: ['Cinema','Travel'], emo: ['🎬','🌍'], niveau: 2 },
    { id: 'photo-1754844362137-88441eb7cc6f', nom: 'Nadia', age: 27, ville: 'Yamoussoukro', pays: ['Côte d’Ivoire','Ivory Coast'], fl: '🇨🇮', fr: ['Lecture','Mode'], en: ['Reading','Fashion'], emo: ['📚','👗'], niveau: 2 },
    { id: 'photo-1645736353780-e70a7d508088', nom: 'Aminata', age: 26, ville: 'Ouagadougou', pays: ['Burkina Faso','Burkina Faso'], fl: '🇧🇫', fr: ['Danse','Lecture'], en: ['Dance','Reading'], emo: ['💃','📚'], niveau: 3 },
    { id: 'photo-1783012039560-5690190a9b9b', nom: 'Kofi', age: 31, ville: 'Accra', pays: ['Ghana','Ghana'], fl: '🇬🇭', fr: ['Entrepreneuriat','Sport'], en: ['Business','Sport'], emo: ['💼','🏃'], niveau: 3 },
    { id: 'photo-1561406636-b80293969660', nom: 'Rokia', age: 25, ville: 'Bamako', pays: ['Mali','Mali'], fl: '🇲🇱', fr: ['Mode','Musique'], en: ['Fashion','Music'], emo: ['🧣','🎶'], niveau: 2 },
    { id: 'photo-1723922967349-d54aabf4084d', nom: 'Mariam', age: 25, ville: 'San-Pédro', pays: ['Côte d’Ivoire','Ivory Coast'], fl: '🇨🇮', fr: ['Mode','Danse'], en: ['Fashion','Dance'], emo: ['🧣','💃'], niveau: 2 },
    { id: 'photo-1646658104783-2eec2433c1d1', nom: 'Ibrahim', age: 30, ville: 'Abidjan', pays: ['Côte d’Ivoire','Ivory Coast'], fl: '🇨🇮', fr: ['Cinéma','Voyages'], en: ['Cinema','Travel'], emo: ['🎬','🌍'], niveau: 3 },
  ],
  aicha: { src: 'https://images.unsplash.com/photo-1614174756993-80e8a9ca854b?auto=format&fit=crop&crop=faces,top&w=700&h=1100&q=75', alt: 'Portrait souriant d’Aïcha, 27 ans' }, // Unsplash – Baptista Ime James
  credits: 'Photos sur Unsplash : Nathan Dumlao, Bob Oh, Iwaria, Francis Odeyemi, Justin Follis, Jeferson Santu, Baptista Ime James, Isaiah McClean, Kolapo Oladapo, JEaLiFe Pictures, melvin Ankrah, Kingsley Hemans, Inocent Drici, Nasiru Othman. Vidéo : Mixkit.',
};
