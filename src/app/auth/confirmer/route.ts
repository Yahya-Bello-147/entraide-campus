import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { COOKIE_REINITIALISATION, DUREE_REINITIALISATION_S } from "@/lib/auth/reinitialisation";

// Les liens des e-mails (envoyés par Brevo) arrivent ici :
// - « Confirme ton adresse » (type signup / email)  → compte validé, direction l'accueil ;
// - « Mot de passe oublié » (type recovery)          → choix du nouveau mot de passe.
// Les e-mails utilisent un « token_hash » : le lien marche même s'il est ouvert sur un autre appareil.
// L'ancien format (?code=…) reste accepté pour les liens « Mot de passe oublié » déjà envoyés.
const TYPES: EmailOtpType[] = ["signup", "email", "recovery"];

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;
  const code = params.get("code");
  const retour = (chemin: string) => NextResponse.redirect(new URL(chemin, request.nextUrl.origin));
  const supabase = await createClient();

  let reinitialisation = false;
  if (tokenHash && type && TYPES.includes(type)) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (error) return retour(type === "recovery" ? "/mot-de-passe-oublie?erreur=lien" : "/connexion?erreur=lien");
    reinitialisation = type === "recovery";
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return retour("/mot-de-passe-oublie?erreur=lien");
    reinitialisation = true;
  } else {
    return retour("/connexion?erreur=lien");
  }

  if (!reinitialisation) return retour("/?bienvenue=1");

  const reponse = retour("/nouveau-mot-de-passe");
  reponse.cookies.set(COOKIE_REINITIALISATION, "1", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DUREE_REINITIALISATION_S,
  });
  return reponse;
}
