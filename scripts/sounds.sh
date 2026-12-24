#!/bin/sh
# Cuts the recordings in web/sound-*.mp3 out of their originals. docs/sounds.md says where to get those, and what each file has to be called.
# scripts/sounds.sh FOLDER
set -eu
from=$(cd "$1" && pwd)
cd "$(dirname "$0")/.."

# cut NAME FILE START LONG PITCH FADE MORE CURVE: one voice, higher or lower by PITCH, that dies away in the last FADE seconds and is as loud at its peak as all others.
cut() {
  out="web/sound-$1.mp3" raw=$(mktemp --suffix=.wav)
  start=$(awk "BEGIN { print $4 - $6 }")
  ffmpeg -v error -y -ss "$3" -i "$from/$2" -af "aformat=channel_layouts=mono,aresample=44100,asetrate=44100*$5,aresample=44100,$7,atrim=0:$4,afade=in:d=0.001,afade=out:st=$start:d=$6:curve=${8:-tri}" "$raw"
  save "$raw" "$out"
}

# As loud as it can be: what plays it decides how loud it is.
save() {
  peak=$(ffmpeg -i "$1" -af volumedetect -f null - 2>&1 | sed -n 's/.*max_volume: \(.*\) dB/\1/p')
  ffmpeg -v error -y -i "$1" -af "volume=$(awk "BEGIN { print -1.5 - ($peak) }")dB" -map_metadata -1 -c:a libmp3lame -b:a 96k "$2"
  rm "$1"
}

# The Gatling. It dies away fast, because the next round comes after a tenth of a second or less, and one should hear each.
cut shot 50cal.mp3 0.022 0.16 0.85 0.158 "highpass=f=45,lowpass=f=7000" cub
cut rail railgun.mp3 0.02 1.9 0.9 1.5 "highpass=f=35"
# Sparks an octave lower, or they are only a hiss.
cut bolt-1 sparks.mp3 0.924 0.5 0.5 0.3 "highpass=f=120,lowpass=f=9000"
cut bolt-2 sparks.mp3 5.512 0.5 0.5 0.3 "highpass=f=120,lowpass=f=9000"
# The flamethrower goes round after 4 seconds. The end runs into the beginning, and there is a little more on both sides, because players of MP3 may add silence there.
raw=$(mktemp --suffix=.wav)
ffmpeg -v error -y -i "$from/flame.mp3" -filter_complex "aformat=channel_layouts=mono,aresample=44100,highpass=f=40,asplit[a][b];[a]atrim=2:7,asetpts=PTS-STARTPTS[one];[b]atrim=2:3,asetpts=PTS-STARTPTS,afade=in:d=1:curve=qsin,adelay=4000[start];[one]afade=out:st=4:d=1:curve=qsin[end];[end][start]amix=2:normalize=0,atrim=1:5,asetpts=PTS-STARTPTS,asplit=3[x][y][z];[x]atrim=3.8:4,asetpts=PTS-STARTPTS[w];[z]atrim=0:0.2[v];[w][y][v]concat=n=3:v=0:a=1" "$raw"
save "$raw" web/sound-flame.mp3
ls -l web/sound-*.mp3
