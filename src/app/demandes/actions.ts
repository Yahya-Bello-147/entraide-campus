"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { aUnProfilComplet } from "@/lib/profil/profil-complet";

async function utilisateurConnecte() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");
  return { supabase, user };
}

// Léa demande le contact de l'auteur d'une annonce.
// Le destinataire est rempli par la base : on n'envoie que l'annonce.
export async function demanderContact(formData: FormData) {
  const { supabase, user } = await utilisateurConnecte();
  if (!(await aUnProfilComplet(supabase, user.id))) redirect("/profil?raison=incomplet");

  const annonceId = String(formData.get("annonceId") ?? "");
  await supabase.from("demandes_contact").insert({ annonce_id: annonceId });

  revalidatePath("/annonces");
  revalidatePath(`/annonces/${annonceId}`);
  revalidatePath("/demandes");
}

// Sam accepte ou refuse. La base vérifie que c'est bien lui le destinataire.
export async function repondreDemande(formData: FormData) {
  const { supabase } = await utilisateurConnecte();
  const demandeId = String(formData.get("demandeId") ?? "");
  const reponse = formData.get("reponse") === "acceptee" ? "acceptee" : "refusee";

  await supabase.from("demandes_contact").update({ statut: reponse }).eq("id", demandeId);

  revalidatePath("/", "layout"); // tableau de bord et pastille du menu
  revalidatePath("/annonces");
}

export type ResultatMatch = { ok?: true; erreur?: string; profilIncomplet?: true };

// « Ça m'intéresse » dans Matchs : même demande de contact, mais on reste sur la page (pas de redirection).
// La base remplit toujours le destinataire et refuse doublons, annonces pourvues et demandes à soi-même.
export async function demanderContactDepuisMatch(annonceId: string): Promise<ResultatMatch> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { erreur: "Ta session a expiré. Reconnecte-toi." };
  if (!(await aUnProfilComplet(supabase, user.id))) return { profilIncomplet: true };
  if (!/^[0-9a-f-]{36}$/.test(annonceId)) return { erreur: "Annonce introuvable." };

  const { error } = await supabase.from("demandes_contact").insert({ annonce_id: annonceId });
  if (error) return { erreur: "La demande n'a pas pu être envoyée (déjà envoyée, ou annonce plus disponible)." };

  revalidatePath("/demandes");
  revalidatePath("/", "layout");
  return { ok: true };
}
