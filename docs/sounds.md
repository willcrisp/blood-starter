# Where the recordings are from

All of them are CC0 1.0, which means that anyone may use them for anything and nobody has to be named. The license was read on the page of each one on 2026-12-24, and of the drop and the music on 2026-12-28. We name them anyway.

| File in `web/` | What it is | From | Name for `scripts/sounds.sh` |
|---|---|---|---|
| `sound-gatling.mp3`, `sound-echo.mp3` | A C-RAM, which is the CIWS of a ship on land: 76 rounds in a second, and how that rolls away when it stops | ["C-RAM - Firing (+ Echo)" by gurkenjaeger13](https://freesound.org/s/621817/) | `cram.mp3` |
| `sound-rail.mp3` | A rail gun in a test of the US government | ["Railgun - Extremely LOUD Cannon" by qubodup](https://freesound.org/s/162260/) | `railgun.mp3` |
| `sound-charge.mp3` | The rail gun charges: a buzz made for that, which `web/sound.js` makes rise | ["Railgun_ChargeLoop" by BaggoNotes](https://freesound.org/s/785400/) | `charge.mp3` |
| `sound-engine.mp3` | The hum of the engine room, made with a synthesizer | ["explorer star cruiser engine room background hum loop" by qubodup](https://freesound.org/s/861431/) | `engine.mp3` |
| `sound-boom.mp3` | A tank shoots, a little lower | ["Tank Shots" by qubodup](https://freesound.org/s/239135/), from a video of the US Army | `tank.mp3` |
| `sound-bolt-1.mp3` to `sound-bolt-3.mp3` | A Tesla coil at a show: the strike, and the buzz after it | ["high-voltage-discharge-1.wav" by follytowers](https://freesound.org/s/415960/) | `tesla.mp3` |
| `sound-flame.mp3` | A burner that melts asphalt, 4 seconds that go round | ["FLAME_THROWER.wav" by Guialgarve](https://freesound.org/s/572395/) | `flame.mp3` |
| `sound-drip.mp3` | A drop of water, played lower and as notes, when somebody picks something | ["water drop 1.aif" by beskhu](https://freesound.org/s/273870/) | `drip.mp3` |
| `sound-step-1.mp3` to `sound-step-6.mp3` | Six steps of someone who walks on a metal floor | ["Walking on metal" by Sanderboah](https://freesound.org/s/696374/) | `steps.mp3` |
| `sound-thrust.mp3` | The Space Shuttle takes off, 9 seconds that go round | ["shuttlelaunch.wav" by klangfabrik](https://freesound.org/s/220127/), from recordings of NASA | `shuttle.mp3` |

They were cut from the MP3 that Freesound plays on its pages, because the originals need an account. To cut them again, save those under the names on the right in one folder, and run `scripts/sounds.sh FOLDER`. It needs FFmpeg.

**What goes round** has 0.2 seconds more on both sides, and `loopStart` and `loopEnd` in `web/sound.js` leave those out. For guns that are this fast, the loop has to be a whole number of rounds long, or one hears where it starts again.

**To add one:** write a line for it in `scripts/sounds.sh`, its name in `CLIPS` and the sound itself in `web/sound.js`, and a row here. Every file is as loud as it can be, so `web/sound.js` says how loud it is played. Measure it against the others (`ebur128` in FFmpeg), and then have somebody listen.

## Music

Also CC0 1.0, all from OpenGameArt. Will heard them first and chose them.

| File in `web/` | When | From | Name for `scripts/music.sh` |
|---|---|---|---|
| `music-menu.mp3` | The screens around a run | ["Solar Sail" by vitalezzz](https://opengameart.org/content/solar-sail) | `solar-sail.mp3` |
| `music-calm-1.mp3` | Flying | ["Gravity Turn" by vitalezzz](https://opengameart.org/content/gravity-turn) | `gravity-turn-calm.mp3` |
| `music-calm-2.mp3` | Flying, after the other one | ["Cosmic Navigation" by Synth-thetic](https://opengameart.org/content/cosmic-navigation) | `cosmic-navigation.ogg` |
| `music-guard.mp3` | A smaller one from a place is after us | ["Gravity Turn, the version for action" by vitalezzz](https://opengameart.org/content/gravity-turn) | `gravity-turn-action.mp3` |
| `music-raider.mp3` | The raider | ["Hostile Fleet Interception" by vitalezzz](https://opengameart.org/content/hostile-fleet-interception) | `hostile-fleet-interception.mp3` |
| `music-sentinel.mp3` | The sentinel | ["Neural Malfunction" by vitalezzz](https://opengameart.org/content/neural-malfunction) | `neural-malfunction.mp3` |
| `music-nest.mp3` | The nest | ["Hunter-class Lifeform" by vitalezzz](https://opengameart.org/content/hunter-class-lifeform) | `hunter-class-lifeform.flac` |
| `music-maw.mp3` | The maw | ["Planetary Assault" by vitalezzz](https://opengameart.org/content/planetary-assault) | `planetary-assault.mp3` |
| `music-leviathan.mp3` | The leviathan | ["Boss Battle Music" by Juhani Junkala (SubspaceAudio)](https://opengameart.org/content/boss-battle-music) | `epic-boss-battle.wav` |

`scripts/music.sh FOLDER` cuts them again. Those for fights go round after a whole number of bars, from a place where the track plays the same again, and `TRACKS` in `web/music.js` has these seconds (`round`) and when each breaks loose (`drop`), so change both. All are equally loud (-16 LUFS), and `TRACKS` says how loud they are played.
