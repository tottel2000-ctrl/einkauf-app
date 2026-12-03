// Bausteine, die in mehreren Ansichten gleich aussehen sollen.

import { el } from './dom.js';
import { symbol } from './symbole.js';

// Mengenregler  [−] 2 [+]
// Bei Menge 1 wird aus "−" ein Mülleimer: Antippen entfernt den Eintrag.
export function mengenRegler({ menge, name, weniger, mehr }) {
  return el('div', { class: 'stepper' },
    el('button', {
      type: 'button',
      'aria-label': menge === 1 ? `${name} von der Liste entfernen` : `${name}: Menge verringern`,
      onclick: weniger,
    }, menge === 1 ? symbol('muell') : '−'),
    el('span', { class: 'menge', 'aria-label': `Menge ${menge}` }, String(menge)),
    el('button', { type: 'button', 'aria-label': `${name}: Menge erhöhen`, onclick: mehr }, '+'),
  );
}
