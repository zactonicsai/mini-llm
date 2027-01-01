"""Saves real numbers from your trained model for the docs page. Run after build.sh:
    .venv/bin/python docs/make_demo_data.py   and then   docs/build-docs.sh
"""
import csv
import json
import sys
from pathlib import Path

import torch

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "code"))
from config import LOSS_FILE, TOKENS_FILE, pick_device          # noqa: E402
from step2_tokenize import get_tokenizer                        # noqa: E402
from step6_generate import load_model                           # noqa: E402

STORIES = [("It is a truth", 3), ("The captain looked at", 9), ("Mr.", 10), ("The white", 3)]
SPINNER_PROMPT = "The white"

device = pick_device()
model, tok = load_model(device), get_tokenizer()


@torch.no_grad()
def next_scores(ids):
    return model(torch.tensor([ids[-model.block_size:]], device=device))[0, -1].cpu()


def story(prompt, seed, length=16, temperature=0.8, top_k=40):
    torch.manual_seed(seed)
    ids, steps = tok.encode(prompt), []
    start = [[i, tok.decode([i])] for i in ids]
    for _ in range(length):
        scores = next_scores(ids)
        chances = scores.softmax(-1)
        top = chances.topk(4)
        cooled = scores / temperature
        cooled[cooled < cooled.topk(top_k).values[-1]] = float("-inf")
        pick = torch.multinomial(cooled.softmax(-1), 1).item()
        steps.append({"guesses": [[tok.decode([i]), round(p, 4)]
                                  for p, i in zip(top.values.tolist(), top.indices.tolist())],
                      "pick": [pick, tok.decode([pick]), round(chances[pick].item(), 4)]})
        ids.append(pick)
    return {"start": start, "steps": steps}


top = next_scores(tok.encode(SPINNER_PROMPT)).topk(8)
loss = [[int(r["step"]), float(r["study_loss"]), float(r["quiz_loss"]) if r["quiz_loss"] else None]
        for r in csv.DictReader(open(LOSS_FILE))]
piles = torch.load(TOKENS_FILE, weights_only=True)
data = {
    "stories": [story(p, s) for p, s in STORIES],
    "spinner": {"prompt": SPINNER_PROMPT,
                "scores": [[tok.decode([i]), round(v, 3)]
                           for v, i in zip(top.values.tolist(), top.indices.tolist())]},
    "loss": loss,
    "tokens": {name: len(pile) for name, pile in piles.items()},
}
(HERE / "src" / "demo.json").write_text(json.dumps(data), encoding="utf-8")
print("Saved docs/src/demo.json")
