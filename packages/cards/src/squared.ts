/** Boxes that share a room by their size: a treemap's one layer. */
export type Box = { x: number; y: number; w: number; h: number };

/** `items` filling `box` in rows as near square as they come, largest first (Bruls et al., 2000). */
export function squared<T>(items: readonly { it: T; n: number }[], box: Box): { it: T; box: Box }[] {
  const all = [...items].sort((a, b) => b.n - a.n);
  const total = all.reduce((sum, i) => sum + i.n, 0);
  if (!total || box.w <= 0 || box.h <= 0) return [];
  const scale = box.w * box.h / total;
  const out: { it: T; box: Box }[] = [];
  let { x, y, w, h } = box;
  const worst = (row: number[], side: number) => { const s = row.reduce((a, b) => a + b, 0); return Math.max(...row.map((r) => Math.max(side * side * r / (s * s), s * s / (side * side * r)))); };
  for (let i = 0; i < all.length;) {
    // A tile reads best a little wider than tall
    const down = w > h * 1.15;
    const side = down ? h : w;
    const row = [all[i]!.n * scale];
    while (i + row.length < all.length && worst([...row, all[i + row.length]!.n * scale], side) <= worst(row, side)) row.push(all[i + row.length]!.n * scale);
    const deep = row.reduce((a, b) => a + b, 0) / side;
    let along = 0;
    row.forEach((area, k) => {
      const len = area / deep;
      out.push({ it: all[i + k]!.it, box: down ? { x, y: y + along, w: deep, h: len } : { x: x + along, y, w: len, h: deep } });
      along += len;
    });
    if (down) { x += deep; w -= deep; } else { y += deep; h -= deep; }
    i += row.length;
  }
  return out;
}
