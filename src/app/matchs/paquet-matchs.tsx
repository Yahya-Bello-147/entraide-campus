"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { demanderContactDepuisMatch } from "@/app/demandes/actions";
import { Icone } from "@/app/icone";
import { Avatar, VignetteCategorie } from "@/app/ui";
import { STYLE_CATEGORIES } from "@/lib/annonces/style-categories";
import type { CategorieAnnonce } from "@/lib/annonces/valider";
import type { Raison } from "@/lib/annonces/matchs";

export type CarteMatch = {
  id: string;
  titre: string;
  description: string;
  categorie: CategorieAnnonce;
  libelleCategorie: string;
  libelleType: string;
  prix: number | null;
  campus: string | null;
  creeLe: string;
  auteurId: string;
  prenom: string;
  photo: string | null;
  score: number;
  raisons: Raison[];
};

const CLE_PASSES = "campuslink-matchs-passes"; // les cartes « passées », mémorisées sur cet appareil seulement
const formatPrix = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const PUCES: Record<Raison["genre"], { couleur: string; signe: string }> = {
  competences: { couleur: "bg-succes", signe: "✓" },
  besoin: { couleur: "bg-succes", signe: "✓" },
  campus: { couleur: "bg-violet", signe: "●" },
  nouveau: { couleur: "bg-rose", signe: "★" },
};

function lirePassesTexte(): string {
  try {
    return localStorage.getItem(CLE_PASSES) ?? "[]";
  } catch {
    return "[]";
  }
}

function lirePasses(): string[] {
  try {
    return JSON.parse(lirePassesTexte());
  } catch {
    return [];
  }
}

function abonnerStockage(rappel: () => void) {
  window.addEventListener("storage", rappel);
  return () => window.removeEventListener("storage", rappel);
}

