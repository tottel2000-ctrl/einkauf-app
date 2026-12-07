// Woher kommen die Produktdaten?
//
// 1. Beim Start: die zuletzt geladenen Preisdaten aus dem Gerätespeicher
//    (funktioniert auch ohne Internet). Gibt es dort noch nichts, die
//    erfundenen Beispieldaten aus beispieldaten.json.
// 2. Im Hintergrund: Ist ein Token eingetragen, fragt die App bei GitHub,
//    ob es im privaten Repo eine neuere daten/produkte.json gibt. Nur dann
//    wird die Datei geladen (sie ist mehrere MB groß) und gespeichert.

import { suchText } from './format.js';
import { holeToken, dateiInfo, dateiText, repoSichtbar, GithubFehler } from './github.js';
import { lies, schreib } from './geraetespeicher.js';

const PFAD = 'daten/produkte.json';
const SCHLUESSEL_GEPRUEFT = 'einkauf.datenGeprueft.v1';
const PRUEF_ABSTAND_MS = 60 * 60 * 1000; // höchstens einmal pro Stunde nachfragen

let aktuell = bereiteVor({ meta: {}, produkte: [] }, { art: 'leer' });

// Status für die Einstellungen
export const datenStatus = { fehler: null, laeuft: false };

// Wer über neue Daten informiert werden will (app.js zeichnet dann neu)
const beobachter = new Set();
export const beiNeuenDaten = (funktion) => beobachter.add(funktion);
export const aktuelleDaten = () => aktuell;

export function zuletztGeprueft() {
  return Number(localStorage.getItem(SCHLUESSEL_GEPRUEFT)) || 0;
}

// ---------- 1. Start: vom Gerät laden ----------

export async function ladeLokal() {
  try {
    const gespeichert = await lies('produkte');
    if (gespeichert) {
      aktuell = bereiteVor(JSON.parse(gespeichert.text),
        { art: 'github', sha: gespeichert.sha, geladen_am: gespeichert.geladen_am });
      return aktuell;
    }
  } catch (fehler) {
    console.warn('Gespeicherte Preisdaten nicht lesbar', fehler);
  }
  const antwort = await fetch('beispieldaten.json', { cache: 'no-cache' });
  if (!antwort.ok) throw new Error(`HTTP ${antwort.status}`);
  aktuell = bereiteVor(await antwort.json(), { art: 'beispiel' });
  return aktuell;
}

// ---------- 2. Bei GitHub nach neuen Daten fragen ----------

let laufend = null;

// Ergebnis: 'neu' (neue Daten geladen), 'aktuell' (nichts Neues),
// 'uebersprungen' (gerade erst geprüft) oder 'kein-token'.
// erzwingen = auch prüfen, wenn die letzte Prüfung erst kurz her ist
export function aktualisiereDaten({ erzwingen = false } = {}) {
  laufend ??= (async () => {
    datenStatus.laeuft = true;
    try {
      const ergebnis = await pruefen(erzwingen);
      datenStatus.fehler = null;
      return ergebnis;
    } catch (fehler) {
      datenStatus.fehler = fehler;
      throw fehler;
    } finally {
      datenStatus.laeuft = false;
      laufend = null;
    }
  })();
  return laufend;
}

async function pruefen(erzwingen) {
  if (!holeToken()) return 'kein-token';
  if (!erzwingen && Date.now() - zuletztGeprueft() < PRUEF_ABSTAND_MS) return 'uebersprungen';

  const info = await dateiInfo(PFAD);
  if (!info) {
    if (!(await repoSichtbar())) {
      throw new GithubFehler('fehlt', 'Der Token hat keinen Zugriff auf „einkauf-daten“. ' +
        'Auf github.com beim Token „Only select repositories“ → einkauf-daten und „Contents: Read and write“ einstellen.');
    }
    throw new GithubFehler('fehlt', 'Im Repo gibt es noch keine daten/produkte.json.');
  }
  localStorage.setItem(SCHLUESSEL_GEPRUEFT, String(Date.now()));
  if (info.sha === aktuell.herkunft.sha) return 'aktuell';

  const text = await dateiText(PFAD);
  const herkunft = { art: 'github', sha: info.sha, geladen_am: new Date().toISOString() };
  const daten = bereiteVor(JSON.parse(text), herkunft);
  try {
    await schreib('produkte', { text, sha: herkunft.sha, geladen_am: herkunft.geladen_am });
  } catch (fehler) {
    // Trotzdem anzeigen – nur offline stehen sie dann beim nächsten Start nicht bereit
    console.warn('Preisdaten konnten nicht auf dem Gerät gespeichert werden', fehler);
  }
  aktuell = daten;
  for (const funktion of beobachter) funktion(daten);
  return 'neu';
}

// ---------- Aufbereiten ----------

// Einmal nach dem Laden: Suchtext je Produkt vorberechnen und ein
// Verzeichnis id -> Produkt anlegen. Das hält die Suche auch bei
// vielen tausend Produkten schnell.
export function bereiteVor(daten, herkunft) {
  daten.meta ??= {};
  daten.produkte ??= [];
  daten.herkunft = herkunft;
  daten.index = new Map();
  for (const produkt of daten.produkte) {
    produkt.preise ??= [];
    produkt._suche = suchText(`${produkt.name} ${produkt.kategorie ?? ''}`);
    daten.index.set(produkt.id, produkt);
  }
  return daten;
}
