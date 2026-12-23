export const DIAGNOSTIC_QUESTIONS = [
  {
    id: "q1",
    question: "Quel est votre plus grand frein aujourd'hui ?",
    options: [
      { label: "Je n'ai pas d'idée claire de projet", tags: ["entrepreneuriat", "decouverte"] },
      { label: "Je manque de compétences techniques", tags: ["tech", "productivite"] },
      { label: "Je gère mal mon argent", tags: ["finance"] },
      { label: "Je n'ose pas prendre la parole", tags: ["leadership", "communication"] },
    ],
  },
  {
    id: "q2",
    question: "Dans cinq ans, vous vous voyez…",
    options: [
      { label: "À la tête de ma propre entreprise", tags: ["entrepreneuriat"] },
      { label: "Manager une équipe qui compte", tags: ["leadership", "management"] },
      { label: "Financièrement libre et serein", tags: ["finance", "investissement"] },
      { label: "Expert reconnu dans un métier technique", tags: ["tech"] },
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
      { label: "Créer et vendre une offre", tags: ["entrepreneuriat", "marketing"] },
      { label: "Les outils numériques et l'IA", tags: ["tech"] },
      { label: "Les finances et l'investissement", tags: ["finance", "investissement"] },
      { label: "Le développement personnel et l'influence", tags: ["leadership", "communication"] },
    ],
  },
  {
    id: "q5",
    question: "Comment apprenez-vous le mieux ?",
    options: [
      { label: "En regardant des vidéos courtes", tags: ["video"] },
      { label: "En lisant et en prenant des notes", tags: ["lecture"] },
      { label: "En pratiquant avec des exercices", tags: ["pratique"] },
      { label: "En échangeant avec d'autres", tags: ["communauté"] },
    ],
  },
];

const REASONS = {
  entrepreneuriat:
    "Vos réponses montrent une envie d'indépendance : ce parcours transforme votre intuition en offre vendable, avec un premier client dès les premières semaines.",
  finance:
    "Vous avez identifié l'argent comme point de blocage : ce parcours remet de l'ordre dans votre budget puis construit une première stratégie d'épargne et d'investissement.",
  tech: "Votre curiosité technique est un vrai atout : ce parcours vous rend opérationnel sur les outils numériques et l'IA, très recherchés sur le marché local.",
  leadership:
    "Votre potentiel d'influence ressort clairement : ce parcours travaille la posture, la parole et la décision pour que les autres vous suivent naturellement.",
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
    const base = REASONS[bestTag] ?? REASONS.entrepreneuriat;
    const prefix = index === 0 ? "Recommandé en priorité" : index === 1 ? "Très complémentaire" : "À explorer";
    return { ...path, reason: base, label: prefix };
  });
}