"""STEP 1: Download text for the model to read.

School:  before you can write a book report, you have to read the book.
Grocery: before you can cook, you have to fill the shopping cart.

We get two classic books from Project Gutenberg and a few Wikipedia articles.
Want more? Drop any .txt file into data/raw/ and it will be used too.
"""
import json
import re
import urllib.parse
import urllib.request

from config import RAW_DIR

# Web sites like to know who is asking, so we say hello with a name.
HEADERS = {"User-Agent": "mini-llm-school-project/1.0 (learning how language models work)"}

# Each book has a main address and a backup copy in case the first one is blocked.
BOOKS = {
    "pride_and_prejudice": [
        "https://www.gutenberg.org/ebooks/1342.txt.utf-8",
        "https://raw.githubusercontent.com/GITenberg/Pride-and-Prejudice_1342/master/1342.txt",
    ],
    "moby_dick": [
        "https://www.gutenberg.org/ebooks/2701.txt.utf-8",
        "https://raw.githubusercontent.com/GITenberg/Moby-Dick--Or-The-Whale_2701/master/2701.txt",
    ],
}

WIKIPEDIA_ARTICLES = ["Language model", "School", "Grocery store", "Supermarket", "Mathematics"]


def download(url: str) -> str:
    request = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(request, timeout=30) as reply:
        return reply.read().decode("utf-8-sig", errors="replace")


def clean_book(text: str) -> str:
    """Cut off the legal notes at the front and back, and join broken lines."""
    text = text.replace("\r\n", "\n")
    start = re.search(r"\*\*\* ?START OF.*?\*\*\*", text, re.S)
    end = re.search(r"\*\*\* ?END OF", text)
    text = text[start.end() if start else 0 : end.start() if end else len(text)]
    # Old e-books break every line at about 70 letters. Glue each paragraph back together.
    paragraphs = re.split(r"\n\s*\n", text)
    paragraphs = [" ".join(p.split()) for p in paragraphs]
    return "\n\n".join(p for p in paragraphs if p)


def get_book(name: str, urls: list[str]) -> bool:
    for url in urls:
        try:
            text = clean_book(download(url))
        except OSError as problem:
            print(f"    could not reach {urllib.parse.urlparse(url).netloc} ({problem})")
            continue
        (RAW_DIR / f"{name}.txt").write_text(text, encoding="utf-8")
        print(f"  got {name}: {len(text.split()):,} words")
        return True
    return False


def article_text(reply: str) -> str:
    """Wikipedia answers in JSON. Pull the plain text out of it."""
    pages = json.loads(reply)["query"]["pages"]
    return "\n\n".join(page.get("extract", "") for page in pages).strip()


def get_article(title: str) -> bool:
    question = urllib.parse.urlencode({
        "action": "query", "format": "json", "formatversion": 2, "redirects": 1,
        "prop": "extracts", "explaintext": 1, "titles": title,
    })
    try:
        text = article_text(download(f"https://en.wikipedia.org/w/api.php?{question}"))
    except (OSError, KeyError, ValueError) as problem:
        print(f"    skipped Wikipedia article '{title}' ({problem})")
        return False
    if not text:
        return False
    name = "wikipedia_" + title.lower().replace(" ", "_")
    (RAW_DIR / f"{name}.txt").write_text(text, encoding="utf-8")
    print(f"  got Wikipedia article '{title}': {len(text.split()):,} words")
    return True


def main() -> None:
    print("STEP 1: getting text")
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    for name, urls in BOOKS.items():
        if (RAW_DIR / f"{name}.txt").exists():
            print(f"  already have {name}")
        elif not get_book(name, urls):
            print(f"  ! could not download {name}. Going on without it.")
    for title in WIKIPEDIA_ARTICLES:
        if (RAW_DIR / f"wikipedia_{title.lower().replace(' ', '_')}.txt").exists():
            print(f"  already have Wikipedia article '{title}'")
        else:
            get_article(title)


if __name__ == "__main__":
    main()
