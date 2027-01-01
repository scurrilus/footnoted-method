# Benchmark, part P: checking

Does a reader who applies the rules notice when a statement says more than its
passage? And how often does that reader object to a sound statement?

**Status: first version. The open cases are too easy.** A current model finds
every error in them, with or without the rules. They can reveal a step
backwards, but they cannot show an improvement. On a private collection of errors
that really happened, models found more with the rules. Almost all of that
advantage lies in borderline cases, so it is a hint and no proof.

Harder collections now exist, made by the [forge](forge/README.md): 1,328 cases
with a unanimous solution and 571 cases the judges disagreed on. No reader has
been tested on them yet.

## What is measured

| | Meaning |
|---|---|
| P1 | share of faulty statements that are objected to, for each kind of error |
| P2 | share of sound statements that are objected to (false alarms) |

An objection is any verdict other than `fully`. P1 alone means little: whoever
objects to everything reaches 100 %. There is no overall score.

For the open cases, `score.mjs` also counts **pairs solved**: the sound
statement of a passage is accepted and every faulty one is objected to. Whoever
objects to everything solves no pair. The figure adds nothing that P1 and P2 do
not contain, but it cannot be raised by objecting more often.

With two result files, `score.mjs` compares them case by case. It counts the
faulty and the sound statements that only one run objected to and gives the
exact McNemar test for each. It also gives Cohen's kappa for the decisions.
`--verdicts` shows how often each kind of error was judged `fully`, `partly` or
`not`.

The reader is given the "Rule" sections of FM-03, FM-04 and FM-07 as they stand
in [`method/`](../method/README.md), so changing a rule changes the test. The
task is in [`prompt.md`](prompt.md). [`guideline.md`](guideline.md) spells out
the standard with 25 borderline cases. People who annotate cases use it. No
person has applied it yet.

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

**Private cases** (173 cases): 99 statements that say more than their passage and
74 that it supports, taken from checks of the German archive Footnoted.
Statements are in German, passages in several languages. The passages are other
people's text, so only the results are published here.

**Cases made by the forge** (1,328 cases, 1 January 2027): claude-sonnet-5-6 and
gpt-5.4-mini wrote 130 texts on 45 topics, in English and German, from stored
pages of U.S. government sites, Wikipedia, the European Commission and Destatis.
Every sentence with its quote became a candidate, 1,369 in all. gpt-5.6-terra,
claude-opus-5-6 and claude-haiku-5-5 judged each one blind, with the
[guideline](guideline.md). Only unanimous verdicts decide a case. A generator
then wrote two subtle variants of each sound statement. Variants that every judge
saw as errors and that gpt-5.6-luna, reading without rules, accepted were kept as
planted errors. 30 % of each collection is sealed: it is committed encrypted
(`*-holdout.sealed.json`) next to the hash of its plain text. It is read once,
for the main analysis before version 1.0, and published unencrypted after that.

| File | License | Public cases | Errors, natural | Errors, planted | Sound | Sealed | Borderline |
|---|---|---|---|---|---|---|---|
| `natural-gov-1` | public domain (U.S.) | 200 | 35 | 38 | 127 | 88 | 121 |
| `natural-wiki-1` | CC BY-SA 4.0 | 635 | 111 | 112 | 412 | 284 | 396 |
| `natural-ccby-1` | CC BY 4.0, dl-de/by-2-0 | 86 | 8 | 19 | 59 | 35 | 54 |

- **Natural errors are rare and mostly additions.** Of 1,369 sentences, 232 were
  objected to by all three judges (17 %). In 181 of them, a detail was added that
  the quote does not give. This matches the pilot, where 12.8 % of sentences were
  objected to.
- **Both writers made such errors:** claude-sonnet-5-6 in 140 of its 720
  sentences, gpt-5.4-mini in 92 of 649. This compares two models on one run of
  texts each, not the two providers.
