"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { adresseEcole, MESSAGE_DOMAINES } from "@/lib/auth/domaines";
import { messageErreur } from "@/lib/auth/messages";

// verification : l'e-mail de confirmation est parti (inscription) ou doit être renvoyé (connexion).
export type EtatFormulaire = { erreur?: string; verification?: { email: string; envoye: boolean } };

// Adresse de retour des liens envoyés par e-mail (Supabase n'accepte que les adresses de sa liste autorisée).
async function adresseConfirmation() {
  const entetes = await headers();
  return `${entetes.get("x-forwarded-proto") ?? "https"}://${entetes.get("host")}/auth/confirmer`;
}

function lireChamps(formData: FormData) {
  return {
    email: String(formData.get("email") ?? "").trim(),
    motDePasse: String(formData.get("motDePasse") ?? ""),
  };
}

export async function inscription(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const { email, motDePasse } = lireChamps(formData);
  if (!email.includes("@")) return { erreur: "Cette adresse e-mail n'est pas valide." };
  // Niveau 1 : message clair. (Niveau 2 : la base refuse aussi, même si on contourne cette page.)
  if (!adresseEcole(email)) return { erreur: MESSAGE_DOMAINES };
  if (motDePasse.length < 6) return { erreur: "Mot de passe trop court : 6 caractères minimum." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password: motDePasse,
    options: { emailRedirectTo: await adresseConfirmation() },
  });
  // Refus de la base (niveau 2) : Supabase ne renvoie qu'un message technique, sans code.
  if (error?.message.includes("Database error saving new user")) return { erreur: MESSAGE_DOMAINES };
  if (error) return { erreur: messageErreur(error.code) };

  // Confirmation par e-mail activée : pas de session tant que le lien n'a pas été cliqué.
  if (!data.session) return { verification: { email, envoye: true } };

  revalidatePath("/", "layout");
  redirect("/");
}

export async function connexion(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const { email, motDePasse } = lireChamps(formData);
  if (!email || !motDePasse) return { erreur: "Remplis l'e-mail et le mot de passe." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password: motDePasse });
  if (error?.code === "email_not_confirmed") {
    return { erreur: messageErreur(error.code), verification: { email, envoye: false } };
  }
  if (error) return { erreur: messageErreur(error.code) };

  revalidatePath("/", "layout");
  redirect("/");
}

// Renvoie l'e-mail « Confirme ton adresse ». Même réponse que le compte existe ou non.
export async function renvoyerConfirmation(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email.includes("@")) return { erreur: "Cette adresse e-mail n'est pas valide." };
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: await adresseConfirmation() },
  });
  if (error?.code === "over_email_send_rate_limit" || error?.code === "over_request_rate_limit") {
    return { erreur: messageErreur(error.code), verification: { email, envoye: false } };
  }
  return { verification: { email, envoye: true } };
}

export async function deconnexion() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
