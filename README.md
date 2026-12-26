# SIX trader exam

Practise for the trader examination of SIX Swiss Exchange in your browser, with explained questions, study notes and a test exam.

**The sample exam and the training module are not included.** They belong to SIX, so you add your own copies. The app reads them on your computer and uploads nothing. Without them you can still use the 242 practice questions and the study notes.

## Quick start

You need [Python](https://www.python.org/downloads/) 3.7 or newer and a current browser.

1. Download or clone this project.
2. Get the two files from the [SIX website](https://www.six-group.com/en/products-services/the-swiss-stock-exchange/education/trading/exchange-trader.html):
   - **Training module** ("Trading on SIX Swiss Exchange", a PDF): put it into the `pdfs` folder. Any file name works.
   - **Sample exam** ("Self-Study Test Trader Examination"): copy it into a text file and put it into the `test` folder. The format is described [below](#format-of-the-sample-exam).
3. Start the app from the project folder:

   ```
   python3 start.py
   ```

   On Windows, use `py start.py`.

Your browser opens the app. To stop it, press Ctrl+C in the terminal.

No Python? Open `app/index.html` in your browser and choose the files under "Add your files".

## What it does

- **Study mode:** answer a question, check it, and see which answers are right and why. Practise everything, one topic, one source, or only the questions you got wrong.
- **Study notes:** twelve topics that follow the training module. Each has the points to remember, a short explanation, tables, and the terms.
- **Passages from the module:** notes and explanations show the original wording and the figures, with a link to the page in your PDF.
- **Test exam:** 50 questions in 60 minutes, 70% to pass, as in the real exam. You can review every question afterwards and see which topics need more work.
- **Fun facts:** patterns in the questions of SIX, such as words that usually mark a wrong answer. The app counts them in your files.
- **Progress:** saved in your browser.

## Where the questions come from

| Source | Questions | Right answers |
|---|---|---|
| Sample exam (your file) | 59 | From the self-test of SIX |
| Training module (your PDF) | 10 | From the module |
| Practice questions (included) | 242 | Written by AI, based on the module |

The app shows the source of every question, and you can practise each source separately.

The test exam scores like the real one: every question counts one point, the right answers share it, and a wrong tick takes one share away. SIX does not publish how many questions come from each topic. The mix here is an estimate based on the sample exam.

## Please note

- The study notes and practice questions are written by AI for the March 2026 edition of the training module. They were checked against the module, but they can contain mistakes. For the exam, the module counts.
- With another edition, some passages can be missing, and figures are not shown.
- Do not add the sample exam or the module to this repository, a fork or a pull request. Git ignores the `test` folder and all PDFs for that reason.
- This is an independent project. It is not affiliated with or endorsed by SIX.

## Format of the sample exam

A plain text file (`.txt`). Each question starts with a line that ends in "(1 Point)", followed by the question and one answer per line:

```
Animals (1 Point)
Which of these animals can bark?
*A dog
A cat
*A seal
```

- The app knows the answers to the questions in the self-test. For any other question, put a `*` in front of every right answer, as shown here.
- If a question has a picture, add a line such as `image002.jpg` and put the picture into the same folder as `2.png` or `2.jpg`.

## How it works

`app/catalogue.js` reads your files. The study material is in `app/topics`, one file per topic, and its format is described at the top of `app/study.js`.

The repository contains neither the sample exam nor the module. A question of the sample exam is stored as a checksum of its wording, and a passage as a page number with its first and last words. The text itself comes from your files.

There is nothing to build or install. PDFs are read with [PDF.js](https://mozilla.github.io/pdf.js/) 6.5.438, which is included in `app/vendor`.

## Licence

[MIT No Attribution](LICENSE.md): do whatever you like with it, no credit needed. PDF.js has its own licence, [Apache 2.0](app/vendor/pdf.js-LICENSE.txt).
