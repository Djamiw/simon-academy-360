import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { requireSignedIn } from "@/components/auth/AuthGate";

export const Route = createFileRoute("/super-admin_/acces-refuse")({
  ssr: false,
  beforeLoad: requireSignedIn,
  head: () => ({ meta: [{ title: "Accès réservé — MentorIA" }] }),
  component: AccessDenied,
});

function AccessDenied() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0B1020] px-5 text-white">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111827] p-8 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/15 text-red-400">
          <ShieldAlert className="h-6 w-6" />
        </span>
        <h1 className="mt-5 font-heading text-[22px] font-semibold">Accès réservé</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-slate-400">
          Cet espace est exclusivement réservé au propriétaire autorisé de la plateforme.
          Votre compte ne dispose pas de cet accès.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-[12.5px] font-medium text-white hover:border-white/20"
        >
          <ArrowLeft className="h-4 w-4" /> Retour à l'accueil
        </Link>
      </div>
    </div>
  );
}