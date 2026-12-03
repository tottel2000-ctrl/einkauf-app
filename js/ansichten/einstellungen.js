// Ansicht "Einstellungen".
// Zeigt Datenstand, App-Version und Offline-Status. Die Token-Eingabe folgt in Etappe 2e.

import { el } from '../dom.js';
import { datum } from '../format.js';

export function zeigeEinstellungen(ziel, daten) {
  const meta = daten.meta ?? {};
  const offlineBereit = Boolean(navigator.serviceWorker?.controller);
  const meldung = el('p', { class: 'hinweis', 'aria-live': 'polite' });

  ziel.append(
    el('h2', { class: 'abschnitt' }, 'Daten'),
    el('dl', { class: 'felder' },
      feld('Stand', datum(meta.stand)),
      feld('Produkte', String(daten.produkte?.length ?? 0)),
      feld('Quelle', meta.quelle === 'beispiel' ? 'Beispieldaten (erfunden)' : (meta.quelle ?? '–')),
    ),
    el('h2', { class: 'abschnitt' }, 'App'),
    el('dl', { class: 'felder' },
      feld('Version', self.APP_VERSION ?? '–'),
      feld('Offline', offlineBereit ? 'bereit' : 'noch nicht – App einmal mit Internet neu öffnen'),
    ),
    el('button', {
      type: 'button',
      class: 'knopf-breit',
      onclick: async () => {
        meldung.textContent = 'Suche nach neuer Version …';
        try {
          const registrierung = await navigator.serviceWorker?.getRegistration();
          if (!registrierung) { meldung.textContent = 'Update-Prüfung hier nicht möglich.'; return; }
          await registrierung.update();
          meldung.textContent = registrierung.installing || registrierung.waiting
            ? 'Neue Version gefunden – die App lädt gleich neu.'
            : 'Du hast die neueste Version.';
        } catch {
          meldung.textContent = 'Keine Verbindung – später noch einmal versuchen.';
        }
      },
    }, 'Nach neuer Version suchen'),
    meldung,
  );
}

function feld(name, wert) {
  return el('div', { class: 'feld' }, el('dt', {}, name), el('dd', {}, wert));
}
