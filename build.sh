#!/usr/bin/env bash
# BUILD (Mac and Linux): gets the text, makes tokens, and trains the model.
#   bash build.sh          normal size, good for a laptop
#   bash build.sh quick    one-minute test
#   bash build.sh reel     the 12-layer size from the video (needs a strong graphics card)
set -euo pipefail
cd "$(dirname "$0")"
if [ ! -x .venv/bin/python ]; then
  echo "The toolbox is missing. Run  bash setup.sh  first."
  exit 1
fi
.venv/bin/python code/step1_get_text.py
.venv/bin/python code/step2_tokenize.py
.venv/bin/python code/step5_train.py "$@"
echo
echo "Build is done. Next, run:  bash run.sh"
