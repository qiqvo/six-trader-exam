"use strict";
const $ = id => document.getElementById(id);
const APP = "six-trader-exam-practice";
const SITE = "https://www.six-group.com/en/products-services/the-swiss-stock-exchange/education/trading/exchange-trader.html";
const EXAM = { questions: 50, minutes: 60, pass: 0.7 };   // rules of the real exam
const SOURCES = { sample: "Sample exam", module: "Training module", practice: "Practice questions" };
const RULE = q => q.tf ? "True or false?" : "Select every answer you think is right. It can be one or more.";
const topic = id => Study.topics.find(t => t.id === id);

let Q = [], byId = new Map();   // all questions
let sample = [], book = null;   // your files. book: text of the training module { name, edition, sections, pages, questions }
let folder = false;             // started with start.py, which finds the files by itself
let problems = [];              // files that could not be read

// picks: current answer per question in study mode. results: last outcome per question, also from exams.
const fresh = () => ({ view: "practice", filter: "all", shuffle: false, deck: [], pos: 0, results: {}, picks: {}, topic: "", exam: null, examSet: "all" });
let S = fresh();
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(`${APP}:${k}`)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(`${APP}:${k}`, JSON.stringify(v)); } catch (e) {} }
};
const save = () => { if (Q.length) store.set("progress", S); };

