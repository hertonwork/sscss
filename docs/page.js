// The live parts of the sscss page. The generator here is the real one (src/vocab.mjs), so everything the page shows is
// what the command would write: the floor weighs the rules that are still on it, and "Your stylesheet" is its output.
import { cssFor, classesIn, ruleFor, vocab } from '../src/vocab.mjs';

const $ = (id) => document.getElementById(id), still = matchMedia('(prefers-reduced-motion:reduce)');
const own = document.querySelector('style[data-sscss]');
/** Bytes after gzip, measured by the browser itself. */
const weigh = async (css) => (await new Response(new Blob([css]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()).byteLength;
const lines = (css) => css.replace(/(\}|\*\/)(?=[^}])/g, '$1\n');
const n = (x) => x.toLocaleString('en-US');
/** Run something once, shortly before the reader gets to it. */
const near = (el, run) => new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); run(); } }, { rootMargin: '900px' }).observe(el);

// ---- the floor -------------------------------------------------------------------------------------------------------
const floor = $('floor'), broom = $('hand'), used = new Set([...document.querySelectorAll('[class]')].flatMap((e) => [...e.classList]).filter(ruleFor));
// The scraps come with the page, thrown by the stylesheet. From the first touch on, each one keeps its own place.
const rnd = Math.random, scraps = [...$('scraps').children].map((el) => ({ el, name: el.textContent, vx: 0, vy: 0, vr: 0 }));
const lay = (s) => { s.el.style.translate = `${s.x}px ${s.y}px`; s.el.style.rotate = `${s.r}deg`; };
/** Drop everything on the floor again, never twice the same way. */
const drop = () => { for (const s of scraps) { s.gone = s.stuck = false; s.vx = s.vy = s.vr = 0; s.x = (rnd() - .5) * 26; s.y = (rnd() - .5) * 26; s.r = (rnd() - .5) * 64; s.el.classList.remove('gone', 'stuck'); lay(s); } };
let W = 0, H = 0, reach = 40, moving = new Set(), left = scraps.length, hand = null, tilt = 0, head = [0, 0], frame = 0, auto = 0;

const measure = () => { W = floor.clientWidth; H = floor.clientHeight; reach = broom.clientWidth * .34; for (const s of scraps) {
  s.hx = s.el.offsetLeft + s.el.offsetWidth / 2; s.hy = s.el.offsetTop + s.el.offsetHeight / 2;
  if (s.x === undefined) { const c = getComputedStyle(s.el); [s.x, s.y = 0] = c.translate.split(' ').map(parseFloat); s.r = parseFloat(c.rotate); }
} };
const put = ([x, y], t = tilt) => { head = [x, y]; broom.classList.remove('lean'); broom.style.transform = `translate(${x - broom.clientWidth / 2}px,${y - broom.clientHeight * .97}px) rotate(${t}deg)`; };
const lean = () => { tilt = 0; broom.classList.add('lean'); broom.style.transform = ''; };                                  // back against the wall

