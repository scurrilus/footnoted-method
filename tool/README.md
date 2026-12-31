# Tool: check your own text

**Status: first version, not yet used on a real text.** The checks and the format
are new. Nobody outside this project has tried them yet.

`footnoted check` reads a sourced text and reports what a script can see of the
rules. It needs Node.js 20 or later and nothing else.

```
node tool/cli.mjs check text.md            # or text.json
node tool/cli.mjs check text.md --fetch    # also open the cited pages and look for the quotes
node tool/cli.mjs convert text.md --out text.json
node tool/cli.mjs convert text.md --list   # the sentences with their ids
node tool/cli.mjs review text.json --checker 'model:NAME EFFORT' --command 'COMMAND'
```

`check` exits with 1 if it finds a violation. Every finding has one of three
statuses:

- **violation:** a script can see that the rule is broken.
- **warning:** probably broken. FM-07 asks for warnings, because numbers written
  as words or converted units are allowed.
- **judgement:** a script cannot decide. A person or a model has to read.

A passed check never means that a statement is true. FM-03, FM-04, FM-11 and
FM-12 can only be checked by reading. What the script checks for each rule is
in [checks.mjs](checks.mjs). It follows the "Check" section of each rule. For
FM-06, hosts that serve documents of many publishers, such as `doi.org` and
`web.archive.org`, do not count as a shared host.

## The format

The canonical form is JSON, described in
[schema/result.schema.json](../schema/result.schema.json). For writing, there is
a Markdown form. [examples/bridges.md](examples/bridges.md) is a complete
example that passes:

```markdown
---
title: Traffic on the Northam bridges after the tolls
lang: en
access_setting: open
level: partly supported
---

Traffic on the bridges fell by 57 % to 82 %.[^2][^3] {core}

## Sources

- report | title=Annual Traffic Report 2025 | publisher=City of Northam | url=https://… | accessed=2026-11-02 | reader_access=open

[^2]: report | "Traffic fell by 57 % on the first bridge, 73 % on the second and 82 % on the third."
```

- **Front matter:** `title`, `lang`, `access_setting` (FM-14: `open`, `lawful`,
  `own-responsibility`) and `level` (FM-05: `supported`, `partly supported`,
  `no result`).
- **Sentences:** every sentence of the text. A footnote mark after the full stop
  gives it a reference. A marker in braces at its end adds more:
  - `{core}`: part of the core statement (FM-05)
  - `{conclusion rests-on=s2,s3}`: your own conclusion and the sentences it rests on (FM-01)
  - `{no-claim}`: a sentence that claims nothing
  - `{#id}`: a fixed id. Without it, sentences are numbered `s1`, `s2` and so on.
    A numbered id moves when a sentence is added before it. A check written by
    hand for a numbered sentence therefore gets a warning unless it records the
    checked wording with `checked=`. Several markers go into one pair of braces:
    `{#s2 core}`.
- **Headings** of any level are left out. Only the sections below are read.
- **Footnotes:** `[^n]: SOURCE | "QUOTE"`, optionally followed by
  `| loc=p. 4`, `| translation="…"` and `| note=…` (FM-07: why a number differs).
- **Sections** (all optional except Sources), one item per line with fields
  separated by ` | `:
  - `## Sources`: `- id | title= | publisher= | url= or place= | date= | accessed=YYYY-MM-DD | reader_access= | conditions= | agency= | press_release= | taken_from= | reprint_of= | obtained_via= | snapshot=`
  - `## Disagreements`: `- SENTENCE | SOURCE=VALUE | SOURCE=VALUE | note=…`
  - `## Failed attempts`: `- url= | publisher= | date= | reason= | tried= | consequence=`
  - `## Refuted suspicions`: `- suspicion= | resolution=`
  - `## Checks`: `- SENTENCE | round= | checker= | separate=yes | verdict=fully|partly|not | reason= | checked=…`

`snapshot=` points to the stored text or HTML of a page, relative to the file.
With it, or with `--fetch`, the script checks that every quote appears word for
word (FM-02, FM-09). Line breaks, typographic quotation marks, soft hyphens and
words split at the end of a line are ignored. A hyphen at the end of a line is
read both as splitting a word and as part of it ("well-known"). In HTML, inline
tags such as `<sub>` are removed without a space. An ellipsis (`…` or `[…]`) marks
an omission.

A check written by hand without `checked=` applies to the sentence as it stands.
In the JSON form, every check stores the wording it checked. If the sentence
changes later, `check` asks for a new check (FM-15).

## The second check with a model

`review` puts every sentence that has not been checked in its current wording to
a separate model. The model gets what FM-15 allows: the sentence, the quote, the
text before the quote if a snapshot exists, and the source's title, publisher,
address or place and date. A conclusion is checked against the quotes of the
sentences it rests on. It does not
get the writer's notes. The task and the rules are the same as in the
[benchmark](../benchmark/README.md), so the benchmark measures this step.

The command works as in the benchmark: it reads the task from standard input and
prints the answer. See [the benchmark skill](../.agents/skills/run-benchmark/SKILL.md)
for commands that keep a model isolated. A model run costs money.

After `review`, correct what was objected to, then run `review` again. Only the
changed sentences are checked again. A sentence that still fails after its second
correction is removed. A checked sentence that is no longer in the text counts as
removed.

## How well the number check works

`node tool/measure-numbers.mjs` runs the FM-07 check over the 591 open cases of
the benchmark. No model is involved. A case counts as objected to if a number of
the statement is missing from the passage.

| Cases | Objected to |
|---|---|
| sound statements (false alarms) | 3 of 221 |
| wrong year | 40 of 40 |
| wrong number | 39 of 40 |
| wrong order of magnitude | 29 of 29 |
| other kinds of error | 34 of 261 |

Limits:

- The check was adjusted while looking at these cases, for example for "a few
  thousand". The figures are therefore too favourable. New cases have to show
  how it does.
- The three false alarms: "Voyager 1" is a name, "1906" came from the title,
  "four" counted the planets that the passage names. A name or a count is a
  number to a script.
- The missed wrong number is hedged: "up to 76 times" where the passage says
  "up to 70 times". The script marks it for judgement as a possible rounding.
- The errors in these cases were written on purpose, and each changes exactly one
  number. Numbers in real texts are messier.
