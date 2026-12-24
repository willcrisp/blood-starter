# Where the recordings are from

All of them are CC0 1.0, which means that anyone may use them for anything and nobody has to be named. The license was read on the page of each one on 2026-12-24. We name them anyway.

| File in `web/` | What it is | From | Name for `scripts/sounds.sh` |
|---|---|---|---|
| `sound-shot.mp3` | One .50 caliber round, shot on a range outdoors | ["50 cal shot.wav" by ajhartman42295](https://freesound.org/s/668071/) | `50cal.mp3` |
| `sound-rail.mp3` | A rail gun in a test of the US government | ["Railgun - Extremely LOUD Cannon" by qubodup](https://freesound.org/s/162260/) | `railgun.mp3` |
| `sound-bolt-1.mp3`, `sound-bolt-2.mp3` | High voltage that jumps through a glass tube, an octave lower | ["Taser/High Voltage discharge in glass tube" by The_Chemical_Workshop](https://freesound.org/s/403253/) | `sparks.mp3` |
| `sound-flame.mp3` | A burner that melts asphalt, 4 seconds that go round | ["FLAME_THROWER.wav" by Guialgarve](https://freesound.org/s/572395/) | `flame.mp3` |

They were cut from the MP3 that Freesound plays on its pages, because the originals need an account. To cut them again, save those under the names on the right in one folder, and run `scripts/sounds.sh FOLDER`. It needs FFmpeg.

**To add one:** write a line for it in `scripts/sounds.sh`, its name in `CLIPS` and the sound itself in `web/sound.js`, and a row here. Every file is as loud as it can be, so `web/sound.js` says how loud it is played. Measure it against the others (`ebur128` in FFmpeg), and then have somebody listen.
