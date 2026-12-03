import type Phaser from 'phaser';

export const FONT = 'Prompt, sans-serif';
/**
 * Phaser measures font height from this string. The default ('|MÉqgy') is shorter than stacked Thai
 * marks, which clips tone marks above vowels (ชื่อ, ตั้ง, เริ่ม), so include the tallest Thai stacks.
 */
export const FONT_TEST_STRING = '|MÉqgyปั้ฟื้ญู่ฎฏ';

export const COLOR = {
  text: '#f4ecd8',
  muted: '#9d93b8',
  accent: '#ffd166',
  danger: '#ff6b6b',
  panel: 0x241d38,
  panelEdge: 0x5a4a8a,
  button: 0x3a2f5b,
  buttonHover: 0x4b3d75,
  buttonEdge: 0xffd166,
  hp: 0x5ad16a,
  hpLow: 0xff5d5d,
  xp: 0x56c8ff,
  boss: 0xe0504b,
  barBack: 0x14111c,
};

export function textStyle(
  size: number,
  color: string,
  weight = 'normal',
  extra: Phaser.Types.GameObjects.Text.TextStyle = {},
): Phaser.Types.GameObjects.Text.TextStyle {
  return {
    fontFamily: FONT,
    fontSize: `${Math.round(size)}px`,
    fontStyle: weight,
    color,
    align: 'center',
    testString: FONT_TEST_STRING,
    resolution: Math.min(2, window.devicePixelRatio || 1),
    ...extra,
  };
}

// Thai has no spaces between words, so Phaser's own word wrap can't break it. The browser's word
// segmenter knows Thai words; measure with a spare canvas and break between them.
const segmenter = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
let measureContext: CanvasRenderingContext2D | null = null;

/** Inserts line breaks so `content` fits `maxWidth` pixels at the given font size and weight. */
export function wrapText(content: string, size: number, weight: string, maxWidth: number): string {
  measureContext ??= document.createElement('canvas').getContext('2d');
  const ctx = measureContext;
  if (!ctx) return content;
  ctx.font = `${weight} ${Math.round(size)}px ${FONT}`;
  const pieces = segmenter ? Array.from(segmenter.segment(content), (s) => s.segment) : content.split(/(\s+)/);
  const lines: string[] = [];
  let line = '';
  for (const piece of pieces) {
    if (piece === '\n') {
      lines.push(line);
      line = '';
      continue;
    }
    const candidate = line + piece;
    if (line.trim() !== '' && ctx.measureText(candidate).width > maxWidth) {
      lines.push(line.trimEnd());
      line = piece.trimStart();
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines.join('\n');
}
