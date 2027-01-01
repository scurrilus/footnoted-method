---
name: run-benchmark
description: Run or score part P of the Footnoted benchmark, which tests whether a reader who applies rules FM-03, FM-04 and FM-07 notices statements that say more than their passage. Use when asked to run the benchmark, test a model or agent as a reader, score or compare result files, or check what a rule change does to the results.
---

# Run and score the benchmark

Background and published results are in `benchmark/README.md`. The scripts
need Node.js and nothing else. Run every command from the repository root.

## Score existing results (free)

```
node benchmark/score.mjs benchmark/results/0.1-open-1.json
node benchmark/score.mjs benchmark/results/A.json benchmark/results/B.json
node benchmark/score.mjs FILE --misses
```

- For the open cases it also prints the pairs solved: sound statement accepted
  and every faulty one objected to.
- With two or more files, it compares each further file with the first: same
  decisions, Cohen's kappa, and for faulty and sound statements apart how many
  only one run objected to, with the exact McNemar p.
- `--misses` lists every case the reader got wrong, with its reason.
- `--verdicts` counts `fully`, `partly` and `not` for each kind of error.
- `--by FIELD` splits P1, P2 and the comparison by a field of the cases, for
  example `--by origin` (natural, planted, misquote) or `--by lang`. It can be
  given more than once.
- `--meta FILE` adds fields from a JSONL file with the same ids. The forge's
  files have `natural-NAME-1.meta.jsonl` with the writer of each statement:
  `--meta benchmark/cases/natural-gov-1.meta.jsonl --by writer`. The fields of
  the case file win, so a meta file cannot change a solution.
- For WiCE results, add `--cases benchmark/cases/wice.local.jsonl`.
- A result file only scores against the cases it was made with. Otherwise
  `score.mjs` stops with "made with a different set of cases".

## Test the pipeline without a model (free)

A reader that accepts everything should give P1 = 0 % and P2 = 0 %. One that
objects to everything should give 100 % for both. Keep the script outside the
repository:

```
mkdir -p /tmp/fm-test
cat > /tmp/fm-test/dummy.mjs <<'EOF'
let s = ''
process.stdin.on('data', (d) => (s += d)).on('end', () => {
  const ids = [...s.split('## Cases')[1].matchAll(/"id": "([^"]+)"/g)].map((m) => m[1])
  console.log(JSON.stringify(ids.map((id) => ({ id, verdict: process.argv[2], reason: '' }))))
})
EOF
node benchmark/run.mjs --model dummy --out /tmp/fm-test/fully.json --command 'node /tmp/fm-test/dummy.mjs fully'
node benchmark/score.mjs /tmp/fm-test/fully.json
```

## Run a model (costs money)

Start a run only if you were asked to. A full run over the open cases cost
about 1.20 US dollars with Sonnet, one batch of 20 cases about 4 cents.

```
node benchmark/run.mjs --model LABEL --out PATH.json --command 'COMMAND' [--limit N] [--no-rules]
```

- `--command` gets the task on standard input and must print the answer.
  Any CLI or script works. The command is stored in the result file, so pass
  keys through the environment, never in the command.
- Write trial runs to `/tmp`, with `--limit 1` for a single batch. Only runs
  that will be published go to `benchmark/results/`, named
  `VERSION-SET-RUN.json`, for example `0.2-open-1.json`.
- `--no-rules` leaves out the rules. That is the comparison: what do the rules
  add?
- `--model` is only a label. Write the model, its version and its effort into
  it.
- The forge's files `natural-gov-1`, `natural-wiki-1` and `natural-ccby-1` run
  with `--cases benchmark/cases/FILE.jsonl`. Their `-borderline` files have no
  solution and cannot be scored. The sealed holdouts are read only for the
  preregistered main analysis, and only when the maintainer asks for it.
  `node benchmark/seal.mjs unseal benchmark/cases/NAME` restores
  `NAME-holdout.local.jsonl` from the encrypted file, with the maintainer's key. Never test gpt-5.6-terra,
  claude-opus-5-6 or claude-haiku-5-5 on them (they were the judges), and never
  gpt-5.6-luna on planted cases (it screened them).
- For WiCE, run `node benchmark/wice.mjs` once, then add
  `--cases benchmark/cases/wice.local.jsonl --size 6`.
- Results are never overwritten. Choose a new file name.

## Keep the reader isolated

The reader must see only the task. `run.mjs` starts the command in a temporary
folder, so the files of this repository do not reach it. Settings in the home
folder still can, so switch them off. The published results were made with:

```
claude -p --model claude-sonnet-5-6 --effort medium --output-format json --tools "" \
  --safe-mode --setting-sources "" --no-session-persistence \
  --system-prompt "You are a careful reader. Follow the instructions in the message."
```

For other providers, prefer `benchmark/readers/chat.mjs` to an agent CLI. It
calls any OpenAI-compatible chat completions API directly, with no tools and no
instruction files:

```
node benchmark/run.mjs --model 'MODEL EFFORT' --out /tmp/fm/NAME.json --limit 1 \
  --command 'node /FULL/PATH/benchmark/readers/chat.mjs --model MODEL --effort EFFORT \
    --base-url URL --key-env NAME_OF_KEY_VARIABLE --price-in IN --price-out OUT'
```

- The path to `chat.mjs` must be absolute. The command runs in a temporary
  folder.
- `--key-env` names the variable that holds the key. The key itself never goes
  into the command. `--key-env=` (with nothing after `=`) sends no key, for a
  local server. Do not write `--key-env ''` inside the single quotes.
- `--base-url` defaults to OpenAI. Environment variables do not change it. Take
  the URL for other providers from their documentation.
- Give both `--price-in` and `--price-out`, or neither.
- `--batch` uses the OpenAI Batch API: about half the price, limits of its own,
  minutes to hours per call. Give the Batch prices. On a low usage tier, add
  `--parallel 1` to `run.mjs` or the forge, and expect at most a few dozen calls
  per model and day.
- If the account has no credits, `chat.mjs` stops at once with "no credits left".
  That is not a rate limit; waiting does not help.
- Prices are US dollars per million tokens, from the provider's price list on
  the day of the run. Write them into the pull request. Without them the cost is
  recorded as null.

If you use an agent CLI instead, use its equivalent options: print mode, no
tools, no global instruction files (such as `~/.codex/AGENTS.md` or
`~/.gemini/GEMINI.md`) and no saved sessions. Write down the exact command in
the pull request.

## Check after every run

- If more than 2 % of the cases stay unanswered, or every call fails, `run.mjs`
  exits with 1 and writes `NAME.incomplete.json` instead. Do not use or commit
  that file. Read the reasons it prints. Often the CLI is not logged in. Fix
  the command and start again under a new name.
- `--max-unanswered 0.05` allows more gaps. Say so in the pull request if you
  use it.
- If `score.mjs` says "uncommitted changes", the run does not match any commit.
  Do not publish it.
- `usage.cost_usd` is filled by `claude --output-format json` and by
  `chat.mjs` with prices. Otherwise it is null: the cost is unknown, not zero.
- The results of the open cases are 100 % with current models. They can show a
  step backwards but not an improvement. Say so when you report them.

## Report

Give P1 and P2 together, never P1 alone: a reader that objects to everything
reaches 100 % P1. Give counts and the 95 % interval that `score.mjs` prints,
the model label, the instructions fingerprint, and whether the rules were
included.

To compare with and without rules, or two models, name both files in one
`score.mjs` call. Report the cases only one run objected to and the McNemar p,
not only the two shares. A p above 0.05 means the difference can be chance.
Raw agreement says little when nearly every case is easy. Give kappa as well.
