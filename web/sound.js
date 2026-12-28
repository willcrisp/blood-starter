// The sounds of the game. The music is in `music.js`. The guns, the engines, the engine room, the steps and the drops are recordings, and all else is made of noise and plain waves. All of them are soft, a touch and not a show: the steps of the crew are the quietest, and only a hit on the
// hull may startle. A browser only lets a page be heard after somebody touched it or pressed a key.

let context = null;
const wake = () => {
  context ??= new AudioContext();
  fetchClips(context);
  // iPhones also stop it when a call comes in, so this is for every touch.
  if (context.state !== "running") context.resume().catch(() => {});
};
for (const type of ["pointerup", "touchend", "click", "keydown"]) addEventListener(type, wake, { capture: true, passive: true });

// Nobody should have to listen to a page that they don't see, and the hum would go on.
document.addEventListener("visibilitychange", () => (document.hidden ? context?.suspend() : context?.resume())?.catch(() => {}));

/** How often each sound was played, or began to go on and on, for the tests. */
export const played = {};
/** Plays one of the sounds below, now. `loud` is from 0 to 1, and `side` from -1, left, to 1. What is too quiet to be heard isn't made at all. */
export function play(sound, loud, side = 0, ...how) {
  if (context?.state !== "running" || document.hidden || !(loud > 0.02)) return;
  played[sound.name] = (played[sound.name] ?? 0) + 1;
  sound(context, context.currentTime + 0.005, loud, side, ...how);
}

const hisses = new WeakMap();
/** A second of noise, the same each time. */
function hiss(on) {
  if (!hisses.has(on)) {
    const noise = on.createBuffer(1, on.sampleRate, on.sampleRate), data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    hisses.set(on, noise);
  }
  return hisses.get(on);
}

/** What someone set, from 0 to 1. In the middle, everything is as loud as it was made, and at 1 it is 9 dB louder. */
let volume = 0.5;
const curve = (part) => 2.83 * part ** 1.5, strength = () => curve(volume);
export function setVolume(part) {
  volume = part;
  // Not at once, or it clicks.
  outs.get(context)?.level.gain.setTargetAtTime(strength(), context.currentTime, 0.03);
}

/** The same for all weapons, which have a slider of their own. */
let arms = 0.5;
export function setGuns(part) {
  arms = part;
  outs.get(context)?.arms.level.gain.setTargetAtTime(curve(arms), context.currentTime, 0.03);
}

/** The same for the music, which has a slider of its own. */
let music = 0.5;
export function setMusic(part) {
  music = part;
  outs.get(context)?.music.gain.setTargetAtTime(curve(music), context.currentTime, 0.03);
}
/** Where the music goes. It is held down together with all else only when both would be too loud. */
export const musicOf = (on) => (out(on), outs.get(on).music);
/** What music can be played on, once the page may be heard, and whether nobody wants any. */
export const hears = () => (context?.state === "running" ? { on: context, isMute: music === 0 } : null);

const outs = new WeakMap();
/** Where every sound goes but those of weapons. When many come together, they are held down, so that nothing ever gets loud, and at the end nothing gets so loud that it breaks. */
export function out(on) {
  if (!outs.has(on)) {
    const end = new DynamicsCompressorNode(on, { threshold: -4, knee: 0, ratio: 20, attack: 0.001, release: 0.1 }), tunes = new GainNode(on, { gain: curve(music) });
    const chain = (gain) => {
      const all = new DynamicsCompressorNode(on, { threshold: -20, knee: 12, ratio: 6, attack: 0.004, release: 0.2 }), level = new GainNode(on, { gain });
      // Both also make everything louder, which this takes back.
      all.connect(new GainNode(on, { gain: 0.5 })).connect(level).connect(end);
      return { all, level };
    };
    tunes.connect(end).connect(on.destination);
    outs.set(on, { ...chain(strength()), arms: chain(curve(arms)), music: tunes });
  }
  return outs.get(on).all;
}
/** And where those of weapons go. */
const guns = (on) => (out(on), outs.get(on).arms.all);

