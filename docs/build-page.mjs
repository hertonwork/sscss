// Builds index.html, the site, from docs/index.template.html. The template leaves {{slots}} open and this file fills them:
//   the rail, the footer, the five drawings and the shared rules   docs/house.mjs, the same file in minim, sscss, rotor, solos and radar
//   the CSS and the motion                                         sscss (src/vocab.mjs) and rotor (docs/rotor.mjs), only what is used
//   the floor, the live parts                                      docs/tiles.mjs and docs/page.js, which carries the real generator
//   the cupboard                                                   the vocabulary, one line for each family
//   the two cards                                                  weighed here, the Tailwind stylesheet comes from docs/weights.json
import { readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { build as bundle } from 'esbuild';
import { cssFor, classesIn, fullCss, groups, vocab, scale, type, widths } from '../src/vocab.mjs';
import { write as rotor } from './rotor.mjs';
import { tiles } from './tiles.mjs';
import * as house from './house.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const read = (p) => readFile(path.join(root, p), 'utf8');
const gz = (s) => gzipSync(s, { level: 9 }).length;
const n = (x) => x.toLocaleString('en-US');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** src/vocab.mjs without its descriptions: they are for the cheat sheet, which is already on the page as text. */
export function undoc(src) {
  let out = '', i = 0;
  for (;;) {
    const at = src.indexOf('add(', i); if (at < 0) break;
    if (/[\w$.]/.test(src[at - 1])) { out += src.slice(i, at + 4); i = at + 4; continue; }
    let depth = 0, quote = null, last = -1, j = at + 3;                      // the last comma at the top level of this call
    for (; j < src.length; j++) {
      const c = src[j];
      if (quote) { if (c === '\\') j++; else if (c === quote) quote = null; continue; }
      if (`'"\``.includes(c)) quote = c; else if ('([{'.includes(c)) depth++; else if (')]}'.includes(c)) { if (--depth === 0) break; } else if (c === ',' && depth === 1) last = j;
    }
    out += src.slice(i, last); i = j;
  }
  return (out + src.slice(i)).replace(/,?\s*doc: '(?:[^'\\]|\\.)*'/g, '');
}
const { outputFiles: [{ text: script }] } = await bundle({
  entryPoints: [path.join(root, 'docs/page.js')], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false,
  plugins: [{ name: 'undoc', setup: (b) => b.onLoad({ filter: /src\/(vocab|motion)\.mjs$/ }, async (a) => ({ contents: undoc(await readFile(a.path, 'utf8')) })) }],
});

