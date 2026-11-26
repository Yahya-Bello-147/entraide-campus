import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { calculerMatchs, type Candidat } from "@/lib/annonces/matchs";
import { CATEGORIES, TYPES, type CategorieAnnonce, type TypeAnnonce } from "@/lib/annonces/valider";
import { Icone } from "@/app/icone";
import { PaquetMatchs, type CarteMatch } from "./paquet-matchs";

// « Matchs » (retour du prof : pousser les autres propositions) : une carte à la fois, avec un score
// de compatibilité et les raisons du match. Le calcul se fait ici, côté serveur, sur des données
// que l'étudiant voit déjà (annonces actives, prénoms, campus, compétences).
export default async function PageMatchs({ searchParams }: { searchParams: Promise<{ publiee?: string }> }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");

  const [{ publiee }, { data: profil }, { data: mesRecherches }, { data: annonces }, { data: mesDemandes }] = await Promise.all([
    searchParams,
    supabase.from("profils").select("competences, campus").eq("id", user.id).maybeSingle(),
    supabase.from("annonces").select("titre, description, categorie").eq("auteur_id", user.id).eq("type", "cherche").eq("statut", "active"),
    supabase
      .from("annonces")
      .select("id, titre, description, categorie, type, statut, auteur_id, prix, created_at")
      .eq("statut", "active")
      .neq("auteur_id", user.id)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.from("demandes_contact").select("annonce_id").eq("demandeur_id", user.id),
  ]);

  const auteurs = [...new Set((annonces ?? []).map((a) => a.auteur_id as string))];
  const { data: profils } = auteurs.length
    ? await supabase.from("profils").select("id, prenom, photo, campus").in("id", auteurs)
    : { data: [] };
  const profilDe = new Map((profils ?? []).map((p) => [p.id as string, p]));

  const competences = (profil?.competences as string[] | null) ?? [];
  const candidats = (annonces ?? []).map((a) => ({
    ...(a as Omit<Candidat, "campusAuteur"> & { prix: number | null }),
    campusAuteur: (profilDe.get(a.auteur_id as string)?.campus as string | null) ?? null,
  }));
  const matchs = calculerMatchs(
    {
      moi: user.id,
      competences,
      mesRecherches: (mesRecherches ?? []) as { titre: string; description: string; categorie: string }[],
      monCampus: (profil?.campus as string | null) ?? null,
      dejaDemandees: new Set((mesDemandes ?? []).map((d) => d.annonce_id as string)),
    },
    candidats,
  );

  const cartes: CarteMatch[] = matchs.map(({ annonce, score, raisons }) => {
    const auteur = profilDe.get(annonce.auteur_id);
    return {
      id: annonce.id,
      titre: annonce.titre,
      description: annonce.description,
      categorie: annonce.categorie as CategorieAnnonce,
      libelleCategorie: CATEGORIES[annonce.categorie as CategorieAnnonce],
      libelleType: TYPES[annonce.type as TypeAnnonce],
      prix: annonce.prix,
      campus: annonce.campusAuteur,
      creeLe: annonce.created_at,
      auteurId: annonce.auteur_id,
      prenom: (auteur?.prenom as string | undefined) ?? "Un étudiant",
      photo: (auteur?.photo as string | null | undefined) ?? null,
      score,
      raisons,
    };
  });

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6 lg:py-8">
      {publiee === "1" && (
        <p role="status" className="flex items-center gap-3 rounded-[20px] border border-succes/30 bg-white p-4 shadow-[0_6px_18px_rgb(142_102_184/0.08)]">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-succes text-white">
            <Icone nom="coche" taille={20} />
          </span>
          <span>
            <b className="block">Ton annonce est en ligne !</b>
            <span className="text-gray-600">Voici les étudiants avec qui ça peut matcher : contacte-les sans attendre.</span>
          </span>
          <Link href="/annonces?mes=1" className="bouton bouton-contour ml-auto hidden rounded-xl sm:inline-flex">
            Voir mon annonce
          </Link>
        </p>
      )}
      <header>
        <p className="text-sm font-extrabold tracking-wider text-violet uppercase">Choisis pour toi</p>
        <h1 className="titre mt-1 text-3xl">Tes matchs du jour</h1>
        <p className="mt-1 text-gris">Les annonces qui collent à tes compétences et à ce que tu cherches. Passe ou montre ton intérêt.</p>
      </header>
      <PaquetMatchs cartes={cartes} avecCompetences={competences.length > 0} />
    </main>
  );
}
