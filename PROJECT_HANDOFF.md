# Project handoff: smidge.vscode and Smidge Festival

**Audience:** an AI assistant taking over as technical reviewer and prompt engineer.
**Last updated:** 2026-12-30, for extension v1.19.0 and game v2.1.0.
**State:** complete and working. Nothing is half-built. See section 4 for what comes next.

This repository holds two connected products:

1. **smidge.vscode** (called "The Cursed Arcade" up to v1.16.0): a VS Code extension for people learning to code with AI. It adds themes and a studio for own ones, pixel icons, a plain-English dashboard, quests with XP, and Smidge, an animated mascot that reacts to Claude Code.
2. **Smidge Festival**: a 3D rhythm game with 48 songs to pick from and endless generated music. It has its own source folder and is shipped inside the extension.

## Read this first

### Working with the owner

- The owner is a beginner. Reply in simple words and small steps, and explain any technical term you need.
- Make sensible design decisions yourself. Ask only when the answer changes what gets built.
- Say clearly when something needs a manual step, such as reloading VS Code.
- Priorities, in order: ease of use, readability, easy access to Claude Code, visual design, arcade animations.
- Taste: cute, dark, cozy fantasy, retro pixel art. For the game: driving songs with punch (no "elevator music" and no slow beats), a full and lively world, pictures and boxes instead of plain lists, and the game's own font everywhere.
- The owner expects you to judge your own work: compare a screen with how other rhythm games solve it, and redo weak parts without being asked.

### Rules the owner set

- Do not modify VS Code's internal files.
- Do not install extensions without explaining them.
- Do not overwrite existing settings. Back up relevant settings before changing any.
- Do not delete or modify the owner's other projects.
- Do not expose API keys or credentials. Keep secrets and `node_modules` out of Git.
- Do not promise features that are unsupported. Check what Claude Code really offers first.
- Keep it lightweight.
- Since 2026-12-28 the owner wants every finished and tested piece of the game committed **and pushed** before the next one starts, in real, logical, separate commits. Never backdate, split artificially or make empty commits. Push only `main`: local branches starting with `backup-` hold old history and must stay local.
- The game stays offline: no server, accounts, online leaderboards or network requests.
- No song shorter than 1:30.
- Art, characters, places and melodies are original, apart from the credited classics and recordings. Never copy known characters or brands.

### Writing prompts for the coding assistant

A good task prompt for this repository includes:

1. **Which product it touches**: the extension (plain CommonJS JavaScript, no build step, no dependencies) or the game (strict TypeScript, Vite build).
2. **The files involved**, taken from section 2.
3. **The design rules at risk**, taken from section 7. The one-clock rule and the honesty rules are the easiest to break by accident.
4. **What finished means**, using this checklist:
   - Game changes: `npm test`, `npm run build` and `npm run robots` pass in `smidge-festival`.
   - Any change: `tools\build.ps1` passes and produces a new `smidge-vscode.vsix`.
   - User-visible changes: `version` in `package.json` is raised and the READMEs match.
   - This file is updated (see the last section).
5. **What only the owner can judge**: how the music sounds and how the timing feels. An assistant can measure both but cannot confirm either.

### Commands

| Task | Command | Run from |
| --- | --- | --- |
| Test the extension | `node test/unit.js` | root |
| Icons, extension tests and packing | `powershell -ExecutionPolicy Bypass -File tools\build.ps1` | root |
| Install the result | `code --install-extension smidge-vscode.vsix --force`, then reload the VS Code window | root |
| Try the extension without installing | F5 (`.vscode/launch.json`) | root |
| Test the game | `npm test` | `smidge-festival` |
| Let robots play the built game | `npm run robots`, or with a name such as `npm run robots -- saves` | `smidge-festival` |
| Play the packed game in a throwaway VS Code | `powershell -ExecutionPolicy Bypass -File robots\vscode.ps1` | `smidge-festival` |
| Type check the game | `npm run check` | `smidge-festival` |
| Build the game into the extension | `npm run build` | `smidge-festival` |
| Pack the game into one file for friends | `node tools/share-game.js`, or with `--full` to include the recordings | root |
| Make the recordings and their beat maps again | `node tools/prepare-songs` followed by the folder with the original MP3s from incompetech.com, which are not in the repository | root |
| Play the game on its own | double-click `start.cmd`, or `npm run dev` | `smidge-festival` |

`build.ps1` uses the Node inside VS Code. The game needs a real Node.js; on the owner's computer Node is a portable copy that is **not on PATH**. `start.cmd` finds it under `%USERPROFILE%\nodejs-portable\node-*`. Do the same in your own shell before running `npm`.

**Order matters after a game change:** run `npm run build` first, then `build.ps1`. The second command does not run the first, and it does not run the game's tests.

---

## 1. Current project architecture

### How the pieces connect

```
Claude Code ──hooks──> claude-signal.ps1 ──> signals.jsonl ──┐
Claude Code chat files and .claude.json (read only) ─────────┤
Workspace files, diagnostics, terminal results ──────────────┤
                                                             v
                       src/extension.js (extension host): gathers facts, runs actions
                          │ {type:'state'}, {type:'react'}        ^ {type:'do', name, value}
                          v                                       │
             Webviews: Companion | Dashboard | Lobby (media/*.js)─┘

smidge-festival/src ──vite build──> media/festival ──> src/festival.js opens it in a webview tab
                                                  └──> or in the browser from index.html
```

### Extension

- **Entry point:** `src/extension.js`. Its `activate()` is one large closure holding state, actions, timers and panel wiring. It activates on `onStartupFinished`, with `extensionKind: ["ui"]` and engine `^1.100.0`.
- **No runtime dependencies and no bundler.** Files run as written.
- **One-way state.** `snapshot()` builds the full state object and posts it to every panel. Panels hold no project data; they draw what arrives and send back an action name.
- **Allowlisted actions.** Only names that exist in the `actions` object can run. Values from a panel are treated as untrusted: files, projects and problems are looked up in known lists before use.

Panels, all served with a nonce-based Content Security Policy:

| Panel | Id | Scripts |
| --- | --- | --- |
| Companion (sidebar, Arcade Mode only) | `cursedArcade.mascot` | `font.js`, `mascot.js`, `companion.js` |
| Dashboard (sidebar) | `cursedArcade.dashboard` | `mascot.js`, `dashboard.js` |
| Lobby (editor tab, same dashboard) | `cursedArcade.lobby` | `mascot.js`, `dashboard.js` |
| Smidge Festival (editor tab) | `cursedArcade.festival` | `media/festival/festival.js` |

Messages:

| Direction | Message | Meaning |
| --- | --- | --- |
| panel to extension | `{type:'ready'}` | The panel loaded. It is registered and sent the state |
| panel to extension | `{type:'do', name, value}` | Run an action |
| extension to panel | `{type:'state', state}` | Full snapshot |
| extension to panel | `{type:'palette', dashboard, companion}` | Changed CSS variables of your palette. Comes before the first state and after every save |
| Theme Studio to extension | `{type:'studio', do, ...}` | `do` is `ready`, `draft`, `save`, `look`, `reset`, `resetLook`, `export`, `import`, `apply` (`scope` is `user` or `project`, `colors` only what was chosen), `restore`, `copy`, `paste`, `use` (a whole theme, by `id` or as `made`), `back`, `saveOwn`, `copyOwn`, `renameOwn` or `removeOwn`. Everything is checked again in `src/studio.js`. Only `apply`, `restore`, `use` and `back` touch VS Code's settings, and only after a question |
| extension to Theme Studio | `studio-themes` (once, the nine ready ones), `studio-state`, `studio-paste`, `studio-tab` | What to show and how the last action went (`smidge` and `vscode` hold their own parts), a color from the clipboard (never its raw text), and which tab to open |
| extension to dashboard and Lobby | `{type:'themes', ...}` | What the section Themes shows. Its clicks are the actions `wearPalette` and `wearLook` |
| extension to dashboard and Lobby | `{type:'gallery', ...}` | The nine themes, your own ones, what is on now, and the way back. Its clicks are the actions `useTheme` (an id) and `themeBack` |
| extension to every panel with Smidge | `{type:'look', look}` | What Smidge wears now, or `null` for the classic one. The first picture reads it from `data-smidge` on the body |
| Agent Hub to extension | `{type:'hub', do, id?, agent?, text?, n?}` | `do` is `ready, new, ask, stop, close, terminal, folder, check, add, remove, install` or `link`. The page only names things from the list; it can never send a program, words for a program or an address |
| extension to Agent Hub | `hub-state`, `hub-add`, `hub-note`, `hub-show` | The tools and chats, new text (about 10 times a second), a short message, and which chat to show |
| extension to panel | `{type:'react', kind, text}` | One-time mascot animation: `coding` (the bonk), `success`, `error`, `levelup` |
| game to extension | `{type:'festival-save', n, data:{settings, bests, songBests, gain}}` | Save game data. Rejected if not an object or over 120,000 characters. `gain` is only what is new since the last save: `coins`, `day` for a finished daily song, and `buy: {id, day}` for a purchase. The extension checks it and adds it to the stored `purse`. Endless bests: the higher score wins. `songBests` (song id, then level) are merged number by number. Older saves without `songBests` still work |
| game to extension | `{type:'festival-file', do:'save' or 'load'}` | Save the progress to a file, or load one. The extension shows the VS Code file window and does the merging |
| extension to game | `{type:'festival-file', result, data}` | `saved`, `loaded` (with everything stored now), `wrong` (not a save file), `failed` or `cancelled` |
| extension to game | `{type:'festival-purse', n, purse, saved, refused}` | Answer to save number `n`: the coins and items that are really stored, whether saving worked, and why a purchase was refused |
| extension to game | `{type:'festival-open', screen:'settings'}` | Show Settings in a game that is already open |
| extension to game | `{type:'festival-visible', visible}` | Tab shown or hidden. Pauses the music |

Timers and delays in `extension.js`:

| Job | Interval |
| --- | --- |
| Check whether to bonk while Claude works (a bonk every 10 s) | 1 s |
| Count work time towards XP | 20 s |
| Recount tokens and limits, and notice that Claude is working again, while a panel is visible | 10 s |
| Stop claiming Claude is busy after 5 quiet minutes | 60 s |
| Wait after file changes / diagnostics / game saves | 700 / 800 / 400 ms |

### Where data lives

| Data | Place | Notes |
| --- | --- | --- |
| XP, quests, bosses, achievements, projects, minutes of work per day (400 days) | `save.json` in the extension's global storage folder | Atomic write through a temp file. Re-read before each change. Each entry is checked by `tidy()`. A damaged file is moved aside |
| Claude activity | `claude/signals.jsonl` in global storage | One JSON line per event. Restarted after about 200 KB |
| Theme Studio palette | `globalState` key `palette` | `{ "dashboard.gold": "#rrggbb" }`, only colors that differ from the original. No key means the original look. Never mixed with the game or `save.json` |
| What Smidge wears | `globalState` key `smidgeLook` | `{ base, pattern, colors }`, only colors that differ from the ready look. No key means the classic dark blue one. Only in VS Code; the game keeps its own dressing room |
| Colors for VS Code | key `vscodeChoices` (`globalState`, and `workspaceState` for one project) | What you chose, for each theme. The shades that follow are counted again by `media/shades.js`. `vscodeColors` beside it is the backup of `workbench.js` |
| Put aside | `globalState` key `themeBefore` | Your own colors and look while a ready one is on. `last` is how it was before the last *Use this theme*, for the way back |
| Own themes | `globalState` key `ownThemes` | At most 30. Read again right before every change |
| Agent Hub | `globalState` key `agents`, `workspaceState` key `agentsAllowed` | `{ own, off }`: your own tools and the hidden ones. And per project the fingerprints of what you said yes to. Chats and questions are never stored |
| Cozy settings backup | `globalState` key `cozyBackup`, plus a readable copy in `backups/` | Key `cozyTodo` lets an interrupted setup finish later |
| Game settings, best scores and coins (VS Code) | `globalState` key `festival` | Sent to the page as `window.__FESTIVAL_DATA__` |
| Game settings, best scores and coins (browser) | `localStorage` keys `smidge-festival` and `smidge-festival-coins` | Separate from the VS Code copy, by design |
| Claude Code hooks | Claude Code's own `settings.json` | Changed only after the owner presses Connect. A timestamped backup is made beside it |

