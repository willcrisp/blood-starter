// The music: soft pieces for the screens before a run and for flying, and a track of its own for each of the large ones. It has a slider of its own (`volume.js`), and is kept below all that happens on board.
//
// Whoever knows what goes on says so with `tune`, as often as they like, and everything else is done here: loading, fading, and going round. A track of one of the large ones begins before it is there, so that it breaks loose
// (`drop`) in the moment in which it comes. docs/sounds.md says where they are from, and `scripts/music.sh` cuts them.

import { KINDS } from "./bosses.js";
import { COMING } from "./clock.js";
import { hears, musicOf } from "./sound.js";

/** How loud soft pieces, the smaller fights and the large ones are. All files are equally loud. */
const SOFT = 0.22, FIGHT = 0.4, LARGE = 0.6;
/** Each has its `files`, one after another with `rests` seconds of silence between them. Or it has one that goes `round` from the first second to the second, as in `scripts/music.sh`, and `drop` is when it breaks loose. */
export const TRACKS = {
  menu: { files: ["menu"], loud: SOFT, rests: 6 },
  calm: { files: ["calm-1", "calm-2"], loud: SOFT, rests: 25 },
  guard: { files: ["guard"], loud: FIGHT, round: [0, 88.615], drop: 0 },
  raider: { files: ["raider"], loud: LARGE, round: [16.4, 136.4], drop: 14.4 },
  sentinel: { files: ["sentinel"], loud: LARGE, round: [33.62, 110.08], drop: 16.99 },
  nest: { files: ["nest"], loud: LARGE, round: [28.33, 117.632], drop: 14.88 },
  maw: { files: ["maw"], loud: LARGE, round: [33.2, 118.7445], drop: 14.3 },
  // Nothing before it but silence
  leviathan: { files: ["leviathan"], loud: LARGE * 1.15, round: [0, 123.428594], drop: 0 },
};
/** How many seconds it takes to come and to go. What comes in for a fight is there at once. */
const COMES = 2.5, GOES = 1.1;
/** In seconds: how long it is silent before one that breaks loose at once, how long before one comes its track is loaded, and how long the music of a smaller fight goes on after it is over. */
const HUSH = 5, LOADS = 70, LINGERS = 6;

/** What to play, and in how many seconds it has to break loose. */
let wanted = null, breaksIn = 0;
/** What plays: `{ name, node, level, file }`, and which of its files comes next, and when. */
let now = null, turn = 0, restsUntil = 0;
/** What is loaded, or being loaded, by file. A track takes 50 MB once it is unpacked, so only what is needed stays. */
const loaded = new Map();
/** The file that is needed next. */
let coming = null;

function load(on, file) {
  for (const name of loaded.keys()) if (![file, coming, now?.file].includes(name)) loaded.delete(name);
  if (loaded.has(file)) return loaded.get(file).buffer;
  const one = { buffer: null };
  loaded.set(file, one);
  (async () => {
    const answer = await fetch(new URL(`music-${file}.mp3`, import.meta.url));
    if (!answer.ok) throw new Error(`No music: ${answer.status}`);
    one.buffer = await on.decodeAudioData(await answer.arrayBuffer());
    step();
  // Without a connection, it is tried again after a while.
  })().catch(() => setTimeout(() => loaded.get(file) === one && loaded.delete(file), 5000));
  return null;
}

function stop(on) {
  if (!now) return;
  const { node, level } = now;
  level.gain.cancelScheduledValues(on.currentTime);
  level.gain.setTargetAtTime(0, on.currentTime, GOES / 2);
  node.onended = () => level.disconnect();
  node.stop(on.currentTime + GOES * 4);
  now = null;
}

/** Brings together what plays and what should. */
function step() {
  const heard = hears();
  if (!heard) return;
  const { on, isMute } = heard, track = TRACKS[wanted];
  if (now && (now.name !== wanted || isMute)) stop(on);
  if (now || !track || isMute || on.currentTime < restsUntil) return;
  const file = track.files[turn % track.files.length], buffer = load(on, file);
  if (!buffer) return;
  const isFight = Boolean(track.round), node = new AudioBufferSourceNode(on, { buffer }), level = new GainNode(on, { gain: 0 }), at = on.currentTime;
  if (isFight) Object.assign(node, { loop: true, loopStart: track.round[0], loopEnd: track.round[1] });
  // Whoever comes later, or had to wait for the file, is right in it.
  const from = isFight ? Math.max(0, track.drop - Math.max(0, breaksIn - (performance.now() - saidAt) / 1000)) : 0;
  level.gain.setValueAtTime(0, at);
  level.gain.linearRampToValueAtTime(track.loud, at + (isFight ? 0.08 : COMES));
  node.connect(level).connect(musicOf(on));
  const mine = (now = { name: wanted, node, level, file });
  if (!isFight) node.onended = () => {
    level.disconnect();
    if (now !== mine) return;
    now = null;
    turn += 1;
    restsUntil = on.currentTime + track.rests;
  };
  node.start(at, from);
}
setInterval(step, 250);

let saidAt = 0;
/** Says what goes on: one of the `TRACKS`, or null for silence. `seconds` is how long it takes until it has to break loose. */
export function tune(name, seconds = 0) {
  if (name === wanted) return;
  [wanted, breaksIn, saidAt] = [name, seconds, performance.now()];
  // After a fight, it is quiet for a moment.
  if (now && TRACKS[now.name].round && name && !TRACKS[name].round) restsUntil = (hears()?.on.currentTime ?? 0) + 5;
  else restsUntil = 0;
  step();
}

/** What is to be heard, and how far it is, for the tests. */
export const playing = () => now && { name: now.name, file: now.file };

/** When in this run somebody from a place was last after us, and at what time that was said. */
let foughtAt = -Infinity, wasAt = 0;
/** What a run sounds like now: `[name, seconds]`, as `tune` takes it. */
export function sceneOf({ seconds, over, bosses }) {
  // Another run
  if (seconds < wasAt) foughtAt = -Infinity;
  wasAt = seconds;
  if (over) return [null];
  // The next of the large ones goes before one that is still there.
  const next = COMING.findIndex((at) => at > seconds), left = COMING[next] - seconds, name = KINDS[next];
  if (left <= TRACKS[name]?.drop) return [name, left];
  const here = bosses.filter(({ isTimed, hull }) => isTimed && hull > 0).map(({ kind }) => KINDS.indexOf(kind));
  if (here.length) return [KINDS[Math.max(...here)]];
  // It comes at that time, but a moment can pass until the page hears of it.
  const last = COMING.findLastIndex((at) => at <= seconds);
  if (seconds - COMING[last] < 1) return [KINDS[last]];
  if (left <= HUSH) return [null];
  if (bosses.some(({ isTimed, isAwake, hull }) => !isTimed && isAwake && hull > 0)) foughtAt = seconds;
  return [seconds - foughtAt < LINGERS ? "guard" : "calm"];
}

/** Call it for every frame of a run. */
export function accompany(space) {
  tune(...sceneOf(space));
  const heard = hears(), next = COMING.findIndex((at) => at > space.seconds);
  // Its track has to be there before it is.
  coming = !space.over && COMING[next] - space.seconds < LOADS ? KINDS[next] : null;
  if (coming && heard && !heard.isMute) load(heard.on, coming);
}
