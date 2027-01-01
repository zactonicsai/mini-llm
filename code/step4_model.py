"""STEP 4: The model itself, a GPT built from small parts.

The path a token takes:
    number -> a list of numbers that describes it (embedding)
           -> many blocks, and each block does two jobs:
                1. attention:    look back at earlier words that matter
                2. feed-forward: think about what was found
           -> a score for every one of the 50,257 tokens that could come next
"""
import torch
import torch.nn as nn
import torch.nn.functional as F


class Attention(nn.Module):
    """Each word looks back and decides which earlier words to listen to.

    School: you hear "she" in a story and look back to find out who "she" is.
    """

    def __init__(self, n_embd, n_head, dropout):
        super().__init__()
        assert n_embd % n_head == 0, "n_embd must divide evenly by n_head"
        self.n_head = n_head
        self.dropout = dropout
        self.make_qkv = nn.Linear(n_embd, 3 * n_embd)   # question, label, and message
        self.combine = nn.Linear(n_embd, n_embd)

    def forward(self, x):
        batch, time, width = x.shape
        # Every word makes a question (q), a label (k), and a message (v).
        q, k, v = self.make_qkv(x).split(width, dim=2)
        # Split the work between several heads, like a group project.
        q, k, v = (part.view(batch, time, self.n_head, width // self.n_head).transpose(1, 2)
                   for part in (q, k, v))
        # Match questions to labels, then mix the messages.
        # is_causal=True means NO PEEKING at words that come later.
        x = F.scaled_dot_product_attention(
            q, k, v, is_causal=True, dropout_p=self.dropout if self.training else 0.0)
        x = x.transpose(1, 2).reshape(batch, time, width)
        return self.combine(x)


class FeedForward(nn.Module):
    """After listening, each word gets some quiet time to think by itself."""

    def __init__(self, n_embd):
        super().__init__()
        self.grow = nn.Linear(n_embd, 4 * n_embd)
        self.shrink = nn.Linear(4 * n_embd, n_embd)

    def forward(self, x):
        return self.shrink(F.gelu(self.grow(x)))


class Block(nn.Module):
    """One layer: listen, then think. The "x +" keeps the old notes and adds new ones."""

    def __init__(self, n_embd, n_head, dropout):
        super().__init__()
        self.norm1 = nn.LayerNorm(n_embd)
        self.attention = Attention(n_embd, n_head, dropout)
        self.norm2 = nn.LayerNorm(n_embd)
        self.think = FeedForward(n_embd)
        self.drop = nn.Dropout(dropout)

    def forward(self, x):
        x = x + self.drop(self.attention(self.norm1(x)))
        x = x + self.drop(self.think(self.norm2(x)))
        return x


class GPT(nn.Module):
    def __init__(self, vocab_size=50257, block_size=128, n_layer=12, n_head=12,
                 n_embd=768, dropout=0.0):
        super().__init__()
        self.block_size = block_size
        self.token_table = nn.Embedding(vocab_size, n_embd)     # what each token means
        self.position_table = nn.Embedding(block_size, n_embd)  # 1st word, 2nd word, ...
        self.drop = nn.Dropout(dropout)
        self.blocks = nn.ModuleList(Block(n_embd, n_head, dropout) for _ in range(n_layer))
        self.final_norm = nn.LayerNorm(n_embd)
        self.scores = nn.Linear(n_embd, vocab_size, bias=False)
        self.scores.weight = self.token_table.weight   # share one table to save space

        # Start every number small and random. It knows nothing yet!
        for name, number in self.named_parameters():
            if name.endswith("bias"):
                nn.init.zeros_(number)
            elif "norm" not in name:
                # The last layer of each job starts extra small, so deep stacks stay calm.
                calm = name.endswith(("combine.weight", "shrink.weight"))
                nn.init.normal_(number, std=0.02 / (2 * n_layer) ** 0.5 if calm else 0.02)

    def forward(self, x):
        positions = torch.arange(x.shape[1], device=x.device)
        x = self.drop(self.token_table(x) + self.position_table(positions))
        for block in self.blocks:
            x = block(x)
        return self.scores(self.final_norm(x))      # these scores are called "logits"

    def count_numbers(self) -> int:
        """How many numbers can be tuned. People call these parameters."""
        return sum(p.numel() for p in self.parameters())

    @torch.no_grad()
    def generate(self, x, how_many, temperature=0.8, top_k=40):
        """Guess a token, stick it on the end, and repeat."""
        self.eval()
        for _ in range(how_many):
            logits = self(x[:, -self.block_size:])[:, -1, :]    # scores for the next token
            if temperature <= 0:
                guess = logits.argmax(dim=-1, keepdim=True)     # always take the top guess
            else:
                logits = logits / temperature
                if top_k:
                    lowest = logits.topk(min(top_k, logits.shape[-1])).values[:, [-1]]
                    logits[logits < lowest] = float("-inf")     # toss out the silly guesses
                chances = F.softmax(logits, dim=-1)             # scores -> chances
                guess = torch.multinomial(chances, num_samples=1)   # spin the wheel
            x = torch.cat([x, guess], dim=1)
            yield guess.item()
