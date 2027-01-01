#!/usr/bin/env bash
# SETUP (Mac and Linux): makes a private toolbox for this project and fills it.
# Run it once:  bash setup.sh
set -euo pipefail
cd "$(dirname "$0")"

# 1. Find Python 3.10 or newer.
PYTHON=""
for name in python3.14 python3.13 python3.12 python3.11 python3 python3.10 python; do
  if command -v "$name" >/dev/null 2>&1 &&
     "$name" -c 'import sys; sys.exit(sys.version_info < (3, 10))' 2>/dev/null; then
    PYTHON="$name"
    break
  fi
done
if [ -z "$PYTHON" ]; then
  echo "I need Python 3.10 or newer. Get it at https://www.python.org/downloads/ and try again."
  exit 1
fi
echo "Using $("$PYTHON" --version)"

# 2. Make the toolbox (a "virtual environment"), so nothing else on the computer changes.
if [ ! -x .venv/bin/python ]; then
  "$PYTHON" -m venv .venv || {
    echo "Could not make the toolbox. On Ubuntu or Debian, run: sudo apt install python3-venv"
    exit 1
  }
fi
PIP=(.venv/bin/python -m pip install --disable-pip-version-check)

# 3. Fill the toolbox. This is the slow part.
echo "Installing PyTorch. This is a big download, so it may take a few minutes..."
if [ "$(uname -s)" = "Linux" ] && ! command -v nvidia-smi >/dev/null 2>&1; then
  # No NVIDIA card? Try the smaller version first.
  "${PIP[@]}" --quiet torch --index-url https://download.pytorch.org/whl/cpu ||
    echo "The small version was not available. Getting the regular one."
fi
"${PIP[@]}" --quiet -r requirements.txt

# 4. Check that it all works.
.venv/bin/python code/check_setup.py
echo
echo "Setup is done. Next, run:  bash build.sh"