/** A place for one sound, which goes away `long` seconds after `at`. */
function spot(on, at, long, loud, side, to = out(on)) {
  const all = new GainNode(on, { gain: loud }), pan = new StereoPannerNode(on, { pan: Math.max(-1, Math.min(1, side)) * 0.6 }), end = new ConstantSourceNode(on, { offset: 0 });
  all.connect(pan).connect(to);
  end.connect(all);
  end.onended = () => pan.disconnect();
  end.start(at);
  end.stop(at + long);
  return all;
}

/** Comes up in `attack` seconds and dies away until `long`. */
function swell(on, at, loud, long, attack = 0.003) {
  const gain = new GainNode(on, { gain: 0 });
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(loud, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + long);
  return gain;
}

/** A tone that glides from one pitch to another. */
function tone(on, to, at, { type = "sine", from, till = from, loud, long, attack }) {
  const wave = new OscillatorNode(on, { type });
  wave.frequency.setValueAtTime(from, at);
  wave.frequency.exponentialRampToValueAtTime(till, at + long);
  wave.connect(swell(on, at, loud, long, attack)).connect(to);
  wave.start(at);
  wave.stop(at + long + 0.01);
}

/** A puff of noise around a pitch, which glides too. */
function puff(on, to, at, { type = "bandpass", from, till = from, Q = 1, loud, long, attack }) {
  const air = new AudioBufferSourceNode(on, { buffer: hiss(on), loop: true }), color = new BiquadFilterNode(on, { type, Q });
  color.frequency.setValueAtTime(from, at);
  color.frequency.exponentialRampToValueAtTime(till, at + long);
  air.connect(color).connect(swell(on, at, loud, long, attack)).connect(to);
  air.start(at, Math.random() * 0.9);
  air.stop(at + long + 0.01);
}

/** The recordings, from `web/sound-NAME.mp3`. docs/sounds.md says where they are from. */
const STEPS = [1, 2, 3, 4, 5, 6].map((n) => `step-${n}`);
export const CLIPS = [...STEPS, "gatling", "echo", "rail", "bolt-1", "bolt-2", "bolt-3", "boom", "flame", "charge", "engine", "thrust", "drip"];
const clips = new Map();
let loading = null;
/** Loads the recordings. Until one is there, its sound is made of noise and waves, or for steps and what goes on and on, there is none. */
export function fetchClips(on) {
  loading ??= Promise.all(CLIPS.map(async (name) => {
    try {
      const answer = await fetch(new URL(`sound-${name}.mp3`, import.meta.url));
      if (answer.ok) clips.set(name, await on.decodeAudioData(await answer.arrayBuffer()));
    } catch {}
  }));
  return loading;
}

/** Plays one of the recordings `names`, any of them, at its `pitch`, but a little higher or lower each time. False when it isn't there. */
function clip(on, at, names, loud, side, part = 0.04, pitch = 1, to = out(on)) {
  const buffer = clips.get(names[Math.floor(Math.random() * names.length)]);
  if (!buffer) return false;
  const playbackRate = about(pitch, part), source = new AudioBufferSourceNode(on, { buffer, playbackRate });
  source.connect(spot(on, at, buffer.duration / playbackRate + 0.02, loud, side, to));
  source.start(at);
  return true;
}

const about = (x, part = 0.1) => x * (1 + (Math.random() * 2 - 1) * part);

/** A foot comes down on a steel floor, any of six, and lower for who carries something. It is very soft, because it is heard all the time. */
export function step(on, at, loud, side, isHeavy = false) {
  clip(on, at, STEPS, loud * 0.049, side, 0.03, isHeavy ? 0.85 : 1);
}

/** Drops of water, one after another, each a note: so many half tones from the lowest one, for what somebody picks. */
export function drip(on, at, loud, side, notes = [0]) {
  notes.forEach((note, i) => clip(on, at + i * 0.11, ["drip"], loud * 0.12, side, 0, 0.5 * 2 ** (note / 12)));
}

/** Hands close around something heavy: a small double click. An extinguisher is hollow, so its steel rings a bit. */
export function take(on, at, loud, side, isHollow = false) {
  if (isHollow) {
    const bottle = spot(on, at, 0.6, loud * 0.3, side);
    for (const [from, much] of [[523, 0.7], [1370, 0.35], [2210, 0.15]]) tone(on, bottle, at + 0.03, { type: "triangle", from, till: from * 0.985, loud: much, long: 0.5, attack: 0.002 });
  }
  const all = spot(on, at, 0.25, loud * 0.64, side);
  for (const [after, from] of [[0, 1500], [0.06, 2100]]) {
    puff(on, all, at + after, { from, Q: 2.5, loud: 0.9, long: 0.03 });
    tone(on, all, at + after, { type: "triangle", from: from / 3, till: from / 4, loud: 0.3, long: 0.06 });
  }
}

