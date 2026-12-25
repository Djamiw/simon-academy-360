import {
  Home,
  BookOpen,
  Sparkles,
  TrendingUp,
  Radio,
  Library,
  Ticket,
  LayoutDashboard,
  ScanLine,
  Clapperboard,
} from "lucide-react";

export const studentNav = () => [
  { label: "Mon accueil", icon: Home, to: "/accueil", exact: true, short: "Accueil" },
  { label: "Mes formations", icon: BookOpen, to: "/mes-formations", short: "Formations" },
  { label: "Vidéos bonus", icon: Clapperboard, to: "/videos", short: "Vidéos" },
  { label: "Mon mentor IA", icon: Sparkles, to: "/mentor", short: "Mentor" },
  { label: "Ma transformation", icon: TrendingUp, to: "/transformation", short: "Progrès" },
  { label: "Live Academy", icon: Radio, to: "/live", short: "Live" },
  { label: "Ma bibliothèque", icon: Library, to: "/bibliotheque" },
  { label: "Mes conférences", icon: Ticket, to: "/conferences" },
];

export const coachNav = () => [
  { label: "Pilotage", icon: LayoutDashboard, to: "/coach", exact: true, short: "Pilotage" },
  { label: "Studio pédagogique", icon: Clapperboard, to: "/studio", short: "Studio" },
  { label: "Contrôle des billets", icon: ScanLine, to: "/controle-billets", short: "Billets" },
  { label: "Mes collaborateurs IA", icon: Sparkles, to: "/agents", short: "Agents IA" },
  { label: "Formations", icon: BookOpen, to: "/formations", short: "Catalogue" },
  { label: "Conférences", icon: Ticket, to: "/conferences", short: "Événements" },
];