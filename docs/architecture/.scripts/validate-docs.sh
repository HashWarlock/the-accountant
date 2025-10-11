#!/bin/bash
#
# validate-docs.sh
# Validates architecture documentation for consistency and completeness
#
# Usage: ./validate-docs.sh

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ARCHITECTURE_DIR="$(dirname "$SCRIPT_DIR")"

echo "🔍 Validating Architecture Documentation"
echo "========================================"
echo ""

ERRORS=0
WARNINGS=0

# Check for required files
echo "📋 Checking required files..."
REQUIRED_FILES=(
    "README.md"
    "c4-model/README.md"
    "adr/README.md"
    "security/threat-model.md"
    "deployment/production-deployment.md"
)

for file in "${REQUIRED_FILES[@]}"; do
    if [ -f "$ARCHITECTURE_DIR/$file" ]; then
        echo "   ✓ $file exists"
    else
        echo "   ✗ $file missing!"
        ((ERRORS++))
    fi
done

echo ""

# Check for broken links
echo "🔗 Checking for broken internal links..."
cd "$ARCHITECTURE_DIR"

# Find all markdown files
MD_FILES=$(find . -name "*.md" -not -path "./.generated/*")

for md_file in $MD_FILES; do
    # Extract markdown links: [text](path)
    # This regex captures both absolute and relative paths
    while IFS= read -r link; do
        # Clean up the link (remove ./ prefix, etc.)
        link=$(echo "$link" | sed 's#^\./##')

        # Skip external links (http/https)
        if [[ $link =~ ^https?:// ]]; then
            continue
        fi

        # Skip anchors without files
        if [[ $link =~ ^# ]]; then
            continue
        fi

        # Remove anchor from link
        file_part=$(echo "$link" | cut -d'#' -f1)

        # Skip if empty (anchor-only link)
        if [ -z "$file_part" ]; then
            continue
        fi

        # Calculate absolute path from markdown file location
        dir_part=$(dirname "$md_file")
        target_file="$dir_part/$file_part"

        # Normalize path
        target_file=$(realpath -m "$target_file" 2>/dev/null || echo "$target_file")

        # Check if file exists
        if [ ! -f "$target_file" ] && [ ! -d "$target_file" ]; then
            echo "   ⚠️  Broken link in $md_file: $link"
            ((WARNINGS++))
        fi
    done < <(grep -oP '\[.*?\]\(\K[^)]+' "$md_file" 2>/dev/null || true)
done

if [ $WARNINGS -eq 0 ]; then
    echo "   ✓ No broken links found"
fi

echo ""

# Check ADR numbering
echo "📝 Checking ADR numbering..."
cd "$ARCHITECTURE_DIR/adr"
ADR_FILES=($(ls *.md 2>/dev/null | grep -E '^[0-9]{4}' | sort || true))

expected=1
for adr_file in "${ADR_FILES[@]}"; do
    # Extract number from filename
    number=$(echo "$adr_file" | grep -oP '^\d+')

    # Remove leading zeros
    number=$((10#$number))

    if [ $number -ne $expected ]; then
        echo "   ⚠️  ADR numbering gap: expected $expected, found $number"
        ((WARNINGS++))
    fi

    ((expected++))
done

if [ $expected -eq 1 ]; then
    echo "   ⚠️  No ADRs found"
    ((WARNINGS++))
else
    echo "   ✓ ADR numbering is sequential (found $((expected-1)) ADRs)"
fi

echo ""

# Check for TODO markers
echo "📌 Checking for TODO markers..."
cd "$ARCHITECTURE_DIR"
TODO_COUNT=$(grep -r "TODO\|FIXME\|XXX" --include="*.md" . | wc -l)

if [ $TODO_COUNT -gt 0 ]; then
    echo "   ⚠️  Found $TODO_COUNT TODO markers:"
    grep -r "TODO\|FIXME\|XXX" --include="*.md" -n . | head -10
    if [ $TODO_COUNT -gt 10 ]; then
        echo "   ... and $((TODO_COUNT - 10)) more"
    fi
    ((WARNINGS++))
else
    echo "   ✓ No TODO markers found"
fi

echo ""

# Check diagram files
echo "🖼️  Checking C4 PlantUML diagrams..."
cd "$ARCHITECTURE_DIR/c4-model"
PUML_FILES=($(ls *.puml 2>/dev/null || true))

if [ ${#PUML_FILES[@]} -eq 0 ]; then
    echo "   ✗ No PlantUML diagrams found!"
    ((ERRORS++))
else
    echo "   ✓ Found ${#PUML_FILES[@]} PlantUML diagrams"

    # Check for required C4 includes
    for puml_file in "${PUML_FILES[@]}"; do
        if ! grep -q "C4-PlantUML" "$puml_file"; then
            echo "   ⚠️  $puml_file missing C4-PlantUML include"
            ((WARNINGS++))
        fi
    done
fi

echo ""

# Check for outdated timestamps
echo "📅 Checking last updated dates..."
OLD_THRESHOLD=365  # days
CURRENT_DATE=$(date +%s)

while IFS= read -r file; do
    # Extract date from markdown (looking for pattern: *Last Updated: YYYY-MM-DD*)
    last_updated=$(grep -oP "Last [Uu]pdated: \K\d{4}-\d{2}-\d{2}" "$file" 2>/dev/null || true)

    if [ -n "$last_updated" ]; then
        # Convert to seconds
        file_date=$(date -d "$last_updated" +%s 2>/dev/null || echo "0")

        if [ $file_date -ne 0 ]; then
            # Calculate age in days
            age_days=$(( (CURRENT_DATE - file_date) / 86400 ))

            if [ $age_days -gt $OLD_THRESHOLD ]; then
                echo "   ⚠️  $file not updated for $age_days days (last: $last_updated)"
                ((WARNINGS++))
            fi
        fi
    else
        echo "   ⚠️  $file missing 'Last Updated' timestamp"
        ((WARNINGS++))
    fi
done < <(find "$ARCHITECTURE_DIR" -name "*.md" -not -path "*/.generated/*")

echo ""

# Summary
echo "================================="
echo "Validation Summary"
echo "================================="
echo ""

if [ $ERRORS -eq 0 ] && [ $WARNINGS -eq 0 ]; then
    echo "✨ All checks passed!"
    echo ""
    exit 0
else
    echo "Found:"
    echo "   🔴 Errors: $ERRORS"
    echo "   🟡 Warnings: $WARNINGS"
    echo ""

    if [ $ERRORS -gt 0 ]; then
        echo "Please fix errors before committing."
        exit 1
    else
        echo "Warnings should be addressed when possible."
        exit 0
    fi
fi
