# Stellar Blade 100% Guide

**English** · [Español](README.es.md)

> **Unofficial guide, not affiliated with Shift Up or Sony.** Made by fans. It uses no logos, art, screenshots or icons from the game.

An interactive guide to reach 100% in Stellar Blade: the base game, the NieR:Automata and Goddess of Victory: NIKKE DLCs and the free updates (Bayonetta included).

> **The guide itself is in Spanish.** This repository is documented in English and Spanish, but the app, its data and the Claude knowledge files are only in Spanish for now. Items, places and camps keep their in-game English names.

- **Checklists** by category and region, with search, filters, "hide collected", counters and progress bars.
- **Original schematic maps** of every region, with each point marked as approximate or confirmed, your own background (your screenshot of the in-game map) and an edit mode to fix points and add pins.
- **"Near me"**: tap the map or pick a camp and it lists what you're missing around you, closest first.
- **Several playthroughs** (first, NG+, NG++…) with separate progress; whatever carries over between them (cans, camps, outfits, data bank, fish) is counted automatically.
- **Spoiler-free mode**: choose how far you've got and later bosses, regions and endings are hidden.
- **Claude assistant**: the "Llevar a Claude" (Take it to Claude) button and, in the artifact version, the "Pregúntale a la guía" (Ask the guide) panel.

No backend, no accounts, no ads and no tracking.

## What it covers

About 1,260 items: 45 trophies, 130 outfits, 49 cans, 89 camps, 20 Beta Cores, 20 Body Cores, 12 exospines, 15 Tumbler modules, 26 drone modules, weapon cores, 23 passcodes, 112 documents, 186 memory sticks, around 300 crates, Naytiba data, 25 fish in 7 fishing spots, 31 challenge photos, 15 Stellar Tears, 35 side quests, 28 bulletin board requests, the NIKKE quests and the Boss Challenge, plus the points of no return, the 3 endings and Lily's bar.

The detailed status, with what's missing and what couldn't be verified, is in [docs/STATUS.md](docs/STATUS.md).

### How to read the data

