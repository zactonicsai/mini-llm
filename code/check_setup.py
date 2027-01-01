"""Checks that the toolbox works. setup.sh and setup.bat run this at the end."""
import platform

import torch

from config import pick_device
from step2_tokenize import get_tokenizer

NAMES = {"cuda": "NVIDIA graphics card (fast)", "mps": "Apple chip (fast)",
         "cpu": "regular processor (slower, but it works)"}

print(f"  Python {platform.python_version()}, PyTorch {torch.__version__}")
print(f"  Training will use: {NAMES[pick_device()]}")
try:
    tokenizer = get_tokenizer()          # downloads the word list the first time
except Exception as problem:             # no internet, or a school filter in the way
    raise SystemExit(
        f"  Could not download the GPT-2 tokenizer: {problem}\n"
        "  Check your internet. A school or work filter may be blocking it. Then run setup again.")
words = "Let's build a language model."
print(f"  Tokenizer test: {words!r} -> {tokenizer.encode(words)}")
