"""STEP 6: Use the trained model to write.

School:  writing a story one word at a time, where each new word fits the words before it.
Grocery: "I have bread and cheese, so the next thing in my cart should be..."
"""
import argparse

import torch

from config import MODEL_FILE, pick_device
from step2_tokenize import VOCAB_SIZE, get_tokenizer
from step4_model import GPT


def load_model(device):
    if not MODEL_FILE.exists():
        raise SystemExit("No trained model yet. Run build.sh (or build.bat) first.")
    saved = torch.load(MODEL_FILE, map_location=device, weights_only=True)
    s = saved["settings"]
    model = GPT(VOCAB_SIZE, s["block_size"], s["n_layer"], s["n_head"], s["n_embd"])
    model.load_state_dict(saved["weights"])
    return model.to(device).eval()


def write(model, tokenizer, prompt, args, device):
    ids = tokenizer.encode_ordinary(prompt) or [tokenizer.eot_token]
    x = torch.tensor([ids], device=device)
    new = []
    for token in model.generate(x, args.tokens, args.temperature, args.top_k):
        if token == tokenizer.eot_token:        # the model thinks the story is over
            break
        new.append(token)
    print(prompt + tokenizer.decode(new) + "\n")


def main() -> None:
    parser = argparse.ArgumentParser(description="Write with the mini LLM")
    parser.add_argument("prompt", nargs="*", help="the words to start with")
    parser.add_argument("--tokens", type=int, default=80, help="how many tokens to write")
    parser.add_argument("--temperature", type=float, default=0.8,
                        help="0 = always the safest guess, 1 or more = wilder guesses")
    parser.add_argument("--top-k", type=int, default=40, help="only pick from the best K guesses")
    parser.add_argument("--seed", type=int, help="same seed = same story")
    args = parser.parse_args()
    if args.seed is not None:
        torch.manual_seed(args.seed)

    device = pick_device()
    model, tokenizer = load_model(device), get_tokenizer()
    if args.prompt:
        write(model, tokenizer, " ".join(args.prompt), args, device)
        return
    print("Type the start of a sentence and press Enter. Type quit to stop.\n")
    while True:
        try:
            prompt = input("you> ").strip()
        except (EOFError, KeyboardInterrupt):
            print()
            break
        if prompt.lower() in {"quit", "exit"}:
            break
        if prompt:
            write(model, tokenizer, prompt, args, device)


if __name__ == "__main__":
    main()
