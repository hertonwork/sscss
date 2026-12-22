// Weighs the Tailwind half of "Same card, less dust", reproducibly. The card is docs/card.tailwind.html, and
// docs/card.sscss.html is the same one in sscss.
//
//   node scripts/tailwind-equivalent.mjs /tmp/tw      # copies the card to /tmp/tw and writes the input file
//   cd /tmp/tw && npm i tailwindcss @tailwindcss/cli && npx @tailwindcss/cli -i in.css -o out.css --minify
//   node -p "zlib.gzipSync(fs.readFileSync('out.css', 'utf8').trim(), { level: 9 }).length"   # 2336 with Tailwind 4.3.5 on 2026-12-22
//
// Put the result, the version and the day in docs/weights.json, then run the build.
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const out = process.argv[2] || '/tmp/tw';
mkdirSync(out, { recursive: true });
copyFileSync(new URL('../docs/card.tailwind.html', import.meta.url), path.join(out, 'card.html'));
writeFileSync(path.join(out, 'in.css'), '@import "tailwindcss" source(none);\n@source "./card.html";\n');
console.log(`wrote ${out}/card.html and ${out}/in.css`);
