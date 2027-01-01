{
  const $ = (id) => document.getElementById(id);
  const all = (query) => document.querySelectorAll(query);
  const safe = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const percent = (p) => (p >= 0.0995 ? Math.round(p * 100) : p >= 0.001 ? (p * 100).toFixed(1) : "under 0.1") + "%";
  // Tokens often start with a space, and some are line breaks. Show them in a readable way.
  const show = (token) => token.replace(/\n/g, "↵").trim() || "(space)";

  /* ---------- pop-ups ---------- */
  const pop = $("pop");
  const openPop = (title, html) => {
    $("pop-title").textContent = title;
    $("pop-body").innerHTML = html;
    if (!pop.open) pop.showModal();
    pop.scrollTop = 0;
  };
  const showTopic = (name) => {
    const t = POPUPS[name];
    const see = (t.see || []).map((s) => `<button type="button" class="btn" data-pop="${s}">${safe(POPUPS[s].title)}</button>`).join("");
    openPop(t.title, `
      <p class="text-lg">${safe(t.plain)}</p>
      <div class="mt-5 grid gap-4 sm:grid-cols-2">
        <p class="card-school"><b>At school</b>${safe(t.school)}</p>
        <p class="card-store"><b>At the grocery store</b>${safe(t.store)}</p>
      </div>
      ${t.more ? `<h3 class="mt-6 text-2xl">A little deeper</h3><p class="mt-1">${safe(t.more)}</p>` : ""}
      ${t.link ? `<p class="mt-4">Read more: <a class="word" href="${t.link[1]}">${safe(t.link[0])}</a></p>` : ""}
      ${see ? `<div class="mt-5 flex flex-wrap gap-2">${see}</div>` : ""}`);
  };

  // Color the notes in the code, so they are easy to tell apart from the commands.
  const colorNotes = (code) => {
    let inNote = false;
    return code.split("\n").map((line) => {
      const quotes = (line.match(/"""/g) || []).length;
      const whole = inNote || /^\s*("""|#(?!!)|rem )/.test(line);
      if (quotes % 2) inNote = !inNote;
      if (whole) return `<span class="note">${safe(line)}</span>`;
      const at = line.search(/\s{2,}# /);
      return at < 0 ? safe(line) : safe(line.slice(0, at)) + `<span class="note">${safe(line.slice(at))}</span>`;
    }).join("\n");
  };
  const showFile = (name) => openPop(name, `
    <button type="button" class="btn" data-copy-file="${name}">Copy this file</button>
    <pre class="mt-3">${colorNotes(FILES[name])}</pre>`);

  const copy = async (text, button) => {
    const before = button.textContent;
    try { await navigator.clipboard.writeText(text); button.textContent = "Copied"; }
    catch { button.textContent = "Select it and copy"; }
    setTimeout(() => { button.textContent = before; }, 1500);
  };

  document.addEventListener("click", (event) => {
    if (event.target === pop) return pop.close();         // a click outside the box
    const b = event.target.closest("button");
    if (!b) return;
    if (b.dataset.pop) showTopic(b.dataset.pop);
    else if (b.dataset.file) showFile(b.dataset.file);
    else if ("close" in b.dataset) pop.close();
    else if (b.dataset.copyFile) copy(FILES[b.dataset.copyFile], b);
    else if ("copy" in b.dataset) copy(b.parentElement.querySelector("code").textContent, b);
    else if (b.dataset.os) pickComputer(b.dataset.os);
  });

  /* ---------- Mac/Linux or Windows ---------- */
  const pickComputer = (os) => {
    all("[data-os]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.os === os));
    all("[data-unix]").forEach((c) => { c.textContent = c.dataset[os]; });
    drawOptions(os);
  };

  /* ---------- a token as a grocery box ---------- */
  const COLORS = ["#ffffff", "#ffd400", "#ff9d8f", "#a9dcf5", "#c9e59b", "#ffc078"];
  const box = (id, text, extra = "") => {
    const bars = id.toString(2).padStart(16, "0").split("").map((bit) => `<i style="width:${bit === "1" ? 3 : 1}px"></i>`).join("");
    return `<div class="box ${extra}" style="background:${COLORS[id % COLORS.length]};height:${98 + (id % 4) * 7}px">
      <strong${/^\W$/.test(show(text)) ? ' class="punct"' : ""}>${safe(show(text))}</strong><span class="w-full"><span class="bars">${bars}</span><small>${id}</small></span></div>`;
  };

  /* ---------- checkout demo ---------- */
  let story = 0, step = 3;
  const drawCheckout = (moved) => {
    const s = DEMO.stories[story];
    const done = step >= s.steps.length;
    const tokens = [...s.start, ...s.steps.slice(0, step).map((x) => x.pick)];
    $("belt").innerHTML = tokens.slice(-9).map(([id, text], i, a) => box(id, text, moved && i === a.length - 1 ? "ride" : "")).join("") +
      (done ? "" : `<div class="grid h-24 w-16 flex-none place-items-center rounded-sm border-2 border-dashed border-white font-sign text-5xl font-extrabold text-white">?</div>`);
    $("so-far").textContent = tokens.map((t) => t[1]).join("").replace(/\n+/g, " ");
    $("guess-title").textContent = done ? "That’s the end of this one. Try another sentence." : "What comes next? The model’s top guesses:";
    // A full bar means 25%, or the top guess if that is bigger, so small chances are still easy to compare.
    const full = done ? 1 : Math.max(0.25, s.steps[step].guesses[0][1]);
    $("guesses").innerHTML = done ? "" : s.steps[step].guesses.map(([text, p]) => `
      <div class="grid grid-cols-[5.5rem_minmax(0,1fr)_3.2rem] items-center gap-2 py-0.5">
        <span class="truncate font-bold">${safe(show(text))}</span>
        <span class="h-3.5 rounded-sm bg-black/10"><span class="block h-full rounded-sm bg-tomato" style="width:${Math.max(1, (p / full) * 100)}%"></span></span>
        <span class="text-right tabular-nums">${percent(p)}</span></div>`).join("");
    $("scan").textContent = done ? "Start over" : "Scan the next word";
  };
  $("scan").onclick = () => {
    const done = step >= DEMO.stories[story].steps.length;
    step = done ? 0 : step + 1;
    drawCheckout(!done);
  };
  $("new-story").onclick = () => { story = (story + 1) % DEMO.stories.length; step = 0; drawCheckout(false); };
  drawCheckout(false);

  /* ---------- step 1: the cart ---------- */
  const cart = [["Moby-Dick", 212122], ["Pride and Prejudice", 121584], ["School and grocery story", 563]];
  $("cart").innerHTML = cart.map(([name, words]) => `
    <div class="py-1.5"><div class="flex justify-between gap-4"><span>${name}</span><span class="tabular-nums">${words.toLocaleString()}</span></div>
    <div class="h-4 rounded-sm bg-study" style="width:${Math.max(0.5, words / 2121.22)}%"></div></div>`).join("") +
    `<p class="py-1.5">Wikipedia: Language model, School, Grocery store, Supermarket, Mathematics</p>`;

  /* ---------- step 2: real tokens from the GPT-2 tokenizer ---------- */
  const SENTENCES = [
    { name: "From the reel", tokens: [[5756, "Let"], [338, "'s"], [1382, " build"], [257, " a"], [3303, " language"], [2746, " model"], [13, "."]],
      note: "Seven tokens. These are the same numbers the reel shows. “Let’s” was split into two pieces." },
    { name: "Cafeteria", tokens: [[464, "The"], [43075, " cafeteria"], [468, " has"], [11311, " chocolate"], [7545, " milk"], [13, "."]],
      note: "Six tokens. Small numbers mostly go to common words like “The.” “Cafeteria” is less common, so its number is bigger." },
    { name: "Homework", tokens: [[3666, "My"], [26131, " homework"], [318, " is"], [48943, " unbelievably"], [1327, " hard"], [0, "!"]],
      note: "Six tokens. The exclamation point is the very first token on the list, number 0." },
    { name: "Price tag", tokens: [[17, "2"], [11668, " bags"], [286, " of"], [12014, " chips"], [1575, " cost"], [720, " $"], [20, "5"], [13, "."], [2920, "49"]],
      note: "Nine tokens. The price $5.49 became four pieces. That is one reason small models are bad at math." },
    { name: "Peanut butter", tokens: [[6435, "Pe"], [20651, "anut"], [9215, " butter"], [290, " and"], [27644, " jelly"]],
      note: "Five tokens. “Peanut” is not on the list with a capital P, so it was built from two pieces." },
  ];
  const drawSentence = (n) => {
    $("sentence-buttons").innerHTML = SENTENCES.map((s, i) => `<button type="button" class="btn aria-pressed:bg-ink aria-pressed:text-page" data-sentence="${i}" aria-pressed="${i === n}">${s.name}</button>`).join("");
    $("sentence-boxes").innerHTML = SENTENCES[n].tokens.map(([id, text]) => box(id, text)).join("");
    $("sentence-note").textContent = SENTENCES[n].note;
  };
  $("sentence-buttons").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    drawSentence(+b.dataset.sentence);
    $("sentence-buttons").children[+b.dataset.sentence].focus();
  };
  drawSentence(0);

  /* ---------- step 3: fill in the blank ---------- */
  const words = "Leo put peanut butter in the cart".split(" ");
  $("blanks").innerHTML = words.slice(1).map((answer, i) => `
    <li class="flex flex-wrap items-center gap-2 border-b border-soft/30 py-1.5"><span>${words.slice(0, i + 1).join(" ")}</span>
    <button type="button" class="min-h-11 min-w-20 rounded-md border-2 border-dashed border-ink px-3 font-bold" data-answer="${answer}" aria-label="Show the answer">?</button></li>`).join("");
  $("blanks").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const open = b.textContent === "?";
    b.textContent = open ? b.dataset.answer : "?";
    b.setAttribute("aria-label", open ? `Answer: ${b.dataset.answer}` : "Show the answer");
    b.style.borderStyle = open ? "solid" : "dashed";
  };

  /* ---------- step 4: the stack and the size calculator ---------- */
  const part = (name, label, note, look) => `<button type="button" data-pop="${name}" class="block w-full rounded-md border-2 border-black px-4 py-2.5 text-left ${look}"><b class="block">${label}</b><span class="text-[15px]">${note}</span></button>`;
  const arrow = `<div class="mx-auto h-4 w-1 bg-soft" aria-hidden="true"></div>`;
  $("stack").innerHTML = [
    part("token", "A token comes in", "“butter” is number 9215", "bg-white text-black"), arrow,
    part("embedding", "Look up its description", "9215 becomes a list of 128 numbers", "bg-white text-black"), arrow,
    `<div class="rounded-lg border-2 border-dashed border-soft p-3"><p class="pb-2 text-center font-bold">Repeat this layer 4 times</p>${
      part("attention", "Listen", "Look back at earlier words that matter", "bg-sign text-white")}${arrow}${
      part("feedForward", "Think", "Work on what was found", "bg-sign text-white")}</div>`, arrow,
    part("vocabulary", "Score every token", "50,257 scores, one for each token that could come next", "bg-flyer text-black"),
  ].join("");

  const calc = () => {
    const layers = +$("calc-layers").value, d = +$("calc-width").value;
    // token table + position table + layers + the last norm. Same total PyTorch reports.
    const total = 50257 * d + 128 * d + layers * (12 * d * d + 13 * d) + 2 * d;
    $("calc-total").textContent = total.toLocaleString();
    $("calc-note").textContent = layers === 4 && d === 128 ? "numbers. This is our small model."
      : layers === 12 && d === 768 ? "numbers. This is the reel’s size, about the same as the smallest GPT-2."
      : `numbers. That is ${(total / 7242624).toFixed(1)} times our small model.`;
  };
  $("calc-layers").onchange = $("calc-width").onchange = calc;
  calc();

  /* ---------- step 5: loss ---------- */
  const drawSure = () => {
    // The far left of the slider is a blind guess: 1 chance in 50,257.
    const v = +$("sure").value, p = v === 0 ? 1 / 50257 : v / 100, loss = -Math.log(p);
    $("sure-chance").textContent = v === 0 ? "1 in 50,257" : `${v}%`;
    $("sure-loss").textContent = v === 100 ? "0" : loss.toFixed(2);
    $("sure-note").textContent = v === 0 ? "This is a blind guess. Every new model starts here."
      : p < 0.02 ? "The right answer was a big surprise."
      : p < 0.3 ? "It had a clue, but it was not sure."
      : p < 0.9 ? "Good. It was leaning the right way."
      : p < 1 ? "Great. The answer was hardly a surprise at all." : "Perfect. No surprise at all.";
  };
  $("sure").oninput = drawSure;
  drawSure();

  const svg = $("loss-chart"), tip = $("loss-tip");
  const last = DEMO.loss.at(-1)[0], LOW = 3, HIGH = 11;
  const quiz = DEMO.loss.filter((r) => r[2] !== null);
  let atX = null;
  const drawLoss = () => {
    const W = svg.clientWidth, H = svg.clientHeight, L = 34, R = 12, T = 12, B = 44;
    const x = (s) => L + (s / last) * (W - L - R), y = (v) => T + ((HIGH - v) / (HIGH - LOW)) * (H - T - B);
    const path = (rows, col) => rows.map((r, i) => `${i ? "L" : "M"}${x(r[0]).toFixed(1)} ${y(r[col]).toFixed(1)}`).join("");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.innerHTML = [4, 6, 8, 10].map((v) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 8}" y="${y(v) + 5}" text-anchor="end" fill="var(--soft)" font-size="14">${v}</text>`).join("") +
      [0, 500, 1000, 1500, 2000].map((s) => `<text x="${x(s)}" y="${H - B + 20}" text-anchor="${s === 0 ? "start" : s === last + 1 ? "end" : "middle"}" fill="var(--soft)" font-size="14">${s === 2000 ? "" : s.toLocaleString()}</text>`).join("") +
      `<text x="${W - R}" y="${H - B + 20}" text-anchor="end" fill="var(--soft)" font-size="14">2,000</text>
      <text x="${(W + L) / 2}" y="${H - 4}" text-anchor="middle" fill="var(--soft)" font-size="14">Practice rounds</text>
      <path d="${path(DEMO.loss, 1)}" fill="none" stroke="var(--study)" stroke-width="1.5" stroke-opacity=".75" stroke-linejoin="round"/>
      <path d="${path(quiz, 2)}" fill="none" stroke="var(--quiz)" stroke-width="2.5" stroke-linejoin="round"/>
      <text x="${x(0) + 12}" y="${y(10.8) + 5}" fill="var(--ink)" font-size="14">Just guessing: 10.8</text>
      ${atX === null ? "" : `<line x1="${x(atX)}" x2="${x(atX)}" y1="${T}" y2="${H - B}" stroke="var(--ink)"/>`}`;
  };
  const moveTip = (e) => {
    const r = svg.getBoundingClientRect(), W = r.width;
    const at = Math.max(0, Math.min(1, (e.clientX - r.left - 34) / (W - 46))) * last;
    const near = quiz.reduce((a, b) => (Math.abs(b[0] - at) < Math.abs(a[0] - at) ? b : a));
    atX = near[0];
    drawLoss();
    tip.innerHTML = `<b>Round ${(near[0] + (near[0] === last ? 1 : 0)).toLocaleString()}</b><br>Study loss ${near[1].toFixed(2)}<br>Quiz loss ${near[2].toFixed(2)}`;
    tip.classList.remove("hidden");
    tip.style.left = `${Math.max(0, Math.min(W - tip.offsetWidth, 34 + (near[0] / last) * (W - 46) + (near[0] > last / 2 ? -tip.offsetWidth - 10 : 10)))}px`;
    tip.style.top = "40px";
  };
  svg.addEventListener("pointermove", moveTip);
  svg.addEventListener("pointerdown", moveTip);
  svg.addEventListener("pointerleave", () => { atX = null; tip.classList.add("hidden"); drawLoss(); });
  const chartSize = new ResizeObserver(drawLoss);
  chartSize.observe(svg);
  $("loss-table").innerHTML = quiz.filter((r) => r[0] % 200 === 0 || r[0] === last).map((r) => `<tr class="border-t border-line"><td class="py-1">${(r[0] === last ? r[0] + 1 : r[0]).toLocaleString()}</td><td class="tabular-nums">${r[2].toFixed(2)}</td></tr>`).join("");

  /* ---------- step 6: temperature ---------- */
  $("spin-prompt").textContent = DEMO.spinner.prompt;
  const drawHeat = () => {
    const t = +$("heat").value, scores = DEMO.spinner.scores;
    const raised = scores.map(([, s]) => Math.exp((s - scores[0][1]) / t)), sum = raised.reduce((a, b) => a + b);
    $("heat-value").textContent = t.toFixed(1);
    $("heat-bars").innerHTML = scores.map(([text], i) => `
      <div class="grid grid-cols-[6rem_minmax(0,1fr)_3.2rem] items-center gap-2 py-1"><span class="truncate font-bold">${safe(show(text))}</span>
      <span class="h-5 rounded-sm bg-ink/10"><span class="block h-full rounded-sm bg-quiz" style="width:${(raised[i] / sum) * 100}%"></span></span>
      <span class="text-right tabular-nums">${percent(raised[i] / sum)}</span></div>`).join("");
    $("heat-note").textContent = t <= 0.5 ? "Low: it plays it safe and mostly repeats its top guesses."
      : t <= 1.1 ? "Middle: good guesses win most of the time, with a few surprises. We use 0.8."
      : "High: weaker guesses get a real chance. The writing gets wild.";
  };
  $("heat").oninput = drawHeat;
  drawHeat();

  /* ---------- the code ---------- */
  const FILE_NOTES = [
    ["Python, one file for each step", [
      ["code/config.py", "All the settings in one place"],
      ["code/step1_get_text.py", "Downloads books and articles"],
      ["code/step2_tokenize.py", "Turns text into tokens"],
      ["code/step3_batches.py", "Cuts out practice questions"],
      ["code/step4_model.py", "The GPT model"],
      ["code/step5_train.py", "Guess, check, fix, repeat"],
      ["code/step6_generate.py", "Lets the model write"],
      ["code/check_setup.py", "Makes sure the tools work"],
      ["code/test_llm.py", "Eight quick tests"]]],
    ["Scripts that run everything", [
      ["setup.sh", "Set up on Mac or Linux"], ["build.sh", "Build on Mac or Linux"], ["run.sh", "Run on Mac or Linux"],
      ["setup.bat", "Set up on Windows"], ["build.bat", "Build on Windows"], ["run.bat", "Run on Windows"],
      ["requirements.txt", "The list of tools to install"]]],
  ];
  $("files").innerHTML = FILE_NOTES.map(([title, files]) => `<div class="min-w-0"><h3 class="text-2xl">${title}</h3><ul class="mt-2">${files.map(([name, note]) => `
    <li class="border-t border-soft/30"><button type="button" data-file="${name}" class="flex min-h-12 w-full flex-wrap items-center justify-between gap-x-4 py-2 text-left hover:underline"><span class="font-mono text-[15px] font-bold text-link">${name}</span><span>${note}</span></button></li>`).join("")}</ul></div>`).join("");
  $("heart").innerHTML = colorNotes(`for step in range(max_steps):
    # Get questions and the answer key.
    x, y = get_batch()
    # Guess.
    logits = model(x)
    # How wrong was it?
    loss = F.cross_entropy(logits, y)
    # Find what caused the mistake.
    optimizer.zero_grad()
    loss.backward()
    # Fix it a tiny bit.
    optimizer.step()`);

  /* ---------- commands ---------- */
  const OPTIONS = {
    build: [["", "Normal build. Uses the small size."], [" quick", "One-minute test to see that it works."],
      [" reel", "The 12-layer size. Needs a strong graphics card."], [" small --steps 500", "Fewer practice rounds. Faster, but worse writing."],
      [" small --seed 7", "Different random choices while training."]],
    run: [["", "Type back and forth. Type quit to stop."], [' "It is a truth"', "Write one story and stop."],
      [' "It is a truth" --tokens 200', "Write more. The normal length is 80 tokens."],
      [' "It is a truth" --temperature 0.5', "Play it safe. Try 1.2 for wild."],
      [' "It is a truth" --top-k 10', "Only pick from the 10 best guesses."],
      [' "It is a truth" --seed 1', "Get the same story every time."]],
  };
  const drawOptions = (os) => {
    for (const name of ["build", "run"]) {
      const base = os === "win" ? `.\\${name}.bat` : `bash ${name}.sh`;
      $(`${name}-options`).innerHTML = OPTIONS[name].map(([extra, note]) => `
        <div class="py-2.5"><p>${note}</p><div class="cmd mt-1"><code>${safe(base + extra)}</code><button type="button" data-copy>Copy</button></div></div>`).join("");
    }
  };
  pickComputer(/Win/.test(navigator.userAgent) ? "win" : "unix");

  /* ---------- word list and references ---------- */
  $("word-list").innerHTML = Object.entries(POPUPS).filter(([name]) => name !== "checkout")
    .sort((a, b) => a[1].title.localeCompare(b[1].title))
    .map(([name, t]) => `<button type="button" class="btn-paper" data-pop="${name}">${safe(t.title)}</button>`).join("");

  const REFS = [
    ["Start here", [
      ["Andrew Tang: How to build an LLM in 30 seconds", "https://www.facebook.com/reel/1033312526008461", "The reel this project is based on."],
      ["Andrej Karpathy: Let’s build GPT, from scratch", "https://youtu.be/kCc8FmEb1nY", "A long video that types out a GPT line by line."],
      ["Sebastian Raschka: LLMs from scratch", "https://github.com/rasbt/LLMs-from-scratch", "Code for a book that builds a chat model step by step, including SFT."],
      ["Wikipedia: Language model", "https://en.wikipedia.org/wiki/Language_model", "A short overview. The reel shows this page too."]]],
    ["The text we read", [
      ["Project Gutenberg: Pride and Prejudice", "https://www.gutenberg.org/ebooks/1342", "Jane Austen. Public domain in the USA."],
      ["Project Gutenberg: Moby Dick", "https://www.gutenberg.org/ebooks/2701", "Herman Melville. Public domain in the USA."],
      ["Common Crawl", "https://commoncrawl.org/", "A free collection of web pages used to train large models."]]],
    ["The tools", [
      ["PyTorch: get started", "https://pytorch.org/get-started/locally/", "How to install it on any computer."],
      ["PyTorch: cross_entropy", "https://docs.pytorch.org/docs/stable/generated/torch.nn.functional.cross_entropy.html", "The loss function from step 5."],
      ["PyTorch: scaled_dot_product_attention", "https://docs.pytorch.org/docs/main/generated/torch.nn.functional.scaled_dot_product_attention.html", "The attention function from step 4."],
      ["tiktoken", "https://github.com/openai/tiktoken", "The tokenizer from step 2."],
      ["Python: venv", "https://docs.python.org/3/library/venv.html", "How the private toolbox works."],
      ["Tailwind CSS", "https://tailwindcss.com/docs/installation/tailwind-cli", "The styling tool used for this page."]]],
    ["The science", [
      ["Attention Is All You Need (2017)", "https://arxiv.org/abs/1706.03762", "The paper that introduced the transformer."],
      ["GPT-2 code and paper (2019)", "https://github.com/openai/gpt-2", "The model our design follows."],
      ["nanoGPT", "https://github.com/karpathy/nanoGPT", "A small, famous GPT project. Its author now points people to a newer one, nanochat."],
      ["Training language models to follow instructions (2022)", "https://arxiv.org/abs/2203.02155", "How SFT and RLHF turn a model into a helper."]]],
  ];
  $("refs").innerHTML = REFS.map(([title, items]) => `<div class="min-w-0"><h3 class="text-2xl">${title}</h3><ul class="mt-1">${items.map(([name, url, note]) => `
    <li class="border-t border-line py-2.5"><a class="word" href="${url}">${safe(name)}</a><br>${safe(note)}</li>`).join("")}</ul></div>`).join("");
}
