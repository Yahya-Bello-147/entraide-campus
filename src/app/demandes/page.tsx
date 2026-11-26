import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Icone } from "@/app/icone";
import { Avatar, EtatVide } from "@/app/ui";
import { repondreDemande } from "./actions";

type Demande = {
  id: string;
  statut: "en_attente" | "acceptee" | "refusee";
  demandeur_id: string;
  destinataire_id: string;
  created_at: string;
  annonces: { titre: string } | null;
};

type Coordonnees = { user_id: string; email: string; telephone: string | null };

const STATUTS = {
  en_attente: { texte: "En attente", style: "bg-amber-100 text-amber-900" },
  acceptee: { texte: "Acceptée", style: "bg-emerald-100 text-emerald-900" },
  refusee: { texte: "Refusée", style: "bg-gray-100 text-gray-700" },
} as const;
const formatDate = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });

// Page Demandes « même style » (maquette du 26 nov) : onglets Reçues / Envoyées, une ligne par demande.
export default async function PageDemandes({ searchParams }: { searchParams: Promise<{ onglet?: string }> }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");

  const [{ onglet }, { data }] = await Promise.all([
    searchParams,
    supabase
      .from("demandes_contact")
      .select("id, statut, demandeur_id, destinataire_id, created_at, annonces(titre)")
      .order("created_at", { ascending: false }),
  ]);
  const demandes = (data ?? []) as unknown as Demande[];

  // Prénoms et coordonnées des autres personnes. La base ne renvoie les coordonnées
  // que si une demande a été acceptée (règle d'or n°1) : rien à filtrer ici.
  const autres = [...new Set(demandes.map((d) => (d.demandeur_id === user.id ? d.destinataire_id : d.demandeur_id)))];
  const [{ data: profils }, { data: coordonnees }] = await Promise.all([
    supabase.from("profils").select("id, prenom, photo").in("id", autres),
    supabase.from("coordonnees").select("user_id, email, telephone").in("user_id", autres),
  ]);
  const prenomDe = new Map((profils ?? []).map((p) => [p.id as string, p.prenom as string]));
  const photoDe = new Map((profils ?? []).map((p) => [p.id as string, p.photo as string | null]));
  const coord = new Map(((coordonnees ?? []) as Coordonnees[]).map((c) => [c.user_id, c]));

  const recues = demandes.filter((d) => d.destinataire_id === user.id);
  const envoyees = demandes.filter((d) => d.demandeur_id === user.id);
  const voirEnvoyees = onglet === "envoyees";
  const enAttente = recues.filter((d) => d.statut === "en_attente");
  const recuesTraitees = recues.filter((d) => d.statut !== "en_attente");

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6 lg:py-8">
      <header>
        <h1 className="titre text-3xl">Demandes de contact</h1>
        <p className="mt-1 text-gris">Accepte une demande pour partager tes coordonnées et ouvrir la conversation.</p>
      </header>

      <nav aria-label="Onglets" className="flex self-start rounded-xl border border-ligne bg-white p-1">
        <Onglet href="/demandes" actif={!voirEnvoyees}>
          Reçues
          {enAttente.length > 0 && <span className="ml-1.5 rounded-full bg-rose px-1.5 text-xs text-white">{enAttente.length}</span>}
        </Onglet>
        <Onglet href="/demandes?onglet=envoyees" actif={voirEnvoyees}>
          Envoyées ({envoyees.length})
        </Onglet>
      </nav>

      {!voirEnvoyees &&
        (recues.length === 0 ? (
          <EtatVide icone="boite" titre="Aucune demande reçue" texte="Quand quelqu'un voudra te contacter pour une annonce, sa demande apparaîtra ici." />
        ) : (
          <>
            {enAttente.length > 0 && (
              <Bloc titre="En attente de ta réponse">
                {enAttente.map((d) => (
                  <LigneDemande key={d.id} d={d} autreId={d.demandeur_id} prenomDe={prenomDe} photoDe={photoDe}>
                    <form action={repondreDemande} className="flex gap-2">
                      <input type="hidden" name="demandeId" value={d.id} />
                      <button name="reponse" value="acceptee" className="bouton bouton-principal min-h-0 rounded-xl px-4 py-2 text-sm">
                        Accepter
                      </button>
                      <button name="reponse" value="refusee" className="bouton bouton-contour min-h-0 rounded-xl px-4 py-2 text-sm">
                        Refuser
                      </button>
                    </form>
                  </LigneDemande>
                ))}
                <p className="flex items-center gap-2 border-t border-ligne px-5 py-3 text-sm text-gris">
                  <Icone nom="cadenas" taille={15} />
                  Tes coordonnées restent cachées tant que tu n&apos;as pas accepté.
                </p>
              </Bloc>
            )}
            {recuesTraitees.length > 0 && (
              <Bloc titre="Déjà traitées">
                {recuesTraitees.map((d) => (
                  <Traitee key={d.id} d={d} autreId={d.demandeur_id} prenomDe={prenomDe} photoDe={photoDe} coord={coord} />
                ))}
              </Bloc>
            )}
          </>
        ))}

      {voirEnvoyees &&
        (envoyees.length === 0 ? (
          <EtatVide
            icone="envoyer"
            titre="Aucune demande envoyée"
            texte="Trouve une annonce qui t'intéresse et demande le contact."
            action={
              <Link href="/annonces" className="bouton bouton-principal">
                Voir les annonces
              </Link>
            }
          />
        ) : (
          <Bloc titre="Mes demandes envoyées">
            {envoyees.map((d) =>
              d.statut === "en_attente" ? (
                <LigneDemande key={d.id} d={d} autreId={d.destinataire_id} prenomDe={prenomDe} photoDe={photoDe}>
                  <Statut statut={d.statut} />
                </LigneDemande>
              ) : (
                <Traitee key={d.id} d={d} autreId={d.destinataire_id} prenomDe={prenomDe} photoDe={photoDe} coord={coord} />
              ),
            )}
          </Bloc>
        ))}
    </main>
  );
}

