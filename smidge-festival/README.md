# Smidge Festival

A 3D rhythm game with 48 songs, an endless mode and a shop full of hats, starring Smidge.

## Play

- **From smidge.vscode:** open the *Now* tab and press **Play** on the Smidge Festival card. *Focus Mode* in the menu puts VS Code's bars away, so the game has more room.
- **On its own:** double-click `start.cmd`. It opens the game in your browser. Close the black window to stop it.

Notes are drums that roll towards you. Press **D F J K** when they reach the pads, hold the key while a long ribbon runs in, and press two keys at once for drums tied by a rope. **Esc** pauses, and holding **R** starts the song over. You can change your keys in *Settings*.

New here? Smidge explains everything while you play your first song.

Want more? Turn on the **fifth lane** in *Settings*. It uses the **L** key, and its best results are kept apart from your normal ones.

Pressing a key when no note is near breaks your combo, and lots of extra presses lower your accuracy too. So hammering all the keys doesn't work.

### Ways to play

- **Song Select:** pick one of 48 songs and a difficulty, and play to the end for a grade from S to D. Rest on a song to hear a bit of it. The game keeps your best result for every song. The **level** from 1 to 12 tells you how hard it is, and you can sort the list by it. Afterwards you see how each part of the song went, and what you were close to.
- **Daily song:** one song a day, the same for everybody. Finish it on any difficulty with at least 40% accuracy for extra Smidgets. Play every day to grow your streak and the bonus.
- **Endless:** music that never stops. Choose a vibe (groovy, mixed or wild), or turn on *Speed climb*, where every song is a little faster than the last.

### Race yourself

Played a song before? Then the board at the top right shows whether you are ahead of your best score or behind it, all the way through. In Endless it counts down to your best.

Every song you finish also gets a stamp on your **Stamp card** (*Play*, *Stamp card*), with your grade on it. A full combo turns it gold. There is a card for each difficulty, with room for all 48 songs.

### Seven places

Every kind of music has its own place: a night market, a mushroom forest, a rainy neon city, a toy town, a dragon's castle, islands in the clouds and a back street. Play well and the place wakes up: lights go on, people come out to dance, and something big wakes up behind the houses.

### Smidgets and the shop

Finish songs to earn **Smidgets**. Harder songs pay more, and good grades and full combos pay extra. Endless pays a little for every song you clear. Stopping a picked song early pays nothing.

Spend them in the **Shop** on hats, colors and accessories. Eight things are for sale each day, and a countdown shows when the shop changes. *Everything* tells you when something comes back. What you buy is yours forever. Rest on something to see it on Smidge first. Six special things can't be bought, only earned: the shop shows how. Smidgets are only for fun and never cost real money.

### Dress up Smidge

*Customize* in the main menu is his dressing room. Everything you own hangs there, sorted into color, hat, face and body, and you can mix all of it. **Paint is free, in any color you like**, and patterns such as cow spots stay on top. Drag Smidge to turn him around, press *Surprise me* for a random outfit, and keep up to six favorites under *My looks*. The *Road* tab changes the colors of the road and the notes, and whether Smidge runs or sings.

### Smidge Power

Good hits light the ten **Smidge Power** lanterns beside the road. With five or more, press **Space** for double points until they go out. All ten last 15 seconds. If you already use Space for a lane, the key is **B** instead.

| | Points | On a ×4 combo | With Smidge Power too |
| --- | --- | --- | --- |
| Perfect | 100 | 400 | 800 |
| Great | 75 | 300 | 600 |
| Good | 50 | 200 | 400 |

### Comfort

Do your presses feel late or early? *Settings* has a **Tap test**: press along with a tick for 13 seconds and the game finds the right timing for you.

*Settings* also has **Smidge moves** (how big the dancing is), **Smidge Power glow** and **Visual effects**. If your computer is set to reduce motion, the game follows that too.

### Your progress

*Settings*, *Save file* puts your scores, Smidgets, clothes and settings in one file. Load it on another computer, or in the browser copy. Better scores always stay, so nothing gets lost.

## Music

- **39 original songs** and the whole Endless mode are written by the game itself, in 21 styles from piano house and midnight drift to glitch. Nothing is slower than 115 beats a minute.
- **7 classics**, played loudly by the game's own instruments: Canon in D, William Tell, the Fifth Symphony, Turkish March, In the Hall of the Mountain King, Für Elise and Can-Can.
- **2 recordings by Kevin MacLeod** (incompetech.com): Monkeys Spinning Monkeys and Pixelland. They are free to use under the [CC BY 4.0 license](https://creativecommons.org/licenses/by/4.0/), as long as he is named. We changed their length, volume and file type. The details are in `public/songs/LICENSE.txt` and on the *Credits* screen.

## Send it to a friend

In the main folder, run `node tools/share-game.js`. It makes one small file that opens in a browser, without the 2 recordings. Add `--full` for a bigger file with every song.

## Use your own Smidge

1. Put a 3D model (`.glb`) or a picture with a see-through background (`.png`) in `public/smidge`.
2. Open `src/smidge/config.ts` and write the file's name where it says `MY_SMIDGE`. (The clothes from the shop only fit the block Smidge.)
3. Make a new version (see below).

Your own Smidge shows up in VS Code and with `start.cmd`. *Open in browser* may still show the block Smidge, because browsers block some files opened straight from a folder.

If a model has animations with these words in their names, the game plays them: "run" or "walk", "sing" or "dance", "idle", "cheer", "boost". Without animations it still moves and dances as one piece.

## Where things are

| Folder | What it does |
| --- | --- |
| `src/music` | Writes the songs in all 21 styles, holds the song list and the famous songs, plays the instruments, and keeps the one shared clock |
| `src/game` | Turns the music into notes, judges your timing, runs Smidge Power, counts the Smidgets, picks the daily song, and reads the keyboard |
| `src/scene` | The 3D world: highway, the seven places and their people, particles, camera |
| `src/smidge` | Smidge's body, clothes and dance moves |
| `src/ui` | Menus, score display and settings, the game's own font, and all covers and small pictures |
| `test` | Automatic checks |
| `robots` | Programs that play the finished game in a hidden browser and look for mistakes |

Good places to start changing things: timing and difficulty names in `src/game/difficulty.ts`, note patterns in `src/game/chart.ts`, music styles at the top of `src/music/song.ts`, and the song list in `src/music/songs.ts`.

## Make a new version

In a terminal in this folder:

```
npm test
npm run build
```

The finished game goes to `media/festival`, where smidge.vscode finds it. Then run `tools\build.ps1` in the main folder and install the new `smidge-vscode.vsix`.

The game never goes online.
