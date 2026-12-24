import { createFileRoute } from "@tanstack/react-router";
import { Bell, Clock, AlertTriangle, Cpu, LifeBuoy } from "lucide-react";
import { SaCard, SaEmpty, SaSectionTitle } from "@/components/superadmin/SaCard";

import { getNotificationsAdmin } from "@/lib/superAdminOps";

export const Route = createFileRoute("/super-admin/notifications")({
  loader: async () => getNotificationsAdmin(),
  head: () => ({ meta: [{ title: "Notifications — MentorIA" }] }),
  component: NotificationsPage,
});

const KIND_META = {
  trial: { icon: Clock, label: "Fin d'essai", tone: "text-[#FBBF24]" },
  renewal: { icon: Clock, label: "Renouvellement", tone: "text-[#60A5FA]" },
  unpaid: { icon: AlertTriangle, label: "Impayé", tone: "text-[#F87171]" },
  quota: { icon: Cpu, label: "Quota IA", tone: "text-[#FBBF24]" },
  ticket: { icon: LifeBuoy, label: "Assistance", tone: "text-[#A78BFA]" },
};

function NotificationsPage() {
  const { alerts, settings } = Route.useLoaderData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-[24px] font-semibold tracking-tight">Notifications</h1>
        <p className="mt-1 text-[13px] text-[var(--sa-muted)]">
          Alertes calculées à partir des données réelles : échéances proches, impayés, quotas IA dépassant les seuils et
          tickets en attente. Aucun e-mail n'est envoyé automatiquement.
        </p>
      </div>

      <SaCard>
        <SaSectionTitle title="Préférences d'alertes" subtitle="Réglables dans Paramètres généraux" />
        <div className="grid gap-2 text-[12px] sm:grid-cols-3">
          <p>E-mail de notification : <span className="font-semibold">{settings?.notify_email ? "activé" : "désactivé"}</span></p>
          <p>Alerte de quota : <span className="font-semibold">{settings?.notify_quota ? "activée" : "désactivée"}</span></p>
          <p>Alerte de ticket : <span className="font-semibold">{settings?.notify_tickets ? "activée" : "désactivée"}</span></p>
        </div>
        <p className="mt-2 text-[11px] text-[var(--sa-muted)]">
          Seuils de quota configurés : {(settings?.alert_thresholds ?? [70, 90, 100]).join(" %, ")} %.
        </p>
      </SaCard>

      {alerts.length === 0 ? (
        <SaEmpty title="Aucune alerte en cours" hint="Rien ne nécessite votre attention pour le moment." />
      ) : (
        <SaCard className="!p-0">
          <div className="divide-y divide-[var(--sa-border)]">
            {alerts.map((a) => {
              const meta = KIND_META[a.kind] ?? { icon: Bell, label: "Alerte", tone: "text-[var(--sa-muted)]" };
              const Icon = meta.icon;
              return (
                <div key={a.id} className="flex items-start gap-3 px-4 py-3.5">
                  <span className={`mt-0.5 ${meta.tone}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-medium">{a.title}</p>
                    <p className="mt-0.5 text-[11.5px] text-[var(--sa-muted)]">{a.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </SaCard>
      )}
    </div>
  );
}