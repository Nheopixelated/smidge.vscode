# smidge.vscode

A cozy, dark pixel-art home inside VS Code, made for people who are learning to build things with AI. You get a dashboard in plain English, quests with XP, themes, a rhythm game, and Smidge, a small blue mascot in a wizard hat.

![The dashboard with Smidge, the level and the next thing to do](media/guide/home.jpg)

**You don't need Claude Code or any other AI tool.** The dashboard, quests, themes and the game work without one. With Claude Code, Smidge also shows what it is doing.

## Start here

1. Click the **ghost icon** on the far left, or **smidge** along the bottom edge.
2. If you like, press **Set up my cozy workspace**. You get bigger text, less clutter, the dark theme, pixel icons, autosave, and Claude on the right. Your own settings are saved first, and one button puts them back.
3. If you use Claude Code, press **Connect to Claude**. Then Smidge reacts to what it really does. If nothing shows up, start a new Claude chat.

For a short guide with pictures, press **Ctrl+Shift+P**, type *First Steps* and press Enter.

## What is inside

| Part | What it does |
| --- | --- |
| Now | What you are working on, what Claude is doing, what changed, how to run it, what went wrong, what to do next |
| Quests | Your to-do list, with XP. *Give me 3 quests* picks some that fit your project. Tricky bugs become bosses |
| Inventory | Your projects and achievements |
| Help | Short answers and a guide to every panel |
| Smidge Festival | A 3D rhythm game with 48 songs, a daily song, an endless mode and outfits for Smidge. Press **Play** on its card in the *Now* tab |
| Themes | Nine ready themes, and Theme Studio for your own colors of VS Code, the panels and Smidge |
| Agent Hub | Claude Code, Codex, Copilot and other AI tools in one tab |
| Bottom edge | Your level, and whether Claude is working or needs you |
| Companion | Smidge, who gets bonked by a giant hammer every 10 seconds while Claude works, and whenever your own work earns XP |

**Beginner Mode** shows only Now, Themes and Help. **Arcade Mode** shows everything. Switch with the button at the top of the dashboard.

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

![Smidge runs beside the notes in the rhythm game](media/guide/festival.jpg)

Press **Play** or the picture on the Smidge Festival card, or **Change keys** to pick your own keys. When five of the ten Smidge Power lanterns are lit, press **Space** for double points. Finishing songs earns Smidgets, play money for hats, colors and accessories in the game's shop, which has new things every day. The game saves your settings, best scores and Smidgets by itself. Two of the songs are recordings by Kevin MacLeod (incompetech.com), used under the CC BY 4.0 license. The *Credits* screen in the game has the details.

*Open in browser* starts the same game outside VS Code. That copy keeps its own keys and scores.

**New computer?** In the game, open *Settings*, then *Save file*, and press **Save my game**. Take the file with you and press **Choose a file** on the other computer. It also works between VS Code and the browser copy. Your XP and quests are not in that file.

**Focus Mode** gives the game more room. Press *Focus Mode* in the game's menu or pause screen, or the screen button at the top right of its tab. The side bars and the panel at the bottom go away, and *Leave Focus Mode* brings back the ones that were open. If the game pauses meanwhile, press *Resume*: your song and points are still there. For the whole screen press **F11** as well. No setting of VS Code is changed.

The game's source code is in the `smidge-festival` folder, with its own README.

## Theme Studio

![Theme Studio with nine ready themes and a preview of VS Code](media/guide/themes.jpg)

Open the **Themes** tab of the dashboard. There you pick one of nine ready themes or a look for Smidge. **Open Theme Studio** brings you to the big page, where you can change every color yourself. (Or press **Ctrl+Shift+P** and type *Open Theme Studio*.)

A theme has up to three parts:

| Part | What it colors |
| --- | --- |
| Panels | The dashboard, the Lobby and Smidge's panel |
| VS Code | The editor, the lists, the tabs, the terminal and more |
| Smidge | His body, hat, eyes and so on, only in VS Code. In the game he keeps the clothes you gave him there |

- **Looking is free.** A click on a theme only shows it on the page. VS Code itself stays as it is.
- **Before VS Code changes, you are asked.** The question says which settings change and where: in all your projects, or only in this one. *Cancel* changes nothing.
- **There is a way back.** *Back to ...* returns to how it was before the last theme. *Put my old VS Code colors back* on the *Files* tab takes out what Theme Studio changed in VS Code. What you changed in the settings yourself stays.
- **Your own themes:** save up to 30, copy a ready one, and give them names. The ready ones can't be deleted.
- **Files:** *Export* makes a small file with a theme, and *Import* opens one from a friend. A file can only bring colors. You see it first, and nothing changes until you say so.
- It tells you when words would be hard to read. You decide.

What it can't do:

- VS Code doesn't let add-ons color everything, for example the pages of other add-ons.
- The colors of code words come with the nine ready themes. You can't change them one by one here.
- Only for this project means a file, `.vscode/settings.json`, in your project folder. Others can get it when you share the project.
- When you have written comments inside `workbench.colorCustomizations` in your settings, VS Code removes them when an add-on changes that part. The question tells you.
- In a high contrast theme the panels use the colors of that theme, so everything stays readable.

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

- **The colors from before the last theme:** Themes tab > *Back to ...*.
- **The old colors of VS Code:** Theme Studio > *Files* > *Put my old VS Code colors back*. Do this before uninstalling.
- **The original colors of the panels:** Theme Studio > *Files* > *Reset the panels*. *Classic Smidge* beside it brings back his dark blue.
- **My old settings:** Help tab > *Put my old settings back*.
- **Claude connection:** Help tab > *Disconnect from Claude*. Do this before uninstalling.
- **Remove everything:** do the steps above, then open Add-ons (Extensions), find smidge.vscode, and press Uninstall.

## Your privacy

- **smidge.vscode never goes online by itself.** It has no accounts, no tracking and no ads. Links open in your browser only after you click them.
- **Your progress stays on this computer**, in VS Code's own folder for add-ons.
- **The AI tools do go online.** When you use Claude Code, Codex or another tool, your questions go to its maker, the same way as without smidge.vscode.
- **What it changes, and only after you press a button:** VS Code settings (cozy workspace, themes), and the settings of Claude Code when you press *Connect to Claude*. Both are backed up first.

## What it runs on

- Made and tested on **Windows 10** with VS Code 1.151. It also ran fine in 1.100, the oldest version it supports.
- **macOS and Linux:** nobody has tried it there yet. Smidge's reactions to Claude Code are only for Windows.
- Projects on another computer (SSH, WSL, containers) and VS Code in the browser are not supported.

## Something doesn't work?

1. Press **Ctrl+Shift+P**, type *Check smidge.vscode for Problems* and press Enter. The list says what is fine and what you can do about the rest.
2. Still stuck? Write to us on the [Issues page](https://github.com/Nheopixelated/smidge.vscode/issues). *Copy for a bug report* in that list copies only versions, yes and no, and nothing private.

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
