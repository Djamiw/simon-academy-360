export const DIAGNOSTIC_QUESTIONS = [
  {
    id: "q1",
    question: "Qu'est-ce qui vous bloque le plus aujourd'hui ?",
    options: [
      { label: "Je manque de discipline dans mes lectures et mes habitudes", tags: ["discipline", "auto-éducation"] },
      { label: "Je doute de moi et de mon potentiel", tags: ["mindset", "transformation"] },
      { label: "J'ai du mal à attirer l'abondance dans ma vie", tags: ["abondance", "mindset"] },
      { label: "Je veux inspirer et prendre la parole", tags: ["leadership", "communication"] },
    ],
  },
  {
    id: "q2",
    question: "Dans cinq ans, vous vous voyez…",
    options: [
      { label: "Un lecteur discipliné qui se forme par lui-même", tags: ["auto-éducation", "lecture", "discipline"] },
      { label: "Une personne transformée, maître de sa vie", tags: ["transformation", "mindset"] },
      { label: "Un leader qui inspire son entourage", tags: ["leadership"] },
      { label: "Une personne prospère, en abondance", tags: ["abondance"] },
    ],
  },
  {
    id: "q3",
    question: "Combien de temps pouvez-vous consacrer chaque jour ?",
    options: [
      { label: "10 à 20 minutes", tags: ["court"] },
      { label: "30 à 45 minutes", tags: ["moyen"] },
      { label: "1 heure ou plus", tags: ["long"] },
      { label: "Surtout le week-end", tags: ["weekend"] },
    ],
  },
  {
    id: "q4",
    question: "Quel sujet vous attire le plus ?",
    options: [
      { label: "L'auto-éducation et la lecture", tags: ["auto-éducation", "lecture"] },
      { label: "La métaphysique et la spiritualité", tags: ["mindset", "abondance"] },
      { label: "La transformation personnelle", tags: ["transformation"] },
      { label: "Le leadership et l'influence", tags: ["leadership", "communication"] },
    ],
  },
  {
    id: "q5",
    question: "Comment apprenez-vous le mieux ?",
    options: [
      { label: "En lisant et en prenant des notes", tags: ["lecture"] },
      { label: "En regardant des vidéos", tags: ["video"] },
      { label: "En pratiquant avec des exercices", tags: ["pratique"] },
      { label: "En échangeant avec d'autres", tags: ["communauté"] },
    ],
  },
];

const REASONS = {
  "auto-éducation":
    "Vos réponses montrent une soif d'apprendre par vous-même : ce parcours est le socle du Coach Simon Ouédraogo, de la lecture à l'action.",
  lecture:
    "Vous apprenez en lisant : ce parcours fait de votre lecture le point de départ d'une action concrète.",
  discipline:
    "Votre priorité est la discipline : ce parcours installe des habitudes solides, jour après jour.",
  transformation:
    "Vos réponses montrent une envie de changer radicalement de trajectoire : ce parcours reprend les blocages un par un, étape par étape.",
  mindset:
    "Votre potentiel se joue dans votre esprit : ce parcours travaille la pensée, les croyances et la maîtrise de soi.",
  abondance:
    "Vous voulez attirer l'abondance dans votre vie : ce parcours travaille la loi d'attraction et la prospérité.",
  leadership:
    "Votre potentiel d'influence ressort clairement : ce parcours travaille la posture, la parole et la décision pour que les autres vous suivent naturellement.",
  communication:
    "Vous voulez mieux transmettre : ce parcours renforce votre voix et votre présence.",
  default: "Vos réponses orientent vers ce parcours du Coach Simon Ouédraogo.",
};

export function scoreDiagnostic(answers) {
  const scores = {};
  Object.values(answers).forEach((tags = []) => {
    tags.forEach((t) => {
      scores[t] = (scores[t] ?? 0) + 1;
    });
  });
  return scores;
}

export function recommendPaths(answers, paths) {
  const scores = scoreDiagnostic(answers);
  const ranked = paths
    .map((path) => {
      const tags = path.match_tags ?? [];
      const score = tags.reduce((sum, t) => sum + (scores[t] ?? 0), 0);
      return { ...path, score };
    })
    .sort((a, b) => b.score - a.score);

  return ranked.slice(0, 3).map((path, index) => {
    const bestTag = (path.match_tags ?? []).sort((a, b) => (scores[b] ?? 0) - (scores[a] ?? 0))[0];
    const base = REASONS[bestTag] ?? REASONS.default;
    const prefix = index === 0 ? "Recommandé en priorité" : index === 1 ? "Très complémentaire" : "À explorer";
    return { ...path, reason: base, label: prefix };
  });
}