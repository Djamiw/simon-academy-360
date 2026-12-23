import {
  COURSES,
  NEXT_EVENT,
  COVER_AI,
  COVER_BUSINESS,
  COVER_FINANCE,
  EVENT_POSTER,
} from "@/lib/sampleContent";

const TIERS = [
  { id: "t-etu", name: "Étudiant", price_fcfa: 5000, quantity: 150, sold: 62, description: "Sur présentation d'une carte étudiante." },
  { id: "t-std", name: "Standard", price_fcfa: 10000, quantity: 200, sold: 71, description: "Accès complet à la journée et aux supports." },
  { id: "t-vip", name: "VIP", price_fcfa: 25000, quantity: 100, sold: 14, description: "Places en tête de salle, déjeuner inclus." },
  { id: "t-pres", name: "Prestige", price_fcfa: 50000, quantity: 40, sold: 3, description: "Table d'honneur et échange privé avec le coach." },
  { id: "t-online", name: "Participation en ligne", price_fcfa: 3000, quantity: 1000, sold: 218, description: "Diffusion en direct et replay 30 jours.", online: true },
];

export const DEMO_EVENT = { ...NEXT_EVENT, tiers: TIERS, seats_taken: 368 };

export const DEMO_STUDENT_SPACE = {
  profile: {
    full_name: "Djamilatou Sawadogo",
    avatar_url: "",
    main_goal: "Lancer mon activité de services numériques",
    learning_path_title: "Créer et faire grandir son entreprise",
    city: "Ouagadougou",
    country: "Burkina Faso",
    audience: "Entrepreneurs & indépendants",
    daily_minutes: 25,
    level: "Débutant",
    xp: 1240,
    streak: 7,
    interests: ["Entrepreneuriat", "Intelligence artificielle", "Marketing digital"],
  },
  current: {
    course_id: "entreprendre-burkina",
    course_title: "Entreprendre au Burkina : du projet au premier client",
    cover_url: COVER_BUSINESS,
    progress_percent: 62,
    lessons_done: 18,
    lessons_total: 29,
    minutes_left: 214,
    status: "en cours",
  },
  enrollments: [
    {
      id: "e1",
      course_id: "entreprendre-burkina",
      course_title: "Entreprendre au Burkina : du projet au premier client",
      cover_url: COVER_BUSINESS,
      progress_percent: 62,
      status: "en cours",
    },
    {
      id: "e2",
      course_id: "education-financiere",
      course_title: "Éducation financière personnelle",
      cover_url: COVER_FINANCE,
      progress_percent: 100,
      status: "terminé",
    },
    {
      id: "e3",
      course_id: "ia-appliquee",
      course_title: "Intelligence artificielle appliquée au travail",
      cover_url: COVER_AI,
      progress_percent: 24,
      status: "en cours",
    },
  ],
  nextLesson: { id: "l-12", title: "Construire son offre irrésistible", duration_min: 18, position: 12 },
  recommendations: COURSES.slice(3, 9),
  certificates: [
    {
      id: "c1",
      course_title: "Éducation financière personnelle",
      issued_date: "2026-10-14T00:00:00.000Z",
      code: "CERT-8FA21",
    },
  ],
  goals: [
    { id: "g1", title: "Trouver mes 3 premiers clients", horizon: "court terme", progress: 66, status: "en cours", category: "Business" },
    { id: "g2", title: "Épargner 250 000 FCFA", horizon: "court terme", progress: 42, status: "en cours", category: "Finance" },
    { id: "g3", title: "Ouvrir ma structure formelle", horizon: "long terme", progress: 15, status: "en cours", category: "Business" },
  ],
  habits: [
    { id: "h1", title: "20 minutes d'apprentissage", streak: 7, history: ["2026-12-22"] },
    { id: "h2", title: "Un prospect contacté", streak: 4, history: ["2026-12-22"] },
    { id: "h3", title: "Note de journal", streak: 12, history: ["2026-12-22"] },
  ],
  notifications: [
    { id: "n1", title: "Conférence dans 3 semaines", message: "Votre place Standard est confirmée.", read: false },
    { id: "n2", title: "Nouveau live jeudi", message: "Questions-réponses sur l'entrepreneuriat.", read: false },
  ],
  events: [DEMO_EVENT],
  stats: { courses_started: 3, courses_completed: 1, hours_learned: 19, xp: 1240, streak: 7 },
};

