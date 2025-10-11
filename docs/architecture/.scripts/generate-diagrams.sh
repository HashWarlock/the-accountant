#!/bin/bash
#
# generate-diagrams.sh
# Generates all PlantUML diagrams to PNG and SVG formats
#
# Usage: ./generate-diagrams.sh
#
# Prerequisites:
#   - PlantUML installed (brew install plantuml or apt install plantuml)
#   - Or Docker: docker pull plantuml/plantuml

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ARCHITECTURE_DIR="$(dirname "$SCRIPT_DIR")"
C4_MODEL_DIR="$ARCHITECTURE_DIR/c4-model"
OUTPUT_DIR="$ARCHITECTURE_DIR/.generated"

echo "🎨 Generating Architecture Diagrams"
echo "===================================="
echo ""

# Create output directory
mkdir -p "$OUTPUT_DIR/png"
mkdir -p "$OUTPUT_DIR/svg"

# Check if PlantUML is available
if command -v plantuml &> /dev/null; then
    PLANTUML_CMD="plantuml"
    echo "✓ Using local PlantUML installation"
elif command -v docker &> /dev/null; then
    PLANTUML_CMD="docker run --rm -v ${ARCHITECTURE_DIR}:/data plantuml/plantuml"
    echo "✓ Using PlantUML Docker image"
else
    echo "❌ Error: PlantUML not found!"
    echo "   Install with: brew install plantuml (Mac) or apt install plantuml (Linux)"
    echo "   Or use Docker: docker pull plantuml/plantuml"
    exit 1
fi

echo ""

# Generate PNG diagrams
echo "📊 Generating PNG diagrams..."
$PLANTUML_CMD -tpng -o "$OUTPUT_DIR/png" "$C4_MODEL_DIR"/*.puml
echo "   ✓ PNG diagrams saved to: $OUTPUT_DIR/png/"

# Generate SVG diagrams (better for web/docs)
echo "📊 Generating SVG diagrams..."
$PLANTUML_CMD -tsvg -o "$OUTPUT_DIR/svg" "$C4_MODEL_DIR"/*.puml
echo "   ✓ SVG diagrams saved to: $OUTPUT_DIR/svg/"

echo ""
echo "✨ All diagrams generated successfully!"
echo ""
echo "Generated files:"
ls -lh "$OUTPUT_DIR/png"/*.png 2>/dev/null || echo "   No PNG files"
ls -lh "$OUTPUT_DIR/svg"/*.svg 2>/dev/null || echo "   No SVG files"

echo ""
echo "📝 Next steps:"
echo "   - Review diagrams in $OUTPUT_DIR/"
echo "   - Commit generated images to git (optional)"
echo "   - Include in documentation or presentations"
echo ""
