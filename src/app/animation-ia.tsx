"use client";

import { useEffect, useState } from "react";

// Animation affichée pendant que l'IA travaille (retour du prof du 19 nov) :
// une étincelle qui tourne, des phrases qui changent toutes les 2 s, et une barre qui avance.
// Rien ne bouge pour les personnes qui ont demandé à réduire les animations (les phrases changent quand même).
export function AnimationIA({ etapes }: { etapes: string[] }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const minuteur = setInterval(() => setIndex((i) => Math.min(i + 1, etapes.length - 1)), 2200);
    return () => clearInterval(minuteur);
  }, [etapes.length]);

  return (
    <div role="status" aria-live="polite" className="flex items-center gap-4 rounded-2xl border border-violet/20 bg-white p-4 shadow-[0_8px_24px_rgb(142_102_184/0.15)]">
      <span className="relative flex h-12 w-12 shrink-0 items-center justify-center" aria-hidden="true">
        <span className="ia-halo absolute inset-0 rounded-full bg-gradient-to-br from-violet to-rose opacity-25" />
        <svg viewBox="0 0 32 32" className="ia-tourne relative h-8 w-8">
          <defs>
            <linearGradient id="ia-degrade" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#8e66b8" />
              <stop offset="1" stopColor="#ef476f" />
            </linearGradient>
          </defs>
          <path d="M16 3l3.2 9.8L29 16l-9.8 3.2L16 29l-3.2-9.8L3 16l9.8-3.2z" fill="url(#ia-degrade)" />
          <path d="M26 3l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" fill="#ffd166" />
        </svg>
      </span>
      <div className="min-w-0 flex-1">
        <p key={index} className="ia-texte font-bold text-encre">
          {etapes[index]}
        </p>
        <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-violet/10">
          <span className="ia-barre block h-full w-1/3 rounded-full bg-gradient-to-r from-violet to-rose" />
        </span>
      </div>
    </div>
  );
}

export const ETAPES_CV = ["L'IA lit ton CV…", "Elle repère tes compétences…", "Elle prépare la liste pour toi…", "Presque fini…"];
export const ETAPES_REDACTION = ["L'assistant lit ta description…", "Il choisit la catégorie et le titre…", "Il rédige ton annonce…", "Presque fini…"];
export const ETAPES_VERIFICATION = [
  "L'assistant vérifie ton annonce…",
  "Il cherche des coordonnées cachées…",
  "Il protège ta vie privée…",
  "Presque fini…",
];
