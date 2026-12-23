import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import CoachDashboard from "@/components/coach/CoachDashboard";
import { getCoachDashboard } from "@/lib/coachSpace";
import { askCoachAssistant } from "@/lib/studentSpace";
import { fcfa } from "@/lib/format";

export const Route = createFileRoute("/_authed/coach")({
  loader: async () => getCoachDashboard(),
  component: CoachSpace,
  head: () => ({ meta: [{ title: "Pilotage — Simon Academy 360°" }] }),
});

function CoachSpace() {
  const data = Route.useLoaderData();
  const ask = useServerFn(askCoachAssistant);

  const metrics = [
    `Étudiants inscrits : ${data.stats.students_total}`,
    `Étudiants actifs : ${data.stats.students_active}`,
    `Nouvelles inscriptions ce mois : ${data.stats.new_signups}`,
    `Revenus du mois : ${fcfa(data.stats.revenue_month)}`,
    `Paiements en attente : ${fcfa(data.stats.pending_payments)}`,
    `Dépenses du mois : ${fcfa(data.stats.expenses_month)}`,
    `Participants prochaine conférence : ${data.stats.event_participants}`,
    `Étudiants à accompagner : ${data.stats.students_needing_help}`,
    `Demandes de rendez-vous : ${data.stats.appointment_requests}`,
    `Taux de complétion moyen : ${data.stats.completion_rate} %`,
    `Formations les plus suivies : ${data.topCourses.map((c) => `${c.title} (${c.étudiants})`).join(", ")}`,
    `Revenus mensuels : ${data.revenueSeries.map((r) => `${r.mois} ${fcfa(r.revenus)}`).join(", ")}`,
  ].join("\n");

  return (
    <CoachDashboard
      data={data}
      metrics={metrics}
      onAsk={async (question) => {
        const res = await ask({ data: { question, metrics } });
        return res.reply;
      }}
    />
  );
}