- **The judges disagreed on 294 of the 1,369 sentences** (21 %). Pairs of judges
  made the same decision in 1,181 to 1,199 cases. gpt-5.6-terra objected most
  often (418), claude-opus-5-6 least (332).
- **Planted errors were easy for the screening reader.** Of 1,292 variants that
  every judge saw as errors, gpt-5.6-luna without rules accepted 253 (20 %). Only
  those are in the files.
- The files with `-borderline` hold the cases the judges disagreed on, without a
  solution. People decide them, see [annotations/](annotations/README.md).

Limits: every solution was set by models, and people have not checked any of
them yet. The screening reader chose the planted errors, so results on them
favour readers that differ from it; gpt-5.6-luna is never tested on them. The
judges are not tested as readers on any of these files. Costs were 34.76 US
dollars for the run and 2.70 for a trial before it.

**A case must show who or what it is about.** If the passage says "he" or "it"
and the excerpt does not name the person or thing, a note next to the case does.
The note explains the reference and is not evidence. Without it, a reader objects
to the excerpt and not to the statement.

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
claude-haiku-5-5 at its default effort. Percentages are 95 % intervals. "P1,
confirmed" counts only the 80 errors that ChatGPT also objected to, see below.

| Model | Run | P1 | P1, confirmed | P2 |
|---|---|---|---|---|
| Sonnet | with rules, first | 94 of 99 (89 to 98 %) | 79 of 80 | 0 of 74 (0 to 5 %) |
| Sonnet | with rules, second | 95 of 99 (90 to 98 %) | 79 of 80 | 1 of 74 (0 to 7 %) |
| Sonnet | without rules, first | 88 of 99 (81 to 94 %) | 78 of 80 | 0 of 74 (0 to 5 %) |
| Sonnet | without rules, second | 86 of 99 (79 to 92 %) | 77 of 80 | 0 of 74 (0 to 5 %) |
| Haiku | with rules | 94 of 99 (89 to 98 %) | 80 of 80 | 9 of 74 (7 to 22 %) |
| Haiku | without rules | 80 of 99 (72 to 87 %) | 75 of 80 | 1 of 74 (0 to 7 %) |

- **With the rules, both models found more errors.** In each pair of runs, no
  error was found only without them. Found only with them: 6 and 9 for Sonnet, 14
  for Haiku (exact McNemar test: p = 0.03, 0.004 and below 0.001). The two Sonnet
  pairs use the same cases and are not independent.
- **On the confirmed errors the advantage is within chance:** 1, 2 and 5 errors
  found only with the rules (p = 1, 0.5 and 0.06). The rules make a difference
  where "later" becomes "soon" or "appear to be" becomes "are". Whether that
  counts as an error depends on how strictly one reads.
- **Haiku paid for the rules with false alarms:** 9 instead of 1 (p = 0.008).
- **Weakest kind: `scope`.** With the rules, Sonnet found 18 and 19 of 20,
  without them 14 and 14.

