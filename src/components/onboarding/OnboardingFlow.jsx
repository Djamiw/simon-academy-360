import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, ArrowLeft, Check, Loader2, Sparkles } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { getMyProfile, saveOnboarding } from "@/lib/studentSpace";
import { DIAGNOSTIC_QUESTIONS, recommendPaths } from "@/lib/diagnostic";
import { AUDIENCES } from "@/lib/sampleContent";
import { cn } from "@/lib/utils";

const INTERESTS = [
  "Créer mon entreprise",
  "Développer mon leadership",
  "Apprendre l'informatique",
  "Comprendre l'intelligence artificielle",
  "Améliorer mes finances personnelles",
  "Découvrir le trading",
  "Comprendre la blockchain",
  "Apprendre à investir",
  "Développer ma confiance en moi",
  "Améliorer ma prise de parole",
  "Je ne sais pas par où commencer",
];

const LEVELS = ["Débutant", "Intermédiaire", "Avancé"];
const DAILY = [10, 20, 30, 45, 60, 90];
const FORMATS = ["Vidéos courtes", "Cours écrits", "Podcasts", "Exercices pratiques", "Lives", "Présentiel"];
const GOAL_CHIPS = [
  "Gagner mon premier client",
  "Trouver un emploi qualifié",
  "Oublier mes dettes",
  "Prendre la parole en public",
  "Lancer ma reconversion",
];

const DRAFT_KEY = "sa_onboarding_draft";