/** And it is let go. */
export function drop(on, at, loud, side) {
  const all = spot(on, at, 0.3, loud * 0.38, side);
  tone(on, all, at, { from: 160, till: 62, loud: 0.9, long: 0.15 });
  puff(on, all, at, { from: 700, till: 300, loud: 0.8, long: 0.07 });
}

/** The valve of an extinguisher opens: a click, and the first foam comes out with a push. */
export function burst(on, at, loud, side) {
  const all = spot(on, at, 0.4, loud * 0.5, side);
  puff(on, all, at, { from: 2300, Q: 2.5, loud: 0.6, long: 0.025, attack: 0.001 });
  puff(on, all, at + 0.02, { from: about(3200), till: 900, Q: 0.6, loud: 0.7, long: 0.3, attack: 0.012 });
  tone(on, all, at + 0.02, { from: 140, till: 70, loud: 0.35, long: 0.12 });
}

/** The jets at the side of the ship: two short pushes, one to go and one to stop, dull through the hull. */
export function jet(on, at, loud, side) {
  const all = spot(on, at, 0.9, loud * 0.6, side);
  for (const [after, much] of [[0, 1], [0.36, 0.7]]) {
    puff(on, all, at + after, { from: about(1500), till: 300, Q: 0.6, loud: 0.8 * much, long: 0.34, attack: 0.012 });
    tone(on, all, at + after, { from: 105, till: 46, loud: 0.7 * much, long: 0.3, attack: 0.008 });
  }
}

/** It is empty: only the click of the valve, or if that `isNew`, it spits a few times first. */
export function dry(on, at, loud, side, isNew) {
  const all = spot(on, at, 0.9, loud * 0.4, side);
  if (isNew) for (const [after, much] of [[0, 0.5], [0.13, 0.4], [0.3, 0.28], [0.52, 0.15]]) puff(on, all, at + after, { from: about(1700, 0.2), till: 700, Q: 0.8, loud: much, long: 0.09, attack: 0.01 });
  puff(on, all, at + (isNew ? 0.7 : 0), { from: 2300, Q: 2.5, loud: 0.7, long: 0.03, attack: 0.001 });
}

/** One round leaves a Gatling. They come many times a second, so each is only a thump. */
export function shot(on, at, loud, side) {
  // They melt into one roar, which goes on for as long as it shoots: `gatling` in `LOOPS`.
  if (clips.has("gatling")) return;
  const all = spot(on, at, 0.14, loud * 0.47, side, guns(on));
  puff(on, all, at, { type: "lowpass", from: about(1500), till: 260, loud: 0.8, long: 0.075 });
  tone(on, all, at, { from: about(150), till: 58, loud: 0.8, long: 0.1 });
}

/** A Gatling stops: what comes back from far away. */
export function echo(on, at, loud, side) {
  clip(on, at, ["echo"], loud * 0.145, side, 0.02, 1, guns(on));
}

/** The main cannon: a blow that one feels all over the ship, and the steel that shakes after it. */
export function boom(on, at, loud, side) {
  if (clip(on, at, ["boom"], loud * 0.24, side, 0.04, 1, guns(on))) return;
  const all = spot(on, at, 1.5, loud, side, guns(on));
  puff(on, all, at, { type: "highpass", from: 1800, loud: 0.35, long: 0.05, attack: 0.001 });
  puff(on, all, at, { type: "lowpass", from: 1500, till: 60, loud: 1, long: 0.9 });
  tone(on, all, at, { from: 120, till: 26, loud: 1.1, long: 1 });
  tone(on, all, at + 0.04, { type: "triangle", from: about(210), till: 190, loud: 0.08, long: 1.1 });
}

