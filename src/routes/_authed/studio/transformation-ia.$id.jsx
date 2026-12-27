import { useState } from "react";
import { createFileRoute, getRouteApi, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  ArrowLeft,
  BookOpen,
  Download,
  ExternalLink,
  FilePlus,
  FileText,
  ListTree,
  Loader2,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import { getStudioCourse } from "@/lib/studio";
import { downloadProgramPdf, programFromCourse } from "@/lib/programPdf";
import {
  analyzeTransformation,
  chatWithEngineer,
  createDraftCourse,
  extractTransformation,
  generateAllLessons,
  generateLesson,
  generateModuleLessons,
  generateProposal,
  generateQuiz,
  getTransformation,
  restoreVersion,
  saveProposal,
  validateProposal,
} from "@/lib/transformation";
import {
  attachTranscript,
  saveTranscript,
  transcribeTransformation,
} from "@/lib/transformationMedia";
import StatusBadge from "@/components/studio/transformation/StatusBadge";
import SourceColumn from "@/components/studio/transformation/SourceColumn";
import AnalysisPanel from "@/components/studio/transformation/AnalysisPanel";
import ParamsPanel from "@/components/studio/transformation/ParamsPanel";
import ProposalPanel from "@/components/studio/transformation/ProposalPanel";
import LessonsPanel from "@/components/studio/transformation/LessonsPanel";
import ChatPanel from "@/components/studio/transformation/ChatPanel";
import VersionsPanel from "@/components/studio/transformation/VersionsPanel";
import { SOURCE_LABELS, formatDuration } from "@/lib/transformationShared";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/studio/transformation-ia/$id")({
  loader: async ({ params }) => getTransformation({ data: { id: params.id } }),
  component: TransformationWorkspace,
  head: () => ({ meta: [{ title: "Studio de transformation IA" }] }),
});

const TABS = [
  { key: "source", label: "Source", icon: FileText, desktop: false },
  { key: "analyse", label: "Analyse", icon: Sparkles, desktop: true },
  { key: "programme", label: "Programme", icon: ListTree, desktop: true },
  { key: "lecons", label: "Leçons", icon: BookOpen, desktop: true },
  { key: "atelier", label: "Atelier IA", icon: MessageSquare, desktop: true },
];

const initialTab = (t) => {
  if (!t?.extracted_text) return "source";
  if (!t.analysis) return "analyse";
  if (["leçons", "brouillon"].includes(t.status)) return "lecons";
  if (t.proposal) return "programme";
  return "analyse";
};

const studioApi = getRouteApi("/studio");