Personal progress is not in Git.

### Game

Stack: React 19, TypeScript 7, Three.js 0.188, Vite 8, Vitest 5 and the Web Audio API.

```
openSong(seed, plan) ──> SongSource ──> Section.events ──┬──> Conductor.pump() ──> Band (speakers)
  SongWriter    written by the game                      └──> ChartWriter ──> Judge.notes
  openClassic   old tunes as note text
  openRecording beat map; the sound itself is played by Band.playTrack(), not from the events
Conductor.songTime() = the only clock ──> Judge, Highway, Backdrop, Smidge, camera
Keyboard (event.timeStamp) ──> Input ──> Conductor.songTimeAt() ──> Judge
Judge events ──> Game.react() ──> sounds, sparks, HUD store ──> React
Section.style ──> PLACE_OF ──> Backdrop: which of the seven places you play in, and Band: which sounds
Game.pose() ──> Pose ──> motion() ──> block, .glb or .png Smidge
```

- `src/game/Game.ts` is the coordinator. It owns the screen state, the frame loop, saving, pausing and the per-frame `View` object given to the 3D stage.
- React draws menus and the HUD only. The 3D scene is plain Three.js in one canvas behind it. The two share state through `Store`, a small observable read with `useSyncExternalStore`.
- Screens: `title`, `main`, `mode` (Song Select or Endless), `songs`, `shop`, `dress` (the dressing room, behind the button *Customize*), `play` (Endless levels), `customize` (the *Road* tab of the dressing room), `settings`, `help`, `credits`, `playing`, `paused`, `countdown`, `results`.
- In menus, the game plays itself on Normal behind the interface (`live = false`).
- The build is a single classic script (IIFE) and one CSS file, so it works under the webview's security policy and from a double-clicked `index.html`.

---

## 2. What each folder and file does

### Root

| Path | Purpose |
| --- | --- |
| `package.json` | Extension manifest: commands, views, settings, theme, version |
| `README.md` | User guide for the extension |
| `smidge-vscode.vsix` | Built installer, committed on purpose so the owner can reinstall easily |
| `.gitignore` | Excludes `node_modules`, secrets, logs and personal Claude settings |
| `smidge-*.gif`, `smidge-*.png` | Mascot pictures. The two GIFs are byte-identical copies of those in `gifs/` |

### `src/`: extension logic

| File | Purpose |
| --- | --- |
| `extension.js` | Panels, snapshot, suggestions, all actions, terminal watching, file scanning, XP and bonk timers, status bar, startup |
| `save.js` | `SaveFile` (all progress), level formula, achievements, boss names, titles |
| `claude.js` | `ClaudeLink`: adds and removes hooks, reads signals, turns events into moods and sentences |
| `usage.js` | `Usage`: counts today's tokens from Claude Code's chat files and reads the cached plan limits |
| `festival.js` | `Festival`: opens the game tab, saves its data one save at a time (`inTurn`), checks purchases, supplies the dashboard card |
| `focus.js` | `Focus`: Festival Focus Mode, without `vscode`. Closes the bars one by one, notes which were open, and puts everything back, one change at a time |
| `palette.js` | Theme Studio's rules, without `vscode`: `TOKENS` (56 colors; `like` marks a part that once shared another color), six `PRESETS`, contrast `PAIRS`, `hex()`, `cleanPalette()` (never fails, drops what is wrong), `checkPalette()` (refuses instead), `cssFor()`, `varsFor()`, palette files |
| `checkup.js` | *Check smidge.vscode for Problems*: VS Code's own list that says what is fine. Only looks. `report()` gives versions, yes and no for a bug report. Registered first in `activate()`, so it still answers when the rest can't start |
| `themes.js` | The nine ready `THEMES` (panels, VS Code, code words, Smidge), the rules for own themes (at most 30, key `ownThemes`), and theme files of format 2 (`openTheme()`, `writeTheme()`). Without `vscode`. It can't know the XP level, so the host must run `checkLook()` before Smidge wears a look from a file |
| `smidge-look.js` | What Smidge can wear in VS Code, without `vscode`: 13 `PARTS`, 11 `LOOKS` (3 open at level 3, 5 and 8), patterns, `cleanLook()` (never fails), `checkLook()` (refuses instead, also a locked look), `wornLook()` |
| `studio.js` | `Studio`: the Theme Studio tab, saving, reset, import and export, colors not saved yet. `use()` puts on a whole theme in one go (when one part fails, the others go back), `back()` returns |
| `broken.js` | What the two side panels show when the folder for the saves can't be made |
| `hub.js` | `Hub`: the Agent Hub tab. Checks every message, asks before a first start, opens terminals. The only hub file with `vscode` |
| `agents/providers.js` | The nine tools: how to find them, their words, how to read their answers, `tried` |
| `agents/find.js` | Finds a program by looking at files only. Opens npm's `.cmd` helpers itself, so no command window is needed |
| `agents/run.js` | The only file that starts a program: no shell, cleaned environment, limits, and stopping with everything it started |
| `agents/sessions.js` | The chats: at most 12 open, 4 working |
| `agents/custom.js`, `agents/guard.js` | Your own tools. And what is never started: shells, scripts, switches that turn off questions. Also cleans text and hides secrets in errors |
| `newer.js` | `findNewer()`: is a newer version of the extension installed beside this one? An open window keeps the old one until it is reloaded |
| `shop.js` | Prices and the daily shop rules. The same rules are in `smidge-festival/src/game/shop.ts`, and a test compares the two |
| `setup.js` | The 20 cozy settings in `COZY`, with plan, apply, resume and restore |
| `project.js` | `detectProject()`: extension, Node, web page, Python, empty or unknown, and how to run each |
| `explain.js` | 29 ordered pattern rules that turn error messages into plain English. The first match wins |
| `ideas.js` | Quest ideas by project type, and `pickQuests()` |

### `media/`: what panels load

| File | Purpose |
| --- | --- |
| `dashboard.js` | Dashboard and Lobby: tabs Now, Quests, Inventory and Help. The card of the game has a poster drawn by `poster()`; pressing it opens the game |
| `companion.js`, `companion.css` | Companion panel: picture, speech bubble, SMASH button, and what Smidge says when you click him |
| `mascot.js` | Smidge in 2D: 112 × 72 pixel canvas at 14 frames a second, moods, reactions, small idle acts, eyes that follow the mouse, clicks (`onpoke`), pixel title letters |
| `look.css` | Only for the companion panel, loaded before `companion.css`: the colours, letters and buttons of the game. Square blocks with a hard shadow; no glow, no round corners, no gradients |
| `arcade.css` | All styling of the dashboard and Lobby, with their own colour palette |
| `palette.js` | Sets the colors on open panels, from a fixed list of CSS variables and only as `#rrggbb` |
| `studio.js`, `studio-themes.js`, `theme-card.js`, `studio-colors.js`, `studio-boards.js`, `shades.js`, `studio.css`, `studio-code.css` | The Theme Studio page: the five tabs, the color lists, the previews (shadow roots that load the real `arcade.css`, `look.css` and `companion.css`, and a drawn VS Code), and the sums for shades, which the extension uses too |
| `hub.js`, `hub.css` | The Agent Hub page. Text from a tool is only ever put in with `textContent` |
| `font.js` | **Generated** by `node tools/build-font.mjs` from the game's `src/ui/font.ts` (needs Node 23.6 or newer; run it only when a letter changes). Sharp at 16, 24 and 32 px only. Long texts, paths and error messages use VS Code's own font (`--reading`) |
| `guide/` | Pictures of the first-steps guide |
| `festival/` | **Generated.** The built game. Every game build empties this folder first |

### Other extension folders

| Path | Purpose |
| --- | --- |
| `hooks/claude-signal.ps1` | Script Claude Code runs. Writes time, event, tool, file name, notice type and folder. Never messages or code |
| `themes/` | The colour themes. `smidge-*.json` are **generated** by `node tools/build-themes.js` from `src/themes.js` (`--check` only compares) |
| `icons/` | **Generated** by `tools/build-icons.js` |
| `gifs/` | **Generated** by `tools/make-gifs.js` from the real mascot code |
| `test/unit.js` | Runs all extension tests. The other files are in the list `FILES` at its top; a new test file has to be added there. With the normal Node they run side by side, 4 at once. Inside VS Code's own Node (`tools/build.ps1`) all run in one process, because starting that program again could open real windows |
| `test/studio-themes.js`, `test/fakes/studio.js` | Whole themes: use, back, own themes, files, and a failed write at every possible moment |
| `test/others.js` | Computers that are not like the owner's: links, read-only files, no Claude Code, another name for Python, no folder for the saves |
| `test/theme.js` | 30 tests of Theme Studio, also with attack texts |
| `test/studio-page.js` | Theme Studio and VS Code's own colors: the question and its numbers, Cancel, keep or replace, one project, VS Code closing in the middle, restore letter by letter, drafts, clipboard, odd messages |
| `test/checkup.js`, `test/package.js` | The check-up list, and the finished `.vsix` |
| `test/themes.js` | Tests of the nine themes: official ids, contrast, telling colors apart with red-green blindness, same bytes every time, own themes, hostile files |
| `test/look.js`, `test/fakes/pictures.js`, `test/data/before-looks.json` | Tests of the looks. The data file holds how 1.17.0 drew Smidge and colored the panels, so a changed default is noticed |
| `test/studio.js` | Tests of `src/workbench.js`, with settings that behave like the real ones |
| `test/agents.js`, `test/fakes/agent.js` | Tests of the Agent Hub. The pretend AI tool runs as a real program |
| `test/fake-vscode.js` | The stand-in `vscode` for the newer tests. It writes down every setting, command and question. `ARCADE_ROOT` tests another copy of the project |
| `tools/build.ps1` | Draws icons, runs extension tests, packs the installer |
| `tools/share-game.js` | Packs the built game into one HTML file. The small one sets `window.__FESTIVAL_SMALL__`, which hides the recordings; `--full` includes them |
| `tools/prepare-songs/` | Turns original MP3s into small files and beat maps, using headless Edge. Only needed when a recording changes. `shelf/` holds three recordings that left the game because the owner found them too calm; nothing loads or ships them |
| `tools/verify.mjs` | **Checks everything in the right order and packs** (about 2 minutes): game tests, type check, themes, game build, extension tests, package, and a look into the package. Stops at the first mistake. GitHub runs the same (`.github/workflows/check.yml`, Windows, read only, publishes nothing). It can't run the robots and says so |
| `tools/package.js` | Hand-written `.vsix` packer. Only paths in `INCLUDE` are shipped |

### `smidge-festival/`: game source

