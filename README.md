# Mini LLM

Build a tiny GPT language model in Python, train it on two classic books, and type to it.

A language model does one job: it reads some words and guesses the next one. This project is based on Andrew Tang's reel, [How to build an LLM in 30 seconds](https://www.facebook.com/reel/1033312526008461).

**Want pictures and demos?** Open [`docs/index.html`](docs/index.html) in a web browser.

## Contents

- [The short version](#the-short-version)
- [Every command at a glance](#every-command-at-a-glance)
- [Set up: what runs and what happens](#set-up-what-runs-and-what-happens)
- [Build: what runs and what happens](#build-what-runs-and-what-happens)
- [Run: what runs and what happens](#run-what-runs-and-what-happens)
- [What happens inside, step by step](#what-happens-inside-step-by-step)
- [Settings you can change](#settings-you-can-change)
- [Files and folders](#files-and-folders)
- [Fix a problem](#fix-a-problem)
- [Change the web guide](#change-the-web-guide)
- [References](#references)

## The short version

You need Python 3.10 or newer (3.11 or newer is best) and internet for the first two commands. Open a terminal in this folder.

- **Set up** (once): `bash setup.sh`
  - Finds Python on your computer.
  - Makes a private toolbox folder called `.venv`.
  - Installs PyTorch, tiktoken, and NumPy in the toolbox.
  - Checks that everything works.
- **Build**: `bash build.sh`
  - **Step 1:** downloads books and articles.
  - **Step 2:** turns the text into numbers called tokens.
  - **Step 3:** cuts the tokens into practice questions.
  - **Step 4:** makes a brand-new model that knows nothing.
  - **Step 5:** trains the model for 2,000 rounds: guess, check, fix, repeat.
- **Run**: `bash run.sh`
  - **Step 6:** loads the trained model and continues any sentence you type.

On Windows, use `.\setup.bat`, `.\build.bat`, and `.\run.bat`. They do the same jobs, but they have not been tested on a Windows computer yet.

In a hurry? `bash build.sh quick` finishes in about a minute. The writing will be word soup, but it proves everything works.

## Every command at a glance

The three main scripts are short. Each one just runs other commands for you, in order. Here is what they run.

| You type | The script runs | What it does | Makes |
| --- | --- | --- | --- |
| `bash setup.sh` | `python3 -m venv .venv` | Makes the toolbox | `.venv/` |
| | `.venv/bin/python -m pip install -r requirements.txt` | Installs the tools | files in `.venv/` |
| | `.venv/bin/python code/check_setup.py` | Tests the tools | `data/tokenizer_cache/` |
| `bash build.sh` | `.venv/bin/python code/step1_get_text.py` | Downloads text | `data/raw/*.txt` |
| | `.venv/bin/python code/step2_tokenize.py` | Turns text into tokens | `data/tokens.pt` |
| | `.venv/bin/python code/step5_train.py` | Trains the model (uses steps 3 and 4) | `out/model.pt`, `out/loss.csv` |
| `bash run.sh` | `.venv/bin/python code/step6_generate.py` | Lets the model write | text on your screen |

You can run any of these yourself, one at a time. On Windows, type `.venv\Scripts\python.exe` in place of `.venv/bin/python`.

Why `.venv/bin/python` and not just `python`? It means "use the Python inside our toolbox." That copy has PyTorch. The regular one on your computer may not.

## Set up: what runs and what happens

- **School:** before science lab, you get out the goggles, the beakers, and the burner.
- **Grocery store:** before you shop, you grab a cart and your bags.

### Mac and Linux

```bash
bash setup.sh
```

The script does these things in order:

**1. Finds Python.** It tries names like `python3.14`, `python3.13`, and `python3` until it finds one that is 3.10 or newer. If there isn't one, it tells you where to get it and stops.

**2. Makes the toolbox.**

```bash
python3 -m venv .venv
```

`-m venv` means "run Python's toolbox maker." `.venv` is the name of the folder. Everything gets installed in there, so nothing else on your computer changes. To undo the whole setup, delete that folder.

**3. Installs the tools.** On Linux without an NVIDIA graphics card, it first tries a smaller version of PyTorch:

```bash
.venv/bin/python -m pip install torch --index-url https://download.pytorch.org/whl/cpu
```

`pip` is Python's app store. `--index-url` tells it to shop at a different store, one that carries the small version. If that store is closed or blocked, the script goes on and gets the regular version in the next command.

Then, on every computer:

```bash
.venv/bin/python -m pip install -r requirements.txt
```

`-r requirements.txt` means "read this shopping list and get everything on it." The list has three items:

| Tool | Job |
| --- | --- |
| `torch` | PyTorch. Does the math and finds what caused each mistake. |
| `tiktoken` | Chops text into tokens, the same way GPT-2 does. |
| `numpy` | A math helper that PyTorch can use. |

**4. Checks the work.**

```bash
.venv/bin/python code/check_setup.py
```

This shows your versions, picks the fastest chip you have, downloads the GPT-2 word list (about 1.5 MB, one time only), and tokenizes a test sentence.

**What you will see** (your version numbers may be different):

```text
Using Python 3.13.18
Installing PyTorch. This is a big download, so it may take a few minutes...
  Python 3.13.18, PyTorch 2.16.0+cu132
  Training will use: regular processor (slower, but it works)
  Tokenizer test: "Let's build a language model." -> [5756, 338, 1382, 257, 3303, 2746, 13]

Setup is done. Next, run:  bash build.sh
```

### Windows

```bat
.\setup.bat
```

It runs the same kind of commands:

```bat
py -3 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe code\check_setup.py
```

## Build: what runs and what happens

- **School:** read the book, take practice quizzes, and get better.
- **Grocery store:** fill the cart, go home, and cook.

```bash
bash build.sh           # normal size, good for a laptop
bash build.sh quick     # one-minute test
bash build.sh reel      # the 12-layer size from the video, needs a strong graphics card
```

First it makes sure the toolbox exists. Then it runs three commands. If one fails, the script stops there.

**1. Get the text**

```bash
.venv/bin/python code/step1_get_text.py
```

```text
STEP 1: getting text
  got pride_and_prejudice: 121,584 words
  got moby_dick: 212,122 words
```

After the books, you get one line for each Wikipedia article. If a site is blocked, you will see `could not reach` or `skipped`, and the build keeps going. Run it again later and it only downloads what is missing.

**2. Turn it into tokens**

```bash
.venv/bin/python code/step2_tokenize.py
```

```text
STEP 2: turning text into tokens
  moby_dick.txt: 294,029 tokens
  pride_and_prejudice.txt: 155,709 tokens
  school_and_grocery.txt: 733 tokens
  study pile: 405,423 tokens   pop quiz pile: 45,048 tokens
```

**3. Train the model**

```bash
.venv/bin/python code/step5_train.py small
```

```text
STEP 5: training 'small' on cpu: 7,242,624 numbers to tune, 2000 rounds
  step     0 | loss 10.8375 | quiz 10.8316 |     5s  saved
  step   100 | loss  6.8624 | quiz  6.8362 |    64s  saved
  step   200 | loss  6.3979 | quiz  6.3243 |   120s  saved
  ...
  step  1900 | loss  4.7621 | quiz  5.1483 |  1038s  saved
  step  1999 | loss  4.9845 | quiz  5.1863 |  1095s
Done! Best quiz loss: 5.1483.
```

How to read a line:

- **step** is the practice round.
- **loss** is how surprised the model was by the right answers. Lower is better.
- **quiz** is the same score on text it has never studied. This is the one that counts.
- **saved** means this was its best quiz so far, so it was written to `out/model.pt`.

There is no separate command for steps 3 and 4. Step 5 calls them for you.

These numbers are from a real run. It took about 18 minutes on a computer with 2 processor cores and no graphics card. Wikipedia was blocked on that computer, so the model only read the two books and the short school story.

Building again replaces your old model. To keep it, copy the `out` folder first.

### Build options

Words you type after `build.sh` are passed along to `step5_train.py`.

| Command | What changes |
| --- | --- |
| `bash build.sh small --steps 500` | Fewer practice rounds. Faster, but worse writing. |
| `bash build.sh small --seed 7` | Different random choices. |

## Run: what runs and what happens

- **School:** the class writes a story together, and each student adds one word that fits.
- **Grocery store:** you have bread and cheese in the cart, so you guess what goes in next.

```bash
bash run.sh
```

It checks for the toolbox, then runs one command:

```bash
.venv/bin/python code/step6_generate.py
```

Type the start of a sentence and press Enter. Type `quit` to stop.

To write one story and stop, put your words in quotes:

```bash
bash run.sh "It is a truth" --seed 1 --tokens 30
```

```text
It is a truth all his own; and he went down to be the world. It is well be married, but the same time with a thing of the other,
```

It sounds like an old book, but it does not make much sense. That is normal for a model this small.

### Run options

| Option | What it does | Normal setting |
| --- | --- | --- |
| `--tokens 200` | How many tokens to write | 80 |
| `--temperature 0.5` | How bold to be. 0 always takes the top guess. 1.2 is wild. | 0.8 |
| `--top-k 10` | Only pick from the 10 best guesses | 40 |
| `--seed 1` | Get the same story again on the same computer | new story each time |

### Run the tests

```bash
.venv/bin/python code/test_llm.py
```

You should see eight lines that start with `ok`, then `All tests passed.`

## What happens inside, step by step

Here is the whole trip, from a book to a new sentence:

```text
TRAINING (build.sh)
  books -> tokens -> questions -> guess -> score -> fix
                         ^                           |
                         +------- 2,000 times -------+

WRITING (run.sh)
  your words -> tokens -> guess the next token -> add it to the end
                                   ^                      |
                                   +---- until done ------+
```

### Step 1: Get the text

File: [`code/step1_get_text.py`](code/step1_get_text.py)

- **School:** you have to read the book before you can write the book report.
- **Grocery store:** you have to fill the cart before you can cook dinner.

1. It makes the folder `data/raw` if it is not there.
2. For each book, it checks if the file is already saved. If so, it skips the download.
3. If not, it asks Project Gutenberg for the book. If that fails, it tries a backup copy on GitHub.
4. It cleans the book. It cuts off the legal notes at the front and back. Old e-books also break every line at about 70 letters, so it glues each paragraph back together.
5. It asks Wikipedia for five articles: Language model, School, Grocery store, Supermarket, and Mathematics.
6. It saves each one as its own `.txt` file.

A short story about school and groceries, `school_and_grocery.txt`, comes with the project. You can add your own `.txt` files too. The next step reads every `.txt` file in the folder.

### Step 2: Turn words into numbers

File: [`code/step2_tokenize.py`](code/step2_tokenize.py)

- **School:** the office computer uses your student ID number, not your name.
- **Grocery store:** the register reads the barcode, not the picture on the box.

Computers do math, so the text has to become numbers. The tokenizer chops text into pieces from a list of 50,257 tokens. Each piece has its own number. Here is a real example:

| Text | `Le` | `o` | ` put` | ` peanut` | ` butter` | ` in` | ` the` | ` cart` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Token | 3123 | 78 | 1234 | 26636 | 9215 | 287 | 262 | 6383 |

"Leo" was split in two because it is not on the list as one piece. Notice that the space is part of the token.

1. It reads each `.txt` file and turns it into a long row of token numbers.
2. It adds a special "the end" token (number 50256) after each file, so the model knows where one text stops.
3. It splits each file. The first 90% goes in the **study pile**. The last 10% goes in the **pop quiz pile**, and the model never trains on it.
4. It saves both piles in `data/tokens.pt`.

### Step 3: Make practice questions

File: [`code/step3_batches.py`](code/step3_batches.py)

- **School:** a worksheet says, "The dog chased the ____."
- **Grocery store:** part of your list is smudged: "peanut butter and ____."

```python
x = tokens[i : i + 128]          # what the model sees
y = tokens[i + 1 : i + 1 + 128]  # the answer key: same text, moved over by one
```

1. It picks 8 random starting spots in the study pile.
2. At each spot, it cuts out a snippet of 128 tokens. That is `x`.
3. It cuts the same snippet again, but starts one token later. That is `y`, the answer key.

```text
x:  Let    's      build   a          language
y:  's     build   a       language   model
```

Look straight down each column. When the model sees `Let`, the answer is `'s`. When it sees `Let's`, the answer is `build`. No person has to write the answers, because the book already has them.

One batch is 8 snippets of 128 tokens, so it holds 1,024 questions.

### Step 4: Build the model

File: [`code/step4_model.py`](code/step4_model.py)

- **School:** the class talks about a story, then everyone writes notes. Do that four times and your notes get really good.
- **Grocery store:** you check what is in the cart, think about it, and decide what to get next.

This is what happens to one batch in the small model. The middle column shows the size of the block of numbers at each point.

| Stage | Size | What happens |
| --- | --- | --- |
| Tokens come in | 8 × 128 | 8 snippets, 128 token numbers each |
| Embedding | 8 × 128 × 128 | Each token number becomes a list of 128 numbers that describes it. A second table adds its place in line: 1st, 2nd, 3rd, and so on. |
| Layers 1 to 4 | 8 × 128 × 128 | Each layer listens, then thinks. The size stays the same, but the notes get better. |
| Scores | 8 × 128 × 50,257 | For every spot, one score for each token that could come next |

**Inside each layer:**

1. **Listen (attention).** Each token makes three things: a question ("What am I looking for?"), a label ("What do I have?"), and a message ("What can I share?"). The model matches questions to labels. A token listens most to the earlier tokens whose labels fit its question. Four "heads" do this side by side, and each one can learn to look for something different.
2. **No peeking.** A token can only look at tokens before it. In the code, that is `is_causal=True`. If it could see the next word, guessing would be cheating.
3. **Think (feed-forward).** Each token works on what it heard. Its list grows from 128 numbers to 512, then shrinks back to 128.
4. **Keep the old notes.** The code says `x = x + ...`. New notes are added to the old ones, so nothing gets erased.

**Where the 7,242,624 numbers are:**

| Part | Numbers that can be tuned |
| --- | --- |
| Token table (50,257 × 128) | 6,432,896 |
| Position table (128 × 128) | 16,384 |
| 4 layers (198,272 each) | 793,088 |
| Last clean-up (`final_norm`) | 256 |
| **Total** | **7,242,624** |

The scoring part at the end shares the token table, so it adds nothing. All of these numbers start out small and random. Right now, the model knows nothing.

### Step 5: Train it

File: [`code/step5_train.py`](code/step5_train.py)

- **School:** take a practice quiz, check it, fix your mistakes, and take another one.
- **Grocery store:** guess your total before you pay. Each trip, your guess gets closer.

This is the heart of the whole project:

```python
for step in range(max_steps):
    x, y = get_batch(...)        # 1. get questions and the answer key
    loss = get_loss(model, x, y) # 2. guess, and see how wrong it was
    optimizer.zero_grad()        # 3. clear the notes from last time
    loss.backward()              # 4. find which numbers caused the mistake
    optimizer.step()             # 5. nudge those numbers a tiny bit
```

1. **Get questions.** Step 3 hands over a new batch.
2. **Guess and score.** The model gives each possible next token a chance. The loss is `-ln(chance it gave the right token)`:

   | Chance given to the right token | Loss |
   | --- | --- |
   | 1 in 50,257 (a blind guess) | 10.82 |
   | 1% | 4.61 |
   | 50% | 0.69 |
   | 100% | 0 |

   That is why training starts near 10.8. A new model is guessing blindly.
3. **Clear old notes.** PyTorch adds new notes to old ones unless you tell it to start fresh.
4. **Work backward.** `loss.backward()` goes back through all the math and finds which way each of the 7 million numbers should move. This is called backpropagation.
5. **Fix.** The optimizer, AdamW, moves every number a tiny bit. A safety limit keeps any one fix from being too big.

**How big is each fix?** That is the learning rate. It climbs from almost nothing to 0.001 over the first 100 rounds, then slowly drops to 0.0001 by the end. It is like tuning a guitar: big turns first, then tiny ones.

**Pop quizzes.** Every 100 rounds, the program stops and tests the model on 20 batches from the pop quiz pile. If the score is the best so far, it saves the model. If the study score improves but the quiz score does not, the model is memorizing instead of learning.

**The report card.** Scores are saved in `out/loss.csv`. You can open it in a spreadsheet and make a chart.

In 2,000 rounds, the small model answers about 2 million questions. That is like reading the study pile 5 times.

### Step 6: Let it write

File: [`code/step6_generate.py`](code/step6_generate.py)

- **School:** each student adds one word to the class story.
- **Grocery store:** you look at what is in the cart and choose what fits.

1. It loads the trained model from `out/model.pt`.
2. It turns your words into tokens, just like step 2.
3. The model scores all 50,257 tokens that could come next.
4. It divides the scores by the **temperature**. A low number makes the top guesses stronger. A high number gives the others a better chance.
5. It keeps only the best 40 guesses (**top-k**) and throws out the rest.
6. It turns the scores into chances and spins a wheel. Better guesses get bigger slices.
7. It adds the winner to the end and goes back to number 3.
8. It stops at the token limit, or if the model picks the "the end" token. Then it turns the tokens back into words.

Here is a real example. After `The white`, our trained model's top guesses were:

| Guess | Chance |
| --- | --- |
| ` whale` | 22.9% |
| `-` | 3.1% |
| ` man` | 2.7% |
| ` ship` | 2.6% |

It read *Moby-Dick*, so "whale" makes sense.

What if it always takes the top guess? It can get stuck:

```bash
bash run.sh "It is a truth" --temperature 0 --tokens 20
```

```text
It is a truth of the same time. But I have been a very much as I am sure, I am sure
```

The model can only look back at the last 128 tokens. Anything earlier is forgotten.

## Settings you can change

All settings are in [`code/config.py`](code/config.py). Change a number, then build again.

| Setting | quick | small | reel | What it means |
| --- | --- | --- | --- | --- |
| `n_layer` | 2 | 4 | 12 | How many layers are stacked up |
| `n_head` | 2 | 4 | 12 | How many heads listen in each layer |
| `n_embd` | 64 | 128 | 768 | How many numbers describe each token |
| `block_size` | 64 | 128 | 128 | How many tokens it can look back at |
| `batch_size` | 8 | 8 | 8 | How many snippets it studies at once |
| `max_steps` | 60 | 2,000 | 3,000 | How many practice rounds |
| `learning_rate` | 0.001 | 0.001 | 0.0003 | How big each fix is |
| Total numbers to tune | 3.3 million | 7.2 million | 124 million | |

One rule: `n_embd` must divide evenly by `n_head`. 128 ÷ 4 = 32 works. 128 ÷ 5 does not.

The reel size was only tested for two rounds, to make sure it runs. Its saved model is about 500 MB. The small one is about 29 MB.

## Files and folders

```text
mini-llm/
├── setup.sh   build.sh   run.sh      scripts for Mac and Linux
├── setup.bat  build.bat  run.bat     scripts for Windows
├── requirements.txt                  the shopping list of tools
├── code/
│   ├── config.py                     all the settings
│   ├── step1_get_text.py             download books and articles
│   ├── step2_tokenize.py             turn text into tokens
│   ├── step3_batches.py              cut out practice questions
│   ├── step4_model.py                the GPT model
│   ├── step5_train.py                guess, check, fix, repeat
│   ├── step6_generate.py             let the model write
│   ├── check_setup.py                makes sure the tools work
│   └── test_llm.py                   eight quick tests
├── data/raw/                         the text it reads (add your own .txt files)
└── docs/index.html                   the web guide
```

These show up after you run the scripts. Git skips them when you push to GitHub. It also skips every `.txt` file in `data/raw/` except the school story, so your own text stays private. If you upload files by hand on the GitHub website instead, leave these out yourself.

```text
.venv/                    the toolbox, made by setup
data/tokenizer_cache/     the GPT-2 word list, made by setup
data/tokens.pt            your text as numbers, made by build
out/model.pt              the trained model, made by build
out/loss.csv              the report card, made by build
```

## Fix a problem

| Problem | What to do |
| --- | --- |
| `The toolbox is missing` | Run `bash setup.sh` first. Check that your terminal is in this folder. |
| `I need Python 3.10 or newer` | Get it from [python.org/downloads](https://www.python.org/downloads/), open a new terminal, and run setup again. |
| `Could not make the toolbox` | On Ubuntu or Debian, run `sudo apt install python3-venv`, then run setup again. |
| `Could not download the GPT-2 tokenizer` | A school or work filter may be blocking it. Try another network. It only has to work once. |
| `No trained model yet` | Run `bash build.sh` first. |
| Training is very slow | Use `bash build.sh small --steps 500`. |
| Out of memory | Use the small size, or lower `batch_size` or `n_embd` in `code/config.py`. |
| The writing is word soup | You may have built the quick size. Run `bash build.sh`. |
| Windows can't find the script | Type the dot and slash: `.\setup.bat`. |
| Want to start over | Delete the `.venv` and `out` folders, then run setup and build again. |

**Good to know:** this model does not know facts. It only knows which words tend to follow other words, so do not use it for homework answers. It also read books from the 1800s, and some of their ideas and words are unkind or unfair.

## Change the web guide

You only need this if you want to edit the guide. It needs [Node.js](https://nodejs.org/) 20 or newer.

```bash
bash docs/build-docs.sh
```

The script runs two commands inside the `docs` folder:

```bash
npm install       # first time only: gets Tailwind CSS
node build.mjs    # makes index.html
```

`build.mjs` runs Tailwind to make the styles, collects the real code files, and packs everything into one file, `docs/index.html`. Edit the files in `docs/src/`, not `index.html`, because the script replaces that one.

To show numbers from your own training run in the guide, do this first:

```bash
.venv/bin/python docs/make_demo_data.py
```

## References

- Andrew Tang, [How to build an LLM in 30 seconds](https://www.facebook.com/reel/1033312526008461): the reel this is based on
- Andrej Karpathy, [Let's build GPT, from scratch](https://youtu.be/kCc8FmEb1nY): a long video that types out a GPT line by line
- Sebastian Raschka, [LLMs from scratch](https://github.com/rasbt/LLMs-from-scratch): code for a book that builds a chat model
- [Attention Is All You Need](https://arxiv.org/abs/1706.03762) (2017): the paper that introduced the transformer
- [GPT-2](https://github.com/openai/gpt-2) (2019): the model this design follows
- [PyTorch](https://pytorch.org/get-started/locally/), [tiktoken](https://github.com/openai/tiktoken), and [Python venv](https://docs.python.org/3/library/venv.html): the tools
- [Pride and Prejudice](https://www.gutenberg.org/ebooks/1342) and [Moby Dick](https://www.gutenberg.org/ebooks/2701) on Project Gutenberg: the books
