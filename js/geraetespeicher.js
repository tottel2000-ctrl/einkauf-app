// Großer Speicher auf dem Gerät ("IndexedDB") für die Preisdaten.
//
// localStorage (für Liste und Favoriten) ist nur für kleine Mengen gedacht.
// Die Preisdaten sind mehrere MB groß – dafür ist IndexedDB da.
// Gespeichert wird einfach: Name -> Wert.

const DATENBANK = 'einkauf';
const ABLAGE = 'dateien';

let verbindung = null;

function oeffnen() {
  verbindung ??= new Promise((fertig, fehler) => {
    const anfrage = indexedDB.open(DATENBANK, 1);
    anfrage.onupgradeneeded = () => anfrage.result.createObjectStore(ABLAGE);
    anfrage.onsuccess = () => fertig(anfrage.result);
    anfrage.onerror = () => { verbindung = null; fehler(anfrage.error); };
  });
  return verbindung;
}

async function vorgang(modus, aktion) {
  const db = await oeffnen();
  return new Promise((fertig, fehler) => {
    const tx = db.transaction(ABLAGE, modus);
    const anfrage = aktion(tx.objectStore(ABLAGE));
    tx.oncomplete = () => fertig(anfrage.result);
    tx.onerror = () => fehler(tx.error);
    tx.onabort = () => fehler(tx.error);
  });
}

export const lies = (name) => vorgang('readonly', (ablage) => ablage.get(name));
export const schreib = (name, wert) => vorgang('readwrite', (ablage) => ablage.put(wert, name));
export const loesche = (name) => vorgang('readwrite', (ablage) => ablage.delete(name));
