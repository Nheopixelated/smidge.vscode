# Robots

Small programs that play the finished game in a hidden browser window and check it. They find things that the tests in `test` can't see.

You need Node.js and Microsoft Edge (or set `BROWSER` to the program file of Chrome). Nothing has to be installed, nothing goes online, and your own scores stay as they are, because the hidden browser has its own empty storage.

```
npm run build
npm run robots              all of them, about 6 minutes
npm run robots -- saves     only one
```

| Robot | What it checks |
| --- | --- |
| `speed` | Frame rate and memory in the fastest song on Expert. Close other programs first |
| `random` | Random keys, clicks and interruptions, and whether the game ever gets into an impossible state |
| `five` | The fifth lane, and that its records stay apart |
| `saves` | Old, broken and new saves, and two tabs |
| `savefile` | Saving your game to a file and loading it on an empty computer |
| `taptest` | The tap test finds a delay of 70 ms |
| `endless` | The note after each song, and Speed climb |
| `preview` | Previews in the song list |
| `end` | Awkward moments in the last seconds of a song |
| `card` | The stamp card, and racing your best score |
| `again` | Holding R starts a song over, and only when it should |
| `first` | Smidge explains the game in your first song, and only there |
| `loading` | Recordings that load slowly or not at all |
| `mash`, `stray` | Hammering all keys must not pay, and a late extra press must not hurt |
| `arrows` | Walking through the shop with the arrow keys |
| `dress` | The dressing room: mixing clothes, paint, turning Smidge, kept looks, and all of it after a reload |

Not part of `npm run robots`:

- `node robots/pictures.cjs my-folder 1366 768 singer` takes a picture of every menu and all seven places.
- `vscode.cjs` installs the packed extension in a separate, throwaway VS Code and plays there. Pack it first with `tools\build.ps1`, then run `powershell -ExecutionPolicy Bypass -File robots\vscode.ps1`. Don't touch the mouse while it runs.

In a browser console, `index.html?debug` gives you the same handle the robots use: `window.festival`.
