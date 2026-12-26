// Reads your own files in the browser: the sample exam (a text file with pictures) and the training
// module (a PDF). Nothing is uploaded.
//
// The sample exam is plain text copied from the SIX self-test. It says nothing about which answers are
// right, so the solutions come from the topics folder. The module has a few sample questions with answers.
"use strict";
(() => {
  const plain = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const tidy = s => s.replace(/\s+/g, " ").trim();

  function checksum(s) {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (const ch of s) {
      const c = ch.codePointAt(0);
      a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677);
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }

  // SIX shuffles the answers each time the test is opened. So neither the id nor the stored solution may
  // depend on their order: both use the answers in alphabetical order.
  const sorted = options => options.map((o, i) => [plain(o), i]).sort((p, q) => p[0] < q[0] ? -1 : p[0] > q[0] ? 1 : 0);
  const idOf = q => checksum([plain(q.question), ...sorted(q.options).map(o => o[0])].join("|"));
  const solve = (options, key) => { const s = sorted(options); return [...key].map(k => s[k][1]).sort((a, b) => a - b); };
  const keyOf = (options, correct) => sorted(options).flatMap(([, i], k) => correct.includes(i) ? [k] : []).join("");
  const isTrueFalse = options => options.length === 2 && options.map(plain).sort().join() === "false,true";

  /* ---------- sample exam ---------- */
  const HEADING = /\(\d+ points?\)$/i;                          // "Market conduct (1 Point)"
  const PICTURE = /^image0*(\d+)\.\w+$/i;                       // "image002.jpg" stands for picture 2
  const NOISE = /^https?:\/\/\S+$|^\S+\.(jpe?g|png|gif)( \(.*\))?$/i;
  const ASKS = /([?:,…]|\.\.\.)$/;                              // how a question usually ends
  const MAIL = /^this message, and any attachments/i;           // small print at the end of a forwarded mail

  // pictures: Map of number -> address. A * in front of an answer marks it as right.
  function readTest(text, pictures = new Map()) {
    const blocks = [];
    for (const raw of text.split(/\r?\n/)) {
      const line = tidy(raw);
      if (MAIL.test(line)) break;
      if (HEADING.test(line)) blocks.push([]);
      else if (line && blocks.length) blocks.at(-1).push(line);
    }
    const found = new Map();
    for (const lines of blocks) {
      const shown = lines.map(l => l.match(PICTURE)).find(Boolean);
      const words = lines.filter(l => !PICTURE.test(l) && !NOISE.test(l));
      // Lines above the question only repeat the topic ("Trade Report").
      const yes = words.findIndex((l, i) => isTrueFalse([l, words[i + 1] || ""].map(o => o.replace(/^\*\s*/, ""))));
      const at = yes > 0 ? yes - 1 : Math.max(0, words.findIndex(l => ASKS.test(l)));
      const answers = yes > 0 ? words.slice(yes, yes + 2) : words.slice(at + 1);
      if (!words[at] || answers.length < 2) continue;
      const q = { question: words[at], options: answers.map(a => a.replace(/^\*\s*/, "")) };
      const marked = answers.flatMap((a, i) => a.startsWith("*") ? [i] : []);
      if (marked.length) q.correct = marked;
      if (shown && pictures.has(+shown[1])) q.picture = pictures.get(+shown[1]);
      q.missing = !!shown && !q.picture;
      q.id = idOf(q);
      if (!found.has(q.id)) found.set(q.id, q);                 // the same question can be in the file twice
    }
    return [...found.values()];
  }

  /* ---------- training module ---------- */
  const MARGIN = 80, HEADER = 60;                               // side notes are left of this, page headers above (points)
  const SECTION = /^(\d{1,2}(?:\.\d{1,2})*)\.? +(\p{Lu}.*)$/u;

  function linesOf(items, height) {
    const words = items.filter(i => i.str.trim()).map(i => ({ x: i.transform[4], y: height - i.transform[5], right: i.transform[4] + i.width, size: i.height, t: i.str }))
      .filter(w => w.x > MARGIN && w.y > HEADER).sort((p, q) => p.y - q.y || p.x - q.x);
    const lines = [];
    for (const w of words) {
      const l = lines.at(-1);
      if (l && Math.abs(l.y - w.y) < 4) l.w.push(w); else lines.push({ y: w.y, w: [w] });
    }
    return lines.map(l => {
      let s = "", right = null;
      for (const w of l.w.sort((p, q) => p.x - q.x)) {
        if (right != null && w.x - right > w.size * 0.15) s += " ";
        s += w.t; right = w.right;
      }
      return tidy(s);
    }).filter(t => t && !/^\d+ \| \d+$/.test(t) && !/^Sensitivity:/.test(t));
  }

  async function openPdf(data) {
    try {
      return await window.pdfjsLib.getDocument({ data, isEvalSupported: false, useSystemFonts: false, disableFontFace: true, isOffscreenCanvasSupported: false, useWasm: false, verbosity: 0 }).promise;
    } catch (e) { throw new Error("This file could not be opened as a PDF."); }
  }

  async function readModule(data, onprogress = () => {}) {
    const doc = await openPdf(data);
    const sections = {}, questions = [], pages = [""];
    let edition = "", section = "", q = null, part = "";

    for (let n = 1; n <= doc.numPages; n++) {
      onprogress(n, doc.numPages);
      const page = await doc.getPage(n);
      const lines = linesOf((await page.getTextContent()).items, page.getViewport({ scale: 1 }).height);
      page.cleanup();
      pages.push(lines.reduce((s, l) => !s ? l : /[\p{L}/]-$/u.test(s) ? s + l : s + " " + l, ""));
      if (n === 1) edition = (lines.join(" ").match(/\b[A-Z][a-zä]+ 20\d\d\b/) || [""])[0];
      for (const line of lines) {
        const entry = line.match(/^(\d{1,2}(?:\.\d{1,2})*)\.? +(.+?)[ .]*\.{4,}[ .]*(\d+)$/);
        if (entry) { sections[entry[1]] = { title: tidy(entry[2]), page: +entry[3] }; continue; }
        const head = line.match(SECTION);
        // "2. Its dissemination ..." in a list is not chapter 2: the title has to fit as well.
        if (head && sections[head[1]] && plain(head[2]).startsWith(plain(sections[head[1]].title).slice(0, 12))) { section = head[1]; q = null; continue; }
        if (/^Sample question:?$/i.test(line)) { questions.push(q = { page: n, section, question: "", options: [], why: "" }); part = "question"; continue; }
        if (!q) continue;
        const option = line.match(/^([a-e])\)\s*(.*)$/), right = line.match(/^Answers?:\s*(.*)$/i), why = line.match(/^(?:Reasons?|Explanation):\s*(.*)$/i);
        if (right && !right[1]) part = "options";
        else if (right) { q.correct = [...right[1].matchAll(/\b([a-e])\)/g)].map(m => "abcde".indexOf(m[1])); part = ""; }
        else if (why) { q.why = why[1]; part = "why"; }
        else if (part === "question") { q.question = tidy(q.question + " " + line); q.page = n; }
        else if (part === "options" && option) q.options.push(option[2]);
        else if (part === "options" && q.options.length) q.options.push(tidy(q.options.pop() + " " + line));
        else if (part === "why") q.why = tidy(q.why + " " + line);
      }
    }
    const good = questions.filter(q => { q.options = q.options.filter(Boolean); return q.question && q.options.length >= 2 && q.correct && q.correct.length && q.correct.every(i => i < q.options.length); });
    for (const q of good) { q.why = q.why.replace(/\s+\.$/, ""); q.id = idOf(q); }
    if (!Object.keys(sections).length) throw new Error("This PDF does not look like the training module.");

    return { edition, sections, pages, questions: good };
  }

  // A passage in its original wording, given by page, first words and last words. If another edition
  // has moved it to a different page, it is still found.
  function passage(pages, [at, from, to]) {
    const n = [at, ...pages.keys()].find(n => (pages[n] || "").includes(from));
    if (!n) return null;
    const text = pages[n] + " " + (pages[n + 1] || ""), a = text.indexOf(from), b = text.indexOf(to, a);
    return b < 0 ? null : { page: n, text: text.slice(a, b + to.length) };
  }
  // Part of a page as a picture. The box is given in fractions of the page: left, top, right, bottom.
  async function figure(doc, n, [left, top, right, bottom]) {
    const page = await doc.getPage(n), scale = 2.4, { width, height } = page.getViewport({ scale });
    const c = document.createElement("canvas");
    c.width = Math.round((right - left) * width); c.height = Math.round((bottom - top) * height);
    await page.render({ canvasContext: c.getContext("2d"), viewport: page.getViewport({ scale, offsetX: -left * width, offsetY: -top * height }) }).promise;
    return c.toDataURL("image/png");
  }

  window.Catalogue = { readTest, readModule, openPdf, passage, figure, idOf, keyOf, solve, isTrueFalse };
})();