export default function OnboardingFlow({ paths = [] }) {
  const navigate = useNavigate();
  const { isAuthenticated, isLoadingAuth, navigateToLogin } = useAuth();
  const save = useServerFn(saveOnboarding);
  const loadProfile = useServerFn(getMyProfile);
  const hydrated = useRef(false);
  const autoSaved = useRef(false);

  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    city: "Ouagadougou",
    country: "Burkina Faso",
    profession: "",
    audience: AUDIENCES[1].label,
    interests: [],
    level: "Débutant",
    daily_minutes: 20,
    formats: ["Vidéos courtes"],
    goals: [],
    main_goal: "",
  });
  const [answers, setAnswers] = useState({});
  const [qIndex, setQIndex] = useState(0);
  const [pickedPath, setPickedPath] = useState(null);

  const wantsDiagnostic = form.interests.includes("Je ne sais pas par où commencer");
  const recommendations = wantsDiagnostic && Object.keys(answers).length === DIAGNOSTIC_QUESTIONS.length
    ? recommendPaths(answers, paths)
    : [];

  const steps = wantsDiagnostic ? 7 : 6;
  const progress = Math.round(((step + 1) / steps) * 100);

  const toggle = (key, value) =>
    setForm((f) => ({
      ...f,
      [key]: f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value],
    }));

  const buildPayload = () => {
    const path = pickedPath || recommendations[0] || null;
    return {
      ...form,
      main_goal: form.main_goal || form.goals[0] || form.interests[0] || "Définir mon objectif",
      diagnostic: answers,
      learning_path_id: path?.id,
      learning_path_title: path?.title,
      start_course_id: path?.course_ids?.[0],
    };
  };

  const persist = async (payload) => {
    setSaving(true);
    try {
      await save({ data: payload });
      localStorage.removeItem(DRAFT_KEY);
      navigate({ to: "/accueil" });
    } catch {
      setSaving(false);
    }
  };

  // Reprise après interruption : on restaure le brouillon et l'étape atteinte.
  useEffect(() => {
    const raw = typeof window !== "undefined" ? localStorage.getItem(DRAFT_KEY) : null;
    if (raw) {
      try {
        const draft = JSON.parse(raw);
        const payload = draft.payload ?? draft;
        setForm((f) => ({ ...f, ...payload }));
        setAnswers(payload.diagnostic ?? {});
        if (draft.ui?.step !== undefined) setStep(draft.ui.step);
        if (draft.ui?.qIndex !== undefined) setQIndex(draft.ui.qIndex);
        if (draft.ui?.pickedPathId) {
          const found = paths.find((p) => p.id === draft.ui.pickedPathId);
          if (found) setPickedPath(found);
        }
      } catch {
        localStorage.removeItem(DRAFT_KEY);
      }
    }
    hydrated.current = true;
  }, []);

  // Sauvegarde progressive du brouillon à chaque modification.
  useEffect(() => {
    if (!hydrated.current || typeof window === "undefined") return;
    const draft = {
      payload: buildPayload(),
      ui: { step, qIndex, pickedPathId: (pickedPath || recommendations[0])?.id ?? null },
    };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  }, [form, answers, step, qIndex, pickedPath]);

  useEffect(() => {
    if (!isAuthenticated || isLoadingAuth) return;
    const raw = typeof window !== "undefined" ? localStorage.getItem(DRAFT_KEY) : null;
    if (raw) {
      if (autoSaved.current) return;
      autoSaved.current = true;
      try {
        const draft = JSON.parse(raw);
        persist(draft.payload ?? draft);
      } catch {
        localStorage.removeItem(DRAFT_KEY);
      }
      return;
    }
    // Étudiant déjà diagnostiqué : il ne recommence pas le parcours.
    let active = true;
    loadProfile()
      .then((res) => {
        if (active && res?.profile?.onboarding_complete) {
          navigate({ to: "/accueil" });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAuthenticated, isLoadingAuth]);

  const finalize = async () => {
    const payload = buildPayload();
    if (!isAuthenticated) {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ payload, ui: { step, qIndex } }));
      navigateToLogin();
      return;
    }
    await persist(payload);
  };

  const canNext =
    (step === 0 && form.full_name.trim().length > 1) ||
    (step === 1 && form.interests.length > 0) ||
    step === 2 ||
    (step === 3 && (form.goals.length > 0 || form.main_goal.trim().length > 2)) ||
    step >= 4;

  return (
    <div className="mx-auto max-w-2xl px-5 py-10 sm:py-14">
      <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-mist/40">
        <span>Étape {step + 1} / {steps}</span>
        <span className="text-gold/70">{progress} %</span>
      </div>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-gold transition-all duration-500" style={{ width: `${progress}%` }} />
      </div>

      {step === 0 && (
        <div className="mt-10">
          <h1 className="font-display text-3xl leading-tight text-ivory">
            Commençons par <span className="italic text-gold">vous.</span>
          </h1>
          <p className="mt-2 text-[13.5px] text-mist/55">Ces informations personnalisent votre parcours.</p>
          <div className="mt-7 space-y-4">
            <Field label="Nom et prénom" value={form.full_name} onChange={(v) => setForm({ ...form, full_name: v })} placeholder="Djamilatou Sawadogo" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Pays" value={form.country} onChange={(v) => setForm({ ...form, country: v })} />
              <Field label="Ville" value={form.city} onChange={(v) => setForm({ ...form, city: v })} />
            </div>
            <Field label="Profession actuelle" value={form.profession} onChange={(v) => setForm({ ...form, profession: v })} placeholder="Étudiante en gestion, entrepreneur…" />
            <div>
              <Label>Votre situation</Label>
              <div className="mt-2 flex flex-wrap gap-2">
                {AUDIENCES.map((a) => (
                  <Chip key={a.key} active={form.audience === a.label} onClick={() => setForm({ ...form, audience: a.label })}>
                    {a.label}
                  </Chip>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="mt-10">
          <h1 className="font-display text-3xl leading-tight text-ivory">
            Qu'est-ce qui vous <span className="italic text-gold">attire ?</span>
          </h1>
          <p className="mt-2 text-[13.5px] text-mist/55">Choisissez un ou plusieurs sujets.</p>
          <div className="mt-7 flex flex-wrap gap-2">
            {INTERESTS.map((i) => (
              <Chip key={i} active={form.interests.includes(i)} onClick={() => toggle("interests", i)}>
                {i}
              </Chip>
            ))}
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="mt-10">
          <h1 className="font-display text-3xl leading-tight text-ivory">
            Votre rythme <span className="italic text-gold">d'apprentissage.</span>
          </h1>
          <div className="mt-7 space-y-6">
            <div>
              <Label>Votre niveau</Label>
              <div className="mt-2 flex flex-wrap gap-2">
                {LEVELS.map((l) => (
                  <Chip key={l} active={form.level === l} onClick={() => setForm({ ...form, level: l })}>{l}</Chip>
                ))}
              </div>
            </div>
            <div>
              <Label>Temps disponible par jour</Label>
              <div className="mt-2 flex flex-wrap gap-2">
                {DAILY.map((d) => (
                  <Chip key={d} active={form.daily_minutes === d} onClick={() => setForm({ ...form, daily_minutes: d })}>
                    {d} min
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <Label>Formats préférés</Label>
              <div className="mt-2 flex flex-wrap gap-2">
                {FORMATS.map((f) => (
                  <Chip key={f} active={form.formats.includes(f)} onClick={() => toggle("formats", f)}>{f}</Chip>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="mt-10">
          <h1 className="font-display text-3xl leading-tight text-ivory">
            Votre objectif <span className="italic text-gold">principal.</span>
          </h1>
          <p className="mt-2 text-[13.5px] text-mist/55">Une phrase suffit. Vous pourrez le modifier plus tard.</p>
          <textarea
            value={form.main_goal}
            onChange={(e) => setForm({ ...form, main_goal: e.target.value })}
            rows={3}
            placeholder="Ex. : ouvrir ma boutique en ligne et atteindre 3 ventes par semaine."
            className="mt-6 w-full resize-none rounded-xl border border-white/15 bg-forest-950/50 p-4 text-[13.5px] text-ivory placeholder:text-mist/30 focus:border-gold/50 focus:outline-none"
          />
          <div className="mt-4 flex flex-wrap gap-2">
            {GOAL_CHIPS.map((g) => (
              <Chip key={g} active={form.goals.includes(g)} onClick={() => toggle("goals", g)}>{g}</Chip>
            ))}
          </div>
        </div>
      )}

      {wantsDiagnostic && step === 4 && (
        <div className="mt-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-gold/70">
            Diagnostic · question {qIndex + 1} / {DIAGNOSTIC_QUESTIONS.length}
          </p>
          <h1 className="mt-3 font-display text-2xl leading-snug text-ivory">
            {DIAGNOSTIC_QUESTIONS[qIndex].question}
          </h1>
          <div className="mt-6 space-y-2.5">
            {DIAGNOSTIC_QUESTIONS[qIndex].options.map((opt) => (
              <button
                key={opt.label}
                onClick={() => {
                  const next = { ...answers, [DIAGNOSTIC_QUESTIONS[qIndex].id]: opt.tags };
                  setAnswers(next);
                  if (qIndex < DIAGNOSTIC_QUESTIONS.length - 1) setQIndex(qIndex + 1);
                  else setStep(5);
                }}
                className={cn(
                  "w-full rounded-xl border px-4 py-3 text-left text-[13px] transition-colors",
                  answers[DIAGNOSTIC_QUESTIONS[qIndex].id]?.join() === opt.tags.join()
                    ? "border-gold bg-gold/[0.08] text-ivory"
                    : "border-white/12 bg-forest-950/40 text-mist/70 hover:border-gold/40"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {qIndex > 0 && (
            <button onClick={() => setQIndex(qIndex - 1)} className="mt-5 flex items-center gap-1 text-[11.5px] text-mist/50">
              <ArrowLeft className="h-3.5 w-3.5" /> Question précédente
            </button>
          )}
        </div>
      )}

      {wantsDiagnostic && step === 5 && (
        <div className="mt-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-gold/70">Votre recommandation</p>
          <h1 className="mt-3 font-display text-2xl leading-snug text-ivory">
            Trois parcours faits pour vous.
          </h1>
          <div className="mt-6 space-y-3">
            {(recommendations.length ? recommendations : paths.slice(0, 3).map((p) => ({ ...p, reason: "Un parcours solide pour démarrer.", label: "À explorer" }))).map((p) => (
              <button
                key={p.id ?? p.title}
                onClick={() => setPickedPath(p)}
                className={cn(
                  "w-full rounded-2xl border p-5 text-left transition-colors",
                  pickedPath?.title === p.title ? "border-gold bg-gold/[0.08]" : "border-white/12 bg-forest-950/40 hover:border-gold/40"
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold/70">{p.label}</p>
                  {pickedPath?.title === p.title && <Check className="h-4 w-4 text-gold" />}
                </div>
                <p className="mt-2 font-display text-[15.5px] text-ivory">{p.title}</p>
                <p className="mt-1.5 text-[12px] leading-relaxed text-mist/55">{p.reason}</p>
                <p className="mt-2 text-[11px] text-mist/35">{p.duration_label} · {p.steps_count} étapes</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {step === steps - 1 && (
        <div className="mt-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-gold/70">Récapitulatif</p>
          <h1 className="mt-3 font-display text-2xl leading-snug text-ivory">
            {form.full_name.split(" ")[0] || "Bienvenue"}, votre parcours est prêt.
          </h1>
          <div className="mt-6 space-y-2 rounded-2xl border border-white/12 bg-forest-950/40 p-5 text-[12.5px]">
            <Row label="Situation" value={form.audience} />
            <Row label="Intérêts" value={form.interests.join(", ")} />
            <Row label="Niveau" value={form.level} />
            <Row label="Rythme" value={`${form.daily_minutes} min / jour`} />
            <Row label="Formats" value={form.formats.join(", ")} />
            <Row label="Objectif" value={form.main_goal || form.goals[0] || "—"} />
            {(pickedPath || recommendations[0]) && (
              <Row label="Parcours" value={(pickedPath || recommendations[0]).title} />
            )}
          </div>
          <p className="mt-4 flex items-start gap-2 text-[11.5px] leading-relaxed text-mist/45">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold/60" />
            Votre mentor IA utilisera ces informations pour personnaliser ses conseils. Vous pourrez
            modifier votre parcours à tout moment.
          </p>
        </div>
      )}

      <div className="mt-9 flex items-center justify-between gap-3">
        <button
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0 || saving}
          className="flex items-center gap-1.5 text-[12px] text-mist/50 disabled:opacity-30"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Retour
        </button>
        {step === steps - 1 ? (
          <button
            onClick={finalize}
            disabled={saving || isLoadingAuth}
            className="flex items-center gap-2 rounded-full bg-gold px-6 py-3 text-[13px] font-semibold text-forest-950 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {isAuthenticated ? "Accéder à mon espace" : "Créer mon compte"}
            {!saving && <ArrowRight className="h-4 w-4" />}
          </button>
        ) : (
          <button
            onClick={() => setStep((s) => s + 1)}
            disabled={!canNext}
            className="flex items-center gap-2 rounded-full bg-gold px-6 py-3 text-[13px] font-semibold text-forest-950 disabled:opacity-40"
          >
            Continuer <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

function Label({ children }) {
  return <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist/45">{children}</p>;
}

function Field({ label, value, onChange, placeholder }) {
  return (
    <div>
      <Label>{label}</Label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1.5 w-full rounded-xl border border-white/15 bg-forest-950/50 px-4 py-3 text-[13.5px] text-ivory placeholder:text-mist/30 focus:border-gold/50 focus:outline-none"
      />
    </div>
  );
}

function Chip({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-full border px-3.5 py-2 text-[12px] transition-colors",
        active ? "border-gold bg-gold text-forest-950" : "border-white/15 text-mist/65 hover:border-gold/40 hover:text-ivory"
      )}
    >
      {children}
    </button>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-4 border-b border-white/5 pb-2 last:border-0">
      <span className="text-mist/40">{label}</span>
      <span className="text-right text-ivory">{value}</span>
    </div>
  );
}