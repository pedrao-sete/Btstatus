/** Push overlapping map pins apart in screen pixels so each stays tappable. */
export function spreadPins<T extends { id: string; x: number; y: number }>(pins: T[], minDist: number): T[] {
  const next = pins.map((pin) => ({ ...pin }));
  for (let pass = 0; pass < 12; pass += 1) {
    for (let i = 0; i < next.length; i += 1) {
      for (let j = i + 1; j < next.length; j += 1) {
        let dx = next[j].x - next[i].x;
        let dy = next[j].y - next[i].y;
        let dist = Math.hypot(dx, dy);
        if (dist < 0.01) {
          dx = 1;
          dy = 0;
          dist = 1;
        }
        if (dist >= minDist) continue;
        const push = (minDist - dist) / 2;
        const ux = dx / dist;
        const uy = dy / dist;
        next[i].x -= ux * push;
        next[i].y -= uy * push;
        next[j].x += ux * push;
        next[j].y += uy * push;
      }
    }
  }
  return next;
}
