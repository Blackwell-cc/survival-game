/**
 * Uniform grid centred on the hero, for "which monsters are near this point" questions without
 * checking every monster. Rebuilt every tick. Anything outside the covered square is clamped into
 * the border cells: those monsters are far away and only need rough answers.
 */
export class SpatialGrid {
  private originX = 0;
  private originY = 0;
  private readonly head: Int32Array;
  private next: Int32Array;

  constructor(
    private readonly cellSize: number,
    private readonly cols: number,
    capacity: number,
  ) {
    this.head = new Int32Array(cols * cols).fill(-1);
    this.next = new Int32Array(capacity);
  }

  reset(centerX: number, centerY: number, capacity: number): void {
    const half = (this.cols * this.cellSize) / 2;
    this.originX = centerX - half;
    this.originY = centerY - half;
    this.head.fill(-1);
    if (capacity > this.next.length) this.next = new Int32Array(capacity * 2);
  }

  insert(index: number, x: number, y: number): void {
    const cell = this.cell(y, this.originY) * this.cols + this.cell(x, this.originX);
    this.next[index] = this.head[cell];
    this.head[cell] = index;
  }

  /**
   * Writes the indexes of everything in the cells the circle touches into `out` and returns how many.
   * Callers still check the exact distance.
   */
  query(x: number, y: number, radius: number, out: number[]): number {
    const x0 = this.cell(x - radius, this.originX);
    const x1 = this.cell(x + radius, this.originX);
    const y0 = this.cell(y - radius, this.originY);
    const y1 = this.cell(y + radius, this.originY);
    let count = 0;
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        for (let i = this.head[cy * this.cols + cx]; i !== -1; i = this.next[i]) out[count++] = i;
      }
    }
    return count;
  }

  private cell(value: number, origin: number): number {
    const c = Math.floor((value - origin) / this.cellSize);
    return c < 0 ? 0 : c >= this.cols ? this.cols - 1 : c;
  }
}
