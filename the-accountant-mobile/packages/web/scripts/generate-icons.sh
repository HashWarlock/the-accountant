#!/bin/bash

# Generate PWA icons from SVG source
# Requires ImageMagick (convert command)

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ICON_DIR="$SCRIPT_DIR/../public/icons"
SOURCE_SVG="$ICON_DIR/icon.svg"

# Icon sizes for PWA
SIZES=(72 96 128 144 152 192 384 512)

echo "🎨 Generating PWA icons from $SOURCE_SVG"

# Check if source SVG exists
if [ ! -f "$SOURCE_SVG" ]; then
  echo "❌ Error: Source SVG not found at $SOURCE_SVG"
  exit 1
fi

# Check if ImageMagick is installed
if ! command -v convert &> /dev/null; then
  echo "❌ Error: ImageMagick (convert) is not installed"
  echo "Install with: sudo apt-get install imagemagick (Ubuntu/Debian)"
  exit 1
fi

# Create icons directory if it doesn't exist
mkdir -p "$ICON_DIR"

# Generate each icon size
for size in "${SIZES[@]}"; do
  output="$ICON_DIR/icon-${size}x${size}.png"
  echo "  📐 Generating ${size}x${size}..."
  convert -background none -resize "${size}x${size}" "$SOURCE_SVG" "$output"
done

echo "✅ All icons generated successfully!"
echo "📍 Icons saved to: $ICON_DIR"
