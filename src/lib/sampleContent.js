const CDN = "https://media.base44.com/images/public/6b2b25d060161f3002407c08";

export const HERO_IMAGE = `${CDN}/700c9123067b16774ef055ab643dad75_generated_image.png`;

const PHOTO_CDN = "https://base44.app/api/apps/6b2b25d060161f3002407c08/files/mp/public/6b2b25d060161f3002407c08";
export const COACH_PORTRAIT = `${PHOTO_CDN}/a88203208dcb33a9e999f83c218f02db_906881940d93dce712ef2160d49b2823_coach1.jpeg`;
export const COACH_EVENT = `${PHOTO_CDN}/7ff22bd38d4a1f4a8770be9503f4c4a8_2aa9f289fba76ad128d6348d2221dc62_coach.jpg`;
export const COACH_BOOK_1 = `${PHOTO_CDN}/bcf5e355854d9e00182e1e0238fc2e29_2329c0ca62c01644056a08e54180aec0_coach2.jpeg`;
export const COACH_BOOK_2 = `${PHOTO_CDN}/5d6101c69b37ffdf56b39f869f9a4d1d_da7d585cc3cfc1a0c5b2e33d91d0bd7a_coach3.jpeg`;
export const COACH_BOOK_3 = `${PHOTO_CDN}/9be5ab2b65233e0aff9338182e440272_a86b110fe78158b886076979b9754433_coach4.jpeg`;

export const COACH_IMAGE = COACH_PORTRAIT;
export const COVER_AI = `${CDN}/c7dcf1b04b1e389fe87d8438dc7aacd1_generated_image.png`;
export const COVER_FINANCE = `${CDN}/a287b86cce38fad902442421ffa4352c_generated_image.png`;
export const COVER_BUSINESS = `${CDN}/aa74c513bc8efce721d045b7aeb1449c_generated_image.png`;
export const EVENT_POSTER = `${CDN}/35fd102e4c348f52b3f76d28361a25d5_generated_image.png`;

export const AUDIENCES = [
  {
    key: "etudiants",
    label: "Étudiants & jeunes diplômés",
    promise: "Entrer sur le marché avec une compétence réelle, pas seulement un diplôme.",
    detail: "Parcours courts, certification, mentorat IA pour réviser et structurer son projet.",
  },
  {
    key: "entrepreneurs",
    label: "Entrepreneurs & indépendants",
    promise: "Structurer une activité rentable et sortir du cycle des revenus imprévisibles.",
    detail: "Modèle économique, vente, finances et discipline d'exécution sur 90 jours.",
  },
  {
    key: "cadres",
    label: "Salariés & cadres",
    promise: "Prendre de l'envergure sans quitter son emploi : leadership, IA, prise de parole.",
    detail: "Formats compatibles avec un emploi du temps chargé, le soir et le week-end.",
  },
  {
    key: "reconversion",
    label: "Personnes en reconversion",
    promise: "Changer de trajectoire avec un plan clair, étape par étape.",
    detail: "Diagnostic de départ, parcours progressif et accompagnement humain.",
  },
];

