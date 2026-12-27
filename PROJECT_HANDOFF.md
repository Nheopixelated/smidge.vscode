# Project handoff: The Cursed Arcade and Smidge Festival

**Audience:** an AI assistant taking over as technical reviewer and prompt engineer.
**Last updated:** 2026-12-28, for extension v1.4.2 and game v1.0.0.
**State:** both products are complete and working. Nothing is half-built.

This repository holds two connected products:

1. **The Cursed Arcade**: a VS Code extension for people learning to code with AI. It adds a theme, pixel icons, a plain-English dashboard, quests with XP, and Smidge, an animated mascot that reacts to Claude Code.
2. **Smidge Festival**: a 3D rhythm game with endless generated music. It has its own source folder and is shipped inside the extension.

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
| game to extension | `{type:'festival-save', data:{settings, bests}}` | Save game data. Rejected if not an object or over 20,000 characters. Best scores are merged, highest wins |
| extension to game | `{type:'festival-open', screen:'settings'}` | Show Settings in a game that is already open |
| extension to game | `{type:'festival-visible', visible}` | Tab shown or hidden. Pauses the music |

Timers and delays in `extension.js`:

| Job | Interval |
| --- | --- |
| Check whether to bonk while Claude works (a bonk every 10 s) | 1 s |
| Count work time towards XP | 20 s |
| Recount tokens and limits, while a panel is visible | 30 s |
| Stop claiming Claude is busy after 5 quiet minutes | 60 s |
| Wait after file changes / diagnostics / game saves | 700 / 800 / 400 ms |

### Where data lives

| Data | Place | Notes |
| --- | --- | --- |
| XP, quests, bosses, achievements, projects | `save.json` in the extension's global storage folder | Atomic write through a temp file. Re-read before each change. Each entry is checked by `tidy()`. A damaged file is moved aside |
| Claude activity | `claude/signals.jsonl` in global storage | One JSON line per event. Restarted after about 200 KB |
| Cozy settings backup | `globalState` key `cozyBackup`, plus a readable copy in `backups/` | Key `cozyTodo` lets an interrupted setup finish later |
| Game settings and best scores (VS Code) | `globalState` key `festival` | Sent to the page as `window.__FESTIVAL_DATA__` |
| Game settings and best scores (browser) | `localStorage` key `smidge-festival` | Separate from the VS Code copy, by design |
| Claude Code hooks | Claude Code's own `settings.json` | Changed only after the owner presses Connect. A timestamped backup is made beside it |

Personal progress is not in Git.

### Game

Stack: React 19, TypeScript 7, Three.js 0.188, Vite 8, Vitest 5 and the Web Audio API.

```
SongWriter (seed) ──> Section.events ──┬──> Conductor.pump() ──> Band (speakers)
                                       └──> ChartWriter ──> Judge.notes
Conductor.songTime() = the only clock ──> Judge, Highway, Backdrop, Smidge, camera
Keyboard (event.timeStamp) ──> Input ──> Conductor.songTimeAt() ──> Judge
Judge events ──> Game.react() ──> sounds, sparks, HUD store ──> React
```

- `src/game/Game.ts` is the coordinator. It owns the screen state, the frame loop, saving, pausing and the per-frame `View` object given to the 3D stage.
- React draws menus and the HUD only. The 3D scene is plain Three.js in one canvas behind it. The two share state through `Store`, a small observable read with `useSyncExternalStore`.
- Screens: `title`, `main`, `play`, `customize`, `settings`, `help`, `playing`, `paused`, `countdown`, `results`.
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
| `festival.js` | `Festival`: opens the game tab, saves its data, supplies the dashboard card |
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
| `test/unit.js` | 22 extension tests using Node's built-in runner and a stand-in `vscode` module |
| `tools/build.ps1` | Draws icons, runs extension tests, packs the installer |
| `tools/package.js` | Hand-written `.vsix` packer. Only paths in `INCLUDE` are shipped |

### `smidge-festival/`: game source