| File | Purpose |
| --- | --- |
| `src/main.tsx` | Starts the game. `?debug` in the address exposes `window.festival` |
| `src/settings.ts` | Defaults, colour presets, validation, load and save, keybind rules |
| `src/music/song.ts` | `SongWriter`: `STYLES` (21 of them), song shapes, melodies, sections, joins between songs, endings of picked songs, the Endless `Plan` (vibe, climb) |
| `src/music/songs.ts`, `famous.ts` | `SONGS`: 39 originals (one line each), 7 classics and 2 recordings with artist and credit. `RETIRED` lists 11 ids of songs that left the list: their results are kept, because earned items depend on them. **Never change or reuse an id, seed, style or bpm**: the notes and best scores belong to them |
| `src/music/source.ts` | `SongSource`, the interface all three kinds of music share, and `openSong()` |
| `src/music/classics.ts`, `tunes.ts` | Seven old tunes as readable note text, and their arrangements |
| `src/music/recordings.ts`, `maps/` | Loads the recordings on demand and turns their beat maps into sections |
| `src/music/synth.ts` | `Band`: one recipe per style in `SOUNDS` (waves, `level`, `grit`, `room`, echo), stereo width, shared chord filters, Smidge's voice, effects, Smidge Power sounds, limiter and peak guard
| `src/music/drums.ts` | `KITS` and `makeDrum()`: every drum is worked out once, sample by sample. Also the "big saw" wave of seven saws |
| `src/music/jingle.ts` | The four seconds of music under the intro |
| `src/music/conductor.ts` | `Conductor`: the shared clock, sound scheduling, pause and resume |
| `src/game/Game.ts` | Coordinator (see section 1) |
| `src/game/grade.ts` | S, A, B, C and D from accuracy |
| `src/game/levels.ts` | `LEVELS`: the level number (1 to 12) of every song on each difficulty, as a table. `test/levels.test.ts` works it out again from the notes, so a new song needs a new line |
| `src/game/coins.ts` | Smidgets (the play money; the code still says coins), pay, the daily song, the streak, and the rules for saving them. `src/festival.js` repeats the saving rules, so change both |
| `src/game/shop.ts`, `till.ts` | The daily shop, worked out from the date, plus rarity and countdown. `Till` keeps stored coins apart from changes that are still on their way |
| `src/game/lanes.ts` | `Lanes` (4 or 5), `lanesFor()`, and where five-lane results are stored |
| `src/game/backup.ts` | The save file: its format, name and messages |
| `src/game/taptest.ts` | The tap test: plays a tick, measures how far off you press |
| `src/game/coach.ts` | `Coach`: which tip Smidge gives in the very first song (`look()`, called every frame). No graphics |
| `src/game/pace.ts` | Racing your best score: what a run without a slip would have earned after each note, scaled to your best score |
| `src/game/stamps.ts` | The stamp card, worked out from `songBests`. Nothing extra is saved |
| `src/game/review.ts` | Looks back at a run: accuracy per part, early or late, "so close", All Perfect |
| `src/game/chart.ts` | `ChartWriter`: song events to notes for 4 or 5 lanes, with a recipe per difficulty |
| `src/game/judge.ts` | `Judge`: timing, score, combo, holds and Smidge Power (`POWER`, `activate()`, `chargeAt()`). No graphics |
| `src/game/difficulty.ts` | Names, colours, timing windows, `charge` (the Smidge Power fill rate) and `strayCost` (the price of many stray presses) |
| `src/game/input.ts` | Keyboard to lanes and the Smidge Power key, with exact press times |
| `src/game/store.ts` | Small observable store and React hook |
| `src/scene/Stage.ts` | Renderer, camera (low at READY, rises into place, a small lift at a high combo), bloom, automatic sharpness reduction |
| `src/scene/highway.ts`, `drums.ts` | The road (a material and a border per place), notes, ribbons, pads and key tags, all instanced. `drums.ts` holds only shapes and paint: drums, the sign of each lane (`SIGNS`), ribbon, end cap, pad frame |
| `src/scene/backdrop.ts` | Loads a place in small steps, moves the roadside, singer stage and landmarks, and wakes the world up as the combo grows (`wake`, `party`) |
| `src/scene/places/` | (`people.ts`: bystanders with jobs, `party.ts`: the bunting.) One file per place: `market`, `forest`, `neon`, `toys`, `castle`, `sky`, `street`. `index.ts` says which style is played where, `place.ts` describes what a place is made of, `build.ts` turns boxes into one mesh, `kit.ts` holds shared props, `square.ts` is the square before the singer's stage |
| `src/scene/paint.ts` | The shaders for everything solid and for the ground, shared by all places, with one light and one fog |
| `src/scene/folk.ts`, `air.ts` | The people (they wave, clap, dance and gasp at a broken combo); fireflies, rain, birds, rising lanterns and fireworks |
| `src/scene/effects.ts` | `Sparks`: what a hit looks like (a mark on the pad per judgment, chips), paper poppers at combo milestones, and the ending of a song without a miss. One reused pool of bits |
| `src/scene/force.ts` | `FORCE`: how hard each style pushes lights, camera and sparks, 0 to 1 |
| `src/scene/aura.ts` | `Aura`: the glow, floating squares and ground ring around Smidge during Smidge Power |
| `src/scene/blocks.ts`, `view.ts` | Coloured-box geometry helper; the per-frame `View` type and lane sizes |
| `src/smidge/config.ts` | `MY_SMIDGE`: the one line to change for a custom character |
| `src/smidge/types.ts` | `Performer` interface and `Pose` |
| `src/smidge/outfits.ts` | `ITEMS`: every hat, color and accessory with its blocks, price or goal. **Never change or reuse an id**: purchases belong to them |
| `src/smidge/motion.ts` | `motion()`: idle, groove, dance moves and reactions, shared by all characters. `Settle` glides over sudden changes |
| `src/smidge/BlockSmidge.ts`, `ModelSmidge.ts`, `SpriteSmidge.ts` | Built-in block body, `.glb` loader, `.png` loader |
| `src/ui/App.tsx` | Chooses the screen, arrow-key navigation, Esc handling |
| `src/ui/Screens.tsx` | All menus, settings, customize, help, pause, results |
| `src/ui/Songs.tsx` | Song Select as a wheel of cards that never ends: covers, filters, order, previews, levels, difficulties, loading message |
| `src/ui/Card.tsx`, `card.css` | The stamp card screen (`Screen` `card`, opened from the Play screen) |
| `src/ui/Dress.tsx`, `dress.css` | The dressing room: paint, everything the player owns, kept looks, and the *Road* tab. It borrows the boxes of the shop |
| `src/ui/Shop.tsx`, `Coins.tsx` | The shop, whose pictures are drawn from the same blocks Smidge wears, each in a box in the color of its rarity; a number with a Smidget |
| `src/ui/Hud.tsx`, `hud.css` | Everything on the screen while playing: wooden score sign, song ticket, judgment, combo with its pennant, the ten lanterns of Smidge Power, tips, the words at the end |
| `src/ui/boards.css`, `shelves.tsx` | The own look of every menu (workbench, wardrobe, prize table, paper booklet, stall): colors are overridden per screen through the variables of `.place`. `Shelf`, `Town` and the shop's `Keeper` are drawn by code |
| `src/ui/PixelText.tsx`, `festival.css` | Pixel lettering; styling shared by all menus (`songs.css`, `shop.css`, `dress.css`, `card.css` belong to their screens) |
| `src/comfort.ts` | `calm.matches`: fewer movements, asked for in Windows or in VS Code. Always read it, never cache it |
| `src/ui/font.ts` | "Smidge", the game's own font. The letters are drawn in code and turned into a real font when the game starts, because the security policy allows no font files. Sharp only at 16, 24 and 32 pixels |
| `src/ui/covers.ts`, `scenes.ts`, `medal.ts`, `Picture.tsx` | Pixel pictures drawn by code: a 32 × 32 cover for every song and for Endless, the pictures on menu boxes and help cards, the ribbon for each grade; the component that shows them |
| `src/ui/Intro.tsx`, `MadeBy.tsx`, `count.ts` | The short intro, the "Developed by Nheopix" box, a number that counts up |
| `public/smidge/` | Where a custom character file goes |
| `public/songs/` | The two recordings as scripts holding base64 MP3 sound, and `LICENSE.txt` |
| `test/` | 364 tests: music, songs, classics, recordings, charts, levels, judging and Smidge Power, coins and the daily song, the shop, looking back at a run, the race against your best, the stamp card, outfits, movement, settings, grades, the font, the seven places, the road (nothing leaves its lane, notes stay readable on every road), random play |
| `robots/` | Programs that play the built game in a hidden Edge window: frame rate, random input, saves, endings, previews, hammering, Endless, five lanes, the stamp card, the restart key, the first song, pictures of every screen, and a run in a separate VS Code. See its README |
| `vite.config.ts` | Builds into `../media/festival` as a plain script |

---

## 3. Features already implemented

### Extension

- **Theme and icons**, with a test that checks text contrast is at least 4.5 to 1.
- **Cozy setup**: 20 settings applied on request, with backup, restore and recovery after interruption. It asks before touching settings the user chose.
- **Beginner Mode** (Now and Help only) and **Arcade Mode** (everything).
- **Now tab**: up to three suggestions, project type and file count, Claude's activity, token use and limits, six most recent file changes, how to run the project, and explained errors.
- **Play Project**: opens a web page, runs a Node or Python project in its own terminal, or starts the extension debugger. Local preview addresses are detected from terminal output. Disabled in untrusted folders.
- **Talk to Claude**: puts a prepared message in the Claude Code chat box. It never sends it.
- **Quests and bosses**: small, medium and big quests give 25, 50 and 100 XP; a boss gives 150. "Give me 3 quests" fits the project type and never repeats.
- **Passive XP**: 1 XP per 2 minutes of work, and 1 XP per bonk at most once every 2 minutes. The repeating bonk needs a visible mascot. A file edit by Claude counts as a bonk even when the panel is hidden; this is intended.
- **Levels**: level `L` starts at `50 × L × (L − 1)` XP and needs `100 × L` more. 11 achievements and 10 titles.
- **Mascot**: idle, thinking and waiting moods, plus bonk, success, error and level-up reactions. Respects the animation setting and reduced motion.
- **Claude link** (Windows only) through seven hook events: `UserPromptSubmit`, `PreToolUse` (Edit, Write, NotebookEdit), `PostToolUseFailure`, `Notification`, `Stop`, `StopFailure`, `Interrupt`.
- **Minutes of work per day** are saved, and the state holds `week` with the last seven days and the streak (`weekOf()` in `save.js`). **No panel shows it since v1.14.1.** Each work XP adds 2 minutes to today, by the clock of the computer. A day without work so far does not end the streak. Bonks don't count.
- **Bottom bar**: the smidge button shows the level, the Claude button shows *Claude is working* or *Claude needs you*.
- **First steps**: a VS Code walkthrough with six steps (`contributes.walkthroughs`), also through the command *Show the First Steps*.
- **Clicking Smidge** makes him react. It gives no XP and sends nothing to the extension, on purpose: rewards must not come from spamming.
- **Theme Studio** (v1.16.0, big version v1.19.0, command `cursedArcade.themeStudio`): own wide tab with five parts: Themes, Panels (56 colors), VS Code (177 colors, 12 of them in the simple view), Smidge (11 looks, 13 colors, 2 patterns) and Files. Nine ready themes, up to 30 own ones, undo and redo, contrast hints. The preview never touches the real VS Code. *Use this theme* and *Apply to VS Code* ask first and can be taken back. The dashboard tab **Themes** has the short version. The game is never changed.
- **Agent Hub** (v1.18.0, command `cursedArcade.agentHub`): finds nine AI tools and your own ones, opens them in real terminals, and has a quick chat for Codex, Claude Code, Copilot and Antigravity. Codex runs with `--sandbox read-only`, Claude with `--permission-mode manual`, Antigravity with `--mode default`. Only Claude Code was tried with the real tool (30 December 2026, one question). Copilot was started for real but was not signed in, so its answers are still read after the description of other programs.
- **Festival Focus Mode** (v1.17.0, commands `cursedArcade.focusOn`, `focusOff`, `fullScreen`): puts away the side bars and the panel, makes the game's editor group big, and puts back exactly what was open. Buttons in the title of the game's tab, in the game's menu, pause screen and *Settings > Looks* (only inside VS Code).
- **Smidge Festival card**: Play, Change keys, Open in browser, plus current keys, the Smidge Power key, best scores, Smidgets and the daily streak.

