import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { demanderContact } from "@/app/demandes/actions";
import { Icone } from "@/app/icone";
import { STYLE_CATEGORIES } from "@/lib/annonces/style-categories";
import { Avatar, PastilleCategorie, VignetteCategorie } from "@/app/ui";
import { TYPES, type CategorieAnnonce, type TypeAnnonce } from "@/lib/annonces/valider";

const formatPrix = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 2 });
const formatMois = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" });

type AnnonceProfil = { id: string; titre: string; categorie: CategorieAnnonce; type: TypeAnnonce; prix: number | null };

// La page « profil » d'un étudiant, vue par les autres. Jamais ses coordonnées (règle d'or n°1) :
// on ne lit ici que la table « profils » (pas « coordonnees ») et ses annonces actives.
export default async function PageEtudiant({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();

  const [{ data: profil }, { data: annonces }, { data: mesDemandes }] = await Promise.all([
    supabase.from("profils").select("prenom, campus, presentation, photo, competences, created_at").eq("id", id).maybeSingle(),
    supabase
      .from("annonces")
      .select("id, titre, categorie, type, prix")
      .eq("auteur_id", id)
      .eq("statut", "active")
      .order("created_at", { ascending: false }),
    supabase.from("demandes_contact").select("annonce_id").eq("demandeur_id", user.id),
  ]);
  if (!profil) notFound();

  const estMoi = id === user.id;
  const prenom = profil.prenom as string;
  const competences = (profil.competences as string[] | null) ?? [];
  const dejaDemande = new Set((mesDemandes ?? []).map((d) => d.annonce_id as string));
  const liste = (annonces ?? []) as AnnonceProfil[];

  const BLOC = "rounded-[20px] border border-ligne bg-white shadow-[0_6px_18px_rgb(142_102_184/0.08)]";

  return (
    // Page d'un étudiant « même style » (maquette du 26 nov) : même en-tête que « Mon profil ».
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6 lg:py-8">
      <header className={`${BLOC} flex flex-wrap items-center gap-4 p-5 sm:p-6`}>
        <span className="rounded-full border-4 border-violet/15">
          <Avatar prenom={prenom} photo={profil.photo as string | null} taille={76} />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="titre truncate text-3xl">{prenom}</h1>
          <p className="mt-1 text-gris">
            {profil.campus && <b className="text-violet">ESP {profil.campus as string} · </b>}
            membre depuis {formatMois.format(new Date(profil.created_at as string))}
          </p>
          {profil.presentation && <p className="mt-2 max-w-2xl text-base break-words text-gray-700">« {profil.presentation as string} »</p>}
        </div>
        {estMoi && (
          <Link href="/profil" className="bouton bouton-principal rounded-xl">
            <Icone nom="crayon" taille={18} />
            Modifier mon profil
          </Link>
        )}
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <section className={`${BLOC} p-5`}>
            <h2 className="mb-3 text-lg font-extrabold">{estMoi ? "Mes compétences" : "Ses compétences"}</h2>
            {competences.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {competences.map((c) => (
                  <span key={c} className="rounded-full bg-violet/10 px-3 py-1 text-sm font-semibold text-indigo">
                    {c}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-gray-600">Pas encore de compétences indiquées.</p>
            )}
          </section>
          {!estMoi && (
            <p className={`${BLOC} flex items-start gap-3 bg-violet/5 p-5 text-sm leading-relaxed`}>
              <Icone nom="cadenas" taille={20} className="mt-0.5 shrink-0 text-violet" />
              Ses coordonnées restent cachées. Elles apparaissent seulement quand {prenom} accepte ta demande de contact.
            </p>
          )}
        </div>

        <section className="min-w-0">
          <h2 className="mb-3 text-lg font-extrabold">{estMoi ? "Mes annonces" : "Ses annonces"}</h2>
          {liste.length === 0 ? (
            <p className={`${BLOC} p-5 text-gray-600`}>Aucune annonce en ce moment.</p>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {liste.map((a) => {
                const style = STYLE_CATEGORIES[a.categorie];
                return (
                  <li key={a.id} className={`${BLOC} carte-3d relative flex flex-col overflow-hidden`}>
                    <div className="flex items-center gap-3 px-4 py-3" style={{ background: style.pastille.background }}>
                      <VignetteCategorie categorie={a.categorie} taille={40} />
                      <PastilleCategorie categorie={a.categorie} />
                      {a.prix !== null && (
                        <span className="ml-auto rounded-xl bg-white px-2.5 py-1 font-extrabold shadow-sm">{formatPrix.format(a.prix)}</span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col gap-3 p-4">
                      <Link href={`/annonces/${a.id}`} className="font-bold break-words after:absolute after:inset-0 hover:text-indigo">
                        {a.titre}
                      </Link>
                      <div className="relative z-10 mt-auto flex items-center justify-between gap-2">
                        <span className="text-sm text-gray-600">{TYPES[a.type]}</span>
                        {!estMoi &&
                          (dejaDemande.has(a.id) ? (
                            <Link href="/demandes?onglet=envoyees" className="rounded-xl bg-gray-100 px-3 py-1.5 text-xs font-bold text-gray-700">
                              Demande envoyée
                            </Link>
                          ) : (
                            <form action={demanderContact}>
                              <input type="hidden" name="annonceId" value={a.id} />
                              <button type="submit" className="rounded-xl bg-rose px-3 py-1.5 text-sm font-bold text-white hover:brightness-110">
                                Contacter
                              </button>
                            </form>
                          ))}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
