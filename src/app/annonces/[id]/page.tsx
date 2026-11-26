import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { demanderContact } from "@/app/demandes/actions";
import { changerStatut } from "../actions";
import { Icone } from "@/app/icone";
import { Avatar, PastilleCategorie, VignetteCategorie } from "@/app/ui";
import { TYPES, type CategorieAnnonce, type TypeAnnonce } from "@/lib/annonces/valider";
import { STYLE_CATEGORIES } from "@/lib/annonces/style-categories";

const STATUT_DEMANDE = {
  en_attente: { texte: "Demande envoyée, en attente de réponse", icone: "horloge" },
  acceptee: { texte: "Demande acceptée : voir les coordonnées", icone: "cadenasOuvert" },
  refusee: { texte: "Demande refusée", icone: "croix" },
} as const;

const formatPrix = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 2 });
const formatDate = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" });

export default async function PageAnnonce({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");

  const { data: annonce } = await supabase
    .from("annonces")
    .select("id, auteur_id, type, categorie, titre, description, prix, lieu, statut, created_at")
    .eq("id", id)
    .maybeSingle();
  if (!annonce) notFound();

  const estAuteur = annonce.auteur_id === user.id;
  const pourvue = annonce.statut === "pourvue";
  const [{ data: profil }, { data: maDemande }] = await Promise.all([
    supabase.from("profils").select("prenom, competences, photo, campus").eq("id", annonce.auteur_id).maybeSingle(),
    supabase.from("demandes_contact").select("statut").eq("annonce_id", id).eq("demandeur_id", user.id).maybeSingle(),
  ]);
  const libellePourvue = annonce.categorie === "objets" ? "vendue" : "pourvue";
  const prenom = (profil?.prenom as string | undefined) ?? "Un étudiant";
  const competences = ((profil?.competences as string[] | undefined) ?? []).slice(0, 5);
  const statut = maDemande ? STATUT_DEMANDE[maDemande.statut as keyof typeof STATUT_DEMANDE] : null;

  const style = STYLE_CATEGORIES[annonce.categorie as CategorieAnnonce];
  const BLOC = "rounded-[20px] border border-ligne bg-white shadow-[0_6px_18px_rgb(142_102_184/0.08)]";

  return (
    // Détail d'une annonce « même style » (maquette du 26 nov) : bande de couleur, carte de l'auteur, carte d'action.
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6 lg:py-8">
      <Link href="/annonces" className="inline-flex items-center gap-1 self-start text-sm font-bold text-gray-600 hover:text-encre">
        <Icone nom="retour" taille={18} />
        Toutes les annonces
      </Link>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <article className={`${BLOC} min-w-0 overflow-hidden ${estAuteur ? "ring-2 ring-violet" : ""}`}>
          <div className="flex flex-wrap items-center gap-3.5 px-5 py-5 sm:px-6" style={{ background: style.pastille.background }}>
            <VignetteCategorie categorie={annonce.categorie as CategorieAnnonce} taille={56} />
            <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
              <PastilleCategorie categorie={annonce.categorie as CategorieAnnonce} />
              <span className="rounded-full bg-encre px-2.5 py-1 text-xs font-bold text-white">{TYPES[annonce.type as TypeAnnonce]}</span>
              {pourvue && (
                <span className="rounded-full bg-indigo px-2.5 py-1 text-xs font-bold text-white">
                  {libellePourvue[0].toUpperCase() + libellePourvue.slice(1)}
                </span>
              )}
              {estAuteur && <span className="rounded-full bg-violet px-2.5 py-1 text-xs font-bold text-white">Mon annonce</span>}
            </div>
            {annonce.prix !== null && (
              <span className="rounded-xl bg-white px-3.5 py-1.5 text-2xl font-extrabold shadow-sm">{formatPrix.format(annonce.prix)}</span>
            )}
          </div>
          <div className="p-5 sm:p-6">
            <h1 className="titre text-3xl break-words">{annonce.titre}</h1>
            <p className="mt-4 text-base leading-relaxed break-words whitespace-pre-line text-gray-700">{annonce.description}</p>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-ligne pt-4 text-sm text-gray-600">
              {annonce.lieu && (
                <span className="flex items-center gap-1.5">
                  <Icone nom="epingle" taille={16} />
                  {annonce.lieu}
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <Icone nom="horloge" taille={16} />
                Publiée le {formatDate.format(new Date(annonce.created_at))}
              </span>
            </div>
          </div>
        </article>

        <aside className="flex min-w-0 flex-col gap-5">
          <div className={`${BLOC} p-5`}>
            <div className="flex items-center gap-3">
              <Avatar prenom={prenom} photo={profil?.photo as string | null | undefined} taille={52} />
              <div className="min-w-0">
                <p className="text-xs font-bold tracking-wider text-gris uppercase">Publiée par</p>
                <Link href={`/etudiants/${annonce.auteur_id}`} className="block truncate text-lg font-bold text-indigo hover:underline">
                  {estAuteur ? "Moi" : prenom}
                </Link>
                {profil?.campus && <p className="text-sm text-gray-600">ESP {profil.campus as string}</p>}
              </div>
            </div>
            {competences.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {competences.map((c) => (
                  <span key={c} className="rounded-full bg-succes/10 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                    {c}
                  </span>
                ))}
              </div>
            )}
            {!estAuteur && (
              <Link href={`/etudiants/${annonce.auteur_id}`} className="bouton bouton-contour mt-4 w-full rounded-xl">
                Voir son profil
              </Link>
            )}
          </div>

          <div className={`${BLOC} flex flex-col gap-3 p-5`}>
            {estAuteur ? (
              <>
                <Link href={`/annonces/${id}/modifier`} className="bouton bouton-principal rounded-xl">
                  <Icone nom="crayon" taille={18} />
                  Modifier
                </Link>
                <form action={changerStatut}>
                  <input type="hidden" name="annonceId" value={id} />
                  <input type="hidden" name="statut" value={pourvue ? "active" : "pourvue"} />
                  <button type="submit" className="bouton bouton-contour w-full rounded-xl">
                    <Icone nom={pourvue ? "fleche" : "coche"} taille={18} />
                    {pourvue ? "Remettre en ligne" : `Marquer comme ${libellePourvue}`}
                  </button>
                </form>
                <Link href={`/annonces/${id}/supprimer`} className="bouton rounded-xl text-sm text-erreur hover:bg-red-50">
                  <Icone nom="poubelle" taille={17} />
                  Supprimer l&apos;annonce
                </Link>
              </>
            ) : statut ? (
              <Link href="/demandes?onglet=envoyees" className="flex items-center gap-2 rounded-2xl bg-gray-50 p-4 text-sm font-semibold text-gray-700 hover:bg-gray-100">
                <Icone nom={statut.icone} taille={18} />
                {statut.texte}
              </Link>
            ) : pourvue ? (
              <p className="rounded-2xl bg-gray-50 p-4 text-sm font-semibold text-gray-700">
                Cette annonce est {libellePourvue} : elle ne reçoit plus de demande.
              </p>
            ) : (
              <>
                <form action={demanderContact}>
                  <input type="hidden" name="annonceId" value={id} />
                  <button type="submit" className="bouton bouton-principal w-full rounded-xl py-3.5 text-base">
                    Demander le contact
                  </button>
                </form>
                <p className="flex items-start gap-2 text-sm text-gray-600">
                  <Icone nom="cadenas" taille={15} className="mt-0.5 shrink-0" />
                  {prenom} verra ta demande. Vos coordonnées seront partagées seulement si {prenom} accepte.
                </p>
              </>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