/** What it shot goes off far away: deeper, and without the crack of the barrels. */
export function blast(on, at, loud, side) {
  const all = spot(on, at, 1.1, loud * 0.5, side, guns(on));
  puff(on, all, at, { type: "lowpass", from: 900, till: 70, loud: 0.8, long: 0.7 });
  tone(on, all, at, { from: 90, till: 30, loud: 0.7, long: 0.6 });
}

/** A black hole opens, and pulls for as long as it is there: a deep tone that sinks, and air that rushes in faster and faster. */
export function hole(on, at, loud, side) {
  const all = spot(on, at, 3.3, loud * 0.6, side, guns(on));
  tone(on, all, at, { from: 74, till: 31, loud: 0.8, long: 3.1 });
  tone(on, all, at, { type: "triangle", from: 111, till: 47, loud: 0.12, long: 3.1 });
  puff(on, all, at, { from: 160, till: 1500, Q: 1.4, loud: 0.3, long: 2.9, attack: 2.4 });
}

/** And falls in on itself. */
export function collapse(on, at, loud, side) {
  const all = spot(on, at, 2, loud * 0.8, side, guns(on));
  puff(on, all, at, { type: "lowpass", from: 2200, till: 40, loud: 1, long: 1.5 });
  tone(on, all, at, { from: 105, till: 20, loud: 1.1, long: 1.7 });
}

/** A shell goes into the main cannon: it slides in, and the breech falls shut. */
export function shell(on, at, loud, side) {
  const all = spot(on, at, 0.6, loud * 0.4, side, guns(on));
  puff(on, all, at, { from: 500, till: 1100, Q: 2, loud: 0.35, long: 0.2, attack: 0.08 });
  puff(on, all, at + 0.22, { from: 900, till: 300, Q: 1.5, loud: 0.9, long: 0.07 });
  tone(on, all, at + 0.22, { from: 130, till: 70, loud: 0.9, long: 0.2 });
}

/** The rail gun: a crack, and then a deep push that rolls away. */
export function rail(on, at, loud, side) {
  if (clip(on, at, ["rail"], loud * 0.17, side, 0.04, 1, guns(on))) return;
  const all = spot(on, at, 1.1, loud * 0.95, side, guns(on));
  puff(on, all, at, { type: "highpass", from: 2400, loud: 0.5, long: 0.05, attack: 0.001 });
  puff(on, all, at, { type: "lowpass", from: 2600, till: 90, loud: 0.9, long: 0.6 });
  tone(on, all, at, { from: 190, till: 32, loud: 1, long: 0.7 });
  tone(on, all, at, { type: "triangle", from: 1900, till: 240, loud: 0.12, long: 0.35 });
}

/** It is charged: two soft tones, only for whoever stands at it. */
export function charged(on, at, loud, side) {
  const all = spot(on, at, 0.3, loud * 0.16, side, guns(on));
  for (const [after, from] of [[0, 660], [0.07, 990]]) tone(on, all, at + after, { type: "triangle", from, loud: 0.7, long: 0.16, attack: 0.01 });
}

/** A round bounces off armor: thin, and higher or lower each time. */
export function ping(on, at, loud, side) {
  const all = spot(on, at, 0.3, loud * 0.12, side, guns(on)), from = about(2600, 0.25);
  tone(on, all, at, { from, till: from * 0.55, loud: 0.5, long: 0.16, attack: 0.002 });
  puff(on, all, at, { from: 4200, Q: 3, loud: 0.5, long: 0.025, attack: 0.001 });
}

/** Lightning: a dry snap, with a few smaller ones after it. */
export function bolt(on, at, loud, side) {
  if (clip(on, at, ["bolt-1", "bolt-2", "bolt-3"], loud * 0.3, side, 0.04, 1, guns(on))) return;
  const all = spot(on, at, 0.36, loud * 0.9, side, guns(on));
  for (let after = 0, strong = 1; after < 0.16; after += 0.02 + Math.random() * 0.04, strong *= 0.7) puff(on, all, at + after, { from: about(3400, 0.3), till: 900, Q: 0.7, loud: strong, long: 0.06, attack: 0.001 });
  tone(on, all, at, { type: "sawtooth", from: about(120), till: 70, loud: 0.3, long: 0.2 });
}

