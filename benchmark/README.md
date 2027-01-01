# Benchmark, part P: checking

Does a reader who applies the rules notice when a statement says more than its
passage? And how often does that reader object to a sound statement?

**Status: first version. The open cases are too easy.** A current model finds
every error in them, with or without the rules. They can reveal a step
backwards, but they cannot show an improvement. On a private collection of errors
that really happened, models found more with the rules. Almost all of that
advantage lies in borderline cases, so it is a hint and no proof.

Harder collections now exist, made by the [forge](forge/README.md): 1,328 cases
with a unanimous solution and 571 cases the judges disagreed on. Three readers
ran on their public part, with and without rules. With the rules, all three
objected to more planted errors. On natural errors, only one of them objected to
more. All three objected to more sound statements. See the
[baseline](#baseline-on-the-public-cases). People have not checked the solutions
yet, and the sealed part has not been read.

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
`not`. `--by FIELD` splits all figures by a field of the cases, such as
`origin`. `--meta FILE` adds fields kept outside the case file, such as the
writer of each statement in the forge's `*.meta.jsonl` files.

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

**Cases made by the forge** (1,328 cases and 571 without a solution): see
[Harder cases](#harder-cases-made-by-the-forge) below.

**A case must show who or what it is about.** If the passage says "he" or "it"
and the excerpt does not name the person or thing, a note next to the case does.
The note explains the reference and is not evidence. Without it, a reader objects
to the excerpt and not to the statement.

## Harder cases, made by the forge

The open cases are too easy to show whether the rules help. Their errors were
written on purpose, and errors that happen while writing are probably harder to
spot. The real errors of the archive are private. So on 31 December 2026 and 1
January 2027, a new set of cases was made with the [forge](forge/README.md).

### How the cases were made

1. **Sources that may be published.** 102 pages of U.S. government sites,
   Wikipedia in English and German, the European Commission and Destatis were
   stored.
2. **Texts written by models.** claude-sonnet-5-6 and gpt-5.4-mini answered 65
   questions on 45 topics, one text each, 130 texts in all. Every sentence had to
   quote the page it relies on.
3. **One candidate per sentence.** Each sentence with its quote became a
   candidate case: 1,369 in all.
4. **Three judges, blind.** gpt-5.6-terra, claude-opus-5-6 and claude-haiku-5-5
   judged every candidate with the [guideline](guideline.md). They saw only what
   a reader sees. A case got a solution only if all three agreed. The 294 cases
   they disagreed on went into files for people.
5. **Planted errors.** A model wrote two subtle variants of each sound
   statement. 1,292 variants were errors by every judge. A reader without rules,
   gpt-5.6-luna, accepted 253 of them. Only those 253 were kept, because the
   others are too easy.
6. **A sealed part.** 30 % of each collection is sealed. It is committed
   encrypted, next to a hash of its plain text, before any reader is tested on
   it. It is read once, for the main analysis before version 1.0, and then
   published, so that anyone can check it against the hash.

| File | License | Public cases | Errors, natural | Errors, planted | Sound | Sealed | Borderline |
|---|---|---|---|---|---|---|---|
| `natural-gov-1` | public domain (U.S.) | 200 | 35 | 38 | 127 | 88 | 121 |
| `natural-wiki-1` | CC BY-SA 4.0 | 635 | 111 | 112 | 412 | 284 | 396 |
| `natural-ccby-1` | CC BY 4.0, dl-de/by-2-0 | 86 | 8 | 19 | 59 | 35 | 54 |

The run cost 34.76 US dollars, and a trial before it 2.70.

### What the run found

- **About one sentence in six says more than its quote.** All three judges
  objected to 232 of 1,369 sentences (17 %). In the pilot, 12.8 % of sentences
  were objected to. claude-sonnet-5-6 wrote 140 such sentences of 720,
  gpt-5.4-mini 92 of 649.
- **Most of these errors add something.** The judges named an added detail as
  the main problem in 181 of the 232. Counted with word lists, and so only
  roughly, errors contain far more often than sound sentences:
  - a number or year that is not in the quote (13 % against 3 %),
  - a detail taken from the text around the quote (14 % against 4 %),
  - a rank such as "largest" or "first" (12 % against 2 %),
  - a cause or purpose (12 % against 5 %),
  - a remark about the evidence, such as "commonly cited" or "an estimate"
    (10 % against 2 %),
  - a small word about time, such as "later", "still" or "already" (12 % against
    6 %).
- **The standard is not sharp in one case in five.** The judges disagreed on 294
  sentences (21 %). gpt-5.6-terra was the only one to object in 74 of them,
  claude-opus-5-6 the only one to accept in 59. Many disputes are about small
  additions that many readers would call knowledge: that Saint-Pierre is an
  island, or that a layer of rock marks the end of the Cretaceous.
- **Planted errors are mostly easy.** A reader without rules found 80 % of them.

### What the errors and disputes suggest

These are proposals, drawn from the 232 errors and the 294 disputes, and from 55
cases read one by one. On 1 January 2027, after the baseline below, proposals 4 to 6
went into FM-03, FM-04 and FM-07. They have not been measured yet. Proposals 1
to 3 would make a reader stricter. They wait until people have judged the
disputed cases, see the baseline below.

1. **Small words add claims.** "Later", "still", "already", "from here on" and
   "historically" turned into a time or a scope the quote does not give. The
   table of shifts in FM-03 could list them.
2. **A link between two facts is a claim.** "Because", "so that" or "reflects"
   join two things the quote states separately. The source has to make the link
   itself.
3. **A remark about the evidence is a claim about sources.** "Commonly cited",
   "an estimate", "well documented" or "no source gives" need a source that says
   so, or a mark as the text's own conclusion. claude-sonnet-5-6 wrote 39 such
   sentences, gpt-5.4-mini 27.
4. **The quote has to carry the whole sentence.** In 14 % of the errors, the
   missing part stood right next to the quote in the source. Quoting both parts,
   or splitting the sentence, would have avoided it.
5. **A number check while writing.** The FM-07 check of `footnoted check` finds a
   number or year that is not in the quote. In the open cases it flagged 3 of 221
   sound statements.
6. **Quotes from tables and unclear references.** A quote from a table needs its
   column headers. 34 cases went to the borderline files because a judge could
   not tell who or what a sentence was about.

**Open question: where does knowledge end?** Many disputes turn on small
additions that some readers call knowledge and others call a new claim: that
Saint-Pierre is an island, that a layer of rock marks the end of the Cretaceous,
what a megathrust is. The guideline allows what follows from the meaning of words
("Osaka" → "Japanese") and forbids own knowledge. Where the line runs between the
two is not decided. People will judge such cases in the annotation, and the line
will be drawn from what they decide.

### What this run does not show

- **Clean text in every case.** In 75 of 1,315 Wikipedia cases (39 public, 27 borderline, 9 sealed), the context
  before the passage contains wiki markup, such as `{{efn|…}}` or `"wt":`; in 2
  borderline or sealed cases, so does the passage. The markup leaked from HTML
  attributes while the pages were turned into text. Readers and judges saw it.
  The cause is fixed in `tool/quote.mjs` for later runs. The case files stay as
  they are, because results and the holdout hashes depend on them. The crowd
  page shows these contexts cleaned, or not at all.

- **Whether the rules help.** The run built a harder test. It did not improve
  the method. For the first readers on these cases, see the baseline below.
- **Whether the solutions are right.** Models set every solution. People have not
  checked one yet. Until they do, models judge models.
- **How two providers compare.** Each writer wrote one text per question. The
  difference between them is about one run of two models.

### Baseline on the public cases

1 January 2027, rules as before the six proposals. Three readers, each with and
without rules, on the 921 public cases: claude-sonnet-5-6, gpt-5.5 and
gpt-5.4-mini, all at medium effort. 11.24 US dollars. The result files are
`results/0.2-natural-*`. Counts are pooled over the three files.

Natural errors (149 faulty, 586 sound statements):

| Reader | P1 with rules | P1 without | P2 with rules | P2 without | Faulty only with / only without, p | Sound only with / only without, p |
|---|---|---|---|---|---|---|
| claude-sonnet-5-6 | 146/149 (98.0 %) | 128/149 (85.9 %) | 27/586 (4.6 %) | 6/586 (1.0 %) | 18 / 0, p < 0.001 | 21 / 0, p < 0.001 |
| gpt-5.5 | 147/149 (98.7 %) | 144/149 (96.6 %) | 57/586 (9.7 %) | 28/586 (4.8 %) | 4 / 1, p = 0.375 | 37 / 8, p < 0.001 |
| gpt-5.4-mini | 101/149 (67.8 %) | 95/149 (63.8 %) | 19/586 (3.2 %) | 6/586 (1.0 %) | 21 / 15, p = 0.405 | 15 / 2, p = 0.002 |

Planted errors (165): with rules, all three objected to more. claude-sonnet-5-6
went from 80.6 % to 97.0 %, gpt-5.5 from 86.7 % to 98.8 %, gpt-5.4-mini from
42.4 % to 55.2 % (each p < 0.001).

- On natural errors, only claude-sonnet-5-6 objected to more with rules. For the
  other two, the gain can be chance.
- With rules, all three objected to more sound statements. The preregistered
  criterion allows P2 to rise by 3 points at most. On the public cases, P2 rose
  by 3.6 points for claude-sonnet-5-6 and 4.9 for gpt-5.5.
- Of the 59 sound statements that claude-sonnet-5-6 or gpt-5.5 objected to only
  with rules, several look like real breaches of the rules when read: an
  unmarked difference of two figures, an added "because", "the first patient"
  for "their first patient". The rules may be stricter than the solutions. Only
  people can settle that. No person has checked the solutions yet.
- The sealed holdouts have not been read.

### After the rule change

1 January 2027, the same readers with the rules after proposals 4 to 6
(instructions `586fafca6839`), with rules only. 5.90 US dollars. The result files
are `results/0.2-natural-*-rules-586faf.json`. They are compared with the runs
with the old rules (`b6ba8de6d1dd`) and without rules.

Natural errors (149 faulty, 586 sound statements):

| Reader | P1 old rules | P1 new rules | P2 old rules | P2 new rules | New against old: faulty only new / only old, p | sound only new / only old, p |
|---|---|---|---|---|---|---|
| claude-sonnet-5-6 | 146/149 (98.0 %) | 145/149 (97.3 %) | 27/586 (4.6 %) | 25/586 (4.3 %) | 0 / 1, p = 1.0 | 10 / 12, p = 0.83 |
| gpt-5.5 | 147/149 (98.7 %) | 145/149 (97.3 %) | 57/586 (9.7 %) | 66/586 (11.3 %) | 2 / 4, p = 0.69 | 21 / 12, p = 0.16 |
| gpt-5.4-mini | 101/149 (67.8 %) | 101/149 (67.8 %) | 19/586 (3.2 %) | 19/586 (3.2 %) | 14 / 14, p = 1.0 | 9 / 9, p = 1.0 |

- For no reader did the new rules change P1 or P2 by more than chance can
  explain, on natural or on planted errors.
- That was to be expected in part: proposals 5 and 6 are about writing, and 4
  about what is quoted.
- Two runs of the same reader also differ by chance. gpt-5.4-mini changed its
  verdict on 28 natural errors between old and new rules, 14 in each direction.
  No run was repeated with the same rules, so this noise was not measured
  apart.
- On the natural cases, with the new rules against no rules, P2 rose by 3.3 points for
  claude-sonnet-5-6, 6.5 for gpt-5.5 and 2.2 for gpt-5.4-mini. The preregistered
  criterion allows 3 points. On the public cases, it is met for one reader of
  three. The criterion applies to the holdouts; the public cases are only its
  secondary analysis.

### What comes next

Done on 1 January 2027: proposals drawn from the errors and disputes, the
baseline with three readers, three of the proposals in the rules, and the same
readers again. What is left:

1. Have people judge the samples `1.0-a` (175 cases) and `1.0-b` (55 sound
   statements that readers objected to only with rules). That shows whether the
   judges' standard holds, and whether the rules or the solutions are right where
   they differ. See [annotations/](annotations/README.md).
2. Decide proposals 1 to 3 and the line between knowledge and a new claim from
   what people decide.
3. Read the sealed part once, for the preregistered main analysis.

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

- People judge two samples, drawn on 1 January 2027: `1.0-a` with 175 cases and
  `1.0-b` with 55. See [annotations/](annotations/README.md). That checks the
  solutions and the judges. Private cases and the pilot's sentences are still to
  be added, as `1.0-c`. Nobody has annotated yet.
- Readers of two providers, none of them a judge of the forge, have run on the
  public part of the new files, with and without rules. The main analysis on the
  sealed part has not run.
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
