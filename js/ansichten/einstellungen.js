// Ansicht "Einstellungen": Preisdaten, Token (Zugang zum privaten Repo), App-Version.

import { el } from '../dom.js';
import { datum } from '../format.js';
import { aktuelleDaten, aktualisiereDaten, datenStatus, zuletztGeprueft } from '../daten.js';
import { holeToken, speichereToken, entferneToken, siehtAusWieToken } from '../github.js';
import { abgleichen, abgleichStand, abgleichStatus, geraetName } from '../beobachtet.js';

// Bleibt beim Neuzeichnen erhalten (z. B. "Neue Preisdaten geladen")
let meldung = '';

export function zeigeEinstellungen(ziel) {
  // Nur neu zeichnen, wenn die Einstellungen noch angezeigt werden
  const neuZeichnen = () => {
    if (location.hash !== '#einstellungen') return;
    ziel.replaceChildren();
    zeigeEinstellungen(ziel);
  };

  // Bei GitHub nach neuen Preisdaten fragen und das Ergebnis anzeigen
  async function aktualisieren(starttext) {
    meldung = starttext;
    neuZeichnen();
    try {
      const ergebnis = await aktualisiereDaten({ erzwingen: true });
      meldung = ergebnis === 'neu'
        ? `Neue Preisdaten geladen: ${aktuelleDaten().produkte.length.toLocaleString('de-DE')} Produkte.`
        : 'Die Preisdaten sind aktuell.';
      await abgleichen(); // dabei auch gleich Liste/Favoriten melden
    } catch (fehler) {
      meldung = '';
    }
    neuZeichnen();
  }

  const daten = aktuelleDaten();
  const token = holeToken();

  // In ein el('div') packen: el() lässt leere Teile (null, false) einfach weg
  ziel.append(el('div', {},
    el('h2', { class: 'abschnitt' }, 'Preisdaten'),
    datenFelder(daten),
    datenStatus.fehler && el('p', { class: 'fehler' }, datenStatus.fehler.message),
    meldung && el('p', { class: 'hinweis', 'aria-live': 'polite' }, meldung),
    token && el('button', {
      type: 'button',
      class: 'knopf-breit',
      disabled: datenStatus.laeuft || undefined,
      onclick: () => aktualisieren('Frage bei GitHub nach …'),
    }, datenStatus.laeuft ? 'Lädt …' : 'Jetzt aktualisieren'),

    el('h2', { class: 'abschnitt' }, 'Zugang zum privaten Repo'),
    token ? tokenVorhanden(token, neuZeichnen) : tokenEingabe(aktualisieren, neuZeichnen),

    el('h2', { class: 'abschnitt' }, 'App'),
    appBereich(),
  ));
}

function datenFelder(daten) {
  const meta = daten.meta;
  const geprueft = zuletztGeprueft();
  const quelle = {
    github: 'Supermarktcheck.de, Angebote aus den Prospekten',
    beispiel: 'Beispieldaten (erfunden)',
  }[daten.herkunft?.art] ?? '–';
  const angebote = daten.produkte.filter((p) => p.preise.some((pr) => pr.angebot)).length;
  return el('dl', { class: 'felder' },
    feld('Quelle', quelle),
    feld('Stand', datum(meta.stand)),
    feld('Produkte', daten.produkte.length.toLocaleString('de-DE')),
    angebote > 0 && feld('Angebote', angebote.toLocaleString('de-DE')),
    holeToken() && feld('Zuletzt geprüft', geprueft ? zeitpunkt(geprueft) : 'noch nie'),
  );
}

// ---------- Token ----------

function tokenEingabe(aktualisieren, neuZeichnen) {
  const eingabe = el('input', {
    type: 'password',
    class: 'eingabe',
    placeholder: 'github_pat_…',
    autocomplete: 'off',
    autocapitalize: 'off',
    autocorrect: 'off',
    spellcheck: 'false',
    'aria-label': 'Token',
  });
  return el('form', {
    class: 'frei',
    onsubmit: (e) => {
      e.preventDefault();
      const wert = eingabe.value.trim();
      if (!siehtAusWieToken(wert)) {
        meldung = 'Das sieht nicht wie ein Token aus. Er beginnt mit „github_pat_“.';
        neuZeichnen();
        return;
      }
      eingabe.blur();
      speichereToken(wert);
      aktualisieren('Token gespeichert. Lade Preisdaten … (beim ersten Mal einige MB)');
    },
  },
    el('p', { class: 'hinweis' },
      'Damit die App deine Preisdaten laden kann, braucht sie einmalig deinen Token. ' +
      'Er wird nur auf diesem Gerät gespeichert und nur an GitHub geschickt.'),
    eingabe,
    el('button', { type: 'submit', class: 'knopf' }, 'Token speichern'),
  );
}

function tokenVorhanden(token, neuZeichnen) {
  const stand = abgleichStand();
  let gemeldet;
  if (abgleichStatus.fehler) gemeldet = 'Fehler (siehe unten)';
  else if (stand.gemeldet == null) gemeldet = 'noch nicht';
  else if (!stand.aktuell) gemeldet = 'wird gleich gesendet';
  else gemeldet = `${stand.gemeldet} Produkte`;

  return el('div', {},
    el('dl', { class: 'felder' },
      feld('Token', `gespeichert (…${token.slice(-4)})`),
      feld('Gerät', geraetName()),
      feld('Liste & Favoriten gemeldet', gemeldet),
    ),
    abgleichStatus.fehler && el('p', { class: 'fehler' },
      'Liste/Favoriten konnten nicht gemeldet werden: ' + abgleichStatus.fehler.message),
    el('button', {
      type: 'button',
      class: 'knopf-breit gefahr',
      onclick: () => {
        if (!confirm('Token von diesem Gerät entfernen? Die geladenen Preisdaten bleiben erhalten.')) return;
        entferneToken();
        meldung = 'Token entfernt.';
        neuZeichnen();
      },
    }, 'Token entfernen'),
  );
}

// ---------- App ----------

function appBereich() {
  const offlineBereit = Boolean(navigator.serviceWorker?.controller);
  const hinweis = el('p', { class: 'hinweis', 'aria-live': 'polite' });
  return el('div', {},
    el('dl', { class: 'felder' },
      feld('Version', self.APP_VERSION ?? '–'),
      feld('Offline', offlineBereit ? 'bereit' : 'noch nicht – App einmal mit Internet neu öffnen'),
    ),
    el('button', {
      type: 'button',
      class: 'knopf-breit',
      onclick: async () => {
        hinweis.textContent = 'Suche nach neuer Version …';
        try {
          const registrierung = await navigator.serviceWorker?.getRegistration();
          if (!registrierung) { hinweis.textContent = 'Update-Prüfung hier nicht möglich.'; return; }
          await registrierung.update();
          hinweis.textContent = registrierung.installing || registrierung.waiting
            ? 'Neue Version gefunden – die App lädt gleich neu.'
            : 'Du hast die neueste Version.';
        } catch {
          hinweis.textContent = 'Keine Verbindung – später noch einmal versuchen.';
        }
      },
    }, 'Nach neuer Version suchen'),
    hinweis,
  );
}

function feld(name, wert) {
  return el('div', { class: 'feld' }, el('dt', {}, name), el('dd', {}, wert));
}

function zeitpunkt(ms) {
  return new Date(ms).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' });
}
