import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import Reveal from "@/components/site/Reveal";

const FAQ = [
  {
    q: "Faut-il déjà avoir une idée d'entreprise pour rejoindre l'académie ?",
    a: "Non. Une grande partie de nos étudiants arrive avec une simple envie de changer de trajectoire. Le diagnostic initial permet d'identifier un point de départ réaliste, puis un parcours progressif.",
  },
  {
    q: "Les formations sont-elles accessibles depuis un téléphone ?",
    a: "Oui. L'intégralité de l'académie est pensée pour le mobile : lecture des cours, écoute des podcasts, reprise de la progression et paiement mobile money.",
  },
  {
    q: "Comment se déroulent les conférences à Ouagadougou ?",
    a: "Chaque conférence dispose de billets Étudiant, Standard, VIP et Prestige, ainsi qu'un accès en ligne. Après réservation, un billet numérique avec QR code est généré pour le contrôle à l'entrée.",
  },
  {
    q: "Puis-je payer en plusieurs fois ?",
    a: "Oui, les paiements échelonnés sont proposés sur les formations longues. Un échéancier est suivi depuis votre espace étudiant.",
  },
  {
    q: "Le mentor IA remplace-t-il le coach ?",
    a: "Jamais. Le mentor IA accompagne au quotidien : révisions, exercices, plans d'action. Les décisions pédagogiques et les retours personnalisés restent humains.",
  },
];

export default function FaqSection({
  items = FAQ,
  eyebrow = "Questions fréquentes",
  title = "Tout ce que vous",
  accent = "voulez savoir.",
}) {
  if (!items.length) return null;
  return (
    <Reveal>
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-academy-accent/85">{eyebrow}</p>
          <h2 className="mt-4 font-display text-[clamp(1.9rem,4vw,2.8rem)] leading-[1.1] text-academy-fg">
            {title} <span className="italic text-academy-accent">{accent}</span>
          </h2>
        </div>
        <Accordion type="single" collapsible className="w-full">
          {items.map((item, i) => (
            <AccordionItem key={item.q} value={`item-${i}`} className="border-academy-fg/10">
              <AccordionTrigger className="py-5 text-left font-body text-[14.5px] font-medium text-academy-fg hover:no-underline">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="pb-5 text-[13.5px] leading-relaxed text-academy-muted/70">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </Reveal>
  );
}