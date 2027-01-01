#!/usr/bin/env bash
# RUN (Mac and Linux): type to your model.
#   bash run.sh                                   chat style, type quit to stop
#   bash run.sh "The teacher said"                write one story and stop
#   bash run.sh "The teacher said" --temperature 0.5
set -euo pipefail
cd "$(dirname "$0")"
if [ ! -x .venv/bin/python ]; then
  echo "The toolbox is missing. Run  bash setup.sh  first."
  exit 1
fi
.venv/bin/python code/step6_generate.py "$@"
