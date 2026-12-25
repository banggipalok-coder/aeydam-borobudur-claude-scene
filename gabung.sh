#!/usr/bin/env bash
# frames/ (2040) + suara -> borobudur.mp4, subtitle dibakar. Pakai campuran musik/SFX sendiri: SUARA=mix.wav bash gabung.sh
set -e; S="${SUARA:-suara.wav}"; F="${FRAMES:-frames}"; O="${1:-borobudur.mp4}"; FPS="${FPS:-30}"
N=$(ls "$F"/f*.jpg | wc -l); [ "$FPS" != 30 ] || [ "$N" = 2040 ] || { echo "frame kurang: $N dari 2040"; exit 1; }
D=$(awk "BEGIN{print $N/$FPS}"); VF="format=yuv420p"; [ -f subtitles.ass ] && VF="subtitles=subtitles.ass:fontsdir=fonts,$VF"
A=(); [ -f "$S" ] && A=(-i "$S" -map 0:v -map 1:a -af "apad" -c:a aac -b:a 192k)
ffmpeg -v error -y -framerate "$FPS" -pattern_type glob -i "$F/f*.jpg" "${A[@]}" -vf "$VF" -c:v libx264 -preset slow -crf 17 -t "$D" -movflags +faststart "$O"; echo "$O ($D dtk)"
