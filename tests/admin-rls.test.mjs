// Tests du super admin, contre la vraie base Supabase : un étudiant ou un visiteur ne doit jamais
// voir les chiffres admin, ni lire la liste des admins, ni s'y ajouter.

import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const cle = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const nouveauClient = () => createClient(url, cle, { auth: { persistSession: false, autoRefreshToken: false } });

let etudiant; // compte C, un étudiant normal
let idEtudiant;
const visiteur = nouveauClient();

before(async () => {
  etudiant = nouveauClient();
  const { data, error } = await etudiant.auth.signInWithPassword({
    email: process.env.TEST_COMPTE_C_EMAIL,
    password: process.env.TEST_COMPTE_C_MDP,
  });
  if (error) throw new Error(`Connexion impossible : ${error.message}`);
  idEtudiant = data.user.id;
});

test("un étudiant n'est pas admin", async () => {
  const { data, error } = await etudiant.rpc("est_admin");
  assert.equal(error, null);
  assert.equal(data, false);
});

test("un étudiant ne peut pas obtenir les chiffres admin", async () => {
  const { data, error } = await etudiant.rpc("stats_admin", { periode: 30 });
  assert.notEqual(error, null);
  assert.equal(data, null);
});

test("un visiteur non connecté ne peut ni savoir qui est admin ni obtenir les chiffres", async () => {
  const { error: e1 } = await visiteur.rpc("est_admin");
  const { data, error: e2 } = await visiteur.rpc("stats_admin", { periode: 30 });
  assert.notEqual(e1, null);
  assert.notEqual(e2, null);
  assert.equal(data, null);
});

test("personne ne peut lire la liste des admins depuis le site", async () => {
  const { data: parEtudiant } = await etudiant.from("admins").select("user_id");
  const { data: parVisiteur } = await visiteur.from("admins").select("user_id");
  assert.deepEqual(parEtudiant ?? [], []);
  assert.deepEqual(parVisiteur ?? [], []);
});

test("un étudiant ne peut pas se déclarer admin", async () => {
  const { error } = await etudiant.from("admins").insert({ user_id: idEtudiant });
  assert.notEqual(error, null);
  const { data } = await etudiant.rpc("est_admin");
  assert.equal(data, false);
});
