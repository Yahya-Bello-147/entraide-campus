import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { STYLE_CATEGORIES } from "@/lib/annonces/style-categories";
import { CATEGORIES, type CategorieAnnonce } from "@/lib/annonces/valider";
import { CAMPUS } from "@/lib/campus";

type Stats = {
  inscrits: number;
  inscrits_periode: number;
  annonces_actives: number;
  annonces_pourvues: number;
  annonces_periode: number;
  demandes: number;
  demandes_acceptees: number;
  messages: number;
  comptes_etudiants: number;
  comptes_ecole: number;
  profils_complets: number;
  profils_competences: number;
  profils_photo: number;
  par_campus: Record<string, number>;
  par_categorie: Record<string, number>;
  par_jour: { jour: string; inscriptions: number; annonces: number }[];
};

const PERIODES = { "7": "7 jours", "30": "30 jours", "0": "Tout" } as const;
const pourcent = (part: number, total: number) => (total ? Math.round((part / total) * 100) : 0);

// Tableau de bord du super admin (retour du prof du 19 nov). Introuvable pour tous les autres :
// la page vérifie est_admin(), et la base refuse de toute façon stats_admin() à qui n'est pas admin.
export default async function PageAdmin({ searchParams }: { searchParams: Promise<{ periode?: string }> }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");

  const { data: estAdmin } = await supabase.rpc("est_admin");
  if (estAdmin !== true) notFound();

  const { periode } = await searchParams;
  const choix = periode === "7" || periode === "0" ? periode : "30";
  const { data, error } = await supabase.rpc("stats_admin", { periode: Number(choix) });
  if (error || !data) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <p role="alert" className="alerte-erreur">
          Les chiffres n&apos;ont pas pu être chargés. Recharge la page.
        </p>
      </main>
    );
  }
  const s = data as Stats;
  const libellePeriode = choix === "0" ? "depuis le début" : `sur ${PERIODES[choix]}`;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6 lg:py-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-gris">Réservé à l&apos;administrateur · chiffres d&apos;ensemble, sans données personnelles</p>
          <h1 className="titre mt-1 text-3xl">Activité du site</h1>
        </div>
        <nav aria-label="Période" className="flex rounded-xl border border-ligne bg-white p-1">
          {(Object.keys(PERIODES) as (keyof typeof PERIODES)[]).map((p) => (
            <Link
              key={p}
              href={p === "30" ? "/admin" : `/admin?periode=${p}`}
              aria-current={choix === p ? "page" : undefined}
              className={`rounded-lg px-3.5 py-2 text-sm font-bold ${choix === p ? "bg-encre text-white" : "text-gray-600 hover:bg-violet/5"}`}
            >
              {PERIODES[p]}
            </Link>
          ))}
        </nav>
      </header>

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Kpi libelle="Inscrits" valeur={s.inscrits} detail={`+${s.inscrits_periode} ${libellePeriode}`} />
        <Kpi libelle="Annonces actives" valeur={s.annonces_actives} detail={`+${s.annonces_periode} ${libellePeriode}`} />
        <Kpi
          libelle="Pourvues / vendues"
          valeur={s.annonces_pourvues}
          detail={`${pourcent(s.annonces_pourvues, s.annonces_actives + s.annonces_pourvues)} % des annonces`}
        />
        <Kpi libelle="Demandes de contact" valeur={s.demandes} detail={`${pourcent(s.demandes_acceptees, s.demandes)} % acceptées`} />
        <Kpi libelle="Messages échangés" valeur={s.messages} detail={`${s.demandes_acceptees} conversations`} />
      </dl>

      <section className="rounded-[20px] border border-ligne bg-white p-5 shadow-[0_6px_18px_rgb(142_102_184/0.08)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold">Activité {choix === "0" ? "depuis le début" : `des ${PERIODES[choix]}`}</h2>
          <p className="flex items-center gap-4 text-sm font-bold">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-violet" aria-hidden="true" />
              Inscriptions
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-rose" aria-hidden="true" />
              Annonces
            </span>
          </p>
        </div>
        <Courbe jours={s.par_jour} />
      </section>

      <div className="grid items-stretch gap-5 lg:grid-cols-3">
        <Bloc titre="Inscrits par campus">
          {CAMPUS.map((c) => (
            <Barre key={c} libelle={c} valeur={s.par_campus[c] ?? 0} max={Math.max(1, ...Object.values(s.par_campus))} couleur="#8e66b8" />
          ))}
        </Bloc>
        <Bloc titre="Annonces actives par catégorie">
          {(Object.keys(CATEGORIES) as CategorieAnnonce[])
            .sort((a, b) => (s.par_categorie[b] ?? 0) - (s.par_categorie[a] ?? 0))
            .map((c) => (
              <Barre
                key={c}
                libelle={CATEGORIES[c].split(" / ")[0]}
                valeur={s.par_categorie[c] ?? 0}
                max={Math.max(1, ...Object.values(s.par_categorie))}
                couleur={STYLE_CATEGORIES[c].accent}
              />
            ))}
        </Bloc>
        <Bloc titre="Comptes et IA">
          <Ligne libelle="Comptes étudiants" valeur={s.comptes_etudiants} />
          <Ligne libelle="Comptes profs / personnel" valeur={s.comptes_ecole} />
          <Ligne libelle="Autres comptes (créés avant la règle des adresses école)" valeur={s.inscrits - s.comptes_etudiants - s.comptes_ecole} />
          <Ligne libelle="Profils complets" valeur={s.profils_complets} />
          <Ligne libelle="Compétences remplies (CV et IA)" valeur={s.profils_competences} />
          <Ligne libelle="Avec photo de profil" valeur={s.profils_photo} />
        </Bloc>
      </div>
    </main>
  );
}

