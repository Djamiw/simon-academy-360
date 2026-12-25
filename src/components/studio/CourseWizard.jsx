import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  Eye,
  Save,
  Send,
  Archive,
  AlertTriangle,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { saveStudioCourse, setStudioCourseStatus, getStudioCourse } from "@/lib/studio";
import ProgramEditor from "@/components/studio/ProgramEditor";
import { IdentityStep, ObjectivesStep, ModalitiesStep, PricingStep, FORMATS } from "@/components/studio/wizard/StepPanels";
import { Image } from "@/components/ui/image";
import { fcfa } from "@/lib/format";

const STEPS = ["Identité", "Objectifs", "Modalités", "Programme", "Tarification", "Publication"];

const DEFAULTS = {
  title: "",
  subtitle: "",
  description: "",
  long_description: "",
  cover_url: "",
  video_url: "",
  category: "",
  level: "",
  language: "Français",
  audience: "",
  trainer: "",
  skills: [],
  objectives: [],
  prerequisites: [],
  outcomes: [],
  estimated_duration: "",
  pace: "",
  materials: "",
  format: "en_ligne",
  start_date: "",
  end_date: "",
  location: "",
  capacity: 0,
  schedule: "",
  unlimited_access: true,
  access_days: 0,
  progression_mode: "libre",
  is_free: true,
  price_fcfa: 0,
  promo_price_fcfa: 0,
  promo_start: "",
  promo_end: "",
  included_in_subscription: false,
  certificate_enabled: true,
  certificate_title: "",
  certificate_conditions: "",
};

function computeMissing(course, counts) {
  const missing = [];
  if (!String(course.title ?? "").trim()) missing.push("Titre");
  if (!String(course.description ?? "").trim()) missing.push("Description courte");
  if (!String(course.cover_url ?? "").trim()) missing.push("Image de couverture");
  if (!String(course.category ?? "").trim()) missing.push("Catégorie");
  if (!FORMATS.some((f) => f.value === course.format)) missing.push("Modalité");
  if (!counts.modules) missing.push("Au moins un module");
  if (!counts.lessons) missing.push("Au moins une leçon");
  if (course.is_free === false && !(Number(course.price_fcfa) > 0)) missing.push("Prix de la formation");
  if (["presentiel", "hybride", "direct"].includes(course.format) && !course.start_date) missing.push("Date de début");
  if (["presentiel", "hybride"].includes(course.format) && !course.location) missing.push("Lieu de la formation");
  return missing;
}

