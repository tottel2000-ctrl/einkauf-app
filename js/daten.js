// Woher kommen die Produktdaten?
// Etappe 1: aus der Datei beispieldaten.json (frei erfunden, liegt im öffentlichen Repo).
// Etappe 2e: stattdessen per Token aus dem privaten Repo "einkauf-daten",
//            gespeichert auf dem Gerät, damit es offline funktioniert.

export async function ladeProdukte() {
  const antwort = await fetch('beispieldaten.json', { cache: 'no-cache' });
  if (!antwort.ok) throw new Error(`HTTP ${antwort.status}`);
  return antwort.json();
}