export function PaquetMatchs({ cartes, avecCompetences }: { cartes: CarteMatch[]; avecCompetences: boolean }) {
  const [file, setFile] = useState(cartes);
  const [sortie, setSortie] = useState<"gauche" | "droite" | null>(null);
  const [aConfirmer, setAConfirmer] = useState<CarteMatch | null>(null);
  const [message, setMessage] = useState<{ texte: string; lien?: string } | null>(null);
  const [enCours, demarrer] = useTransition();
  const [glisse, setGlisse] = useState(0);
  const depart = useRef<number | null>(null);
  const total = cartes.length;

  // Les cartes déjà passées sur cet appareil ne reviennent pas (lues dans le navigateur, jamais sur le serveur).
  const passesTexte = useSyncExternalStore(abonnerStockage, lirePassesTexte, () => "[]");
  const passes = useMemo(() => new Set<string>(JSON.parse(passesTexte)), [passesTexte]);
  const visibles = file.filter((c) => !passes.has(c.id));
  const carte = visibles[0];

  function retirer(direction: "gauche" | "droite") {
    setSortie(direction);
    setTimeout(() => {
      setFile((f) => f.filter((c) => c.id !== carte?.id));
      setSortie(null);
      setGlisse(0);
    }, 320);
  }

  function passer() {
    if (!carte || sortie) return;
    try {
      localStorage.setItem(CLE_PASSES, JSON.stringify([...lirePasses(), carte.id].slice(-200)));
    } catch {}
    setMessage(null);
    retirer("gauche");
  }

  function interesse() {
    if (!carte || sortie) return;
    setAConfirmer(carte);
  }

  function confirmer() {
    const c = aConfirmer;
    if (!c) return;
    demarrer(async () => {
      const r = await demanderContactDepuisMatch(c.id);
      setAConfirmer(null);
      if (r.ok) {
        setMessage({ texte: `Demande envoyée à ${c.prenom} ! Tu verras sa réponse dans « Demandes ».`, lien: "/demandes?onglet=envoyees" });
        retirer("droite");
      } else if (r.profilIncomplet) {
        setMessage({ texte: "Complète d'abord ton profil (prénom, campus, coordonnées) pour contacter quelqu'un.", lien: "/profil?raison=incomplet" });
      } else {
        setMessage({ texte: r.erreur ?? "Une erreur est survenue." });
      }
    });
  }

  // Flèches du clavier : ← passer, → ça m'intéresse.
  useEffect(() => {
    function clavier(e: KeyboardEvent) {
      if (aConfirmer || (e.target as HTMLElement)?.closest("input, textarea")) return;
      if (e.key === "ArrowLeft") passer();
      if (e.key === "ArrowRight") interesse();
    }
    window.addEventListener("keydown", clavier);
    return () => window.removeEventListener("keydown", clavier);
  });

  if (total === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-[20px] border border-ligne bg-white p-10 text-center shadow-[0_6px_18px_rgb(142_102_184/0.08)]">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet/10 text-violet">
          <Icone nom="etincelles" taille={28} />
        </span>
        <p className="text-lg font-extrabold">Pas encore de match pour toi</p>
        <p className="max-w-md text-gray-600">
          {avecCompetences
            ? "Aucune annonce ne correspond à tes compétences ou à tes recherches pour l'instant. Reviens bientôt !"
            : "Ajoute ton CV dans ton profil : l'IA trouve tes compétences, et on te montre où tu peux aider."}
        </p>
        <Link href={avecCompetences ? "/annonces" : "/profil"} className="bouton bouton-principal rounded-xl">
          {avecCompetences ? "Voir toutes les annonces" : "Ajouter mon CV"}
        </Link>
      </div>
    );
  }

  const vus = total - visibles.length;
  const transformation = sortie
    ? `translateX(${sortie === "droite" ? 560 : -560}px) rotate(${sortie === "droite" ? 22 : -22}deg)`
    : `translateX(${glisse}px) rotate(${glisse / 20}deg)`;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex flex-col items-center">
        {carte ? (
          <div className="relative h-[540px] w-full max-w-[440px] select-none [perspective:1400px]">
            {visibles[2] && <div aria-hidden="true" className="absolute inset-0 translate-y-8 scale-90 rounded-[28px] border border-ligne bg-white opacity-50" />}
            {visibles[1] && <div aria-hidden="true" className="absolute inset-0 translate-y-4 scale-95 rounded-[28px] border border-ligne bg-white opacity-80" />}
            <article
              key={carte.id}
              aria-label={`Match ${vus + 1} sur ${total} : ${carte.titre}`}
              className="absolute inset-0 touch-pan-y overflow-hidden rounded-[28px] border border-ligne bg-white shadow-[0_30px_60px_rgb(63_34_110/0.22)] transition-[transform,opacity] duration-300 ease-out"
              style={{ transform: transformation, opacity: sortie ? 0 : 1 }}
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest("a, button")) return;
                depart.current = e.clientX;
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => depart.current !== null && setGlisse(e.clientX - depart.current)}
              onPointerUp={() => {
                if (depart.current === null) return;
                depart.current = null;
                if (glisse > 120) interesse();
                else if (glisse < -120) passer();
                setGlisse(0);
              }}
            >
              {glisse > 60 && (
                <span className="absolute top-6 left-6 z-10 -rotate-12 rounded-xl border-4 border-succes bg-white/90 px-3 py-1 text-xl font-black text-succes">
                  ÇA M&apos;INTÉRESSE
                </span>
              )}
              {glisse < -60 && (
                <span className="absolute top-6 right-6 z-10 rotate-12 rounded-xl border-4 border-gray-400 bg-white/90 px-3 py-1 text-xl font-black text-gray-500">
                  PASSER
                </span>
              )}
              <div className="relative flex h-36 items-end gap-3.5 px-5 pb-4" style={{ background: STYLE_CATEGORIES[carte.categorie].pastille.background }}>
                <VignetteCategorie categorie={carte.categorie} taille={60} />
                <div className="min-w-0">
                  <p className="flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold" style={{ color: STYLE_CATEGORIES[carte.categorie].pastille.color }}>
                      {carte.libelleCategorie}
                    </span>
                    <span className="rounded-full bg-encre px-2.5 py-0.5 text-xs font-bold text-white">{carte.libelleType}</span>
                  </p>
                  {carte.campus && <p className="mt-1.5 text-sm font-bold" style={{ color: STYLE_CATEGORIES[carte.categorie].pastille.color }}>ESP {carte.campus}</p>}
                </div>
                <AnneauScore score={carte.score} />
              </div>
              <div className="flex h-[calc(100%-9rem)] flex-col p-5">
                <h2 className="text-xl leading-snug font-extrabold break-words">{carte.titre}</h2>
                <p className="mt-2 line-clamp-2 text-gray-600">{carte.description}</p>
                <p className="mt-4 mb-2 text-xs font-extrabold tracking-wider text-violet uppercase">Pourquoi ce match</p>
                <ul className="flex flex-col gap-2">
                  {carte.raisons.map((r) => (
                    <li key={r.genre} className="flex items-start gap-2.5 text-sm leading-snug">
                      <span className={`mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-black text-white ${PUCES[r.genre].couleur}`} aria-hidden="true">
                        {PUCES[r.genre].signe}
                      </span>
                      {r.texte}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto flex items-center gap-2.5 border-t border-ligne pt-3">
                  <Avatar prenom={carte.prenom} photo={carte.photo} taille={32} />
                  <Link href={`/etudiants/${carte.auteurId}`} className="font-bold hover:underline">
                    {carte.prenom}
                  </Link>
                  {carte.prix !== null && <b className="ml-auto text-lg">{formatPrix.format(carte.prix)}</b>}
                </div>
              </div>
            </article>
          </div>
        ) : (
          <div className="flex h-[540px] w-full max-w-[440px] flex-col items-center justify-center gap-3 rounded-[28px] border border-dashed border-violet/30 bg-white/60 p-8 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-succes/10 text-succes">
              <Icone nom="coche" taille={28} />
            </span>
            <p className="text-lg font-extrabold">Tu as vu tous tes matchs du jour</p>
            <p className="text-gray-600">Reviens plus tard : de nouvelles annonces arrivent chaque jour.</p>
            <Link href="/annonces" className="bouton bouton-contour rounded-xl">
              Voir toutes les annonces
            </Link>
          </div>
        )}

        {carte && (
          <>
            <div className="mt-7 flex items-start gap-7">
              <BoutonRond libelle="Passer" raccourci="←" onClick={passer} className="border border-ligne bg-white text-gray-600">
                <Icone nom="croix" taille={26} epaisseur={2.5} />
              </BoutonRond>
              <Link href={`/annonces/${carte.id}`} className="flex flex-col items-center gap-1.5 pt-1.5 text-sm font-bold text-gray-600">
                <span className="flex h-12 w-12 items-center justify-center rounded-full border border-ligne bg-white text-violet shadow-md">
                  <Icone nom="recherche" taille={20} />
                </span>
                Voir l&apos;annonce
              </Link>
              <BoutonRond libelle="Ça m'intéresse" raccourci="→" onClick={interesse} className="bg-gradient-to-br from-violet to-rose text-white">
                <Icone nom="coche" taille={28} epaisseur={2.8} />
              </BoutonRond>
            </div>
            <p className="mt-3 text-center text-xs text-gris">Flèches du clavier ou glisser · une confirmation est demandée avant d&apos;envoyer la demande</p>
          </>
        )}

        {message && (
          <p role="status" className="mt-4 flex max-w-[440px] flex-wrap items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-semibold shadow-md">
            {message.texte}
            {message.lien && (
              <Link href={message.lien} className="font-bold text-violet hover:underline">
                Voir →
              </Link>
            )}
          </p>
        )}
      </div>

      <aside className="flex flex-col gap-4">
        <div className="rounded-[20px] border border-ligne bg-white p-5 shadow-[0_6px_18px_rgb(142_102_184/0.08)]">
          <p className="font-extrabold">Ta progression</p>
          <div className="mt-3 flex gap-1.5" aria-hidden="true">
            {cartes.slice(0, 10).map((c, i) => (
              <span key={c.id} className={`h-2 flex-1 rounded-full ${i < vus ? "bg-violet" : "bg-violet/15"}`} />
            ))}
          </div>
          <p className="mt-2 text-sm text-gray-600">{carte ? `Match ${vus + 1} sur ${total}` : `${total} match${total > 1 ? "s" : ""} vu${total > 1 ? "s" : ""}`}</p>
        </div>
        {visibles.length > 1 && (
          <div className="rounded-[20px] border border-ligne bg-white p-5 shadow-[0_6px_18px_rgb(142_102_184/0.08)]">
            <p className="mb-1 font-extrabold">À suivre</p>
            {visibles.slice(1, 4).map((c) => (
              <div key={c.id} className="flex items-center gap-3 border-t border-ligne py-2.5 first-of-type:border-0">
                <VignetteCategorie categorie={c.categorie} taille={36} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold">{c.titre}</span>
                  <span className="block text-xs text-gray-600">{c.libelleCategorie}{c.campus ? ` · ESP ${c.campus}` : ""}</span>
                </span>
                <b className={c.score >= 75 ? "text-succes" : "text-amber-600"}>{c.score} %</b>
              </div>
            ))}
          </div>
        )}
        {!avecCompetences && (
          <Link href="/profil" className="rounded-[20px] bg-gradient-to-br from-violet to-rose p-5 text-white">
            <p className="text-xs font-extrabold tracking-wider opacity-85">AMÉLIORE TES MATCHS</p>
            <p className="mt-2 font-bold">Ajoute ton CV : l&apos;IA trouve tes compétences, et tes matchs deviennent plus précis.</p>
          </Link>
        )}
      </aside>

      {aConfirmer && (
        <div role="dialog" aria-modal="true" aria-labelledby="titre-confirmation" className="fixed inset-0 z-50 flex items-center justify-center bg-encre/40 p-4">
          <div className="w-full max-w-sm rounded-[24px] bg-white p-6 shadow-2xl">
            <p id="titre-confirmation" className="text-lg font-extrabold">Envoyer une demande de contact ?</p>
            <p className="mt-2 text-gray-600">
              {aConfirmer.prenom} recevra ta demande pour « {aConfirmer.titre} ». Vos coordonnées ne seront partagées que si {aConfirmer.prenom} accepte.
            </p>
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setAConfirmer(null)} className="bouton bouton-contour flex-1 rounded-xl" disabled={enCours}>
                Annuler
              </button>
              <button type="button" onClick={confirmer} className="bouton bouton-principal flex-1 rounded-xl" disabled={enCours} autoFocus>
                {enCours ? "Envoi…" : "Envoyer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AnneauScore({ score }: { score: number }) {
  const couleur = score >= 75 ? "#059669" : score >= 50 ? "#d97706" : "#8e66b8";
  return (
    <div
      className="absolute top-4 right-4 flex h-20 w-20 items-center justify-center rounded-full"
      style={{ background: `conic-gradient(${couleur} 0 ${score}%, #e5e7eb ${score}% 100%)` }}
      aria-label={`${score} % compatible`}
    >
      <div className="flex h-16 w-16 flex-col items-center justify-center rounded-full bg-white">
        <b className="text-xl leading-none" style={{ color: couleur }}>
          {score}%
        </b>
        <span className="text-[10px] font-extrabold text-gray-600">compatible</span>
      </div>
    </div>
  );
}

function BoutonRond({ libelle, raccourci, onClick, className, children }: { libelle: string; raccourci: string; onClick: () => void; className: string; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="flex flex-col items-center gap-1.5 text-sm font-bold text-gray-600">
      <span className={`flex h-16 w-16 items-center justify-center rounded-full shadow-lg transition hover:scale-105 active:scale-95 ${className}`}>{children}</span>
      {libelle} {raccourci}
    </button>
  );
}
