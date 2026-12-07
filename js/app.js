// Einstiegspunkt der App.
// Aufgabe: Daten laden und je nach Tab (#suche, #liste, #einstellungen)
// die passende Ansicht in <main id="inhalt"> anzeigen.

import { ladeLokal, aktuelleDaten, aktualisiereDaten, beiNeuenDaten } from './daten.js';
import { starteAbgleich } from './beobachtet.js';
import { el } from './dom.js';
import { beiAenderung, holeListe } from './speicher.js';
import { zeigeSuche } from './ansichten/suche.js';
import { zeigeListe } from './ansichten/liste.js';
import { zeigeEinstellungen } from './ansichten/einstellungen.js';

const ANSICHTEN = {
  suche:         { titel: 'Sortiment',     zeigen: zeigeSuche },
  liste:         { titel: 'Einkaufsliste', zeigen: zeigeListe },
  einstellungen: { titel: 'Einstellungen', zeigen: zeigeEinstellungen },
};

let daten = aktuelleDaten();
let ladeFehler = null;

async function start() {
  try {
    daten = await ladeLokal(); // vom Gerät – geht auch offline
  } catch (fehler) {
    ladeFehler = fehler;
    console.error(fehler);
  }
  // Wenn ein Tab angetippt wird, ändert sich der Teil hinter "#" in der Adresse.
  window.addEventListener('hashchange', () => wechsleAnsicht());
  beiAenderung(aktualisiereZaehler);
  aktualisiereZaehler();
  wechsleAnsicht();
  starteServiceWorker();

  // Neue Preisdaten von GitHub: übernehmen und die aktuelle Ansicht neu zeichnen
  beiNeuenDaten((neu) => {
    daten = neu;
    ladeFehler = null;
    neuZeichnen();
  });
  pruefeDaten();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') pruefeDaten();
  });
  starteAbgleich(); // Liste/Favoriten an das private Repo melden
}

// Im Hintergrund nach neuen Preisdaten fragen (höchstens einmal pro Stunde).
// Fehler zeigt die Seite "Einstellungen" an.
function pruefeDaten() {
  aktualisiereDaten().catch((fehler) => console.warn('Preisdaten:', fehler.message));
}

// Nach neuen Daten neu zeichnen – aber nicht mitten im Tippen (sonst
// verschwindet die Tastatur), sondern erst wenn das Eingabefeld verlassen wird.
function neuZeichnen() {
  const fokus = document.activeElement;
  if (fokus?.matches('input, select, textarea')) {
    fokus.addEventListener('blur', () => setTimeout(neuZeichnen), { once: true });
    return;
  }
  wechsleAnsicht({ scrollBehalten: true });
}

// Service Worker anmelden (macht die App offline-fähig, siehe sw.js)
async function starteServiceWorker() {
  if (!('serviceWorker' in navigator)) return;

  // Wurde eine neue Version übernommen, die App einmal neu laden.
  // (Nicht beim allerersten Start – da gab es noch keine alte Version.)
  const hatteVersion = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hatteVersion) location.reload();
  });

  try {
    // updateViaCache: 'none' = beim Prüfen auf Updates nie eine alte Kopie verwenden
    const registrierung = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
    // Wenn die App aus dem Hintergrund zurückkommt: nach neuer Version sehen
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') registrierung.update().catch(() => {});
    });
  } catch (fehler) {
    console.warn('Service Worker konnte nicht angemeldet werden', fehler);
  }
}

function wechsleAnsicht({ scrollBehalten = false } = {}) {
  const scrollPosition = window.scrollY;
  const name = location.hash.slice(1) || 'suche';
  const ansicht = ANSICHTEN[name] ?? ANSICHTEN.suche;

  document.getElementById('titel').textContent = ansicht.titel;
  for (const tab of document.querySelectorAll('.tabs a')) {
    tab.classList.toggle('aktiv', tab.dataset.tab === name);
  }

  const kopfExtra = document.getElementById('kopf-extra');
  const inhalt = document.getElementById('inhalt');
  kopfExtra.replaceChildren();
  inhalt.replaceChildren();
  if (ladeFehler) {
    inhalt.append(el('p', { class: 'fehler' }, 'Daten konnten nicht geladen werden: ' + ladeFehler.message));
  }
  ansicht.zeigen(inhalt, daten, kopfExtra);
  window.scrollTo(0, scrollBehalten ? scrollPosition : 0);
}

// Kleine Zahl am Listen-Tab: wie viele Einträge noch offen sind
function aktualisiereZaehler() {
  const offen = holeListe().filter((e) => !e.erledigt).length;
  const zaehler = document.getElementById('listen-zaehler');
  zaehler.textContent = String(offen);
  zaehler.hidden = offen === 0;
}

start();
