// Kleine Symbole (SVG) für Knöpfe. Die Texte hier sind fest im Code,
// deshalb ist es unbedenklich, sie als HTML einzusetzen.

const SYMBOLE = {
  stern: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
  haken: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  muell:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
};

export function symbol(name, gefuellt = false) {
  const vorlage = document.createElement('template');
  vorlage.innerHTML =
    `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="${gefuellt ? 'currentColor' : 'none'}" ` +
    `stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${SYMBOLE[name]}</svg>`;
  return vorlage.content.firstChild;
}
