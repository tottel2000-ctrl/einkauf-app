// Ansicht "Einkaufsliste": nach Kette gruppiert, mit Summe pro Kette.
// Im Laden: Kreis links (oder den Namen) antippen = abhaken.

import { el } from '../dom.js';
import { euro, packung } from '../format.js';
import { KETTEN, kettenName, kettenFarbe } from '../ketten.js';
import {
  holeListe, aendereMenge, freienEintragHinzufuegen, listeLeeren,
  erledigtUmschalten, erledigteEntfernen,
} from '../speicher.js';
import { symbol } from '../symbole.js';
import { mengenRegler } from '../bausteine.js';
import { aktivesAngebot, kommendesAngebot, anzeigePreis, appHinweis, bisText, abText } from '../preise.js';

export function zeigeListe(ziel, daten) {
  function neuZeichnen() {
    const scrollPosition = window.scrollY; // beim Abhaken nicht nach oben springen
    ziel.replaceChildren();
    zeigeListe(ziel, daten);
    window.scrollTo(0, scrollPosition);
  }

  ziel.append(freierEintragFormular(neuZeichnen));

  const eintraege = holeListe();
  if (eintraege.length === 0) {
    ziel.append(el('p', { class: 'leer' },
      'Deine Liste ist leer. Tippe im Tab „Sortiment“ bei einem Preis auf +.'));
    return;
  }

  // Gruppen in der Reihenfolge aus ketten.js, "ohne Kette" zuletzt
  const reihenfolge = [...Object.keys(KETTEN), null];
  let gesamt = 0;

  for (const kette of reihenfolge) {
    const gruppe = eintraege.filter((e) => (e.kette ?? null) === kette);
    if (gruppe.length === 0) continue;

    // Offene zuerst, abgehakte ans Ende der Gruppe
    const sortiert = [...gruppe.filter((e) => !e.erledigt), ...gruppe.filter((e) => e.erledigt)];
    const zeilen = sortiert.map((e) => ({ eintrag: e, preis: aktuellerPreis(e, daten) }));
    const summe = zeilen.reduce((s, z) => s + (anzeigePreis(z.preis) ?? 0) * z.eintrag.menge, 0);
    const mitAbgelaufenen = zeilen.some((z) => z.preis?.status === 'abgelaufen' && !aktivesAngebot(z.preis));
    const erledigt = gruppe.filter((e) => e.erledigt).length;
    gesamt += summe;

    ziel.append(el('section', { class: 'gruppe' },
      el('h2', { class: 'gruppe-kopf' },
        el('span', { class: 'kette' },
          kette && el('span', { class: 'punkt', style: `background:${kettenFarbe(kette)}` }),
          kette ? kettenName(kette) : 'Ohne Kette',
          erledigt > 0 && el('span', { class: 'fortschritt' }, `${erledigt}/${gruppe.length}`),
        ),
        summe > 0 && el('span', { class: 'betrag' }, euro(summe)),
      ),
      el('ul', { class: 'eintraege' }, zeilen.map((z) => eintragZeile(z.eintrag, z.preis, neuZeichnen))),
      mitAbgelaufenen && el('p', { class: 'fussnote' }, 'Summe enthält abgelaufene Preise.'),
    ));
  }

  const anzahlErledigt = eintraege.filter((e) => e.erledigt).length;
  // append() würde "false" als Text anzeigen -> leere Teile vorher herausfiltern
  ziel.append(...[
    el('div', { class: 'gesamt' }, el('span', {}, 'Gesamt'), el('span', { class: 'betrag' }, euro(gesamt))),
    anzahlErledigt > 0 && el('button', {
      type: 'button',
      class: 'knopf-breit',
      onclick: () => { erledigteEntfernen(); neuZeichnen(); },
    }, `Erledigte entfernen (${anzahlErledigt})`),
    el('button', {
      type: 'button',
      class: 'knopf-breit gefahr',
      onclick: () => {
        if (confirm('Die ganze Liste leeren?')) { listeLeeren(); neuZeichnen(); }
      },
    }, 'Liste leeren'),
  ].filter(Boolean));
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
  const angebot = aktivesAngebot(preis);
  const kommend = kommendesAngebot(preis);
  const abgelaufen = preis?.status === 'abgelaufen' && !angebot;
  const einzel = anzeigePreis(preis);
  const details = [packung(eintrag.packung), einzel != null && `je ${euro(einzel)}`, appHinweis(angebot ?? kommend)]
    .filter(Boolean).join(' · ');
  const umschalten = () => { erledigtUmschalten(eintrag.id); neuZeichnen(); };
  const schilder = [
    angebot && el('span', { class: 'angebot-schild' }, `Angebot ${bisText(angebot)}`),
    kommend && el('span', { class: 'angebot-schild' }, `Angebot ${abText(kommend)}`),
    abgelaufen && el('span', { class: 'status' }, 'abgelaufen'),
    preis?.status === 'alt' && !angebot && el('span', { class: 'status alt' }, 'älter'),
  ].filter(Boolean);

  return el('li', { class: eintrag.erledigt ? 'eintrag erledigt' : 'eintrag' },
    el('button', {
      type: 'button',
      class: 'haken',
      'aria-pressed': String(eintrag.erledigt),
      'aria-label': eintrag.erledigt ? `${eintrag.name}: wieder offen` : `${eintrag.name} abhaken`,
      onclick: umschalten,
    }, symbol('haken')),
    el('div', { class: 'eintrag-text', onclick: umschalten },
      el('div', { class: 'produktname' }, eintrag.name),
      details && el('div', { class: 'packung' }, details),
      schilder.length > 0 && el('div', { class: 'schilder' }, schilder),
    ),
    // Abgehakt: nur noch die Menge anzeigen, kein Regler (weniger Fehlbedienung)
    eintrag.erledigt
      ? el('span', { class: 'menge-fest' }, `${eintrag.menge}×`)
      : mengenRegler({
          menge: eintrag.menge,
          name: eintrag.name,
          weniger: () => { aendereMenge(eintrag.id, -1); neuZeichnen(); },
          mehr: () => { aendereMenge(eintrag.id, 1); neuZeichnen(); },
        }),
    el('span', { class: angebot || kommend ? 'betrag angebot' : 'betrag' }, einzel != null ? euro(einzel * eintrag.menge) : ''),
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
