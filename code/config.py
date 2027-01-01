"""All the settings live here, like the front page of a recipe card.

A "preset" is a ready-made set of choices. Pick one by name:
    quick  - a 1-minute test to see that everything works
    small  - the normal choice for a laptop (no graphics card needed)
    reel   - the 12-layer size shown in the video (needs a good graphics card)
"""
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "data" / "raw"                   # text files go in here
TOKENS_FILE = ROOT / "data" / "tokens.pt"         # the text, turned into numbers
TOKENIZER_CACHE = ROOT / "data" / "tokenizer_cache"
OUT_DIR = ROOT / "out"
MODEL_FILE = OUT_DIR / "model.pt"                 # the trained model
LOSS_FILE = OUT_DIR / "loss.csv"                  # the "report card" from training


@dataclass
class Settings:
    # --- the size of the model ---
    n_layer: int = 4          # how many blocks are stacked up
    n_head: int = 4           # how many "readers" look at the words in each block
    n_embd: int = 128         # how many numbers describe each token
    block_size: int = 128     # how many tokens the model can look back at
    dropout: float = 0.1      # hide some numbers while training, so it can't just memorize

    # --- how it studies ---
    batch_size: int = 8       # how many snippets it reads at once
    max_steps: int = 2000     # how many practice rounds
    learning_rate: float = 1e-3   # how big each fix is
    warmup_steps: int = 100   # start with tiny fixes, then speed up
    eval_every: int = 100     # how often to give it a pop quiz


PRESETS = {
    "quick": Settings(n_layer=2, n_head=2, n_embd=64, block_size=64,
                      max_steps=60, warmup_steps=10, eval_every=20),
    "small": Settings(),
    "reel": Settings(n_layer=12, n_head=12, n_embd=768,
                     max_steps=3000, learning_rate=3e-4),
}


def pick_device() -> str:
    """Use the fastest chip this computer has."""
    import torch
    if torch.cuda.is_available():
        return "cuda"                       # NVIDIA graphics card
    if torch.backends.mps.is_available():
        return "mps"                        # Apple chip (M1 and newer)
    return "cpu"                            # every computer has this