function el(tag, props, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (k === "class") n.className = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, "");
    else if (v !== false && v != null) n.setAttribute(k, v);
  }
  n.append(...kids.filter(k => k != null && k !== ""));
  return n;
}
const button = (text, onclick, kind = "secondary") => el("button", { class: ("button " + kind).trim(), type: "button", onclick }, text);
const link = (text, onclick) => el("button", { class: "link-button", type: "button", onclick }, text);
const rich = text => text.split(/\*\*(.+?)\*\*/).map((s, i) => i % 2 ? el("strong", null, s) : s);   // ** marks bold text
function mix(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const QUIZ = ["practice", "exam", "review"];
function show(view) {
  S.view = view; save(); render();
  $(QUIZ.includes(view) ? "question-title" : "summary-title").focus({ preventScroll: true });
  if (view !== "practice" || $("quiz-panel").getBoundingClientRect().top < 0) $(view === "practice" ? "quiz-panel" : "shell").scrollIntoView();
}

/* ---------- questions ---------- */
const isRight = (q, sel) => sel.length === q.correct.length && q.correct.every(i => sel.includes(i));
const toggle = (q, sel, i) => q.tf ? [i] : sel.includes(i) ? sel.filter(x => x !== i) : [...sel, i];
// As in the training module (1.1.1) and the self-test: the right answers share one point, a wrong tick takes one share away.
function points(q, sel) {
  const hits = sel.filter(i => q.correct.includes(i)).length;
  return Math.max(0, 2 * hits - sel.length) / q.correct.length;
}
const num = x => String(Math.round(x * 100) / 100);
const sum = (list, f) => list.reduce((s, x) => s + f(x), 0);
const shuffled = q => q.tf ? [0, 1] : mix(q.options.keys());   // SIX shuffles the answers, so this app does too
const nameOf = q => ({ sample: `Sample exam, question ${q.n}`, module: `Training module, page ${q.page}`, practice: `Practice question ${q.n}` })[q.from];
// ["4.1", "4.2", "4.3", "6"] becomes "4.1–4.3, 6"
function ranges(chapters) {
  const runs = [], split = c => [c.slice(0, c.lastIndexOf(".") + 1), +c.slice(c.lastIndexOf(".") + 1)];
  for (const c of chapters) {
    const last = runs.at(-1), [a, m] = last ? split(last.at(-1)) : [], [b, n] = split(c);
    if (last && a === b && n === m + 1) last.push(c); else runs.push([c]);
  }
  return (chapters.length > 1 ? "Chapters " : "Chapter ") + runs.map(r => r.length > 2 ? `${r[0]}–${r.at(-1)}` : r.join(", ")).join(", ");
}
const topicOf = section => Study.topics.find(t => t.chapters.some(c => `${section}.`.startsWith(c + ".")));

function build() {
  const official = [
    ...sample.map((q, i) => ({ ...q, ...Study.notes[q.id], from: "sample", n: i + 1 })),
    ...(book ? book.questions : []).map(q => ({ topic: (topicOf(q.section) || {}).id, src: q.section, ...q, ...Study.notes[q.id], from: "module", said: q.why }))
  ];
  // The sample exam does not say what is right. Without a note or a marked answer, a question cannot be used.
  for (const q of official) if (!q.correct && q.a) q.correct = Catalogue.solve(q.options, q.a);
  const known = official.filter(q => q.correct), practice = [];
  for (const t of Study.topics) for (const p of t.practice) {
    const { q, tf, o, a, ...note } = p, two = tf != null;
    const x = { ...note, question: two ? tf : q, options: two ? ["True", "False"] : o, correct: two ? [a ? 0 : 1] : a, topic: t.id, from: "practice", n: practice.length + 1 };
    practice.push({ ...x, id: Catalogue.idOf(x) });
  }
  Q = [...known, ...practice];
  for (const q of Q) q.tf = Catalogue.isTrueFalse(q.options);
  byId = new Map(Q.map(q => [q.id, q]));
  const facts = Facts.find(known);
  for (const q of known) q.fact = facts.get(q.id);
  if (known.length < official.length) problems.push(`Questions of the sample exam that were left out: ${official.length - known.length}. The app does not know the answers. To use them, put a * in front of every right answer in the text file.`);
}

/* ---------- study mode ---------- */
const isDone = id => !!(S.picks[id] && S.picks[id].done);
function pool(filter) {
  const [kind, id] = filter.split(":");
  if (kind === "wrong") return Q.filter(q => S.results[q.id] === "w");
  return kind === "from" ? Q.filter(q => q.from === id) : kind === "topic" ? Q.filter(q => q.topic === id) : Q;
}
// Random order puts questions that are not answered yet first.
const arrange = ids => S.shuffle ? [...mix(ids.filter(id => !isDone(id))), ...mix(ids.filter(isDone))] : [...byId.keys()].filter(id => ids.includes(id));
const firstOpen = () => Math.max(0, S.deck.findIndex(id => !isDone(id)));
function startDeck(filter, again) {
  if (!pool(filter).length) filter = "all";
  S.filter = filter;
  const ids = pool(filter).map(q => q.id);
  if (again || filter === "wrong") ids.forEach(id => delete S.picks[id]);
  S.deck = arrange(ids); S.pos = firstOpen();
  show("practice");
}
function reorder(shuffle) {
  S.shuffle = shuffle; S.deck = arrange(S.deck); S.pos = firstOpen();
  show("practice");
}
const current = () => byId.get(S.deck[S.pos]);
const pickOf = q => S.picks[q.id] = S.picks[q.id] || { sel: [], done: false, order: shuffled(q) };
function check() {
  const q = current(), p = pickOf(q);
  if (p.done || !p.sel.length) return;
  p.done = true;
  S.results[q.id] = isRight(q, p.sel) ? "r" : "w";
  save(); render();
  $("next-button").focus({ preventScroll: true });
}
function go(pos) {
  if (pos >= S.deck.length) return show("end");
  S.pos = Math.max(0, pos); show("practice");
}

/* ---------- test exam ---------- */
const examQ = () => S.exam.qs.map(id => byId.get(id));
const examSel = q => S.exam.sel[q.id] || [];
const answered = () => examQ().filter(q => examSel(q).length).length;
const examPool = () => S.examSet === "sample" ? pool("from:sample") : Q;
function startExam() {
  const all = mix(examPool()), chosen = Study.topics.flatMap(t => all.filter(q => q.topic === t.id).slice(0, t.exam));
  const rest = all.filter(q => !chosen.includes(q));
  const qs = mix([...chosen, ...rest.slice(0, Math.max(0, EXAM.questions - chosen.length))]);
  S.exam = { qs: qs.map(q => q.id), order: Object.fromEntries(qs.map(q => [q.id, shuffled(q)])), sel: {}, pos: 0, start: Date.now(), end: Date.now() + EXAM.minutes * 60000, done: 0, late: false };
  show("exam"); tick();
}
function examGo(pos) {
  if (pos >= S.exam.qs.length) return show(S.exam.done ? "result" : "confirm");
  S.exam.pos = Math.max(0, pos); show(S.exam.done ? "review" : "exam");
}
function submitExam(late) {
  const x = S.exam;
  x.done = Math.min(Date.now(), x.end); x.late = late; x.pos = 0;
  for (const q of examQ()) if (examSel(q).length) S.results[q.id] = isRight(q, examSel(q)) ? "r" : "w";
  show("result");
}
const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
function tick() {
  if (!S.exam || S.exam.done) return;
  const left = S.exam.end - Date.now();
  if (left <= 0) return submitExam(true);
  $("time").textContent = mmss(left);
  $("time").classList.toggle("low", left < 120000);
}

/* ---------- passages and figures from the training module ---------- */
let pdf = null;                // the opened PDF, needed only for figures
const drawn = new Map();       // figures that were drawn before
const fileUrl = (dir, name) => `/${dir}/${encodeURIComponent(name)}`;
function openPdf() {
  if (!pdf) {
    pdf = fetch(fileUrl("pdfs", book.name)).then(r => r.arrayBuffer()).then(b => Catalogue.openPdf(new Uint8Array(b)));
    pdf.catch(() => { pdf = null; });
  }
  return pdf;
}
const pageLink = n => book && folder ? el("a", { href: `${fileUrl("pdfs", book.name)}#page=${n}`, target: "_blank", rel: "noopener" }, `page ${n}`) : `page ${n}`;
function passage(text, page) {
  const [first, ...points] = text.split(/\s*•\s*/), open = /^\p{Ll}/u.test(first) ? "… " : "", close = /[.:!?]["”)]?$/.test(text) ? "" : " …";
  const items = points.filter(Boolean), end = s => close ? s.replace(/[;,]$/, "") + close : s;
  return el("blockquote", null,
    first ? el("p", null, open + (items.length ? first : end(first))) : null,
    items.length ? el("ul", null, ...items.map((x, i) => el("li", null, i < items.length - 1 ? x : end(x)))) : null,
    el("footer", null, "Training module, ", pageLink(page)));
}
function snippet(ref) {
  const p = book && Catalogue.passage(book.pages, ref);
  return p && passage(p.text, p.page);
}
// The boxes were measured in one edition. In another one they could show the wrong part of a page.
function figure([page, box, text]) {
  if (!book || book.edition !== Study.edition || !(folder || pdf)) return null;
  const [l, t, r, b] = box, key = [page, ...box].join();
  const img = el("img", { alt: text, style: `aspect-ratio: ${(r - l) * 595} / ${(b - t) * 842}; max-width: ${Math.round((r - l) * 880)}px` });
  const f = el("figure", null, img, el("figcaption", null, `${text}. Training module, `, pageLink(page)));
  if (!drawn.has(key)) drawn.set(key, openPdf().then(doc => Catalogue.figure(doc, page, box)));
  drawn.get(key).then(src => { img.src = src; }, () => { drawn.delete(key); f.remove(); });
  return f;
}
const grid = ([heads, ...rows], kind) => el("div", { class: "context-table-wrap" }, el("table", { class: kind },
  el("thead", null, el("tr", null, ...heads.map(h => el("th", { scope: "col" }, ...rich(h))))),
  el("tbody", null, ...rows.map(r => el("tr", null, ...r.map(c => el("td", null, ...(typeof c === "object" ? [c] : rich(String(c))))))))));
const orderBook = ({ head = ["Bid size", "Price", "Ask size"], rows, ref }) => el("div", { class: "book" },
  el("p", { class: "context-title" }, head.includes("Order book") || !head.includes("Price") ? "Orders" : "Order book"),
  grid([head, ...rows], "order-book"), ref ? el("p", { class: "context-note" }, `Reference price: CHF ${ref}`) : null);
const terms = list => el("dl", null, ...list.map(([name, meaning]) => el("div", null, el("dt", null, ...rich(name)), el("dd", null, ...rich(meaning)))));
const whereIs = x => [x.src && `section ${x.src}`, (x.quote || x.figure || x.page) && `page ${(x.quote || x.figure || [x.page])[0]}`].filter(Boolean).join(", ");

/* ---------- question card ---------- */
function pick(k) {
  const exam = S.view === "exam", q = exam ? examQ()[S.exam.pos] : current(), order = exam ? S.exam.order[q.id] : pickOf(q).order;
  if (k >= order.length || (!exam && pickOf(q).done)) return;
  const sel = toggle(q, exam ? examSel(q) : pickOf(q).sel, order[k]);
  if (exam) S.exam.sel[q.id] = sel; else pickOf(q).sel = sel;
  save();
  document.querySelectorAll("#choice-list input").forEach((input, i) => { input.checked = sel.includes(order[i]); });
  $("check-button").disabled = !sel.length;
  renderTools();
}
function renderContext(q) {
  const box = $("question-context"), kids = [];
  if (q.picture) kids.push(el("img", { src: q.picture, alt: "Picture belonging to this question" }));
  if (q.missing) kids.push(el("p", { class: "context-note" }, "This question has a picture, but it is not in the test folder."));
  if (q.book) kids.push(orderBook(q.book));
  box.hidden = !kids.length;
  box.replaceChildren(...kids);
}
function renderChoices(q, sel, order, reveal) {
  $("choice-legend").textContent = RULE(q);
  $("choices").disabled = reveal;
  $("choice-list").replaceChildren(...order.map((i, k) => {
    const on = sel.includes(i), ok = q.correct.includes(i), round = q.tf ? " round" : "";
    const state = !reveal ? "" : ok ? " is-right" : on ? " is-wrong" : "";
    const mark = !state ? "" : ok ? (on ? "Correct, you chose this" : q.tf ? "Correct answer" : "Correct, you missed this") : "Wrong, you chose this";
    const input = el("input", { class: "choice-control", type: q.tf ? "radio" : "checkbox", name: "choice", value: k, onchange: () => pick(k) });
    input.checked = on;
    return el("label", { class: "choice" + state }, input,
      el("span", { class: "choice-card" },
        el("span", { class: "choice-letter" }, "ABCDEFGH"[k]),
        el("span", { class: "choice-control" + round, "aria-hidden": "true" }),
        el("span", { class: "choice-text" }, q.options[i], mark ? el("span", { class: "choice-mark" }, mark) : null)));
  }));
}
function renderFeedback(q, sel, order, reveal, scored) {
  const box = $("feedback");
  box.hidden = !reveal;
  if (!reveal) return box.replaceChildren();
  const right = isRight(q, sel), got = points(q, sel);
  box.className = "feedback " + (right ? "correct" : "incorrect");
  box.replaceChildren(
    el("strong", null, (right ? "Correct!" : sel.length ? "Not quite." : "Not answered.") + (scored || (!right && got) ? ` ${num(got)} of 1 point.` : "")),
    ...(right ? [el("span", null, q.tf || q.correct.length === 1 ? "You selected the correct answer." : "You selected all the correct answers.")]
      : [el("span", null, q.correct.length === 1 ? "The correct answer is:" : "The correct answers are:"),
        el("ul", null, ...order.filter(i => q.correct.includes(i)).map(i => el("li", null, q.options[i])))]));
}
function renderNote(q, reveal) {
  const box = $("study-note"), t = topic(q.topic), part = (title, ...kids) => kids.some(Boolean) ? [el("h3", null, title), ...kids] : [];
  box.hidden = !reveal || !(q.why || q.fact);
  if (box.hidden) return box.replaceChildren();
  const words = (q.terms || []).map(k => Study.terms[k]).filter(Boolean);
  box.replaceChildren(...[
    el("p", { class: "context-title" }, "Study note"),
    ...(words.length ? part("What the terms mean", terms(words)) : []),
    ...(q.why ? part("Why this is the answer", ...q.why.split("\n").map(p => el("p", null, ...rich(p)))) : []),
    ...(q.ex ? part("Example", el("p", null, ...rich(q.ex))) : []),
    ...part("In the training module", q.said && passage(q.said, q.page), q.quote && snippet(q.quote), q.figure && figure(q.figure)),
    q.diff && el("div", { class: "differs" }, el("h3", null, "Sample exam and training module differ"), el("p", null, ...rich(q.diff))),
    q.why && el("p", { class: "note-source" }, `Written by AI. Source: training module, ${whereIs(q)}. `, t && link(`Study notes: ${t.title}`, () => openTopic(t.id, q.src))),
    q.fact && el("div", { class: "fun-fact" }, el("h3", null, "Fun fact"), el("p", null, q.fact))
  ].filter(Boolean));
}
const short = t => t.length > 90 ? t.slice(0, 88) + "…" : t;
const options = (label, list) => el("optgroup", { label }, ...list.filter(([id]) => pool(id).length).map(([id, name]) => el("option", { value: id }, `${name} (${pool(id).length})`)));
function renderTools() {
  const v = S.view, picker = $("question-picker");
  if (v === "practice") {
    const done = S.deck.filter(isDone), right = done.filter(id => isRight(byId.get(id), S.picks[id].sel)).length, wrong = pool("wrong").length;
    $("score").textContent = `${right} correct · ${done.length} answered`;
    $("set-picker").replaceChildren(
      el("option", { value: "all" }, `All questions (${Q.length})`),
      el("option", { value: "wrong", disabled: !wrong && S.filter !== "wrong" }, `My wrong answers (${wrong})`),
      options("By source", Object.entries(SOURCES).map(([id, name]) => ["from:" + id, name])),
      options("By topic", Study.topics.map(t => ["topic:" + t.id, t.title])));
    $("set-picker").value = S.filter;
    picker.replaceChildren(...S.deck.map((id, i) => el("option", { value: i }, short(`${i + 1} · ${byId.get(id).question}`))));
    picker.value = S.pos;
    $("order-status").textContent = S.shuffle ? "Random order" : "Original order";
    $("shuffle-again-button").hidden = !S.shuffle;
    $("order-tool").classList.toggle("plain", !S.shuffle);
    $("shuffle-button").textContent = S.shuffle ? "Original order" : "Shuffle questions";
  } else {
    $("score").textContent = v === "exam" ? `${answered()} answered` : `${num(sum(examQ(), q => points(q, examSel(q))))} of ${S.exam.qs.length} points`;
    picker.replaceChildren(...examQ().map((q, i) => {
      const sel = examSel(q), word = v === "exam" ? (sel.length ? "answered" : "not answered") : isRight(q, sel) ? "correct" : sel.length ? "wrong" : "not answered";
      return el("option", { value: i }, `Question ${i + 1} · ${word}`);
    }));
    picker.value = S.exam.pos;
  }
}
function renderQuestion() {
  const v = S.view, study = v === "practice", x = S.exam;
  const q = study ? current() : examQ()[x.pos], p = study ? pickOf(q) : { sel: examSel(q), done: v === "review", order: x.order[q.id] };
  const pos = study ? S.pos : x.pos, count = study ? S.deck.length : x.qs.length, last = pos === count - 1;
  $("position").textContent = `Question ${pos + 1} of ${count}`;
  const track = document.querySelector(".progress-track");
  track.setAttribute("aria-valuemax", count); track.setAttribute("aria-valuenow", pos + 1);
  $("progress-fill").style.width = `${(pos + 1) / count * 100}%`;
  $("question-category").textContent = v === "exam" ? "1 point" : [(topic(q.topic) || {}).title, nameOf(q)].filter(Boolean).join(" · ");
  $("question-title").textContent = q.question;
  renderContext(q);
  renderChoices(q, p.sel, p.order, p.done);
  renderFeedback(q, p.sel, p.order, p.done, v === "review");
  renderNote(q, p.done);
  $("answer-row").hidden = !study;
  $("check-button").textContent = p.done ? "Answer checked" : "Check answer";
  $("check-button").disabled = p.done || !p.sel.length;
  $("again-button").hidden = !p.done || isRight(q, p.sel);
  $("previous-button").disabled = pos === 0;
  $("next-button").textContent = !last ? "Next →" : study ? "Finish quiz →" : v === "exam" ? "Hand in →" : "Results →";
  $("middle-button").hidden = study || last;
  $("middle-button").textContent = v === "exam" ? "Hand in" : "Results";
  $("cancel-button").hidden = v !== "exam";
  renderTools();
}

/* ---------- cards: study notes, end of set, test exam, files ---------- */
const head = (eyebrow, title) => [el("p", { class: "eyebrow" }, eyebrow), el("h2", { id: "summary-title", tabindex: "-1" }, title)];
const copy = (...kids) => el("p", { class: "summary-copy" }, ...kids);
const actions = (...b) => el("div", { class: "summary-actions" }, ...b);
const missed = () => pool("wrong").length ? button("Practise wrong answers", () => startDeck("wrong")) : null;
const toStudy = () => button("Back to the questions", () => show("practice"), "tertiary");
const needsBook = () => book ? null : copy("Passages and figures from the training module appear here as soon as you ", link("add the PDF", () => show("files")), ".");
function openTopic(id, section) {
  S.topic = id; show("topic");
  // The part of the notes that covers this section of the module: 17.13 for 17.13.1
  const best = topic(id).guide.map((g, i) => ({ i, src: g.src })).filter(g => section && `${section}.`.startsWith(g.src + ".")).sort((p, q) => q.src.length - p.src.length)[0];
  if (best) $("part-" + best.i).scrollIntoView();
}
function block(b) {
  if (typeof b === "string") return el("p", null, ...rich(b));
  if (Array.isArray(b)) return el("ul", null, ...b.map(x => el("li", null, ...rich(x))));
  return b.quote ? snippet(b.quote) : b.figure ? figure(b.figure) : b.book ? orderBook(b.book) : b.table ? grid(b.table, "note-grid") : el("div", { class: "pairs" }, terms(b.pairs));
}
const CARDS = {
  loading: () => [...head("One moment", "Reading the training module"), copy("This happens only the first time, or when the file has changed."),
    el("div", { class: "progress-track loading" }, el("div", { class: "progress-fill", id: "loading-fill" }))],
  files() {
    const official = pool("from:sample").length, step = (...kids) => el("li", null, ...kids), code = t => el("code", null, t);
    const site = el("a", { href: SITE, target: "_blank", rel: "noopener" }, "SIX website");
    const input = el("input", { type: "file", multiple: true, accept: ".txt,.pdf,.png,.jpg,.jpeg", "aria-label": "Choose files" });
    input.addEventListener("change", () => openFiles([...input.files]));
    return [...head("Your files", official && book ? "Both files are in use" : "Add your own files"),
      copy("The practice questions and study notes work without any files. The sample exam and the training module belong to SIX, so they are not part of this project. They are read here in your browser and never uploaded."),
      grid([["File", "Used for", "Status"],
        ["Sample exam", "Questions in the style of the real exam", official ? `${official} questions` : "Not added yet"],
        ["Training module", "Passages, figures and sample questions", book ? `${book.edition || "Edition unknown"}, ${pool("from:module").length} questions` : "Not added yet"]], "note-grid"),
      book && book.edition !== Study.edition ? copy(`The study notes were written for the edition ${Study.edition}. In your edition some passages can be missing, and figures are not shown.`) : null,
      ...problems.map(p => el("div", { class: "error-message setup-message", role: "alert" }, p)),
      el("ol", { class: "steps" },
        step("Training module: put the PDF “Trading on SIX Swiss Exchange” into the ", code("pdfs"), " folder. You find it on the ", site, "."),
        step("Sample exam: copy the questions of the self-test on the same website into a text file and put it into the ", code("test"), " folder, together with its pictures."),
        folder ? step("Come back here and check again.") : step("Start the app with ", code("python3 start.py"), ", and it finds the files by itself. Or choose them here:")),
      actions(folder ? button("Check again", () => start("files"), "") : el("label", { class: "button file-label" }, "Choose files", input), toStudy())];
  },
  notes() {
    const card = (t, i) => {
      const qs = pool("topic:" + t.id), right = qs.filter(q => S.results[q.id] === "r").length;
      return el("li", null, el("button", { class: "topic-card", type: "button", onclick: () => openTopic(t.id) },
        el("strong", null, `${i + 1}. ${t.title}`),
        el("span", null, ranges(t.chapters)), el("span", null, `About ${t.exam} of ${EXAM.questions} exam questions`),
        el("span", { class: "progress-track", "aria-hidden": "true" }, el("span", { class: "progress-fill", style: `width: ${right / qs.length * 100}%` })),
        el("span", null, `${right} of ${qs.length} questions answered correctly`)));
    };
    return [...head("Study notes", "Twelve topics, one training module"),
      copy("Each topic has the points to remember, a short explanation with passages from the training module, and the terms. The number of exam questions is an estimate based on the sample exam."),
      needsBook(), el("ol", { class: "topic-list" }, ...Study.topics.map(card))];
  },
  topic() {
    const t = topic(S.topic), at = Study.topics.indexOf(t), next = Study.topics[at + 1], count = pool("topic:" + t.id).length;
    const pageOf = g => book && book.sections[g.src] ? [" · ", pageLink(book.sections[g.src].page)] : [];
    return [...head(`Study notes · Topic ${at + 1} of ${Study.topics.length}`, t.title),
      copy(`${ranges(t.chapters)} of the training module · about ${t.exam} of ${EXAM.questions} exam questions`), needsBook(),
      el("div", { class: "guide study-note" },
        el("div", { class: "keys" }, el("h3", null, "Remember"), el("ul", null, ...t.keys.map(k => el("li", null, ...rich(k))))),
        ...t.guide.flatMap((g, i) => [el("h3", { id: "part-" + i }, g.h, el("small", null, `Section ${g.src}`, ...pageOf(g))), ...g.body.map(block).filter(Boolean)]),
        el("h3", null, "Terms"), terms(Object.values(t.terms).sort((p, q) => p[0].localeCompare(q[0])))),
      actions(button(`Practise this topic (${count})`, () => startDeck("topic:" + t.id), ""), next ? button(`Next: ${next.title} →`, () => openTopic(next.id)) : null,
        button("Print", () => print()), button("All topics", () => show("notes"), "tertiary"))];
  },
  end() {
    const done = S.deck.filter(isDone), right = done.filter(id => isRight(byId.get(id), S.picks[id].sel)).length, left = S.deck.length - done.length;
    return [...head("Session complete", "Your results"),
      copy(left ? `You answered ${done.length} of ${S.deck.length} questions.` : "You answered every question in this set."),
      el("div", { class: "score-row" }, el("span", { class: "score-number" }, `${done.length ? Math.round(right / done.length * 100) : 0}%`),
        el("span", { class: "score-label" }, `${right} correct out of ${done.length} answered`)),
      actions(pool("wrong").length ? button("Review missed questions", () => startDeck("wrong"), "") : null,
        left ? button("Go to unanswered questions", () => go(firstOpen())) : null,
        button("Start again", () => startDeck(S.filter, true)), button("Test exam", () => show("intro")))];
  },
  intro() {
    const official = pool("from:sample").length, enough = official >= EXAM.questions, tip = Facts.guess(Q.filter(q => q.from !== "practice"));
    if (!enough) S.examSet = "all";
    const choice = (id, name) => {
      const input = el("input", { type: "radio", name: "exam-set", value: id, onchange: () => { S.examSet = id; save(); } });
      input.checked = S.examSet === id;
      return el("label", null, input, ` ${name}`);
    };
    return [...head("Test exam", `${EXAM.questions} questions in ${EXAM.minutes} minutes`),
      copy(`As in the real exam, you see the results after you hand in, and you pass with ${EXAM.pass * 100} percent of the points.`),
      el("ul", { class: "rules" },
        el("li", null, "Every question counts one point. One or more answers can be right, and you are not told how many."),
        el("li", null, "The right answers share the point. Every wrong tick takes one share away, but a question never goes below 0. The training module (page 10) and the self-test of SIX count this way."),
        el("li", null, "The questions are picked at random from all twelve topics. SIX does not publish the mix, so this one follows the sample exam.")),
      tip ? copy(el("strong", null, "Fun fact: "), `if you have no idea, tick exactly one answer. In the questions of SIX this brings ${tip.one} points on average, but ticking everything only ${tip.all}.`) : null,
      enough ? el("fieldset", { class: "exam-set" }, el("legend", null, "Questions"), choice("all", `All questions (${Q.length})`), choice("sample", `Only the sample exam (${official})`)) : null,
      actions(button("Start exam", startExam, ""), toStudy())];
  },
  confirm() {
    const n = S.exam.qs.length, open = n - answered(), first = examQ().findIndex(q => !examSel(q).length);
    return [...head("Test exam", "Hand in the exam?"),
      copy(open ? `${open} of ${n} questions ${open === 1 ? "is" : "are"} not answered and will score 0 points. The clock is still running.` : `You have answered all ${n} questions.`),
      actions(button("Hand in now", () => submitExam(false), ""), button(open ? "Go to first unanswered question" : "Back to the questions", () => examGo(open ? first : S.exam.pos)))];
  },
  result() {
    const x = S.exam, qs = examQ(), got = q => points(q, examSel(q)), p = sum(qs, got), ok = p >= qs.length * EXAM.pass - 1e-9;
    const row = (name, g) => [name, `${g.filter(q => isRight(q, examSel(q))).length} of ${g.length}`, `${num(sum(g, got))} of ${g.length}`];
    const rows = Study.topics.map(t => [t, qs.filter(q => q.topic === t.id)]).filter(([, g]) => g.length);
    return [...head("Test exam result", ok ? "Passed" : "Not passed"),
      copy((x.late ? "Time ran out and the exam was handed in automatically." : `Time used: ${mmss(x.done - x.start)}.`) + ` You answered ${answered()} of ${qs.length} questions.`),
      el("div", { class: "score-row" }, el("span", { class: "score-number " + (ok ? "passed" : "failed") }, `${Math.floor(p / qs.length * 100 + 1e-9)}%`),
        el("span", { class: "score-label" }, `${num(p)} of ${qs.length} points. You need ${EXAM.pass * 100}%.`)),
      grid([["Topic", "Fully correct", "Points"], ...rows.map(([t, g]) => row(link(t.title, () => openTopic(t.id)), g)), row("Total", qs)], "plain-table"),
      actions(button("Review the questions", () => examGo(0), ""), missed(), button("New test exam", () => show("intro")), toStudy())];
  }
};

/* ---------- page ---------- */
const TAB = { practice: "practice", end: "practice", notes: "notes", topic: "notes", intro: "intro", result: "intro", review: "intro" };
function render() {
  const v = S.view, card = CARDS[v], live = v === "exam";
  $("shell").className = "shell" + (live ? " exam-live" : "");
  $("intro").hidden = v !== "practice";
  $("quiz-panel").hidden = !!card;
  $("summary-panel").hidden = !card;
  $("clock").hidden = !live;
  $("tabs").hidden = $("files-button").hidden = live || v === "confirm" || v === "loading";
  $("source-note").hidden = live || v === "loading";
  $("set-tool").hidden = $("order-tool").hidden = v !== "practice";
  document.querySelectorAll("#tabs button").forEach(b => TAB[v] === b.dataset.view ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  if (card) $("summary-panel").replaceChildren(...card().filter(Boolean)); else renderQuestion();
}
function twoStep(id, label, ask, run) {
  let armed = 0;
  const b = $(id), calm = () => { clearTimeout(armed); armed = 0; b.textContent = label; };
  b.addEventListener("click", () => {
    if (armed) { calm(); run(); return; }
    b.textContent = ask; armed = setTimeout(calm, 4000);
  });
}
const study = () => S.view === "practice";
$("tabs").addEventListener("click", e => e.target.dataset.view && show(e.target.dataset.view));
$("files-button").addEventListener("click", () => show("files"));
$("shuffle-button").addEventListener("click", () => reorder(!S.shuffle));
$("shuffle-again-button").addEventListener("click", () => reorder(true));
$("set-picker").addEventListener("change", e => startDeck(e.target.value));
$("question-picker").addEventListener("change", e => study() ? go(+e.target.value) : examGo(+e.target.value));
$("check-button").addEventListener("click", check);
$("again-button").addEventListener("click", () => { delete S.picks[current().id]; show("practice"); });
$("previous-button").addEventListener("click", () => study() ? go(S.pos - 1) : examGo(S.exam.pos - 1));
$("next-button").addEventListener("click", () => study() ? go(S.pos + 1) : examGo(S.exam.pos + 1));
$("middle-button").addEventListener("click", () => show(S.exam.done ? "result" : "confirm"));
twoStep("reset-button", "Reset progress", "Click again to reset", () => { S.results = {}; S.picks = {}; startDeck("all"); });
twoStep("cancel-button", "Cancel exam", "Click again to cancel", () => { S.exam = null; show("practice"); });
document.addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.target.closest("select") || !["practice", "exam"].includes(S.view)) return;
  if (/^[1-8]$/.test(e.key)) { e.preventDefault(); pick(+e.key - 1); return; }
  if (e.key !== "Enter" || e.target.closest("button, a")) return;
  e.preventDefault();
  if (study() && !pickOf(current()).done) check(); else $("next-button").click();
});
setInterval(tick, 500);
document.addEventListener("visibilitychange", tick);

