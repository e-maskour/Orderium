/**
 * Placeholder colours for entities without an image (categories, brands).
 *
 * A curated, muted palette: each swatch pairs a soft tint background with a
 * deep foreground of the same hue (≥ 4.5:1 contrast), so tiles stay calm and
 * readable next to real product photos. The colour is chosen from the entity
 * id, so the same category/brand always gets the same colour on every screen
 * (POS rail, Categories list, Brands cards) and consecutive ids never collide.
 */
export interface Swatch {
  bg: string;
  fg: string;
  border: string;
}

const PALETTE: readonly Swatch[] = [
  { bg: '#e8efff', fg: '#1e40af', border: '#c7d7fe' }, // royal blue
  { bg: '#e3f4ef', fg: '#0f6b52', border: '#bfe5d8' }, // emerald
  { bg: '#fdf0e2', fg: '#9a4a0b', border: '#f7d8b5' }, // amber
  { bg: '#f1ebfb', fg: '#5b2fa0', border: '#dccdf4' }, // violet
  { bg: '#fde9ec', fg: '#a3203a', border: '#f7c9d2' }, // rose
  { bg: '#e2f3f7', fg: '#0d5e75', border: '#bde2ec' }, // teal
  { bg: '#eef0e2', fg: '#4f5b14', border: '#d9ddb8' }, // olive
  { bg: '#fbe9f4', fg: '#8e1f66', border: '#f2c8e1' }, // magenta
  { bg: '#e9edf5', fg: '#334766', border: '#cdd5e4' }, // slate
  { bg: '#fcece4', fg: '#9b3412', border: '#f5cfbd' }, // terracotta
  { bg: '#e6f0fa', fg: '#1d5a8c', border: '#c3daf0' }, // steel blue
  { bg: '#ecebfa', fg: '#3f3a9a', border: '#d3d0f2' }, // indigo
];

export function getSwatch(id: number | string | null | undefined): Swatch {
  if (id === null || id === undefined) return PALETTE[0];
  let n: number;
  if (typeof id === 'number' && Number.isFinite(id)) {
    n = Math.abs(Math.trunc(id));
  } else {
    // Stable string hash for non-numeric keys
    n = 0;
    for (const ch of String(id)) n = (n * 31 + ch.charCodeAt(0)) | 0;
    n = Math.abs(n);
  }
  return PALETTE[n % PALETTE.length];
}

/** Up to two-letter monogram ("Produits Laitiers" → "PL"); works for Arabic too. */
export function getInitials(name: string | null | undefined): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return Array.from(words[0]).slice(0, 2).join('').toUpperCase();
  return words
    .slice(0, 2)
    .map((w) => Array.from(w)[0] ?? '')
    .join('')
    .toUpperCase();
}