export const DEMO_COACH = {
  stats: {
    students_total: 2458,
    students_active: 1856,
    new_signups: 48,
    revenue_month: 8750000,
    pending_payments: 650000,
    expenses_month: 2140000,
    event_participants: 350,
    students_needing_help: 27,
    appointment_requests: 12,
    completion_rate: 68,
  },
  revenueSeries: [
    { mois: "mai", revenus: 4120000, inscriptions: 118 },
    { mois: "juin", revenus: 5380000, inscriptions: 142 },
    { mois: "juil.", revenus: 4950000, inscriptions: 131 },
    { mois: "août", revenus: 6240000, inscriptions: 168 },
    { mois: "sept.", revenus: 7120000, inscriptions: 191 },
    { mois: "oct.", revenus: 7890000, inscriptions: 214 },
    { mois: "nov.", revenus: 8210000, inscriptions: 233 },
    { mois: "déc.", revenus: 8750000, inscriptions: 248 },
  ],
  topCourses: [
    { title: "Entreprendre au Burkina", étudiants: 412, complétion: 71, revenus: 14420000 },
    { title: "Intelligence artificielle appliquée", étudiants: 386, complétion: 64, revenus: 17370000 },
    { title: "Éducation financière personnelle", étudiants: 341, complétion: 88, revenus: 0 },
    { title: "Prise de parole en public", étudiants: 274, complétion: 59, revenus: 6850000 },
    { title: "Leadership authentique", étudiants: 219, complétion: 66, revenus: 6570000 },
  ],
  domainSplit: [
    { name: "Entrepreneuriat", value: 34 },
    { name: "Intelligence artificielle", value: 24 },
    { name: "Éducation financière", value: 18 },
    { name: "Leadership", value: 13 },
    { name: "Trading & investissement", value: 11 },
  ],
  needingHelp: [
    { id: "s1", name: "Issouf Kaboré", city: "Bobo-Dioulasso", course: "Intelligence artificielle appliquée", progress: 12, streak: 0 },
    { id: "s2", name: "Aminata Traoré", city: "Ouagadougou", course: "Entreprendre au Burkina", progress: 8, streak: 1 },
    { id: "s3", name: "Boukary Sawadogo", city: "Koudougou", course: "Trading responsable", progress: 23, streak: 0 },
    { id: "s4", name: "Fatoumata Ouédraogo", city: "Ouagadougou", course: "Prise de parole", progress: 17, streak: 2 },
    { id: "s5", name: "Yacouba Zongo", city: "Banfora", course: "Éducation financière", progress: 4, streak: 0 },
  ],
  appointments: [
    { id: "a1", requester_name: "Salif Compaoré", date: "2026-12-24", time: "10:00", type: "consultation", status: "demandé" },
    { id: "a2", requester_name: "Rasmata Ilboudo", date: "2026-12-24", time: "15:30", type: "entretien commercial", status: "demandé" },
    { id: "a3", requester_name: "Moussa Diallo", date: "2026-12-26", time: "09:00", type: "suivi pédagogique", status: "confirmé" },
  ],
  leads: [
    { id: "l1", name: "Entreprise FasoTech", interest: "Formation IA pour 12 salariés", status: "en négociation", value_fcfa: 1800000 },
    { id: "l2", name: "Aïcha Ouattara", interest: "Parcours entrepreneuriat", status: "nouveau", value_fcfa: 35000 },
    { id: "l3", name: "ONG Sahel Avenir", interest: "Conférence leadership", status: "contacté", value_fcfa: 950000 },
    { id: "l4", name: "Idrissa Bationo", interest: "Masterclass trading", status: "converti", value_fcfa: 60000 },
  ],
  reservations: [
    { id: "r1", participant_name: "Salif Compaoré", tier_name: "VIP", quantity: 2, amount_fcfa: 50000, status: "confirmée", code: "TKT-4F2A-9C1B" },
    { id: "r2", participant_name: "Aminata Traoré", tier_name: "Étudiant", quantity: 1, amount_fcfa: 5000, status: "confirmée", code: "TKT-7B3D-2E8A" },
    { id: "r3", participant_name: "Boukary Sawadogo", tier_name: "Prestige", quantity: 1, amount_fcfa: 50000, status: "utilisée", code: "TKT-1A9C-5D4F" },
  ],
  tasks: [
    { id: "t1", agent_name: "Responsable événementiel IA", title: "Conférence entrepreneuriat — 500 personnes", status: "à valider" },
    { id: "t2", agent_name: "Community manager IA", title: "Calendrier éditorial de janvier", status: "brouillon" },
  ],
  agents: [],
  nextEvent: { ...NEXT_EVENT, seats_taken: 368 },
  invoices: [],
  expenses: [
    { id: "x1", label: "Loyer salle de formation", category: "Locaux", amount_fcfa: 450000 },
    { id: "x2", label: "Publicité Facebook & Instagram", category: "Marketing", amount_fcfa: 320000 },
    { id: "x3", label: "Honoraires formateurs", category: "Pédagogie", amount_fcfa: 980000 },
  ],
};

export const DEMO_COLLABORATOR = {
  profile: { full_name: "Rasmané Ouédraogo", role: "Formateur · Informatique & IA", city: "Ouagadougou" },
  stats: { cohorts: 4, students: 128, sessions_today: 2, pending_grading: 14 },
  schedule: [
    { id: "s1", time: "08h00 — 10h00", title: "Promotion IA — Module 4", room: "Salle Sankara", students: 32 },
    { id: "s2", time: "14h00 — 16h00", title: "Atelier prompt engineering", room: "Salle Ouaga 2000", students: 18 },
    { id: "s3", time: "18h30 — 20h00", title: "Live : questions-réponses", room: "En ligne", students: 96 },
  ],
  tasks: [
    { id: "k1", title: "Corriger les quiz du module 3", due: "Aujourd'hui", status: "en cours" },
    { id: "k2", title: "Préparer les supports du module 5", due: "Demain", status: "à faire" },
    { id: "k3", title: "Appeler les 4 étudiants absents", due: "Cette semaine", status: "à faire" },
  ],
  cohorts: [
    { id: "co1", name: "Promotion IA — Novembre 2026", students: 32, attendance: 91 },
    { id: "co2", name: "Promotion Entrepreneuriat — Octobre 2026", students: 41, attendance: 84 },
    { id: "co3", name: "Promotion Informatique — Septembre 2026", students: 28, attendance: 88 },
    { id: "co4", name: "Soirée IA appliquée", students: 27, attendance: 76 },
  ],
};

export { COVER_AI, COVER_BUSINESS, COVER_FINANCE, EVENT_POSTER };