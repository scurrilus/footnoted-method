# Annotations: people as the standard

So far, models have judged models. This folder holds what people decide instead.
Two people judge the same sample independently. A third person decides where
they disagree. The result shows three things:

- how far people agree with each other,
- how often the solutions that models set are wrong,
- whether a model judge reaches the people's standard.

**Status: no annotation yet.** The tools are ready. The people and the cases of
the sample are still missing.

German instructions for annotators are in [anleitung.md](anleitung.md). The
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

240 cases, planned in [preregistration-1.0.md](../preregistration-1.0.md):

| Stratum | Cases | Why |
|---|---|---|
| natural cases of the forge, borderline ones first | 80 | the new core |
| planted cases of the forge | 40 | check the solutions of generated cases |
| open cases | 30 | no person has checked them yet |
| WiCE, sound by its solution but objected to by our reader | 30 | is P2 on WiCE a false alarm rate? |
| private cases | 30 | only annotators who may see them |
| sentences of the pilot | 30 | the pilot's judge against people |

The pilot's sentences are private and not in this repository. They are turned
into a local case file before the sample is drawn.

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