function Kpi({ libelle, valeur, detail }: { libelle: string; valeur: number; detail: string }) {
  return (
    <div className="rounded-2xl border border-ligne bg-white px-4 py-4 shadow-[0_6px_18px_rgb(142_102_184/0.08)]">
      <dt className="text-sm font-bold text-gray-600">{libelle}</dt>
      <dd className="mt-1 text-3xl font-extrabold tracking-tight">{valeur}</dd>
      <dd className="text-xs font-bold text-succes">{detail}</dd>
    </div>
  );
}

function Bloc({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col rounded-[20px] border border-ligne bg-white p-5 shadow-[0_6px_18px_rgb(142_102_184/0.08)]">
      <h2 className="mb-4 text-lg font-extrabold">{titre}</h2>
      <div className="flex flex-col gap-2.5">{children}</div>
    </section>
  );
}

function Barre({ libelle, valeur, max, couleur }: { libelle: string; valeur: number; max: number; couleur: string }) {
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="w-24 shrink-0 truncate font-semibold">{libelle}</span>
      <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-violet/10">
        <span className="block h-full rounded-full" style={{ width: `${(valeur / max) * 100}%`, background: couleur }} />
      </span>
      <b className="w-7 text-right">{valeur}</b>
    </div>
  );
}

function Ligne({ libelle, valeur }: { libelle: string; valeur: number }) {
  return (
    <div className="flex items-center justify-between border-b border-ligne pb-2.5 text-sm last:border-0">
      <span className="text-gray-600">{libelle}</span>
      <b>{valeur}</b>
    </div>
  );
}

// Courbe simple en SVG (pas de bibliothèque) : inscriptions et annonces par jour.
function Courbe({ jours }: { jours: Stats["par_jour"] }) {
  const L = 960;
  const H = 160;
  const max = Math.max(1, ...jours.flatMap((j) => [j.inscriptions, j.annonces]));
  const x = (i: number) => (jours.length > 1 ? (i / (jours.length - 1)) * L : L / 2);
  const y = (v: number) => H - 10 - (v / max) * (H - 30);
  const trace = (cle: "inscriptions" | "annonces") => jours.map((j, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(j[cle]).toFixed(1)}`).join(" ");
  const formatJour = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });
  return (
    <figure className="mt-4">
      <svg viewBox={`0 0 ${L} ${H}`} preserveAspectRatio="none" className="h-44 w-full" role="img" aria-label={`Courbe de ${jours.length} jours, maximum ${max} par jour`}>
        {[0, 0.5, 1].map((t) => (
          <line key={t} x1="0" x2={L} y1={y(t * max)} y2={y(t * max)} stroke="#f1e3ea" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        ))}
        <path d={trace("inscriptions")} fill="none" stroke="#8e66b8" strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <path d={trace("annonces")} fill="none" stroke="#ef476f" strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      {jours.length > 0 && (
        <figcaption className="mt-1 flex justify-between text-xs font-semibold text-gris">
          <span>{formatJour.format(new Date(jours[0].jour))}</span>
          <span>maximum : {max} par jour</span>
          <span>{formatJour.format(new Date(jours[jours.length - 1].jour))}</span>
        </figcaption>
      )}
    </figure>
  );
}
