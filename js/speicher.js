// Speichert Einkaufsliste und Favoriten auf dem Gerät.
//
// Dafür reicht "localStorage": ein kleiner Speicher im Browser, der
// Text unter einem Namen ablegt. Die installierte App auf dem iPhone hat
// ihren eigenen Speicher (getrennt von Safari) und behält ihn dauerhaft.
//
// Ein Listeneintrag sieht so aus:
//   { id, produktId, kette, menge, name, packung, preis_cent, status, erledigt }
// Name, Packung und Preis werden beim Hinzufügen mitgespeichert. So bleibt
// der Eintrag lesbar, auch wenn das Produkt später aus den Daten verschwindet.

import { effektiverPreis } from './preise.js';

const SCHLUESSEL_LISTE = 'einkauf.liste.v1';
const SCHLUESSEL_FAVORITEN = 'einkauf.favoriten.v1';

function lesen(schluessel, standard) {
  try {
    const text = localStorage.getItem(schluessel);
    return text ? JSON.parse(text) : standard;
  } catch {
    return standard;
  }
}

function schreiben(schluessel, wert) {
  try {
    localStorage.setItem(schluessel, JSON.stringify(wert));
  } catch (fehler) {
    console.warn('Speichern fehlgeschlagen', fehler);
  }
}

let liste = lesen(SCHLUESSEL_LISTE, []);
const favoriten = new Set(lesen(SCHLUESSEL_FAVORITEN, []));

// Andere Programmteile (z. B. der Zähler am Listen-Tab) können sich hier
// melden und werden bei jeder Änderung benachrichtigt.
const beobachter = new Set();
export function beiAenderung(funktion) { beobachter.add(funktion); }

function listeGeaendert() {
  schreiben(SCHLUESSEL_LISTE, liste);
  for (const funktion of beobachter) funktion();
}

const neueId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ---------- Einkaufsliste ----------

export const holeListe = () => liste;

// Der Listeneintrag für ein Produkt bei einer Kette (oder undefined)
export function eintragFuer(produktId, kette) {
  return liste.find((e) => e.produktId === produktId && e.kette === kette);
}

// Produkt bei einer bestimmten Kette hinzufügen (oder Menge +1, wenn schon drauf)
export function hinzufuegen(produkt, preis) {
  const vorhanden = eintragFuer(produkt.id, preis.kette);
  if (vorhanden) {
    vorhanden.menge += 1;
    vorhanden.erledigt = false; // wieder hinzugefügt = wieder offen
  } else {
    liste.push({
      id: neueId(),
      produktId: produkt.id,
      kette: preis.kette,
      menge: 1,
      name: produkt.name,
      packung: produkt.packung ?? null,
      preis_cent: effektiverPreis(preis), // Ersatzwert, falls das Produkt später aus den Daten fällt
      status: preis.status,
      erledigt: false,
    });
  }
  listeGeaendert();
}

// Freier Eintrag ohne Produkt aus dem Sortiment, z. B. "Brot vom Bäcker"
export function freienEintragHinzufuegen(text, kette) {
  liste.push({ id: neueId(), produktId: null, kette: kette || null, menge: 1, name: text, erledigt: false });
  listeGeaendert();
}

// Menge ändern; fällt sie auf 0, wird der Eintrag entfernt
export function aendereMenge(eintragId, differenz) {
  const eintrag = liste.find((e) => e.id === eintragId);
  if (!eintrag) return;
  eintrag.menge += differenz;
  if (eintrag.menge <= 0) liste = liste.filter((e) => e !== eintrag);
  listeGeaendert();
}

// Im Laden abhaken (und wieder rückgängig machen)
export function erledigtUmschalten(eintragId) {
  const eintrag = liste.find((e) => e.id === eintragId);
  if (!eintrag) return;
  eintrag.erledigt = !eintrag.erledigt;
  listeGeaendert();
}

export function erledigteEntfernen() {
  liste = liste.filter((e) => !e.erledigt);
  listeGeaendert();
}

export function listeLeeren() {
  liste = [];
  listeGeaendert();
}

// ---------- Favoriten ----------

export const istFavorit = (produktId) => favoriten.has(produktId);
export const holeFavoriten = () => [...favoriten];

export function favoritUmschalten(produktId) {
  if (favoriten.has(produktId)) favoriten.delete(produktId);
  else favoriten.add(produktId);
  schreiben(SCHLUESSEL_FAVORITEN, [...favoriten]);
  for (const funktion of beobachter) funktion();
}
