// Rechnen mit Preisen und Angeboten.
//
// Ein Preis-Eintrag kann ein Angebot enthalten:
//   { kette, preis_cent, ..., angebot: { preis_cent, grundpreis, von, bis, quelle } }
// Ob das Angebot gerade gilt, entscheidet die App selbst anhand des heutigen
// Datums – das funktioniert also auch offline im Laden.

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

// Der Preis, den du heute zahlst: Angebotspreis, wenn eins gilt, sonst der normale
export function effektiverPreis(preis) {
  return aktivesAngebot(preis)?.preis_cent ?? preis?.preis_cent ?? null;
}

// "bis Sa 05.12."
const WOCHENTAGE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
export function bisText(angebot) {
  if (!angebot?.bis) return 'Angebot';
  const [jahr, monat, tag] = angebot.bis.split('-').map(Number);
  const wochentag = WOCHENTAGE[new Date(jahr, monat - 1, tag).getDay()];
  return `bis ${wochentag} ${String(tag).padStart(2, '0')}.${String(monat).padStart(2, '0')}.`;
}