/** Something hit the hull. It is heard all over the ship, dull, through the steel. */
export function hit(on, at, loud, side) {
  const all = spot(on, at, 0.75, loud * 1.05, side);
  puff(on, all, at, { type: "lowpass", from: 900, till: 90, loud: 0.9, long: 0.45 });
  tone(on, all, at, { from: 105, till: 38, loud: 0.9, long: 0.6 });
  tone(on, all, at + 0.02, { type: "triangle", from: about(310), till: 290, loud: 0.07, long: 0.7 });
}

/** Something was built into the ship: a ratchet, and then the steel rings a little higher than before. */
export function built(on, at, loud, side) {
  const all = spot(on, at, 0.9, loud * 0.42, side);
  for (const after of [0, 0.07, 0.14]) puff(on, all, at + after, { from: 1700, Q: 2.5, loud: 0.8, long: 0.03 });
  for (const [after, from] of [[0.2, 220], [0.3, 330]]) tone(on, all, at + after, { type: "triangle", from, loud: 0.5, long: 0.5, attack: 0.01 });
}

/** The ship flew through a power-up: its lid bursts, and what was in there runs warm through the pipes, higher and higher. */
export function lift(on, at, loud, side) {
  const all = spot(on, at, 1, loud * 0.4, side);
  puff(on, all, at, { from: 900, till: 300, Q: 1, loud: 0.9, long: 0.14 });
  puff(on, all, at + 0.05, { from: 400, till: 2600, Q: 1.5, loud: 0.35, long: 0.5, attack: 0.15 });
  for (const [after, from] of [[0.04, 262], [0.12, 392], [0.2, 523]]) tone(on, all, at + after, { type: "triangle", from, till: from * 1.01, loud: 0.45, long: 0.55, attack: 0.01 });
}

/** Cards come out of a crate: its lid springs open, and three plates slide out, one after another. */
export function cards(on, at, loud, side) {
  const all = spot(on, at, 0.9, loud * 0.4, side);
  puff(on, all, at, { from: 500, till: 1500, Q: 1.5, loud: 0.8, long: 0.12 });
  tone(on, all, at, { from: 180, till: 110, loud: 0.7, long: 0.16 });
  for (const [after, from] of [[0.14, 520], [0.21, 620], [0.28, 780]]) {
    puff(on, all, at + after, { from: 2400, Q: 2, loud: 0.5, long: 0.05 });
    tone(on, all, at + after, { type: "triangle", from, loud: 0.3, long: 0.28, attack: 0.006 });
  }
}

/** Three, two, one: a soft knock on steel, higher for the last one. */
export function tick(on, at, loud, side, isLast) {
  const all = spot(on, at, 0.25, loud * 0.35, side);
  tone(on, all, at, { type: "triangle", from: isLast ? 660 : 440, loud: 0.8, long: 0.18 });
  puff(on, all, at, { from: 1800, Q: 2.5, loud: 0.4, long: 0.025 });
}

/** Someone throws a crate: arms and air, and no more. */
export function toss(on, at, loud, side) {
  const all = spot(on, at, 0.4, loud * 0.42, side);
  puff(on, all, at, { from: 420, till: 1300, Q: 1.2, loud: 0.8, long: 0.26, attack: 0.07 });
}

/** A wave goes out from the ship: a deep push, and air that rolls away with it. */
export function wave(on, at, loud, side) {
  const all = spot(on, at, 1.2, loud * 0.8, side);
  tone(on, all, at, { from: 150, till: 34, loud: 1, long: 0.8, attack: 0.01 });
  puff(on, all, at, { type: "lowpass", from: 2200, till: 160, loud: 0.7, long: 0.9, attack: 0.03 });
}

/** A pulse goes through the ship: a crack, everything that hums runs down, and a relay falls. */
export function unplug(on, at, loud, side) {
  const all = spot(on, at, 1.9, loud * 0.6, side);
  puff(on, all, at, { from: 3200, till: 700, Q: 1.2, loud: 0.8, long: 0.12, attack: 0.002 });
  tone(on, all, at + 0.03, { type: "triangle", from: 240, till: 28, loud: 0.8, long: 1.5 });
  tone(on, all, at + 0.03, { from: 121, till: 24, loud: 0.7, long: 1.6 });
  puff(on, all, at + 1.35, { from: 900, Q: 2, loud: 0.5, long: 0.05 });
}

