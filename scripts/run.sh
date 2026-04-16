#!/bin/bash
set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

cd "$ROOT_DIR"

COMMAND="${1:-dev}"

case "$COMMAND" in
  install)
    echo "Installing dependencies..." >&2
    npm install
    ;;
  dev)
    echo "Starting development server..." >&2
    npm install
    npm run dev
    ;;
  build)
    echo "Building production bundle..." >&2
    npm install
    npm run build
    ;;
  preview)
    echo "Starting preview server..." >&2
    npm install
    npm run build
    npm run preview
    ;;
  *)
    echo "Usage: bash scripts/run.sh [install|dev|build|preview]" >&2
    exit 1
    ;;
esac
