# Mini LLM

Build a tiny GPT language model in Python, train it on two classic books, and type to it.
Based on Andrew Tang's reel, [How to build an LLM in 30 seconds](https://www.facebook.com/reel/1033312526008461).

**Open `docs/index.html` in a web browser for the full guide.** It has examples, demos, and pop-ups.

## Quick start

You need Python 3.10 or newer (3.11 or newer is best). Open a terminal in this folder.

| Step | Mac or Linux | Windows | What it does |
| --- | --- | --- | --- |
| Set up | `bash setup.sh` | `.\setup.bat` | Installs the tools. Do this once. |
| Build | `bash build.sh` | `.\build.bat` | Gets the text and trains the model. |
| Run | `bash run.sh` | `.\run.bat` | Type to your model. |

Want a fast test first? Use `bash build.sh quick` or `.\build.bat quick`.

## What is in here

```
code/step1_get_text.py    download books and articles
code/step2_tokenize.py    turn text into tokens (numbers)
code/step3_batches.py     cut out practice questions
code/step4_model.py       the GPT model
code/step5_train.py       guess, check, fix, repeat
code/step6_generate.py    let the model write
code/config.py            all the settings
code/test_llm.py          quick tests
data/raw/                 put your own .txt files here
docs/index.html           the guide
docs/src/                 the guide's source files
```

## Change the guide

Edit the files in `docs/src/`, then run `bash docs/build-docs.sh`. This needs Node.js 20 or newer.
To show numbers from your own training run, first run `.venv/bin/python docs/make_demo_data.py`.
# mini-llm
