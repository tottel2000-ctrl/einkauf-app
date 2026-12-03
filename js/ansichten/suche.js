// Ansicht "Sortiment": Produkte suchen, nach Kette filtern, zur Liste hinzufügen.

import { el } from '../dom.js';
import { euro, packung, suchText } from '../format.js';
import { KETTEN, kettenName, kettenFarbe } from '../ketten.js';
import { hinzufuegen, eintragFuer, aendereMenge, istFavorit, favoritUmschalten } from '../speicher.js';
import { symbol } from '../symbole.js';
import { mengenRegler } from '../bausteine.js';

// Wie viele Treffer auf einmal gezeigt werden (später sind es tausende Produkte)
const SEITE = 50;

// Der Suchzustand bleibt erhalten, wenn du zwischen den Tabs wechselst.
const zustand = { text: '', kette: 'alle', nurFavoriten: false, anzahl: SEITE };

export function zeigeSuche(ziel, daten, kopfExtra) {
  // --- Suchfeld und Filter (oben im Kopf, bleiben beim Scrollen sichtbar) ---
  const feld = el('input', {
    type: 'search',
    class: 'suchfeld',
    placeholder: 'Produkt suchen …',
    value: zustand.text,
    autocomplete: 'off',
    autocorrect: 'off',
    enterkeyhint: 'search',
    'aria-label': 'Produkt suchen',
    oninput: (e) => {
      zustand.text = e.target.value;
      zustand.anzahl = SEITE;
      zeichneErgebnisse();
    },
    // "Suchen" auf der Tastatur schließt die Tastatur
    onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); },
  });
  const filter = el('div', { class: 'chips', role: 'toolbar', 'aria-label': 'Filter' });
  kopfExtra.append(feld, filter);

  const ergebnisse = el('div');
  ziel.append(ergebnisse);

  function chip(inhalt, aktiv, aktion) {
    return el('button', {
      type: 'button',
      class: aktiv ? 'chip aktiv' : 'chip',
      'aria-pressed': String(aktiv),
      onclick: () => {
        aktion();
        zustand.anzahl = SEITE;
        zeichneFilter();
        zeichneErgebnisse();
      },
    }, inhalt);
  }

  function zeichneFilter() {
    filter.replaceChildren(
      chip('Alle', zustand.kette === 'alle', () => { zustand.kette = 'alle'; }),
      ...Object.entries(KETTEN).map(([id, kette]) =>
        chip([el('span', { class: 'punkt', style: `background:${kette.farbe}` }), kette.name],
          zustand.kette === id,
          () => { zustand.kette = zustand.kette === id ? 'alle' : id; })),
      chip([symbol('stern', true), 'Favoriten'], zustand.nurFavoriten,
        () => { zustand.nurFavoriten = !zustand.nurFavoriten; }),
    );
  }

  function zeichneErgebnisse() {
    const woerter = suchText(zustand.text).split(/\s+/).filter(Boolean);
    const treffer = daten.produkte.filter((p) =>
      (!zustand.nurFavoriten || istFavorit(p.id)) &&
      (zustand.kette === 'alle' || p.preise.some((pr) => pr.kette === zustand.kette)) &&
      woerter.every((w) => p._suche.includes(w)));

    const sichtbar = treffer.slice(0, zustand.anzahl);
    const rest = treffer.length - sichtbar.length;

    // Ein div mit el() bauen: el() lässt leere Teile (false) einfach weg
    ergebnisse.replaceChildren(el('div', {},
      el('p', { class: 'hinweis' }, trefferText(treffer.length, daten.produkte.length)),
      treffer.length === 0 && el('p', { class: 'leer' }, leerText()),
      el('ul', { class: 'produkte' }, sichtbar.map(produktKarte)),
      rest > 0 && el('button', {
        type: 'button',
        class: 'knopf-breit',
        onclick: () => { zustand.anzahl += SEITE; zeichneErgebnisse(); },
      }, `${Math.min(rest, SEITE)} weitere anzeigen`),
    ));
  }

  zeichneFilter();
  zeichneErgebnisse();
}

function trefferText(anzahl, gesamt) {
  if (anzahl === gesamt) return `${gesamt} Produkte`;
  return `${anzahl} von ${gesamt} Produkten`;
}

function leerText() {
  if (zustand.nurFavoriten && !zustand.text) {
    return 'Noch keine Favoriten. Tippe bei einem Produkt auf den Stern.';
  }
  return 'Keine Treffer. Versuch es mit einem kürzeren Suchwort.';
}

// Eine Produktkarte. Nach einer Änderung (Stern, +) wird nur diese Karte neu gezeichnet.
function produktKarte(produkt) {
  const preise = produkt.preise
    .filter((pr) => zustand.kette === 'alle' || pr.kette === zustand.kette)
    .sort((a, b) => a.preis_cent - b.preis_cent); // günstigster zuerst
  const favorit = istFavorit(produkt.id);
  const details = [packung(produkt.packung), produkt.eigenmarke && 'Eigenmarke'].filter(Boolean).join(' · ');

  const karte = el('li', { class: 'karte' },
    el('div', { class: 'karte-kopf' },
      el('div', {},
        el('div', { class: 'produktname' }, produkt.name),
        el('div', { class: 'packung' }, details),
      ),
      el('button', {
        type: 'button',
        class: favorit ? 'stern aktiv' : 'stern',
        'aria-pressed': String(favorit),
        'aria-label': favorit ? 'Aus Favoriten entfernen' : 'Als Favorit markieren',
        onclick: () => { favoritUmschalten(produkt.id); neuZeichnen(); },
      }, symbol('stern', favorit)),
    ),
    el('ul', { class: 'preise' }, preise.map((preis) => preisZeile(produkt, preis, neuZeichnen))),
  );

  function neuZeichnen() { karte.replaceWith(produktKarte(produkt)); }
  return karte;
}

// Eine Zeile je Kette:  Kette (darunter Grundpreis) | Preis | [+] oder [− 2 +]
function preisZeile(produkt, preis, neuZeichnen) {
  const abgelaufen = preis.status === 'abgelaufen';
  const eintrag = eintragFuer(produkt.id, preis.kette);
  const ketteText = kettenName(preis.kette);

  const bedienung = eintrag
    ? mengenRegler({
        menge: eintrag.menge,
        name: `${produkt.name} bei ${ketteText}`,
        weniger: () => { aendereMenge(eintrag.id, -1); neuZeichnen(); },
        mehr: () => { aendereMenge(eintrag.id, 1); neuZeichnen(); },
      })
    : el('button', {
        type: 'button',
        class: 'plus',
        'aria-label': `${produkt.name} bei ${ketteText} zur Liste hinzufügen`,
        onclick: () => { hinzufuegen(produkt, preis); neuZeichnen(); },
      }, '+');

  return el('li', { class: abgelaufen ? 'preis abgelaufen' : 'preis' },
    el('div', { class: 'kette-spalte' },
      el('span', { class: 'kette' },
        el('span', { class: 'punkt', style: `background:${kettenFarbe(preis.kette)}` }),
        ketteText,
        abgelaufen && el('span', { class: 'status' }, 'abgelaufen'),
      ),
      preis.grundpreis && el('span', { class: 'grundpreis' }, preis.grundpreis),
    ),
    el('span', { class: 'betrag' }, euro(preis.preis_cent)),
    bedienung,
  );
}