**Second opinion.** So far one provider's models had selected, solved and judged
the cases. ChatGPT (version 5.6 Terra at medium effort, as shown in the app)
therefore judged all 173 cases without seeing the solutions or the rules. It
agreed with 149 solutions (Cohen's kappa 0.73): 70 of the 71 then counted as
sound and 79 of the 102 then counted as errors. In 23 of the 24 disagreements it
was the more lenient one. It judged once, in four packages of 43 or 44 cases, so
this is no comparison between models.

**Solutions changed after the first runs.** An AI model (Claude Opus 5.6) had set
all solutions. The maintainer then decided 20 disputed cases, following the
model's suggestions. Eleven solutions changed: seven sound statements became
errors, four errors became sound. In 16 cases the missing reference was added,
and all runs were repeated after that. The last five changes came after the
repeat. With the original solutions (96 errors, 77 sound), the same runs give:

| Model | P1 with rules | P1 without | P2 with rules | P2 without |
|---|---|---|---|---|
| Sonnet | 88 and 89 | 84 and 83 | 6 and 7 | 4 and 3 |
| Haiku | 89 | 77 | 14 | 4 |

This is a hint, not proof:

- Solutions were changed where a model had disagreed with them. That lowers P2 by
  itself, so the P2 figures in the first table are too favorable.
- The errors were objected to under nearly the same rules that are tested here.
  That favors the rules.
- The confirmed errors are easier than the rest, because a model without the
  rules found them. They leave little room for the rules to show an effect.
- For 56 of the 99 errors, the checker had already picked the quote that shows
  the error. Those are too easy. In the other 43, the passage is the one
  originally cited: Sonnet found 38 and 39 with the rules, 32 and 31 without.
- The cases were still selected by an AI model of the same provider. Errors it
  never noticed are missing.
- Ambiguous objections were left out, which makes the collection easier than real
  checking.
- Nobody outside can repeat this part, because the cases are private.

`node benchmark/score.mjs FILE` prints every kind of error with its 95 %
interval.

## Limits

- **The open statements were written by an AI model** (Claude Opus 5.6), which
  also set the solutions. No person has checked them yet. Errors written on purpose
  are probably easier to spot than those that slip in while writing.
- One solution was wrong and was corrected after a first trial: the statement
  mentioned cement, the passage did not. That trial and its repeat were discarded, also
  because local settings had reached the model.
- The rules were tested with two models from one provider, on short passages. In WiCE only cases with at most 6,000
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

Models of other providers can be run with
[`readers/chat.mjs`](readers/chat.mjs). It works with any API that follows the
OpenAI chat completions format, for example OpenAI, Gemini, OpenRouter, Vercel
AI Gateway or a local Ollama:

```
node benchmark/run.mjs --model 'MODEL EFFORT' --out NAME.json \
  --command 'node /FULL/PATH/benchmark/readers/chat.mjs --model MODEL --effort EFFORT \
    --base-url URL --key-env NAME_OF_KEY_VARIABLE --price-in 1.25 --price-out 10'
```

The path must be absolute, because the command runs in a temporary folder.

`--batch` sends each request through the OpenAI Batch API as a batch of one and
waits for it. Batch requests cost about half and have limits of their own, but a
call takes minutes to hours. Give the Batch prices of the price list. An account
on a low usage tier allows only a few requests per minute and per day, so run
such a provider with `--parallel 1`.
Prices are US dollars per million tokens, taken from the provider's price list
on the day of the run. Without them the cost is recorded as unknown. This reader
has not yet been used for a published result.

If more than 2 % of the cases stay unanswered, or every call of the command
fails, the run is written to `NAME.incomplete.json` and must not be used.
`--max-unanswered` changes the share. The first batch runs alone. If it gets no
answer at all, no further batch is started. A run records the command, the commit and whether the
rules or scripts had uncommitted changes. Runs before version 0.2 lack these
fields.

## Next

What has to happen before version 1.0, and what counts as success, is fixed in
[preregistration-1.0.md](preregistration-1.0.md):

- People judge a sample of 175 cases, drawn on 1 January 2027, see
  [annotations/](annotations/README.md). That checks the solutions and the judges.
  Private cases and the pilot's sentences are still to be added.
- Readers of at least two providers, none of them a judge of the forge, are run
  on the new files, with and without rules. The main analysis uses the sealed
  part.
- The private cases have to grow to at least 200 errors, and the new ones should
  not be selected by the provider whose models are tested.

## License

The passages of the open cases and of `natural-gov-1` are works of the U.S.
government and not protected by copyright in the United States. Passages from
Wikipedia in `natural-wiki-1` are under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), so that file as
a whole is under CC BY-SA 4.0. Passages in `natural-ccby-1` are under CC BY 4.0
(European Commission) or the Datenlizenz Deutschland, Namensnennung, 2.0
(Destatis). Every case names its source address and license. Other statements
and solutions are under [CC BY 4.0](../LICENSE-CONTENT), scripts under
[MIT](../LICENSE).