/** The shields took a shell: a deep, soft thud outside, with no steel in it. */
export function held(on, at, loud, side) {
  const all = spot(on, at, 0.6, loud * 0.7, side);
  tone(on, all, at, { from: 190, till: 70, loud: 0.8, long: 0.5, attack: 0.01 });
  puff(on, all, at, { type: "lowpass", from: 600, till: 120, loud: 0.5, long: 0.35 });
}

// ---- What goes on and on ----

/** Small cracks, some close together, as from a fire. Two seconds, that go round. */
function cracks(on) {
  const long = on.sampleRate * 2, sound = on.createBuffer(1, long, on.sampleRate), data = sound.getChannelData(0);
  for (let i = 0; i < 46; i++) {
    const from = Math.floor(Math.random() * long), loud = 0.15 + Math.random() ** 3 * 0.85, fade = on.sampleRate * (0.0008 + Math.random() * 0.004);
    for (let k = 0; k < fade * 6; k++) data[(from + k) % long] += (Math.random() * 2 - 1) * loud * Math.exp(-k / fade);
  }
  return sound;
}

/** Each gives what makes it, how loud it is at most, and how many seconds it takes to come and go, and what sets its pitch or how clear it is, if something does. Or nothing when it can't be heard yet. */
const LOOPS = {
  /** The engines, far away in the steel: two low waves that beat slowly against each other, and air in the pipes. */
  hum(on, to) {
    const dull = new BiquadFilterNode(on, { type: "lowpass", frequency: 210 }), air = new BiquadFilterNode(on, { type: "bandpass", frequency: 260, Q: 0.6 }), part = new GainNode(on, { gain: 0.5 });
    dull.connect(to);
    air.connect(part).connect(to);
    const all = [55, 55.3, 110.2].map((frequency) => new OscillatorNode(on, { type: "triangle", frequency })), noise = new AudioBufferSourceNode(on, { buffer: hiss(on), loop: true });
    for (const one of all) one.connect(dull);
    noise.connect(air);
    return [[...all, noise], 0.016];
  },
  fire(on, to) {
    const soft = new BiquadFilterNode(on, { type: "lowpass", frequency: 3400 }), pops = new AudioBufferSourceNode(on, { buffer: cracks(on), loop: true });
    pops.connect(soft).connect(to);
    return [[pops], 0.4];
  },
  /** Someone welds at the repair station: sharp cracks over a low buzz. */
  weld(on, to) {
    const sharp = new BiquadFilterNode(on, { type: "highpass", frequency: 2200 }), dull = new BiquadFilterNode(on, { type: "lowpass", frequency: 420 }), part = new GainNode(on, { gain: 0.05 });
    const pops = new AudioBufferSourceNode(on, { buffer: cracks(on), loop: true, playbackRate: 2.3 }), buzz = new OscillatorNode(on, { type: "sawtooth", frequency: 100 });
    pops.connect(sharp).connect(to);
    buzz.connect(dull).connect(part).connect(to);
    return [[pops, buzz], 0.35];
  },
  /** The storm, once it is near: it comes through the hull, very low, and rolls. */
  roar(on, to) {
    const deep = new BiquadFilterNode(on, { type: "lowpass", frequency: 130, Q: 0.4 }), roll = new GainNode(on, { gain: 0.7 }), noise = new AudioBufferSourceNode(on, { buffer: hiss(on), loop: true, playbackRate: 0.6 });
    const waves = [0.23, 0.61].map((frequency) => new OscillatorNode(on, { frequency })), much = new GainNode(on, { gain: 0.16 });
    for (const wave of waves) wave.connect(much);
    much.connect(roll.gain);
    noise.connect(deep).connect(roll).connect(to);
    return [[noise, ...waves], 0.6];
  },
  /** A Gatling that shoots: so many rounds that they are one roar. */
  gatling(on, to) {
    const buffer = clips.get("gatling");
    if (!buffer) return null;
    const roar = new AudioBufferSourceNode(on, { buffer, loop: true, loopStart: 0.2, loopEnd: 0.2 + 2.70505 });
    roar.connect(to);
    return [[roar], 0.1275, 0.015];
  },
  /** The engines burn: a rocket, dull through the steel when they only just burn or are far away, and with all of its fire when they push. */
  thrust(on, to) {
    const buffer = clips.get("thrust");
    if (!buffer) return null;
    const fire = new AudioBufferSourceNode(on, { buffer, loop: true, loopStart: 0.2, loopEnd: 9.2 }), dull = new BiquadFilterNode(on, { type: "lowpass", frequency: 260, Q: 0.3 });
    fire.connect(dull).connect(to);
    return [[fire], 0.3, 0.1, dull.detune];
  },
  /** The rail gun charges: a buzz that rises with its pitch, and stays up there while it is full. */
  charge(on, to) {
    const buffer = clips.get("charge");
    if (!buffer) return null;
    const buzz = new AudioBufferSourceNode(on, { buffer, loop: true, loopStart: 0.2, loopEnd: 0.2 + 0.831791 });
    buzz.connect(to);
    return [[buzz], 0.13, 0.03, buzz.playbackRate];
  },
  /** The engine room: a low hum that swells and falls a little more often than one breathes, faster when the engines push. */
  engine(on, to) {
    const buffer = clips.get("engine");
    if (!buffer) return null;
    const hum = new AudioBufferSourceNode(on, { buffer, loop: true, loopStart: 0.2, loopEnd: 10.8 }), swell = new GainNode(on, { gain: 0.65 }), wave = new OscillatorNode(on, { frequency: 0.6 }), much = new GainNode(on, { gain: 0.35 });
    wave.connect(much).connect(swell.gain);
    hum.connect(swell).connect(to);
    return [[hum, wave], 0.2, 0.3, hum.playbackRate];
  },
  /** A flamethrower: a low roar with air in it, higher the more it is a jet. */
  flame(on, to) {
    const buffer = clips.get("flame");
    if (buffer) {
      // 4 seconds go round, and what the file has before and after them is the same again.
      const burner = new AudioBufferSourceNode(on, { buffer, loop: true, loopStart: 0.2, loopEnd: 4.2 });
      burner.connect(to);
      return [[burner], 0.31, 0.12, burner.playbackRate];
    }
    const low = new BiquadFilterNode(on, { type: "lowpass", frequency: 480, Q: 0.8 }), high = new BiquadFilterNode(on, { type: "bandpass", frequency: 1300, Q: 0.6 }), part = new GainNode(on, { gain: 0.3 }), noise = new AudioBufferSourceNode(on, { buffer: hiss(on), loop: true, playbackRate: 0.8 });
    noise.connect(low).connect(to);
    noise.connect(high).connect(part).connect(to);
    return [[noise], 0.5];
  },
  /** The extinguisher: a sharp hiss with a rush of air below it, that flutters a little and gets lower as it runs empty. */
  spray(on, to) {
    const noise = new AudioBufferSourceNode(on, { buffer: hiss(on), loop: true }), flutter = new GainNode(on, { gain: 0.85 }), wave = new OscillatorNode(on, { type: "triangle", frequency: 17 }), much = new GainNode(on, { gain: 0.15 });
    for (const [frequency, Q, gain] of [[620, 0.7, 0.8], [2600, 0.7, 0.9], [5200, 0.8, 0.35]]) noise.connect(new BiquadFilterNode(on, { type: "bandpass", frequency, Q })).connect(new GainNode(on, { gain })).connect(flutter);
    wave.connect(much).connect(flutter.gain);
    flutter.connect(to);
    return [[noise, wave], 0.13, 0.04, noise.playbackRate];
  },
};

