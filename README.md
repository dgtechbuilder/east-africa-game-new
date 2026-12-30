# Mwananchi: Brawl for the Republic

An isometric, blocky (Roblox-style) **action-brawler + governance sim** set in the fictional *Republic of Mzalendia*.
You play an ordinary citizen — a boda boda rider with a kid in Class 4 — who fights inflation monsters, loan-app sharks,
fake-job traffickers and cartoonishly corrupt politicians **and** runs the local hospital, school and Ministry.

The point: see how political decisions travel all the way down to one family's dinner table — and back up into the fight.

It's satire and meant to be fun and a bit wacky, but the serious stuff (cost of living, public debt, ghost workers,
inflated tenders, and young East Africans lured abroad with fake job offers) is visible and explained in-game.

## Play

No build step, no dependencies. Open `index.html` in a browser (double-click works), or serve the folder:

```sh
python3 -m http.server 8000   # then open http://localhost:8000
```

Works with keyboard, touch (on-screen joystick + buttons on phones/tablets) or a game controller: Xbox, PlayStation,
Nintendo Switch, 8BitDo and other USB pads, and clip-on phone controllers. Connect one and press any button; Select (or F2)
lists the controls and sets up unusual controllers. `js/pad.js` reads them; the game's own mapping is at the end of `js/main.js`.

### Install on a phone and play offline

When the game is served over https (for example GitHub Pages), phones can install it to the home screen and play with no signal:

* **Android (Chrome):** tap **📲 Install (plays offline)** on the title screen, or Chrome's menu › *Install app*.
* **iPhone/iPad (Safari):** Share › *Add to Home Screen* (the title screen link explains this).

It opens full screen in landscape. `sw.js` saves every game file the first time the game loads. When online, players always get the newest version; with a weak or no signal, the saved copy loads instead. Saves and settings stay on the device as before. If you add a new file the page loads, add it to `APP_FILES` in `sw.js` (the tests fail until you do). Opening `index.html` straight from disk still works, just without install or offline mode.

### Kiswahili

The game plays in English or Kiswahili. Switch with **🌍 Kiswahili** / **🌍 English** on the title screen or in the pause menu; the choice is remembered on the device.

The Kiswahili was written by AI and **has not yet been checked by a native speaker.** All of it lives in `js/lang/sw-*.js` as plain `'English': 'Kiswahili'` pairs, one file per part of the game, so a reviewer can correct a line without touching any game code. Keep `{placeholders}` and HTML tags exactly as they are in the English; `npm test` fails if one goes missing.

For developers: write player-visible text as `G.L('English text', { name: value })` with a plain string as the first argument, and add its Kiswahili to the matching `js/lang/sw-*.js` file. Text inside the data tables in `js/data.js` and `BUDGET_INFO` in `js/sim.js` needs no `G.L`: `js/i18n.js` swaps in the translation when the game starts. `node tools/i18n-check.js` lists anything without a translation.

## Game modes

| Mode | What it is |
| --- | --- |
| **Siku Kumi** (campaign) | 10 days in Mtaa. Each morning: a satirical newspaper and 1–2 decision memos. Each day: fights break out around town while you manage buildings. Each night: the **Ripple Report** shows how your choices reached your family. Ends with a graded report card and epilogue. Progress **autosaves every morning**, so you can close the tab and pick it up later with *Continue* on the title screen. New players get a **guided Day 1** (move, set the budget, fight at the market, protect youths at the bus stage, sleep and read the Ripple Report); the day clock waits until they reach the first fight. Tick or untick *Guide me through Day 1* on the intro screen, or press *Skip guide* any time. |
| **Linda Mtaa** (new) | Defend the neighbourhood from 8 swarms of goons paid by politicians. Arsonists set buildings on fire (stand close and press E to put it out), vandals smash walls, and two politicians turn up in person. Between swarms, repair, fortify buildings (fire points, wall & gate, lights & CCTV) and pass policies that cut the chaos at its source. Lose if stability hits zero. |
| **Political Showdown** | Boss rush against four politicians. Before each fight, pass one reform — most of them weaken the bosses' *Impunity armour*. |
| **Not For Sale** | Endless waves at the bus stage. Stop recruiters dragging youths to the "Overseas Jobs Express" van; warn youths before they're lured; spot red flags in job ads between waves. |
| **Treasury Tycoon** | Pure policy sandbox — no fighting. Tweak budgets, advance days, watch the trend charts. |

