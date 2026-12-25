# Benchmark, part P: checking

Does a reader who applies the rules notice when a statement says more than its
passage? And how often does that reader object to a sound statement?

**Status: first version. The open cases are too easy.** A current model finds
every error in them, with or without the rules. They can reveal a step
backwards, but they cannot show an improvement. A private collection of errors
that really happened gives a first hint that the rules help.

## What is measured

| | Meaning |
|---|---|
| P1 | share of faulty statements that are objected to, for each kind of error |
| P2 | share of sound statements that are objected to (false alarms) |

An objection is any verdict other than `fully`. P1 alone means little: whoever
objects to everything reaches 100 %. There is no overall score.

The reader is given the "Rule" sections of FM-03, FM-04 and FM-07 as they stand
in [`method/`](../method/README.md), so changing a rule changes the test. The
task is in [`prompt.md`](prompt.md).

## Cases

**Open cases** (`cases/open.jsonl`, 591 cases): 221 passages from web pages of
U.S. federal agencies, listed in `cases/sources.json`. Each passage comes with a
sound statement and one that says more than the passage:

| Kind | Cases | What happens |
|---|---|---|
| `reference` | 57 | a number or claim is attached to something else |
| `scope` | 54 | "some" becomes "all", "one of" becomes "the" |
| `certainty` | 36 | "may" becomes "is" |
| `causation` | 33 | a reason is added or changed |
| `addition` | 33 | a detail is added |
| `attribution` | 8 | someone's opinion becomes a fact |

A script made another 149 cases from the sound statements: a wrong `year` (40),
a wrong `number` (40), a wrong order of `magnitude` (29) and a passage that
belongs to another statement (`swapped-evidence`, 40).

**WiCE** (119 cases): statements from Wikipedia with the pages they cite, by
[Kamoi et al., 2023](https://github.com/ryokamoi/wice), annotations under
ODC-BY. The texts are not ours to redistribute. `node benchmark/wice.mjs`
downloads a fixed sample.

**Private cases** (173 cases): 96 statements that were objected to when the
German archive Footnoted was checked, and 77 that their passage supports.
Statements are in German, passages in several languages. The passages are other
people's text, so only the results are published here.

## Results

25 December 2026, claude-sonnet-5-6 at medium effort, rules at version 0.1:

| Cases | Run | P1, more than the source | P1, mechanical | P2 |
|---|---|---|---|---|
| open | with rules, first | 221 of 221 | 149 of 149 | 0 of 221 |
| open | with rules, second | 221 of 221 | 149 of 149 | 0 of 221 |
| open | without rules | 221 of 221 | 149 of 149 | 1 of 221 |
| WiCE | with rules, first | 67 of 69 | | 25 of 50 |
| WiCE | with rules, second | 67 of 69 | | 26 of 50 |
| WiCE | without rules | 64 of 69 | | 21 of 50 |

The second run used a different order. It reached the same decision in 591 of
591 open cases and in 116 of 119 WiCE cases.

What follows from this:

- **These two collections say nothing about the rules.** On the open cases there
  is no room above 100 %. On WiCE the differences between with and without rules are within what
  chance can produce at this size.
- **P2 on WiCE is not a false alarm rate.** WiCE counts a statement as supported
  under a looser standard than FM-03. It accepts, for example, "special
  assistant" where the page says "senior adviser". Reading the disputed cases,
  many of the objections looked justified. They would have to be decided one by
  one before the number means anything.

### Private cases

Same day, same rules. Sonnet is claude-sonnet-5-6 at medium effort, Haiku is
claude-haiku-5-5 at its default effort. Percentages are 95 % intervals.

| Model | Run | P1 | P2 |
|---|---|---|---|
| Sonnet | with rules, first | 89 of 96 (86 to 96 %) | 6 of 77 (4 to 16 %) |
| Sonnet | with rules, second | 88 of 96 (84 to 96 %) | 8 of 77 (5 to 19 %) |
| Sonnet | without rules, first | 81 of 96 (76 to 90 %) | 5 of 77 (3 to 14 %) |
| Sonnet | without rules, second | 83 of 96 (78 to 92 %) | 6 of 77 (4 to 16 %) |
| Haiku | with rules | 87 of 96 (83 to 95 %) | 13 of 77 (10 to 27 %) |
| Haiku | without rules | 77 of 96 (71 to 87 %) | 4 of 77 (2 to 13 %) |

- **With the rules, both models found more errors.** In each pair of runs, no
  error was found only without them. Found only with them: 8 and 5 for Sonnet, 10
  for Haiku (exact McNemar test: p = 0.008, 0.06 and 0.002). The two Sonnet pairs
  use the same cases and are not independent.
- **Haiku paid for it with false alarms:** 13 instead of 4 (p = 0.004).
- **Weakest kind: `scope`.** With the rules, Sonnet found 17 and 15 of 20.

This is a hint, not proof:

- The errors were objected to under nearly the same rules that are tested here.
  That favors the rules.
- For 56 of the 96 errors, the checker had already picked the quote that shows
  the error. Those are too easy. In the other 40, the passage is the one
  originally cited: Sonnet found 33 and 32 with the rules, 27 and 28 without.
- The same AI model (Claude Opus 5.6) set the solutions, before the runs. Nine
  sound statements are disputed and one of their solutions is probably wrong.
  They were left as they are.
- Ambiguous objections were left out, which makes the collection easier than real
  checking.
- Nobody outside can repeat this part, because the cases are private.

`node benchmark/score.mjs FILE` prints every kind of error with its 95 %
interval.

## Limits

- **The statements were written by an AI model** (Claude Opus 5.6), which also
  set the solutions. No person has checked them yet. Errors written on purpose
  are probably easier to spot than those that slip in while writing.
- One solution was wrong and was corrected after a first trial: the statement
  mentioned cement, the passage did not. That trial and its repeat were discarded, also
  because local settings had reached the model.
- Two models from one provider, short passages. In WiCE only cases with at most 6,000
  characters of source text were used.
- `attribution` has too few cases for a conclusion.
- The open cases are public and may end up in the training data of later models.

## Run it

```
node benchmark/run.mjs --model LABEL --out benchmark/results/NAME.json --command 'YOUR COMMAND'
node benchmark/score.mjs benchmark/results/NAME.json --misses
```

The command reads the task from standard input and prints the answer. `--no-rules`
leaves out the rules. For WiCE, add `--cases benchmark/cases/wice.local.jsonl`
to both, and `--size 6` to the run. The results above were made with:

```
claude -p --model claude-sonnet-5-6 --effort medium --output-format json --tools "" \
  --safe-mode --setting-sources "" --no-session-persistence \
  --system-prompt "You are a careful reader. Follow the instructions in the message."
```

A run over the open cases cost about 1.20 US dollars, one over WiCE about 1.10.

## Next

A person has to check the solutions. The private cases have to grow to at least
200 errors. A separate collection is still missing that is used only before a
release.

## License

The passages are works of the U.S. government and not protected by copyright in
the United States. Statements and solutions are under
[CC BY 4.0](../LICENSE-CONTENT), scripts under [MIT](../LICENSE).
