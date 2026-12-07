// Meldet dem privaten Repo, welche Produkte auf deiner Liste oder bei den
// Favoriten stehen. Der wöchentliche Abruf (Etappe 4) holt für genau diese
// Produkte die Produktseite mit dem genauen Status (gültig / älter / abgelaufen).
//
// iPhone und iPad haben getrennte Listen. Darum schreibt jedes Gerät seine
// eigene Datei:  daten/beobachtet/<gerät>.json  (z. B. iphone-k3x9.json)
// Geschrieben wird nur, wenn sich die Produkte wirklich geändert haben, und
// erst 30 Sekunden nach der letzten Änderung (bzw. sofort beim Verlassen der
// App) – so entstehen im Repo nicht für jeden Tipp einzelne Einträge.

import { holeListe, holeFavoriten, beiAenderung } from './speicher.js';
import { holeToken, dateiInfo, schreibeDatei } from './github.js';

const SCHLUESSEL_GERAET = 'einkauf.geraet.v1';
const SCHLUESSEL_STAND = 'einkauf.beobachtet.v1'; // zuletzt erfolgreich geschrieben: { ids, sha }
const WARTEZEIT_MS = 30_000;

export const abgleichStatus = { fehler: null };

export function geraetName() {
  let name = localStorage.getItem(SCHLUESSEL_GERAET);
  if (!name) {
    const ua = navigator.userAgent;
    const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const art = ipad ? 'ipad' : /iPhone/.test(ua) ? 'iphone' : 'geraet';
    name = `${art}-${Math.random().toString(36).slice(2, 6)}`;
    localStorage.setItem(SCHLUESSEL_GERAET, name);
  }
  return name;
}

const pfad = () => `daten/beobachtet/${geraetName()}.json`;

// IDs aller Produkte aus Liste und Favoriten (ohne freie Einträge und Beispielprodukte)
export function beobachteteIds() {
  const ids = new Set([...holeListe().map((e) => e.produktId), ...holeFavoriten()]);
  return [...ids].filter((id) => id && !id.startsWith('bsp-')).sort();
}

// Wie viele Produkte zuletzt gemeldet wurden und ob das noch aktuell ist
export function abgleichStand() {
  const stand = gemerkterStand();
  return {
    gemeldet: stand.ids ? JSON.parse(stand.ids).length : null,
    aktuell: stand.ids === JSON.stringify(beobachteteIds()),
  };
}

function gemerkterStand() {
  try { return JSON.parse(localStorage.getItem(SCHLUESSEL_STAND)) ?? {}; } catch { return {}; }
}

let zeitgeber = null;
let laufend = false;
let nochmal = false;

export function starteAbgleich() {
  beiAenderung(() => {
    clearTimeout(zeitgeber);
    zeitgeber = setTimeout(abgleichen, WARTEZEIT_MS);
  });
  // App geht in den Hintergrund (oder kommt zurück): Ausstehendes gleich senden
  document.addEventListener('visibilitychange', () => {
    clearTimeout(zeitgeber);
    abgleichen();
  });
  abgleichen();
}

export async function abgleichen() {
  if (!holeToken()) return;
  if (laufend) { nochmal = true; return; }
  laufend = true;
  try {
    const ids = beobachteteIds();
    const idsText = JSON.stringify(ids);
    const stand = gemerkterStand();
    if (stand.ids === idsText) return; // nichts Neues

    const text = JSON.stringify({
      geraet: geraetName(),
      geaendert: new Date().toISOString().slice(0, 10),
      produkte: ids,
    }, null, 1) + '\n';
    const nachricht = `App (${geraetName()}): ${ids.length} beobachtete Produkte`;

    let sha;
    try {
      sha = await schreibeDatei(pfad(), text, stand.sha, nachricht);
    } catch (fehler) {
      // 409/422: die gemerkte Version passt nicht (z. B. App neu installiert) -> aktuelle holen
      if (fehler.status !== 409 && fehler.status !== 422) throw fehler;
      const info = await dateiInfo(pfad());
      sha = await schreibeDatei(pfad(), text, info?.sha, nachricht);
    }
    localStorage.setItem(SCHLUESSEL_STAND, JSON.stringify({ ids: idsText, sha }));
    abgleichStatus.fehler = null;
  } catch (fehler) {
    // Ohne Internet still bleiben: beim nächsten Öffnen wird es erneut versucht
    if (fehler.art !== 'offline') abgleichStatus.fehler = fehler;
    console.warn('Liste/Favoriten nicht gemeldet:', fehler.message);
  } finally {
    laufend = false;
    if (nochmal) { nochmal = false; abgleichen(); }
  }
}
