# Where the recordings are from

All of them are CC0 1.0, which means that anyone may use them for anything and nobody has to be named. The license was read on the page of each one on 2026-12-24. We name them anyway.

| File in `web/` | What it is | From | Name for `scripts/sounds.sh` |
|---|---|---|---|
| `sound-gatling.mp3`, `sound-echo.mp3` | A C-RAM, which is the CIWS of a ship on land: 76 rounds in a second, and how that rolls away when it stops | ["C-RAM - Firing (+ Echo)" by gurkenjaeger13](https://freesound.org/s/621817/) | `cram.mp3` |
| `sound-rail.mp3` | A rail gun in a test of the US government | ["Railgun - Extremely LOUD Cannon" by qubodup](https://freesound.org/s/162260/) | `railgun.mp3` |
| `sound-charge.mp3` | The rail gun charges: a buzz made for that, which `web/sound.js` makes rise | ["Railgun_ChargeLoop" by BaggoNotes](https://freesound.org/s/785400/) | `charge.mp3` |
| `sound-engine.mp3` | The hum of the engine room, made with a synthesizer | ["explorer star cruiser engine room background hum loop" by qubodup](https://freesound.org/s/861431/) | `engine.mp3` |
| `sound-boom.mp3` | A tank shoots, a little lower | ["Tank Shots" by qubodup](https://freesound.org/s/239135/), from a video of the US Army | `tank.mp3` |
| `sound-bolt-1.mp3` to `sound-bolt-3.mp3` | A Tesla coil at a show: the strike, and the buzz after it | ["high-voltage-discharge-1.wav" by follytowers](https://freesound.org/s/415960/) | `tesla.mp3` |
| `sound-flame.mp3` | A burner that melts asphalt, 4 seconds that go round | ["FLAME_THROWER.wav" by Guialgarve](https://freesound.org/s/572395/) | `flame.mp3` |
| `sound-thrust.mp3` | The Space Shuttle takes off, 9 seconds that go round | ["shuttlelaunch.wav" by klangfabrik](https://freesound.org/s/220127/), from recordings of NASA | `shuttle.mp3` |
| `sound-rattle.mp3` | Somebody shakes a heavy piece of metal, 5 seconds that go round | ["Metal Thing Medium-Heavy Rattling.aif" by RutgerMuller](https://freesound.org/s/104371/) | `rattle.mp3` |

They were cut from the MP3 that Freesound plays on its pages, because the originals need an account. To cut them again, save those under the names on the right in one folder, and run `scripts/sounds.sh FOLDER`. It needs FFmpeg.

**What goes round** has 0.2 seconds more on both sides, and `loopStart` and `loopEnd` in `web/sound.js` leave those out. For guns that are this fast, the loop has to be a whole number of rounds long, or one hears where it starts again.

**To add one:** write a line for it in `scripts/sounds.sh`, its name in `CLIPS` and the sound itself in `web/sound.js`, and a row here. Every file is as loud as it can be, so `web/sound.js` says how loud it is played. Measure it against the others (`ebur128` in FFmpeg), and then have somebody listen.
