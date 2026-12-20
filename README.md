# Stellar Blade 100% Guide

**English** · [Español](README.es.md)

> **Unofficial guide, not affiliated with Shift Up or Sony.** Made by fans. It uses no logos, art, screenshots or icons from the game.

An interactive guide, in English and Spanish, to reach 100% in Stellar Blade: the base game, the NieR:Automata and Goddess of Victory: NIKKE DLCs and the free updates (Bayonetta included).

- **Made to use with Claude**: a project that knows the whole guide, and the guide as an artifact, with your progress in your account and an assistant inside. [Set it up](#use-it-in-claude-recommended).
- **Checklists** by category and region, with search, filters, "hide collected", counters and progress bars.
- **Original schematic maps** of every region, with each point marked as approximate or confirmed, an edit mode to fix points and add pins, and the option to see the points on top of your own screenshot of the in-game map.
- **"Near me"**: tap the map or pick a camp and it lists what you're missing around you, closest first.
- **Several playthroughs** (first, NG+, NG++…) with separate progress; whatever carries over between them (cans, camps, outfits, data bank, fish, Stellar Tears and Bone-Wrenches) is counted automatically.
- **Outfit variants:** each chest, shop or quest gives one outfit per playthrough (base → NG+ → NG++). The guide works out from your playthroughs which one is yours and only suggests that one. If your whole history is in one NG+ playthrough, it asks which outfits you got before and moves them to a "First playthrough".
- **Home screen** when you open the guide: your progress, the last things you marked, where you left off and what's still missing around there, with a button to pick up where you left off. It has its own permanent tab, **Home**; tapping the guide's title also opens it.
- **Tracking profiles**: each playthrough follows one profile. The guide brings Everything (100%), Platinum, All outfits and Banco de datos de EVE, and you can make your own with a name, a description and the categories you want, or make your version of one of the guide's. The List, Map, Nearby, Progress, Home and Claude only show what the profile includes.
- **English and Spanish**: the **ES / EN** button at the top switches the whole guide, with no reload and without touching your progress.
- **Spoiler-free mode**: choose how far you've got and later bosses, regions and endings are hidden.

No backend, no ads and no tracking. It also works [without Claude](#other-ways-computer-and-phone), on a computer or phone.

## Use it in Claude (recommended)

You set up two things once: a **project**, so Claude knows the guide, and the **artifact**, which is the guide itself with its maps, your progress and an assistant. Each one also works without the other. Afterwards you can open both in Claude on the web, the desktop app and the mobile app.

### 1. Download two files

They're in the repository's [`descargas`](https://github.com/1c3t0y/stellar-blade-guide/tree/main/descargas) folder ("downloads"):

- [`knowledge.zip`](https://github.com/1c3t0y/stellar-blade-guide/raw/main/descargas/knowledge.zip): what Claude needs to know about the guide. The link downloads it right away. Unzip it: it holds 12 `.md` files.
- [`index.html`](https://github.com/1c3t0y/stellar-blade-guide/blob/main/descargas/index.html): the whole guide in one file. When the link opens, tap the download button (the down arrow, *Download raw file*), at the top right. No need to unzip it.

They're the same files every [Release](https://github.com/1c3t0y/stellar-blade-guide/releases/latest) has, if you'd rather get them there. You don't need a GitHub account or to clone anything. While the repository is private, only people with access can download them.

### 2. Create the project

Do it on a computer, at [claude.ai/projects](https://claude.ai/projects) → **New project**. Claude has two kinds of project, and the screen depends on which one you get:

| | New project (beta) | Classic project |
|---|---|---|
| **How to tell** | It has a **Context** tab | It has a **Project knowledge** section on the right |
| **Where the 12 files go** | **Context** → **Add context** | **+** in Project knowledge → upload the files |
| **Where the instructions go** | The project's gear → **Project settings → Memory → Project instructions** | **Set project instructions** → **Save instructions** |

If you see a **Project coordinator** switch when creating it, turning it off creates a classic project. According to [Claude's documentation](https://code.claude.com/docs/en/claude-projects), new projects use up your plan faster.

The instructions are the gray block in [`claude/PROJECT-INSTRUCTIONS.md`](claude/PROJECT-INSTRUCTIONS.md). GitHub has a copy button in its corner.

**Check it:** open a chat in the project and ask *"Where is Ocean String?"*. It should mention the Rotten Labyrinth.

Add only one language: `conocimiento.zip`, in Spanish, has the same content. If you'd rather sync from GitHub than upload files, connect this repository and choose the `claude/knowledge/` folder (you need to install the Claude GitHub App).

### 3. Publish the guide as an artifact

Saving your progress in an artifact needs a paid Claude plan.

1. Upload **only `index.html`** to a regular Claude chat, not the zip, and ask: *"Publish this file as it is, as an artifact with the `db`, `user`, `sample` and `downloads` capabilities."*
2. Open the artifact. It starts private: only you can see it.
3. **If you already had progress somewhere else:**
   - **It's from your first playthrough and you're starting NG+:** with "First playthrough" in use (the one the guide starts with), import it in **More → Import progress**. Then create the NG+ in **More → Your playthroughs → Add a playthrough**, with the type NG+. That way the guide knows what you got before and which outfit is yours in each chest.
   - **It's from the playthrough you're playing now:** create or choose that playthrough in **More → Your playthroughs** and then import. If it's NG+ or later, the guide asks whether the marks are from that playthrough or an earlier one.

   In the guide, **More → Your playthroughs → Already played your first playthrough without the guide?** explains it step by step.

Progress is saved in your account, at `data/users/<your id>/progress`. If the chat can't publish the file, ask for the same thing in [Claude Code](https://code.claude.com/docs/en/artifacts), from the folder where you have it.

### 4. While you play

- **In the project's chat:** say where you are or what you just got: *"I'm at the Oasis in the Great Desert, what am I missing nearby?"*. Share the artifact's link so Claude can check your progress and mark what you collect.
- **If that chat can't open the artifact:** in the guide, choose where you are in "Nearby" or on the map, tap **Take it to Claude**, then **Copy only**, and paste the text into the project's chat. It has your playthrough, where you are and what you're missing nearby, with its IDs.
- **Inside the artifact:** the guide opens in the **Claude** tab. Choose where you are and tap one of the suggested questions or write your own. You can also ask from any other tab with **Ask the guide**, from an item's entry or from "Nearby". The first time, Claude asks for your permission, and it counts toward your plan's usage. This assistant has no web search: it answers from the guide's data and your progress, and asks for confirmation before saving any change.

**No setup:** in any version of the guide, **Take it to Claude → Copy and open Claude** (on the web, it's in the **Claude** tab) opens a new chat with that text (inside the artifact, you then tap **Open Claude**). If the chat shows up empty, paste it; it's already copied.

### 5. Share it

There are two ways, and they don't give the same thing:

| | Share your artifact | Each person publishes their own copy |
|---|---|---|
| **See the guide** (lists, maps, entries) | Yes | Yes |
| **Save their progress** | No | Yes, in their account |
| **Use the assistant** | Probably not | Yes, with their plan |
| **What they need** | Just the link | A paid Claude plan and a few minutes |

**To share your artifact:**
1. Open it in Claude on the web or the desktop app. Who it's shared with can't be changed from the mobile apps.
2. Tap **Share** and, under **Who has access**, choose **Anyone with the link**.
3. Copy the link and send it.

To stop sharing it, go back to **Share** and choose **Only you**.

**What happens with your link,** according to [Claude's help](https://support.claude.com/en/articles/9547008-publish-and-share-artifacts) and the artifacts' data rules:
- **Nobody sees your progress.** Each person's data in `data/users/<id>/` is private, even from whoever published the artifact.
- **They can't save their progress:** someone who only views an artifact can read its data but not write it.
- **The assistant probably won't work for them.** The help says the parts that use Claude don't work for people opening the link from outside your organization, and on a personal plan that's everyone but you. Another help page says each person uses it with their own account. I haven't tested it.

**For them to use all of it,** each person follows steps 1 to 3 with the files in the `descargas` folder. Their progress and yours never mix.

### 6. When a new version comes out

1. First, just in case, save a backup with **More → Export all playthroughs**.
2. Download [`index.html`](https://github.com/1c3t0y/stellar-blade-guide/blob/main/descargas/index.html) from the `descargas` folder (download button, at the top right).
3. Upload it to a Claude chat and ask: *"Publish this file as a new version of my artifact <your artifact's link>, without changing its capabilities."* If that chat can't, ask in [Claude Code](https://code.claude.com/docs/en/artifacts).
4. The link stays the same and what you already saved is kept.
5. If you shared it, people with your link keep seeing the previous version until, in **Share**, you move the shared version to the new one.

## What it covers

About 1,260 items: 45 trophies, 130 outfits, 49 cans, 90 camps (89 for the trophy, plus Xion Helipad), 20 Beta Cores, 20 Body Cores, 12 exospines, 15 Tumbler modules, 26 drone modules, weapon cores, 23 passcodes, 112 documents, 186 memory sticks, around 300 supply boxes, Naytiba data, 25 fish in 7 fishing spots, 31 challenge photos, 15 Stellar Tears, 35 side quests, 28 bulletin board requests, the NIKKE quests and the Boss Challenge, plus the points of no return, the 3 endings and Lily's bar.

The detailed status, with what's missing and what couldn't be verified, is in [docs/STATUS.md](docs/STATUS.md).

### How to read the data

- **Names:** as they appear in the game in English. With the guide in Spanish, the Spanish name goes next to it, and trophies use their official name from Spain (the Latin American ones couldn't be verified).
- **"Unverified":** only one source mentions it, or the sources disagree. Every entry says so and links its sources.
- **"Sources disagree":** the entry explains how they differ instead of silently picking one version.
- **Map points:** they are approximate. In the Great Desert, Wasteland and Xion, the schematic follows the in-game map's shape (an outline of our own, simplified from screenshots), the camps, several places and the items that could be paired use the coordinates from [Wand](https://wand.com/maps/stellar-blade/great-desert)'s interactive map, converted to the schematic, and every other point goes next to its camp. In the other regions, I placed them by hand on original schematics, from text descriptions. In linear regions (with no in-game map), the schematic is a route: it follows the order of the path, not the geography.

## Other ways: computer and phone

Without Claude, the guide also works as a web page. There, progress stays on each device and the "Ask the guide" panel isn't available.

- **In the browser:** open https://1c3t0y.github.io/stellar-blade-guide/ (in a fork, `https://<user>.github.io/<repository>/`, if the repository is public).
- **Installed on iPhone (Safari):** open that page, tap Share (the square with the arrow pointing up) and choose "Add to Home Screen".
- **Installed on Android (Chrome):** open that page, tap ⋮ and choose "Install app" (or "Add to Home screen").

Once installed, open it one time while online; after that it works offline.

## See the points on the real map

The guide doesn't include images of the game, but you can use your own. Xion, Wasteland and the Great Desert have an in-game map.

1. Take a screenshot of the in-game map, zoomed out as far as it goes. To get it from the PS5 to your phone or computer, you have two options:
   - turn on auto-upload in the PS5's capture settings and download it from the [PlayStation App](https://www.playstation.com/en-us/support/games/ps5-game-captures-ps-app/), which keeps it for 14 days;
   - or copy it to a USB drive from the [media gallery](https://www.playstation.com/en-us/support/games/ps5-media-gallery-view-screenshots/).
2. In **Map → Own background**, load it. The points show up on top right away, approximately. The schematics of these three regions follow the in-game map's shape, so if your screenshot shows the whole map and little else, the camps land almost in place from the start.
3. **Optional:** if your screenshot has borders or menus, tap **Adjust points → Mark the map's area** and tap two corners of the map.
4. **While you play:** when you recognize a camp on your image, place it. You can do it in two ways:
   - in **Adjust points**, pick it and tap where it is;
   - in **Edit mode**, drag its point.

   Each camp also corrects the points around it. The list shows the ones you've activated first, because those are the ones your map shows.

With 3 or 4 camps placed near where you are, that area gets quite accurate.

**If you move something by accident,** tap **Undo**, at the top right of the map. It reverts changes to the points one at a time while you stay in that region. In **Edit mode**, a moved point's card also has **Back to the guide's position**.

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
- Don't copy images, icons or text from other sites: read them and write in your own words. Coordinates from other maps can be used to place points; note the source.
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

To put out a version: run `npm run descargas` and commit the `descargas/` folder (CI fails if it's out of date). Then push a version tag, `git tag v1.1.0 && git push origin v1.1.0`, and the `.github/workflows/release.yml` workflow publishes those same files as a Release.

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