let weighing = false;
const ends = { [scraps.length]: $('weight').textContent, [used.size]: $('weight').dataset.clean };   // as the rest of the page has them: Firefox packs a few bytes looser
const count = async () => {
  if (weighing) return; weighing = true;
  for (let was = -1; was !== left;) { was = left; $('weight').textContent = ends[left] ?? n(await weigh(cssFor(scraps.filter((s) => !s.gone).map((s) => s.name)).css)); }
  weighing = false;
  const clean = left === used.size; floor.classList.toggle('clean', clean); $('sweep').hidden = clean; $('mess').hidden = left === scraps.length;
  const say = clean ? `${left} classes. That is this page's whole stylesheet.` : `${left} classes at the door`; if ($('left').textContent !== say) $('left').textContent = say;
};
const out = (s) => { if (s.gone) return; s.gone = true; s.el.classList.add('gone'); moving.delete(s); left--; count(); };
const push = (s, dx, dy, f) => {
  if (still.matches) return out(s);
  const a = (rnd() - .5) * .9, c = Math.cos(a), i = Math.sin(a), v = 7 + Math.min(f, 40) * .42 + rnd() * 5;
  s.vx = (dx * c - dy * i) * v; s.vy = (dx * i + dy * c) * v; s.vr = (rnd() - .5) * 26; moving.add(s);
};
/** The broom went from a to b. What it touched either leaves or turns out to be stuck. */
const sweep = ([ax, ay], [bx, by]) => {
  const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy); if (d < 1) return;
  for (const s of scraps) {
    if (s.gone || s.stuck) continue;
    const px = s.hx + s.x, py = s.hy + s.y, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (d * d)));
    if (Math.abs(px - ax - dx * t) > reach || Math.abs(py - ay - dy * t) > reach * .8) continue;
    if (used.has(s.name)) { s.stuck = true; s.el.classList.add('stuck'); } else push(s, dx / d, dy / d, d);
  }
};
const tick = () => {
  frame = 0;
  for (const s of moving) {
    s.x += s.vx; s.y += s.vy; s.r += s.vr; s.vx *= .97; s.vy *= .97; s.vr *= .96;
    const x = s.hx + s.x, y = s.hy + s.y;
    if (y < 12 && s.vy < 0) s.vy *= -.6;                                     // the wall is in the way
    if (x < -40 || x > W + 40 || y > H + 30) { out(s); continue; }
    lay(s);
    if (Math.hypot(s.vx, s.vy) < .4) moving.delete(s);
  }
  if (moving.size) frame = requestAnimationFrame(tick);
};
const go = (to) => {
  const a = head; tilt += (Math.max(-26, Math.min(26, (to[0] - a[0]) * .9)) - tilt) * .3; put(to); sweep(a, to);
  if (moving.size && !frame) frame = requestAnimationFrame(tick);
};
floor.addEventListener('pointermove', (e) => {
  if (auto || e.target.closest('.mat')) return;
  const b = floor.getBoundingClientRect(), to = [e.clientX - b.left, e.clientY - b.top];
  if (!hand) { hand = true; measure(); put(to); return; }
  go(to);
});
floor.addEventListener('pointerdown', (e) => { if (!auto && e.pointerType !== 'mouse' && !e.target.closest('.mat')) { const b = floor.getBoundingClientRect(); measure(); hand = true; put([e.clientX - b.left, e.clientY - b.top]); } });
floor.addEventListener('pointerleave', () => { hand = null; });

$('sweep').onclick = () => {
  measure();
  const rest = scraps.filter((s) => !used.has(s.name));
  if (still.matches) { scraps.forEach((s) => { if (used.has(s.name)) { s.stuck = true; s.el.classList.add('stuck'); } }); rest.forEach(out); return; }
  // back and forth, one lane under the other, the way anybody sweeps a floor
  const lane = reach * 1.5, rows = Math.ceil((H - 20) / lane), path = Array.from({ length: rows }, (_, i) => { const y = 24 + lane * (i + .4), a = [-30, y], b = [W + 30, y]; return i % 2 ? [b, a] : [a, b]; }).flat();
  const seg = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1])), all = seg.reduce((a, b) => a + b, 0), ms = Math.max(2400, Math.min(4200, all / 2.1)), t0 = performance.now();
  auto = 1; put(path[0]); $('sweep').disabled = true;
  let at = 0, past = 0;                                                      // the corner it is coming from, and the way so far
  const step = (now) => {
    const d = Math.min(1, (now - t0) / ms) * all;
    while (at < seg.length - 1 && d > past + seg[at]) { past += seg[at++]; go(path[at]); }       // no cutting corners, even on a slow phone
    const k = Math.min(1, (d - past) / seg[at]); go([path[at][0] + (path[at + 1][0] - path[at][0]) * k, path[at][1] + (path[at + 1][1] - path[at][1]) * k]);
    if (now - t0 < ms) return requestAnimationFrame(step);
    for (const s of rest) if (!s.gone) push(s, s.hx + s.x < W / 2 ? -1 : 1, .1, 40);
    if (!frame) frame = requestAnimationFrame(tick);
    auto = 0; $('sweep').disabled = false; setTimeout(() => { rest.forEach(out); lean(); $('mess').focus({ preventScroll: true }); }, 900);
  };
  requestAnimationFrame(step);
};
$('mess').onclick = () => {
  moving.clear(); left = scraps.length;
  scraps.forEach((s) => s.el.classList.add('home')); drop();
  setTimeout(() => scraps.forEach((s) => s.el.classList.remove('home')), 700);
  count(); $('sweep').hidden = false; $('sweep').focus({ preventScroll: true });
};
addEventListener('resize', () => { measure(); if (!hand && !auto) lean(); });

