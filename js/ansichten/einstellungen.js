// Ansicht "Einstellungen".
// Etappe 1a: zeigt Datenstand und App-Version. Die Token-Eingabe folgt in Etappe 2e.

import { el } from '../dom.js';
import { datum } from '../format.js';
import { APP_VERSION } from '../version.js';

export function zeigeEinstellungen(ziel, daten) {
  const meta = daten.meta ?? {};

  ziel.append(
    el('h2', { class: 'abschnitt' }, 'Daten'),
    el('dl', { class: 'felder' },
      feld('Stand', datum(meta.stand)),
      feld('Produkte', String(daten.produkte?.length ?? 0)),
      feld('Quelle', meta.quelle === 'beispiel' ? 'Beispieldaten (erfunden)' : (meta.quelle ?? '–')),
    ),
    el('h2', { class: 'abschnitt' }, 'App'),
    el('dl', { class: 'felder' },
      feld('Version', APP_VERSION),
    ),
  );
}

function feld(name, wert) {
  return el('div', { class: 'feld' }, el('dt', {}, name), el('dd', {}, wert));
}
