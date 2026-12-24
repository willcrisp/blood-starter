// The sounds of the game, made of noise and plain waves, so there are no files to load. A browser only lets a page be heard after somebody touched it or pressed a key.

let context = null;
const wake = () => {
  context ??= new AudioContext();
  // iPhones also stop it when a call comes in, so this is for every touch.
  if (context.state !== "running") context.resume().catch(() => {});
};
for (const type of ["pointerup", "touchend", "click", "keydown"]) addEventListener(type, wake, { capture: true, passive: true });

/** A door slides: air goes "shh" out of its pistons, and then it stops with a soft thud. `loud` is from 0 to 1, and `side` from -1, left, to 1. */
export function playDoor(isOpening, loud, side = 0) {
  if (context?.state === "running" && !document.hidden && loud > 0.02) door(context, context.currentTime + 0.005, isOpening, loud, side);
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

/** Puts the sound of a door into `on`, at the time `at`. */
export function door(on, at, isOpening, loud, side) {
  const all = new GainNode(on, { gain: loud * 0.45 }), pan = new StereoPannerNode(on, { pan: Math.max(-1, Math.min(1, side)) * 0.6 });
  all.connect(pan).connect(on.destination);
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
