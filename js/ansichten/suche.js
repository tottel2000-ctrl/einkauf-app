// Ansicht "Sortiment": Produkte suchen, nach Kette filtern, zur Liste hinzufügen.

import { el } from '../dom.js';
import { euro, packung, suchText } from '../format.js';
import { KETTEN, kettenName, kettenFarbe } from '../ketten.js';
import { hinzufuegen, eintragFuer, aendereMenge, istFavorit, favoritUmschalten } from '../speicher.js';
import { symbol } from '../symbole.js';
import { mengenRegler } from '../bausteine.js';
import {
  aktivesAngebot, kommendesAngebot, anzeigePreis, streichPreis, appHinweis, bisText, abText,
} from '../preise.js';

// Wie viele Treffer auf einmal gezeigt werden (später sind es tausende Produkte)
const SEITE = 50;

// Der Suchzustand bleibt erhalten, wenn du zwischen den Tabs wechselst.
const zustand = { text: '', kette: 'alle', nurFavoriten: false, nurAngebote: false, anzahl: SEITE };

// Gehört dieser Preis zur gewählten Kette (oder ist "Alle" gewählt)?
const passtZurKette = (preis) => zustand.kette === 'alle' || preis.kette === zustand.kette;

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
      chip('Angebote', zustand.nurAngebote, () => { zustand.nurAngebote = !zustand.nurAngebote; }),
      chip([symbol('stern', true), 'Favoriten'], zustand.nurFavoriten,
        () => { zustand.nurFavoriten = !zustand.nurFavoriten; }),
    );
  }

  function zeichneErgebnisse() {
    const woerter = suchText(zustand.text).split(/\s+/).filter(Boolean);
    const treffer = daten.produkte.filter((p) =>
      (!zustand.nurFavoriten || istFavorit(p.id)) &&
      p.preise.some((pr) => passtZurKette(pr) && anzeigePreis(pr) != null) &&
      (!zustand.nurAngebote ||
        p.preise.some((pr) => passtZurKette(pr) && (aktivesAngebot(pr) || kommendesAngebot(pr)))) &&
      woerter.every((w) => p._suche.includes(w)));

    const sichtbar = treffer.slice(0, zustand.anzahl);
    const rest = treffer.length - sichtbar.length;

    // Ein div mit el() bauen: el() lässt leere Teile (false) einfach weg
    ergebnisse.replaceChildren(el('div', {},
      el('p', { class: 'hinweis' }, trefferText(treffer.length, daten.produkte.length),
        daten.herkunft?.art === 'beispiel' && ' – Beispieldaten. Für echte Preise den Token in den Einstellungen eintragen.'),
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
  const zahl = (n) => n.toLocaleString('de-DE'); // 31524 -> 31.524
  if (anzahl === gesamt) return `${zahl(gesamt)} Produkte`;
  return `${zahl(anzahl)} von ${zahl(gesamt)} Produkten`;
}

function leerText() {
  if (zustand.nurAngebote && !zustand.text) return 'Gerade keine Angebote für diese Auswahl.';
  if (zustand.nurFavoriten && !zustand.text) {
    return 'Noch keine Favoriten. Tippe bei einem Produkt auf den Stern.';
  }
  return 'Keine Treffer. Versuch es mit einem kürzeren Suchwort.';
}

// Eine Produktkarte. Nach einer Änderung (Stern, +) wird nur diese Karte neu gezeichnet.
function produktKarte(produkt) {
  const preise = produkt.preise
    .filter((pr) => passtZurKette(pr) && anzeigePreis(pr) != null)
    .sort((a, b) => anzeigePreis(a) - anzeigePreis(b)); // günstigster zuerst (mit Angeboten)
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

  const angebot = aktivesAngebot(preis);
  const kommend = kommendesAngebot(preis);
  const grundpreis = (angebot ?? kommend)?.grundpreis ?? preis.grundpreis;
  const zusatz = [grundpreis, appHinweis(angebot ?? kommend)].filter(Boolean).join(' · ');
  const statt = streichPreis(preis);
  const klassen = ['preis', abgelaufen && 'abgelaufen', angebot && 'im-angebot', kommend && 'demnaechst']
    .filter(Boolean).join(' ');

  return el('li', { class: klassen },
    el('div', { class: 'kette-spalte' },
      el('span', { class: 'kette' },
        el('span', { class: 'punkt', style: `background:${kettenFarbe(preis.kette)}` }),
        ketteText,
        angebot && el('span', { class: 'angebot-schild' }, bisText(angebot)),
        kommend && el('span', { class: 'angebot-schild' }, abText(kommend)),
        abgelaufen && !angebot && el('span', { class: 'status' }, 'abgelaufen'),
        preis.status === 'alt' && !angebot && el('span', { class: 'status alt' }, 'älter'),
      ),
      zusatz && el('span', { class: 'grundpreis' }, zusatz),
    ),
    el('span', { class: 'betrag-spalte' },
      el('span', { class: 'betrag' }, (angebot ?? kommend)?.ab ? `ab ${euro(anzeigePreis(preis))}` : euro(anzeigePreis(preis))),
      statt != null && el('span', { class: 'streichpreis' }, euro(statt)),
    ),
    bedienung,
  );
}
