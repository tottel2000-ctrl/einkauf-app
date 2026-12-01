// Kleiner Helfer, um HTML-Elemente zu erzeugen:
//   el('p', { class: 'hinweis' }, 'Text')  ->  <p class="hinweis">Text</p>
//
// Texte werden immer als reiner Text eingesetzt, nie als HTML.
// So kann ein Produktname mit "<" oder ">" (z. B. aus gescrapten Daten)
// die Seite nicht durcheinanderbringen.

export function el(tag, eigenschaften = {}, ...kinder) {
  const element = document.createElement(tag);

  for (const [name, wert] of Object.entries(eigenschaften)) {
    if (wert == null || wert === false) continue;
    if (name === 'class') element.className = wert;
    else if (name.startsWith('on')) element.addEventListener(name.slice(2), wert);
    else element.setAttribute(name, wert === true ? '' : wert);
  }

  for (const kind of kinder.flat()) {
    if (kind == null || kind === false) continue;
    element.append(kind instanceof Node ? kind : String(kind));
  }
  return element;
}
