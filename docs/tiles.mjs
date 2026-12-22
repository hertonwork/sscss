// The kitchen floor: a piso de caquinho, the broken red tiles of so many Brazilian yards and kitchens, with a yellow or a
// black piece here and there. One square that repeats, drawn from a seed, so the build writes the same floor every time.
const colors = [['#ab3420', 9], ['#b93f28', 8], ['#9c2b1a', 7], ['#d99a2b', 3], ['#33201c', 2]];

/** A square of broken tiles as a CSS url(). `size` in pixels, `n` pieces on each side. */
export function tiles({ size = 216, n = 6, seed = 42, grout = '#7d2214' } = {}) {
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const step = size / n, sites = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) sites.push([(x + .5 + (rnd() - .5) * .82) * step, (y + .5 + (rnd() - .5) * .82) * step]);
  // each piece is what is left of a big square after cutting it halfway to every neighbor, also across the edges
  const around = sites.flatMap(([x, y]) => [-size, 0, size].flatMap((dx) => [-size, 0, size].map((dy) => [x + dx, y + dy])));
  const cut = (poly, [ax, ay], [bx, by]) => {
    const mx = (ax + bx) / 2, my = (ay + by) / 2, side = ([x, y]) => (x - mx) * (bx - ax) + (y - my) * (by - ay), out = [];
    poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = side(p), b = side(q);
      if (a <= 0) out.push(p);
      if (a * b < 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } });
    return out;
  };
  const bag = colors.flatMap(([c, k]) => Array(k).fill(c)), paths = Object.fromEntries(colors.map(([c]) => [c, '']));
  for (const at of sites) {
    let poly = [[at[0] - size, at[1] - size], [at[0] + size, at[1] - size], [at[0] + size, at[1] + size], [at[0] - size, at[1] + size]];
    for (const o of around) if (o !== at && (o[0] !== at[0] || o[1] !== at[1])) poly = cut(poly, at, o);
    const d = poly.map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`).filter((p, i, a) => p !== a[i - 1]), c = bag[Math.floor(rnd() * bag.length)];
    // a piece that crosses an edge is drawn on the other side too, so the square repeats without a seam
    for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
      const xs = d.map((p) => +p.split(' ')[0] + dx), ys = d.map((p) => +p.split(' ')[1] + dy);
      if (Math.max(...xs) > 0 && Math.min(...xs) < size && Math.max(...ys) > 0 && Math.min(...ys) < size)
        paths[c] += `M${xs.map((x, i) => `${x} ${ys[i]}`).join(' ')}z`;
    }
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}'><path fill='${grout}' d='M0 0h${size}v${size}H0z'/><g stroke='${grout}' stroke-width='3' stroke-linejoin='round'>${
    colors.map(([c]) => paths[c] && `<path fill='${c}' d='${paths[c]}'/>`).join('')}</g></svg>`;
  return `url("data:image/svg+xml,${svg.replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E')}")`;
}
