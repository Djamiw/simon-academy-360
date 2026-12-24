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

// Menu principal du super administrateur. Chaque entrée ouvre une page réelle.
export const SA_NAV = [
  {
    section: "Pilotage",
    items: [
      { label: "Vue d'ensemble", icon: LayoutDashboard, to: "/super-admin", exact: true },
      { label: "Assistant de direction IA", icon: Sparkles, to: "/super-admin/assistant" },
      { label: "Analyses et statistiques", icon: BarChart3, to: "/super-admin/analyses" },
    ],
  },
  {
    section: "Gestion des clients",
    items: [
      { label: "Mes académies", icon: Building2, to: "/super-admin/academies" },
      { label: "Créer une académie", icon: PlusCircle, to: "/super-admin/creer-academie" },
      { label: "Mes clients", icon: Users, to: "/super-admin/clients" },
      { label: "Collaborateurs de la plateforme", icon: UserCog, to: "/super-admin/collaborateurs" },
    ],
  },
  {
    section: "Commercial et finances",
    items: [
      { label: "Abonnements", icon: Repeat, to: "/super-admin/abonnements" },
      { label: "Offres et tarifs", icon: Tags, to: "/super-admin/offres" },
      { label: "Facturation", icon: FileText, to: "/super-admin/facturation" },
      { label: "Revenus et rentabilité", icon: Wallet, to: "/super-admin/finances" },
      { label: "Dépenses", icon: Receipt, to: "/super-admin/depenses" },
      { label: "Rentabilité par client", icon: TrendingUp, to: "/super-admin/rentabilite" },
    ],
  },
  {
    section: "Technologie",
    items: [
      { label: "Consommation IA", icon: Cpu, to: "/super-admin/consommation-ia" },
      { label: "Gestion des agents IA", icon: Bot, to: "/super-admin/agents-ia" },
      { label: "Modules et fonctionnalités", icon: Boxes, to: "/super-admin/modules" },
      { label: "Stockage et ressources", icon: HardDrive, to: "/super-admin/stockage" },
      { label: "Intégrations", icon: Plug, to: "/super-admin/integrations" },
    ],
  },
  {
    section: "Administration",
    items: [
      { label: "Assistance et tickets", icon: LifeBuoy, to: "/super-admin/tickets" },
      { label: "Notifications", icon: Bell, to: "/super-admin/notifications" },
      { label: "Journal d'activité", icon: ScrollText, to: "/super-admin/journal" },
      { label: "Sécurité", icon: ShieldCheck, to: "/super-admin/securite" },
      { label: "Paramètres généraux", icon: Settings, to: "/super-admin/parametres" },
    ],
  },
];