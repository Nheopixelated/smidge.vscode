// Real recordings. The sound is a file that is only loaded when needed. Its beat map, made by
// tools/prepare-songs, says which sound happens when, so the notes can follow it.
import carefree from './maps/carefree.json';
import elevator from './maps/local-forecast-elevator.json';
import monkeys from './maps/monkeys-spinning-monkeys.json';
import pixelland from './maps/pixelland.json';
import snitch from './maps/sneaky-snitch.json';
import type { Part, Section, SectionKind } from './song';
import type { SongInfo } from './songs';
import type { SongSource } from './source';

declare global {
  interface Window { __SONGS__?: Record<string, string> } // sound files as text, put here by songs/<id>.js
}

interface BeatMap {
  bpm: number;
  sections: {
    kind: string; bars: number;
    key: number; scale: string; chords: string; // one digit for each bar
    events: (string | number)[][]; // part, step, milliseconds after that step, length in milliseconds, pitch, loudness in percent
  }[];
}
const MAPS: Record<string, BeatMap> = {
  'monkeys-spinning-monkeys': monkeys,
  'sneaky-snitch': snitch,
  carefree,
  'local-forecast-elevator': elevator,
  pixelland
};
const SCALES: Record<string, number[]> = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };

export function openRecording(info: SongInfo): SongSource {
  const map = MAPS[info.id];
  if (!map) throw new Error(`There is no recording called ${info.id}`);
  const step = 60 / map.bpm / 4;
  const sections: Section[] = [];
  const add = ({ kind, bars, key, scale, chords, events }: BeatMap['sections'][number]) => {
    const start = sections.at(-1)?.end ?? 0;
    sections.push({
      index: sections.length, song: 0, title: info.title, style: info.style, kind: kind as SectionKind, bars, bpm: info.bpm, step, start, end: start + bars * 16 * step,
      harmony: [...chords].map((chord) => ({ key, scale: SCALES[scale], chord: Number(chord) })),
      events: (events as [Part, number, number, number, number, number][]).map(([part, at, late, length, pitch, vel]) =>
        ({ part, step: at, time: Math.max(start, start + at * step + late / 1000), dur: length / 1000, pitch, vel: vel / 100 }))
    });
  };
  map.sections.forEach(add);
  const outro = map.sections.at(-1)!;
  return {
    endsAt: sections.at(-1)!.end,
    section(index) {
      while (sections.length <= index) add({ ...outro, events: [] }); // the game looks ahead, so there must always be something to find
      return sections[index];
    },
    forgetBefore() {} // the whole song is small enough to keep
  };
}

// The sound file as text. In the big file for friends it is already inside the page, and stays there.
async function readSong(id: string): Promise<string> {
  const inside = window.__SONGS__?.[id];
  if (inside) return inside;
  // A script, because pages opened by double-clicking may not read other files in any other way
  const script = document.createElement('script');
  script.src = `${window.__FESTIVAL_BASE__ ?? './'}songs/${id}.js`;
  const nonce = document.querySelector<HTMLScriptElement>('script[nonce]')?.nonce; // VS Code only runs scripts that know this word
  if (nonce) script.nonce = nonce;
  try {
    await new Promise((done, failed) => {
      script.onload = done;
      script.onerror = () => failed(new Error(`The sound of ${id} could not be loaded`));
      document.head.append(script);
    });
  } finally { script.remove(); }
  const text = window.__SONGS__?.[id];
  if (!text) throw new Error(`The sound of ${id} is broken`);
  delete window.__SONGS__![id]; // millions of letters that are not needed any more
  return text;
}

async function decode(ctx: BaseAudioContext, id: string): Promise<AudioBuffer> {
  if (!MAPS[id]) throw new Error(`There is no recording called ${id}`);
  const text = await readSong(id);
  return ctx.decodeAudioData(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer);
}

const loading = new Map<string, Promise<AudioBuffer>>(); // asked for twice, loaded once
let wanted = ''; // the latest song somebody asked for
let ready: { id: string; sound: AudioBuffer } | null = null;

// Keeps the latest one ready, so Play again starts at once
export async function loadRecording(ctx: BaseAudioContext, id: string): Promise<AudioBuffer> {
  wanted = id;
  if (ready?.id === id) return ready.sound;
  let work = loading.get(id);
  if (!work) {
    work = decode(ctx, id).finally(() => loading.delete(id));
    loading.set(id, work);
  }
  const sound = await work;
  if (wanted === id) ready = { id, sound };
  return sound;
}
