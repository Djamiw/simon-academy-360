// Génère le PDF d'un programme de formation (brouillon) côté navigateur, via jsPDF.
// Utilisé par l'espace de transformation IA et l'éditeur de formation du Studio.

const LESSON_TYPE_LABELS = {
  video: "Vidéo",
  youtube: "Vidéo",
  vimeo: "Vidéo",
  audio: "Audio",
  podcast: "Audio",
  texte: "Texte",
  pdf: "Document",
  presentation: "Présentation",
  image: "Image",
  ressource: "Ressource",
  exercice: "Exercice",
  quiz: "Quiz",
  etude_cas: "Étude de cas",
  live: "Live",
};

const QUIZ_TYPE_LABELS = {
  qcm: "Choix multiples",
  unique: "Réponse unique",
  vrai_faux: "Vrai ou faux",
  ouvert: "Réponse ouverte",
};

// Retire le balisage Markdown pour un rendu texte propre dans le PDF.
function plain(md) {
  return String(md ?? "")
    .replace(/\r/g, "")
    .replace(/```[a-z]*\n?/gi, "")
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^>\s?/gm, "")
    .replace(/[ \t]+\n/g, "\n")
    .trim();
}

// Construit la structure attendue par downloadProgramPdf à partir d'un cours du Studio.
export function programFromCourse({ course, modules = [], lessons = [] }) {
  const sortedModules = [...modules].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  const sortedLessons = [...lessons].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  return {
    title: course?.title || "Programme de formation",
    description: course?.description || course?.long_description || "",
    objectives: course?.objectives ?? [],
    prerequisites: course?.prerequisites ?? [],
    skills: course?.skills ?? [],
    duration: course?.estimated_duration || "",
    evaluation: course?.certificate_conditions || "",
    modules: sortedModules.map((m) => ({
      title: m.title || "",
      description: m.description || "",
      objectives: [],
      lessons: sortedLessons
        .filter((l) => l.module_id === m.id)
        .map((l) => ({
          title: l.title || "Leçon",
          objective: "",
          lesson_type: l.lesson_type,
          duration_min: l.duration_min,
          key_points: [],
          content: l.content || "",
          sources: l.resources ?? [],
          quiz: l.quiz,
        })),
    })),
  };
}

export async function downloadProgramPdf({ program, academyName = "", draft = true }) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210;
  const H = 297;
  const M = 18;
  const CW = W - M * 2;
  const BOTTOM = H - 20;
  const INK = [18, 32, 27];
  const MUTED = [112, 124, 118];
  const GOLD = [163, 122, 52];
  const GREEN = [22, 101, 52];
  const RULE = [220, 212, 196];
  let y = M;

  const newPage = () => {
    doc.addPage();
    y = M;
  };
  const need = (h) => {
    if (y + h > BOTTOM) newPage();
  };

  const paragraph = (value, opts = {}) => {
    const { size = 9.5, font = "helvetica", style = "normal", color = INK, gap = 1.4, indent = 0, lead = 1.42 } = opts;
    const text = String(value ?? "").trim();
    if (!text) return;
    doc.setFont(font, style);
    doc.setFontSize(size);
    const lh = size * 0.3528 * lead;
    const lines = doc.splitTextToSize(text, CW - indent);
    doc.setTextColor(color[0], color[1], color[2]);
    lines.forEach((line) => {
      need(lh);
      doc.text(line, M + indent, y + lh * 0.8);
      y += lh;
    });
    y += gap;
  };

  const bullet = (text, opts = {}) => {
    const { size = 9.5, color = INK, style = "normal" } = opts;
    const value = String(text ?? "").trim();
    if (!value) return;
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    const lh = size * 0.3528 * 1.42;
    const lines = doc.splitTextToSize(value, CW - 5);
    doc.setTextColor(color[0], color[1], color[2]);
    lines.forEach((line, i) => {
      need(lh);
      if (i === 0) doc.text("•", M, y + lh * 0.8);
      doc.text(line, M + 5, y + lh * 0.8);
      y += lh;
    });
    y += 0.8;
  };

  const bullets = (items, opts = {}) => {
    const list = (items || []).map((s) => String(s ?? "").trim()).filter(Boolean);
    if (!list.length) return;
    list.forEach((item) => bullet(item, opts));
    y += 0.8;
  };

  // Rend un contenu Markdown ligne par ligne (titres, puces, paragraphes).
  const body = (md, opts = {}) => {
    const cleaned = plain(md);
    if (!cleaned) return;
    cleaned.split("\n").forEach((line) => {
      const t = line.trim();
      if (!t) {
        y += 1.4;
        return;
      }
      if (t.startsWith("• ")) bullet(t.slice(2), opts);
      else paragraph(t, { ...opts, gap: 1 });
    });
    y += 1;
  };

  const rule = (color = RULE, weight = 0.25, gapAfter = 3) => {
    need(4);
    doc.setDrawColor(color[0], color[1], color[2]);
    doc.setLineWidth(weight);
    doc.line(M, y, W - M, y);
    y += gapAfter;
  };

  const sectionTitle = (text, { size = 12.5, gapBefore = 4, gapAfter = 1.5 } = {}) => {
    y += gapBefore;
    need(size * 0.6 + 6);
    paragraph(text, { size, font: "times", style: "bold", gap: gapAfter, lead: 1.25 });
  };

  const renderQuiz = (quiz) => {
    const questions = Array.isArray(quiz?.questions) ? quiz.questions : [];
    if (!questions.length) return;
    y += 1;
    paragraph(
      `Évaluation — ${questions.length} question(s) · réussite à ${quiz.passing_score ?? 70} % · ${quiz.attempts ?? 2} tentative(s)`,
      { size: 8.5, style: "bold", color: GOLD, gap: 1 }
    );
    questions.forEach((q, i) => {
      y += 0.8;
      need(10);
      paragraph(`${i + 1}. ${q.prompt || ""}`, { size: 9, style: "bold", gap: 0.4 });
      if (QUIZ_TYPE_LABELS[q.type] && q.type !== "unique") {
        paragraph(QUIZ_TYPE_LABELS[q.type] + (q.type === "qcm" ? " (plusieurs réponses possibles)" : ""), {
          size: 8,
          style: "italic",
          color: MUTED,
          indent: 5,
          gap: 0.3,
        });
      }
      if (q.type === "ouvert") {
        paragraph("Réponse ouverte — correction par le coach.", {
          size: 8.5,
          style: "italic",
          color: MUTED,
          indent: 5,
          gap: 0.4,
        });
      } else {
        const options = Array.isArray(q.options) ? q.options : [];
        const correct = Array.isArray(q.correct) ? q.correct : q.correct ? [q.correct] : [];
        options.forEach((opt, oi) => {
          const letter = String.fromCharCode(97 + oi);
          const isCorrect = correct.includes(opt);
          const label = opt === "vrai" ? "Vrai" : opt === "faux" ? "Faux" : opt;
          paragraph(`${letter}) ${label}${isCorrect ? "  ✓" : ""}`, {
            size: 8.8,
            indent: 5,
            gap: 0.2,
            style: isCorrect ? "bold" : "normal",
            color: isCorrect ? GREEN : INK,
          });
        });
      }
      if (q.explanation) {
        paragraph(`Explication : ${q.explanation}`, { size: 8.3, style: "italic", color: MUTED, indent: 5, gap: 0.4 });
      }
      if (q.reference) {
        paragraph(`Référence : ${q.reference}`, { size: 8, style: "italic", color: MUTED, indent: 5, gap: 0.4 });
      }
    });
  };

  // ── En-tête du document ───────────────────────────────────────────────
  doc.setFillColor(GOLD[0], GOLD[1], GOLD[2]);
  doc.rect(0, 0, W, 3.2, "F");
  y = M + 2;

  paragraph(academyName ? `${academyName} · Studio pédagogique` : "Studio pédagogique", {
    size: 8.5,
    style: "bold",
    color: GOLD,
    gap: draft ? 1 : 2.5,
  });
  if (draft) {
    paragraph("BROUILLON — document de travail", { size: 8, style: "bold", color: MUTED, gap: 2.5 });
  }

  paragraph(program?.title || "Programme de formation", {
    size: 23,
    font: "times",
    style: "bold",
    gap: 2.5,
    lead: 1.2,
  });

  if (program?.description) {
    paragraph(program.description, { size: 10, gap: 2 });
  }

  const totalLessons = (program?.modules ?? []).reduce((s, m) => s + (m.lessons?.length ?? 0), 0);
  const metaBits = [
    program?.duration ? `Durée estimée : ${program.duration}` : "",
    `${program?.modules?.length ?? 0} module(s)`,
    `${totalLessons} leçon(s)`,
  ].filter(Boolean);
  if (metaBits.length) {
    paragraph(metaBits.join("  ·  "), { size: 8.8, style: "bold", color: MUTED, gap: 1.5 });
  }
  if (program?.evaluation) {
    paragraph(`Évaluation : ${program.evaluation}`, { size: 9, color: MUTED, gap: 2 });
  }

  rule(GOLD, 0.4, 4);

  if ((program?.objectives ?? []).length) {
    sectionTitle("Objectifs pédagogiques", { gapBefore: 0 });
    bullets(program.objectives, { size: 9.5 });
  }
  if ((program?.prerequisites ?? []).length) {
    sectionTitle("Prérequis");
    bullets(program.prerequisites, { size: 9.5 });
  }
  if ((program?.skills ?? []).length) {
    sectionTitle("Compétences visées");
    bullets(program.skills, { size: 9.5 });
  }

  // ── Modules et leçons ─────────────────────────────────────────────────
  (program?.modules ?? []).forEach((module, mi) => {
    y += 3;
    need(26);
    rule(RULE, 0.25, 3);
    paragraph(`Module ${mi + 1} — ${module.title || ""}`, {
      size: 14,
      font: "times",
      style: "bold",
      gap: 1.5,
      lead: 1.25,
    });
    if (module.description) {
      paragraph(module.description, { size: 9.3, style: "italic", color: MUTED, gap: 1.2 });
    }
    if ((module.objectives ?? []).length) bullets(module.objectives, { size: 9 });

    (module.lessons ?? []).forEach((lesson, li) => {
      y += 1.5;
      need(16);
      const meta = [
        LESSON_TYPE_LABELS[lesson.lesson_type] || lesson.lesson_type || "Leçon",
        lesson.duration_min ? `${lesson.duration_min} min` : "",
      ]
        .filter(Boolean)
        .join(" · ");
      paragraph(`${mi + 1}.${li + 1}  ${lesson.title || "Leçon"}`, { size: 10.5, style: "bold", gap: 0.5 });
      paragraph(meta, { size: 8, style: "bold", color: GOLD, gap: 0.8 });
      if (lesson.objective) {
        paragraph(`Objectif : ${lesson.objective}`, { size: 8.8, style: "italic", color: MUTED, gap: 0.8 });
      }
      if ((lesson.key_points ?? []).length) bullets(lesson.key_points, { size: 9 });
      if (lesson.content) body(lesson.content, { size: 9.3 });
      if (lesson.exercise && (lesson.exercise.title || lesson.exercise.instructions)) {
        paragraph(`Exercice — ${lesson.exercise.title || "Mise en pratique"}`, {
          size: 9.2,
          style: "bold",
          color: GOLD,
          gap: 0.5,
        });
        if (lesson.exercise.instructions) body(lesson.exercise.instructions, { size: 9.2 });
      }
      if ((lesson.reflection_questions ?? []).length) {
        paragraph("Questions de réflexion", { size: 9.2, style: "bold", color: GOLD, gap: 0.5 });
        bullets(lesson.reflection_questions, { size: 9 });
      }
      if ((lesson.ai_added_examples ?? []).length) {
        paragraph("Exemples ajoutés par l'IA (à valider par le coach)", {
          size: 9.2,
          style: "bold",
          color: GOLD,
          gap: 0.5,
        });
        bullets(
          lesson.ai_added_examples.map((e) =>
            String(e).startsWith("[Ajout IA]") ? e : `[Ajout IA] ${e}`
          ),
          { size: 9 }
        );
      }
      if ((lesson.sources ?? []).length) {
        paragraph("Références aux sources", { size: 8.5, style: "bold", color: MUTED, gap: 0.4 });
        bullets(lesson.sources, { size: 8.3, color: MUTED });
      }
      if (lesson.quiz) renderQuiz(lesson.quiz);
    });
  });

  // ── Pied de page ──────────────────────────────────────────────────────
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p += 1) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.8);
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
    doc.text(academyName || "Studio pédagogique", M, H - 10);
    doc.text(`${draft ? "Brouillon — " : ""}page ${p} / ${pages}`, W - M, H - 10, { align: "right" });
  }

  const slug =
    String(program?.title || "programme")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "programme";
  doc.save(`${draft ? "brouillon" : "programme"}-${slug}.pdf`);
}