### Game

- **Song Select**: 48 songs. Pick a song and a level, play to the real ending, get a grade (S from 95%, A 90%, B 80%, C 70%, D below), and keep a best score, combo and full-combo mark per song and level. Stopping early saves nothing, except once only the last chord is left. Resting on a song plays its chorus.
  - 39 originals from 116 to 202 BPM, 17 of them at 150 or faster. Their tunes are written by the game and copy no existing game.
  - 7 classics: Canon in D: Overdrive, William Tell Gallop, Fifth Symphony, Turkish March, In the Hall of the Mountain King (it speeds up from 126 to 168 BPM), Für Elise, Can-Can.
  - 2 recordings (Monkeys Spinning Monkeys, Pixelland) by Kevin MacLeod under CC BY 4.0. The song list and the Credits screen must keep naming him, the licence and the changes.
- **Song levels**: every song shows a number from 1 to 12 for the chosen difficulty. Only Expert goes above 10. It comes from the notes per second, on average (60%) and in the busiest 8 seconds (40%).
- **Smidgets** (called Smidge Coins until v1.8.0): play money, never real money. A finished song pays `level × 14 + 6, 12, 20 or 30` (by difficulty) times the accuracy. S adds 50% of that base, A 30%, B 15%, a full combo 30%. A picked song that was stopped early pays nothing. Endless pays 6, 12, 20 or 30 times the accuracy for each song cleared.
- **Daily rotating shop**: 13 hats, 11 colours and 11 accessories exist, and 8 are for sale each day: 2 featured (price above 250) and 6 regular. Everybody sees the same ones, and nothing is for sale two days in a row. It changes at 00:00 UTC, which is 8:00 AM for the owner; a countdown shows when. Tabs: *Today* and *Everything*, which says when an item comes back; *My closet* leads to the dressing room. Rarity comes from the price: Common up to 100, Rare up to 250, Epic up to 400, Legendary above. Everything bought before is kept. Resting on an item shows it on Smidge. The first press asks, the second buys. Six things cannot be bought and are worked out from the best results: Crown (S on 5 songs), Solid gold (S on 15), Galaxy (S on a level 8 song), Combo medal (one full combo), Halo (full combo on 5 songs), Hot streak (7 daily songs in a row). Outfits only fit the block Smidge.
- **Dressing room** (v1.13.0, main menu, *Customize*): shows what the player owns, one tab each for color, hat, face and body, so everything can be combined. **Paint** is free and can be any color. It is `outfit.paint`, a hex color beside the four item ids; `skinOf()` in `outfits.ts` puts it below the pattern of the chosen skin and keeps it from getting so dark or so bright that the face disappears. Choosing a color in the shop removes the paint. *My looks* keeps up to six outfits in `settings.looks`. *Surprise me* mixes the player's own things. Dragging Smidge turns him (`Stage.twist`). `Game.dressUp()` never puts on something that is not owned. Below it, *Not yours yet* (v1.14.0) shows the rest in the shade: he tries it on while you rest on it, and pressing something that is in the shop today opens the shop.
- **Daily song**: chosen from the date alone, so it is the same for everybody. All 46 songs without recordings come by before one repeats. The first finish of the day with at least 40% accuracy pays `40 + 10 × streak` extra, up to 140. The streak ends after a whole missed day. It uses the computer's own date. Adding songs changes the order, so everybody then needs the new version.
- **Endless in 21 styles.** Every style plays before any repeats, and none plays twice in a row. Neighbouring songs differ in title, chords and hook rhythm. Options: a vibe (groovy, mixed, wild) and Speed climb, where each song is a little faster. A short recap appears after each song.
- **No song is shorter than 1:30** (owner's wish). Endless songs last at least about 1:35, picked songs between 2:03 and 2:25. Nothing is slower than 115 BPM.
- **Seven places.** Every style is played in its own place: night market (piano house, disco, dance), mushroom forest (tavern stomp), rainy neon city (synthwave, electronic, drum and bass, drift), toy town (block nostalgia, chiptune, retro), dragon castle (boss, hardcore, glitch), mountain village above the clouds (`sky`: future bass, eurodance, festival, skyline, trance) and back street (rock, punk). A place is quiet at first. As the combo grows, lights go on, people come out, wave and dance, lanterns rise, and a landmark such as the big wheel or the dragon wakes up. A broken combo makes the crowd gasp. In Endless the place changes between songs. Each place has **10 stretches of roadside** (v1.13.0), each with its own scene, in an order where left and right never show the same one at once (`ORDER` and `which()` in `backdrop.ts`). **Nothing may float** (owner's wish): `ground.test.ts` follows every box down to the ground.
- **Song ticket and pause box.** While playing, a panel at the top right shows cover, title, difficulty, the grade you would get now, and accuracy. Pause shows the cover, the time played and boxes for Resume, Restart, Settings, Songs and Main menu.
- **Intro**: a dark arcade where blocks build the "Developed by Nheopix" box, with its own jingle. Any key skips it.
- **Song shapes.** Every Endless song is 48 bars, or more when it is fast, in an order of intro, verse, build, chorus, break, breakdown and climax. Each ends with a build, an 8-bar climax and a 4-bar goodbye that leads into the next song's tempo and key.
- **Four difficulties**, each with its own note rules and patterns:

| | Perfect / Great / Good (ms) | Notes per second | Doubles |
| --- | --- | --- | --- |
| Easy | 70 / 120 / 170 | about 1.4 | about 3% |
| Normal | 55 / 100 / 145 | about 2.9 | about 6% |
| Hard | 45 / 80 / 120 | about 4.6 | about 10% |
| Expert | 32 / 60 / 90 | about 7.8 | about 34% |

  The density figures are averages over the 46 songs without recordings, measured for v1.5.0. From about 168 BPM, Hard and Expert get calmer bars and fewer doubles, and no lane comes more than three times in a row faster than 0.2 s apart.
- **Expert is a clear step above Hard** (v1.4.0): more off-beat sounds, stairs, rolls, trills, short jacks, doubles on accents and rare triples on the biggest ones. `warmUp` makes each chorus harder than the one before, and longer rests follow the bursts. Timing windows and points did not change. Easy, Normal and Hard charts are exactly those of v1.3.1 (compared for all songs and six Endless seeds).
- **Optional fifth lane** (*Settings*, off by default): a lane on the far right, on `L` unless changed. Charts are written for five lanes, with the same rhythm and their own shapes; the new lane gets 17 to 20% of the notes. Results are stored under `<songId>-5` and `endless-5`, never mixed with four-lane records, and goals count a song once. A song marked `fourLanes: true` would play with four lanes and say so; none needs it now.
- **Results that explain the run**: a bar per part of the song, how many presses were early or late, and one "So close!" line such as how much accuracy was missing for the next grade. **All Perfect** is an award above Full combo. During a song, a small sign shows while either is still possible.
- **Race against your best** (v1.12.0): the song ticket shows how far you are ahead or behind. Only the final score of a best run is saved, not its course, so `paceOf()` assumes it earned points in the same rhythm as a run without a slip and without Smidge Power. It is therefore a fair guide and not a recording. In Endless the line counts down to the best score. Passing the best shows a ribbon and from then on the real lead.
- **Smidge teaches the first song** (v1.13.0): while a save has no best score at all, each run gets a `Coach`. It shows one tip at a time in a speech bubble (`Hud.tip`, `.says`): the key of the next note until three are hit, then long notes, doubles, Smidge Power and extra presses, each when it first matters. A tip ends when the player has done it, or after four tries. Nothing is stored for this. New players also start on Easy in Song Select.
- **Hold R to restart** (v1.13.0): 0.45 seconds, only in a picked song while playing or counting down (`Game.canRetry`, `Retry` in `Hud.tsx`). It is off when R is one of the player's own keys, in Endless, and once the last note is judged, so nobody loses a finished run.
- **Judgment, combo and Smidge Power stand beside the road** (v1.13.0, lanterns since v1.15.0), right-aligned to its left edge (`--edge` in `hud.css`). In windows narrower than 700 px or taller than 6:5 there is no room, so they go under the score. The judgment is loud only when it changes or for a Miss, and points show only during Smidge Power, so that ordinary hits stay quiet.
- **Festival drums** (v1.15.0, the owner's choice): a note is a drum in the color of its lane with a sign of its own (star, spark, moon, wave, sun), so lanes differ without color too. Long notes are woven ribbons with a real end; doubles are tied by a rope; missed drums turn grey. The held drum stays on its pad.
- **Big moments in four steps**: note, Perfect, combo milestone (`MILESTONE` in `Game.ts`: a pennant at the combo, poppers beside the road), and a song without a miss (`Hud.finale`, `Stage.finale()`: a drum roll down the road, words, gold paper; for All Perfect in Runner mode also a star built from stones out of the lanes).
- **The drums reach the world** (v1.15.0): `kick` and `snare` of the music are in `View`; lamps, bunting, crowd and camera answer them, as strongly as `FORCE` allows for the style.
- **`phew`** (v1.15.0): after more than three seconds of a dense passage without a miss, Smidge looks round, wipes his forehead and raises a fist, at most every 20 seconds.
- **VS Code's own wishes count** (v1.15.0): *Reduce Motion* and the high contrast themes work in the game too.
- **Stamp card** (v1.12.0): all songs as covers on one sheet of paper, one sheet per difficulty. A finished song carries its grade, a full combo is gold. Pressing a cover opens it in the song list. The first finish of a song says "New stamp" in the results instead of "New best!".
- **Song order**: usual, easiest first, or not finished first.
- **Scoring**: Perfect 100, Great 75, Good 50. The multiplier rises every 10 notes to ×4. Holds pay 120 points a second before the multiplier. Releasing a hold early only stops the pay.
- **No spamming** (owner's wish): on every difficulty, a press with no note near breaks the combo. `accuracyOf()` in `judge.ts` also lowers the accuracy for many stray presses: the first 5, plus 1 per 5 notes, are free, and each one after that counts as half a missed note (0.8 on Expert, whose many notes would otherwise make hammering pay). Not counted: presses before the first note, up to 0.1 s after a note was missed, and taking a dropped long note back up.
- **Smidge Power**: a meter from 0 to 100% that doubles all points while active, so `points = base × combo multiplier × 2`. A Perfect at ×4 is 800.
  - It fills by 2% for a Perfect, 1.5% for a Great and 1% for a Good or a finished hold, times the level's `charge` (Easy 1, Normal 0.6, Hard 0.35, Expert 0.24). A miss adds nothing and takes nothing.
  - From 50% it can be started with Space. A full meter lasts 15 seconds and half lasts 7.5. It does not fill while active.
  - Pause, a hidden tab and the countdown freeze it. A new run or Restart empties it.
  - Results show how often it was used and the extra points. This is not saved.
- **Living Smidge**: breathing, blinking, looking around and small gestures; 10 basic and 8 bolder dance moves plus 6 for Smidge Power; different reactions to Perfect, Great, Good and Miss; bolder dancing as the combo grows.
- **No failing.** A run ends from Pause, then Main menu, which shows results. Best scores are also saved on pause and restart.
- **Melody ducking**: the tune gets quieter after a miss and returns on the next hit.
- **Runner mode** (Smidge runs beside the road) and **Singer mode** (Smidge sings on a stage, with the mouth following the melody).
- **Settings**: the lane keys and the Smidge Power key, the fifth lane with its key and colour, note speed, music and effects volume, timing offset from −250 to +250 ms, note and road colours, visual effects level, Smidge Power glow (off, soft, full), Smidge moves (gentle, normal, big), character mode.
- **Timing help**: results show the average early or late amount and offer a one-click correction. The **tap test** (Settings, Playing) does it before the first song: 4 ticks to listen, 16 to press along with, the middle press is the answer. It needs 10 presses that agree with each other.
- **Save file** (Settings, Save file; not while a song is paused): one JSON file `{smidgeFestival: 1, settings, bests, songBests, purse}` with all progress of the game, for another computer or between the browser copy and VS Code. Loading takes the settings from the file and the best of both for everything else: each number of a result, the most earned, every bought item, the newest daily streak. Loading twice changes nothing. Files over 200,000 characters or without the mark are refused. XP and quests of the arcade are not in it.
- **Count-in**: the title, READY, GO! and four drumsticks in the speed of the song.
- **Pause** freezes music and notes together and resumes after a 3-2-1. Losing focus or hiding the tab pauses automatically.
- **Custom character** from a `.glb` or `.png`, with the block Smidge as fallback.

---

## 4. Features currently being developed

**Being built since 2026-12-30, in tested pieces on `main`:**

1. **The big Theme Studio** is finished in 1.19.0. Open: a screen reader was not tried.
2. **The Agent Hub** is finished in 1.18.0. Open: a real answer from Copilot, Codex and Antigravity, so that `tried` can become true in `providers.js`.
3. **Getting ready for other people** (1.20.0): the check on GitHub, the changelog, the check-up list and the fixes for other computers are done. Still to come: a try with VS Code 1.100, real pictures in the README, a last look at security and accessibility. Nothing is published. The licence and the publisher name are the owner's decision.

How `src/workbench.js` keeps settings safe: it writes only into the block of one theme inside `workbench.colorCustomizations`, always starts from the value of one place (`inspect()`, never the mixed `get()`), saves a backup and a readable copy before the first write, and `restore()` gives back only what still equals our value. `apply()` takes only plans that `planApply()` made. It also knows `setup.js`, which can change the theme too: both can be taken back in any order. VS Code itself drops comments inside that one setting when an add-on writes it, so the question before Apply has to say so. `test/data/vscode-colors.json` is the list of official color ids; every id we use must be in it.

The owner gave a standing order on 2026-12-28: keep improving the game (looks first), test, commit and push each piece. Finished from that list: the save file, the browser robots, a new Endless screen, the tap test, the race against your best, the stamp card, the poster on the dashboard, the dressing room, the rebuilt worlds the new companion, and the visual overhaul of v1.15.0.

**Not now: publishing the extension.** The owner said on 2026-12-28 that it is too unpolished to publish as a plugin and that they still want to do a lot in the game. Do not prepare a store listing until they ask.

### Later, only as an idea: online features

The owner mentioned profiles, leaderboards, a website and friends for some later day and asked for **no backend now**. A sensible order, when they ask for it:

1. **A website with the browser build**, read-only and without accounts. The game already runs from one folder.
2. **Sharing without a server**: a result as a picture or a short code that a friend can paste to race against (`paceOf()` already races against a number).
3. **Accounts** only when there is something to keep online. Use a ready-made login, store no passwords. The save file format (`backup.ts`) with its "best of both" rule is the merge rule to reuse.
4. **Leaderboards** last: scores are worked out on the player's computer and can be faked. They need the song's seed, the key presses and a server that replays them through `Judge`, which has no graphics and can run in Node.

The security policy of the webview blocks all network requests today. That is a promise to the player, so opening it needs the owner's clear yes.

### Still open: the owner's verdict

**The new look of v1.15.0 has no verdict yet.** Ask how the drums read at speed, whether the ribbons flicker, and which place they like least, before changing its style again.

Only the owner can say whether the songs sound good, the notes on the recordings feel right, Smidge Power feels fun, Expert is fair, and Smidgets come in at a nice speed. The whole music system was rebuilt for v1.5.0 without anybody hearing it. All of that was judged by measurement only. Do not assume that the ideas in section 8 were approved.

---

## 5. Known bugs and unresolved issues

Mark entries **Confirmed** (reproduced) or **From code** (found by reading only).

### Bugs

No confirmed bug is open. Everything found in the 2026-12-28 review was fixed in v1.4.2, and the missing bonks in v1.4.3 (section 6).

### Limitations

- **Claude reactions work only on Windows**, because the hook is a PowerShell script. macOS and Linux are untested overall.
- **Remote folders** (WSL, SSH, containers) are not recognised. Only `file:` folders count.
- **Multi-folder workspaces**: only the first folder is treated as the project.
- **Quests belong to a folder path.** Moving or renaming the project hides its quests and bosses.
- **Uninstalling without disconnecting** leaves the hooks in Claude Code's settings. The README warns about this; nothing cleans up automatically.
- **If the graphics card resets during a song**, the picture goes black and then returns by itself (tested), but the song keeps playing, so notes are missed meanwhile.
- **Two open games do not update each other live.** Records merge safely when saved, but settings follow whichever window saved last, and a game shows records from other windows only after reopening.
- **The shop trusts the computer's date.** Changing the clock shows another day's shop. Only an online server could prevent that, and the game stays offline.
- **Two separate VS Code windows can't lock each other.** Saves inside one window run one after another, but two windows that save in the same instant could still overwrite one another. From code.
- **Expert records from before v1.4.0 are kept**, although they were set on easier charts.
- **Scores, Smidgets and settings are not in Git.** They live in VS Code's storage and in the browser, so they do not move to a new computer by themselves.
- **The daily song changed** for everybody with v1.5.0, because the song list changed.
- **Settings backups accumulate** beside Claude Code's `settings.json` and may contain private values. They are never removed.
- **Token and limit figures depend on unofficial Claude Code files.** A Claude Code update could blank the card. The code is written to show nothing in that case.
- **Terminal errors** need VS Code's shell integration, which some terminals lack.
- **Best scores reward long runs.** This is about Endless: songs never end and nobody can fail, so score grows with time. Picked songs have their own bests. Accuracy and combo are saved with the best-scoring run only.
- **Custom `.glb` characters** get all whole-body movement, but no arm, leg or face movement of their own unless the file has animations. This was tested with an exported block Smidge, not with an artist's rigged model.
- **Changing the timing offset while paused during Smidge Power** shifts what is left of it by the same amount, at most half a second. From code.
- **Notes on the recordings** come from sound analysis, so they fit slightly less exactly than in songs the game writes.
- **The full file for friends** is larger (see `tools/share-game.js`; about 7 MB), which may be too much for some chat apps.
- **Both decoded recordings** can be in memory at once, about 50 MB each.
- **Custom models** compressed with Draco or Meshopt will not load, because no decoder is set up. They fall back to the block Smidge.
- **Open in browser** may not load a custom character, because browsers restrict files opened from a folder.

- **Focus Mode after closing VS Code**: if VS Code itself is closed while Focus Mode is on, the bars probably stay closed at the next start, because nothing is remembered. From code.
- **Focus Mode and the bottom panel**: if the game tab is closed in the very moment the panel closes, or the panel reacts slower than about half a second, it stays closed afterwards. From code.

### Gaps in testing and upkeep

- **Test leftovers fill the disk.** Pictures, trial builds and throwaway VS Code profiles from one long session had grown to 2.2 GB in the temp folder, and the owner's drive has little free space. They were cleared on 2026-12-30. Delete your own at the end of a piece of work. Look for folder links to `node_modules` inside first, because a recursive delete may follow them. Sizes that are normal: installed extension 8 MB, `.git` 31 MB, `node_modules` 237 MB (needed only for building).
- **The two PNG picture sheets** (`smidge-bonk.png`, `smidge-chill.png`) still show the old orange Smidge. The GIFs are new.
- **The robots need Windows, Microsoft Edge and a graphics card**, and take about 6 minutes. They do not run on GitHub. The sound measurements (loudness, stereo width) are still not in the repository.
- **No automated checks run on GitHub**, and there is no linter or type check for the extension's JavaScript.
- **Nothing detects an outdated game build.** A test checks that the files exist, not that they match the source. Always run both builds in order after a game change.
- **Licensing is incomplete.** `package.json` says MIT but there is no `LICENSE` file for the owner's own code. That is the owner's decision. The build writes the licences of the bundled libraries to `media/festival/LICENSES.txt`.
- **Tested on one computer**: Windows 10, VS Code 1.151.1, RTX 2060 SUPER, 144 Hz. The declared minimum, VS Code 1.100.0, was tried on 2026-12-30 with the official zip from Microsoft: all 425 extension tests on its Node 20.19, and all four parts of the robot `arcade.cjs` (1.19.0). It prints "ResizeObserver loop" now and then, which is harmless.

---

## 6. Recent changes

Git history begins on 2026-12-27 with v1.3.0, so earlier work is not recorded there.

| Commit | Version | What changed |
| --- | --- | --- |
| Commit titled "Release smidge.vscode 1.19.0" and the commits before it | 1.19.0 | The big Theme Studio, and fixes for other computers (details below) |
| Commit titled "Release smidge.vscode 1.18.0" and the commits before it | 1.18.0 | Agent Hub (details below) |
| Commit titled "Release smidge.vscode 1.17.1" and the commits before it | 1.17.1 | Groundwork for the big Theme Studio, nothing new to see (details below) |
| Commit titled "Release smidge.vscode 1.17.0" and the commits before it | 1.17.0 | Festival Focus Mode, and Smidge Festival 2.1.0 with layouts for small windows (details below) |
| Commit titled "Release smidge.vscode 1.16.1" and the commits before it | 1.16.1 | The product is called smidge.vscode, and Smidge is dark blue (see section 7) |
| Commit titled "Release Cursed Arcade 1.16.0" and the commits before it | 1.16.0 | Theme Studio (details below) |
| Commit titled "Release Cursed Arcade 1.15.0" and the commits before it | 1.15.0 | Smidge Festival 2.0.0: visual overhaul of road, notes, hits, places, display, menus (details below) |
| Commit titled "Release Cursed Arcade 1.14.2" and the commits before it | 1.14.2 | Smidge Festival 1.10.1: two layout fixes for narrow windows (details below) |
| Commit titled "Release Cursed Arcade 1.14.1" and the commits before it | 1.14.1 | The earlier dashboard, theme and file icons are back; the new companion stays (details below) |
| Commit titled "Release Cursed Arcade 1.14.0" and the commits before it | 1.14.0 | The panels, theme and icons in the style of the game; week chart, bottom bar, first-steps guide; Smidge Festival 1.10.0 (details below) |
| Commit titled "Release Cursed Arcade 1.13.0" and the commits before it | 1.13.0 | Smidge Festival 1.9.0: dressing room with free paint, rebuilt worlds, lessons for the first song, notice about newer versions (details below) |
| Commit titled "Release Cursed Arcade 1.12.0" and the commits before it | 1.12.0 | Smidge Festival 1.8.0: race against your best score, stamp card, poster on the dashboard (details below) |
| Commit titled "Release Cursed Arcade 1.11.0" and the commits before it | 1.11.0 | Smidge Festival 1.7.0: setlist for Endless, count-in before a song, licences of the libraries (details below) |
| Commit titled "Release Cursed Arcade 1.10.0" and the commits before it | 1.10.0 | Smidge Festival 1.6.0: save file, tap test, new Endless screen (details below) |
| Commit titled "Release Cursed Arcade 1.9.0" and the commits before it | 1.9.0 | Smidge Festival 1.5.0: a new look for everything, seven places, own font, new music (details below) |
| Commit titled "Release Cursed Arcade 1.8.0" | 1.8.0 | Smidge Festival 1.4.0: daily rotating shop, harder Expert, optional fifth lane, results that explain the run (details below) |
| Commit titled "Release Cursed Arcade 1.7.1" | 1.7.1 | Stray key presses break the combo on every difficulty (details below) |
| `c4c0166` | 1.7.0 | Smidge Festival 1.3.0: song levels, Smidge Coins, a shop with outfits, and the daily song (details below) |
| `dc39b60` | 1.6.0 | Smidge Festival 1.2.0: Song Select with 44 songs, famous songs, fast styles, grades, Endless options (details below) |
| `fb50307` | 1.5.0 | Smidge Festival 1.1.0: 13 music styles, a livelier Smidge, Smidge Power, new settings |
| Commit titled "Fix missing bonks..." | 1.4.3 | Fix for missing bonks. Never released on its own |
| Commit titled "Fix save, score and dashboard bugs..." | 1.4.2 | Bug-fix release, and this file |
| `f62e075` | 1.4.1 | Bug-fix release for the game |
| `f247596` | 1.4.0 | Finished the game and connected it to the dashboard: `src/festival.js`, the card, and the build into `media/festival` |
| `623303a` | 1.3.0 | Added `.gitignore` and the unfinished game source |
| `557845a` | 1.3.0 | First upload of the extension |

Changed in 1.19.0 (the game plays the same; only the licence of Earcut was added to its `LICENSES.txt`):

- **Theme Studio**, see sections 1 to 4. The nine themes are real VS Code themes in `package.json`, because the colors of code words come from the theme that is on. Your own changes go into `workbench.colorCustomizations`, only into the block of one theme.
- **Claude Code's settings** are written beside the old file and then take its place in one step (`writeSafely()` in `src/claude.js`). Links, read-only files and files of another user are handled. Of the backups, the first one and the newest five stay.
- **Other computers:** `python3` and `py`, tips that work without Claude Code, a plain page when the folder for the saves can't be made.
- **Checks:** `node tools/verify.mjs` does everything in about 90 seconds. GitHub runs the same on every push (`.github/workflows/check.yml`).
- **Line ends:** GitHub's Windows checks out files with CRLF. A test that compares texts must allow both.

Checked: `node tools/verify.mjs`: 425 of 425 extension tests, 364 of 364 game tests, type check, build and a look into the package. The robot `arcade.cjs` in a real VS Code 1.151.1, all four parts, 145 checks: among them a ready theme from the dashboard and an own one from Theme Studio, each with Cancel, everywhere, the real window, a restart and the way back. Keyboard, names for screen readers, contrast and sizes from 260 to 1600 px in a hidden browser. Not checked: a real screen reader, VS Code 1.100, macOS, Linux, two windows changing colors at the same moment.

**Robot rule:** start `robots/vscode.ps1` with the real Node in the PATH. The pretend AI tool needs it. Without it the hub shows the real tools of the computer; since 1.19.0 the robot stops then, before it presses anything. `OTHER_CODE` lets it use another unpacked VS Code.

Changed in 1.18.0 (game unchanged):

- **Agent Hub**, see sections 1 to 3. One new card in the Now tab, one new command.
- **Never start `process.execPath` in tests.** `tools/build.ps1` runs the tests with the Node inside VS Code. `run.js` takes `ELECTRON_RUN_AS_NODE` away from every program it starts, so there `process.execPath` opens real VS Code windows. `test/agents.js` looks for the real Node and skips its tests without one.
- Stop can't reach a program that a tool started and left behind after it ended by itself. The page says so.

Checked: 243 of 243 extension tests, with the real Node and with the one inside VS Code. The robot `arcade.cjs` in a real VS Code 1.151.1, all four parts (`theme`, `name`, `focus`, `hub`), the hub with a pretend Codex. One real question to Claude Code through the real hub code. Not checked: real answers from Codex, Copilot and Antigravity, VS Code 1.100, macOS, Linux, a screen reader.

Changed in 1.17.1 (game unchanged):

- `src/workbench.js` is in the package, but nothing calls it yet (see section 4). The panels, commands and settings are the same as in 1.17.0.
- Checked: 156 of 156 extension tests. Not tried in a real VS Code, because there is no button for it yet.

Changed in 1.17.0 (game 2.1.0):

- **Festival Focus Mode.** VS Code does not tell add-ons which bars are open. So `focus.js` asks the game for its size (`festival-measure`, answered with `festival-size`) before and after closing each bar, and also reads the sizes of the editor groups. What grew was open. The tab is never built again, so a song, its score and the sound go on. Zen Mode is not used on purpose: it also changes full screen, and `Esc` twice leaves it, while `Esc` is pause in the game.
- Losing the keyboard still pauses the game. That is why it waits after a click on a VS Code button, and *Resume* goes on at the same place.
- **Small windows**: Song Select, the menu, the display and the results were fixed between 640×480 and 1920×1080. *Play* is always in sight, the marked song stays in the middle when the window changes, and the camera steps back in narrow windows.
- Charts, points, timing, prices, ids and saves did not change.
- Tests: `test/focus.js` (47), and the part `focus` in `robots/arcade.cjs`.

Checked: 112 of 112 extension tests, 364 of 364 game tests, the type check, and a clean build that equals the packed files. In a real VS Code 1.151.1 the robot `arcade.cjs` passed with all three parts (`theme`, `name`, `focus`): 64 checks, among them ten times in and out during a song and closing the tab in Focus Mode. All hidden game robots passed too, `preview` three times. Not checked: VS Code 1.100, macOS, Linux, a screen reader.

About the robot: while a song plays, the command box of VS Code can open late. `command()` in `vscode-driver.cjs` looks at the box now and tries again, instead of waiting a fixed time. Run the parts in their normal order: after `focus`, VS Code can bring an old file back at the next start, and then the Lobby stays closed on purpose.

`smidge-social-preview.png` (1280 × 640) is the picture for GitHub's *Social preview*. The owner uploads it by hand in the settings of the repository. Smidge is orange there on purpose, only in this picture.

Changed in 1.16.0 (game unchanged):

- **Theme Studio.** The fixed colors in `arcade.css`, `look.css` and `companion.css` became variables with exactly the old values, and variables that did two jobs were split. 16 pictures of the panels before and after are the same pixel for pixel, apart from the new card *Make it yours* in the Now tab and one Help entry.
- `smidge-festival/robots/arcade.cjs` is a new robot for the parts around the game, in a separate VS Code: `robots\vscode.ps1 arcade.cjs theme`. The part `name` checks the new product name and that the old color theme setting still works.
- The extension tests now remove their practice folders. They had left more than 4,500 of them (1.1 GB) in the temp folder.

Checked: 65 of 65 extension tests. The robot passed all 31 checks in a real, separate VS Code 1.151.1: live preview, saving, colors after a restart, reset, game data and `settings.json` unchanged. All six palettes pass the contrast pairs (4.5 to 1 for words, 3 to 1 for controls). Not checked: a screen reader, two windows at once, VS Code 1.100.

Changed in 1.15.0 (game 2.0.0):

The owner asked for a visual overhaul: the game should look handmade instead of generated, gameplay first. The direction is "a night market built by hand": wood, paper, cloth, paint and lantern light. **Light is a reward**: nothing glows by itself, only pads being hit, held ribbons, lanterns and Smidge Power. Note timing, charts, points, prices, ids, saves and settings did not change.

- **Road and hits**: drums, ribbons, wooden pads that really dip, a road material and border per place, marks per judgment that stay inside their lane, a new ending for songs without a miss.
- **World**: each of the seven places has its own light, sky, haze and neutral colors, where purple used to be everywhere. Things keep time with the drums (`paint.ts`, `air.ts`): signs, mill wheels, wind-up keys, flames, steam. Bystanders have jobs (`places/people.ts`). At combo 25 light runs along the lamps, at 50 bunting unfolds (`places/party.ts`), at every 100 there are fireworks. `world.test.ts` limits lamps to three gentle rises a second.
- **Display**: a wooden score sign, ten lanterns for Smidge Power beside the road, a pennant for combo milestones instead of a big box, quieter ordinary hits.
- **Menus**: every screen has its own material, a shopkeeper who reacts, a prize table in the results. Shop logic is untouched.
- **Smidge**: his steps carry weight, and he looks round after a hard passage.
- **Fixed on the way**: with reduced motion the 3-2-1, GO! and the ending words vanished at once; the arrow keys on the road were hard to tell apart; the shop tabs slid under the Smidgets counter at 480 px.

Checked: type check clean, 364 of 364 game tests, 35 of 35 extension tests. All 21 browser robot runs passed at the first try on the final build, one at a time. The run in a real, separate VS Code (`robots/vscode.ps1`) passed all 17 checks. The speed robot measured 143.4 frames a second before and 143.6 after for the road, 143.1 with the places; the 144 Hz screen caps this, so it shows no visible slowdown rather than no extra cost. Looked at in pictures: all seven places in both modes with four and five lanes, menus at 480 to 1920 px, all endings, reduced motion, high contrast, low effects, note speed 1 and 10, black notes, a white road, arrow keys and long key names.

Known and small: at 480 by 640 px the combo pennant can touch the title cloth for a moment. When Endless changes to a bright place, the haze is quite light for a moment. Not checked: a screen reader, a slower computer, and by anybody's eyes in motion (flicker of ribbons at high note speed). The owner has not given a verdict on the new look yet.

Changed in 1.14.2 (game 1.10.1):

Two fixes for windows up to 860 px wide, the usual size of the game in a VS Code tab with side panels open. In the shop the countdown stands on two short lines, so the Smidgets counter no longer covers it (`shop.css`). In Customize the "Developed by Nheopix" box is hidden, as in the shop, so it no longer covers the note (`festival.css`). Only styles changed.

Checked: type check clean, 335 of 335 game tests, 35 of 35 extension tests. The overlap check at nine window sizes from 640 to 1100 px found nothing in the shop and in Customize any more. All 21 browser robot runs pass. Two of them (`again`, `endless recap`) failed at first while other browsers were running on the same computer: one ran out of time, the other read its message seven seconds late. Both passed when run again alone. Not checked again in a real VS Code window, because only two style files changed.

Changed in 1.14.1:

The owner tried 1.14.0 and said the earlier style was better, except for the companion and his animation, which they like. So `dashboard.js`, `arcade.css`, the theme, the file icons and `tools/build-icons.js` are exactly those of 1.13.0 again. Kept from 1.14.0: the companion panel, the new drawing and moves of Smidge (also in the Lobby), the bottom bar and the first-steps guide. The other design is in commit `cddeebb`. **Do not restyle the dashboard again without showing the owner a picture first.**

Checks of 1.14.1: 35 of 35 extension tests. The full run in a real, separate VS Code (`robots/vscode.ps1`) passed all 17 checks: opening the game, buying, the closet, four and five lanes, closing and reopening the tab, saving and loading a file. In the same kind of window the Lobby, the bottom bar and the first-steps guide were looked at. The game did not change since 1.14.0, so its 335 tests and 21 robot runs were not repeated.

That VS Code run was skipped for 1.13.0 and 1.14.0 and needed repairs in the robot first: it gave up on the Lobby too early, and it pressed the Backpack tile when it looked for *Back*. In one earlier run a click on a shop item also got lost. The robot then clicked without moving the mouse first; since it moves the mouse, buying worked, and it also worked 6 of 6 times in a browser of the same size. The exact cause was not found, so look at it again if the owner reports a lost click.

**Not checked:** the companion panel inside a real VS Code (only in a hidden browser), a screen reader, the light high-contrast theme, and the frame rate without another game running.

Changed in 1.14.0 (game 1.10.0), points 1 and 2 partly undone in 1.14.1:

1. The owner found the panels generic ("AI slop") and asked to improve them, not to redesign them fully. So the tabs, card titles and functions stayed; colours, letters, pictures and order of importance changed. The first next step is the one gold box; when Claude waits for the user, that card is red and, in one column, on top. Keep to the rules at the head of `look.css`.
2. Smidge's forest scene, the file icons and the colour theme were redrawn or calmed. Same subjects, same 240 theme keys. The GIFs still show the old drawing; `tools/make-gifs.js` works with the new one.
3. New, inspired by other extensions: week chart and streak, talking bottom bar, first-steps guide, Smidge reacting to the mouse (section 3).
4. Game: the menus open in the place of today's daily song (`Game.home`, until the first song or preview). In Singer mode the front dancers stand in a circle (`RING` in `scene/folk.ts`). Customize also shows what you don't own; Smidge tries it on (`tryOn()`) and nothing is saved.

Checks of 1.14.0: TypeScript clean, 335 of 335 game tests, 35 of 35 extension tests, all 21 robot runs (one at a time, with another 3D game running). The panels were looked at in a hidden browser with the same content rules as in VS Code: Lobby 480 to 1920 px, side panel 220 to 420 px, five made-up states, all tabs, but not every combination. **Not run:** the check in a real VS Code window (`robots/vscode.ps1`), because the owner was using the computer; so the panels, theme, bottom bar and first-steps guide have not been seen inside VS Code yet. Also not checked: a screen reader, the light high-contrast theme, and the frame rate without another game running.

Changed in 1.13.0 (game 1.9.0):

1. The dressing room (rules in section 3). It replaces the *My closet* tab of the shop. Old saves need no change: `paint` and `looks` are optional.
2. The worlds were rebuilt: 10 scenes per place, streets with rows of houses, shops, a canal, a mountain village instead of floating islands, and the castle as one long wall with a yard in front.
3. Judgment and combo stand beside the road, holding R restarts, and Smidge teaches the first song.
4. An open window keeps running the old version after an update. The dashboard now looks for a newer one at most every 3 minutes and shows a card with a Reload button; *Open in browser* always opens the newest installed game. VS Code itself is never reloaded without a press.
5. Clicking three times while buying no longer takes the new item off again. Shop texts and long titles fit in small windows.

Checks of 1.13.0: TypeScript clean, 335 of 335 game tests, 34 of 34 extension tests. The full robot set ran once, one robot at a time, while another 3D game was using the computer: 20 of 21 passed. `taptest` failed in that run (it measured 117 ms instead of about 70 ms); run alone three times afterwards it passed each time (79, 96 and 93 ms). It measures real time, so a busy computer disturbs it. **Not run for 1.13.0:** the check in a real VS Code window (`robots/vscode.ps1`), because the owner was using the computer. Also not checked: how Singer mode looks in every rebuilt place, and the frame rate without another game running.

Changed in 1.12.0 (game 1.8.0):

1. While you play, a line shows how far you are ahead of or behind your best score (`pace.ts`, rules in section 3).
2. The stamp card: one stamp for each of the 48 songs and difficulties (`stamps.ts`, `Card.tsx`). It only reads the saved scores and stores nothing.
3. The difficulty boxes of Song Select show the grade you have. Raindrops fade in front of the camera. The halo is a real ring, and the results camera stands higher.
4. The card on the dashboard has a drawn poster. The name of the game is part of that picture and no longer text, so find the card by `.poster`.
5. An effect in React must not return the value of `scrollIntoView()`. New versions of Edge return something there, and React then calls it as a clean-up function and crashes.

Test results on 2026-12-29: 31 of 31 extension tests and 321 of 321 game tests pass, and the type check is clean. All 18 robot runs pass. The tap test failed once while other browsers were running beside it, passed alone, and now always runs alone. A full run in a separate VS Code passes too.

Changed in 1.11.0 (game 1.7.0):

1. The results of Endless show a setlist (`Results.setlist`, written by `Game.note()`): every song with its grade, and the one you stopped in.
2. The title banner of the first song comes during the lead-in instead of on the first notes. READY and GO! stand on the road (`Hud.call`), and four drumsticks give the tempo (`Conductor.countIn()`). Recordings get no sticks, because they have a beginning of their own.
3. The label "Smidge Power" is hidden while it runs, and the tag of the Daily song no longer covers the title.
4. The build writes `media/festival/LICENSES.txt`.

Test results on 2026-12-28: 31 of 31 extension tests and 317 of 317 game tests pass, the type check is clean, all 17 robot runs pass, and so does a full run in a separate VS Code. The sticks peak at 0.42 where the songs peak at 0.7 to 0.94. Nobody has heard them yet.

Changed in 1.10.0 (game 1.6.0):

1. Save file and tap test (rules in section 3). `mergePurses` exists twice, in `coins.ts` and `festival.js`. Change both together.
2. The Endless screen has a banner and a picture box per difficulty; the text under them belongs to the box you are at.
3. "Reset everything" is now called "Reset settings", because it never touched scores or Smidgets.
4. Long titles take as few lines as fit, the shop countdown wraps, and the title screen and the Daily song box fit in small windows.

Test results on 2026-12-28: 31 of 31 extension tests and 317 of 317 game tests pass, and the type check is clean. All 17 robot runs pass (`npm run robots`), and so does a full run in a separate VS Code, including saving and loading a file through its own file window. The tap test measured a delay of 70 ms as 76 to 78 ms. The new screens were looked at from 480 × 640 to 1920 × 1080. Not tested: the tap test with a person and real headphones. The slow frame of about 60 ms noted for 1.9.0 is not the change of place. It is the browser preparing its drawing of the score display, the first time the game ever runs on a computer. A second run with the same browser profile stayed under 26 ms.

Changed in 1.9.0 (game 1.5.0):

1. **Look.** Art direction "cozy night market": dark plum boards, cream paper, and gold only for "this one". Corners are square or lose one pixel, shadows are hard. Every menu, the results, the shop, help, credits, pause and the score display were redone. All 35 shop items were redrawn, and Smidge got new key poses and gestures.
2. **World.** The equaliser city was replaced by seven places (section 3). A place is one mesh per stretch of road plus instanced people, built in small steps so a change in the middle of Endless does not stop the picture.
3. **Own font** (`font.ts`), covers and pictures drawn by code. No image or font files were added.
4. **Music.** New drum sets, stereo, seven-saw waves, hall and echo. Four calm styles were replaced or sped up (cozy became piano house, fantasy tavern stomp, dreampop skyline pop, synthwave faster), and drift and trance are new. 12 new fast originals and 3 louder classics replaced 7 slow originals, one slow classic and 3 recordings.
5. Coins are called **Smidgets** in the game. Saved data keeps the old names (`coins`, `purse`), so nothing is lost.
6. The endless vibes are groovy, mixed and wild. Old saves are translated (`chill` to `groovy`, `fast` to `wild`).
7. Intro, and a "Developed by Nheopix" box in the corner of the menus.

Test results on 2026-12-28: 30 of 30 extension tests and 308 of 308 game tests pass, and the type check is clean. In a browser with a robot player: random input, arrow keys, old and broken saves, five lanes, hammering, stray keys, the Endless recap, previews, and all seven places in both modes passed, also at 480 × 640, at 1920 × 1080 and with reduced motion. Endless changed places five times with level memory; the slowest single frame at a change took 62 ms. A full run in a separate VS Code passed: old Smidgets kept, buying, an item that is not for sale today, the fifth lane, and reopening. The fastest song on Expert ran at about 143 frames a second before the last changes to the world. The final build and the build before those changes were compared directly and both gave 125 on the then busier computer. Not tested: how the music sounds to a person, a screen reader, Chrome and Firefox.

Changed in 1.8.0 (game 1.4.0):

1. The shop changes every day (rules in section 3). A purchase is now a request (`gain.buy`) that the storing side checks: known item, for sale that day, not owned, enough coins, price from the catalogue. It answers with the real purse. Refusals are `unknown`, `owned`, `clock`, `day`, `coins` and `storage`. A purchase for yesterday's shop still counts for 60 seconds after the reset.
2. Expert charts are denser and more varied, its levels go up to 12, and many stray presses cost more there. Coins depend on the level, so Expert pays a little more.
3. Optional fifth lane.
4. Four improvements chosen after looking at osu!, DJMAX, Project SEKAI, StepMania and Guitar Hero: All Perfect with an "alive" sign, results per part with early and late, the "So close!" line, and song order. A fifth idea, practising one part slowly, was left out: it needs a big change to the music engine, and the owner did not pick a practice mode earlier.
5. The buttons on the results screen stay in view in windows of 561 pixels or wider.

Test results on 2026-12-28: 30 of 30 extension tests and 281 of 281 game tests pass, and the type check is clean. In a browser: buying, refused purchases, a full disk, the reset moment, old and broken saves, both lane counts, hammering, stray keys, Endless, endings, previews, loading and random input passed. A full run in a separate VS Code passed: old coins kept, buying, an item that is not for sale today, the fifth lane, and reopening. The fastest song on Expert ran at about 143 frames a second. Not tested: how Expert feels to a person, a screen reader in the shop, Chrome and Firefox.

Changed in 1.7.1 (game 1.3.1):

1. Before, a robot that hammered all four keys got a full combo on Easy. Stray presses now break the combo on every difficulty, and many of them lower the accuracy (rules in section 3, "No spamming"). The `strict` flag is gone.
2. Results show "Extra presses". The daily song needs 40% accuracy, and the results say so when it was missed.
3. Results saved earlier stay as they are, also when they came from hammering.
4. The one-click timing correction is not offered after many stray presses, because the measured timing means nothing then.

Test results on 2026-12-28: 28 of 28 extension tests and 253 of 253 game tests pass, and the type check is clean. Hammering all keys on the daily song with real key presses gave grade D, 5% accuracy, a best combo of 1 and 1 coin; a clean robot got S and a full combo. Game 1.3.0 also passed a full run in a separate VS Code (daily song, coins, buying, dashboard card, reopening) and ran at about 143 frames a second on Expert in the fastest song. Neither of those two was repeated for 1.3.1.

Changed in 1.7.0 (game 1.3.0):

1. Song levels, Smidge Coins, the shop, outfits and the daily song (rules in section 3).
2. Saving works with gains instead of totals, so two windows can neither lose coins nor count them twice. In a browser, coins have their own storage key, `smidge-festival-coins`, because game 1.2.0 would erase them from the shared one. In VS Code they are `purse` in the game's stored data.
3. `BlockSmidge.wear()` rebuilds only the parts that change with the outfit. Capes and wings hang from a `flap` that moves with him. White parts use a soft white, because pure white glares in the bloom.
4. The shop has its own camera position in windows of 860 pixels or narrower, and the main menu and mode screen are tighter in low windows.
5. "Reset everything" in Settings leaves the outfit alone.

Test results on 2026-12-28: 28 of 28 extension tests and 247 of 247 game tests pass, and the type check is clean. In a browser with a robot player: pay, the daily bonus, unlocking, buying, wearing, reloading, Endless pay, two tabs, stray keys, song endings and two random-input runs passed. The song loading check passed alone, but failed in two runs beside other browser tests. In the failing run that was logged, the sound was still waking up when the script looked, so the likely cause is the busy computer. Frame rate was not measured again. Chrome and Firefox were not tried.

Changed in 1.6.0 (game 1.2.0):

1. Song Select, 44 songs, grades, best results per song, previews, Credits screen.
2. Six new styles, songs with real endings, no song under 1:30, vibe, Speed climb and song recap in Endless.
3. A new Smidge Power sound: zap, short charge, boom, seven rising sparkles, in the key of the song. The "ready" and "over" sounds are louder.
4. `SongSource` makes written songs, classics and recordings look the same to the rest of the game.
5. In songs above 153 BPM, Smidge, the crowd, the road and the camera move at half the beat (`pace()`), so nothing pulses more than about three times a second.
6. Two browser tabs can no longer erase each other's results.
7. `tools/share-game.js` for the one-file version for friends.

Test results on 2026-12-28: 27 of 27 extension tests and 233 of 233 game tests pass, and the type check is clean. On Expert in the fastest song (202 BPM) the robot hit 355 of 355 notes Perfect at about 143 frames a second. Endings, leaving at the last moment, previews, loading, old and broken saves, two tabs, random input and a full run in a separate VS Code, including a recording, all passed. Notes on the recordings sit within 1 ms of the measured sound in the typical case, and at least 97% are within 45 ms. Chrome and Firefox were not tried. The browser test scripts are again not in the repository.

Notes for 1.5.0 and older are in this file's Git history (last included in the commit titled "Release Cursed Arcade 1.8.0").

---

## 7. Important technical decisions

### Extension

- **Visible name smidge.vscode, old ids.** The owner renamed the product on 2026-12-30. Only what people read changed. The extension id `cursed-arcade.cursed-arcade`, all `cursedArcade.*` commands, settings, views and storage keys, the icon theme id and the color theme's id `Cursed Arcade` stay. VS Code ties XP, scores, Smidgets and saved settings to them, so changing one would lose people's progress. `src/setup.js` therefore still writes `Cursed Arcade` as the color theme. Changing the ids before a first publication needs a plan for moving the saved data. "Arcade Mode" remains as the name of the playful mode.
- **Smidge is a rich dark blue, the interface keeps its colors.** Owner's wish of 2026-12-30: "not the interface, the mascot". His colors are `CLAY` in `media/mascot.js`, the small one in `poster()` in `media/dashboard.js`, and the item `clay` in `smidge-festival/src/smidge/outfits.ts` (same id and price; slightly lighter there, because the lamps in the game darken blue).
- **Honesty over decoration.** Without the hook link, the dashboard says it cannot see Claude. After five quiet minutes it stops claiming Claude is busy. When no error rule matches, it says so. Keep this behaviour in every new feature.
- **Hooks and chat files together decide whether Claude is busy.** Hook signals carry no chat id, so a Stop from one chat says nothing about the others. A newer unfinished reply overrides it. A helper's reply starts the bonks but never hides "waiting for your answer".
- **Rules, not AI, for explanations and suggestions.** This keeps them instant, private and offline.
- **Nothing goes online.** The extension makes no network requests. Links and Play Project open the user's own browser.
- **Official Claude Code features only.** Reactions use hooks, and messages are placed in the chat box for the user to send.
- **Hooks never slow Claude.** They run with `async: true` and a 5 second limit, and the script always exits with 0.
- **Only our own hooks are touched.** `removeHooks()` recognises them by script name and leaves all others as they were. An unusual settings file stops the change with an error.
- **A palette can only ever be plain colors.** The page is not trusted: `src/studio.js` checks every color again, only ids in `TOKENS` count, and only `#rrggbb` reaches CSS. A color changed in a stylesheet must be changed in `TOKENS` too; a test compares them. Three names (`--gold`, `--pink`, `--raised`) exist in both stylesheets with other values, so ids carry the panel (`dashboard.gold`, `companion.gold`).
- **High contrast beats a palette.** The high contrast rules sit on `body`, the palette on the root element.
- **The original look is the default** and the owner's choice. Theme Studio offers other colors; it is no reason to restyle the panels.
- **Text from projects is never inserted as HTML.** `dashboard.js` creates elements with `el()`. Keep it that way.
- **`chat.disableAIFeatures` is always applied last**, because it can restart extensions midway. `cozyTodo` exists for the same reason.
- **`RemoteSigned` applies to the Play Project terminal only**, through an environment variable. The computer's policy is not changed.
- **A boss cannot be finished by hits.** Only the user can say that a bug is gone.
- **Hand-written packer.** `tools/package.js` avoids needing `vsce`. A new folder must be added to `INCLUDE`, and a new file type to the content types list, or it will not ship correctly.

### Game

- **One clock.** Everything reads `Conductor.songTime()`. Never add up frame times to position something musical. `dt` is only for easing and fading.
- **One recipe.** Speakers and notes read the same event list, so every note matches an audible sound. A test enforces this.
- **Smoothed audio clock.** The audio clock moves in steps, so it is compared with `performance.now()`, keeping the furthest-ahead reading from the last 0.6 seconds. Output latency is subtracted.
- **Presses use `event.timeStamp`**, not the time of the next frame.
- **Offset sign:** positive means the player presses late, and the offset is subtracted from song time.
- **The shop has no server, on purpose.** Both sides work out the day's items from the date. The extension host is the authority in VS Code; in a browser it is `addToPurse()` in `coins.ts`. Changing `SEED`, a price or an item id changes everybody's shop.
- **Coins on their way are not coins that are stored.** `Till` keeps them apart until the answer with the same number `n` arrives. Coins that could not be stored go along with the next save.
- **The fifth lane uses its own settings fields** (`fifthLane`, `fifthKey`, `fifthColor`). `keys` and `colors` stay four long, so older versions and `festival.js` can still read them. Never convert a four-lane chart, and never place notes at random.
- **"Finished" means nothing is left to hit.** `Game.complete` is true once the `outro` section plays and no note is waiting. It decides whether leaving saves a picked song, and it makes stray presses in the last chord harmless.
- **After `endsAt`, a `SongSource` keeps giving empty `outro` sections**, and `Conductor.pump()` stops at the first section beyond its look-ahead. Without that check the game froze at the end of every picked song.
- **Recordings load as scripts** with the page's nonce, because `fetch` is blocked in a double-clicked file and the webview's security policy should stay strict. `Game.request` cancels a load when the player moves on.
- **Recordings must be MP3** (Vorbis and FLAC would also work). VS Code cannot decode Opus or AAC, although Edge can, so always test sound files inside VS Code.
- **`conductor.song` events guide a recording but are not played.** `Band.follow()` only takes the bass note, to tune the Smidge Power sounds.
- **Smidge Power lives in `Judge` and is stored as a start and end in song time.** That is why pausing freezes it. Do not count it down with frame time. A press counts double if its own time falls inside the boost, even when the event arrives late.
- **No charge while active.** This keeps the boost from extending itself, and a test guards it.
- **Fill rate differs by level.** Expert has about five times more notes than Easy, so equal rates would keep it boosted most of the time. With the current rates a perfect player fills the meter in about 30 seconds on average on Normal, Hard and Expert and 37 on Easy (from 24 to 45, depending on the song; measured for v1.5.0).
- **Old saves stay valid.** `cleanSettings()` adds the missing settings. If Space is already a lane key, Smidge Power uses B. `src/festival.js` repeats this rule for the dashboard card, so change both together.
- **Movement is a pure function of `Pose`.** Dancing uses song beats. Only breathing, blinking and gestures use real time. Dance moves are neutral at every 8-beat edge, and `motion.test.ts` limits lean, stretch and turning. Reduced motion always wins over "big" moves.
- **A song's style, seed and bpm decide its notes.** Changing how a style *sounds* in `synth.ts` or `drums.ts` is safe; changing its patterns in `song.ts` changes charts and makes old records unfair. A song that has to go moves to `RETIRED`.
- **Loudness is measured, not guessed.** All styles were tuned to about the same loudness (−11.7 LUFS) without clipping, through `level` in `SOUNDS`.
- **Text sizes are fixed.** `PixelText` only at multiples of 5 pixels, the font only at 16, 24 and 32. Other sizes look blurry or uneven.
- **Places never cover the road.** `places.test.ts` checks that no scenery or border reaches the notes, limits the number of boxes, and checks that everything is given back to the graphics card.
- **The singer's ribbon hangs under the song ticket**, because Smidge's face is in the middle.
- **Seeded music.** The same seed gives the same song and chart. Restart reuses the seed; in Endless, Play again picks a new one.
- **Sections are written in order.** `ChartWriter.write()` throws if one is skipped, because patterns carry over. Old sections are discarded to keep memory steady.
- **Verses are deliberately quieter** (`power` 0.78) so choruses feel bigger.
- **Separate CSS file and classic script.** The webview's security policy blocks styles injected by JavaScript, hence `cssCodeSplit: false`. Browsers refuse module scripts opened from a folder, hence the IIFE format.
- **Saved data is always cleaned on load** by `cleanSettings()` and `cleanBests()`. A new setting needs a default, a cleaning rule and a control.
- **Reused objects.** Notes and particles are instanced or pooled, and HUD animations replay on the same element, to avoid creating objects during play.
- **Nothing glows by itself.** `matte()` in `drums.ts` keeps every note color below the bloom limit of `Stage.ts`. `highway.test.ts` checks that, that nothing leaves its lane, and a contrast of at least 3:1 between every note color preset and every road preset in all seven places. A new road or color preset has to pass it.
- **An animation that hides something needs a rule for reduced motion.** `festival.css` ends every animation at once there, so a sign that fades out with a delay would never be seen (see `.finale, .count`).
- **Comfort.** Lights change slowly and never flash quickly. Reduced motion limits camera movement and character spins.

### Intentional duplicates

Smidge's colours and the pixel alphabet exist in both `media/mascot.js` and the game (`BlockSmidge.ts`, `PixelText.tsx`), because the two products share no build. Key names exist in both `src/festival.js` and `settings.ts`. Shop rules exist in `src/shop.js` and `shop.ts`. Change both copies together.

---

## 8. Recommended next steps

These are recommendations, not approved work. Confirm with the owner before starting.

1. **Get the owner's verdict on sound and timing.** Ask for a few songs on two difficulties. Tune styles in `song.ts`, instruments in `synth.ts` and windows in `difficulty.ts`.
2. **Make one command build everything**: game tests, game build, extension tests, packing. This removes the risk of shipping an outdated game.
3. **Add a GitHub check** that runs both test suites on Windows for each push.
4. **Sort out licences** if the project will be shared: ask the owner which licence their own code should have, and add a `LICENSE` file.
5. **Split `extension.js`** when it next needs a large change. The terminal watcher, file scanner and XP timers are natural pieces. Avoid doing this without a reason; it works and the startup order is delicate.

---

## Keeping this file current

Update it whenever the owner completes a significant feature, in the same piece of work:

1. Change the date, commit and versions at the top.
2. Move finished work from section 4 to section 3, and add new files to section 2.
3. Add a row to section 6. Keep the last five or so releases.
4. Remove fixed bugs from section 5 and add new ones, marked **Confirmed** or **From code**.
5. Record any decision a future assistant could undo by mistake in section 7.
6. Re-check numbers against the code instead of copying them forward.

Do not include names, email addresses, tokens or personal folder paths. This file is part of a repository that is pushed to GitHub.
