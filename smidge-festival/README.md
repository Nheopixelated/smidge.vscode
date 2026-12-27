# Smidge Festival

A 3D rhythm game with endless music, starring Smidge.

## Play

- **From the Cursed Arcade:** open the *Now* tab and press **Play** on the Smidge Festival card.
- **On its own:** double-click `start.cmd`. It opens the game in your browser. Close the black window to stop it.

Press **D F J K** when the notes reach the pads. You can change all four keys in *Settings*. **Esc** pauses.

## Use your own Smidge

1. Put a 3D model (`.glb`) or a picture with a see-through background (`.png`) in `public/smidge`.
2. Open `src/smidge/config.ts` and write the file's name where it says `MY_SMIDGE`.
3. Make a new version (see below).

Your own Smidge shows up in VS Code and with `start.cmd`. *Open in browser* may still show the block Smidge, because browsers block some files opened straight from a folder.

If a model has animations with "run" and "sing" or "dance" in their names, the game plays them.

## Where things are

| Folder | What it does |
| --- | --- |
| `src/music` | Writes the songs, plays the instruments, and keeps the one shared clock |
| `src/game` | Turns the music into notes, judges your timing, and reads the keyboard |
| `src/scene` | The 3D world: highway, lights, particles, camera |
| `src/smidge` | Smidge's body and dance moves |
| `src/ui` | Menus, score display and settings |
| `test` | Automatic checks |

Good places to start changing things: timing and difficulty names in `src/game/difficulty.ts`, note patterns in `src/game/chart.ts`, and music styles at the top of `src/music/song.ts`.

## Make a new version

In a terminal in this folder:

```
npm test
npm run build
```

The finished game goes to `media/festival` in the Cursed Arcade. Then run `tools\build.ps1` in the main folder and install the new `cursed-arcade.vsix`.

The music is written by the game's own code, so it is free to use. The game never goes online.