export default function CourseWizard({ initialCourse, initialCounts, currency = "FCFA", mode = "create" }) {
  const navigate = useNavigate();
  const save = useServerFn(saveStudioCourse);
  const setStatus = useServerFn(setStudioCourseStatus);
  const loadCourse = useServerFn(getStudioCourse);

  const [courseId, setCourseId] = useState(initialCourse?.id ?? null);
  const [course, setCourse] = useState(() => ({ ...DEFAULTS, currency, ...(initialCourse ?? {}) }));
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState(null);
  const [counts, setCounts] = useState(initialCounts ?? { modules: 0, lessons: 0 });
  const [program, setProgram] = useState(null);
  const [missing, setMissing] = useState([]);
  const lastSavedRef = useRef(JSON.stringify(initialCourse ?? {}));
  const mountedRef = useRef(false);

  const set = (key, value) => setCourse((prev) => ({ ...prev, [key]: value }));

  const persist = async (silent = true) => {
    if (!courseId) return null;
    if (!silent) setSaving(true);
    try {
      const res = await save({ data: { id: courseId, patch: course } });
      const merged = { ...course, ...res.course };
      lastSavedRef.current = JSON.stringify(merged);
      setCourse(merged);
      setSavedAt(new Date());
      if (!silent) toast.success("Brouillon enregistré");
      return res.course;
    } catch (e) {
      if (!silent) toast.error(e?.message ?? "Enregistrement impossible");
      return null;
    } finally {
      if (!silent) setSaving(false);
    }
  };

  // Sauvegarde automatique (débounce) dès que la formation existe.
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return undefined;
    }
    if (!courseId) return undefined;
    if (JSON.stringify(course) === lastSavedRef.current) return undefined;
    const t = setTimeout(() => {
      persist(true);
    }, 1400);
    return () => clearTimeout(t);
  }, [course, courseId]);

  // Chargement du programme à l'entrée de l'étape 4.
  useEffect(() => {
    if (step !== 4 || !courseId) return;
    let alive = true;
    loadCourse({ data: { courseId } })
      .then((res) => {
        if (!alive) return;
        setProgram({ modules: res.modules, lessons: res.lessons, resources: res.resources });
        setCounts({
          modules: res.modules.filter((m) => !m.archived).length,
          lessons: res.lessons.filter((l) => !l.archived).length,
        });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [step, courseId]);

  const goNext = async () => {
    if (step === 1 && !courseId) {
      if (!course.title.trim()) {
        toast.error("Donnez un titre à votre formation pour commencer");
        return;
      }
      setSaving(true);
      try {
        const res = await save({ data: { patch: course } });
        lastSavedRef.current = JSON.stringify({ ...course, ...res.course });
        setCourse((prev) => ({ ...prev, ...res.course }));
        setCourseId(res.course.id);
        toast.success("Formation créée en brouillon");
      } catch (e) {
        toast.error(e?.message ?? "Création impossible");
        return;
      } finally {
        setSaving(false);
      }
    } else if (courseId) {
      await persist(true);
    }
    setStep((s) => Math.min(STEPS.length, s + 1));
  };

  const goPrev = () => setStep((s) => Math.max(1, s - 1));

  const publish = async () => {
    if (!courseId) return;
    await persist(true);
    const res = await setStatus({ data: { courseId, status: "publiée" } });
    if (res.published) {
      setMissing([]);
      setCourse((prev) => ({ ...prev, ...res.course }));
      toast.success("Formation publiée — elle est visible dans le catalogue de votre académie");
    } else {
      setMissing(res.missing ?? []);
      toast.error("Il manque des informations avant publication");
    }
  };

  const changeStatus = async (status) => {
    if (!courseId) return;
    const res = await setStatus({ data: { courseId, status } });
    setCourse((prev) => ({ ...prev, ...res.course }));
    setMissing([]);
    toast.success(
      status === "brouillon" ? "Formation dépubliée (brouillon)" : "Formation archivée"
    );
  };

  const formatLabel = FORMATS.find((f) => f.value === course.format)?.label ?? course.format;
  const isPublished = course.status === "publiée" || course.published === true;
  const localMissing = computeMissing(course, counts);
  const shownMissing = missing.length ? missing : localMissing;

  return (
    <div>
      {/* Barre de progression */}
      <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] uppercase tracking-[0.18em] text-gold/70">
            Étape {step} sur {STEPS.length} · {STEPS[step - 1]}
          </p>
          <div className="flex items-center gap-2 text-[10.5px] text-mist/40">
            {saving && <Loader2 className="h-3 w-3 animate-spin" />}
            {savedAt && !saving && (
              <span className="flex items-center gap-1 text-emerald-300/80">
                <Check className="h-3 w-3" /> Enregistré
              </span>
            )}
          </div>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-gold-soft to-gold transition-all duration-500"
            style={{ width: `${(step / STEPS.length) * 100}%` }}
          />
        </div>
        <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto">
          {STEPS.map((label, i) => (
            <button
              key={label}
              onClick={() => (i + 1 <= step || courseId ? setStep(i + 1) : null)}
              className={cn(
                "shrink-0 rounded-full px-3 py-1 text-[10.5px] font-medium transition-colors",
                i + 1 === step ? "bg-gold/15 text-gold" : i + 1 < step ? "text-emerald-300/80" : "text-mist/35"
              )}
            >
              {i + 1 < step ? "✓ " : ""}
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-white/10 bg-forest-900/40 p-4 sm:p-6">
        {step === 1 && <IdentityStep form={course} set={set} />}
        {step === 2 && <ObjectivesStep form={course} set={set} />}
        {step === 3 && <ModalitiesStep form={course} set={set} />}
        {step === 4 && (
          <div>
            {!program && (
              <div className="flex items-center justify-center gap-2 py-12 text-[12.5px] text-mist/45">
                <Loader2 className="h-4 w-4 animate-spin" /> Chargement du programme…
              </div>
            )}
            {program && (
              <ProgramEditor
                key={courseId}
                courseId={courseId}
                modules={program.modules}
                lessons={program.lessons}
                resources={program.resources}
                onCountsChange={setCounts}
              />
            )}
          </div>
        )}
        {step === 5 && <PricingStep form={course} set={set} currency={currency} />}
        {step === 6 && (
          <div className="space-y-5">
            <div className="flex flex-col gap-4 sm:flex-row">
              <div className="relative h-36 w-full overflow-hidden rounded-xl border border-white/10 bg-forest-950 sm:w-60">
                {course.cover_url ? (
                  <Image src={course.cover_url} alt="" className="h-full w-full" />
                ) : (
                  <span className="flex h-full items-center justify-center text-[11px] text-mist/35">Couverture à définir</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10.5px] uppercase tracking-[0.18em] text-gold/70">{course.category || "Sans catégorie"}</p>
                <h2 className="mt-1 font-display text-xl text-ivory">{course.title || "Titre de la formation"}</h2>
                {course.subtitle && <p className="mt-1 text-[12.5px] text-mist/60">{course.subtitle}</p>}
                <p className="mt-2 line-clamp-2 text-[12px] text-mist/45">{course.description}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-[10.5px] text-mist/50">
                  <span className="rounded-full border border-white/10 px-2.5 py-1">{formatLabel}</span>
                  <span className="rounded-full border border-white/10 px-2.5 py-1">{counts.modules} module(s)</span>
                  <span className="rounded-full border border-white/10 px-2.5 py-1">{counts.lessons} leçon(s)</span>
                  <span className="rounded-full border border-gold/30 px-2.5 py-1 text-gold">
                    {course.is_free ? "Gratuite" : fcfa(course.price_fcfa)}
                  </span>
                </div>
              </div>
            </div>

            {shownMissing.length > 0 ? (
              <div className="rounded-xl border border-amber-400/25 bg-amber-400/[0.06] p-4">
                <p className="flex items-center gap-2 text-[12px] font-semibold text-amber-300">
                  <AlertTriangle className="h-4 w-4" /> À compléter avant publication
                </p>
                <ul className="mt-2 grid gap-1 text-[11.5px] text-amber-200/80 sm:grid-cols-2">
                  {shownMissing.map((m) => (
                    <li key={m}>• {m}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="rounded-xl border border-emerald-400/25 bg-emerald-400/[0.06] p-3.5 text-[12px] text-emerald-300">
                Tous les éléments sont réunis pour publier cette formation.
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => persist(false)}
                disabled={saving || !courseId}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-[12px] text-ivory disabled:opacity-40"
              >
                <Save className="h-3.5 w-3.5" /> Enregistrer en brouillon
              </button>
              {courseId && (
                <Link
                  to="/studio/formations/$courseId/apercu"
                  params={{ courseId }}
                  preload={false}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-[12px] text-ivory"
                >
                  <Eye className="h-3.5 w-3.5" /> Prévisualiser
                </Link>
              )}
              {!isPublished ? (
                <button
                  onClick={publish}
                  disabled={!courseId}
                  className="inline-flex items-center gap-1.5 rounded-full bg-gold px-5 py-2 text-[12px] font-semibold text-forest-950 disabled:opacity-40"
                >
                  <Send className="h-3.5 w-3.5" /> Publier
                </button>
              ) : (
                <button
                  onClick={() => changeStatus("brouillon")}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-4 py-2 text-[12px] text-ivory"
                >
                  Dépublier
                </button>
              )}
              {courseId && course.status !== "archivée" && (
                <button
                  onClick={() => changeStatus("archivée")}
                  className="inline-flex items-center gap-1.5 rounded-full border border-red-400/25 px-4 py-2 text-[12px] text-red-300"
                >
                  <Archive className="h-3.5 w-3.5" /> Archiver
                </button>
              )}
              {isPublished && course.slug && (
                <Link
                  to="/formations/$courseId"
                  params={{ courseId: course.slug }}
                  preload={false}
                  className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 px-4 py-2 text-[12px] text-gold"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Voir la fiche publique
                </Link>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2">
        <button
          onClick={goPrev}
          disabled={step === 1}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-[12px] text-mist/70 disabled:opacity-30"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Précédent
        </button>
        {step < STEPS.length ? (
          <button
            onClick={goNext}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-full bg-gold px-5 py-2 text-[12px] font-semibold text-forest-950 disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            {step === 1 && !courseId ? "Créer et continuer" : "Suivant"}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        ) : mode === "edit" ? (
          <button
            onClick={() => navigate({ to: "/studio/formations" })}
            className="rounded-full border border-white/15 px-4 py-2 text-[12px] text-ivory"
          >
            Retour à mes formations
          </button>
        ) : null}
      </div>
    </div>
  );
}