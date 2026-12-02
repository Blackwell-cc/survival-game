import Phaser from 'phaser';

/**
 * Builds a small texture from a text pixel map (one character per pixel, mapped through `palette`;
 * characters missing from the palette stay transparent). Used for placeholders before real art exists.
 */
export function makePixelTexture(
  scene: Phaser.Scene,
  key: string,
  rows: readonly string[],
  palette: Readonly<Record<string, string>>,
): void {
  if (scene.textures.exists(key)) return;
  const width = Math.max(...rows.map((row) => row.length));
  const texture = scene.textures.createCanvas(key, width, rows.length);
  if (!texture) return;
  const ctx = texture.getContext();
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = palette[row[x]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
  });
  texture.refresh();
}
