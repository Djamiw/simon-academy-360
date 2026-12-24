import { createFileRoute } from "@tanstack/react-router";
import CheckInPanel from "@/components/coach/CheckInPanel";
import { getCheckInOverview } from "@/lib/coachSpace";

export const Route = createFileRoute("/_authed/controle-billets")({
  loader: async () => getCheckInOverview(),
  component: CheckInPage,
  head: () => ({ meta: [{ title: "Contrôle des billets — Simon Academy 360°" }] }),
});

function CheckInPage() {
  const data = Route.useLoaderData();
  return <CheckInPanel events={data.events} stats={data.stats} recent={data.recent} />;
}