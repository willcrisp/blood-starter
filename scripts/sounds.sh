#!/bin/sh
# Cuts the recordings in web/sound-*.mp3 out of their originals. docs/sounds.md says where to get those, and what each file has to be called.
# scripts/sounds.sh FOLDER
set -eu
from=$(cd "$1" && pwd)
cd "$(dirname "$0")/.."

# cut NAME FILE START LONG PITCH FADE MORE: one voice, higher or lower by PITCH, that dies away in the last FADE seconds and is as loud at its peak as all others.
cut() {
  out="web/sound-$1.mp3" raw=$(mktemp --suffix=.wav)
  start=$(awk "BEGIN { print $4 - $6 }")
  ffmpeg -v error -y -ss "$3" -i "$from/$2" -af "aformat=channel_layouts=mono,aresample=44100,asetrate=44100*$5,aresample=44100,$7,atrim=0:$4,afade=in:d=0.001,afade=out:st=$start:d=$6" "$raw"
  save "$raw" "$out"
}

# As loud as it can be: what plays it decides how loud it is.
save() {
  peak=$(ffmpeg -i "$1" -af volumedetect -f null - 2>&1 | sed -n 's/.*max_volume: \(.*\) dB/\1/p')
  ffmpeg -v error -y -i "$1" -af "volume=$(awk "BEGIN { print -1.5 - ($peak) }")dB" -map_metadata -1 -c:a libmp3lame -b:a 96k "$2"
  rm "$1"
}

cut rail railgun.mp3 0.02 1.9 0.9 1.5 "highpass=f=35"
# The main cannon: one shot, that rolls away.
cut boom tank.mp3 8.56 2.3 0.85 1.9 "highpass=f=30"
# Lightning: a strike of a Tesla coil and the buzz after it, which is made louder, or one would only hear the strike.
n=1
for start in 17.305 13.105 37.825; do
  cut "bolt-$n" tesla.mp3 $start 0.6 0.9 0.4 "highpass=f=90,lowpass=f=7500,acompressor=threshold=0.05:ratio=2.5:attack=4:release=60"
  n=$((n + 1))
done

# around NAME FILE START LONG CROSS MORE: goes round after LONG seconds. What comes after its end runs into its beginning for CROSS seconds, and there are 0.2 seconds more of it on both sides, because
# players of MP3 may add silence there.
around() {
  one=$(mktemp --suffix=.wav) two=$(mktemp --suffix=.wav)
  end=$(awk "BEGIN { print $3 + $4 }")
  same="aformat=channel_layouts=mono,aresample=44100,$6"
  ffmpeg -v error -y -stream_loop 1 -ss "$end" -t "$5" -i "$from/$2" -ss "$3" -t "$4" -i "$from/$2" -filter_complex "[0]$same,apad=whole_dur=$5[after];[1]$same[all];[after][all]acrossfade=d=$5:c1=qsin:c2=qsin" "$one"
  ffmpeg -v error -y -stream_loop 2 -i "$one" -af "atrim=$(awk "BEGIN { print $4 - 0.2 }"):$(awk "BEGIN { print 2 * $4 + 0.2 }"),asetpts=PTS-STARTPTS" "$two"
  rm "$one"
  save "$two" "web/sound-$1.mp3"
}
around flame flame.mp3 2 4 1 "highpass=f=40"
# The Gatling: 76 rounds in a second, so it goes round where the rounds after the end fall on those at the beginning. `echo` is how it stops.
around gatling cram.mp3 0.69 2.70505 0.05 "highpass=f=45,lowpass=f=9000"
# The engines: the Space Shuttle on its way up, long enough that nobody hears it go round.
around thrust shuttle.mp3 26 9 2 "highpass=f=35,lowpass=f=9000"
cut echo cram.mp3 3.4 2.2 1 1.7 "highpass=f=45,lowpass=f=9000"
# The rail gun charges, and `web/sound.js` makes it rise. The recording is only this long, and goes round by itself.
around charge charge.mp3 0 0.831791 0.05 "highpass=f=80,lowpass=f=9000"
# The engine room. What is a little higher than the hum is made louder, or phones would play nothing.
around engine engine.mp3 1.1 10.6 0.8 "highpass=f=35,equalizer=f=220:t=o:w=1.5:g=7,lowpass=f=2500"
# Six steps on a metal floor: `START:LOUDER` for each, so that all of them are as loud as each other, which they would not be with the same peak.
n=1
for one in 3.31:1.28 4.53:1.31 5.75:1.28 6.83:1.44 10.57:1.49 11.72:1.33; do
  ffmpeg -v error -y -ss "${one%:*}" -i "$from/steps.mp3" -af "aformat=channel_layouts=mono,aresample=44100,highpass=f=45,atrim=0:0.26,afade=in:d=0.002,afade=out:st=0.07:d=0.19,afade=out:st=0.07:d=0.19,volume=${one#*:}" -map_metadata -1 -c:a libmp3lame -b:a 96k "web/sound-step-$n.mp3"
  n=$((n + 1))
done
# One drop of water, for picking things. `web/sound.js` plays it lower, as notes.
cut drip drip.mp3 0 0.36 1 0.12 "highpass=f=300"
ls -l web/sound-*.mp3
