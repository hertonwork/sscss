// Renders docs/og.png (1200 x 630), the picture a link to the page shows. Needs Playwright with a Chromium:
//   npm i --no-save playwright && npx playwright install chromium && node scripts/og.mjs
// It is committed, so the build needs no browser. Run it again when the first screen changes.
import { chromium } from 'playwright';

const at = (f) => new URL(`../${f}`, import.meta.url);
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: 'light' });
await page.goto(at('index.html').href);
await page.addStyleTag({ content: '.hall,.head>div,.note,.mat{display:none!important}.head{display:block!important;padding:30px 0 34px!important}h1{font-size:118px!important;max-width:9.4em}.scraps{padding-bottom:40px!important}' });
await page.waitForTimeout(1200);
// a few strokes of the broom, so the clean tiles show
const f = await page.locator('#floor').boundingBox(); await page.mouse.move(f.x + 40, f.y + 60);
for (let i = 0; i <= 60; i++) { await page.mouse.move(f.x + 50 + i * 13, f.y + 110 + Math.sin(i / 5) * 62); await page.waitForTimeout(16); }
await page.waitForTimeout(1300);
for (let i = 0; i <= 5; i++) { await page.mouse.move(f.x + 830 + i * 8, f.y + 96); await page.waitForTimeout(16); }
await page.screenshot({ path: at('docs/og.png').pathname });
await browser.close(); console.log('docs/og.png');
