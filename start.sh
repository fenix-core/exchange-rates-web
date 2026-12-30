#!/bin/bash

# show errors and exit on error
set -euo pipefail;

cd "$(dirname "${BASH_SOURCE[0]}")";


# nvm source dir
export NVM_DIR="$HOME/.nvm";
if [ -s "$NVM_DIR/nvm.sh" ]; then
  \. "$NVM_DIR/nvm.sh" --no-use;
else
  echo "ERROR: nvm not found at $NVM_DIR/nvm.sh" >&2;
  exit 1;
fi

# Version from .nvmrc (downloaded only when missing)
nvm install;


pnpm install --frozen-lockfile;

pnpm dev;
