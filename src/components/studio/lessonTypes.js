import {
  Video,
  Youtube,
  Globe,
  Headphones,
  Mic,
  FileText,
  File,
  Presentation,
  Image as ImageIcon,
  Paperclip,
  Dumbbell,
  ListChecks,
  Briefcase,
  Radio,
} from "lucide-react";

// Types de leçons du studio pédagogique (clé = valeur stockée en base).
export const LESSON_TYPE_META = {
  video: { label: "Vidéo", icon: Video },
  youtube: { label: "YouTube", icon: Youtube },
  vimeo: { label: "Vimeo", icon: Globe },
  audio: { label: "Audio", icon: Headphones },
  podcast: { label: "Podcast", icon: Mic },
  texte: { label: "Texte enrichi", icon: FileText },
  pdf: { label: "PDF", icon: File },
  presentation: { label: "Présentation", icon: Presentation },
  image: { label: "Image", icon: ImageIcon },
  ressource: { label: "Ressource", icon: Paperclip },
  exercice: { label: "Exercice", icon: Dumbbell },
  quiz: { label: "Quiz", icon: ListChecks },
  etude_cas: { label: "Étude de cas", icon: Briefcase },
  live: { label: "Session en direct", icon: Radio },
};

export const LESSON_TYPE_OPTIONS = Object.entries(LESSON_TYPE_META).map(([value, meta]) => ({
  value,
  label: meta.label,
}));