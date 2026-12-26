// Fun facts: patterns in the questions that SIX has written, counted in your own files.
//
// Nothing here is a fixed result. The practice questions are left out, because their patterns would only
// say something about who wrote them. Each question gets at most one fact.
"use strict";
(() => {
  const WORDS = [["always", /\balways\b/i], ["only", /\b(only|exclusively)\b/i], ["must", /\bmust\b/i]];
  const list = n => n.length < 2 ? n.join("") : `${n.slice(0, -1).join(", ")} and ${n.at(-1)}`;
  const isTrue = q => /^true$/i.test(q.options[q.correct[0]]);
  const several = questions => questions.filter(q => !q.tf);

  function find(questions) {
    const facts = new Map(), tf = questions.filter(q => q.tf), mr = several(questions);
    const give = (q, text) => { if (!facts.has(q.id)) facts.set(q.id, text); };

    for (const [word, test] of WORDS) {
      const uses = [...tf.filter(q => test.test(q.question)).map(q => ({ q, ok: isTrue(q) })),
        ...mr.flatMap(q => q.options.flatMap((o, i) => test.test(o) ? [{ q, ok: q.correct.includes(i) }] : []))];
      const n = uses.length, right = uses.filter(u => u.ok).length, name = `“${word[0].toUpperCase()}${word.slice(1)}”`;
      if (n < 4) continue;
      if (right <= n * 0.3) for (const u of uses) give(u.q, `${name} is a warning sign: ${right ? `${n - right} of the ${n}` : `all ${n}`} answers and statements with this word are wrong.${u.ok ? " This is one of the exceptions." : ""}`);
      if (right >= n * 0.7) for (const u of uses) give(u.q, `${name} is a good sign: ${right} of the ${n} answers and statements with this word are right.${u.ok ? "" : " This is one of the exceptions."}`);
    }

    const full = mr.filter(q => q.correct.length === q.options.length);
    if (full.length && full.length <= mr.length / 4) for (const q of full) give(q, `Every answer is right here. That happens in only ${full.length} of the ${mr.length} questions with several answers.`);

    const one = mr.filter(q => q.correct.length === 1 && q.options.length > 2);
    const longest = one.filter(q => q.options.every((o, i) => i === q.correct[0] || o.length < q.options[q.correct[0]].length));
    if (one.length >= 10 && longest.length >= one.length / 2) for (const q of longest)
      give(q, `The right answer is the longest one. In the questions with only one right answer this happens in ${longest.length} of ${one.length} cases.`);

    const yes = tf.filter(isTrue).length;
    if (tf.length >= 5 && Math.abs(yes / tf.length - 0.5) > 0.05) for (const q of tf)
      give(q, `More of the true/false statements are ${yes * 2 > tf.length ? "true" : "false"} than ${yes * 2 > tf.length ? "false" : "true"}: ${Math.max(yes, tf.length - yes)} of ${tf.length}.`);
    return facts;
  }

  // Points you can expect if you have no idea: with one answer ticked, and with all of them ticked.
  function guess(questions) {
    const mr = several(questions), mean = f => mr.reduce((s, q) => s + f(q), 0) / mr.length;
    return mr.length < 10 ? null : {
      one: mean(q => 1 / q.options.length).toFixed(2),
      all: mean(q => Math.max(0, 2 * q.correct.length - q.options.length) / q.correct.length).toFixed(2)
    };
  }

  window.Facts = { find, guess };
})();
