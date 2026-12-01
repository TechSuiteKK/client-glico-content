#!/bin/bash
# Web search feature setup (Mac). Double-click THIS file to run it.
# (.claude/setup/do-not-open-setup-web-search.js is the actual logic this file calls - do not open it directly.)
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed."
  echo "Please install the LTS version from https://nodejs.org/ and double-click this file again."
  echo
  read -p "Press Enter to close this window..."
  exit 1
fi

node ".claude/setup/do-not-open-setup-web-search.js"
echo
read -p "Press Enter to close this window..."
