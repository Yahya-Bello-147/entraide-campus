# E-mails de CampusLink (à coller dans Supabase)

Supabase → **Authentication** → **Emails** → onglet **Templates**.
Les e-mails partent par **Brevo** (SMTP réglé dans Supabase, la clé SMTP n'est jamais dans le code).

Les liens utilisent `{{ .TokenHash }}` : ils marchent même si l'e-mail est ouvert sur un autre appareil
(le site les reçoit sur `/auth/confirmer`, voir `src/app/auth/confirmer/route.ts`).

---

## 1. « Confirm signup » (confirmer l'adresse)

**Subject** :

```
Confirme ton adresse pour rejoindre CampusLink
```

**Message body** (HTML) :

```html
<div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #2d2838;">
  <h2 style="color: #8e66b8;">Bienvenue sur CampusLink</h2>
  <p>Tu viens de créer ton compte sur <b>CampusLink</b>, le site d'entraide des étudiants de l'ESP.</p>
  <p>Clique sur le bouton pour confirmer ton adresse et activer ton compte :</p>
  <p style="text-align: center; margin: 28px 0;">
    <a href="{{ .SiteURL }}/auth/confirmer?token_hash={{ .TokenHash }}&type=email"
       style="background: #ef476f; color: #ffffff; text-decoration: none; font-weight: bold; padding: 14px 26px; border-radius: 999px; display: inline-block;">
      Confirmer mon adresse
    </a>
  </p>
  <p style="font-size: 13px; color: #6b6577;">Si tu n'as pas créé de compte, ignore simplement cet e-mail.</p>
</div>
```

---

## 2. « Reset password » (mot de passe oublié)

**Subject** :

```
Choisis un nouveau mot de passe CampusLink
```

**Message body** (HTML) :

```html
<div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #2d2838;">
  <h2 style="color: #8e66b8;">Mot de passe oublié ?</h2>
  <p>Tu as demandé à changer ton mot de passe <b>CampusLink</b>.</p>
  <p>Clique sur le bouton pour en choisir un nouveau (le lien est valable une heure) :</p>
  <p style="text-align: center; margin: 28px 0;">
    <a href="{{ .SiteURL }}/auth/confirmer?token_hash={{ .TokenHash }}&type=recovery"
       style="background: #ef476f; color: #ffffff; text-decoration: none; font-weight: bold; padding: 14px 26px; border-radius: 999px; display: inline-block;">
      Choisir un nouveau mot de passe
    </a>
  </p>
  <p style="font-size: 13px; color: #6b6577;">Si tu n'as rien demandé, ignore cet e-mail : ton mot de passe ne change pas.</p>
</div>
```

---

## Réglages Supabase à vérifier

- **Authentication → URL Configuration**
  - Site URL : `https://entraide-campus-eight.vercel.app`
  - Redirect URLs : `https://entraide-campus-eight.vercel.app/**` (et `http://localhost:3000/**` pour les essais)
- **Authentication → Sign In / Providers → Email** : activer **« Confirm email »** (en dernier, quand le SMTP marche).
- **Authentication → Rate Limits** : « Rate limit for sending emails » (ex. 30 par heure suffit).
