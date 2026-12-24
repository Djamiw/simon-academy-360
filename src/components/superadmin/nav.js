import {
  LayoutDashboard,
  Sparkles,
  BarChart3,
  Building2,
  PlusCircle,
  Users,
  UserCog,
  Repeat,
  Tags,
  Wallet,
  FileText,
  Receipt,
  TrendingUp,
  Cpu,
  Bot,
  Boxes,
  HardDrive,
  Plug,
  LifeBuoy,
  Bell,
  ScrollText,
  ShieldCheck,
  Settings,
} from "lucide-react";

// Menu principal du super administrateur. Chaque entrée active ouvre une page
// réelle ; les entrées non encore développées sont affichées désactivées avec
// la mention « Phase ultérieure » (jamais de lien mort).
export const SA_NAV = [
  {
    section: "Pilotage",
    items: [
      { label: "Vue d'ensemble", icon: LayoutDashboard, to: "/super-admin", exact: true },
      { label: "Assistant de direction IA", icon: Sparkles, to: "/super-admin/assistant" },
      { label: "Analyses et statistiques", icon: BarChart3, disabled: true },
    ],
  },
  {
    section: "Gestion des clients",
    items: [
      { label: "Mes académies", icon: Building2, to: "/super-admin/academies" },
      { label: "Créer une académie", icon: PlusCircle, to: "/super-admin/creer-academie" },
      { label: "Mes clients", icon: Users, disabled: true },
      { label: "Collaborateurs de la plateforme", icon: UserCog, disabled: true },
    ],
  },
  {
    section: "Commercial et finances",
    items: [
      { label: "Abonnements", icon: Repeat, to: "/super-admin/abonnements" },
      { label: "Offres et tarifs", icon: Tags, to: "/super-admin/offres" },
      { label: "Revenus et rentabilité", icon: Wallet, to: "/super-admin/finances" },
      { label: "Facturation", icon: FileText, disabled: true, note: "Inclus dans Revenus et rentabilité" },
      { label: "Dépenses", icon: Receipt, disabled: true, note: "Inclus dans Revenus et rentabilité" },
      { label: "Rentabilité par client", icon: TrendingUp, disabled: true, note: "Inclus dans Revenus et rentabilité" },
    ],
  },
  {
    section: "Technologie",
    items: [
      { label: "Consommation IA", icon: Cpu, to: "/super-admin/consommation-ia" },
      { label: "Gestion des agents IA", icon: Bot, disabled: true },
      { label: "Modules et fonctionnalités", icon: Boxes, disabled: true, note: "Gérés dans la fiche de chaque académie" },
      { label: "Stockage et ressources", icon: HardDrive, disabled: true },
      { label: "Intégrations", icon: Plug, disabled: true },
    ],
  },
  {
    section: "Administration",
    items: [
      { label: "Assistance et tickets", icon: LifeBuoy, disabled: true },
      { label: "Notifications", icon: Bell, disabled: true },
      { label: "Journal d'activité", icon: ScrollText, to: "/super-admin/journal" },
      { label: "Sécurité", icon: ShieldCheck, disabled: true },
      { label: "Paramètres généraux", icon: Settings, to: "/super-admin/parametres" },
    ],
  },
];