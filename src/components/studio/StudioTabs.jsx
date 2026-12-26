import { Link } from "@tanstack/react-router";
import {
  LayoutDashboard,
  BookOpen,
  PlusCircle,
  FolderOpen,
  ListChecks,
  Users,
  Award,
  Sparkles,
} from "lucide-react";

const TABS = [
  { to: "/studio", label: "Vue d'ensemble", icon: LayoutDashboard, exact: true },
  { to: "/studio/formations", label: "Mes formations", icon: BookOpen },
  { to: "/studio/formations/nouvelle", label: "Créer une formation", icon: PlusCircle },
  { to: "/studio/transformation-ia", label: "Transformation IA", icon: Sparkles },
  { to: "/studio/ressources", label: "Mes ressources", icon: FolderOpen },
  { to: "/studio/evaluations", label: "Exercices et évaluations", icon: ListChecks },
  { to: "/studio/suivi", label: "Suivi pédagogique", icon: Users },
  { to: "/studio/certificats", label: "Certificats", icon: Award },
];

export default function StudioTabs() {
  return (
    <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
      {TABS.map((t) => {
        const Icon = t.icon;
        return (
          <Link
            key={t.to}
            to={t.to}
            preload={false}
            activeOptions={{ exact: t.exact }}
            className="flex shrink-0 items-center gap-2 rounded-full border border-white/10 px-3.5 py-2 text-[12px] font-medium text-mist/60 transition-colors hover:border-gold/30 hover:text-ivory"
            activeProps={{ className: "border-gold/50 bg-gold/10 text-gold" }}
          >
            <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}