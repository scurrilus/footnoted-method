# Preregistration for version 1.0

This file fixes what will be measured before version 1.0, how, and what counts as
success, before any of it is run. It is merged before the first paid run. After
that it only changes in the section "Changes", with date and reason. Results are
published whatever they show.

Written 31 December 2026, before any of the runs below.

## What is open

The website names four gaps. This file covers three of them:

| Gap | Part below |
|---|---|
| People as the standard | A |
| Harder tests | B and C |
| Use by others | not measured here, see [method/field-reports/](../method/field-reports/README.md) |
| A tool | not measured here, see [tool/README.md](../tool/README.md) |

## A. People as the standard

**Question.** Do people judge cases the way the solutions and the model judges
do?

**Sample.** 240 cases, drawn with [sample.mjs](sample.mjs) and seed 1, in the
strata listed in [annotations/README.md](annotations/README.md). If a stratum has
fewer cases, all of them are taken and the shortfall is reported.

**People.** Two annotators judge every case alone, with
[guideline.md](guideline.md). A third adjudicates their disagreements. None of
them has worked on the cases, the rules or this repository. Who they are is
reported as far as they agree.

**Measures.** Computed with [agreement.mjs](agreement.mjs). Only "objection or
not" counts, as in the benchmark.

1. Agreement between the two annotators: share and Cohen's kappa.
2. For each case file: the share of solutions that the people's verdict
   contradicts, with a 95 % interval.
3. For each model judge: kappa against the people's verdict, and the share of
   errors and of sound statements it objects to.

**Criterion.** A model judge counts as confirmed by people if both hold:

- its kappa against the people's verdict is at least the kappa between the two
  annotators minus 0.05, and
- it objects to at most 10 % of the statements that people judge sound.

**Judges that are compared.** The benchmark reader of the published results
(claude-sonnet-5-6, medium effort, with rules), each judge of the forge panel,
and the panel's unanimous verdict. On the pilot's sentences, also the pilot's
judge (Claude Opus 5.6).

**What follows.**

- If no judge meets the criterion, the website and the pilot say so next to their
  figures. Part C then uses the panel, and its results are reported as not
  confirmed by people.
- If people contradict more than 10 % of the solutions of a case file, the
  results on that file are reported with that share next to them.
- If the annotators agree on fewer than 80 % of the cases, the guideline is not
  precise enough. That is reported as a result. The guideline is changed only
  after the people's verdict has been fixed, and the change is listed below.

## B. Harder cases

**Cases.** Made with the [forge](forge/README.md): natural cases from openly
licensed pages, and planted variants that a reader without rules missed. Each
collection gets a sealed holdout of 30 %. Before the runs below, its hash is
committed. The goal is at least 200 errors and 150 sound statements in the
natural cases, and 100 planted errors. If they are not reached, the counts that
were reached are reported.

**Who made them.** The judges of the panel come from at least two providers.
None of them is tested as a reader on the collection it judged. The screening
reader is tested on no planted case.

**Readers.** At least three models of at least two providers, each with and
without rules. Each run uses the published task in [prompt.md](prompt.md) and
batches of 20.

**Main analysis: the holdout.** For each model, with against without rules:

- P1, the share of errors objected to, and P2, the share of sound statements
  objected to, with 95 % intervals.
- The errors and the sound statements that only one of the two runs objected to,
  with the exact McNemar test.

**Criterion.** The rules count as helping on harder cases if, for the majority
of models, P1 is higher with rules (McNemar p below 0.05) and P2 rises by at most
3 points. Otherwise the result is that the rules showed no advantage on these
cases.

**Secondary.** The same on the public part. P1 and P2 for each kind of error, for
natural and planted cases apart, and against the people's verdict of part A
where a case has one.

## C. Pilot 2: a second check against writers who check their own text

**Question.** Does a check by a separate run find more than the writer checking
its own text with the same rules and the same effort?

**Texts.** 40 topics with one question each. Writers of two providers write one
text each per topic, so 80 texts. They get stored pages from the forge's
allowlist, as in the forge, so that pages and texts can be published.

