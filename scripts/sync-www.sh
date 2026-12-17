#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

cp "$ROOT_DIR/index.html" "$ROOT_DIR/www/index.html"
cp "$ROOT_DIR/style/index.css" "$ROOT_DIR/www/style/index.css"
rm -rf "$ROOT_DIR/www/code"
mkdir -p "$ROOT_DIR/www/code"
cp "$ROOT_DIR/code/"*.js "$ROOT_DIR/www/code/"

echo "Synced index.html, style/index.css, and code/*.js -> www/"
