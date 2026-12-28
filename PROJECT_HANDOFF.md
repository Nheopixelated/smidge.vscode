# Project handoff: The Cursed Arcade and Smidge Festival

**Audience:** an AI assistant taking over as technical reviewer and prompt engineer.
**Last updated:** 2026-12-28, for extension v1.8.0 and game v1.4.0.
**State:** complete and working. Nothing is half-built. See section 4 for what comes next.

This repository holds two connected products:

1. **The Cursed Arcade**: a VS Code extension for people learning to code with AI. It adds a theme, pixel icons, a plain-English dashboard, quests with XP, and Smidge, an animated mascot that reacts to Claude Code.
2. **Smidge Festival**: a 3D rhythm game with 44 songs to pick from and endless generated music. It has its own source folder and is shipped inside the extension.

## Read this first

### Working with the owner

- The owner is a beginner. Reply in simple words and small steps, and explain any technical term you need.
- Make sensible design decisions yourself. Ask only when the answer changes what gets built.
- Say clearly when something needs a manual step, such as reloading VS Code.
- Priorities, in order: ease of use, readability, easy access to Claude Code, visual design, arcade animations.
- Taste: cute, dark, cozy fantasy, retro pixel art.

### Rules the owner set

- Do not modify VS Code's internal files.
- Do not install extensions without explaining them.
- Do not overwrite existing settings. Back up relevant settings before changing any.
- Do not delete or modify the owner's other projects.
- Do not expose API keys or credentials. Keep secrets and `node_modules` out of Git.
- Do not promise features that are unsupported. Check what Claude Code really offers first.
- Keep it lightweight.
- Commit and push only when the owner asks. Push only `main`: local branches starting with `backup-` hold old history and must stay local.

### Writing prompts for the coding assistant

A good task prompt for this repository includes:

1. **Which product it touches**: the extension (plain CommonJS JavaScript, no build step, no dependencies) or the game (strict TypeScript, Vite build).
2. **The files involved**, taken from section 2.
3. **The design rules at risk**, taken from section 7. The one-clock rule and the honesty rules are the easiest to break by accident.
4. **What finished means**, using this checklist:
   - Game changes: `npm test` and `npm run build` pass in `smidge-festival`.
   - Any change: `tools\build.ps1` passes and produces a new `cursed-arcade.vsix`.
   - User-visible changes: `version` in `package.json` is raised and the READMEs match.
   - This file is updated (see the last section).
5. **What only the owner can judge**: how the music sounds and how the timing feels. An assistant can measure both but cannot confirm either.

### Commands

| Task | Command | Run from |
| --- | --- | --- |
| Test the extension | `node test/unit.js` | root |
| Icons, extension tests and packing | `powershell -ExecutionPolicy Bypass -File tools\build.ps1` | root |
| Install the result | `code --install-extension cursed-arcade.vsix --force`, then reload the VS Code window | root |
| Try the extension without installing | F5 (`.vscode/launch.json`) | root |
| Test the game | `npm test` | `smidge-festival` |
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
| Companion (sidebar, Arcade Mode only) | `cursedArcade.mascot` | `mascot.js`, `companion.js` |
| Dashboard (sidebar) | `cursedArcade.dashboard` | `mascot.js`, `dashboard.js` |
| Lobby (editor tab, same dashboard) | `cursedArcade.lobby` | `mascot.js`, `dashboard.js` |
| Smidge Festival (editor tab) | `cursedArcade.festival` | `media/festival/festival.js` |

Messages:

| Direction | Message | Meaning |
| --- | --- | --- |
| panel to extension | `{type:'ready'}` | The panel loaded. It is registered and sent the state |
| panel to extension | `{type:'do', name, value}` | Run an action |
| extension to panel | `{type:'state', state}` | Full snapshot |
| extension to panel | `{type:'react', kind, text}` | One-time mascot animation: `coding` (the bonk), `success`, `error`, `levelup` |
| game to extension | `{type:'festival-save', n, data:{settings, bests, songBests, gain}}` | Save game data. Rejected if not an object or over 120,000 characters. `gain` is only what is new since the last save: `coins`, `day` for a finished daily song, and `buy: {id, day}` for a purchase. The extension checks it and adds it to the stored `purse`. Endless bests: the higher score wins. `songBests` (song id, then level) are merged number by number. Older saves without `songBests` still work |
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
| XP, quests, bosses, achievements, projects | `save.json` in the extension's global storage folder | Atomic write through a temp file. Re-read before each change. Each entry is checked by `tidy()`. A damaged file is moved aside |
| Claude activity | `claude/signals.jsonl` in global storage | One JSON line per event. Restarted after about 200 KB |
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
Game.pose() ──> Pose ──> motion() ──> block, .glb or .png Smidge
```

- `src/game/Game.ts` is the coordinator. It owns the screen state, the frame loop, saving, pausing and the per-frame `View` object given to the 3D stage.
- React draws menus and the HUD only. The 3D scene is plain Three.js in one canvas behind it. The two share state through `Store`, a small observable read with `useSyncExternalStore`.
- Screens: `title`, `main`, `mode` (Song Select or Endless), `songs`, `shop`, `play` (Endless levels), `customize`, `settings`, `help`, `credits`, `playing`, `paused`, `countdown`, `results`.
- In menus, the game plays itself on Normal behind the interface (`live = false`).
- The build is a single classic script (IIFE) and one CSS file, so it works under the webview's security policy and from a double-clicked `index.html`.

---

## 2. What each folder and file does

### Root

| Path | Purpose |
| --- | --- |
| `package.json` | Extension manifest: commands, views, settings, theme, version |
| `README.md` | User guide for the extension |
| `cursed-arcade.vsix` | Built installer, committed on purpose so the owner can reinstall easily |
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
| `shop.js` | Prices and the daily shop rules. The same rules are in `smidge-festival/src/game/shop.ts`, and a test compares the two |
| `setup.js` | The 20 cozy settings in `COZY`, with plan, apply, resume and restore |
| `project.js` | `detectProject()`: extension, Node, web page, Python, empty or unknown, and how to run each |
| `explain.js` | 29 ordered pattern rules that turn error messages into plain English. The first match wins |
| `ideas.js` | Quest ideas by project type, and `pickQuests()` |

### `media/`: what panels load

| File | Purpose |
| --- | --- |
| `dashboard.js` | Dashboard and Lobby: tabs Now, Quests, Inventory and Help |
| `companion.js` | Companion panel: picture, speech line, SMASH button |
| `mascot.js` | Smidge in 2D: 112 × 72 pixel canvas at 14 frames a second, moods, reactions, pixel font |
| `arcade.css` | All dashboard styling and the colour palette |
| `festival/` | **Generated.** The built game. Every game build empties this folder first |

### Other extension folders

| Path | Purpose |
| --- | --- |
| `hooks/claude-signal.ps1` | Script Claude Code runs. Writes time, event, tool, file name, notice type and folder. Never messages or code |
| `themes/` | The colour theme |
| `icons/` | **Generated** by `tools/build-icons.js` |
| `gifs/` | **Generated** by `tools/make-gifs.js` from the real mascot code |
| `test/unit.js` | 30 extension tests using Node's built-in runner and a stand-in `vscode` module |
| `tools/build.ps1` | Draws icons, runs extension tests, packs the installer |
| `tools/share-game.js` | Packs the built game into one HTML file. The small one sets `window.__FESTIVAL_SMALL__`, which hides the recordings; `--full` includes them |
| `tools/prepare-songs/` | Turns the original MP3s into small files and beat maps, using headless Edge. Only needed when a recording changes |
| `tools/package.js` | Hand-written `.vsix` packer. Only paths in `INCLUDE` are shipped |

### `smidge-festival/`: game source

| File | Purpose |
| --- | --- |
| `src/main.tsx` | Starts the game. `?debug` in the address exposes `window.festival` |
| `src/settings.ts` | Defaults, colour presets, validation, load and save, keybind rules |
| `src/music/song.ts` | `SongWriter`: `STYLES` (19 of them), song shapes, melodies, sections, joins between songs, endings of picked songs, the Endless `Plan` (vibe, climb) |
| `src/music/songs.ts`, `famous.ts` | `SONGS`: 34 originals (one line each) and 10 famous songs with artist and credit. **Never change or reuse an id, seed or bpm**: best scores belong to them |
| `src/music/source.ts` | `SongSource`, the interface all three kinds of music share, and `openSong()` |
| `src/music/classics.ts`, `tunes.ts` | Five old tunes as readable note text, and their arrangements |
| `src/music/recordings.ts`, `maps/` | Loads the recordings on demand and turns their beat maps into sections |
| `src/music/synth.ts` | `Band`: one recipe per style in `SOUNDS`, drum kits in `KITS`, Smidge's voice, effects, Smidge Power sounds, limiter and peak guard |
| `src/music/conductor.ts` | `Conductor`: the shared clock, sound scheduling, pause and resume |
| `src/game/Game.ts` | Coordinator (see section 1) |
| `src/game/grade.ts` | S, A, B, C and D from accuracy |
| `src/game/levels.ts` | `LEVELS`: the level number (1 to 12) of every song on each difficulty, as a table. `test/levels.test.ts` works it out again from the notes, so a new song needs a new line |
| `src/game/coins.ts` | Smidge Coins, pay, the daily song, the streak, and the rules for saving them. `src/festival.js` repeats the saving rules, so change both |
| `src/game/shop.ts`, `till.ts` | The daily shop, worked out from the date, plus rarity and countdown. `Till` keeps stored coins apart from changes that are still on their way |
| `src/game/lanes.ts` | `Lanes` (4 or 5), `lanesFor()`, and where five-lane results are stored |
| `src/game/review.ts` | Looks back at a run: accuracy per part, early or late, "so close", All Perfect |
| `src/game/chart.ts` | `ChartWriter`: song events to notes for 4 or 5 lanes, with a recipe per difficulty |
| `src/game/judge.ts` | `Judge`: timing, score, combo, holds and Smidge Power (`POWER`, `activate()`, `chargeAt()`). No graphics |
| `src/game/difficulty.ts` | Names, colours, timing windows, `charge` (the Smidge Power fill rate) and `strayCost` (the price of many stray presses) |
| `src/game/input.ts` | Keyboard to lanes and the Smidge Power key, with exact press times |
| `src/game/store.ts` | Small observable store and React hook |
| `src/scene/Stage.ts` | Renderer, camera, bloom, automatic sharpness reduction |
| `src/scene/highway.ts` | Road shader, notes (instanced), pads, key labels |
| `src/scene/backdrop.ts` | Sky, equaliser city, roadside props, beams, runner strip, singer stage, crowd |
| `src/scene/effects.ts` | Reused pool of 1,400 sparks and 20 rings |
| `src/scene/aura.ts` | `Aura`: the glow, floating squares and ground ring around Smidge during Smidge Power |
| `src/scene/blocks.ts`, `view.ts` | Coloured-box geometry helper; the per-frame `View` type and lane sizes |
| `src/smidge/config.ts` | `MY_SMIDGE`: the one line to change for a custom character |
| `src/smidge/types.ts` | `Performer` interface and `Pose` |
| `src/smidge/outfits.ts` | `ITEMS`: every hat, color and accessory with its blocks, price or goal. **Never change or reuse an id**: purchases belong to them |
| `src/smidge/motion.ts` | `motion()`: idle, groove, dance moves and reactions, shared by all characters. `Settle` glides over sudden changes |
| `src/smidge/BlockSmidge.ts`, `ModelSmidge.ts`, `SpriteSmidge.ts` | Built-in block body, `.glb` loader, `.png` loader |
| `src/ui/App.tsx` | Chooses the screen, arrow-key navigation, Esc handling |
| `src/ui/Screens.tsx` | All menus, settings, customize, help, pause, results |
| `src/ui/Songs.tsx` | The song list: filters, order, previews, levels, loading message |
| `src/ui/Shop.tsx`, `Coins.tsx` | The shop, whose pictures are drawn from the same blocks Smidge wears; a number with a coin |
| `src/ui/Hud.tsx`, `PixelText.tsx`, `festival.css` | Score display, pixel lettering, styling |
| `public/smidge/` | Where a custom character file goes |
| `public/songs/` | The five recordings as scripts holding base64 MP3 sound, and `LICENSE.txt` |
| `test/` | 281 tests: music, songs, classics, recordings, charts, levels, judging and Smidge Power, coins and the daily song, the shop, looking back at a run, outfits, movement, settings, grades, random play |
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
- **Smidge Festival card**: Play, Change keys, Open in browser, plus current keys, the Smidge Power key, best scores, Smidge Coins and the daily streak.

### Game

- **Song Select**: 44 songs. Pick a song and a level, play to the real ending, get a grade (S from 95%, A 90%, B 80%, C 70%, D below), and keep a best score, combo and full-combo mark per song and level. Stopping early saves nothing, except once only the last chord is left. Resting on a song plays its chorus.
  - 28 originals from 86 to 202 BPM, 13 of them at 150 or faster, plus 6 in the "Block nostalgia" style. Their tunes are written by the game and copy no existing game.
  - 5 classics: Canon in D, Turkish March, In the Hall of the Mountain King (it speeds up from 126 to 168 BPM), Für Elise, Can-Can.
  - 5 recordings by Kevin MacLeod under CC BY 4.0. The song list and the Credits screen must keep naming him, the licence and the changes.
- **Song levels**: every song shows a number from 1 to 12 for the chosen difficulty. Only Expert goes above 10. It comes from the notes per second, on average (60%) and in the busiest 8 seconds (40%).
- **Smidge Coins**: play money, never real money. A finished song pays `level × 14 + 6, 12, 20 or 30` (by difficulty) times the accuracy. S adds 50% of that base, A 30%, B 15%, a full combo 30%. A picked song that was stopped early pays nothing. Endless pays 6, 12, 20 or 30 times the accuracy for each song cleared.
- **Daily rotating shop**: 13 hats, 11 colours and 11 accessories exist, and 8 are for sale each day: 2 featured (price above 250) and 6 regular. Everybody sees the same ones, and nothing is for sale two days in a row. It changes at 00:00 UTC, which is 8:00 AM for the owner; a countdown shows when. Tabs: *Today*, *My closet* and *Everything*, which says when an item comes back. Rarity comes from the price: Common up to 100, Rare up to 250, Epic up to 400, Legendary above. Everything bought before is kept. Resting on an item shows it on Smidge. The first press asks, the second buys. Six things cannot be bought and are worked out from the best results: Crown (S on 5 songs), Solid gold (S on 15), Galaxy (S on a level 8 song), Combo medal (one full combo), Halo (full combo on 5 songs), Hot streak (7 daily songs in a row). Outfits only fit the block Smidge.
- **Daily song**: chosen from the date alone, so it is the same for everybody. All 39 songs without recordings come by before one repeats. The first finish of the day with at least 40% accuracy pays `40 + 10 × streak` extra, up to 140. The streak ends after a whole missed day. It uses the computer's own date. Adding songs changes the order, so everybody then needs the new version.
- **Endless in 19 styles**: the 13 earlier ones plus Block nostalgia, eurodance, hardcore, drum and bass, pixel punk and glitch. Every style plays before any repeats, and none plays twice in a row. Neighbouring songs differ in title, chords and hook rhythm. Options: a vibe (chill, mixed, fast) and Speed climb, where each song is a little faster. A short recap appears after each song.
- **No song is shorter than 1:30** (owner's wish). Endless songs last at least about 1:35, picked songs at least 2:00.
- **Song shapes.** Every Endless song is 48 bars, or more when it is fast, in an order of intro, verse, build, chorus, break, breakdown and climax. Each ends with a build, an 8-bar climax and a 4-bar goodbye that leads into the next song's tempo and key.
- **Four difficulties**, each with its own note rules and patterns:

| | Perfect / Great / Good (ms) | Notes per second | Doubles |
| --- | --- | --- | --- |
| Easy | 70 / 120 / 170 | about 1.35 | about 3% |
| Normal | 55 / 100 / 145 | about 2.7 | about 5% |
| Hard | 45 / 80 / 120 | about 4.4 | about 9% |
| Expert | 32 / 60 / 90 | about 7.2 | about 37% |

  The density figures are averages. Hard and Expert were measured again for v1.4.0, Easy and Normal were not (their charts did not change). Slow styles such as cozy are calmer, and glitch is the busiest. From about 168 BPM, Hard and Expert get calmer bars and fewer doubles, and no lane comes more than three times in a row faster than 0.2 s apart.
- **Expert is a clear step above Hard** (v1.4.0): more off-beat sounds, stairs, rolls, trills, short jacks, doubles on accents and rare triples on the biggest ones. `warmUp` makes each chorus harder than the one before, and longer rests follow the bursts. Timing windows and points did not change. Easy, Normal and Hard charts are exactly those of v1.3.1 (compared for all songs and six Endless seeds).
- **Optional fifth lane** (*Settings*, off by default): a lane on the far right, on `L` unless changed. Charts are written for five lanes, with the same rhythm and their own shapes; the new lane gets 17 to 20% of the notes. Results are stored under `<songId>-5` and `endless-5`, never mixed with four-lane records, and goals count a song once. A song marked `fourLanes: true` would play with four lanes and say so; none needs it now.
- **Results that explain the run**: a bar per part of the song, how many presses were early or late, and one "So close!" line such as how much accuracy was missing for the next grade. **All Perfect** is an award above Full combo. During a song, a small sign shows while either is still possible.
- **Song order**: usual, easiest first, or not finished first.
- **Scoring**: Perfect 100, Great 75, Good 50. The multiplier rises every 10 notes to ×4. Holds pay 120 points a second before the multiplier. Releasing a hold early only stops the pay.
- **No spamming** (owner's wish): on every difficulty, a press with no note near breaks the combo. `accuracyOf()` in `judge.ts` also lowers the accuracy for many stray presses: the first 5, plus 1 per 5 notes, are free, and each one after that counts as half a missed note (0.8 on Expert, whose many notes would otherwise make hammering pay). Not counted: presses before the first note, up to 0.1 s after a note was missed, and taking a dropped long note back up.
- **Smidge Power**: a meter from 0 to 100% that doubles all points while active, so `points = base × combo multiplier × 2`. A Perfect at ×4 is 800.
  - It fills by 2% for a Perfect, 1.5% for a Great and 1% for a Good or a finished hold, times the level's `charge` (Easy 1, Normal 0.6, Hard 0.35, Expert 0.25). A miss adds nothing and takes nothing.
  - From 50% it can be started with Space. A full meter lasts 15 seconds and half lasts 7.5. It does not fill while active.
  - Pause, a hidden tab and the countdown freeze it. A new run or Restart empties it.
  - Results show how often it was used and the extra points. This is not saved.
- **Living Smidge**: breathing, blinking, looking around and small gestures; 10 basic and 8 bolder dance moves plus 6 for Smidge Power; different reactions to Perfect, Great, Good and Miss; bolder dancing as the combo grows.
- **No failing.** A run ends from Pause, then Main menu, which shows results. Best scores are also saved on pause and restart.
- **Melody ducking**: the tune gets quieter after a miss and returns on the next hit.
- **Runner mode** (Smidge runs beside the road) and **Singer mode** (Smidge sings on a stage, with the mouth following the melody).
- **Settings**: the lane keys and the Smidge Power key, the fifth lane with its key and colour, note speed, music and effects volume, timing offset from −250 to +250 ms, note and road colours, visual effects level, Smidge Power glow (off, soft, full), Smidge moves (gentle, normal, big), character mode.
- **Timing help**: results show the average early or late amount and offer a one-click correction.
- **Pause** freezes music and notes together and resumes after a 3-2-1. Losing focus or hiding the tab pauses automatically.
- **Custom character** from a `.glb` or `.png`, with the block Smidge as fallback.

---

## 4. Features currently being developed

None half-built. The next approved task is a **visual polish pass** (Smidge's movement, hit effects, scenery, menus, results and shop) without new features. Friends of the owner said the game looks AI-generated. The owner asked for that work **not** to be committed or pushed until they say so.

### Still open: the owner's verdict

Only the owner can say whether the songs sound good, the notes on the recordings feel right, Smidge Power feels fun, and coins come in at a nice speed. All of that was judged by measurement only. Do not assume that the ideas in section 8 were approved.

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
- **Settings backups accumulate** beside Claude Code's `settings.json` and may contain private values. They are never removed.
- **Token and limit figures depend on unofficial Claude Code files.** A Claude Code update could blank the card. The code is written to show nothing in that case.
- **Terminal errors** need VS Code's shell integration, which some terminals lack.
- **Best scores reward long runs.** This is about Endless: songs never end and nobody can fail, so score grows with time. Picked songs have their own bests. Accuracy and combo are saved with the best-scoring run only.
- **Custom `.glb` characters** get all whole-body movement, but no arm, leg or face movement of their own unless the file has animations. This was tested with an exported block Smidge, not with an artist's rigged model.
- **Changing the timing offset while paused during Smidge Power** shifts what is left of it by the same amount, at most half a second. From code.
- **In Singer mode, large messages** such as "SMIDGE POWER!" cover Smidge for about two seconds.
- **Notes on the recordings** come from sound analysis, so they fit slightly less exactly than in songs the game writes.
- **The full file for friends** is large (about 16 MB), which may be too much for some chat apps.
- **Up to two decoded recordings** can be in memory at once, about 50 MB each.
- **Custom models** compressed with Draco or Meshopt will not load, because no decoder is set up. They fall back to the block Smidge.
- **Open in browser** may not load a custom character, because browsers restrict files opened from a folder.

### Gaps in testing and upkeep

- **Browser and VS Code test scripts are not in the repository.** The robot player, the random-input test, the dashboard test, the sound measurements and the full VS Code test were written in a temporary folder that can be cleared at any time.
- **No automated checks run on GitHub**, and there is no linter or type check for the extension's JavaScript.
- **Nothing detects an outdated game build.** A test checks that the files exist, not that they match the source. Always run both builds in order after a game change.
- **Licensing is incomplete.** `package.json` says MIT but there is no `LICENSE` file, and the built game contains no licence notices for the libraries bundled into it, such as React and Three.js. Resolve this before publishing.
- **Tested on one computer**: Windows 10, VS Code 1.151.1, RTX 2060 SUPER, 144 Hz. The declared minimum, VS Code 1.100, has not been tried.

---

## 6. Recent changes

Git history begins on 2026-12-27 with v1.3.0, so earlier work is not recorded there.

| Commit | Version | What changed |
| --- | --- | --- |
| Commit titled "Release Cursed Arcade 1.8.0" | 1.8.0 | Smidge Festival 1.4.0: daily rotating shop, harder Expert, optional fifth lane, results that explain the run (details below) |
| Commit titled "Release Cursed Arcade 1.7.1" | 1.7.1 | Stray key presses break the combo on every difficulty (details below) |
| `c4c0166` | 1.7.0 | Smidge Festival 1.3.0: song levels, Smidge Coins, a shop with outfits, and the daily song (details below) |
| `dc39b60` | 1.6.0 | Smidge Festival 1.2.0: Song Select with 44 songs, famous songs, fast styles, grades, Endless options (details below) |
| `fb50307` | 1.5.0 | Smidge Festival 1.1.0: 13 music styles, a livelier Smidge, Smidge Power, new settings (details below) |
| Commit titled "Fix missing bonks..." | 1.4.3 | Fix for missing bonks (details below). Never released on its own |
| Commit titled "Fix save, score and dashboard bugs..." | 1.4.2 | Bug-fix release (details below), and this file |
| `f62e075` | 1.4.1 | Bug-fix release for the game (details below) |
| `f247596` | 1.4.0 | Finished the game and connected it to the dashboard: `src/festival.js`, the card, and the build into `media/festival` |
| `623303a` | 1.3.0 | Added `.gitignore` and the unfinished game source |
| `557845a` | 1.3.0 | First upload of the extension |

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

Changed in 1.5.0 (game 1.1.0):

1. Eight new music styles, five song shapes, new sections (breakdown, climax) and new parts (claps, toms, chord stabs, bells, second voice). A peak guard stops the clipping that was possible at 100% volume.
2. Smidge Power, with its own key, meter, sounds, glow and dance moves.
3. Layered movement for all three kinds of character, and two new settings.
4. The score display shows the points of the latest press. Small windows have a tighter layout, and the buttons under Settings no longer overlap the rows behind them.
5. Misses, hold pay and boost end are now handled in song order, so the frame rate cannot change a score.

Test results on 2026-12-28: 22 of 22 extension tests and 80 of 80 game tests pass, and the type check is clean. The robot hit 307 of 307 notes Perfect on Expert at about 143 frames a second. All 13 styles were measured at full volume without clipping or silent gaps. Four random-input runs, 70 quick restarts, the Smidge Power rules, reduced motion, small windows, custom characters and the full run in a separate VS Code all passed.

Fixed in 1.4.3:

1. **T** The bonks stopped while Claude was still working: after a permission question was answered, and when one chat stopped while its background helpers or a second chat carried on. `claudeNow()` now also uses `Usage.working()`, which finds chats and helpers whose newest reply asked for another step.

Fixed in 1.4.2 (marked **T** where a test in `test/unit.js` guards it):

1. **T** A game in a second VS Code window could erase a best score. `mergeBests()` keeps the higher one.
2. **T** One broken entry in `save.json` stopped the dashboard from drawing. `tidy()` repairs or drops entries one by one.
3. **T** A damaged save was copied again on every read, filling the folder. It is now moved aside once.
4. **T** Problems from a similarly named folder appeared. `problems()` now uses `isInside()`.
5. **T** Bonk XP continued while the sidebar was hidden. `canSee()` checks real visibility.
6. **T** Connecting or disconnecting Claude in another window went unnoticed. It is re-checked when the window gets focus.
7. **T** `npm install` advice could name a stranger's project (`react-dom/client` is read by npm as a GitHub repository). `missingModule()` suggests the real package, and `PIP_NAMES` does the same for Python.
8. **T** zsh's "command not found" named the wrong command. Missing-package errors from modern Node are now explained too.
9. **T** Quests disappeared when the same Windows folder was opened with different capital letters. `samePath()` ignores case.
10. Changed files could be missing from "What changed?" in projects over 500 files. Files seen changing are now always included.
11. The keyboard lost its place on dashboard buttons at each redraw. Buttons carry `data-act` so focus returns.
12. Trophies overflowed in very narrow sidebars.
13. The game stayed softer after one slow spell. It now sharpens again in menus, waiting longer each time, and never during a song.
14. Saving retries briefly if another program, such as a virus scanner, holds the file.

Fixed in 1.4.1:

1. Holding Enter raced through menus. Repeats are now ignored outside play.
2. Holding Enter while changing a key assigned Enter by accident.
3. Ctrl could be chosen as a lane key. Ctrl, Alt, Windows, Esc and F keys are now refused.
4. Restart lost a new best score. `keepBest()` now runs on pause, restart and finish.
5. Notes ran about 2 seconds off after the sound stalled. Song time can no longer run ahead of the audio clock by more than 0.1 s.
6. Very fast clicks left pause and play in a broken state. The `turn` counter in `Conductor` now cancels outdated requests.
7. Moving a volume slider rebuilt the 3D picture. That now happens only when the effects setting changes.

Test results for v1.4.2 on 2026-12-28: 22 of 22 extension tests and 31 of 31 game tests pass, and the type check is clean. The robot hit 117 of 117 notes Perfect on Expert at about 144 frames a second at 1080p, on the computer described in section 5. Random input for 50 seconds found no impossible state, and the full run in a separate VS Code passed. Items 10 and 14 have no dedicated test.

---

## 7. Important technical decisions

### Extension

- **Honesty over decoration.** Without the hook link, the dashboard says it cannot see Claude. After five quiet minutes it stops claiming Claude is busy. When no error rule matches, it says so. Keep this behaviour in every new feature.
- **Hooks and chat files together decide whether Claude is busy.** Hook signals carry no chat id, so a Stop from one chat says nothing about the others. A newer unfinished reply overrides it. A helper's reply starts the bonks but never hides "waiting for your answer".
- **Rules, not AI, for explanations and suggestions.** This keeps them instant, private and offline.
- **Nothing goes online.** The extension makes no network requests. Links and Play Project open the user's own browser.
- **Official Claude Code features only.** Reactions use hooks, and messages are placed in the chat box for the user to send.
- **Hooks never slow Claude.** They run with `async: true` and a 5 second limit, and the script always exits with 0.
- **Only our own hooks are touched.** `removeHooks()` recognises them by script name and leaves all others as they were. An unusual settings file stops the change with an error.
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
- **Fill rate differs by level.** Expert has about five times more notes than Easy, so equal rates would keep it boosted most of the time. With the current rates a perfect player fills the meter in about 30 seconds on average on Normal, Hard and Expert and 36 on Easy (from 23 in the fastest styles to 46 in the calmest). The owner approved the earlier 25 to 36.
- **Old saves stay valid.** `cleanSettings()` adds the missing settings. If Space is already a lane key, Smidge Power uses B. `src/festival.js` repeats this rule for the dashboard card, so change both together.
- **Movement is a pure function of `Pose`.** Dancing uses song beats. Only breathing, blinking and gestures use real time. Dance moves are neutral at every 8-beat edge, and `motion.test.ts` limits lean, stretch and turning. Reduced motion always wins over "big" moves.
- **Seeded music.** The same seed gives the same song and chart. Restart reuses the seed; in Endless, Play again picks a new one.
- **Sections are written in order.** `ChartWriter.write()` throws if one is skipped, because patterns carry over. Old sections are discarded to keep memory steady.
- **Verses are deliberately quieter** (`power` 0.78) so choruses feel bigger.
- **Separate CSS file and classic script.** The webview's security policy blocks styles injected by JavaScript, hence `cssCodeSplit: false`. Browsers refuse module scripts opened from a folder, hence the IIFE format.
- **Saved data is always cleaned on load** by `cleanSettings()` and `cleanBests()`. A new setting needs a default, a cleaning rule and a control.
- **Reused objects.** Notes and particles are instanced or pooled, and HUD animations replay on the same element, to avoid creating objects during play.
- **Comfort.** Lights change slowly and never flash quickly. Reduced motion limits camera movement and character spins.

### Intentional duplicates

Smidge's colours and the pixel alphabet exist in both `media/mascot.js` and the game (`BlockSmidge.ts`, `PixelText.tsx`), because the two products share no build. Key names exist in both `src/festival.js` and `settings.ts`. Shop rules exist in `src/shop.js` and `shop.ts`. Change both copies together.

---

## 8. Recommended next steps

These are recommendations, not approved work. Confirm with the owner before starting.

1. **Get the owner's verdict on sound and timing.** Ask for a few songs on two difficulties. Tune styles in `song.ts`, instruments in `synth.ts` and windows in `difficulty.ts`.
2. **Move the useful temporary test scripts into the repository**, for example `smidge-festival/test/browser/`, before they are cleared. The most valuable are the headless Edge driver, the robot player, the random-input test and the VS Code test.
3. **Make one command build everything**: game tests, game build, extension tests, packing. This removes the risk of shipping an outdated game.
4. **Add a GitHub check** that runs both test suites on Windows for each push.
5. **Sort out licences** if the project will be shared: add a `LICENSE` file and notices for bundled libraries.
6. **Split `extension.js`** when it next needs a large change. The terminal watcher, file scanner and XP timers are natural pieces. Avoid doing this without a reason; it works and the startup order is delicate.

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