/** Those of them that are weapons. */
const GUN_LOOPS = ["gatling", "charge", "flame"];
/** Puts one of the `LOOPS` into `on`, where it is silent until its `set(loud, side, pitch)` is called. */
export function loop(on, name) {
  const level = new GainNode(on, { gain: 0 }), pan = new StereoPannerNode(on), made = LOOPS[name](on, level);
  if (!made) return null;
  const [sources, most, slow = 0.12, height] = made;
  level.connect(pan).connect(GUN_LOOPS.includes(name) ? guns(on) : out(on));
  for (const one of sources) one.start();
  let was = [0, 0];
  return {
    set(loud, side = 0, pitch = 1) {
      // What was silent starts at its pitch, and doesn't glide there.
      if (loud) height?.setTargetAtTime(pitch, on.currentTime, was[0] ? 0.04 : 0.001);
      if (Math.abs(loud - was[0]) < 0.01 && Math.abs(side - was[1]) < 0.02 && (loud || !was[0])) return;
      was = [loud, side];
      // Never at once, or it clicks.
      level.gain.setTargetAtTime(Math.min(1, loud) * most, on.currentTime, slow);
      pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, side)) * 0.6, on.currentTime, 0.12);
    },
  };
}

const loops = new Map(), heard = new Set();
/** How loud each of the `LOOPS` is from now on, `{ name: [loud, side, pitch] }`. Those that aren't named are silent. */
export function keep(wanted) {
  if (context?.state !== "running") return;
  for (const name of Object.keys(LOOPS)) {
    if (!loops.get(name) && wanted[name]?.[0] > 0) loops.set(name, loop(context, name));
    const isHeard = Boolean(loops.get(name)) && wanted[name]?.[0] > 0;
    if (isHeard && !heard.has(name)) played[name] = (played[name] ?? 0) + 1;
    heard[isHeard ? "add" : "delete"](name);
    loops.get(name)?.set(...(wanted[name] ?? [0]));
  }
}