// one line for a family (p0 to p10), one for everything else
const families = { p: 'padding', px: 'padding, left and right', py: 'padding, top and bottom', pt: 'padding, top', pb: 'padding, bottom', m: 'margin', mt: 'margin, top', mb: 'margin, bottom', my: 'margin, top and bottom', g: 'gap', sy: 'space between children' };
const span = (list) => `${list[0]} to ${list.at(-1)}`;
const cupboard = Object.entries(groups).map(([group, items]) => {
  const seen = new Set(), rows = [];
  for (const [name, , doc] of items) {
    const [, stem, digit] = name.match(/^([a-z-]+?)(\d*)$/), once = (label, text) => { if (!seen.has(stem)) { seen.add(stem); rows.push([label, text]); } };
    if (digit && families[stem]) once(`${stem}0-${stem}${scale.length - 1}`, families[stem]);
    else if (digit && stem === 't') once(`t0-t${type.length - 1}`, `font size, ${span(type.map((v) => v + 'rem'))}`);
    else if (digit && stem === 'w') once(`w0-w${widths.length - 1}`, `max width, ${widths[0]} to ${widths[5]}, then ${widths[6]}`);
    else if (digit && stem === 'c') once('c1-c6', 'equal columns');
    else rows.push([name, doc]);
  }
  const title = group.replace(/ \(.*/, '');
  return `<section><h3>${title}</h3><ul>${rows.map(([k, d]) => `<li><code>${k}</code><span>${esc(d)}</span></li>`).join('')}</ul></section>`;
}).join('\n');

// the same card, twice
const [tw, ss, weights] = await Promise.all([read('docs/card.tailwind.html'), read('docs/card.sscss.html'), read('docs/weights.json').then(JSON.parse)]);
const cards = [
  { name: 'Tailwind', html: tw.trim(), css: weights.tailwind.bytes },
  { name: 'sscss', html: ss.trim(), css: gz(cssFor([...classesIn(ss)]).css), ours: true },
];
const most = Math.max(...cards.flatMap((c) => [c.html.length, c.css]));
const bar = (label, bytes) => `<p class="f jb g3 mt3"><span>${label}</span><b class="tn nw">${n(bytes)} bytes</b></p><i class="bar mt1" style="width:${(bytes / most * 100).toFixed(1)}%"></i>`;
const twice = cards.map((c) => `<div class="fc g5${c.ours ? ' ours' : ''}"><h3>${c.name}</h3><pre>${esc(c.html).replace(/class="([^"]*)"/g, 'class="<b>$1</b>"')}</pre><div>${bar('What you write', c.html.length)}${bar('The stylesheet it gets', c.css)}</div></div>`).join('\n');

// every scrap lands somewhere else: turned by its place in sevens, moved by its place in elevens
let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const nth = (every, rule) => Array.from({ length: every }, (_, i) => `:where(.scraps li:nth-child(${every}n+${i + 1})){${rule(i)}}`).join('');
const spread = (k, every, i) => Math.round(((i * 4 % every) / (every - 1) - .5) * k);
const thrown = nth(7, (i) => `rotate:${spread(62, 7, i)}deg`) + nth(11, (i) => `translate:${spread(28, 11, i)}px ${spread(28, 11, (i * 5 + 3) % 11)}px`);

const paint = house.palette('sscss'), floor = fullCss({ responsive: false });
const template = await read('docs/index.template.html');
// a long handle: the straw is the broom from the rail, the stick is as long as a person needs
const broom = '<svg viewBox="0 -190 200 490"><path class="cast" transform="translate(20 9)" d="M96-184h9V32h-9z"/><clipPath id="straw"><path d="M0 40h240v270H0z"/></clipPath><use href="#broom" width="200" height="300" clip-path="url(#straw)"/><path fill="var(--wood)" d="M95-184q5-5 10 0v340H95z"/><path fill="#fff" opacity=".25" d="M95-184l3-2v342h-3z"/><path fill="var(--red)" d="M94-160h12v26H94z"/></svg>';

export async function page() {
  const p = house.build(template, {
    house: house.css('sscss'), symbols: house.symbols, wallLight: paint.light.wall, wallDark: paint.dark.wall,
    rail: house.rail('sscss', '<a class="ro-line hd m-ib" href="#cupboard">Cupboard</a><a class="ro-line" href="https://github.com/hertonwork/sscss">GitHub</a><a class="ro-line hd m-ib" href="https://www.npmjs.com/package/@labs_kai/sscss">npm</a>'),
    foot: house.foot('sscss', 'Hang the broom back up.'),
    install: house.copy('npx @labs_kai/sscss page.html --write'),
    broom, cupboard, twice, tiles: tiles(), N: String(Object.keys(vocab).length),
    weighed: `Measured on ${weights.date}: Tailwind ${weights.tailwind.version} from its own command with --minify, sscss from this repository. <a href="https://github.com/hertonwork/sscss/tree/main/docs">Both cards are here</a>.`,
    prompt: esc((await read('docs/prompt.txt')).trim()), page: script.trim().replace(/<\/(script|style)/g, '<\\/$1'),
    thrown, scraps: '@@SCRAPS@@', usedN: '@@N@@', pageBytes: '@@B@@', baseN: '@@BN@@', floorBytes: '@@FB@@', baseBytes: n(gz(floor)),
  }, { cssFor, classesIn, rotor });
  // the numbers come last: they are about the page itself
  const all = [...Object.keys(vocab).filter((c) => !vocab[c].generateOnly), ...p.used.filter((c) => !vocab[c])];
  const mess = all.map((c) => [rnd(), c]).sort(([a], [b]) => a - b).map(([, c]) => `<li>${c}</li>`).join('');
  const html = p.html.replace('@@SCRAPS@@', mess).replaceAll('@@N@@', String(p.used.length)).replaceAll('@@B@@', n(gz(p.sheet))).replaceAll('@@BN@@', String(all.length)).replaceAll('@@FB@@', n(gz(cssFor(all).css)));
  await writeFile(path.join(root, 'index.html'), html);
  console.log(`index.html: ${(html.length / 1024).toFixed(1)} KB, ${(gz(html) / 1024).toFixed(1)} KB gzipped; sscss ${p.used.length} classes, ${gz(p.sheet)} B; rotor ${p.effects.length} effects, ${gz(p.motion)} B; live parts ${gz(script)} B`);
  return { html, sheet: p.sheet, used: p.used };
}
