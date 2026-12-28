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

- With two or more files, it also prints how often they reach the same decision.
- `--misses` lists every case the reader got wrong, with its reason.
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

For other agents, use their equivalent options: print mode, no tools, no
global instruction files (such as `~/.codex/AGENTS.md` or `~/.gemini/GEMINI.md`)
and no saved sessions. Write down the exact command in the pull request.

## Check after every run

- If more than 2 % of the cases stay unanswered, or every call fails, `run.mjs`
  exits with 1 and writes `NAME.incomplete.json` instead. Do not use or commit
  that file. Read the reasons it prints. Often the CLI is not logged in. Fix
  the command and start again under a new name.
- `--max-unanswered 0.05` allows more gaps. Say so in the pull request if you
  use it.
- If `score.mjs` says "uncommitted changes", the run does not match any commit.
  Do not publish it.
- `usage.cost_usd` is only filled if the command prints JSON in the format of
  `claude --output-format json`. With other CLIs it stays 0 and does not mean
  the run was free.
- The results of the open cases are 100 % with current models. They can show a
  step backwards but not an improvement. Say so when you report them.

## Report

Give P1 and P2 together, never P1 alone: a reader that objects to everything
reaches 100 % P1. Give counts and the 95 % interval that `score.mjs` prints,
the model label, the instructions fingerprint, and whether the rules were
included.
