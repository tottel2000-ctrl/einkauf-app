// Die Supermarktketten mit Anzeigename und Farbe für den Punkt in der Preiszeile.
// Die Reihenfolge hier ist auch die Reihenfolge in Filtern und in der Liste.

export const KETTEN = {
  aldi:      { name: 'Aldi Süd',  farbe: '#2b62b0' },
  lidl:      { name: 'Lidl',      farbe: '#d4a20a' },
  netto:     { name: 'Netto',     farbe: '#c8372d' },
  marktkauf: { name: 'Marktkauf', farbe: '#2f8f5b' },
};

export const kettenName = (id) => KETTEN[id]?.name ?? id;
export const kettenFarbe = (id) => KETTEN[id]?.farbe ?? '#888888';