**Arms.**

| Arm | What happens |
|---|---|
| 0 | no check |
| S | the writer gets its own task, pages and text back and checks its sentences with the "Rule" sections of FM-03, FM-04 and FM-07, then corrects them |
| F | a separate run checks, as [FM-15](../method/FM-15.md) describes: only sentence, quote, text before the quote and source |
| F× | as F, with a checker of the other provider |

In S, F and F× a sentence is corrected at most twice and removed if it still
fails. S and F get the same limit on output tokens. A command call cannot keep a
conversation open, so S gives the writer's full task and answer back in one call.
That is the nearest a stateless call comes to the same run.

**Judge.** The judge confirmed in part A. If there is none, the panel. The judge
sees each sentence with every stored page of its text and does not know the arm.

**Main value.** As in the [pilot](pilot.md): the share of sentences objected to,
where any page of the text may cover the sentence. Averaged over topics. 95 %
intervals from 10,000 bootstrap samples over topics, seed 1.

**Criterion.** Fixed now, before a trial:

- F has at least 3 points fewer objections than S, with an interval that excludes
  zero, and
- F answers at most 5 points fewer questions than S.

If this is not met, the result is that a second check did no better than
the writer's own check.

**Secondary.**

- F against 0 (the first pilot's question), and F× against F.
- **Substance.** A person classifies 60 changes drawn at random from F and S: a
  correction of content, a side detail removed, an error added, or no change in
  meaning. The share of each is reported for both arms. This addresses the first
  pilot's limit that many corrections only removed a side detail.
- Tokens and cost per text, words per text, questions answered.

**Trial.** First 5 topics in all arms. The trial checks that the scripts work. Its
texts are not part of the main analysis.

**Not built yet.** The scripts for arms S, F× and the judge of part C do not exist
yet. They follow this file. They may not change what it fixes.

## Order and budget

1. This file is merged.
2. The forge makes the cases (part B), first with 10 texts as a trial.
3. Annotation (part A) and the runs of part B can then run at the same time.
4. Part C starts when part A has named a judge or has shown that none meets the
   criterion.

Every paid run is started only after the maintainer has approved it and its
budget. Commands, models, versions and prices go into the pull request.

## Changes

**31 December 2026, part B, how the cases were made.** These are choices this file
left open, and two deviations. None of them changes a criterion.

- **Trial.** Before the full run, a trial with 10 texts on five topics checked
  that the forge works. Its cases are not used. It found two faults, which were
  fixed before the full run: quotes that end a sentence early were counted as not
  word for word, and writers mentioned the pages inside their sentences.
- **Panel.** gpt-5.6-terra (through the OpenAI Batch API), claude-opus-5-6 and
  claude-haiku-5-5, all at medium effort. Two providers, as required.
- **Writers.** claude-sonnet-5-6 and gpt-5.4-mini, medium effort. One text each
  per question: 45 topics (25 in English, 20 in German), 65 questions, 130 texts.
- **Sources.** U.S. government sites, Wikipedia in English and German, the
  European Commission and Destatis. The maintainer decided to include Wikipedia.
  Cases are frozen in one file per license.
- **Planted variants.** Two per sound natural statement, written by
  claude-sonnet-5-6. Screening reader: gpt-5.6-luna at low effort, through the
  Batch API.
- **Readers excluded from part B.** gpt-5.6-terra, claude-opus-5-6 and
  claude-haiku-5-5 judged every collection, so none of them is tested as a reader.
  gpt-5.6-luna screened the planted variants, so it is tested on no planted case.
- **Deviation: restart.** The panel of the natural cases was stopped after two
  calls and started again, after a fault was found: the panel saved its
  judgements only at the end of a step. Two calls (0.03 US dollars) were lost. No
  judgement was changed.
- **Deviation: screening batches.** The screening reader got 60 cases per call
  instead of the 20 of a benchmark run. Through the Batch API, each call waited
  about nine minutes in the queue, so batches of 20 would have taken hours. A
  first start with 20 per call was stopped after 9 calls; its answers were not
  kept.
- **Outcome of the forge.** 1,328 cases with a solution: 232 natural errors, 253
  planted errors and 843 sound statements, in three files by license. 571 cases
  went to the borderline files. The targets of at least 200 natural errors, 150
  sound statements and 100 planted errors are met for the three files together,
  not for each file. Two variants got no answer from the screening reader and
  are left out.
- **Deviation: the sample of part A.** `1.0-a` has 175 cases instead of 240.
  Only 25 WiCE cases fit the stratum. The private cases and the pilot's sentences
  are not on the machine that drew the sample; they follow as `1.0-b`. Of the 80
  forge cases, 50 are borderline and 30 have a solution, so that the solutions
  can be checked as well.
- **Publication of the holdouts.** Added on 1 January 2027, before any reader
  was tested. The sealed files are committed encrypted
  (`*-holdout.sealed.json`, AES-256-GCM, see `benchmark/seal.mjs`); only the
  maintainer holds the key. They are read once, for the main analysis of part B.
  After that analysis and before version 1.0 is released, they are published
  unencrypted, so that anyone can check them against the hashes committed on
  1 January 2027 and repeat the analysis. The next version gets a new holdout.
- **Deviation: borderline cases.** This file did not say what happens to cases
  the judges disagree on. They are published without a solution in a file of
  their own, so that people can decide them. They are not part of the benchmark
  until then.

**1 January 2027, part B, baseline and rule change.** The baseline ran on the
public part only: claude-sonnet-5-6, gpt-5.5 and gpt-5.4-mini, with and without
rules (`results/0.2-natural-*`). After it, three of six proposals drawn from the
forge's errors went into the "Rule" sections of FM-03, FM-04 and FM-07: the quote
carries the whole sentence, numbers are compared while writing, and a quote from
a table keeps its headers. The other three would make a reader stricter; they
wait for the annotation. The holdouts have not been read. This file does not
say which version of the rules the main analysis uses. Before the holdouts are
unsealed, the commit of the rules used is added here.

**1 January 2027, part A, a second sample.** `1.0-b` holds the 55 sound
statements of the public forge cases that claude-sonnet-5-6 or gpt-5.5 objected
to only with rules. It was drawn after the baseline, to see whether the rules or
the solutions are right there. It is not random and is reported apart from
`1.0-a`. The private cases and the pilot's sentences, planned as `1.0-b`, become
`1.0-c`.

**1 January 2027, part C, the scripts.** The scripts for arms S, F and FX, the
judge and the analysis are in [pilot2/](pilot2/README.md). No model has run them.
They settle points this file left open:

- In S, the writer may take another quote from the same pages when it corrects a
  sentence. In F and FX, the quote stays, because the checker sees no other page.
- A text takes at most three check calls: a check, and a check after each of at
  most two corrections. A sentence the checker does not answer stays and is
  counted as unchecked.
- The judge sees all stored pages of a topic. Each sentence is judged once by its
  wording, whatever arm it comes from. Each version of a text is shown under a
  hash, and the judge decides whether its covered sentences answer the question.
- Only texts that every arm has are scored.
- The limit on output tokens is set in the commands and written into the pull
  request.

**1 January 2027, part A, the crowd for `1.0-b`.** Nobody has annotated yet.
`1.0-b` is also judged by a crowd, on the page `/annotate/` of the website.
`1.0-a` keeps the design above. What is fixed now, before anyone takes part:

- **Packages.** `annotations/1.0-b-crowd.json`, drawn with
  `crowd.mjs packages` and seed 1: 21 packages, each with 8 cases of `1.0-b` and
  4 control cases. Every case of `1.0-b` is in 3 or 4 packages. The controls are
  the 68 forge cases of `1.0-a` with a solution, each used once or twice. The
  page gives a person the package with the fewest issues so far, as GitHub's
  search counts them, or a random package if the search does not answer.
- **People.** Anyone with a GitHub account. They read a short summary of the
  guideline and judge two invented practice cases with feedback. They send their
  verdicts as a GitHub issue, which the page opens only when every case of the
  package is answered.
- **What counts.** The first submission of each account. A submission whose
  median time per case is under 5 seconds does not count. Controls are not used
  to exclude anyone.
- **Analysis.** `crowd.mjs analyze`: Krippendorff's alpha for the three verdicts
  and for accepted against objected; the crowd's majority for every case with at
  least 3 votes, ties left open; how often that majority agrees with the panel's
  solution and with each reader. This is reported separately for `1.0-b` and for
  the controls.
- **Reading.** If the crowd's majority objects to a case of `1.0-b`, the rules
  were right there and the panel's solution was not. The share of such cases is
  reported with its interval. The 80 % threshold for the agreement of two
  annotators does not apply to the crowd; alpha is reported instead.
- **Limits.** Who takes part is not controlled. Issues are public, so later
  people can see earlier verdicts. The solutions are in the repository.

**1 January 2027, part A, the crowd without a GitHub account.** Still before
anyone takes part. People can also send their verdicts without a GitHub account:
the site's server opens the issue under the project's account. Such an issue
carries a random id that the browser keeps. For these issues, "the first
submission of each account" means the first of each id. That is weaker: a person
who clears the browser or uses a second one counts twice. The server accepts at
most three submissions per address in ten minutes and none that took less than
60 seconds for the whole package. Both kinds of issue are analysed together;
how many came each way is reported.

**1 January 2027, part B, cases with leaked wiki markup.** Fixed before the
holdouts are unsealed. In some Wikipedia cases, wiki markup leaked into the
context or the passage while the pages were turned into text (see #29). A case
counts as affected if its context or its passage matches the regular expression
`\{\{|\}\}|"wt":|<ref|\\"`. The main analysis of the holdout is reported twice,
side by side in one table: on all cases, and on the cases that are not affected.

| Reader | Cases | P1 with rules | P1 without | P2 with rules | P2 without | Only with / only without, faulty, p | Only with / only without, sound, p |
|---|---|---|---|---|---|---|---|
| each reader | all | | | | | | |
| each reader | not affected | | | | | | |

- The criterion above is decided on all cases, as fixed before. The table
  without the affected cases shows whether the markup changed the result.
- If the criterion comes out differently on the two sets, both outcomes are
  reported, and that is said next to the result.
- How the affected cases were counted: on 1 January 2027, the same regular
  expression was run over the contexts and passages of the local holdout file.
  It found 9 affected contexts and 1 affected passage in `natural-wiki-1`, and
  none in the other two files. No solution, no kind of error and no verdict was
  read, and no reader ran on the holdout.

**1 January 2027, part A, contexts on the crowd page.** Before the crowd link is
shared. 9 of the 123 cases on the crowd page have a context with leaked wiki
markup (see #29). Cutting the markup away left 2 of them without any context,
although the readers had read the words that tell who or what is meant, for
example "Deaths 25-50 million" before "other estimates range from 17 to 100
million". The crowd would then have seen less than the readers, and would have
objected more. So the 9 contexts were rebuilt from the live pages with the
fixed text extraction (`crowd.mjs contexts`, `annotations/1.0-b-crowd-contexts.json`):
the same text before the same passage, without the markup. The passage was found
word for word on each page. The case files are unchanged.

**1 January 2027, part A, correction: the rebuilt contexts.** The entry above says
the rebuilt contexts hold "the same text before the same passage". That was not
checked, and it was not true. The old window of 400 characters was partly filled
with markup, so a clean window of the same length reached further back: the crowd
would have seen more than the readers. The contexts are now cut to the span of
the page that the old context covered (`sameSpan` in `crowd-lib.mjs`,
`annotations/1.0-b-crowd-contexts-2.json`). For 8 of the 9 cases the new context
starts where the old one did. Two differences remain. In the Gotthard case the
old context was markup only, so there is no matching span, and the crowd sees 300
characters of clean text. In the Spanish flu case, the text of a footnote the
readers could read inside the markup is hidden on the page and missing. The file
of the earlier entry stays as it was and is no longer used.