/* ---------- your files ---------- */
const READER = 1;   // raise this when catalogue.js reads the module differently, so that it is read again
const isText = name => /\.txt$/i.test(name), isPdf = name => /\.pdf$/i.test(name);
const pictureNumber = name => +(name.match(/(\d+)\.(png|jpe?g)$/i) || [])[1];   // "2.png" and "image002.jpg" are picture 2
const readSample = (texts, pictures) => { sample = texts.flatMap(t => Catalogue.readTest(t, pictures)); };

// The text of the module is kept in the browser, because reading more than 200 pages takes a moment.
async function readBook(name, stamp, data) {
  S.view = "loading"; render();
  const text = await Catalogue.readModule(data, (n, of) => { $("loading-fill").style.width = `${n / of * 100}%`; });
  store.set("module", book = { name, stamp, reader: READER, ...text });
}
async function fromFolder(files) {
  const pictures = new Map(files.test.filter(f => pictureNumber(f.name)).map(f => [pictureNumber(f.name), `${fileUrl("test", f.name)}?${f.stamp}`]));
  readSample(await Promise.all(files.test.filter(f => isText(f.name)).map(async f => (await fetch(fileUrl("test", f.name))).text())), pictures);
  const kept = store.get("module");
  book = null;
  for (const f of files.pdfs) {
    if (kept && kept.name === f.name && kept.stamp === f.stamp && kept.reader === READER) book = kept;
    else try { await readBook(f.name, f.stamp, new Uint8Array(await (await fetch(fileUrl("pdfs", f.name))).arrayBuffer())); }
    catch (e) { problems.push(`${f.name}: ${e.message}`); }
    if (book) break;
  }
}
// Without start.py: the files are chosen by hand and kept in the browser.
const asUrl = file => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(file); });
async function openFiles(files) {
  const kept = store.get("sample") || { texts: [], pictures: [] };
  problems = [];
  for (const f of files) {
    try {
      if (isPdf(f.name)) {
        await readBook(f.name, "", new Uint8Array(await f.arrayBuffer()));
        pdf = f.arrayBuffer().then(b => Catalogue.openPdf(new Uint8Array(b)));
      } else if (isText(f.name)) kept.texts = [await f.text()];
      else if (pictureNumber(f.name)) kept.pictures = [...kept.pictures.filter(([n]) => n !== pictureNumber(f.name)), [pictureNumber(f.name), await asUrl(f)]];
    } catch (e) { problems.push(`${f.name}: ${e.message}`); }
  }
  store.set("sample", kept);
  start("files");
}
async function start(view) {
  let files = null;
  if (view !== "files" || folder) problems = [];
  try { const r = await fetch("/sources.json", { cache: "no-store" }); if (r.ok) files = await r.json(); } catch (e) {}
  folder = !!files && files.app === APP;
  if (folder) await fromFolder(files);
  else {
    const kept = store.get("sample") || { texts: [], pictures: [] };
    readSample(kept.texts, new Map(kept.pictures)); book = store.get("module");
  }
  build();
  S = Object.assign(fresh(), store.get("progress"));
  if (S.exam && !S.exam.qs.every(id => byId.has(id))) S.exam = null;
  if (view) S.view = view;
  if (S.view === "loading" || !(QUIZ.includes(S.view) || CARDS[S.view]) || (!S.exam && ["exam", "confirm", "result", "review"].includes(S.view)) || (S.view === "topic" && !topic(S.topic))) S.view = "practice";
  // Files can come and go, so the open set may have changed.
  const now = S.deck[S.pos], ids = pool(S.filter).map(q => q.id);
  if (S.filter === "wrong") S.deck = S.deck.filter(id => byId.has(id));
  else if (ids.length !== S.deck.length || ids.some(id => !S.deck.includes(id))) S.deck = arrange(ids);
  if (!S.deck.length) { S.filter = "all"; S.deck = arrange([...byId.keys()]); }
  S.pos = Math.max(0, S.deck.indexOf(now));
  $("study-count").textContent = `Study mode · ${Q.length} questions`;
  $("files-button").textContent = problems.length ? "Check your files" : sample.length && book ? "Your files" : "Add your files";
  save(); render(); tick();
}
start();
