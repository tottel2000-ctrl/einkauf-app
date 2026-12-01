// Woher kommen die Produktdaten?
// Etappe 1: aus der Datei beispieldaten.json (frei erfunden, liegt im öffentlichen Repo).
// Etappe 2e: stattdessen per Token aus dem privaten Repo "einkauf-daten",
//            gespeichert auf dem Gerät, damit es offline funktioniert.

import { suchText } from './format.js';

export async function ladeProdukte() {
  const antwort = await fetch('beispieldaten.json', { cache: 'no-cache' });
  if (!antwort.ok) throw new Error(`HTTP ${antwort.status}`);
  return bereiteVor(await antwort.json());
}

// Einmal nach dem Laden: Suchtext je Produkt vorberechnen und ein
// Verzeichnis id -> Produkt anlegen. Das hält die Suche auch bei
// vielen tausend Produkten schnell.
export function bereiteVor(daten) {
  daten.produkte ??= [];
  daten.index = new Map();
  for (const produkt of daten.produkte) {
    produkt.preise ??= [];
    produkt._suche = suchText(`${produkt.name} ${produkt.kategorie ?? ''}`);
    daten.index.set(produkt.id, produkt);
  }
  return daten;
}
