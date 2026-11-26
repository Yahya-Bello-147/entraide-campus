// « Matchs » : le calcul du score et des raisons (sans réseau).
import { test } from "node:test";
import assert from "node:assert/strict";
import { calculerMatchs } from "../src/lib/annonces/matchs.ts";

const maintenant = Date.parse("2026-11-26T12:00:00Z");
const ilYa = (heures) => new Date(maintenant - heures * 3600 * 1000).toISOString();

const annonce = (id, champs) => ({
  id,
  titre: "",
  description: "",
  categorie: "autre",
  type: "cherche",
  statut: "active",
  auteur_id: "autre",
  created_at: ilYa(200),
  campusAuteur: null,
  ...champs,
});

const ctx = (champs = {}) => ({
  moi: "moi",
  competences: ["Photographie", "Retouche Lightroom"],
  mesRecherches: [],
  monCampus: "Bordeaux",
  dejaDemandees: new Set(),
  maintenant,
  ...champs,
});

test("une demande qui correspond à mes compétences est un match, avec la raison", () => {
  const [m] = calculerMatchs(ctx(), [annonce("a", { titre: "Cherche photographe pour le gala", categorie: "photo" })]);
  assert.ok(m.score > 0);
  assert.equal(m.raisons[0].genre, "competences");
});

test("même campus et annonce récente font monter le score", () => {
  const loin = annonce("loin", { titre: "Cherche photographe", categorie: "photo", campusAuteur: "Lille" });
  const proche = annonce("proche", { titre: "Cherche photographe", categorie: "photo", campusAuteur: "Bordeaux", created_at: ilYa(2) });
  const [premier, second] = calculerMatchs(ctx(), [loin, proche]);
  assert.equal(premier.annonce.id, "proche");
  assert.ok(premier.score > second.score);
  assert.deepEqual(premier.raisons.map((r) => r.genre), ["competences", "campus", "nouveau"]);
});

test("une offre qui répond à une de mes recherches est un match « besoin »", () => {
  const [m] = calculerMatchs(ctx({ competences: [], mesRecherches: [{ titre: "Cherche studio", description: "", categorie: "logement" }] }), [
    annonce("s", { type: "propose", titre: "Studio libre en janvier", categorie: "logement" }),
  ]);
  assert.equal(m.raisons[0].genre, "besoin");
});

test("jamais mes annonces, ni les pourvues, ni celles déjà demandées, ni sans rapport", () => {
  const r = calculerMatchs(ctx({ dejaDemandees: new Set(["deja"]) }), [
    annonce("mienne", { titre: "Cherche photographe", categorie: "photo", auteur_id: "moi" }),
    annonce("pourvue", { titre: "Cherche photographe", categorie: "photo", statut: "pourvue" }),
    annonce("deja", { titre: "Cherche photographe", categorie: "photo" }),
    annonce("rien", { titre: "Cherche colocataire", categorie: "logement" }),
  ]);
  assert.deepEqual(r, []);
});

test("le score reste entre 1 et 99", () => {
  const [m] = calculerMatchs(ctx(), [
    annonce("x", { titre: "Photographe retouche Lightroom photographie", categorie: "photo", campusAuteur: "Bordeaux", created_at: ilYa(1) }),
  ]);
  assert.ok(m.score >= 1 && m.score <= 99);
});
