import { createFileRoute } from "@tanstack/react-router";
import { ShieldCheck, KeyRound, Users } from "lucide-react";
import { SaCard, SaEmpty, SaSectionTitle } from "@/components/superadmin/SaCard";
import { getSecurityAdmin } from "@/lib/superAdminOps";
import { shortDate } from "@/lib/format";

export const Route = createFileRoute("/super-admin/securite")({
  loader: async () => getSecurityAdmin(),
  head: () => ({ meta: [{ title: "Sécurité — MentorIA" }] }),
  component: SecurityPage,
});

function SecurityPage() {
  const { ownerEmail, admins, logs } = Route.useLoaderData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-[24px] font-semibold tracking-tight">Sécurité</h1>
        <p className="mt-1 text-[13px] text-[var(--sa-muted)]">
          Accès à la super administration : rôle plateforme « admin » et e-mail propriétaire enregistré, vérifiés côté
          serveur. Le rôle de responsable d'académie n'ouvre jamais cet espace.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SaCard>
          <SaSectionTitle title="Propriétaire de la plateforme" subtitle="Seul compte autorisé à ouvrir MentorIA" />
          <p className="flex items-center gap-2 text-[13px] font-medium">
            <KeyRound className="h-4 w-4 text-[var(--sa-primary-soft)]" />
            {ownerEmail || "Non configuré"}
          </p>
          <p className="mt-2 text-[11.5px] text-[var(--sa-muted)]">
            La modification de l'e-mail propriétaire se fait dans les paramètres de la plateforme (réservée au
            propriétaire actuel).
          </p>
        </SaCard>

        <SaCard>
          <SaSectionTitle title="Administrateurs de l'application" subtitle="Comptes ayant le rôle plateforme « admin »" />
          {admins.length === 0 ? (
            <p className="text-[12px] text-[var(--sa-muted)]">Aucun compte.</p>
          ) : (
            <ul className="space-y-2">
              {admins.map((u) => (
                <li key={u.id} className="flex items-center gap-2 text-[12.5px]">
                  <Users className="h-3.5 w-3.5 text-[var(--sa-muted)]" />
                  <span className="font-medium">{u.email}</span>
                  {u.email?.toLowerCase() === String(ownerEmail).toLowerCase() && (
                    <span className="rounded-full bg-[var(--sa-primary)]/15 px-2 py-0.5 text-[10px] font-semibold text-[var(--sa-primary-soft)]">
                      propriétaire
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-[11px] text-[var(--sa-muted)]">
            Seul l'e-mail propriétaire ouvre l'espace MentorIA ; les autres administrateurs en sont exclus.
          </p>
        </SaCard>
      </div>

      <SaCard>
        <SaSectionTitle title="Événements de sécurité" subtitle="Accès et changements sensibles" />
        {logs.length === 0 ? (
          <SaEmpty title="Aucun événement de sécurité" hint="Les actions sensibles apparaîtront ici." />
        ) : (
          <ul className="divide-y divide-[var(--sa-border)]">
            {logs.map((l) => (
              <li key={l.id} className="flex items-start gap-3 py-2.5 text-[12px]">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--sa-muted)]" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{l.action}</p>
                  <p className="text-[11px] text-[var(--sa-muted)]">
                    {shortDate(l.date)} · {l.actor_email || "—"}
                    {l.details ? ` · ${l.details}` : ""}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SaCard>
    </div>
  );
}