function Onglet({ href, actif, children }: { href: string; actif: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={actif ? "page" : undefined}
      className={`flex items-center rounded-lg px-4 py-2 text-sm font-bold ${actif ? "bg-encre text-white" : "text-gray-600 hover:bg-violet/5"}`}
    >
      {children}
    </Link>
  );
}

function Bloc({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[20px] border border-ligne bg-white shadow-[0_6px_18px_rgb(142_102_184/0.08)]">
      <h2 className="px-5 py-4 text-lg font-extrabold">{titre}</h2>
      {children}
    </section>
  );
}

type Profils = { prenomDe: Map<string, string>; photoDe: Map<string, string | null> };

function LigneDemande({
  d,
  autreId,
  prenomDe,
  photoDe,
  children,
}: { d: Demande; autreId: string; children: React.ReactNode } & Profils) {
  const prenom = prenomDe.get(autreId) ?? "Quelqu'un";
  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-ligne px-5 py-4 sm:flex-nowrap">
      <Avatar prenom={prenom} photo={photoDe.get(autreId)} taille={44} />
      <div className="min-w-0 flex-1">
        <Link href={`/etudiants/${autreId}`} className="font-bold text-indigo hover:underline">
          {prenom}
        </Link>
        <p className="truncate text-sm text-gray-600">
          « {d.annonces?.titre ?? "annonce supprimée"} » · {formatDate.format(new Date(d.created_at))}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">{children}</div>
    </div>
  );
}

function Traitee({ d, autreId, prenomDe, photoDe, coord }: { d: Demande; autreId: string; coord: Map<string, Coordonnees> } & Profils) {
  const prenom = prenomDe.get(autreId) ?? "Quelqu'un";
  const c = coord.get(autreId);
  return (
    <div>
      <LigneDemande d={d} autreId={autreId} prenomDe={prenomDe} photoDe={photoDe}>
        <Statut statut={d.statut} />
        {d.statut === "acceptee" && (
          <Link href={`/messages/${d.id}`} className="bouton bouton-principal min-h-0 rounded-xl px-4 py-2 text-sm">
            <Icone nom="message" taille={16} />
            Écrire
          </Link>
        )}
      </LigneDemande>
      {d.statut === "acceptee" && (
        <div className="mx-5 mb-4 -mt-1 flex flex-wrap gap-x-6 gap-y-1 rounded-2xl bg-violet/5 px-4 py-3 text-sm sm:ml-[76px]">
          {c ? (
            <>
              <a href={`mailto:${c.email}`} className="flex items-center gap-2 break-all hover:underline">
                <Icone nom="mail" taille={15} className="shrink-0 text-violet" />
                {c.email}
              </a>
              {c.telephone && (
                <a href={`tel:${c.telephone.replace(/[^0-9+]/g, "")}`} className="flex items-center gap-2 hover:underline">
                  <Icone nom="telephone" taille={15} className="shrink-0 text-violet" />
                  {c.telephone}
                </a>
              )}
            </>
          ) : (
            <span className="text-gris">{prenom} n&apos;a pas encore renseigné ses coordonnées.</span>
          )}
        </div>
      )}
    </div>
  );
}

function Statut({ statut }: { statut: Demande["statut"] }) {
  return <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${STATUTS[statut].style}`}>{STATUTS[statut].texte}</span>;
}
