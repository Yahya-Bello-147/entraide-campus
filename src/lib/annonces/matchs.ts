// « Matchs » (retour du prof : pousser les autres propositions) : les annonces des autres qui collent à moi,
// avec un score de 0 à 99 et des raisons lisibles. Règle simple et explicable (pas d'IA), dans les deux sens :
// - une annonce « Je cherche » qui correspond à mes compétences  → je peux aider ;
// - une annonce « Je propose » qui répond à une de mes annonces « Je cherche » → elle peut m'aider.
import { correspondance } from "./correspondance.ts";

export type Candidat = {
  id: string;
  titre: string;
  description: string;
  categorie: string;
  type: string;
  statut: string;
  auteur_id: string;
  created_at: string;
  campusAuteur: string | null;
};

export type MaRecherche = { titre: string; description: string; categorie: string };

export type Contexte = {
  moi: string;
  competences: string[];
  mesRecherches: MaRecherche[];
  monCampus: string | null;
  dejaDemandees: Set<string>;
  maintenant?: number;
};

export type Raison = { genre: "competences" | "besoin" | "campus" | "nouveau"; texte: string };
export type Match<C extends Candidat = Candidat> = { annonce: C; score: number; raisons: Raison[] };

const HEURE = 60 * 60 * 1000;

function liste(mots: string[]) {
  const choisis = mots.slice(0, 2);
  return choisis.length === 2 ? `${choisis[0]} et ${choisis[1]}` : choisis[0];
}

export function calculerMatchs<C extends Candidat>(ctx: Contexte, candidats: C[], nombre = 10): Match<C>[] {
  const maintenant = ctx.maintenant ?? Date.now();
  const resultats: Match<C>[] = [];

  for (const annonce of candidats) {
    if (annonce.auteur_id === ctx.moi || annonce.statut !== "active" || ctx.dejaDemandees.has(annonce.id)) continue;

    const raisons: Raison[] = [];
    let base = 0;

    if (annonce.type === "cherche" && ctx.competences.length > 0) {
      const c = correspondance(ctx.competences, annonce);
      if (c.score > 0) {
        base = Math.min(60, 32 + c.score * 6);
        raisons.push({ genre: "competences", texte: `Tu as validé ${liste(c.competences)} : c'est ce que demande cette annonce.` });
      }
    }

    if (annonce.type === "propose") {
      for (const r of ctx.mesRecherches) {
        const memeCategorie = r.categorie === annonce.categorie && r.categorie !== "autre";
        const mots = correspondance([r.titre], annonce).score;
        if (memeCategorie || mots > 0) {
          const points = Math.min(60, 30 + (memeCategorie ? 14 : 0) + mots * 6);
          if (points > base) {
            base = points;
            raisons.splice(0, raisons.length, { genre: "besoin", texte: `Tu cherches « ${r.titre} » : cette annonce peut t'aider.` });
          }
        }
      }
    }

    if (base === 0) continue;

    let score = base;
    if (ctx.monCampus && annonce.campusAuteur === ctx.monCampus) {
      score += 22;
      raisons.push({ genre: "campus", texte: `Même campus que toi : ESP ${ctx.monCampus}.` });
    }
    const age = maintenant - new Date(annonce.created_at).getTime();
    if (age >= 0 && age < 48 * HEURE) {
      score += 15;
      const heures = Math.max(1, Math.round(age / HEURE));
      raisons.push({ genre: "nouveau", texte: `Publiée il y a ${heures} heure${heures > 1 ? "s" : ""} : sois parmi les premiers à répondre.` });
    } else if (age >= 0 && age < 7 * 24 * HEURE) {
      score += 6;
    }

    resultats.push({ annonce, score: Math.min(99, score), raisons });
  }

  return resultats.sort((a, b) => b.score - a.score).slice(0, nombre);
}
