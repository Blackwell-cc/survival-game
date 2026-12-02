/** Placeholder slime (16x11) shown on the title screen until real art arrives. */
export const SLIME_PIXELS = [
  '.....oooooo.....',
  '...oolllgggoo...',
  '..ollggggggggo..',
  '.olgggggggggggo.',
  'ogggeggggggegggo',
  'ogggeggggggegggo',
  'oggggggddggggggo',
  'odggggggggggggdo',
  'oddggggggggggddo',
  'oddddddddddddddo',
  '.oooooooooooooo.',
] as const;

export const SLIME_PALETTE: Readonly<Record<string, string>> = {
  o: '#1d2b23',
  g: '#4fb050',
  l: '#a6e88a',
  d: '#2f7a3b',
  e: '#11161a',
};