| File | Purpose |
| --- | --- |
| `src/main.tsx` | Starts the game. `?debug` in the address exposes `window.festival` |
| `src/settings.ts` | Defaults, colour presets, validation, load and save, keybind rules |
| `src/music/song.ts` | `SongWriter`: endless seeded songs, five styles, melodies, sections |
| `src/music/synth.ts` | `Band`: every instrument, Smidge's voice, effects, limiter |
| `src/music/conductor.ts` | `Conductor`: the shared clock, sound scheduling, pause and resume |
| `src/game/Game.ts` | Coordinator (see section 1) |
| `src/game/chart.ts` | `ChartWriter`: song events to notes, with a recipe per difficulty |
| `src/game/judge.ts` | `Judge`: timing, score, combo, holds. No graphics |
| `src/game/difficulty.ts` | Names, colours, timing windows, strict flag |
| `src/game/input.ts` | Keyboard to lanes, with exact press times |
| `src/game/store.ts` | Small observable store and React hook |
| `src/scene/Stage.ts` | Renderer, camera, bloom, automatic sharpness reduction |
| `src/scene/highway.ts` | Road shader, notes (instanced), pads, key labels |
| `src/scene/backdrop.ts` | Sky, equaliser city, roadside props, beams, runner strip, singer stage, crowd |
| `src/scene/effects.ts` | Reused pool of 1,400 sparks and 20 rings |
| `src/scene/blocks.ts`, `view.ts` | Coloured-box geometry helper; the per-frame `View` type and lane sizes |
| `src/smidge/config.ts` | `MY_SMIDGE`: the one line to change for a custom character |
| `src/smidge/types.ts` | `Performer` interface and `Pose` |
| `src/smidge/motion.ts` | Dance and run movement shared by all characters |
| `src/smidge/BlockSmidge.ts`, `ModelSmidge.ts`, `SpriteSmidge.ts` | Built-in block body, `.glb` loader, `.png` loader |
| `src/ui/App.tsx` | Chooses the screen, arrow-key navigation, Esc handling |
| `src/ui/Screens.tsx` | All menus, settings, customize, help, pause, results |
| `src/ui/Hud.tsx`, `PixelText.tsx`, `festival.css` | Score display, pixel lettering, styling |
| `public/smidge/` | Where a custom character file goes |
| `test/` | 31 tests: music and charts, judging, settings, random play |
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
- **Smidge Festival card**: Play, Change keys, Open in browser, plus current keys and best scores.

### Game

- **Endless music.** Each song is 48 bars: intro 4, verse 8, build 4, chorus 8, break 4, verse 8, build 4, chorus 8. Five styles (electronic, chiptune, synthwave, dance, retro arcade) each appear once in every five songs.
- **Four difficulties**, each with its own note rules and patterns:

| | Perfect / Great / Good (ms) | Notes per second | Doubles | Stray press breaks combo |
| --- | --- | --- | --- | --- |
| Easy | 70 / 120 / 170 | about 1.3 | about 3% | no |
| Normal | 55 / 100 / 145 | about 2.9 | about 5% | no |
| Hard | 45 / 80 / 120 | about 4.3 | about 8% | yes |
| Expert | 32 / 60 / 90 | about 6.4 | about 18% | yes |

  The density figures come from the test suite, using three seeds and 40 sections each.
- **Scoring**: Perfect 100, Great 75, Good 50. The multiplier rises every 10 notes to ×4. Holds pay 120 points a second before the multiplier. Releasing a hold early only stops the pay.
- **No failing.** A run ends from Pause, then Main menu, which shows results. Best scores are also saved on pause and restart.
- **Melody ducking**: the tune gets quieter after a miss and returns on the next hit.
- **Runner mode** (Smidge runs beside the road) and **Singer mode** (Smidge sings on a stage, with the mouth following the melody).
- **Settings**: four keys, note speed, music and effects volume, timing offset from −250 to +250 ms, note and road colours, visual effects level, character mode.
- **Timing help**: results show the average early or late amount and offer a one-click correction.
- **Pause** freezes music and notes together and resumes after a 3-2-1. Losing focus or hiding the tab pauses automatically.
- **Custom character** from a `.glb` or `.png`, with the block Smidge as fallback.

---

## 4. Features currently being developed

**None.** No branch, stub or partial feature is waiting to be finished. Do not assume that the ideas in section 8 were approved.

One question is open, and only the owner can answer it: whether the music sounds good and the timing feels right. The owner has not reported on either yet.

