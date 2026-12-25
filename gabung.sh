#!/usr/bin/env bash
# frames/ + suara.wav (voice over) -> borobudur.mp4. Subtitle dibakar bila subtitles.ass ada.
set -e; S="${SUARA:-suara.wav}"; F="${FRAMES:-frames}"; O="${1:-borobudur.mp4}"; FPS="${FPS:-30}"
N=$(ls "$F"/f*.jpg | wc -l); [ "$FPS" != 30 ] || [ "$N" = 670 ] || { echo "frame kurang: $N dari 670"; exit 1; }
VF="format=yuv420p"; [ -f subtitles.ass ] && VF="subtitles=subtitles.ass:fontsdir=fonts,$VF"
A=(); [ -f "$S" ] && A=(-i "$S" -map 0:v -map 1:a -af "atrim=0:22.333,afade=t=out:st=22.25:d=0.08" -c:a aac -b:a 192k)
ffmpeg -v error -y -framerate "$FPS" -pattern_type glob -i "$F/f*.jpg" "${A[@]}" -vf "$VF" -c:v libx264 -preset slow -crf 17 -t 22.333 -movflags +faststart "$O"; echo "$O"