function TransformationWorkspace() {
  const { transformation, quota } = Route.useLoaderData();
  const studio = studioApi.useLoaderData();
  const router = useRouter();
  const [tab, setTab] = useState(() => initialTab(transformation));
  const [busy, setBusy] = useState("");
  const [pendingProposal, setPendingProposal] = useState(null);
  const [showRegen, setShowRegen] = useState(false);

  const extract = useServerFn(extractTransformation);
  const analyze = useServerFn(analyzeTransformation);
  const propose = useServerFn(generateProposal);
  const save = useServerFn(saveProposal);
  const validate = useServerFn(validateProposal);
  const restore = useServerFn(restoreVersion);
  const genLesson = useServerFn(generateLesson);
  const genModule = useServerFn(generateModuleLessons);
  const genAll = useServerFn(generateAllLessons);
  const genQuiz = useServerFn(generateQuiz);
  const chat = useServerFn(chatWithEngineer);
  const draft = useServerFn(createDraftCourse);
  const loadDraft = useServerFn(getStudioCourse);
  const transcribe = useServerFn(transcribeTransformation);
  const attach = useServerFn(attachTranscript);
  const saveTranscription = useServerFn(saveTranscript);

  const t = transformation;
  const id = t.id;
  const refresh = () => router.invalidate();

  const run = async (key, fn, success) => {
    setBusy(key);
    try {
      const res = await fn();
      if (res?.quotaExceeded) {
        toast.error(res.message || "Quota IA quotidien atteint. Réessayez demain.");
        return res;
      }
      if (success) toast.success(typeof success === "function" ? success(res) : success);
      return res;
    } catch (e) {
      toast.error(e?.message ?? "L'opération a échoué");
      return null;
    } finally {
      setBusy("");
      await refresh();
    }
  };

  const handleExtract = (force) =>
    run(
      "extract",
      () => extract({ data: { id, force: Boolean(force) } }),
      (res) => (res?.reused ? "Texte déjà extrait" : "Texte du document extrait")
    );

  const handleAnalyze = (force) =>
    run(
      "analyse",
      () => analyze({ data: { id, force: Boolean(force) } }),
      (res) => (res?.reused ? "Analyse déjà disponible" : "Analyse terminée — consultez les résultats")
    );

  const handleTranscribe = (force) =>
    run(
      "transcribe",
      () => transcribe({ data: { id, force: Boolean(force) } }),
      (res) =>
        res?.busy
          ? res.message
          : res?.reused
            ? "Transcription déjà disponible"
            : "Transcription terminée — relisez-la avant l'analyse"
    );

  const handleAttach = (payload) =>
    run(
      "attach",
      () => attach({ data: { id, ...payload } }),
      (res) =>
        res?.cleared
          ? "Transcription enregistrée — l'analyse et le programme ont été réinitialisés"
          : "Transcription enregistrée"
    );

  const handleSaveTranscript = (payload) =>
    run(
      "transcript",
      () => saveTranscription({ data: { id, ...payload } }),
      (res) =>
        res?.cleared
          ? "Transcription corrigée — l'analyse et le programme ont été réinitialisés"
          : "Transcription enregistrée"
    );

  const handleGenerate = (params) =>
    run(
      "proposal",
      () => propose({ data: { id, params } }),
      "Programme proposé — relisez-le et validez-le"
    );

  const handleSave = async (proposal, label) => {
    setBusy("save");
    try {
      await save({ data: { id, proposal, label } });
      await refresh();
      return true;
    } catch (e) {
      toast.error(e?.message ?? "Enregistrement impossible");
      return false;
    } finally {
      setBusy("");
    }
  };

  const handleValidate = () =>
    run(
      "validate",
      () => validate({ data: { id } }),
      "Programme validé — vous pouvez générer les leçons"
    );

  const handleRestore = (versionId) =>
    run("restore", () => restore({ data: { id, version_id: versionId } }), "Version restaurée");

  const handleLesson = (mi, li) =>
    run(
      `lesson:${mi}:${li}`,
      () => genLesson({ data: { id, module_index: mi, lesson_index: li } }),
      "Contenu de la leçon généré"
    );

  const handleModule = (mi) =>
    run(
      `module:${mi}`,
      () => genModule({ data: { id, module_index: mi } }),
      (res) => (res?.generated ? `${res.generated} leçon(s) générée(s)` : res?.message || "Aucune leçon à générer")
    );

  const handleAll = () =>
    run(
      "all",
      () => genAll({ data: { id, confirm: true } }),
      (res) => (res?.generated ? `${res.generated} leçon(s) générée(s)` : res?.message || "Aucune leçon à générer")
    );

  const handleQuiz = (mi, li) =>
    run(
      `quiz:${mi}:${li}`,
      () => genQuiz({ data: { id, module_index: mi, lesson_index: li } }),
      "Quiz généré et ajouté au module"
    );

  const handleChat = async (message) => {
    const res = await run("chat", () => chat({ data: { id, message } }));
    if (res?.reply) setPendingProposal(res.proposal ?? null);
  };

  const handleApplyProposal = async () => {
    if (!pendingProposal) return;
    const ok = await handleSave(pendingProposal, "Application d'une révision IA");
    if (ok) {
      setPendingProposal(null);
      toast.success("Révision de l'ingénieur IA appliquée au programme");
    }
  };

  const handleDraft = () =>
    run(
      "draft",
      () => draft({ data: { id } }),
      (res) =>
        res?.busy
          ? res.message
          : res?.already
            ? "Brouillon déjà existant"
            : `Brouillon créé : ${res?.modules ?? 0} module(s), ${res?.lessons ?? 0} leçon(s)`
    );

  const handleExportDraftPdf = async () => {
    if (!t.draft_course_id) return;
    setBusy("pdf");
    try {
      const data = await loadDraft({ data: { courseId: t.draft_course_id } });
      await downloadProgramPdf({
        program: programFromCourse(data),
        academyName: studio?.academy?.name ?? "",
        draft: !data.course.published,
      });
    } catch (e) {
      toast.error(e?.message ?? "Export PDF impossible");
    } finally {
      setBusy("");
    }
  };

  const shownTab = tab === "source" ? "analyse" : tab;

  const renderTab = () => {
    if (shownTab === "analyse") {
      return (
        <AnalysisPanel
          record={t}
          quota={quota}
          busy={busy === "analyse"}
          onAnalyze={handleAnalyze}
          onNext={() => setTab("programme")}
        />
      );
    }
    if (shownTab === "programme") {
      if (!t.proposal) {
        return (
          <ParamsPanel
            initialParams={t.params}
            hasAnalysis={Boolean(t.analysis)}
            onSubmit={handleGenerate}
            busy={busy === "proposal"}
            submitLabel="Proposer le programme"
          />
        );
      }
      return (
        <div className="space-y-4">
          {!t.draft_course_id && (
            <div>
              <button
                onClick={() => setShowRegen((v) => !v)}
                className="rounded-full border border-white/15 px-3.5 py-1.5 text-[11.5px] text-mist/60 hover:border-gold/40 hover:text-gold"
              >
                {showRegen ? "Masquer les paramètres" : "Paramètres & régénérer le programme"}
              </button>
              {showRegen && (
                <div className="mt-3">
                  <ParamsPanel
                    initialParams={t.params}
                    hasAnalysis={Boolean(t.analysis)}
                    onSubmit={(params) => {
                      setShowRegen(false);
                      handleGenerate(params);
                    }}
                    busy={busy === "proposal"}
                    submitLabel="Régénérer le programme"
                    destructiveConfirm
                  />
                </div>
              )}
            </div>
          )}
          <ProposalPanel
            record={t}
            busy={busy}
            onSave={handleSave}
            onValidate={handleValidate}
            onGenerateLesson={handleLesson}
            onGenerateModule={handleModule}
            onGenerateAll={handleAll}
            onGenerateQuiz={handleQuiz}
          />
          {!t.draft_course_id && (
            <VersionsPanel
              versions={t.versions ?? []}
              onRestore={handleRestore}
              busy={busy === "restore"}
            />
          )}
        </div>
      );
    }
    if (shownTab === "lecons") {
      return (
        <LessonsPanel
          record={t}
          busy={busy}
          onGenerateLesson={handleLesson}
          onGenerateQuiz={handleQuiz}
          onGenerateAll={handleAll}
        />
      );
    }
    return (
      <ChatPanel
        record={t}
        busy={busy}
        pendingProposal={pendingProposal}
        onSend={handleChat}
        onApply={handleApplyProposal}
        onDiscard={() => setPendingProposal(null)}
      />
    );
  };

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Link
            to="/studio/transformation-ia"
            preload={false}
            className="inline-flex items-center gap-1.5 text-[11.5px] text-mist/50 hover:text-gold"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Studio de transformation IA
          </Link>
          <h2 className="mt-1 break-words font-display text-[clamp(1.3rem,2.8vw,1.8rem)] text-ivory">
            {t.title}
          </h2>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusBadge status={t.status} error={t.last_error} />
            <span className="text-[10.5px] text-mist/40">
              {SOURCE_LABELS[t.source_type]} · {t.usage?.ai_calls ?? 0} appel(s) IA
              {t.usage?.transcribed_sec ? ` · ${formatDuration(t.usage.transcribed_sec)} transcrites` : ""}{" "}
              · modèle {t.usage?.model ?? "automatique"}
              {quota ? ` · quota du jour ${quota.used}/${quota.limit}` : ""}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {t.draft_course_id ? (
            <>
              <Link
                to="/studio/formations/$courseId"
                params={{ courseId: t.draft_course_id }}
                preload={false}
                className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 px-4 py-2 text-[12px] font-medium text-gold hover:bg-gold/10"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Ouvrir le brouillon dans l'éditeur
              </Link>
              <button
                onClick={handleExportDraftPdf}
                disabled={busy === "pdf"}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-[12px] text-ivory hover:border-gold/40 disabled:opacity-50"
              >
                {busy === "pdf" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                {busy === "pdf" ? "Export…" : "Exporter le brouillon en PDF"}
              </button>
              <Link
                to="/studio/formations"
                preload={false}
                className="rounded-full border border-white/15 px-4 py-2 text-[12px] text-ivory"
              >
                Mes formations
              </Link>
            </>
          ) : t.program_validated && t.proposal ? (
            <button
              onClick={handleDraft}
              disabled={busy === "draft"}
              className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-[12.5px] font-semibold text-forest-950 disabled:opacity-50"
            >
              {busy === "draft" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FilePlus className="h-3.5 w-3.5" />
              )}
              {busy === "draft" ? "Création du brouillon…" : "Créer ma formation en brouillon"}
            </button>
          ) : null}
        </div>
      </div>

      <div className="no-scrollbar mt-4 flex gap-1.5 overflow-x-auto pb-1">
        {TABS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              onClick={() => setTab(item.key)}
              className={cn(
                "shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-[12px] font-medium transition-colors",
                item.desktop ? "hidden lg:flex" : "flex",
                active
                  ? "border-gold/50 bg-gold/10 text-gold"
                  : "border-white/10 text-mist/60 hover:text-ivory"
              )}
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={1.8} /> {item.label}
            </button>
          );
        })}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <div className={cn(tab !== "source" && "hidden lg:block")}>
          <SourceColumn
            record={t}
            quota={quota}
            onExtract={handleExtract}
            busy={busy === "extract"}
            onTranscribe={handleTranscribe}
            onAttach={handleAttach}
            onSaveTranscript={handleSaveTranscript}
            busyTranscribe={busy === "transcribe"}
            busyAttach={busy === "attach"}
            busyTranscript={busy === "transcript"}
          />
        </div>
        <div className={cn(tab === "source" && "hidden lg:block")}>{renderTab()}</div>
      </div>
    </div>
  );
}