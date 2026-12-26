// Collects the study material. Each file in the topics folder adds one topic:
//
// chapters  sections of the training module that belong to the topic
// exam      how many of the 50 questions in a test exam come from it
// keys      what to remember, in a few lines
// terms     key: [term, meaning]
// guide     study notes: { h: heading, src: section, body: [...] }. The body can hold
//             "text"                                    a paragraph
//             ["a", "b"]                                a list
//             { quote: [page, first words, last words] }
//             { figure: [page, [left, top, right, bottom], what it shows] }     box in fractions of the page
//             { table: [[head, head], [cell, cell]] }
//             { pairs: [[a, meaning], [b, meaning]] }   things that are easy to mix up
//             { book: { head, rows, ref } }             an order book. ref is the reference price
// notes     id of a question in the sample exam or the module: { a: solution, src, quote, terms, why, ex, diff }
// practice  { q: question, o: options, a: [right options] } or { tf: statement, a: true or false },
//           plus src, quote or figure, terms, why, ex and book (an order book shown with the question)
//
// ** marks bold text. All of it is written by AI from the training module, edition March 2026.
//
// Neither the exam nor the module is copied into this project. A question of the exam is known by a checksum
// of its wording, and a quote is only a page with its first and last words: the text comes from your own PDF.
"use strict";
window.Study = {
  edition: "March 2026",
  topics: [],
  terms: {},
  notes: {},
  topic(t) {
    this.topics.push(t);
    Object.assign(this.terms, t.terms);
    for (const [id, note] of Object.entries(t.notes || {})) this.notes[id] = { ...note, topic: t.id };
  }
};
