"""STEP 3: Grab small snippets of text, in groups called batches.

School:  a fill-in-the-blank worksheet. "Roses are ____."
Grocery: a list with one thing smudged. "peanut butter and ____."

x is what the model sees. y is the answer key: the same text, moved over by one.
    x:  Let    's     build   a
    y:  's     build  a       language
"""
import torch

from config import TOKENS_FILE


def load_tokens() -> dict:
    if not TOKENS_FILE.exists():
        raise SystemExit("No tokens yet. Run build.sh (or build.bat) first.")
    return torch.load(TOKENS_FILE, weights_only=True)


def get_batch(tokens, batch_size: int, block_size: int, device: str = "cpu"):
    """Pick random starting spots and cut out one snippet from each spot."""
    if len(tokens) <= block_size:
        raise SystemExit("Not enough text for even one snippet. Add more .txt files to data/raw/.")
    starts = torch.randint(len(tokens) - block_size, (batch_size,))
    x = torch.stack([tokens[i : i + block_size] for i in starts])
    y = torch.stack([tokens[i + 1 : i + 1 + block_size] for i in starts])
    return x.long().to(device), y.long().to(device)
