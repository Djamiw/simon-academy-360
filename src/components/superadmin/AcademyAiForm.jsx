import { useState } from "react";
import { Sparkles, Bot } from "lucide-react";
import { SaCard, SaSectionTitle, SaSwitch } from "@/components/superadmin/SaCard";
import { TInput, TArea, TSelect, SaveBar, Field } from "@/components/superadmin/fields";

const TONES = [
  { value: "professionnel", label: "Professionnel" },
  { value: "chaleureux", label: "Chaleureux" },
  { value: "pédagogique", label: "Pédagogique" },
];

// Configuration des assistants IA de l'académie. Aucun appel IA n'est déclenché
// par l'enregistrement de cette configuration.
export default function AcademyAiForm({ academy, agents, onSave, saving }) {
  const [form, setForm] = useState({
    ai_assistant_name: academy.ai_assistant_name ?? "",
    ai_direction_name: academy.ai_direction_name ?? "",
    ai_assistant_avatar: academy.ai_assistant_avatar ?? "",
    ai_tone: academy.ai_tone ?? "professionnel",
    ai_style: academy.ai_style ?? "",
    ai_language: academy.ai_language ?? "fr",
    ai_expertise: (academy.ai_expertise ?? []).join(", "),
    ai_instructions: academy.ai_instructions ?? "",
    ai_limits: academy.ai_limits ?? "",
    enabled_agents: academy.enabled_agents ?? [],
  });
  const [dirty, setDirty] = useState(false);
  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setDirty(true);
  };
  const toggleAgent = (key, next) => {
    setForm((f) => ({
      ...f,
      enabled_agents: next ? [...new Set([...f.enabled_agents, key])] : f.enabled_agents.filter((k) => k !== key),
    }));
    setDirty(true);
  };

  const save = () =>
    onSave(
      {
        ...form,
        ai_expertise: form.ai_expertise.split(",").map((s) => s.trim()).filter(Boolean),
      },
      () => setDirty(false)
    );

  return (
    <div className="space-y-4">
      <SaCard>
        <SaSectionTitle title="Assistant IA" subtitle="Mentor des étudiants et assistant de direction de l'académie" />
        <div className="grid gap-4 sm:grid-cols-2">
          <TInput label="Nom du mentor IA" value={form.ai_assistant_name} onChange={set("ai_assistant_name")} hint="Assistant pédagogique personnel des étudiants" />
          <TInput label="Nom de l'assistant de direction" value={form.ai_direction_name} onChange={set("ai_direction_name")} hint="Assistant du coach pour le pilotage" />
          <TInput label="Avatar (URL)" value={form.ai_assistant_avatar} onChange={set("ai_assistant_avatar")} />
          <TSelect label="Ton" value={form.ai_tone} onChange={set("ai_tone")} options={TONES} />
          <TInput label="Style de communication" value={form.ai_style} onChange={set("ai_style")} placeholder="Ex. : concis, direct, encourageant" />
          <TInput label="Langue" value={form.ai_language} onChange={set("ai_language")} />
          <div className="sm:col-span-2">
            <TInput label="Domaines d'expertise (séparés par des virgules)" value={form.ai_expertise} onChange={set("ai_expertise")} />
          </div>
          <div className="sm:col-span-2">
            <TArea label="Instructions spécifiques" value={form.ai_instructions} onChange={set("ai_instructions")} rows={3} />
          </div>
          <div className="sm:col-span-2">
            <TArea label="Limites d'intervention" value={form.ai_limits} onChange={set("ai_limits")} rows={2} placeholder="Ex. : ne donne pas de conseils juridiques ou médicaux." />
          </div>
        </div>
      </SaCard>

      <SaCard>
        <SaSectionTitle title="Collaborateurs IA sélectionnés" subtitle="Modèles vierges : aucune connaissance d'une autre académie n'est partagée" />
        <div className="grid gap-2 sm:grid-cols-2">
          {agents.map((a) => {
            const on = form.enabled_agents.includes(a.key);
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
        <p className="mt-4 flex items-center gap-1.5 text-[11px] text-[var(--sa-muted)]">
          <Sparkles className="h-3.5 w-3.5" /> Aucun appel IA n'est effectué lors de l'enregistrement de cette configuration.
        </p>
        <SaveBar dirty={dirty} saving={saving} onSave={save} />
      </SaCard>
    </div>
  );
}