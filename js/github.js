// Zugriff auf das PRIVATE Repo "einkauf-daten" über die GitHub-API.
//
// Der Token (dein persönlicher Schlüssel) wird nur auf diesem Gerät gespeichert
// und nur an api.github.com geschickt – nirgendwo sonst hin. Im öffentlichen
// Repo steht er nicht, und Preisdaten liegen dort auch nicht.

export const REPO = 'tottel2000-ctrl/einkauf-daten';
const API = `https://api.github.com/repos/${REPO}/contents/`;
const SCHLUESSEL_TOKEN = 'einkauf.token.v1';

// ---------- Token ----------

export function holeToken() {
  try { return localStorage.getItem(SCHLUESSEL_TOKEN) ?? ''; } catch { return ''; }
}

export function speichereToken(token) {
  localStorage.setItem(SCHLUESSEL_TOKEN, token.trim());
}

export function entferneToken() {
  localStorage.removeItem(SCHLUESSEL_TOKEN);
}

// Grobe Prüfung beim Eintippen: GitHub-Tokens beginnen mit "github_pat_" (fein) oder "ghp_"
export const siehtAusWieToken = (text) => /^(github_pat_|ghp_)[A-Za-z0-9_]{20,}$/.test(text.trim());

// ---------- Anfragen ----------

// Fehler mit verständlicher Meldung; "art" hilft beim Reagieren (z. B. offline = still bleiben)
export class GithubFehler extends Error {
  constructor(art, meldung, status = 0) {
    super(meldung);
    this.art = art;
    this.status = status;
  }
}

async function anfrage(pfad, { accept = 'application/vnd.github.object+json', ...optionen } = {}) {
  const token = holeToken();
  if (!token) throw new GithubFehler('kein-token', 'Noch kein Token eingetragen.');

  let antwort;
  try {
    antwort = await fetch(API + pfad, {
      ...optionen,
      cache: 'no-store', // immer frisch fragen, nie eine alte Kopie aus dem Browser
      headers: { Authorization: `Bearer ${token}`, Accept: accept, ...optionen.headers },
    });
  } catch {
    throw new GithubFehler('offline', 'Keine Verbindung zu GitHub.');
  }
  if (antwort.ok) return antwort;

  switch (antwort.status) {
    case 401: throw new GithubFehler('token', 'Token ungültig oder abgelaufen – bitte neuen Token eintragen.');
    case 403: throw new GithubFehler('rechte', 'Zugriff verweigert – fehlt dem Token das Recht „Contents“?');
    case 404: throw new GithubFehler('fehlt', 'Nicht gefunden – hat der Token Zugriff auf „einkauf-daten“?');
    // 409/422 beim Schreiben: Datei wurde inzwischen anderswo geändert
    default:  throw new GithubFehler('server', `GitHub antwortet mit Fehler ${antwort.status}.`, antwort.status);
  }
}

// Kurzinfo zu einer Datei: { sha, size } – sha ändert sich bei jeder neuen Version.
// Gibt null zurück, wenn die Datei (noch) nicht existiert.
export async function dateiInfo(pfad) {
  try {
    const info = await (await anfrage(pfad)).json();
    return { sha: info.sha, size: info.size };
  } catch (fehler) {
    if (fehler.art === 'fehlt') return null;
    throw fehler;
  }
}

// Darf der Token überhaupt ins Repo schauen? (GitHub sagt bei fehlendem Zugriff
// auf ein privates Repo absichtlich nur "nicht gefunden" – das unterscheiden wir hier.)
export async function repoSichtbar() {
  try {
    await anfrage('');
    return true;
  } catch (fehler) {
    if (fehler.art === 'fehlt') return false;
    throw fehler;
  }
}

// Inhalt einer Datei als Text (auch große Dateien bis 100 MB)
export async function dateiText(pfad) {
  return (await anfrage(pfad, { accept: 'application/vnd.github.raw+json' })).text();
}

// Datei anlegen oder ersetzen. "sha" = Version, die ersetzt wird (bei neuen Dateien leer).
// Gibt die neue sha zurück.
export async function schreibeDatei(pfad, text, sha, nachricht) {
  const antwort = await anfrage(pfad, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: nachricht, content: base64(text), ...(sha && { sha }) }),
  });
  return (await antwort.json()).content.sha;
}

// GitHub erwartet den Dateiinhalt base64-kodiert (Umlaute vorher als UTF-8)
function base64(text) {
  let binaer = '';
  for (const byte of new TextEncoder().encode(text)) binaer += String.fromCharCode(byte);
  return btoa(binaer);
}
