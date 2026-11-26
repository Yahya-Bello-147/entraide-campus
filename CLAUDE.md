# Fiche d'identité — CampusLink (ex « L'Entraide du Campus »)

## Le projet
- **Pour qui** : les étudiants de l'ESP (ex-ESD), sur 6 campus : Bordeaux, Nantes, Lyon, Paris, Toulouse, Lille
  (liste dans `src/lib/campus.ts`). Le site doit montrer clairement l'ESP (retour du prof, 6 nov).
  Chacun choisit son campus dans « Mon profil » (obligatoire pour un profil complet, colonne `profils.campus`
  limitée aux 6 villes par la base). Tableau de bord : « ESP Lyon » + monument ; annonces filtrées « Mon campus » par défaut.
- **Problème** : un étudiant ne sait pas qui, sur le campus, peut l'aider (photo, vidéo, dev,
  community management, coloc, covoiturage…), et ses compétences restent invisibles.
- **Solution** : une appli où chacun propose ce qu'il sait faire et cherche ce dont il a besoin.
  Un seul compte : la même personne propose ET cherche, sans changer de rôle.
- **3 écrans clés** : 1) l'annonce (+ bouton « Demander le contact »)
  2) la demande reçue (Accepter / Refuser, coordonnées cachées avant accord)
  3) mon profil depuis le CV (l'IA propose des compétences, je corrige, je valide).

## Ce qu'on ne fait pas
- Pas de paiement, pas d'appli mobile native (site web seulement).
- Pas de messagerie, ni de suggestions, ni de partage automatique des coordonnées avant que le palier 1 marche en ligne.
- Rien qui ne soit pas dans le brief du cours.
- Exception choisie : on accepte aussi la vente d'objets (catégorie « Objets / vente », prix facultatif). Le paiement se fait en dehors de l'appli.

## Les 2 IA
1. Imposée : le profil depuis le CV (l'IA propose les compétences, la personne valide).
2. Inventée : « l'assistant d'annonce » — vérifier les coordonnées cachées (priorité), puis rédiger (bonus).
   Détails : `docs/ia-inventee.md`.

## Objectif pour le 17 décembre
- Palier visé : **2** (palier 1 obligatoire + messagerie). Palier 3 seulement si tout le reste tient en ligne.
- Les 3 écrans de la démo (histoire de Sam et Léa) :
  1. Le profil de Sam : CV → l'IA propose les compétences → Sam valide (IA imposée).
     Puis Sam publie son annonce : l'assistant repère un numéro caché, Sam le retire (IA inventée).
  2. L'annonce et la demande de contact : Léa demande, Sam accepte, les coordonnées apparaissent (palier 1).
  3. La messagerie : Léa et Sam s'écrivent (palier 2, règle d'or n°3).
- On ajoute à l'existant, on ne refait pas ce qui marche.

## Design (style « vagues » du 27 oct, validé sur maquette ; remplace le bleu marine)
- Fond pêche `#fdeee6`, cartes blanches qui flottent (classe `carte`), **violet `#8e66b8`** pour le menu et les bandeaux
  (couleur `violet`, classe `degrade`), **boutons roses `#ef476f`** en pilule (`bouton-principal`, couleur `rose`),
  titres et liens **indigo `#4f5fb0`**, jaune `or` `#ffd166` pour les étoiles et pastilles.
- Vagues, petits dessins (étoiles, ronds, zigzags) et illustrations plates **dessinées dans le code**
  (`src/app/illustrations.tsx`), aucune image téléchargée. Illustrations de l'accueil et du bandeau du tableau de bord.
- Exception : vraies photos des 6 campus (`public/campus/`, fournies par Yahya le 12 nov, photos de l'ESP créditées
  « Photo : ESP » ; Nantes recadrée sans l'employée, Lille sans le bandeau). Accord écrit de l'école demandé par Yahya ;
  en cas de refus, remettre les dessins (`MonumentCampus` dans `illustrations.tsx`).
- Police Plus Jakarta Sans partout. Une couleur + une icône par catégorie
  (`src/lib/annonces/style-categories.ts`). Catégories (26 nov, retour du prof « de vraies icônes ») : objets 3D réalistes
  Microsoft Fluent (licence MIT, `public/categories/`) sur tuile pastel ; menu : icônes Phosphor « deux tons » (MIT,
  `src/app/icone-menu.tsx`) ; ailleurs, icônes maison au trait (`src/app/icone.tsx`).
- Navigation : connecté, barre verticale violette à gauche sur ordinateur (≥ 1024 px, bouton « Publier » rose) ;
  barre d'onglets en bas sur téléphone et tablette. Pas connecté : barre du haut transparente (la vague passe derrière).
- Accueil « version pro » (19 nov, retour du prof) : logo officiel « ESP. » dans son propre cadre (jamais mêlé aux
  annonces, `public/esp-logo-nouveau.png`), grand titre, chiffres réels, scène 3D de cartes qui flottent (CSS, grand écran),
  2 bandes de texte qui défilent ; animations coupées si « réduire les animations » (`globals.css`).
- Refusés : bleu marine (remplacé), grandes illustrations 3D façon emojis (seules les petites icônes de catégories
  sont en 3D, choisies sur maquette le 26 nov).
- Composants communs : `src/app/ui.tsx` (Avatar, PastilleCategorie, VignetteCategorie, TitrePage, EtatVide).

## Outils
Next.js (TypeScript, Tailwind) · GitHub · Vercel · Supabase. Rien d'autre sans me demander.

## Qui peut s'inscrire
Seulement les adresses de l'école : @mail-esd.com, @mail-esp.com (étudiants), @ecole-digital.com (profs et personnel).
Vérifié sur la page (`src/lib/auth/domaines.ts`) ET refusé par la base (`supabase/migrations/…_domaines_ecole.sql`).
Confirmation par e-mail activée le 26 nov (retour du prof) : e-mails envoyés par **Brevo** (SMTP réglé dans Supabase ;
la clé SMTP n'est jamais dans le code), modèles en français dans `docs/emails-supabase.md`, liens « token_hash »
reçus par `/auth/confirmer`. Sans clic sur le lien, pas de connexion. Même chemin pour « Mot de passe oublié ».

## Aperçu pour les visiteurs (étape 3, 12 nov)
Un visiteur non connecté voit sur l'accueil les 6 dernières annonces actives : titre, catégorie, type, prix, campus, date.
Seulement via la fonction `annonces_apercu()` (security definer, colonnes choisies) ; la table `annonces` reste fermée
aux visiteurs. Jamais l'auteur, la description, les compétences ni les coordonnées (tests `apercu-annonces.test.mjs`).
Le nombre d'annonces actives passe aussi par une fonction limitée : `nombre_annonces_actives()` (un nombre, rien d'autre).

## Humaniser (19 nov)
- Photo de profil facultative : redessinée en 400 × 400 dans le navigateur (plus de GPS ni d'infos de l'appareil),
  contenu revérifié côté serveur (`src/lib/profil/photo.ts`), espace Supabase « photos » (2 Mo, images seulement,
  chacun ne gère que SON dossier ; lecture par lien). Colonne `profils.photo`.
- Présentation (160 caractères, sans coordonnées : même contrôle que les annonces). Colonne `profils.presentation`.
- Page profil d'un étudiant `/etudiants/[id]` (connectés seulement) : photo, campus, présentation, compétences,
  annonces actives. Jamais ses coordonnées. Le prénom est un lien vers cette page (annonces, demandes, messages).

## Matchs (26 nov, retour du prof « pousser les autres propositions »)
- Page `/matchs` : une carte à la fois (passer ← / ça m'intéresse →, clavier ou glisser), score de compatibilité
  0–99 et raisons lisibles, calculés sans IA dans `src/lib/annonces/matchs.ts` (palier 3 + besoin + campus + nouveauté).
- « Ça m'intéresse » = même demande de contact sécurisée, avec confirmation avant envoi. Cartes passées gardées
  seulement dans le navigateur. Après une publication, l'étudiant arrive sur ses matchs. Tests `matchs.test.mjs`.

## Super admin (26 nov, retour du prof)
- Page `/admin` : chiffres d'ensemble seulement (inscrits, annonces, demandes, messages, campus, catégories, courbe par jour).
  Jamais d'e-mail, de nom, de coordonnées ni de contenu de message.
- Table `admins` sans aucune règle (illisible et non modifiable depuis le site). `est_admin()` et `stats_admin()` :
  security definer, la 2e refuse si la personne n'est pas admin. Pas accessibles aux visiteurs (anon retiré explicitement :
  Supabase le donne d'office aux nouvelles fonctions). Tests `admin-rls.test.mjs`.
- L'admin (compte de Yahya) est ajouté à la main dans Supabase, jamais écrit dans le dépôt.

## Les 3 règles d'or (toujours vraies, protégées dans la base avec la RLS)
1. Mes coordonnées ne sont visibles qu'après mon accord.
2. Je ne peux modifier que mes propres annonces.
3. Une conversation n'est lisible que par ses deux participants.

## Ce que l'IA ne touche jamais
- Aucune clé secrète dans le code ni sur GitHub. Jamais la clé `service_role`.
  Les clés vont dans `.env.local` (PC) et dans les variables Vercel.
- Ne jamais modifier `.env.local`, `.gitignore`, les réglages Vercel/Supabase sans demander.
- Ne pas installer d'outil, ne pas refaire ce qui marche, ne rien envoyer sur GitHub sans accord.

## Façon de travailler
- Une demande = une étape. Me poser des questions avant de coder.
- Pour chaque étape : un moyen de vérifier (test, ou essai sur l'appli en ligne).
- Expliquer en français simple ce qui a été changé et pourquoi.

@AGENTS.md
