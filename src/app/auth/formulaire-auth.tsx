"use client";

import { useActionState } from "react";
import { renvoyerConfirmation, type EtatFormulaire } from "./actions";
import { Icone } from "@/app/icone";

type Props = {
  action: (etat: EtatFormulaire, formData: FormData) => Promise<EtatFormulaire>;
  libelleBouton: string;
  autocompleteMotDePasse: "new-password" | "current-password";
  aideEmail?: string;
};

export function FormulaireAuth({ action, libelleBouton, autocompleteMotDePasse, aideEmail }: Props) {
  const [etat, formAction, enCours] = useActionState(action, {});

  // Inscription réussie : l'e-mail de confirmation est parti.
  if (etat.verification?.envoye) return <VerifieTaBoite email={etat.verification.email} />;

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="etiquette">
        E-mail
        <input type="email" name="email" required autoComplete="email" placeholder="prenom.nom@mail-esd.com" className="champ" />
        {aideEmail && <span className="text-xs font-normal text-gris">{aideEmail}</span>}
      </label>
      <label className="etiquette">
        Mot de passe
        <input
          type="password"
          name="motDePasse"
          required
          minLength={6}
          autoComplete={autocompleteMotDePasse}
          className="champ"
        />
      </label>

      {etat.erreur && (
        <p role="alert" className="alerte-erreur">
          {etat.erreur}
        </p>
      )}
      {etat.verification && !etat.verification.envoye && <RenvoyerEmail email={etat.verification.email} />}

      <button type="submit" disabled={enCours} className="bouton bouton-principal mt-1 w-full">
        {enCours ? "Patiente…" : libelleBouton}
      </button>
    </form>
  );
}

function VerifieTaBoite({ email }: { email: string }) {
  return (
    <div role="status" className="flex flex-col items-center gap-3 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet/10 text-violet">
        <Icone nom="mail" taille={28} />
      </span>
      <p className="text-lg font-extrabold">Vérifie ta boîte mail</p>
      <p className="text-gray-600">
        On vient d&apos;envoyer un lien à <b className="break-all text-encre">{email}</b>. Clique dessus pour activer ton compte, puis
        connecte-toi. Pense à regarder dans les <b>spams</b>.
      </p>
      <RenvoyerEmail email={email} />
    </div>
  );
}

// Bouton « Renvoyer l'e-mail de confirmation » (même réponse que le compte existe ou non).
function RenvoyerEmail({ email }: { email: string }) {
  const [etat, formAction, enCours] = useActionState(renvoyerConfirmation, {});
  return (
    <form action={formAction} className="flex w-full flex-col items-center gap-2">
      <input type="hidden" name="email" value={email} />
      <button type="submit" disabled={enCours} className="bouton bouton-contour w-full">
        {enCours ? "Envoi…" : "Renvoyer l'e-mail de confirmation"}
      </button>
      {etat.verification?.envoye && <p className="text-sm font-semibold text-succes">C&apos;est renvoyé, regarde ta boîte mail.</p>}
      {etat.erreur && <p className="text-sm font-semibold text-erreur">{etat.erreur}</p>}
    </form>
  );
}