## Controls

| Key | Action |
| --- | --- |
| WASD / arrows | Move |
| J | Punch combo (3rd hit = uppercut) |
| K | Mtaa Kick (heavy, knocks down) |
| L | *Sauti ya Mwananchi* — shockwave special when HOPE is full |
| Space | Dodge roll (invincible) |
| E | Interact: enter buildings, warn youths about red flags, put out fires |
| N / Esc / M / + − | Civic Notebook / menu / mute / zoom (the on-screen ☰ button opens the menu) |

## Street skills and goon types

Between waves in **Not For Sale** and **Linda Mtaa** you pick one of three street skills (`js/upgrades.js`). They last for
the run, a second pick makes one stronger, and an effect on one move carries over to every move that lands: Pili Pili
burns whatever Chapati Slam, Boda Slide or the shockwave hits.

From wave 2 some hired goons need a different answer: **shield goons** shrug off punches (kick them), **runners** slip
under kicks (punch them) and **stone throwers** are weak up close (dodge in). You can also dodge out of any punch or kick
that landed. Losing screens show how close you came, and *Screen effects* in the pause menu turns shake down or off
(`js/feel.js`, shared with Kunta's other web games).

## How the fight and the sim connect

* **Budget split** (Ministry) → money that reaches each sector, minus **leakage** set by corruption.
* **Hospital quality** → your max HP, how much the nurse heals you, what happens when your family gets sick.
* **Road budget** → number of **potholes** (they slow you mid-fight), boda income and repair bills, working streetlights at night.
* **VAT, borrowing, fuel shocks** → cost-of-living index → market prices for power-ups and your food bill.
* **Youth unemployment & anti-trafficking budget** → how many recruiters prowl the bus stage.
* **Corruption** → bosses' **Impunity armour** (damage reduction). Fund oversight, pass open-contracting / whistleblower / lifestyle-audit policies, and pick up 📁 evidence dropped by minions to strip it.
* **MPs' perks** → cut them below 8% and the MPs send hired goons. Keep them angry and they also **stall the budget vote**, holding back up to 30% of each day's money (shown in the Ministry panel and the morning paper).
* Memo decisions have delayed consequences that arrive days later in the newspaper.

## Lighting looks

Pause (Esc or ☰) and tap **Lighting** to cycle through four looks. The choice is saved on the device (`localStorage` key `mwananchi_lighting`) and comes back next time; anything unknown falls back to Key light.

| Look | What you see |
| --- | --- |
| **Flat** | Even light: no face shading, no shadows, no vignette. The cheapest look; outlines keep everything readable. |
| **Key light** (default) | The sun from the front-left: lit and shaded sides, baked ground shadows, wall occlusion, characters' cast shadows and drifting cloud shadows. This is how the game looked before the looks were added. |
| **Fill + rim** | A fill light lifts the shaded sides, shadows are softer, and a warm rim light traces the back edges of characters, trees, props and the outer edges of buildings. |
| **Glow + fog** | Key light plus glows on street lamps, matatu headlights, pickups, hit flashes, sparks, the arsonists' torches and fires, and a haze over the far rows of town. |

`js/lighting.js` owns the table (same ids and parameter names as Kunta's other games: `ambient`, `key`, `fill`, `rim`, `glow`, `fog`) and calls the renderer's hooks: `G.setShading` for face shading in `engine.js`, and a ground re-bake in `world.js` only when the look's shadows change. Glow sprites and fog gradients are drawn once and reused, never per frame. On low-memory phones (or with `?lowfx` in the address) Glow + fog uses smaller sprites and skips the per-spark glows.

## Code layout

```
index.html      page shell + HUD markup
style.css       UI styling
js/engine.js    iso projection, tiny 3D box renderer (back-face culling + painter sort), input, WebAudio synth
js/lighting.js  the four lighting looks (Flat, Key light, Fill + rim, Glow + fog), saved choice, glow and fog drawing
js/data.js      characters, enemies, bosses, decision memos, policies, Civic Notebook, red-flag quiz
js/sim.js       governance model: budget → services → household ledger → ripple chains
js/world.js     town map, buildings, props, collision, floor pre-render
js/entities.js  blocky character renderer, player, enemies, recruiters/youths, projectiles, pickups, FX
js/game.js      modes, daily missions, boss AI, interactions, world rendering
js/ui.js        menus, building panels, memos, ripple report, quizzes, notebook, sandbox dashboard
js/tutorial.js  guided Day 1: coach card, world arrow, step checks
js/main.js      boot + main loop
js/i18n.js      language switch: G.L() lookup, swaps translations into game data at boot
js/lang/        Kiswahili translations, one file per game file group (sw-ui.js, sw-game.js …)
tools/i18n-check.js  checks every text has a translation with the same {placeholders} and tags
js/pwa.js       install to home screen prompt + service worker registration
sw.js           service worker: saves the game for offline play
manifest.webmanifest, icons/   app name, colours and home-screen icons
tests/          automated balance check and headless playtest (npm test)
```

All characters and the country are fictional. Art is drawn procedurally in code; audio is synthesised at runtime.

## Tests

The game needs no build, but it has automated tests that run on every pull request and every push to `main` (GitHub Actions, `.github/workflows/test.yml`). To run them yourself (Node 20 or newer):

```sh
npm install
npm test
```

* `tests/balance.test.js` plays the governance sim for 10 days, 40 times per strategy, and checks that doing nothing ends around a D without collapsing, careful budgeting reaches a C and careful budgeting plus reforms reaches a B. If you retune `js/sim.js`, run it first.
* `tests/pwa.test.js` checks the manifest and icons, that `sw.js` saves every file the page loads, and runs the service worker against fake caches to prove the game loads offline.
* `tests/lighting.test.js` checks the four looks and their order, that the choice is saved and restored, the Key light fallback, that Key light shades exactly as before, the ground re-bake on a look change, and draws the town in every look. It needs nothing from `npm install`: `node tests/lighting.test.js`.
* `tests/playtest.test.js` loads the game in a headless page (jsdom, with a canvas that draws nothing) and plays the guided Day 1 step by step, the Skip button, and 20 seconds of every mode, failing on any console error. It checks game logic and wiring, not how things look. It also opens every building panel, the notebook and the pause menu. `node tests/playtest.test.js sw` runs it all again in Kiswahili and fails if any text shown has no translation or a `{placeholder}` is left unfilled.
* `tools/i18n-check.js` (also part of `npm test`) checks that every `G.L(...)` text and every prose string in the game data has a Kiswahili translation that keeps the same placeholders and HTML tags.

## Crash reports

The game can send its errors to [Sentry](https://sentry.io), so a crash on a player's device reaches the team with the browser, the connection and where in the code it happened. It is off until `js/sentry-config.js` has the Sentry project's DSN (*Project settings → Client Keys*; it is a public key and safe to commit):

```js
window.SENTRY_SETTINGS = { dsn: 'https://…@o….ingest.sentry.io/…', release: 'mwananchi@1' };
```

- `js/crash-reports.js` is tiny and runs before the game. The Sentry SDK (`js/vendor/sentry.min.js`, 35 KB gzipped) downloads after the game has loaded, so the start is never slower.
- Reports carry no name, cookies, query string or console messages. In the Sentry project's *Security & Privacy* settings, turn on **Data Scrubber** and **Prevent Storing of IP Addresses**.
- Reports made offline wait on the device (up to 30) and go when the signal returns; at most 25 go per visit. Errors the game logs with `console.error` are reported too.
- Nothing is sent from automated browsers or with `?nosentry` in the address.
- `js/vendor/sentry.min.js` is built from `tools/sentry-sdk.mjs`: `npm i --no-save @sentry/browser@11.26.0 esbuild@0.24.2 && npx esbuild tools/sentry-sdk.mjs --bundle --minify --format=iife --target=es2017 --legal-comments=none --outfile=js/vendor/sentry.min.js`.