- **Names:** items, places and camps in English, as they appear in the game, with the Spanish next to them. Trophies use their official Spanish name (the one from Spain; the Latin American ones couldn't be verified).
- **"Sin verificar" (unverified):** only one source mentions it, or the sources disagree. Every entry says so and links its sources.
- **"Las fuentes no coinciden" (sources disagree):** the entry explains how they differ instead of silently picking one version.
- **Map points:** placed by hand on original schematics, from text descriptions. That's why they are approximate. In linear regions (with no in-game map), the schematic is a route: it follows the order of the path, not the geography.

## Use it

Button names are given as they appear in the app, with the English in parentheses.

### In the browser

Open the repository's GitHub Pages site (`https://<user>.github.io/<repository>/`), available when the repository is public. Your progress is saved in that browser.

### Install it on your phone (works offline)

**iPhone (Safari):**
1. Open the guide in Safari.
2. Tap the Share button (the square with the arrow pointing up).
3. Choose "Add to Home Screen" and tap "Add".
4. Open it once while online; after that it works offline.

**Android (Chrome):**
1. Open the guide in Chrome.
2. Tap the ⋮ menu and choose "Install app" (or "Add to Home screen").
3. Confirm. Open it once while online; after that it works offline.

Your progress lives on that device. To move it to another one, use **Más → Exportar progreso** (More → Export progress) and then **Más → Importar progreso** (More → Import progress) on the other.

### Save, export and import

- Progress saves by itself, in the browser.
- **Exportar** (Export) downloads or copies a JSON in the format `{"checked": {"<id>": true}}`, compatible with the "Banco de datos de EVE", the tracker this guide grew out of.
- **Importar** (Import) accepts that format by pasting the text or choosing the file. It merges the marks without removing any and translates old IDs.

## Use the guide with Claude

There are three ways, from the simplest to the most complete.

### 1. The "Llevar a Claude" button (all versions)

1. In the guide, choose where you are (camp or point) in "Cerca" (Near) or on the map.
2. Tap **Llevar a Claude** (Take it to Claude), type your question and choose **Copiar y abrir Claude** (Copy and open Claude).
3. claude.ai opens with the text: your playthrough, where you are, what you're missing nearby with its IDs, and your question. If the chat shows up empty, paste the text; it's already copied.

### 2. A Claude project with this guide's kit

1. In claude.ai, create a **Project** (for example, "Stellar Blade 100%").
2. Give it the knowledge, in one of these two ways:
   - Connect this repository through the project's **GitHub integration** and choose the `claude/conocimiento/` folder.
   - Or upload the files in [`claude/conocimiento/`](claude/conocimiento/) by hand: one per region, `general.md` and `mecanicas.md`. They are in Spanish; Claude can read them and answer in English.
3. Copy the instructions block from [`claude/PROJECT-INSTRUCTIONS.md`](claude/PROJECT-INSTRUCTIONS.md) into the project's instructions.
4. Share your progress in each chat, whichever way you prefer:
   - the text from **Llevar a Claude**;
   - the link to your artifact (option 3);
   - the exported JSON.

The knowledge files are generated with `npm run build:claude` from `data/*.json`. Don't edit them by hand.

### 3. The guide as a Claude artifact, with the assistant inside

The single-file version (`dist-single/index.html`) requests nothing from the internet and works as a Claude artifact:

1. Download `index.html` from the GitHub Actions artifacts, or generate it with `npm run build:single`.
2. Open a chat in claude.ai, upload the file and ask: *"Publish this file as an artifact with the `db`, `user`, `sample` and `downloads` capabilities."*
3. Open the artifact:
   - Your progress is saved in your account, at `data/users/<your id>/progress`, in the same format as the "Banco de datos de EVE".
   - The **Pregúntale a la guía** (Ask the guide) panel appears. The first time, Claude asks for your permission.
4. Share the artifact's link in your chats or your project so Claude can read your progress and mark what you collect.

The assistant has no web search: it answers from the guide's data and your progress. It asks for confirmation before saving any change, and you can open whatever it mentions with "Ver en el mapa" (See on the map). If something isn't in the data, it suggests "Llevar a Claude".

## Corrections and contributions

Is a point in the wrong place, or is something missing?

- **Map points:** turn on **Modo edición** (Edit mode) on the map and drag the point to its place. If you like, load a screenshot of the in-game map as the background. Then use **Exportar correcciones** (Export corrections) and attach the `correcciones-mapa.json` file to an issue. Corrections stay on your device until you send them.
- **Data:** open an issue with the "Data correction" template, in English or Spanish, or a pull request that edits `data/*.json`, always with at least one source (URL).
- Before sending a PR, run `npm run validate` and `npm test`.

Content rules:
- Text inside `data/` is written in Spanish.
- Don't copy images, icons, text or coordinates from other sites: read them and write in your own words.
- If the sources disagree, note it in `discrepancia`.
- Anything you can't verify goes with `"verificado": false`.

## Development

Requires Node 22.12 or later.

```bash
npm install
npm run dev            # development server
npm run validate       # checks data/*.json (schema, unique IDs, sources, coordinates)
npm test               # unit tests
npm run build          # dist/ for GitHub Pages (PWA with service worker)
npm run build:single   # self-contained dist-single/index.html (artifact)
npm run build:claude   # claude/conocimiento/*.md
npm run status         # updates the table in docs/STATUS.md and docs/STATUS.es.md
npx playwright install chromium && npm run test:e2e   # browser tests (after the builds)
node scripts/maps.mjs  # regenerates the SVG schematics from maps/spec/
```

Structure:
- `data/`: one JSON per category, plus regions, categories, sources and mechanics, with their JSON Schema in `data/schema/`. File and field names are in Spanish.
- `maps/spec/` and `maps/*.svg`: each region's schematic (1000 × 1000 grid, north up).
- `src/core/`: the logic without interface (catalog, progress, near me, assistant tools, Take it to Claude).
- `src/ui/` and `src/claude/`: the interface.
- `src/i18n/es.js`: part of the interface strings. The rest are still inside `src/ui/` and `src/claude/`.

## Sources

Every entry links its sources. The main ones are [PowerPyx](https://www.powerpyx.com/stellar-blade-all-collectible-locations/), [Game8](https://game8.co/games/Stellar-Blade), [Wand](https://wand.com/maps/stellar-blade/great-desert/checklist), [Game Rant](https://gamerant.com/stellar-blade-all-outfits-costumes-nano-suits-eve-lily-adam-drone/), [Iron's Steam guide](https://steamcommunity.com/sharedfiles/filedetails/?id=3518222955), [Sportskeeda](https://www.sportskeeda.com/esports/stellar-blade-all-stellar-tears-locations), [Dexerto](https://dexerto.com/stellar-blade/great-desert-fish-locations-stellar-blade-war-dress-outfit-2986003) and [Eliteguías](https://www.eliteguias.com/trucos/s/stellar-blade.php). The full list is in `data/fuentes.json` and in the app, under **Más → Acerca de** (More → About).

## Legal notice and licenses

- Stellar Blade and everything related to it are trademarks and property of their owners (Shift Up Corporation and Sony Interactive Entertainment). This guide is an unofficial fan project, with no affiliation to or endorsement from them.
- It includes no material from the game: no logos, art, screenshots or icons. The app icon and the maps are original drawings.
- **Code:** [GNU General Public License](LICENSE), version 3 or (at your option) any later version (`GPL-3.0-or-later`). You can use, modify and share it; if you distribute a modified version, it must stay under the GPL with its source code available. Copyright (C) 2026 Stellar Blade 100% Guide contributors. It comes with no warranty.
- **Data** (`data/`, `maps/` and `claude/conocimiento/`): [CC BY 4.0](LICENSE-DATA.md) license. You can reuse it with attribution.
