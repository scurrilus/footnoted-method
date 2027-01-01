# Annotations: people as the standard

So far, models have judged models. This folder holds what people decide instead.
Two people judge the same sample independently. A third person decides where
they disagree. The result shows three things:

- how far people agree with each other,
- how often the solutions that models set are wrong,
- whether a model judge reaches the people's standard.

**Status: samples drawn, no annotation yet.** [1.0-a.json](1.0-a.json) holds
175 cases, [1.0-b.json](1.0-b.json) 55. The people are still missing.

German instructions for annotators are in [anleitung.md](anleitung.md), a
letter of invitation in [einladung.md](einladung.md). The
standard is in [guideline.md](../guideline.md).

## Procedure

1. **Draw the sample** with [sample.mjs](../sample.mjs). The manifest holds only
   ids, so it may be committed even if it names private cases. It is drawn once
   and never again under the same name.
2. **Two annotators** judge every case, each alone, with
   [annotate.mjs](../annotate.mjs) in the browser or with a table. They see what
   a benchmark reader sees: title, context, passage and statement. They do not see
   the solution, the kind of error or any model's verdict.
3. **A third person adjudicates** the cases on which the two disagree. That person
   sees both verdicts, but no solution and no model verdict.
4. **Compare** with [agreement.mjs](../agreement.mjs).

```
node benchmark/sample.mjs --out benchmark/annotations/1.0.json --from FILE:COUNT[:FILTER] ...
node benchmark/annotate.mjs --sample benchmark/annotations/1.0.json --annotator AB --lang de
node benchmark/annotate.mjs --sample benchmark/annotations/1.0.json --annotator EF --adjudicate AB,CD --lang de
node benchmark/agreement.mjs --sample benchmark/annotations/1.0.json --a AB --b CD --adjudication EF \
  --result benchmark/results/RUN.json --gold-out benchmark/annotations/1.0.gold.jsonl
```

Without Node.js, annotators work in a table: `--export-csv NAME.local.csv`
writes the cases, `--import-csv` reads the filled table back. The export holds
the texts of the cases, so files ending in `.local.csv` are not committed.

## The sample for version 1.0

Planned in [preregistration-1.0.md](../preregistration-1.0.md) with 240 cases.
Drawn on 1 January 2027 with seed 1 as `1.0-a`, 175 cases:

| Stratum | Planned | Drawn | From |
|---|---|---|---|
| cases of the forge the judges disagreed on | 80, borderline first | 50 | `natural-*-borderline` |
| natural cases of the forge with a solution | (in the 80) | 30 | `natural-*`, origin natural |
| planted cases of the forge | 40 | 40 | `natural-*`, origin planted |
| open cases | 30 | 30 | `open.jsonl` |
| WiCE, sound by its solution but objected to by our reader | 30 | 25 | only 25 such cases exist |
| private cases | 30 | 0 | not on this machine |
| sentences of the pilot | 30 | 0 | not on this machine |

The maintainer adds the private cases and the pilot's sentences as a third
sample, `1.0-c`, from local files. The sealed holdouts are never sampled.

### The crowd for 1.0-b

`1.0-b` is also judged by a crowd, on the page
[method.footnoted.net/annotate](https://method.footnoted.net/annotate/). Each
person judges one package of 12 cases in about ten minutes and sends the
verdicts back as a GitHub issue, only once every case is answered: under their
own GitHub account, or without one through the site's function `/api/crowd`,
which opens the issue under the project's account. The function runs only if
`CROWD_ISSUES=on` and `CROWD_ISSUE_TOKEN` are set in the site's environment on
Vercel. The token needs no more than permission to open issues in this
repository. What counts and how it is analysed is fixed in the
[preregistration](../preregistration-1.0.md), under "Changes".

```
node benchmark/crowd.mjs packages --sample benchmark/annotations/1.0-b.json \
  --controls benchmark/annotations/1.0-a.json --out benchmark/annotations/1.0-b-crowd.json
node benchmark/crowd.mjs import --manifest benchmark/annotations/1.0-b-crowd.json
node benchmark/crowd.mjs analyze --manifest benchmark/annotations/1.0-b-crowd.json \
  --result benchmark/results/0.2-natural-wiki-1-sonnet-5-6.json
```

- 21 packages: 8 cases of `1.0-b` and 4 controls each. Every case of `1.0-b`
  gets 3 or 4 votes if each package is taken once. The controls are forge cases
  of `1.0-a` with a solution. They hide that every case of `1.0-b` is sound by
  the panel, and they show how often the crowd agrees with the panel.
- The page shows only openly licensed forge cases, with their source and
  license. It holds no solution and no model verdict.
- 9 contexts had leaked wiki markup. `crowd.mjs contexts` rebuilt them from the
  live pages, cut to the span of the page the old context covered, into
  `1.0-b-crowd-contexts-2.json`, and the page shows those. The earlier
  `1.0-b-crowd-contexts.json` reached further back and is no longer used.
- `import` reads the issues with `gh` and writes `1.0-b-crowd.jsonl`: issue,
  account, package, case, verdict, unsure, reason and seconds.

### 1.0-b: sound statements that only a reader with rules objected to

Drawn on 1 January 2027, after the baseline, as `1.0-b`. It holds every sound
statement of the public forge cases that claude-sonnet-5-6 or gpt-5.5 objected
to with rules and accepted without them: 59 objections, 55 cases. 2 of them are
also in `1.0-a`.

```
node benchmark/sample.mjs --out benchmark/annotations/1.0-b.json \
  --from benchmark/cases/natural-FILE-1.jsonl:999:objected-sound-only=benchmark/results/0.2-natural-FILE-1-READER.json,benchmark/results/0.2-natural-FILE-1-READER-no-rules.json
```

once for each of the three files and the two readers.

The people decide whether these statements are sound, as the model panel said,
or whether the rules are right to object. That decides whether a rise in P2 with
rules is a cost, and whether proposals 1 to 3 on the
[benchmark page](../README.md) are adopted. The sample is not random, so its
share of wrong solutions says nothing about the forge cases as a whole.

## Files

| File | Holds | Committed |
|---|---|---|
| `NAME.json` | the sample: files, filters, ids | yes |
| `NAME.AB.jsonl` | verdicts of annotator AB: id, verdict, unsure, reason, seconds | yes |
| `NAME.EF.adjudication.jsonl` | adjudications of EF | yes |
| `NAME.gold.jsonl` | the people's verdict for each case | yes |
| `*.local.csv` | tables with the texts | no |

Annotators are named by a short code. Who they are, and what they do for a
living, is stated in the report if they agree to it.