---

## 5. Known bugs and unresolved issues

Mark entries **Confirmed** (reproduced) or **From code** (found by reading only).

### Bugs

No confirmed bug is open. Everything found in the 2026-12-28 review was fixed in v1.4.2 (section 6).

### Limitations

- **Claude reactions work only on Windows**, because the hook is a PowerShell script. macOS and Linux are untested overall.
- **Remote folders** (WSL, SSH, containers) are not recognised. Only `file:` folders count.
- **Multi-folder workspaces**: only the first folder is treated as the project.
- **Quests belong to a folder path.** Moving or renaming the project hides its quests and bosses.
- **Uninstalling without disconnecting** leaves the hooks in Claude Code's settings. The README warns about this; nothing cleans up automatically.
- **If the graphics card resets during a song**, the picture goes black and then returns by itself (tested), but the song keeps playing, so notes are missed meanwhile.
- **Two open games do not update each other live.** Records merge safely when saved, but settings follow whichever window saved last, and a game shows records from other windows only after reopening.
- **Settings backups accumulate** beside Claude Code's `settings.json` and may contain private values. They are never removed.
- **Token and limit figures depend on unofficial Claude Code files.** A Claude Code update could blank the card. The code is written to show nothing in that case.
- **Terminal errors** need VS Code's shell integration, which some terminals lack.
- **Best scores reward long runs.** Songs never end and nobody can fail, so score grows with time. Accuracy and combo are saved with the best-scoring run only.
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
| Commit titled "Fix save, score and dashboard bugs..." | 1.4.2 | Bug-fix release (details below), and this file |
| `f62e075` | 1.4.1 | Bug-fix release for the game (details below) |
| `f247596` | 1.4.0 | Finished the game and connected it to the dashboard: `src/festival.js`, the card, and the build into `media/festival` |
| `623303a` | 1.3.0 | Added `.gitignore` and the unfinished game source |
| `557845a` | 1.3.0 | First upload of the extension |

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
- **Seeded music.** The same seed gives the same song and chart. Restart reuses the seed; Play again picks a new one.
- **Sections are written in order.** `ChartWriter.write()` throws if one is skipped, because patterns carry over. Old sections are discarded to keep memory steady.
- **Verses are deliberately quieter** (`power` 0.78) so choruses feel bigger.
- **Separate CSS file and classic script.** The webview's security policy blocks styles injected by JavaScript, hence `cssCodeSplit: false`. Browsers refuse module scripts opened from a folder, hence the IIFE format.
- **Saved data is always cleaned on load** by `cleanSettings()` and `cleanBests()`. A new setting needs a default, a cleaning rule and a control.
- **Reused objects.** Notes and particles are instanced or pooled, and HUD animations replay on the same element, to avoid creating objects during play.
- **Comfort.** Lights change slowly and never flash quickly. Reduced motion limits camera movement and character spins.

### Intentional duplicates

Smidge's colours and the pixel alphabet exist in both `media/mascot.js` and the game (`BlockSmidge.ts`, `PixelText.tsx`), because the two products share no build. Key names exist in both `src/festival.js` and `settings.ts`. Change both copies together.

---

## 8. Recommended next steps

These are recommendations, not approved work. Confirm with the owner before starting.

1. **Get the owner's verdict on sound and timing.** Ask for a few songs on two difficulties. Tune styles in `song.ts`, instruments in `synth.ts` and windows in `difficulty.ts`.
2. **Move the useful temporary test scripts into the repository**, for example `smidge-festival/test/browser/`, before they are cleared. The most valuable are the headless Edge driver, the robot player, the random-input test and the VS Code test.
3. **Make one command build everything**: game tests, game build, extension tests, packing. This removes the risk of shipping an outdated game.
4. **Add a GitHub check** that runs both test suites on Windows for each push.
5. **Sort out licences** if the project will be shared: add a `LICENSE` file and notices for bundled libraries.
6. **Split `extension.js`** when it next needs a large change. The terminal watcher, file scanner and XP timers are natural pieces. Avoid doing this without a reason; it works and the startup order is delicate.
7. **Consider a fairer best score**, such as score per song or a fixed-length mode. This changes the design, so the owner should decide.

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
