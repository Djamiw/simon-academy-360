import { useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Check, Trash2, Flame, Award, BookOpen, Target } from "lucide-react";
import { getTransformation, saveGoal, updateGoal, deleteGoal, saveHabit, toggleHabit, saveJournalEntry } from "@/lib/studentSpace";
import { shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/transformation")({
  loader: async () => getTransformation(),
  component: TransformationPage,
  head: () => ({ meta: [{ title: "Ma transformation — Simon Academy 360°" }] }),
});

const MOODS = ["Motivé", "Serein", "Fatigué", "Débordé", "Fier"];

function TransformationPage() {
  const { goals, habits, journal, certificates, profile } = Route.useLoaderData();
  const router = useRouter();
  const addGoal = useServerFn(saveGoal);
  const editGoal = useServerFn(updateGoal);
  const removeGoal = useServerFn(deleteGoal);
  const addHabit = useServerFn(saveHabit);
  const tickHabit = useServerFn(toggleHabit);
  const addJournal = useServerFn(saveJournalEntry);

  const today = new Date().toISOString().slice(0, 10);
  const [goalTitle, setGoalTitle] = useState("");
  const [horizon, setHorizon] = useState("court terme");
  const [habitTitle, setHabitTitle] = useState("");
  const [entry, setEntry] = useState({ mood: "Motivé", wins: "", struggles: "", note: "" });
  const [busy, setBusy] = useState(false);

  const day = Math.min(30, Math.max(1, habits.length ? 12 : 1));

  const submitGoal = async () => {
    if (goalTitle.trim().length < 3 || busy) return;
    setBusy(true);
    await addGoal({ data: { title: goalTitle.trim(), horizon } });
    setGoalTitle("");
    setBusy(false);
    router.invalidate();
  };

  const bump = async (goal, delta) => {
    const progress = Math.min(100, Math.max(0, (goal.progress ?? 0) + delta));
    await editGoal({ data: { id: goal.id, progress, status: progress >= 100 ? "atteint" : "en cours" } });
    router.invalidate();
  };

  const submitHabit = async () => {
    if (habitTitle.trim().length < 2) return;
    await addHabit({ data: { title: habitTitle.trim() } });
    setHabitTitle("");
    router.invalidate();
  };

  const submitJournal = async () => {
    if (!entry.note.trim() && !entry.wins.trim()) return;
    setBusy(true);
    await addJournal({ data: { date: today, ...entry } });
    setEntry({ mood: "Motivé", wins: "", struggles: "", note: "" });
    setBusy(false);
    router.invalidate();
  };

  return (
    <div className="mx-auto max-w-[1100px] px-4 pt-8 sm:px-8 sm:pt-10">
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.28em] text-gold/70">Ma transformation</p>
      <h1 className="mt-2 font-display text-[clamp(1.7rem,3.6vw,2.4rem)] text-ivory">
        {profile?.main_goal || "Votre chemin vers l'objectif"}
      </h1>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-gold/25 bg-gold/[0.06] p-5">
          <p className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.16em] text-gold/80">
            <Target className="h-3.5 w-3.5" /> Défi 30 jours
          </p>
          <p className="mt-2 font-display text-3xl text-ivory">Jour {day}</p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-gold" style={{ width: `${(day / 30) * 100}%` }} />
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
          <p className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.16em] text-mist/45">
            <Flame className="h-3.5 w-3.5 text-gold" /> Série actuelle
          </p>
          <p className="mt-2 font-display text-3xl text-ivory">{profile?.streak ?? 0} jours</p>
          <p className="mt-2 text-[11px] text-mist/40">Continuez, la régularité fait la différence.</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
          <p className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.16em] text-mist/45">
            <Award className="h-3.5 w-3.5 text-gold" /> Réussites
          </p>
          <p className="mt-2 font-display text-3xl text-ivory">
            {goals.filter((g) => g.status === "atteint").length + certificates.length}
          </p>
          <p className="mt-2 text-[11px] text-mist/40">Objectifs atteints et certificats obtenus.</p>
        </div>
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
          <h2 className="font-display text-[15px] text-ivory">Mes objectifs</h2>
          <div className="mt-3 flex gap-2">
            <input
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submitGoal()}
              placeholder="Ajouter un objectif…"
              className="min-w-0 flex-1 rounded-xl border border-white/15 bg-forest-950/60 px-3.5 py-2.5 text-[12.5px] text-ivory placeholder:text-mist/30 focus:border-gold/50 focus:outline-none"
            />
            <select
              value={horizon}
              onChange={(e) => setHorizon(e.target.value)}
              className="rounded-xl border border-white/15 bg-forest-950/60 px-2 text-[11.5px] text-mist/70 focus:outline-none"
            >
              <option value="court terme">Court terme</option>
              <option value="long terme">Long terme</option>
            </select>
            <button onClick={submitGoal} className="rounded-xl bg-gold px-3 text-forest-950" aria-label="Ajouter">
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {goals.length === 0 && <p className="text-[12px] text-mist/40">Aucun objectif encore. Commencez par un seul.</p>}
            {goals.map((g) => (
              <div key={g.id} className="rounded-xl border border-white/10 bg-forest-950/40 p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className={cn("text-[12.5px] text-ivory", g.status === "atteint" && "line-through opacity-60")}>
                      {g.title}
                    </p>
                    <p className="mt-0.5 text-[10px] uppercase tracking-[0.12em] text-mist/35">
                      {g.horizon} · {g.status}
                    </p>
                  </div>
                  <button onClick={() => removeGoal({ data: { id: g.id } }).then(() => router.invalidate())} className="text-mist/30 hover:text-red-400">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-gold/80" style={{ width: `${g.progress ?? 0}%` }} />
                  </div>
                  <span className="w-8 text-right font-data text-[10.5px] text-mist/50">{g.progress ?? 0}%</span>
                  <button onClick={() => bump(g, -10)} className="text-[13px] leading-none text-mist/40 hover:text-ivory">−</button>
                  <button onClick={() => bump(g, 10)} className="text-[13px] leading-none text-mist/40 hover:text-ivory">+</button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-forest-900/50 p-5">
          <h2 className="font-display text-[15px] text-ivory">Mes habitudes quotidiennes</h2>
          <div className="mt-3 flex gap-2">
            <input
              value={habitTitle}
              onChange={(e) => setHabitTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submitHabit()}
              placeholder="Ajouter une habitude…"
              className="min-w-0 flex-1 rounded-xl border border-white/15 bg-forest-950/60 px-3.5 py-2.5 text-[12.5px] text-ivory placeholder:text-mist/30 focus:border-gold/50 focus:outline-none"
            />
            <button onClick={submitHabit} className="rounded-xl bg-gold px-3 text-forest-950" aria-label="Ajouter">
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-4 space-y-2">
            {habits.map((h) => {
              const doneToday = (h.history ?? []).includes(today);
              return (
                <button
                  key={h.id}
                  onClick={() => tickHabit({ data: { id: h.id, date: today } }).then(() => router.invalidate())}
                  className={cn(
                    "flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors",
                    doneToday ? "border-emerald-500/30 bg-emerald-500/10" : "border-white/10 bg-forest-950/40"
                  )}
                >
                  <span className="flex items-center gap-2 text-[12.5px] text-ivory">
                    <span className={cn("flex h-4 w-4 items-center justify-center rounded border", doneToday ? "border-emerald-400 bg-emerald-400/20" : "border-white/25")}>
                      {doneToday && <Check className="h-3 w-3 text-emerald-300" />}
                    </span>
                    {h.title}
                  </span>
                  <span className="font-data text-[11px] text-gold">{h.streak ?? 0} j</span>
                </button>
              );
            })}
            {!habits.length && <p className="text-[12px] text-mist/40">Ajoutez une habitude simple, tenable chaque jour.</p>}
          </div>
        </section>
      </div>

      <section className="mt-4 rounded-2xl border border-white/10 bg-forest-900/50 p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[15px] text-ivory">Mon journal de progression</h2>
          <span className="text-[10px] uppercase tracking-[0.14em] text-mist/30">Privé — visible par vous uniquement</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {MOODS.map((m) => (
            <button
              key={m}
              onClick={() => setEntry({ ...entry, mood: m })}
              className={cn(
                "rounded-full border px-3 py-1.5 text-[11.5px]",
                entry.mood === m ? "border-gold bg-gold text-forest-950" : "border-white/15 text-mist/60"
              )}
            >
              {m}
            </button>
          ))}
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <input
            value={entry.wins}
            onChange={(e) => setEntry({ ...entry, wins: e.target.value })}
            placeholder="Ma réussite du jour…"
            className="rounded-xl border border-white/15 bg-forest-950/60 px-3.5 py-2.5 text-[12.5px] text-ivory placeholder:text-mist/30 focus:border-gold/50 focus:outline-none"
          />
          <input
            value={entry.struggles}
            onChange={(e) => setEntry({ ...entry, struggles: e.target.value })}
            placeholder="Ma difficulté du jour…"
            className="rounded-xl border border-white/15 bg-forest-950/60 px-3.5 py-2.5 text-[12.5px] text-ivory placeholder:text-mist/30 focus:border-gold/50 focus:outline-none"
          />
        </div>
        <textarea
          value={entry.note}
          onChange={(e) => setEntry({ ...entry, note: e.target.value })}
          rows={3}
          placeholder="Ce que je retiens de cette journée…"
          className="mt-3 w-full resize-none rounded-xl border border-white/15 bg-forest-950/60 px-3.5 py-2.5 text-[12.5px] text-ivory placeholder:text-mist/30 focus:border-gold/50 focus:outline-none"
        />
        <button
          onClick={submitJournal}
          disabled={busy}
          className="mt-3 rounded-full bg-gold px-5 py-2.5 text-[12px] font-semibold text-forest-950 disabled:opacity-50"
        >
          Enregistrer mon bilan
        </button>

        {journal.length > 0 && (
          <div className="mt-5 space-y-2.5 border-t border-white/10 pt-4">
            {journal.map((j) => (
              <div key={j.id} className="rounded-xl border border-white/10 bg-forest-950/40 p-3.5">
                <p className="text-[10.5px] uppercase tracking-[0.12em] text-gold/60">
                  {shortDate(j.date)} · {j.mood}
                </p>
                {j.wins && <p className="mt-1.5 text-[12px] text-mist/70">✓ {j.wins}</p>}
                {j.struggles && <p className="mt-1 text-[12px] text-mist/50">⚠ {j.struggles}</p>}
                {j.note && <p className="mt-1.5 text-[12px] leading-relaxed text-mist/60">{j.note}</p>}
              </div>
            ))}
          </div>
        )}
      </section>

      {certificates.length > 0 && (
        <section className="mt-4 mb-6 rounded-2xl border border-gold/25 bg-gold/[0.06] p-5">
          <h2 className="flex items-center gap-2 font-display text-[15px] text-ivory">
            <BookOpen className="h-4 w-4 text-gold" /> Mes certificats
          </h2>
          <div className="mt-3 space-y-2">
            {certificates.map((c) => (
              <div key={c.id} className="flex items-center justify-between text-[12.5px]">
                <span className="text-mist/70">{c.course_title}</span>
                <span className="font-data text-[10.5px] text-mist/40">{c.code}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}