import { useState } from "react";
import { createFileRoute, getRouteApi, Link } from "@tanstack/react-router";
import { ArrowLeft, Settings2, Eye, Users, TrendingUp, Award, Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { getStudioCourse } from "@/lib/studio";
import { downloadProgramPdf, programFromCourse } from "@/lib/programPdf";
import ProgramEditor from "@/components/studio/ProgramEditor";
import { Image } from "@/components/ui/image";
import { cn } from "@/lib/utils";
import { fcfa } from "@/lib/format";

export const Route = createFileRoute("/_authed/studio/formations/$courseId")({
  loader: async ({ params }) => getStudioCourse({ data: { courseId: params.courseId } }),
  component: CourseEditor,
  head: () => ({ meta: [{ title: "Éditeur de programme — Studio pédagogique" }] }),
});

const BADGE = {
  brouillon: "bg-white/10 text-mist/70",
  publiée: "bg-emerald-400/15 text-emerald-300",
  archivée: "bg-red-400/10 text-red-300",
};

const studioApi = getRouteApi("/studio");

function CourseEditor() {
  const { course, modules, lessons, resources, stats } = Route.useLoaderData();
  const studio = studioApi.useLoaderData();
  const status = course.published ? "publiée" : course.status ?? "brouillon";
  const [exporting, setExporting] = useState(false);

  const handleExportPdf = async () => {
    setExporting(true);
    try {
      await downloadProgramPdf({
        program: programFromCourse({ course, modules, lessons }),
        academyName: studio?.academy?.name ?? "",
        draft: status !== "publiée",
      });
    } catch (e) {
      toast.error(e?.message ?? "Export PDF impossible");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div>
      <Link
        to="/studio/formations"
        preload={false}
        className="inline-flex items-center gap-1.5 text-[11.5px] text-mist/45 hover:text-ivory"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Mes formations
      </Link>

      <div className="mt-3 flex flex-col gap-4 rounded-2xl border border-white/10 bg-forest-900/50 p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-xl bg-forest-950 sm:h-20 sm:w-32">
          {course.cover_url ? (
            <Image src={course.cover_url} alt="" className="h-full w-full" />
          ) : (
            <span className="flex h-full items-center justify-center text-[10px] text-mist/30">Sans couverture</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={cn("rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider", BADGE[status])}>
              {status}
            </span>
            <span className="text-[10.5px] text-mist/40">{course.category || "Sans catégorie"}</span>
            <span className="text-[10.5px] text-gold">{course.is_free ? "Gratuite" : fcfa(course.price_fcfa)}</span>
          </div>
          <h2 className="mt-1 font-display text-[clamp(1.2rem,2.4vw,1.6rem)] leading-tight text-ivory">
            {course.title}
          </h2>
          {course.subtitle && <p className="mt-0.5 truncate text-[12px] text-mist/50">{course.subtitle}</p>}
          <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-mist/50">
            <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {stats.enrollments} inscrit(s)</span>
            <span className="flex items-center gap-1"><TrendingUp className="h-3 w-3" /> {stats.avg_progress} % progression</span>
            <span className="flex items-center gap-1"><Award className="h-3 w-3" /> {stats.completed} terminée(s)</span>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            onClick={handleExportPdf}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-2 text-[11.5px] text-ivory transition-colors hover:border-gold/40 disabled:opacity-50"
          >
            {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            {exporting ? "Export…" : "Exporter en PDF"}
          </button>
          <Link
            to="/studio/formations/$courseId/parametres"
            params={{ courseId: course.id }}
            preload={false}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-2 text-[11.5px] text-ivory"
          >
            <Settings2 className="h-3.5 w-3.5" /> Paramètres & publication
          </Link>
          <Link
            to="/studio/formations/$courseId/apercu"
            params={{ courseId: course.id }}
            preload={false}
            className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 px-3.5 py-2 text-[11.5px] text-gold"
          >
            <Eye className="h-3.5 w-3.5" /> Prévisualiser
          </Link>
        </div>
      </div>

      <div className="mt-4">
        <ProgramEditor
          courseId={course.id}
          modules={modules}
          lessons={lessons}
          resources={resources}
        />
      </div>
    </div>
  );
}