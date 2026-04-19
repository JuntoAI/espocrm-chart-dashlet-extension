#!/usr/bin/env bash
#
# Build script for Chart Dashlet EspoCRM Extension
# Packages manifest.json and files/ into chart-dashlet-extension.zip
#

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

OUTPUT_NAME="chart-dashlet-extension.zip"

# Remove previous build artifact if it exists
rm -f "$OUTPUT_NAME"

# Package only manifest.json and files/ directory
zip -r -9 "$OUTPUT_NAME" manifest.json files/

echo ""
echo "Build complete: ${OUTPUT_NAME}"
