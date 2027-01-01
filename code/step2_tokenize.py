"""STEP 2: Chop the text into tokens and give every token a number.

School:  each student has an ID number. The office computer uses the number, not the name.
Grocery: each item has a barcode. The register reads the barcode, not the picture on the box.

We use the same tokenizer as GPT-2. It knows 50,257 different tokens.
"""
import os

from config import RAW_DIR, TOKENIZER_CACHE, TOKENS_FILE

# Keep the tokenizer's word list inside this project, so it only downloads once.
TOKENIZER_CACHE.mkdir(parents=True, exist_ok=True)
os.environ.setdefault("TIKTOKEN_CACHE_DIR", str(TOKENIZER_CACHE))

import tiktoken  # noqa: E402  (must come after the cache folder is set)
import torch     # noqa: E402

VOCAB_SIZE = 50257


def get_tokenizer():
    return tiktoken.get_encoding("gpt2")


def main() -> None:
    print("STEP 2: turning text into tokens")
    tokenizer = get_tokenizer()
    end_of_text = tokenizer.eot_token          # a special "the end" token between files
    train, quiz = [], []
    for file in sorted(RAW_DIR.glob("*.txt")):
        ids = tokenizer.encode_ordinary(file.read_text(encoding="utf-8")) + [end_of_text]
        # Keep the last 10% of each file hidden. We use it later as a fair pop quiz.
        cut = int(len(ids) * 0.9)
        train += ids[:cut]
        quiz += ids[cut:]
        print(f"  {file.name}: {len(ids):,} tokens")
    if not train:
        raise SystemExit("No text found in data/raw/. Run step 1 first, or add a .txt file.")
    torch.save({"train": torch.tensor(train, dtype=torch.int32),
                "quiz": torch.tensor(quiz, dtype=torch.int32)}, TOKENS_FILE)
    print(f"  study pile: {len(train):,} tokens   pop quiz pile: {len(quiz):,} tokens")


if __name__ == "__main__":
    main()
