# Stellar Blade 100% Guide

**English** · [Español](README.es.md)

> **Unofficial guide, not affiliated with Shift Up or Sony.** Made by fans. It uses no logos, art, screenshots or icons from the game.

An interactive guide, in English and Spanish, to reach 100% in Stellar Blade: the base game, the NieR:Automata and Goddess of Victory: NIKKE DLCs and the free updates (Bayonetta included).

- **Made to use with Claude**: a project that knows the whole guide, and the guide as an artifact, with your progress in your account and an assistant inside. [Set it up](#use-it-in-claude-recommended).
- **Checklists** by category and region, with search, filters, "hide collected", counters and progress bars.
- **Original schematic maps** of every region, with each point marked as approximate or confirmed, an edit mode to fix points and add pins, and the option to see the points on top of your own screenshot of the in-game map.
- **"Near me"**: tap the map or pick a camp and it lists what you're missing around you, closest first.
- **Several playthroughs** (first, NG+, NG++…) with separate progress; whatever carries over between them (cans, camps, outfits, data bank, fish) is counted automatically.
- **English and Spanish**: the **ES / EN** button at the top switches the whole guide, with no reload and without touching your progress.
- **Spoiler-free mode**: choose how far you've got and later bosses, regions and endings are hidden.

No backend, no ads and no tracking. It also works [without Claude](#other-ways-computer-and-phone), on a computer or phone.

## Use it in Claude (recommended)

You set up two things once: a **project**, so Claude knows the guide, and the **artifact**, which is the guide itself with its maps, your progress and an assistant. Each one also works without the other. Afterwards you can open both in Claude on the web, the desktop app and the mobile app.

### 1. Create the project

1. In claude.ai, create a **Project** (for example, "Stellar Blade 100%").
2. Add the knowledge, in one of these two ways:
   - **With GitHub:** in the project knowledge, tap **+** → **GitHub**, pick this repository and select the `claude/knowledge/` folder. When the guide changes, use **Sync now**. It only works in private projects, and if the repository is private you have to give the Claude GitHub App access to it.
   - **By hand:** upload the files in [`claude/knowledge/`](claude/knowledge/).
3. Copy the block from [`claude/PROJECT-INSTRUCTIONS.md`](claude/PROJECT-INSTRUCTIONS.md) into the project's instructions.

Add only one language: the Spanish files, in `claude/conocimiento/`, have the same content.

### 2. Publish the guide as an artifact

Saving your progress in an artifact needs a paid Claude plan.

1. Get `index.html`: on GitHub, open **Actions**, choose the latest successful run, download `single-file-guide` and unzip it. Or generate it with `npm run build:single` (it ends up in `dist-single/`).
2. Upload it to a Claude chat and ask: *"Publish this file as it is, as an artifact with the `db`, `user`, `sample` and `downloads` capabilities."*
3. If that chat can't publish the file, ask for the same thing in [Claude Code](https://code.claude.com/docs/en/artifacts), from the folder where you have it. Claude's documentation doesn't say whether a regular chat can publish an HTML file you upload.
4. Open the artifact. It starts private: only you can see it.
5. If you already had progress somewhere else, bring it in with **More → Import progress**.

Progress is saved in your account, at `data/users/<your id>/progress`.

### 3. While you play

- **In the project's chat:** say where you are or what you just got: *"I'm at the Oasis in the Great Desert, what am I missing nearby?"*. Share the artifact's link so Claude can check your progress and mark what you collect.
- **If that chat can't open the artifact:** in the guide, choose where you are in "Nearby" or on the map, tap **Take it to Claude**, then **Copy only**, and paste the text into the project's chat. It has your playthrough, where you are and what you're missing nearby, with its IDs.
- **Inside the artifact:** the guide opens in the **Claude** tab. Choose where you are and tap one of the suggested questions or write your own. You can also ask from any other tab with **Ask the guide**, from an item's entry or from "Nearby". The first time, Claude asks for your permission, and it counts toward your plan's usage. This assistant has no web search: it answers from the guide's data and your progress, and asks for confirmation before saving any change.

**No setup:** in any version of the guide, **Take it to Claude → Copy and open Claude** (on the web, it's in the **Claude** tab) opens a new chat with that text (inside the artifact, you then tap **Open Claude**). If the chat shows up empty, paste it; it's already copied.

## What it covers

About 1,260 items: 45 trophies, 130 outfits, 49 cans, 89 camps, 20 Beta Cores, 20 Body Cores, 12 exospines, 15 Tumbler modules, 26 drone modules, weapon cores, 23 passcodes, 112 documents, 186 memory sticks, around 300 supply boxes, Naytiba data, 25 fish in 7 fishing spots, 31 challenge photos, 15 Stellar Tears, 35 side quests, 28 bulletin board requests, the NIKKE quests and the Boss Challenge, plus the points of no return, the 3 endings and Lily's bar.

The detailed status, with what's missing and what couldn't be verified, is in [docs/STATUS.md](docs/STATUS.md).

### How to read the data

- **Names:** as they appear in the game in English. With the guide in Spanish, the Spanish name goes next to it, and trophies use their official name from Spain (the Latin American ones couldn't be verified).
- **"Unverified":** only one source mentions it, or the sources disagree. Every entry says so and links its sources.
- **"Sources disagree":** the entry explains how they differ instead of silently picking one version.
- **Map points:** placed by hand on original schematics, from text descriptions. That's why they are approximate. In linear regions (with no in-game map), the schematic is a route: it follows the order of the path, not the geography.

## Other ways: computer and phone

Without Claude, the guide also works as a web page. There, progress stays on each device and the "Ask the guide" panel isn't available.

- **In the browser:** open the repository's GitHub Pages site (`https://<user>.github.io/<repository>/`), available when the repository is public.
- **Installed on iPhone (Safari):** open that page, tap Share (the square with the arrow pointing up) and choose "Add to Home Screen".
- **Installed on Android (Chrome):** open that page, tap ⋮ and choose "Install app" (or "Add to Home screen").

Once installed, open it one time while online; after that it works offline.

## See the points on the real map

The guide doesn't include images of the game, but you can use your own:

1. Take a screenshot of the in-game map, zoomed out as far as it goes. Xion, Wasteland and the Great Desert have one.
2. In **Map → Own background**, load the image.
3. The guide names a place: tap where it is on your image. If you can't find it, skip it. Three are enough; with six, well spread out, it gets better.
4. Tap **Done**. If a point is out of place, drag it in **Edit mode**.

The image stays on your device. In the artifact, the alignment is saved in your account: on another device, just load the same image.

## Language and progress

- **Language:** the first time, the guide opens in Spanish if your browser is in Spanish and in English otherwise. Switch with **ES / EN**; it's remembered on that device.
- **More → Export progress** downloads or copies a JSON in the format `{"checked": {"<id>": true}}`, compatible with the "Banco de datos de EVE", the tracker this guide grew out of.
- **More → Import progress** accepts that format, by pasting the text or choosing the file. It merges the marks without removing any and translates old IDs. It's also how you move your progress from one device to another, or to the artifact.

## Corrections and contributions

Is a point in the wrong place, or is something missing?

- **Map points:** turn on **Edit mode** on the map and drag the point to its place. It's easier on top of [your own screenshot](#see-the-points-on-the-real-map). Then use **Export corrections** and attach the `map-corrections.json` file to an issue. Corrections stay on your device until you send them.
- **Data:** open an issue with the "Data correction" template, in English or Spanish, or a pull request that edits `data/*.json`, always with at least one source (URL).
- Before sending a PR, run `npm run validate` and `npm test`.

Content rules:
- Text inside `data/*.json` is written in Spanish, and its English goes in `data/i18n/en.json` (`"Spanish text": "English text"`). `npm run validate` says what's missing. If you only write one of the two, say so in the PR.
- Don't copy images, icons, text or coordinates from other sites: read them and write in your own words.
- If the sources disagree, note it in `discrepancia`.
- Anything you can't verify goes with `"verificado": false`.

## Development

Requires Node 22.12 or later.

```bash
npm install
npm run dev            # development server
npm run validate       # checks data/*.json (schema, unique IDs, sources, coordinates, translations)
npm test               # unit tests
npm run build          # dist/ for GitHub Pages (PWA with service worker)
npm run build:single   # self-contained dist-single/index.html (artifact)
npm run build:claude   # claude/knowledge/*.md and claude/conocimiento/*.md (don't edit them by hand)
npm run status         # updates the table in docs/STATUS.md and docs/STATUS.es.md
npx playwright install chromium && npm run test:e2e   # browser tests (after the builds)
node scripts/maps.mjs  # regenerates the SVG schematics from maps/spec/
```

Structure:
- `data/`: one JSON per category, plus regions, categories, sources and mechanics, with their JSON Schema in `data/schema/`. File and field names are in Spanish. `data/i18n/en.json` translates their texts.
- `maps/spec/` and `maps/*.svg`: each region's schematic (1000 × 1000 grid, north up).
- `src/core/`: the logic without interface (catalog, progress, near me, assistant tools, Take it to Claude).
- `src/ui/` and `src/claude/`: the interface.
- `src/i18n/`: the interface strings, `es.js` and `en.js`, with the same keys.

## Sources

Every entry links its sources. The main ones are [PowerPyx](https://www.powerpyx.com/stellar-blade-all-collectible-locations/), [Game8](https://game8.co/games/Stellar-Blade), [Wand](https://wand.com/maps/stellar-blade/great-desert/checklist), [Game Rant](https://gamerant.com/stellar-blade-all-outfits-costumes-nano-suits-eve-lily-adam-drone/), [Iron's Steam guide](https://steamcommunity.com/sharedfiles/filedetails/?id=3518222955), [Sportskeeda](https://www.sportskeeda.com/esports/stellar-blade-all-stellar-tears-locations), [Dexerto](https://dexerto.com/stellar-blade/great-desert-fish-locations-stellar-blade-war-dress-outfit-2986003) and [Eliteguías](https://www.eliteguias.com/trucos/s/stellar-blade.php). The full list is in `data/fuentes.json` and in the app, under **More → About**.

## Legal notice and licenses

- Stellar Blade and everything related to it are trademarks and property of their owners (Shift Up Corporation and Sony Interactive Entertainment). This guide is an unofficial fan project, with no affiliation to or endorsement from them.
- It includes no material from the game: no logos, art, screenshots or icons. The app icon and the maps are original drawings.
- **Code:** [GNU General Public License](LICENSE), version 3 or (at your option) any later version (`GPL-3.0-or-later`). You can use, modify and share it; if you distribute a modified version, it must stay under the GPL with its source code available. Copyright (C) 2026 Stellar Blade 100% Guide contributors. It comes with no warranty.
- **Data** (`data/`, `maps/`, `claude/knowledge/` and `claude/conocimiento/`): [CC BY 4.0](LICENSE-DATA.md) license. You can reuse it with attribution.
