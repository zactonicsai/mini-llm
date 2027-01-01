"""STEP 5: Training. Guess, check, fix, repeat.

School:  take a practice quiz, look at the answer key, fix your mistakes, try again.
Grocery: guess the total before you check out. Each trip, your guess gets closer.
"""
import argparse
import csv
import math
import time
from dataclasses import asdict

import torch
import torch.nn.functional as F

from config import LOSS_FILE, MODEL_FILE, OUT_DIR, PRESETS, pick_device
from step2_tokenize import VOCAB_SIZE
from step3_batches import get_batch, load_tokens
from step4_model import GPT


def get_loss(model, x, y):
    """Loss = how surprised the model was by the right answer. Lower is better."""
    logits = model(x)
    return F.cross_entropy(logits.flatten(0, 1), y.flatten())


def fix_size(step, s):
    """Start with tiny fixes, go full speed, then slow down to finish neatly."""
    if step < s.warmup_steps:
        return s.learning_rate * (step + 1) / s.warmup_steps
    progress = (step - s.warmup_steps) / max(1, s.max_steps - s.warmup_steps)
    return s.learning_rate * (0.1 + 0.9 * 0.5 * (1 + math.cos(math.pi * progress)))


@torch.no_grad()
def pop_quiz(model, tokens, s, device, rounds=20):
    """Test the model on text it has never studied."""
    model.eval()
    total = sum(get_loss(model, *get_batch(tokens, s.batch_size, s.block_size, device)).item()
                for _ in range(rounds))
    model.train()
    return total / rounds


def main() -> None:
    parser = argparse.ArgumentParser(description="Train the mini LLM")
    parser.add_argument("preset", nargs="?", default="small", choices=PRESETS)
    parser.add_argument("--steps", type=int, help="change the number of practice rounds")
    parser.add_argument("--seed", type=int, default=1337, help="same seed = same random choices")
    args = parser.parse_args()

    s = PRESETS[args.preset]
    if args.steps:
        s.max_steps = args.steps
    torch.manual_seed(args.seed)
    device = pick_device()
    tokens = load_tokens()
    OUT_DIR.mkdir(exist_ok=True)

    model = GPT(VOCAB_SIZE, s.block_size, s.n_layer, s.n_head, s.n_embd, s.dropout).to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=s.learning_rate)
    print(f"STEP 5: training '{args.preset}' on {device}: "
          f"{model.count_numbers():,} numbers to tune, {s.max_steps} rounds")

    best, started = float("inf"), time.time()
    with open(LOSS_FILE, "w", newline="") as file:
        report = csv.writer(file)
        report.writerow(["step", "study_loss", "quiz_loss"])

        for step in range(s.max_steps):
            for group in optimizer.param_groups:
                group["lr"] = fix_size(step, s)

            x, y = get_batch(tokens["train"], s.batch_size, s.block_size, device)
            loss = get_loss(model, x, y)        # 1. guess, and see how wrong it was
            optimizer.zero_grad()
            loss.backward()                     # 2. find which numbers caused the mistake
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()                    # 3. nudge those numbers a tiny bit

            last = step == s.max_steps - 1
            if step % s.eval_every == 0 or last:
                quiz = pop_quiz(model, tokens["quiz"], s, device)
                report.writerow([step, f"{loss.item():.4f}", f"{quiz:.4f}"])
                file.flush()
                note = ""
                if quiz < best:                 # keep the version with the best quiz score
                    best, note = quiz, "  saved"
                    torch.save({"settings": asdict(s), "weights": model.state_dict()}, MODEL_FILE)
                print(f"  step {step:5d} | loss {loss.item():7.4f} | quiz {quiz:7.4f} "
                      f"| {time.time() - started:5.0f}s{note}", flush=True)
            elif step % 10 == 0:
                report.writerow([step, f"{loss.item():.4f}", ""])

    print(f"Done! Best quiz loss: {best:.4f}. Model saved in {MODEL_FILE}")


if __name__ == "__main__":
    main()
