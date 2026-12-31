# Working in this repository (for agents and people)

sscss is a vocabulary of short CSS utility classes and a generator that inlines only what a page uses. One package,
one site, one skill.

## Layout

| Path | What | Edit? |
|---|---|---|
| `src/vocab.mjs` | the vocabulary, tokens, scales, variants, and the generator (`ruleFor`, `cssFor`, `fullCss`, `classesIn`) | yes |
| `src/motion.mjs` | the motion package: the `an-*` utilities and their once-per-page globals | yes |
| `bin/sscss.mjs` | the CLI (`--write`, `--check`, `--full`, `--core`, `--list`) | yes |
| `dist/` | `sscss.css`, `sscss.base.css`, `sscss.core.css` — the "just load it" stylesheets | no — `npm run build` |
| `docs/index.template.html` | the site. `docs/build-page.mjs` fills its `{{slots}}` and writes `index.html` | yes (never `index.html` directly) |
| `docs/page.js` | the live parts: the floor and the broom, the style tag you can edit, the box that writes CSS for your HTML, the cupboard's search. It imports `src/vocab.mjs`, so the page runs the real generator (bundled by esbuild, without the descriptions) | yes |
| `docs/tiles.mjs` | the floor, a *piso de caquinho*, drawn from a seed | yes |
| `docs/house.mjs` | the rail, the footer, the five drawings and the colors. The same file in minim, sscss, rotor, solos and radar: change it in one, copy it to the others | yes |
| `docs/rotor.mjs` | rotor's generator, copied from `skills/rotor/scripts/rotor.mjs` in hertonwork/rotor | no |
| `docs/card.*.html`, `docs/weights.json` | the card written twice, and what Tailwind's half weighs | yes |
| `docs/og.png`, `scripts/og.mjs` | the picture a link to the site shows, rendered with Playwright; committed, re-run `node scripts/og.mjs` when the first screen changes | yes |
| `README.md` | the sizes table and the cheat sheet between `<!-- sizes -->` / `<!-- cheatsheet -->` markers are generated | yes, outside the markers |
| `skills/sscss/` | the agent skill. `SKILL.md`, `assets/starter.html` are sources; `scripts/sscss.mjs`, `references/vocab.md`, `assets/sscss.*.css` are built | yes / no — `npm run build` |
| `scripts/build.mjs` | builds all of the above and prints the sizes | yes |
| `scripts/tailwind-equivalent.mjs` | prepares the Tailwind card for its own command, to reproduce the comparison number | yes |
| `test/` | `sscss.test.mjs` (node:test) and `browser.test.mjs` (Playwright: the site used the way a visitor does, on a desktop, a phone, in the dark, under a strict CSP) | yes |

## Commands

```sh
npm install
npm test                # build, then the node tests (they run on the built output)
npm run test:browser    # Playwright checks on index.html (npm i -D playwright && npx playwright install chromium); BROWSER=firefox or webkit runs them there
npm run size            # the three numbers
npx sscss page.html --write   # use the generator on any page
```

Lighthouse: serve the folder and run `lighthouse` on it, mobile and with `--preset=desktop`. The site and the skill's
starter both score 100 in every category and must keep doing so. The minim-page skill's checker
(`node <minim>/skills/minim-page/scripts/check.mjs page.html --lighthouse`) does it in one step for pages that carry
minim, like the starter.

## Rules that keep this project what it is

- **Names are short because they are read by browsers, not people.** 1–3 letters plus a scale digit; one declaration
  (or one tight pattern) per class; values reference tokens. A new utility must be something many pages need — the
  page's own `<style>` exists for everything else.
- **The generator ships only what is used.** Rules sorted, media queries grouped, globals once. Any new kind of rule
  (a global, a pseudo-element pattern) goes through `ruleFor`'s decl forms: `a:b`, `>*{…}`, `{…}&…`, or a motion-style
  `{ css(sel), global }` object.
- **Dark mode is automatic.** Every color is a token with a dark value; no utility hardcodes a color.
- **Motion is transform/opacity only and reduced-motion safe.** Entrances are transform-only (opacity fades fail
  Lighthouse's contrast audit off-screen). No responsive variants of `an-*`.
- **Size claims are measured, not typed.** `npm run build` writes the README's sizes table and every number on the site
  from the actual output, and the doormat is weighed by the visitor's browser; Tailwind's number comes from
  `scripts/tailwind-equivalent.mjs`. Keep the comparison fair: same card, same gzip, generated for the card on both sides.
- **The site is one file with one request** and runs under a strict CSP (the browser test enforces it). What stays on the
  floor is, to the byte, its own `<style data-sscss>`: the tests compare them. That style tag moves down the page when
  someone gets near it, and the page's other styles follow it to the end of the body so they still win.
- Commits are plain; PRs explain what changed and why in the body.

## Building a page with sscss

Use the skill in `skills/sscss/` (`npx skills add hertonwork/sscss`, or read `skills/sscss/SKILL.md`), and
`minim-page` from [hertonwork/minim](https://github.com/hertonwork/minim) for the reactive side.
