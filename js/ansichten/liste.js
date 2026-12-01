// Ansicht "Einkaufsliste": nach Kette gruppiert, mit Summe pro Kette.
// Abhaken im Laden folgt in Etappe 1c.

import { el } from '../dom.js';
import { euro, packung } from '../format.js';
import { KETTEN, kettenName, kettenFarbe } from '../ketten.js';
import { holeListe, aendereMenge, freienEintragHinzufuegen, listeLeeren } from '../speicher.js';
import { symbol } from '../symbole.js';

export function zeigeListe(ziel, daten) {
  function neuZeichnen() {
    ziel.replaceChildren();
    zeigeListe(ziel, daten);
  }

  ziel.append(freierEintragFormular(neuZeichnen));

  const eintraege = holeListe();
  if (eintraege.length === 0) {
    ziel.append(el('p', { class: 'leer' },
      'Deine Liste ist leer. Tippe im Tab „Sortiment“ bei einem Preis auf +.'));
    return;
  }

  // Einträge nach Kette sortieren: Reihenfolge wie in ketten.js, "ohne Kette" zuletzt
  const reihenfolge = [...Object.keys(KETTEN), null];
  let gesamt = 0;

  for (const kette of reihenfolge) {
    const gruppe = eintraege.filter((e) => (e.kette ?? null) === kette);
    if (gruppe.length === 0) continue;

    const zeilen = gruppe.map((e) => ({ eintrag: e, preis: aktuellerPreis(e, daten) }));
    const summe = zeilen.reduce((s, z) => s + (z.preis ? z.preis.preis_cent * z.eintrag.menge : 0), 0);
    const mitAbgelaufenen = zeilen.some((z) => z.preis?.status === 'abgelaufen');
    gesamt += summe;

    ziel.append(el('section', { class: 'gruppe' },
      el('h2', { class: 'gruppe-kopf' },
        el('span', { class: 'kette' },
          kette && el('span', { class: 'punkt', style: `background:${kettenFarbe(kette)}` }),
          kette ? kettenName(kette) : 'Ohne Kette'),
        summe > 0 && el('span', { class: 'betrag' }, euro(summe)),
      ),
      el('ul', { class: 'eintraege' }, zeilen.map((z) => eintragZeile(z.eintrag, z.preis, neuZeichnen))),
      mitAbgelaufenen && el('p', { class: 'fussnote' }, 'Summe enthält abgelaufene Preise.'),
    ));
  }

  ziel.append(
    el('div', { class: 'gesamt' }, el('span', {}, 'Gesamt'), el('span', { class: 'betrag' }, euro(gesamt))),
    el('button', {
      type: 'button',
      class: 'knopf-breit gefahr',
      onclick: () => {
        if (confirm('Die ganze Liste leeren?')) { listeLeeren(); neuZeichnen(); }
      },
    }, 'Liste leeren'),
  );
}

// Aktuellen Preis aus den Produktdaten holen. Fehlt das Produkt dort
// (z. B. nach einer Datenaktualisierung), gilt der gespeicherte Preis.
function aktuellerPreis(eintrag, daten) {
  if (!eintrag.produktId) return null; // freier Eintrag ohne Preis
  const produkt = daten.index.get(eintrag.produktId);
  const preis = produkt?.preise.find((p) => p.kette === eintrag.kette);
  if (preis) return preis;
  return eintrag.preis_cent != null ? { preis_cent: eintrag.preis_cent, status: eintrag.status } : null;
}

function eintragZeile(eintrag, preis, neuZeichnen) {
  const abgelaufen = preis?.status === 'abgelaufen';
  const details = [packung(eintrag.packung), preis && `je ${euro(preis.preis_cent)}`].filter(Boolean).join(' · ');

  return el('li', { class: 'eintrag' },
    el('div', { class: 'eintrag-text' },
      el('div', { class: 'produktname' }, eintrag.name),
      (details || abgelaufen) && el('div', { class: 'packung' },
        details, abgelaufen && ' ', abgelaufen && el('span', { class: 'status' }, 'abgelaufen')),
    ),
    el('div', { class: 'stepper' },
      el('button', {
        type: 'button',
        'aria-label': eintrag.menge === 1 ? `${eintrag.name} entfernen` : 'Menge verringern',
        onclick: () => { aendereMenge(eintrag.id, -1); neuZeichnen(); },
      }, eintrag.menge === 1 ? symbol('muell') : '−'),
      el('span', { class: 'menge', 'aria-label': `Menge ${eintrag.menge}` }, String(eintrag.menge)),
      el('button', {
        type: 'button',
        'aria-label': 'Menge erhöhen',
        onclick: () => { aendereMenge(eintrag.id, 1); neuZeichnen(); },
      }, '+'),
    ),
    el('span', { class: 'betrag' }, preis ? euro(preis.preis_cent * eintrag.menge) : ''),
  );
}

// Formular oben: freien Eintrag hinzufügen, z. B. "Brot vom Bäcker"
function freierEintragFormular(neuZeichnen) {
  const text = el('input', {
    type: 'text',
    class: 'eingabe',
    placeholder: 'Eigener Eintrag, z. B. Brot vom Bäcker',
    'aria-label': 'Eigener Eintrag',
    enterkeyhint: 'done',
  });
  const kette = el('select', { class: 'eingabe', 'aria-label': 'Kette' },
    el('option', { value: '' }, 'Ohne Kette'),
    Object.entries(KETTEN).map(([id, k]) => el('option', { value: id }, k.name)),
  );

  return el('form', {
    class: 'frei',
    onsubmit: (e) => {
      e.preventDefault();
      const wert = text.value.trim();
      if (!wert) { text.focus(); return; }
      freienEintragHinzufuegen(wert, kette.value);
      neuZeichnen();
    },
  },
    text,
    el('div', { class: 'frei-zeile' }, kette, el('button', { type: 'submit', class: 'knopf' }, 'Hinzufügen')),
  );
}