export const COURSES = [
  {
    id: "ia-appliquee",
    title: "Intelligence artificielle appliquée au travail",
    category: "Intelligence artificielle",
    level: "Débutant",
    description: "Utilisez l'IA pour produire plus vite, mieux décider et automatiser le répétitif.",
    cover_url: COVER_AI,
    price_fcfa: 45000,
    duration_hours: 14,
    modules_count: 8,
    rating: 4.9,
    is_free: false,
  },
  {
    id: "trading-fondamentaux",
    title: "Les fondamentaux du trading responsable",
    category: "Trading",
    level: "Débutant",
    description: "Comprendre les marchés, gérer le risque et éviter les pièges classiques.",
    cover_url: COVER_FINANCE,
    price_fcfa: 60000,
    duration_hours: 18,
    modules_count: 10,
    rating: 4.7,
    is_free: false,
  },
  {
    id: "entreprendre-burkina",
    title: "Entreprendre au Burkina : du projet au premier client",
    category: "Entrepreneuriat",
    level: "Tous niveaux",
    description: "Valider une idée, trouver ses dix premiers clients et structurer son activité.",
    cover_url: COVER_BUSINESS,
    price_fcfa: 35000,
    duration_hours: 12,
    modules_count: 7,
    rating: 4.8,
    is_free: false,
  },
  {
    id: "blockchain-decouverte",
    title: "Blockchain et actifs numériques",
    category: "Blockchain",
    level: "Débutant",
    description: "Comprendre la technologie, ses usages réels et ses risques, sans mythologie.",
    cover_url: COVER_AI,
    price_fcfa: 40000,
    duration_hours: 9,
    modules_count: 6,
    rating: 4.6,
    is_free: false,
  },
  {
    id: "education-financiere",
    title: "Éducation financière personnelle",
    category: "Éducation financière",
    level: "Débutant",
    description: "Budget, épargne, dette et premiers placements expliqués simplement.",
    cover_url: COVER_FINANCE,
    price_fcfa: 0,
    duration_hours: 5,
    modules_count: 5,
    rating: 4.9,
    is_free: true,
  },
  {
    id: "leadership-authentique",
    title: "Leadership authentique",
    category: "Leadership",
    level: "Intermédiaire",
    description: "Diriger sans s'épuiser : vision, courage managérial et influence juste.",
    cover_url: COVER_BUSINESS,
    price_fcfa: 30000,
    duration_hours: 10,
    modules_count: 6,
    rating: 4.8,
    is_free: false,
  },
  {
    id: "prise-de-parole",
    title: "Prise de parole en public",
    category: "Prise de parole",
    level: "Débutant",
    description: "Maîtriser sa voix, son corps et son message devant une salle.",
    cover_url: COVER_BUSINESS,
    price_fcfa: 25000,
    duration_hours: 8,
    modules_count: 6,
    rating: 4.9,
    is_free: false,
  },
  {
    id: "marketing-digital",
    title: "Marketing digital & communauté",
    category: "Marketing digital",
    level: "Intermédiaire",
    description: "Construire une audience engagée et convertir sans budget publicitaire.",
    cover_url: COVER_AI,
    price_fcfa: 38000,
    duration_hours: 11,
    modules_count: 7,
    rating: 4.7,
    is_free: false,
  },
  {
    id: "investir-intelligemment",
    title: "Investir intelligemment en Afrique de l'Ouest",
    category: "Investissement",
    level: "Intermédiaire",
    description: "Immobilier, obligations, tontines et diversification : décider avec méthode.",
    cover_url: COVER_FINANCE,
    price_fcfa: 55000,
    duration_hours: 13,
    modules_count: 8,
    rating: 4.8,
    is_free: false,
  },
  {
    id: "productivite-discipline",
    title: "Productivité & discipline personnelle",
    category: "Productivité",
    level: "Débutant",
    description: "Un système simple pour tenir vos engagements, même les jours difficiles.",
    cover_url: COVER_BUSINESS,
    price_fcfa: 0,
    duration_hours: 4,
    modules_count: 4,
    rating: 4.9,
    is_free: true,
  },
  {
    id: "management-equipe",
    title: "Manager une équipe en Afrique",
    category: "Management",
    level: "Intermédiaire",
    description: "Recruter, déléguer, évaluer et faire grandir sans autoritarisme.",
    cover_url: COVER_BUSINESS,
    price_fcfa: 42000,
    duration_hours: 10,
    modules_count: 6,
    rating: 4.7,
    is_free: false,
  },
  {
    id: "ecommerce-mobile-money",
    title: "E-commerce & paiement mobile",
    category: "E-commerce",
    level: "Débutant",
    description: "Vendre en ligne avec Orange Money, Moov Money et livraison locale.",
    cover_url: COVER_AI,
    price_fcfa: 32000,
    duration_hours: 9,
    modules_count: 6,
    rating: 4.6,
    is_free: false,
  },
];

export const CATEGORIES = [
  "Informatique", "Intelligence artificielle", "Trading", "Blockchain",
  "Éducation financière", "Investissement", "Entrepreneuriat", "Marketing digital",
  "Développement personnel", "Leadership", "Communication", "Prise de parole",
  "Immobilier", "E-commerce", "Productivité", "Management",
];

export const NEXT_EVENT = {
  id: "construire-son-avenir",
  title: "Construire son avenir dès aujourd'hui",
  poster_url: COACH_EVENT,
  date: "2027-02-13T09:00:00.000Z",
  time: "09h00 — 15h30",
  location: "Salle de conférence, Ouagadougou",
  city: "Ouagadougou, Burkina Faso",
  capacity: 500,
  seats_taken: 150,
  description:
    "Une journée pour transformer une ambition floue en plan d'action concret : vision, compétences, finances et discipline.",
};

export const MEDIA_BOOKS = [
  { id: "livre-1", type: "livre", type_label: "Livre", title: "Le Prix de la Discipline", author: "Simon Ouédraogo", cover_url: COVER_BUSINESS },
  { id: "livre-2", type: "livre", type_label: "Livre", title: "Finances sans peur", author: "Simon Ouédraogo", cover_url: COVER_FINANCE },
  { id: "livre-3", type: "livre_audio", type_label: "Livre audio", title: "L'Afrique qui ose", author: "Simon Ouédraogo", cover_url: COVER_AI },
  { id: "livre-4", type: "livre", type_label: "Livre", title: "Décider vite, décider juste", author: "Simon Ouédraogo", cover_url: EVENT_POSTER },
];

export const MEDIA_PODCASTS = [
  { id: "pod-1", type: "podcast", type_label: "Podcast", title: "Épisode 42 — Bâtir avec peu", author: "24 min", cover_url: COVER_BUSINESS },
  { id: "pod-2", type: "podcast", type_label: "Podcast", title: "Épisode 41 — L'IA et l'emploi africain", author: "31 min", cover_url: COVER_AI },
  { id: "pod-3", type: "podcast", type_label: "Podcast", title: "Épisode 40 — Sortir des dettes", author: "19 min", cover_url: COVER_FINANCE },
  { id: "pod-4", type: "podcast", type_label: "Podcast", title: "Épisode 39 — Parler sans trembler", author: "27 min", cover_url: EVENT_POSTER },
];

export const PATHS = [
  {
    title: "Créer et faire grandir son entreprise",
    duration: "90 jours",
    steps: 12,
    description: "De l'idée validée au premier chiffre d'affaires récurrent.",
    color: "#F1C67F",
  },
  {
    title: "Devenir un leader qui inspire",
    duration: "60 jours",
    steps: 9,
    description: "Vision, communication, décision et influence durable.",
    color: "#2F6656",
  },
  {
    title: "Reprendre le contrôle de ses finances",
    duration: "45 jours",
    steps: 8,
    description: "Budget, épargne, désendettement et premiers investissements.",
    color: "#8FB8A6",
  },
];