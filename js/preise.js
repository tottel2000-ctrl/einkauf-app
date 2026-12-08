// Rechnen mit Preisen und Angeboten.
//
// Ein Preis-Eintrag kann ein Angebot enthalten:
//   { kette, preis_cent, ..., angebot: { preis_cent, statt_cent, grundpreis, von, bis, app, app_cent, ab, quelle } }
// Angebote aus den Prospekten haben KEINEN Normalpreis (preis_cent fehlt), oft aber
// einen "statt"-Preis. Ob das Angebot gerade gilt, entscheidet die App selbst anhand
// des heutigen Datums – das funktioniert also auch offline im Laden.

import { euro } from './format.js';

// Heutiges Datum als "2026-12-03" (Ortszeit, nicht UTC)
export function heute() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Das Angebot, falls es heute gilt – sonst null
export function aktivesAngebot(preis, tag = heute()) {
  const angebot = preis?.angebot;
  if (!angebot || angebot.preis_cent == null) return null;
  if (angebot.von && tag < angebot.von) return null;
  if (angebot.bis && tag > angebot.bis) return null;
  return angebot;
}

// Ein Angebot, das erst noch beginnt (z. B. zeigt Aldi schon die nächste Woche) –
// nur für reine Prospekt-Angebote ohne Normalpreis, sonst null
export function kommendesAngebot(preis, tag = heute()) {
  const angebot = preis?.angebot;
  if (!angebot || angebot.preis_cent == null || preis.preis_cent != null) return null;
  return angebot.von && tag < angebot.von ? angebot : null;
}

// Der Preis, den du heute zahlst: Angebotspreis, wenn eins gilt, sonst der normale
export function effektiverPreis(preis) {
  return aktivesAngebot(preis)?.preis_cent ?? preis?.preis_cent ?? null;
}

// Der Preis, der angezeigt wird: wie oben, bei kommenden Angeboten deren Preis
export function anzeigePreis(preis) {
  return effektiverPreis(preis) ?? kommendesAngebot(preis)?.preis_cent ?? null;
}

// Durchgestrichener Preis zum Angebot: "statt"-Preis aus dem Prospekt, sonst der Normalpreis
export function streichPreis(preis) {
  const angebot = aktivesAngebot(preis) ?? kommendesAngebot(preis);
  if (!angebot) return null;
  const statt = angebot.statt_cent ?? preis.preis_cent;
  return statt != null && statt > angebot.preis_cent ? statt : null;
}

// Zusatz-Hinweise zum Angebot, z. B. "mit App 0,69 €" oder "nur mit App"
export function appHinweis(angebot) {
  if (!angebot) return null;
  if (angebot.app_cent != null) return `mit App ${euro(angebot.app_cent)}`;
  return angebot.app ? 'nur mit App' : null;
}

// "bis Sa 05.12." / "ab Do 10.12."
const WOCHENTAGE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
function tagText(iso) {
  const [jahr, monat, tag] = iso.split('-').map(Number);
  const wochentag = WOCHENTAGE[new Date(jahr, monat - 1, tag).getDay()];
  return `${wochentag} ${String(tag).padStart(2, '0')}.${String(monat).padStart(2, '0')}.`;
}
export function bisText(angebot) {
  return angebot?.bis ? `bis ${tagText(angebot.bis)}` : 'Angebot';
}
export function abText(angebot) {
  return `ab ${tagText(angebot.von)}`;
}
