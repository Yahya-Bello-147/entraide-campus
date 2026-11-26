import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { deconnexion } from "@/app/auth/actions";
import Link from "next/link";
import { Icone } from "@/app/icone";
import { Avatar } from "@/app/ui";
import { FormulaireProfil } from "./formulaire-profil";
import { PhotoProfil } from "./photo-profil";
import { ProfilIA } from "./profil-ia";

const formatMois = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" });

export default async function PageProfil({
  searchParams,
}: {
  searchParams: Promise<{ [cle: string]: string | string[] | undefined }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");

  const [{ data: profil }, { data: coordonnees }, { raison }] = await Promise.all([
    supabase.from("profils").select("prenom, competences, campus, presentation, photo, created_at").eq("id", user.id).maybeSingle(),
    supabase.from("coordonnees").select("email, telephone").eq("user_id", user.id).maybeSingle(),
    searchParams,
  ]);
  const prenom = (profil?.prenom as string | undefined) ?? null;
  const campus = (profil?.campus as string | null | undefined) ?? null;
  const photo = (profil?.photo as string | null | undefined) ?? null;

  const BLOC = "rounded-[20px] border border-ligne bg-white shadow-[0_6px_18px_rgb(142_102_184/0.08)]";

  return (
    // Mon profil « même style » (maquette du 26 nov) : carte d'en-tête, puis 2 colonnes alignées.
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6 lg:py-8">
      <header className={`${BLOC} flex flex-wrap items-center gap-4 p-5 sm:p-6`}>
        <span className="rounded-full border-4 border-violet/15">
          <Avatar prenom={prenom} photo={photo} taille={76} />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="titre truncate text-3xl">{prenom ?? "Mon profil"}</h1>
          <p className="mt-1 truncate text-gris">
            {campus && <b className="text-violet">ESP {campus} · </b>}
            {user.email}
            {profil?.created_at && ` · membre depuis ${formatMois.format(new Date(profil.created_at as string))}`}
          </p>
        </div>
        <div className="flex gap-2">
          {profil && (
            <Link href={`/etudiants/${user.id}`} className="bouton bouton-contour hidden rounded-xl sm:inline-flex">
              Voir mon profil public
            </Link>
          )}
          <form action={deconnexion}>
            <button type="submit" className="bouton rounded-xl bg-encre text-white hover:bg-encre/90">
              <Icone nom="sortie" taille={18} />
              <span className="hidden sm:inline">Se déconnecter</span>
            </button>
          </form>
        </div>
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-4">
          {raison === "incomplet" && !(campus && coordonnees) && (
            <p role="alert" className="alerte-erreur">
              Complète d&apos;abord ton profil : ton prénom et ton campus s&apos;afficheront sur tes annonces, et tes coordonnées
              seront partagées après accord.
            </p>
          )}
          <section className={`${BLOC} p-5 sm:p-6`}>
            <h2 className="mb-4 text-lg font-extrabold">Mes informations</h2>
            <div className="mb-5 border-b border-ligne pb-5">
              <PhotoProfil prenom={prenom} photo={photo} />
            </div>
            <FormulaireProfil
              initial={{
                prenom: profil?.prenom ?? "",
                email: coordonnees?.email ?? user.email ?? "",
                telephone: coordonnees?.telephone ?? "",
                campus: campus ?? "",
                presentation: (profil?.presentation as string | null | undefined) ?? "",
              }}
            />
          </section>
        </div>

        <section className={`${BLOC} min-w-0 p-5 sm:p-6`}>
          <h2 className="mb-1 flex items-center gap-2 text-lg font-extrabold">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-or text-encre">
              <Icone nom="etincelles" taille={17} />
            </span>
            Mes compétences
          </h2>
          <p className="mb-5 text-sm text-gris">Dépose ton CV : l&apos;IA propose tes compétences, tu les relis et tu valides.</p>
          <ProfilIA competencesActuelles={(profil?.competences as string[] | undefined) ?? []} />
        </section>
      </div>
    </main>
  );
}
