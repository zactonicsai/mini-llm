"""Quick tests. Run:  .venv/bin/python code/test_llm.py   (Windows: .venv\\Scripts\\python)"""
import math

import torch
import torch.nn.functional as F

from step1_get_text import article_text, clean_book
from step3_batches import get_batch
from step4_model import GPT


def small_model(vocab=50, **kw):
    torch.manual_seed(0)
    return GPT(vocab_size=vocab, block_size=16, n_layer=2, n_head=2, n_embd=32, **kw)


def test_answer_key_is_shifted_by_one():
    x, y = get_batch(torch.arange(100), batch_size=4, block_size=16)
    assert torch.equal(x + 1, y)


def test_shapes():
    x = torch.randint(50, (3, 16))
    assert small_model()(x).shape == (3, 16, 50)


def test_no_peeking_at_later_words():
    model = small_model().eval()
    a = torch.randint(50, (1, 16))
    b = a.clone()
    b[0, 10:] = (b[0, 10:] + 1) % 50                     # change only the later words
    assert torch.allclose(model(a)[0, :10], model(b)[0, :10], atol=1e-5)


def test_new_model_is_just_guessing():
    x = torch.randint(50, (8, 16))
    y = torch.randint(50, (8, 16))
    loss = F.cross_entropy(small_model()(x).flatten(0, 1), y.flatten()).item()
    assert abs(loss - math.log(50)) < 0.3


def test_it_can_learn():
    model = small_model()
    optimizer = torch.optim.AdamW(model.parameters(), lr=3e-3)
    x, y = get_batch(torch.arange(50).repeat(4), batch_size=8, block_size=16)
    for _ in range(150):
        loss = F.cross_entropy(model(x).flatten(0, 1), y.flatten())
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()
    assert loss.item() < 0.1


def test_generate_writes_the_right_amount():
    made = list(small_model().generate(torch.zeros((1, 1), dtype=torch.long), how_many=20))
    assert len(made) == 20 and all(0 <= t < 50 for t in made)


def test_book_cleaning():
    book = ("legal stuff\n*** START OF THE PROJECT GUTENBERG EBOOK X ***\n\nOne line\nbroken up.\n\n"
            "Two.\n\n*** END OF THE PROJECT GUTENBERG EBOOK X ***\nmore legal stuff")
    assert clean_book(book) == "One line broken up.\n\nTwo."


def test_wikipedia_reply():
    assert article_text('{"query":{"pages":[{"title":"A","extract":"Hello."}]}}') == "Hello."


if __name__ == "__main__":
    for name, test in list(globals().items()):
        if name.startswith("test_"):
            test()
            print(f"  ok  {name[5:].replace('_', ' ')}")
    print("All tests passed.")
