"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const questions = [
  {
    question: "La plateforme remplace-t-elle les services de la FNE ?",
    answer:
      "Non. La plateforme complète les dispositifs existants de la FNE en facilitant les démarches, l’évaluation et le suivi. Les conseillers et agents restent au cœur de l’accompagnement.",
  },
  {
    question: "Comment se déroule le parcours d’un chercheur d’emploi ?",
    answer:
      "Le parcours peut commencer par la création d’un compte et la constitution d’un dossier professionnel. Il se poursuit avec un diagnostic, une validation par un agent, des propositions de formation ou d’emploi, puis un suivi.",
  },
  {
    question: "Quel est le rôle de Suzanne AI ?",
    answer:
      "Suzanne est une assistante conversationnelle et vocale. Elle peut aider à recueillir les informations du parcours, préparer des entretiens et soutenir les conseillers. Elle ne prend pas les décisions administratives sensibles à la place des agents habilités.",
  },
  {
    question: "Comment les compétences sont-elles évaluées ?",
    answer:
      "Selon le parcours, l’évaluation peut s’appuyer sur des tests, des exercices techniques ou pratiques et des entretiens. Les résultats aident à faire ressortir les compétences démontrées et les besoins à travailler.",
  },
  {
    question: "Les recommandations garantissent-elles un emploi ou une formation ?",
    answer:
      "Non. Les recommandations rapprochent un profil de métiers, de formations ou d’offres qui peuvent correspondre. Elles ne garantissent ni recrutement ni admission : ces décisions dépendent des organismes et employeurs concernés.",
  },
  {
    question: "Que se passe-t-il si un contrôle détecte une anomalie ?",
    answer:
      "Un contrôle automatisé peut signaler une incohérence ou un élément à vérifier. Une alerte n’est pas une preuve de fraude ni une décision de rejet : elle est transmise aux agents compétents pour examen.",
  },
  {
    question: "Qui peut utiliser la plateforme ?",
    answer:
      "Elle s’adresse aux chercheurs d’emploi, aux conseillers et agents FNE, aux entreprises et recruteurs, aux centres de formation ainsi qu’aux responsables chargés du pilotage des programmes.",
  },
];

export function FaqSection() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="bg-[#eef5f0]">
      <div className="mx-auto grid max-w-[1320px] gap-10 px-5 py-16 md:px-10 md:py-24 lg:grid-cols-[0.7fr_1.3fr]">
        <div>
          <p className="text-sm font-semibold tracking-[0.14em] text-[#07834b] uppercase">
            Besoin d’en savoir plus ?
          </p>
          <h2
            id="faq-title"
            className="mt-3 text-3xl leading-tight font-normal tracking-tight md:text-5xl"
          >
            Questions fréquentes
          </h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-[#5b625e]">
            Quelques repères sur l’accompagnement, les outils proposés et la
            place des équipes FNE.
          </p>
        </div>

        <Accordion className="divide-y divide-[#d5dfd8] rounded-xl border border-[#d5dfd8] bg-white px-5 md:px-7">
          {questions.map((item, index) => (
            <AccordionItem key={item.question} value={`faq-${index}`}>
              <AccordionTrigger className="py-5 text-base font-medium hover:no-underline md:text-lg">
                {item.question}
              </AccordionTrigger>
              <AccordionContent className="pb-5 text-sm leading-relaxed text-[#5b625e] md:text-base">
                {item.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
