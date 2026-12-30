# smidge.vscode

A cozy dark-fantasy arcade for VS Code, made for people learning to vibecode.

## Start here

1. Click the **ghost icon** on the far left, or **smidge** along the bottom edge.
2. Press **Set up my cozy workspace**. You get bigger text, less clutter, the dark theme, pixel icons, autosave, and Claude on the right.
3. Press **Connect to Claude** if you want the mascot to react to what Claude Code really does. If nothing shows up, start a new Claude chat.

## What is inside

| Part | What it does |
| --- | --- |
| Now | What you are working on, what Claude is doing, what changed, how to run it, what went wrong, what to do next |
| Quests | Your to-do list, with XP. *Give me 3 quests* picks some that fit your project. Tricky bugs become bosses |
| Inventory | Your projects and achievements |
| Help | Short answers and a guide to every panel |
| Smidge Festival | A 3D rhythm game with 48 songs, a daily song, an endless mode and outfits for Smidge. Press **Play** on its card in the *Now* tab |
| Theme Studio | Your own colors for the dashboard, the Lobby and Smidge's panel |
| Agent Hub | Claude Code, Codex, Copilot and other AI tools in one tab |
| Bottom edge | Your level, and whether Claude is working or needs you |
| Companion | Smidge, who gets bonked by a giant hammer every 10 seconds while Claude works, and whenever your own work earns XP |

**Beginner Mode** shows only Now, Themes and Help. **Arcade Mode** shows everything. Switch with the button at the top of the dashboard.

New here? Press **Ctrl+Shift+P**, type *First Steps* and press Enter for a short guide with pictures.

## How to earn XP

| What | XP |
| --- | --- |
| Finish a quest | 25, 50 or 100 |
| Defeat a boss | 150 |
| Work for 2 minutes (you or Claude) | 1 |
| Bonk Smidge | 1, at most once every 2 minutes |

Clicking Smidge himself makes him react, but gives no XP.

Work only counts while you are using VS Code or Claude is busy. To add your own quest ideas, edit `src/ideas.js`.

## Smidge Festival

Press **Play** or the picture on the Smidge Festival card, or **Change keys** to pick your own keys. When five of the ten Smidge Power lanterns are lit, press **Space** for double points. Finishing songs earns Smidgets, play money for hats, colors and accessories in the game's shop, which has new things every day. The game saves your settings, best scores and Smidgets by itself. Two of the songs are recordings by Kevin MacLeod (incompetech.com), used under the CC BY 4.0 license. The *Credits* screen in the game has the details.

*Open in browser* starts the same game outside VS Code. That copy keeps its own keys and scores.

**New computer?** In the game, open *Settings*, then *Save file*, and press **Save my game**. Take the file with you and press **Choose a file** on the other computer. It also works between VS Code and the browser copy. Your XP and quests are not in that file.

**Focus Mode** gives the game more room. Press *Focus Mode* in the game's menu or pause screen, or the screen button at the top right of its tab. The side bars and the panel at the bottom go away, and *Leave Focus Mode* brings back the ones that were open. If the game pauses meanwhile, press *Resume*: your song and points are still there. For the whole screen press **F11** as well. No setting of VS Code is changed.

The game's source code is in the `smidge-festival` folder, with its own README.

## Theme Studio

Press **Theme Studio** on the *Make it yours* card in the Now tab, or press **Ctrl+Shift+P** and type *Open Theme Studio*.

- Start with one of six ready palettes, or change one color at a time with the color picker or a code like `#ffc95c`.
- The preview on the page changes right away. The real panels change when you press **Save**. Your colors are still there after a restart.
- It tells you when words would be hard to read.
- **Reset** puts one color back, **Reset all** puts everything back.
- **Export** makes a small file with your colors, and **Import** opens one. That is how you share a palette with a friend.

It only changes smidge.vscode's own panels. VS Code's colors, your settings, your XP and the game stay as they are. In a high contrast theme your palette rests, so everything stays readable.

## Agent Hub

Press **Agent Hub** on the *AI tools on this computer* card in the Now tab, or press **Ctrl+Shift+P** and type *Open Agent Hub*.

It shows which AI tools are on your computer: Codex, Claude Code, GitHub Copilot, Antigravity, Gemini CLI, Grok Build, Qwen Code, OpenCode and Aider. With **Add your own** you can add another one.

- **Open in the terminal** starts the tool in a real terminal. This works with all of them.
- **New chat** is a quick chat for Codex, Claude Code, Copilot and Antigravity. It is text only. The tool can't ask you for a yes there, so what would need your yes does not happen.
- **Nothing starts by itself.** Before the first start in a folder you see exactly what will run and where, and you press *Start* or *Cancel*.
- The hub never uses the switches that turn off a tool's own questions.
- Your chats stay only while VS Code is open. The hub never saves them.

You need the tools and their accounts yourself. *How to get it* shows you the page of the maker. **Not tried yet** means that nobody could test it here with the real tool. So far only Claude Code was tried for real.

Your questions go to the AI service of the tool you choose, the same way as without smidge.vscode.

## Put things back

- **The original colors:** Theme Studio > *Reset all*.
- **My old settings:** Help tab > *Put my old settings back*.
- **Claude connection:** Help tab > *Disconnect from Claude*. Do this before uninstalling.
- **Remove everything:** do both steps above, then open Add-ons (Extensions), find smidge.vscode, and press Uninstall.

## Good to know

- VS Code doesn't allow add-ons to rename its own panels, so the friendly names (My Files, Command Center, Things to Fix) are used inside smidge.vscode.
- A VS Code theme can only change colours. The glow, pixel fonts and animations appear in smidge.vscode's own panels.
- Setting up the cozy workspace hides VS Code's built-in AI chat (Copilot) so only Claude is on the right. To bring back just that, turn off `chat.disableAIFeatures` in Settings.
- Error explanations and next steps come from simple rules, not AI. When a rule doesn't fit, it says so.
- smidge.vscode sees problems in files you open and in commands started with Play Project. In other terminals, Windows' script safety setting can stop it from seeing errors.
- Play Project allows local scripts in its own terminal only (Microsoft's "RemoteSigned" level). Your computer's setting is not changed.
- Reactions to Claude work on Windows. They use Claude Code hooks, which are added to your Claude Code settings only when you press Connect.
- The hook saves the time, event, tool name, file name and project folder on this computer. It doesn't save messages or code, and nothing goes online.
- Token counts come from Claude Code's chat files on this computer, and limits from its last saved check. smidge.vscode reads only the numbers and never goes online. These files aren't an official format, so a Claude Code update could make the card go blank. `/usage` in the Claude chat is always the final word.
- Your XP lives in `save.json` in the extension's storage folder.

## Changing it

Open this folder in VS Code and press **F5** to try your changes in a second window.

To draw the icons, run the quick tests and make a new installable file:

```
powershell -ExecutionPolicy Bypass -File tools\build.ps1
```

Then in Add-ons, open the `...` menu and choose **Install from VSIX**.

To check everything, also the game, and pack it (needs Node.js, about 2 minutes):

```
node tools/verify.mjs
```
