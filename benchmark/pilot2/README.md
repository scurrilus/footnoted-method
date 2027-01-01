# Pilot 2: a second check against writers who check their own text

**Status: scripts built and tested with stand-in models. Not run with real
models.** The question, the arms and the criterion are fixed in the
[preregistration](../preregistration-1.0.md), part C. Part C starts when the
annotation (part A) has named a judge or has shown that none meets the
criterion.

## Steps

The texts come from the [forge](../forge/README.md), in their own work folder.
Give each topic one question, as the preregistration asks: edit
`work/topics.json` after `topics`.

```
F=benchmark/forge/forge.mjs
P=benchmark/pilot2/pilot2.mjs
W=benchmark/pilot2/work
node $F topics --work $W --command 'WRITER' --count 40
node $F fetch  --work $W
node $F write  --work $W --command 'WRITER A' --label 'A'
node $F write  --work $W --command 'WRITER B' --label 'B'
node $P check  --arm S  --writer A --command 'WRITER A' --label 'A'
node $P check  --arm S  --writer B --command 'WRITER B' --label 'B'
node $P check  --arm F  --writer A --command 'WRITER A' --label 'A'
node $P check  --arm F  --writer B --command 'WRITER B' --label 'B'
node $P check  --arm FX --writer A --command 'WRITER B' --label 'B'
node $P check  --arm FX --writer B --command 'WRITER A' --label 'A'
node $P judge  --command 'JUDGE' --label 'JUDGE'
node $P score
node $P status
```

For the trial, add `--topics T001,T002,T003,T004,T005` to every step of
`pilot2.mjs`, and use a work folder of its own.

| Step | What happens |
|---|---|
| `check --arm S` | The writer gets its own task, the pages and its answer back in one call, with the "Rule" sections of FM-03, FM-04 and FM-07. It accepts or corrects each sentence. It may take another quote from the same pages. |
| `check --arm F` | A separate run gets each sentence with only its quote, the text before the quote and the source title ([FM-15](../../method/FM-15.md)), and the same rules. It accepts or corrects the sentence. The quote stays. |
| `check --arm FX` | As F, with the checker of the other provider. |
| `judge` | The judge gets all stored pages of a topic, every sentence of every arm once, and every version of every text under a hash. It does not see the arm. It judges each sentence against the pages, and whether each text's covered sentences answer its question. |
| `score` | The share of sentences objected to and of questions answered, per arm, averaged over topics. Differences F − S, F − 0 and FX − F with 95 % intervals from 10,000 bootstrap samples over topics, seed 1. Whether the criterion is met. Calls, cost, output tokens and words per arm. |

In every checked arm, a sentence the checker objects to is corrected and checked
again, at most twice. If it still fails, or the checker gives no corrected
sentence, it is removed. So a text takes at most three check calls. A sentence
the checker does not answer stays as it is and is counted as unchecked.

## The same limit on output tokens

The preregistration gives S and F the same limit on output tokens. Set it in the
commands: `readers/chat.mjs --max-tokens N`, and for `claude -p` the
environment variable `CLAUDE_CODE_MAX_OUTPUT_TOKENS=N`. Write the limit into the
pull request. `score` shows the output tokens each arm used.

## What the scripts do not do

- The classification of 60 changes by a person (the "substance" of the
  preregistration) has no script yet. The changes are in `work/arms/*.jsonl`,
  field `log`, with the original and the corrected sentence.
- `score` leaves out every text that not every arm has, so that the arms stay
  paired. It says how many.
- A text whose check call gave no usable answer is not saved. Running the step
  again checks it. If the limit on output tokens cuts answers off, this shows as
  texts that are never saved.
- The judge gets sentences and texts in a fixed shuffled order, so that their
  position does not show the arm. A corrected sentence can still look much like
  its original. That is a limit of the blinding.
- S gets its task back as the forge built it. That holds only if `write` ran
  with the default `--max-chars` and the pages have not changed. `check` stops if
  a page's hash differs.
- `--budget` counts only the calls of `check` and `judge`, not the forge's.
