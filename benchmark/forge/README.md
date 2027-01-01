# Case forge

**Status: run once with real models, on 1 January 2027 (`full-1`).** The cases
are described in the [benchmark README](../README.md#cases).

The forge makes benchmark cases that fix two weaknesses of the present ones:

- **The open cases are too easy.** Their errors were written on purpose. Errors
  that happen while writing are probably harder to spot.
- **The real errors are private.** They come from checks of the Footnoted
  archive, whose sources are other people's texts.

The forge has models write sourced texts, but only from pages whose text may be
published (see [sources.allow.json](sources.allow.json)). Every sentence becomes
a candidate case. Several judges from different providers decide each one blind.
Where they disagree, people decide.

## Steps

All steps write into `benchmark/forge/work/`, which is not committed. A step
adds what is missing, so it can be run again after a failure. Every step that
calls a model takes a command, as `run.mjs` does: the task on standard input, the
answer on standard output. See the
[benchmark skill](../../.agents/skills/run-benchmark/SKILL.md) for commands that
keep a model isolated.

```
F=benchmark/forge/forge.mjs
node $F topics  --command 'WRITER' --count 20 --lang en
# read work/topics.json, remove weak topics, add addresses by hand
node $F fetch
node $F write   --command 'WRITER A' --label 'MODEL-A EFFORT'
node $F write   --command 'WRITER B' --label 'MODEL-B EFFORT'
node $F extract
node $F panel   --judge 'J1=COMMAND' --judge 'J2=COMMAND' --judge 'J3=COMMAND'
node $F triage
node $F plant   --command 'GENERATOR'
node $F panel   --judge ... --in benchmark/forge/work/planted.jsonl --out benchmark/forge/work/planted.judged.jsonl
node $F triage  --in benchmark/forge/work/planted.judged.jsonl
node $F screen  --command 'READER WITHOUT RULES' --label 'MODEL EFFORT'
node $F freeze  --name natural-1 --family us-gov
# commit NAME-holdout.sha256, then:
node benchmark/seal.mjs seal benchmark/cases/natural-1
node $F status
```

| Step | What happens |
|---|---|
| `topics` | A model proposes topics with numbers, causes, estimates and several actors, and addresses on allowed sites. People check the list. |
| `fetch` | Opens each address, if its host is allowed and its `robots.txt` permits it. Stores the text, the date and a hash. Pages under 500 characters are dropped. |
| `write` | A writer answers each question in 10 to 14 sentences, from the stored pages only, with a quote for every sentence. `--rules` adds the "Rule" sections of FM-01 to FM-14. |
| `extract` | One candidate per sentence. If the quote is in the page word for word, the quote is the passage (`origin: natural`). If not, the closest passage of the page is (`origin: misquote`). Each candidate gets up to 400 characters of the text before the passage as context. |
| `panel` | Each judge decides each candidate with [judge.md](prompts/judge.md) and the full [guideline](../guideline.md). Judges see what a benchmark reader sees, nothing more. |
| `triage` | Unanimous verdicts decide. Everything else goes into `*.borderline.jsonl`, for people. So does every case whose subject a judge found unclear. |
| `plant` | A generator writes subtle variants of sound statements, with the shifts of FM-03. |
| `screen` | A reader without rules judges the variants that every judge saw as errors. Only the variants it accepts are kept. |
| `freeze` | Writes `benchmark/cases/NAME.jsonl`, a sealed `NAME-holdout.local.jsonl` (30 % of the cases, not committed), the hash of the sealed file and `NAME-borderline.jsonl`. It never overwrites a file. `seal.mjs` then encrypts the holdout, so that it can be committed as `NAME-holdout.sealed.json`. |

## Runs

| Run | Texts | Candidates | Decided | Borderline | Planted kept | Cost |
|---|---|---|---|---|---|---|
| trial, not used | 10 | 107 | 83 | 24 | 11 of 89 | 2.70 US dollars |
| `full-1` | 130 | 1,369 | 1,075 | 294 | 253 of 1,292 | 34.76 US dollars |

In `full-1`, claude-opus-5-6 as a judge cost 21.93 of the 34.76 dollars. The
OpenAI calls went through the Batch API, because the account allowed only 50
requests per model and day otherwise. A batch call waited up to nine minutes in
the queue, so the run took about 14 hours, including two restarts.

## Costs and budget

Every model call is recorded in `work/costs.jsonl` with its cost and tokens, if the
command reports them: `claude --output-format json` does, and so does
`readers/chat.mjs` with `--price-in` and `--price-out`. `status` adds them up by
step and model. With `--budget 30`, a step starts no further call once the recorded
costs reach 30 US dollars. Calls that run in parallel can go over it by their own
cost. Calls without a price count as zero, so give prices.

## Rules for a run that will be published

- **Judges come from at least two providers.** None of them may be the reader
  that the cases are meant to test.
- **The screening reader is never tested on the cases it screened.** Choosing
  cases because a reader without rules fails on them inflates the advantage of
  the rules: on a second try, part of that failure is chance. Report results on
  planted cases only for other readers, and only on the holdout.
- **Write the commands, models, versions and prices into the pull request**, as
  for a benchmark run.
- **One license per case file.** `freeze` refuses to mix them. Cases from
  Wikipedia go into a file of their own under CC BY-SA 4.0.
- **Check the license of the pages.** U.S. government sites sometimes carry text
  by others, and the EU license has exceptions. A page in doubt is removed from
  `work/pages.jsonl` before `extract`.

## Limits

- The writers get the pages. In the [pilot](../pilot.md) they searched and opened
  pages themselves. Errors that come from choosing a weak source do not occur
  here.
- A unanimous panel can be wrong. How often is measured when people annotate a
  sample, see [annotate.mjs](../annotate.mjs).
- Borderline cases are left out until people have decided them. Without that
  step the collection is easier than real checking, the same limit as with the
  private cases.
