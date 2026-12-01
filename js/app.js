// Einstiegspunkt der App.
// Aufgabe: Daten laden und je nach Tab (#suche, #liste, #einstellungen)
// die passende Ansicht in <main id="inhalt"> anzeigen.

import { ladeProdukte } from './daten.js';
import { el } from './dom.js';
import { zeigeSuche } from './ansichten/suche.js';
import { zeigeListe } from './ansichten/liste.js';
import { zeigeEinstellungen } from './ansichten/einstellungen.js';

const ANSICHTEN = {
  suche:         { titel: 'Sortiment',     zeigen: zeigeSuche },
  liste:         { titel: 'Einkaufsliste', zeigen: zeigeListe },
  einstellungen: { titel: 'Einstellungen', zeigen: zeigeEinstellungen },
};

let daten = { meta: {}, produkte: [] };
let ladeFehler = null;

async function start() {
  try {
    daten = await ladeProdukte();
  } catch (fehler) {
    ladeFehler = fehler;
    console.error(fehler);
  }
  // Wenn ein Tab angetippt wird, ändert sich der Teil hinter "#" in der Adresse.
  window.addEventListener('hashchange', wechsleAnsicht);
  wechsleAnsicht();
}

function wechsleAnsicht() {
  const name = location.hash.slice(1) || 'suche';
  const ansicht = ANSICHTEN[name] ?? ANSICHTEN.suche;

  document.getElementById('titel').textContent = ansicht.titel;
  for (const tab of document.querySelectorAll('.tabs a')) {
    tab.classList.toggle('aktiv', tab.dataset.tab === name);
  }

  const inhalt = document.getElementById('inhalt');
  inhalt.replaceChildren();
  if (ladeFehler) {
    inhalt.append(el('p', { class: 'fehler' }, 'Daten konnten nicht geladen werden: ' + ladeFehler.message));
  }
  ansicht.zeigen(inhalt, daten);
  window.scrollTo(0, 0);
}

start();
