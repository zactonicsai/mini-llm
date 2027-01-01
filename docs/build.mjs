// Turns docs/src/ into one file, docs/index.html, that opens with no internet tools needed.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = (name) => join(here, "src", name);
const read = (path) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");

// 1. Tailwind reads the HTML and JavaScript and writes only the CSS that is used.
execFileSync(process.execPath,
  [join(here, "node_modules", "@tailwindcss", "cli", "dist", "index.mjs"),
   "-i", src("styles.css"), "-o", src("tailwind.out.css")],
  { cwd: here, stdio: ["ignore", "ignore", "inherit"] });

// 2. Collect the real project files, so the code in the docs always matches.
const shown = [
  "code/config.py", "code/step1_get_text.py", "code/step2_tokenize.py", "code/step3_batches.py",
  "code/step4_model.py", "code/step5_train.py", "code/step6_generate.py", "code/check_setup.py",
  "code/test_llm.py", "setup.sh", "build.sh", "run.sh", "setup.bat", "build.bat", "run.bat",
  "requirements.txt",
];
const files = Object.fromEntries(shown.map((name) => [name, read(join(here, "..", name))]));
const json = (value) => JSON.stringify(value).replace(/</g, "\\u003c");

// 3. Put everything into one page.
const parts = {
  "/*CSS*/": read(src("tailwind.out.css")),
  "/*DATA*/": `const FILES = ${json(files)};\nconst DEMO = ${json(JSON.parse(read(src("demo.json"))))};`,
  "/*POPUPS*/": read(src("popups.js")),
  "/*APP*/": read(src("app.js")),
};
let page = read(src("page.html"));
for (const [mark, text] of Object.entries(parts)) page = page.replace(mark, () => text);
writeFileSync(join(here, "index.html"), page);
console.log(`Wrote docs/index.html (${Math.round(page.length / 1024)} KB)`);
