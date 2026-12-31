# Apply the method to your own text

This guide takes you from a question to a text whose every sentence has been
checked by someone else. You need nothing but this repository. If something here
is unclear or does not work for your material, that is a finding. Please write
it down in the [report form](apply-report.md).

A German version is in [apply.de.md](apply.de.md).

**Status: draft.** Nobody outside the project has followed it yet.

## What you need

- a question that 10 to 20 sentences can answer
- a text editor
- a second person who did not write the text and will check it, about one hour
- Node.js 20 or later for the machine check. Without it, go through the checks
  of each rule by hand.

Plan three to four hours for a first text.

## 1. Decide how you obtain sources

Choose one access setting and write it at the top of your text, see
[FM-14](FM-14.md): `open` (only sources anyone can open for free), `lawful`
(also purchase, libraries, archives) or `own-responsibility`.

## 2. Gather

Keep gathering apart from writing, see [FM-11](FM-11.md).

- Open every source you cite. A search result, a summary or a reference in
  another text does not count, see [FM-09](FM-09.md).
- Copy the passage that carries a claim, word for word, in its original
  language, see [FM-02](FM-02.md). Note the address and the date.
- Save the text of each page as a file, for example with "Save as text" in the
  browser. The machine check then finds quotes that are not word for word.
- If a page is a reprint, look for the original, see [FM-10](FM-10.md).
- Write down what failed: pages that did not open, sources you could not find,
  suspicions that turned out wrong, see [FM-13](FM-13.md).

## 3. Write

Copy [tool/examples/bridges.md](../tool/examples/bridges.md) as a starting
point. The format is described in [tool/README.md](../tool/README.md).

- Give every sentence that claims something its own footnote with source and
  quote, see [FM-01](FM-01.md).
- Put each sentence next to its quote. If the sentence says more, cut the
  sentence, see [FM-03](FM-03.md).
- Ask the four questions of [FM-04](FM-04.md): subject, attribution,
  calculation, ambiguity.
- Every number in the sentence must be in the quote. If it differs for a good
  reason, add `note=` to the footnote, see [FM-07](FM-07.md).
- If sources disagree, give both values with their sources, see
  [FM-08](FM-08.md).
- Mark your own conclusions with `{conclusion rests-on=…}`.

## 4. Mark the core statement and the level

Mark the sentence that your text is mainly about with `{core}`. It needs two
sources that are independent: different host, publisher, news agency and press
release, see [FM-05](FM-05.md) and [FM-06](FM-06.md). Count the independent
sources of the whole text and write the level at the top: three or more give
`supported`, two give `partly supported`, one or none give `no result`, see
[FM-12](FM-12.md).

## 5. Run the machine check

```
node tool/cli.mjs check my-text.md
```

Fix every violation. Read every warning and every "judgement" line. A passed
check means only that a script found nothing. It does not mean that a sentence is
true.

## 6. Have every sentence checked

This is the core of the method, see [FM-15](FM-15.md). A text that has only been
written with the rules in mind has not been checked.

- Give the checker your file and the guideline
  [benchmark/guideline.md](../benchmark/guideline.md). Do not give them your
  notes or explain what you meant.
- The checker judges every sentence: `fully`, `partly` or `not`. They write one
  line per sentence under `## Checks`, for example
  `- s3 | round=1 | checker=person:KM | separate=yes | verdict=partly | reason=year missing`.
- Instead of a person, a separate model run can check, with `tool/cli.mjs review`.
  Say so in the result.

## 7. Correct and check again

- Change the sentence, never the quote. If a side detail is missing, look for it
  in the source first.
- A number that changes is looked up in a second place in the source.
- The checker checks every changed sentence again, as round 2. If it still fails
  after a second correction, remove it.
- Run the machine check again. At the end, the result states who checked it and
  how many sentences were changed and removed. `check` prints these figures.

## 8. Tell us how it went

Fill in the [report form](apply-report.md) and send it with your file as an
issue or pull request. Reports are published in
[field-reports/](field-reports/README.md), including every point of criticism.
