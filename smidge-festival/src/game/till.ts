// The till: knows which coins and purchases are really stored, and which are still on their way.
// Inside VS Code saving takes a moment, so what you see is what is stored plus what is still on its way.
import { cleanPurse, withGain, type Gain, type Purse, type Refusal } from './coins';

// What the place that stores the purse says back. n = which save it is about
export interface Answer { n: number; purse: unknown; saved: boolean; refused: Refusal | null }
const PATIENCE = 6000; // milliseconds to wait for an answer about a purchase

export class Till {
  buying = ''; // id of the item that is being bought
  private since = 0;
  private count = 0;
  private real: Purse;
  private sent: { n: number; gain: Gain }[] = [];
  private owed: Gain = {}; // could not be stored, so it goes along with the next save

  // send: stores it. Gives the answer at once, or nothing when it comes later through answer()
  constructor(start: Purse, private send: (n: number, gain: Gain) => Answer | void, private changed: (purse: Purse) => void, private bought: (id: string, refused: Refusal | null) => void) { this.real = start; }

  save(gain: Gain = {}) {
    const all: Gain = { ...gain };
    if (this.owed.coins) all.coins = (gain.coins ?? 0) + this.owed.coins;
    if (this.owed.day && !gain.day) all.day = this.owed.day;
    this.owed = {};
    const n = ++this.count;
    this.sent.push({ n, gain: all });
    if (all.buy) { this.buying = all.buy.id; this.since = Date.now(); }
    this.changed(this.purse);
    const answer = this.send(n, all);
    if (answer) this.answer(answer);
  }

  // A save file was loaded: this is what is stored from now on
  restock(purse: Purse) { this.real = purse; this.changed(this.purse); }

  get purse() { return [...this.sent.map((s) => s.gain), this.owed].reduce(withGain, this.real); }

  answer({ n, purse, saved, refused }: Answer) {
    const about = this.sent.find((s) => s.n === n)?.gain;
    if (!about) return;
    this.sent = this.sent.filter((s) => s.n > n);
    this.real = cleanPurse(purse);
    if (!saved) this.owed = { coins: (this.owed.coins ?? 0) + (about.coins ?? 0), day: about.day ?? this.owed.day };
    this.changed(this.purse);
    if (!about.buy) return;
    if (this.buying === about.buy.id) this.buying = '';
    this.bought(about.buy.id, refused);
  }

  // No answer at all: stop waiting. If it was sold after all, a late answer still counts
  tick(now = Date.now()) {
    if (!this.buying || Math.abs(now - this.since) < PATIENCE) return;
    const id = this.buying;
    this.buying = '';
    this.bought(id, 'storage');
  }
}
