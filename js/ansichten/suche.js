// Ansicht "Sortiment".
// Etappe 1a: zeigt alle Produkte. Suche, Kettenfilter und "Zur Liste" folgen in 1b.

import { el } from '../dom.js';
import { euro, packung } from '../format.js';
import { kettenName, kettenFarbe } from '../ketten.js';

export function zeigeSuche(ziel, daten) {
  const produkte = daten.produkte ?? [];
  ziel.append(el('p', { class: 'hinweis' }, `${produkte.length} Produkte`));

  const liste = el('ul', { class: 'produkte' });
  for (const produkt of produkte) liste.append(produktKarte(produkt));
  ziel.append(liste);
}

function produktKarte(produkt) {
  // Günstigster Preis zuerst
  const preise = [...(produkt.preise ?? [])].sort((a, b) => a.preis_cent - b.preis_cent);

  return el('li', { class: 'karte' },
    el('div', { class: 'karte-kopf' },
      el('span', { class: 'produktname' }, produkt.name),
      produkt.eigenmarke && el('span', { class: 'marke' }, 'Eigenmarke'),
    ),
    el('div', { class: 'packung' }, packung(produkt.packung)),
    el('ul', { class: 'preise' }, preise.map(preisZeile)),
  );
}

function preisZeile(preis) {
  const abgelaufen = preis.status === 'abgelaufen';
  return el('li', { class: abgelaufen ? 'preis abgelaufen' : 'preis' },
    el('span', { class: 'kette' },
      el('span', { class: 'punkt', style: `background:${kettenFarbe(preis.kette)}` }),
      kettenName(preis.kette),
      abgelaufen && el('span', { class: 'status' }, 'abgelaufen'),
    ),
    el('span', { class: 'grundpreis' }, preis.grundpreis ?? ''),
    el('span', { class: 'betrag' }, euro(preis.preis_cent)),
  );
}
