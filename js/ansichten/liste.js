// Ansicht "Einkaufsliste". Wird in Etappe 1b gebaut.

import { el } from '../dom.js';

export function zeigeListe(ziel) {
  ziel.append(el('p', { class: 'leer' }, 'Hier erscheint bald deine Einkaufsliste (Etappe 1b).'));
}