// ---- the clean sheet -------------------------------------------------------------------------------------------------
// The style tag itself moves down the page. The page's own styles follow it to the end of the body, so they still win.
near($('sheet'), () => {
  $('linen').append(own); document.body.append(...document.querySelectorAll('head style'));
  const pristine = own.textContent = lines(own.textContent);
  own.contentEditable = 'plaintext-only'; own.spellcheck = false;
  const paint = () => {
    if (!CSS.highlights) return;
    const marks = [];
    for (const text of own.childNodes) for (const m of (text.data || '').matchAll(/[^{}\n;]+(?=\{)/g)) { const r = new Range(); r.setStart(text, m.index); r.setEnd(text, m.index + m[0].length); marks.push(r); }
    CSS.highlights.set('names', new Highlight(...marks));
  };
  own.oninput = paint; $('undo').onclick = () => { own.textContent = pristine; paint(); }; paint();
});

// ---- bring your own --------------------------------------------------------------------------------------------------
const samples = {
  'A card': `<article class="r2 bs p6 fc g4 w1 mx mt6">
  <h2 class="t4 b tt m0">Broom, straw</h2>
  <p class="t1 cm m0">Sweeps a kitchen in four minutes.</p>
  <a class="r ba cw px5 py3 sb nu ctr an-fx" href="#">Take it home</a>
</article>`,
  'A header': `<header class="w4 mx p5 f ac jb g5">
  <strong class="t4 tt">Corner Store</strong>
  <nav class="f g4 t1 md">
    <a class="ci nu" href="#">Brooms</a>
    <a class="ci nu" href="#">Buckets</a>
    <a class="cm nu hd m-ib" href="#">Only on wide screens</a>
  </nav>
</header>
<h1 class="t7 b tt ctr bal mt7 px5">Everything for the floor</h1>`,
  'A price list': `<ul class="w1 mx mt6 p0 r2 bd oh" style="list-style:none">
  <li class="f jb p4 bs"><b>Broom</b><span class="tn">12.00</span></li>
  <li class="f jb p4"><b>Bucket</b><span class="tn">8.50</span></li>
  <li class="f jb p4 bs"><b>Dustpan</b><span class="tn">4.00</span></li>
</ul>`,
  'One written for Tailwind': `<article class="rounded-2xl bg-slate-100 p-8 flex flex-col gap-4">
  <h2 class="text-xl font-bold">Broom, straw</h2>
  <p class="b cm">Only two of these classes are in the cupboard.</p>
</article>`,
};
const yours = $('yours');
const write = async () => {
  const html = yours.value, style = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('');
  const { css, unknown } = cssFor([...classesIn(html)]), stray = unknown.filter((c) => !style.includes('.' + c));
  $('css').textContent = lines(css);
  $('view').srcdoc = `<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light dark"><style>${css}</style>${html}`;
  const known = classesIn(html).size - unknown.length;
  $('how').textContent = `${known} ${known === 1 ? 'class' : 'classes'}, ${n(await weigh(css))} bytes after gzip.${stray.length ? ` Not in the cupboard: ${stray.join(', ')}` : ''}`;
};
let soon; yours.oninput = () => { clearTimeout(soon); soon = setTimeout(write, 150); };
for (const [name, html] of Object.entries(samples)) { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = name; b.onclick = () => { yours.value = html; write(); }; $('picks').append(b); }
yours.value = samples['A card'];
near(yours, write);

// ---- the cupboard ----------------------------------------------------------------------------------------------------
const things = [...document.querySelectorAll('#cup li')];
$('q').oninput = (e) => { const v = e.target.value.trim().toLowerCase(); for (const li of things) li.hidden = !!v && !li.textContent.toLowerCase().includes(v); };
