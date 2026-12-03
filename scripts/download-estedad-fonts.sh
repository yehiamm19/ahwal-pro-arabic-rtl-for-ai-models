#!/usr/bin/env bash
# Download Estedad TTF fonts from Google Fonts into assets/font/
# so the extension can load them from chrome-extension:// and avoid CSP blocks on sites.
set -e
FONT_DIR="$(dirname "$0")/../assets/font"
mkdir -p "$FONT_DIR"
curl -sL -o "$FONT_DIR/estedad-regular.ttf" "https://fonts.gstatic.com/s/estedad/v3/QdVJSTk1OgitjvYTDpnsTdH9KGslJX_6Jpgj.ttf"
curl -sL -o "$FONT_DIR/estedad-bold.ttf" "https://fonts.gstatic.com/s/estedad/v3/QdVJSTk1OgitjvYTDpnsTdH9KGslJX8dIZgj.ttf"
echo "Done. Fonts saved to $FONT_DIR"