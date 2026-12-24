import { Bot, Sparkles } from "lucide-react";
import { SaSwitch } from "@/components/superadmin/SaCard";
import { TInput, TArea, TSelect } from "@/components/superadmin/fields";

const TONES = [
  { value: "professionnel", label: "Professionnel" },
  { value: "chaleureux", label: "Chaleureux" },
  { value: "pédagogique", label: "Pédagogique" },
];
const LANGUAGES = [
  { value: "fr", label: "Français" },
  { value: "en", label: "Anglais" },
];

export default function StepAI({ form, set, agents }) {
  const toggleAgent = (key, next) => {
    const current = form.enabled_agents ?? [];
    set("enabled_agents")(next ? [...new Set([...current, key])] : current.filter((k) => k !== key));
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <TInput label="Nom du mentor IA" value={form.ai_assistant_name} onChange={set("ai_assistant_name")} placeholder="Ex. : Mentor Simon" />
        <TInput label="Nom de l'assistant de direction" value={form.ai_direction_name} onChange={set("ai_direction_name")} placeholder="Ex. : Directeur de croissance" />
        <TInput label="Avatar (URL)" value={form.ai_assistant_avatar} onChange={set("ai_assistant_avatar")} />
        <TSelect label="Ton" value={form.ai_tone} onChange={set("ai_tone")} options={TONES} />
        <TInput label="Style de communication" value={form.ai_style} onChange={set("ai_style")} placeholder="Ex. : concis et encourageant" />
        <TSelect label="Langue" value={form.ai_language} onChange={set("ai_language")} options={LANGUAGES} />
        <div className="sm:col-span-2">
          <TInput label="Domaines d'expertise (séparés par des virgules)" value={(form.ai_expertise ?? []).join(", ")} onChange={(v) => set("ai_expertise")(v.split(",").map((s) => s.trim()).filter(Boolean))} />
        </div>
        <div className="sm:col-span-2">
          <TArea label="Instructions spécifiques" value={form.ai_instructions} onChange={set("ai_instructions")} rows={3} />
        </div>
        <div className="sm:col-span-2">
          <TArea label="Limites d'intervention" value={form.ai_limits} onChange={set("ai_limits")} rows={2} placeholder="Ex. : pas de conseils médicaux ou juridiques." />
        </div>
        <TInput label="Quota IA mensuel (requêtes)" type="number" value={form.ai_monthly_quota} onChange={(v) => set("ai_monthly_quota")(Number(v) || 0)} />
      </div>

      <div>
        <p className="sa-label">Agents IA disponibles pour cette académie</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {agents.map((a) => {
            const on = (form.enabled_agents ?? []).includes(a.key);
            return (
              <div key={a.key} className="flex items-start justify-between gap-3 rounded-xl border border-[var(--sa-border)] px-3.5 py-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[12.5px] font-semibold">
                    <Bot className="h-3.5 w-3.5 text-[var(--sa-primary-soft)]" /> {a.name}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[var(--sa-muted)]">{a.mission}</p>
                </div>
                <SaSwitch checked={on} onChange={(v) => toggleAgent(a.key, v)} />
              </div>
            );
          })}
        </div>
      </div>

      <p className="flex items-center gap-1.5 rounded-xl border border-[var(--sa-border)] bg-[var(--sa-surface-2)] px-4 py-3 text-[11.5px] text-[var(--sa-muted)]">
        <Sparkles className="h-3.5 w-3.5" /> Aucun appel IA n'est effectué pendant la création. Les agents sont créés vierges :
        aucune connaissance, aucun document et aucune conversation d'une autre académie ne sont partagés.
      </p>
    </div>
  );
}