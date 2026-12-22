// Opens the built site in a browser and uses it the way a visitor does.  npm run test:browser
// Needs playwright (npx playwright install chromium). Run `npm run build` first.
// BROWSER=firefox or BROWSER=webkit, Safari's engine, runs the same checks there.
import * as playwright from 'playwright';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { cssFor, classesIn, ruleFor } from '../src/vocab.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const html = await readFile(path.join(root, 'index.html'), 'utf8');
const srv = createServer((req, res) => {
  if (req.url !== '/') { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': 'text/html', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:" });
  res.end(html);
}).listen(0);
const url = `http://localhost:${srv.address().port}/`;
const used = [...classesIn(html)].filter((c) => ruleFor(c)), close = (a, b) => Math.abs(a - b) <= 4;   // the browser's gzip may differ by a byte or two

let failed = 0, n = 0;
const check = (name, ok, extra = '') => { n++; console.log(`${ok ? 'ok' : 'FAIL'} ${n} - ${name}${extra ? ` (${extra})` : ''}`); if (!ok) failed++; };
const browser = await playwright[process.env.BROWSER || 'chromium'].launch();
const open = async (options) => {
  const page = await browser.newPage(options), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('request', (r) => { if (r.url() !== url && !r.url().startsWith('about:')) errors.push(`request: ${r.url()}`); });
  await page.goto(url); await page.waitForTimeout(300);
  return { page, errors };
};
const weight = async (page) => +(await page.textContent('#weight')).replace(/\D/g, '');
const walk = (page) => page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 400) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 40)); } });
try {
  for (const [name, width, colorScheme] of [['desktop', 1280, 'light'], ['phone', 390, 'light'], ['dark', 1280, 'dark']]) {
    const { page, errors } = await open({ viewport: { width, height: 900 }, colorScheme });
    await walk(page);
    const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    check(`${name}: nothing sticks out sideways`, sw <= cw, `${sw} > ${cw}`);
    const wall = await page.evaluate(() => getComputedStyle(document.querySelector('.hall')).backgroundColor);
    check(`${name}: the wall has its color`, wall === (colorScheme === 'dark' ? 'rgb(12, 51, 54)' : 'rgb(15, 90, 94)'), wall);
    check(`${name}: no errors, no requests beyond the page, strict CSP`, errors.length === 0, errors.join('; '));
    await page.close();
  }

  const { page, errors } = await open({ viewport: { width: 1280, height: 900 } });
  // ---- the floor
  const all = await page.locator('#scraps li').count(), start = await weight(page);
  await page.evaluate(() => document.getElementById('floor').scrollIntoView({ behavior: 'instant' }));
  const f = await page.locator('#floor').boundingBox();
  await page.mouse.move(f.x + 40, f.y + 90);
  for (let i = 0; i <= 40; i++) await page.mouse.move(f.x + 40 + i * 29, f.y + 90 + (i % 7) * 9);
  await page.waitForTimeout(1400);
  const gone = await page.locator('#scraps .gone').allTextContents(), stuck = await page.locator('#scraps .stuck').allTextContents();
  check('floor: a stroke of the broom takes some away and lights up the ones in use', gone.length > 8 && stuck.length > 1, `${gone.length} gone, ${stuck.length} stuck`);
  check('floor: nothing this page uses ever leaves', gone.every((c) => !used.includes(c)) && stuck.every((c) => used.includes(c)));
  check('floor: the scale went down with them', (await weight(page)) < start, `${start} to ${await weight(page)}`);
  await page.click('#sweep'); await page.waitForFunction(() => document.getElementById('floor').classList.contains('clean'), null, { timeout: 15000 });
  const left = await page.locator('#scraps li:not(.gone)').allTextContents();
  check('floor: "Sweep it for me" leaves exactly the classes of this page', left.sort().join() === [...used].sort().join(), `${left.length}`);
  check('floor: and they weigh what the page says', close(await weight(page), gzipSync(cssFor(used).css, { level: 9 }).length), `${await weight(page)}`);
  await page.waitForTimeout(1100); await page.click('#mess'); await page.waitForTimeout(900);
  check('floor: "Mess it up again" brings everything back', (await page.locator('#scraps li:not(.gone)').count()) === all && (await weight(page)) === start);

  // ---- the clean sheet
  await page.evaluate(() => document.getElementById('sheet').scrollIntoView({ behavior: 'instant' })); await page.waitForTimeout(200);
  check('sheet: the style tag itself hangs on the line, and it is still the only one from sscss', await page.evaluate(() => document.querySelectorAll('style[data-sscss]').length === 1 && !!document.querySelector('#linen > style[data-sscss]') && document.querySelector('#linen > style').offsetHeight > 200));
  const bold = () => page.evaluate(() => getComputedStyle(document.querySelector('#top a.sb')).fontWeight);
  const look = await page.evaluate(() => { const c = getComputedStyle(document.body); return c.fontSize + c.color; });
  check('sheet: moving it changed nothing', look === '17pxrgb(12, 43, 46)' && (await bold()) === '600', look);
  await page.evaluate(() => { const s = document.querySelector('#linen > style'), t = s.firstChild; s.focus(); getSelection().collapse(t, t.data.indexOf('.sb{font-weight:600') + 19); });
  for (let i = 0; i < 3; i++) await page.keyboard.press('Backspace');
  await page.keyboard.type('200');
  check('sheet: edit a rule and the page follows', (await bold()) === '200');
  await page.keyboard.press('Control+A'); await page.keyboard.press('Delete');
  check('sheet: it can be emptied, and the tag stays', await page.evaluate(() => document.querySelector('#linen > style')?.textContent === '' && getComputedStyle(document.querySelector('.pegs')).display !== 'flex'));
  await page.click('#undo');
  check('sheet: "Put it back" puts it back', (await bold()) === '600' && await page.evaluate(() => getComputedStyle(document.querySelector('.pegs')).display === 'flex'));

  // ---- bring your own
  await page.evaluate(() => document.getElementById('try').scrollIntoView({ behavior: 'instant' })); await page.waitForTimeout(500);
  const mine = '<style>.mine{color:red}</style><p class="t7 b mine zz">Hello</p>';
  await page.fill('#yours', mine); await page.waitForTimeout(500);
  check('try: the CSS is what the command writes', (await page.textContent('#css')).replace(/\n/g, '') === cssFor([...classesIn(mine)]).css);
  check('try: a class with no rule is named, one from your own style tag is not', /Not in the cupboard: zz$/.test(await page.textContent('#how')), await page.textContent('#how'));
  const frame = page.frames().find((x) => x !== page.mainFrame());
  check('try: the page is rendered with that CSS and nothing else', (await frame.evaluate(() => { const p = document.querySelector('p'), c = getComputedStyle(p); return [c.fontWeight, c.fontSize, c.color, document.querySelectorAll('style').length].join(); }).catch((e) => String(e))) === '700,36px,rgb(255, 0, 0),2');
  await page.click('#picks button:has-text("Tailwind")'); await page.waitForTimeout(400);
  check('try: a sample written for Tailwind shows what is missing', /^2 classes/.test(await page.textContent('#how')) && /flex-col/.test(await page.textContent('#how')));

  // ---- the cupboard
  await page.fill('#q', 'pill'); check('cupboard: the search finds a class by what it does', (await page.locator('#cup li:visible').allTextContents()).join() === 'rppill');
  await page.fill('#q', ''); check('cupboard: and shows everything again', (await page.locator('#cup li:not([hidden])').count()) > 70);
  check('no errors after all of that', errors.length === 0, errors.join('; '));
  await page.close();

  const calm = await open({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  await calm.page.click('#sweep'); await calm.page.waitForTimeout(300);
  check('reduced motion: the floor is clean at once, and nothing flew', await calm.page.evaluate(() => document.getElementById('floor').classList.contains('clean')));
  await calm.page.close();
} finally {
  await browser.close();
  srv.close();
}
console.log(`\n${n - failed}/${n} passed`);
process.exit(failed ? 1 : 0);
