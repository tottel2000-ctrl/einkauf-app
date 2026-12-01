// Formatierung für die Anzeige (deutsche Schreibweise).

const euroFormat = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const zahlFormat = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 });

// 109 -> "1,09 €"   (Preise werden intern in Cent gespeichert)
export const euro = (cent) => euroFormat.format(cent / 100);

// { menge: 0.5, einheit: "kg" } -> "0,5 kg"; ein vorhandener Text hat Vorrang ("6 × 1,5 l")
export function packung(p) {
  if (!p) return '';
  if (p.text) return p.text;
  return `${zahlFormat.format(p.menge)} ${p.einheit}`;
}

// Für die Suche: klein, ohne Umlaut-Punkte und Akzente, ß -> ss.
// "Äpfel Elstar" -> "apfel elstar". So findet "apfel" auch "Äpfel".
export function suchText(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

// "2026-11-30" -> "30.11.2026"
export function datum(iso) {
  if (!iso) return '–';
  const [jahr, monat, tag] = iso.split('-');
  return `${tag}.${monat}.${jahr}`;
}
