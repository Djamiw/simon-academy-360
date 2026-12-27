import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TArea, Toggle } from "@/components/studio/Fields";
import { getStudioResourceKnowledge, saveStudioResource } from "@/lib/studio";

// Texte extrait d'une ressource + accès étudiant : c'est ce qui autorise le
// mentor étudiant à citer la ressource dans ses réponses.
export default function ResourceKnowledgeDialog({ resource, onClose }) {
  const router = useRouter();
  const load = useServerFn(getStudioResourceKnowledge);
  const save = useServerFn(saveStudioResource);
  const [text, setText] = useState("");
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    load({ data: { id: resource.id } })
      .then((res) => {
        if (!alive) return;
        setText(res?.extracted_text ?? "");
        setVisible(Boolean(res?.student_visible));
      })
      .catch((e) => toast.error(e?.message ?? "Chargement impossible"))
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [resource.id]);

  const submit = async () => {
    setBusy(true);
    try {
      await save({
        data: { id: resource.id, patch: { extracted_text: text, student_visible: visible } },
      });
      toast.success(
        visible ? "Ressource rendue accessible aux étudiants" : "Ressource enregistrée (privée)"
      );
      onClose();
      await router.invalidate();
    } catch (e) {
      toast.error(e?.message ?? "Enregistrement impossible");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg text-ivory">
        <DialogHeader>
          <DialogTitle className="font-display text-lg text-ivory">Mentor IA & étudiants</DialogTitle>
          <DialogDescription className="text-[12px] text-mist/55">{resource.title}</DialogDescription>
        </DialogHeader>
        {loading ? (
          <div className="flex items-center gap-2 py-6 text-[12px] text-mist/50">
            <Loader2 className="h-4 w-4 animate-spin" /> Chargement…
          </div>
        ) : (
          <div className="space-y-3">
            <TArea
              label="Texte extrait de la ressource"
              rows={8}
              value={text}
              onChange={setText}
              hint="Collez ici le texte ou la transcription de la ressource. Tant que la ressource reste privée, le mentor étudiant ne l'utilise pas."
            />
            <Toggle
              label="Rendre accessible aux étudiants"
              hint="Le texte de cette ressource devient une source autorisée pour le mentor étudiant."
              checked={visible}
              onChange={setVisible}
            />
            <button
              onClick={submit}
              disabled={busy}
              className="w-full rounded-full bg-gold px-4 py-2.5 text-[12px] font-semibold text-forest-950 disabled:opacity-50"
            >
              {busy ? "Enregistrement…" : "Enregistrer"}
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}