/** A door slides: air goes "shh" out of its pistons, and then it stops with a soft thud. */
export function door(on, at, loud, side, isOpening) {
  const all = new GainNode(on, { gain: loud * 0.45 }), pan = new StereoPannerNode(on, { pan: Math.max(-1, Math.min(1, side)) * 0.6 });
  all.connect(pan).connect(out(on));
  const long = isOpening ? 0.42 : 0.5, stop = at + (isOpening ? 0.27 : 0.4);
  // The air: it starts sharp, and gets darker as the pressure falls. When the door shuts, it swells instead.
  const air = new AudioBufferSourceNode(on, { buffer: hiss(on), loop: true }), color = new BiquadFilterNode(on, { type: "bandpass", Q: 1.1 }), low = new BiquadFilterNode(on, { type: "lowpass", frequency: 5200 }), breath = new GainNode(on, { gain: 0 });
  color.frequency.setValueAtTime(isOpening ? 3600 : 1500, at);
  color.frequency.exponentialRampToValueAtTime(isOpening ? 1400 : 2600, at + long);
  breath.gain.setValueAtTime(0.0001, at);
  breath.gain.exponentialRampToValueAtTime(isOpening ? 1 : 0.6, at + (isOpening ? 0.025 : 0.2));
  breath.gain.exponentialRampToValueAtTime(isOpening ? 0.35 : 0.5, at + long * 0.6);
  breath.gain.exponentialRampToValueAtTime(0.0001, at + long + 0.12);
  air.connect(color).connect(low).connect(breath).connect(all);
  air.start(at, Math.random() * 0.4);
  air.stop(at + long + 0.15);
  // The motor behind the wall
  const motor = new OscillatorNode(on, { type: "triangle" }), hum = new GainNode(on, { gain: 0 });
  motor.frequency.setValueAtTime(isOpening ? 130 : 210, at);
  motor.frequency.exponentialRampToValueAtTime(isOpening ? 240 : 110, stop);
  hum.gain.setValueAtTime(0.0001, at);
  hum.gain.exponentialRampToValueAtTime(0.16, at + 0.05);
  hum.gain.exponentialRampToValueAtTime(0.0001, stop + 0.03);
  motor.connect(hum).connect(all);
  motor.start(at);
  motor.stop(stop + 0.05);
  // And the end of the way
  const thud = new OscillatorNode(on, { type: "sine" }), weight = new GainNode(on, { gain: 0 });
  thud.frequency.setValueAtTime(isOpening ? 120 : 95, stop);
  thud.frequency.exponentialRampToValueAtTime(48, stop + 0.12);
  weight.gain.setValueAtTime(0.0001, stop);
  weight.gain.exponentialRampToValueAtTime(isOpening ? 0.5 : 0.9, stop + 0.008);
  weight.gain.exponentialRampToValueAtTime(0.0001, stop + 0.16);
  thud.connect(weight).connect(all);
  thud.start(stop);
  thud.stop(stop + 0.18);
  thud.onended = () => pan.disconnect();
}
