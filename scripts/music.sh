#!/bin/sh
# Cuts the music in web/music-*.mp3 out of its originals. docs/sounds.md says where to get those, and what each file has to be called.
# scripts/music.sh FOLDER
set -eu
from=$(cd "$1" && pwd)
cd "$(dirname "$0")/.."
stereo="aformat=channel_layouts=stereo:sample_fmts=fltp,aresample=44100"

# All of them equally loud, so that web/music.js only has to say how loud each may be. Only as a whole: what is quiet in a track stays quiet.
save() {
  loud=$(ffmpeg -hide_banner -i "$1" -af ebur128 -f null - 2>&1 | sed -n 's/^ *I: *\(-[0-9.]*\) LUFS.*/\1/p' | tail -1)
  ffmpeg -v error -y -i "$1" -af "volume=$(awk -v OFMT=%.6f "BEGIN { print -16 - ($loud) }")dB,alimiter=limit=0.89:level=false" -map_metadata -1 -c:a libmp3lame -b:a 112k "web/music-$2.mp3"
  rm "$1"
}

# around NAME FILE START AGAIN LONG CROSS: from START on, and from AGAIN on it goes round every LONG seconds. LONG is a whole number of bars, at which the track plays the same again. The last CROSS seconds before that run into
# those before AGAIN, and 0.2 seconds more follow, because players of MP3 may add silence at the start.
around() {
  raw=$(mktemp --suffix=.wav) end=$(awk -v OFMT=%.6f "BEGIN { print $4 + $5 }")
  ffmpeg -v error -y -i "$from/$2" -filter_complex "[0]$stereo,asplit=4[a][b][c][d];[a]atrim=$3:$(awk -v OFMT=%.6f "BEGIN { print $end - $6 }"),asetpts=PTS-STARTPTS[most];[b]atrim=$(awk -v OFMT=%.6f "BEGIN { print $end - $6 }"):$end,asetpts=PTS-STARTPTS,afade=out:d=$6:curve=qsin[old];[c]atrim=$(awk -v OFMT=%.6f "BEGIN { print $4 - $6 }"):$4,asetpts=PTS-STARTPTS,afade=in:d=$6:curve=qsin[new];[d]atrim=$4:$(awk -v OFMT=%.6f "BEGIN { print $4 + 0.2 }"),asetpts=PTS-STARTPTS[more];[old][new]amix=normalize=0[seam];[most][seam][more]concat=n=3:v=0:a=1" "$raw"
  save "$raw" "$1"
}

# once NAME FILE START LONG OUT: plays through and dies away in the last OUT seconds.
once() {
  raw=$(mktemp --suffix=.wav)
  ffmpeg -v error -y -i "$from/$2" -af "$stereo,atrim=$3:$(awk -v OFMT=%.6f "BEGIN { print $3 + $4 }"),asetpts=PTS-STARTPTS,afade=in:d=1.5,afade=out:st=$(awk -v OFMT=%.6f "BEGIN { print $4 - $5 }"):d=$5" "$raw"
  save "$raw" "$1"
}

once menu solar-sail.mp3 9 172 8
once calm-1 gravity-turn-calm.mp3 12.17 126 8
once calm-2 cosmic-navigation.ogg 1 152 6
around guard gravity-turn-action.mp3 117.82 117.82 88.615 0.4
around raider hostile-fleet-interception.mp3 24 40.4 120 0.4
around sentinel neural-malfunction.mp3 0 33.62 76.46 0.4
around nest hunter-class-lifeform.flac 0 28.33 89.302 0.4
around maw planetary-assault.mp3 26.1 59.3 85.5445 0.4
# This one goes round as a whole, so there is nothing to look for: only its beginning once more behind its end.
raw=$(mktemp --suffix=.wav)
ffmpeg -v error -y -stream_loop 1 -i "$from/epic-boss-battle.wav" -af "$stereo,atrim=0:$(awk -v OFMT=%.6f "BEGIN { print $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$from/epic-boss-battle.wav") + 0.2 }")" "$raw"
save "$raw" leviathan
ls -l web/music-*.mp3
