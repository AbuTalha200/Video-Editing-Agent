#!/usr/bin/env bash
set -e
cd "D:/The Gold/05 - Faceless YouTube/faceless-videos/clay-atlas/Generated image provided"
mkdir -p "D:/The Gold/05 - Faceless YouTube/faceless-videos/clay-atlas/_review"
ffmpeg -hide_banner -loglevel error -pattern_type glob -i "*.webp" -vf "scale=360:203:force_original_aspect_ratio=decrease,pad=360:203:(ow-iw)/2:(oh-ih)/2,tile=5x5" -frames:v 1 "D:/The Gold/05 - Faceless YouTube/faceless-videos/clay-atlas/_review/webp_sheet.jpg" -y
ffmpeg -hide_banner -loglevel error -pattern_type glob -i "*.jpeg" -vf "scale=360:203:force_original_aspect_ratio=decrease,pad=360:203:(ow-iw)/2:(oh-ih)/2,tile=5x4" -frames:v 1 "D:/The Gold/05 - Faceless YouTube/faceless-videos/clay-atlas/_review/jpeg_sheet.jpg" -y
ffmpeg -hide_banner -loglevel error -pattern_type glob -i "*.png" -vf "scale=360:203:force_original_aspect_ratio=decrease,pad=360:203:(ow-iw)/2:(oh-ih)/2,tile=4x3" -frames:v 1 "D:/The Gold/05 - Faceless YouTube/faceless-videos/clay-atlas/_review/png_sheet.jpg" -y
echo DONE
