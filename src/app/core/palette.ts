/**
 * Colours an admin can give a category. Soft, earthy and jewel-like on purpose (no pure red,
 * green or blue), so a calendar full of coloured strips still looks calm and tasteful.
 * Every colour is distinct enough from the others to be told apart at a glance.
 */
export interface PaletteColor {
  name: string;
  hex: string;
}

export const CATEGORY_PALETTE: readonly PaletteColor[] = [
  { name: 'Rose quartz', hex: '#e59ab0' },
  { name: 'Dusty rose', hex: '#c4687f' },
  { name: 'Coral', hex: '#ee8174' },
  { name: 'Terracotta', hex: '#c4653f' },
  { name: 'Burnt sienna', hex: '#9c4f33' },
  { name: 'Peach', hex: '#f2ae82' },
  { name: 'Marigold', hex: '#e8a33a' },
  { name: 'Honey', hex: '#cf9a2b' },
  { name: 'Butter', hex: '#eacf6a' },
  { name: 'Olive', hex: '#8a9a3f' },
  { name: 'Moss', hex: '#5c7d46' },
  { name: 'Sage', hex: '#8fb08b' },
  { name: 'Mint', hex: '#7ccfae' },
  { name: 'Jade', hex: '#2f9475' },
  { name: 'Eucalyptus', hex: '#5a9a96' },
  { name: 'Lagoon', hex: '#2a98a8' },
  { name: 'Sky', hex: '#68add9' },
  { name: 'Cerulean', hex: '#3a7fc2' },
  { name: 'Denim', hex: '#4a6a9f' },
  { name: 'Periwinkle', hex: '#8790de' },
  { name: 'Indigo ink', hex: '#5650b3' },
  { name: 'Lavender', hex: '#b098df' },
  { name: 'Lilac grey', hex: '#a39dc0' },
  { name: 'Orchid', hex: '#c176cf' },
  { name: 'Fuchsia', hex: '#de5f9a' },
  { name: 'Mulberry', hex: '#9a4a8c' },
  { name: 'Plum', hex: '#763b68' },
  { name: 'Cocoa', hex: '#86665a' },
  { name: 'Slate', hex: '#68798a' },
  { name: 'Charcoal blue', hex: '#3f4a5e' },
];

const LIGHT_INK = '#ffffff';
const DARK_INK = '#2a2540';

/** White or dark text, whichever is easier to read on this background colour. */
export function inkFor(hex: string): string {
  const channel = (start: number) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
  // Pick the ink with the higher contrast ratio.
  const onLight = (luminance + 0.05) / (0.02 + 0.05); // dark ink (luminance ~0.02)
  const onDark = 1.05 / (luminance + 0.05); // white ink
  return onLight >= onDark ? DARK_INK : LIGHT_INK;
}
