# Instructions for coding agents

This file is for every agent that works in this repository. People read
[README.md](README.md) first.

## Layout

- `method/`: the rules FM-01 to FM-15, one file each, and an index in
  `method/README.md`.
- `benchmark/`: cases, scripts and results of part P. See
  [benchmark/README.md](benchmark/README.md). `benchmark/forge/` makes new
  cases, `benchmark/annotations/` holds what people decide, and
  `benchmark/preregistration-1.0.md` fixes the measurements before 1.0.
- `tool/` and `schema/`: the format for sourced texts and the command that
  checks it. See [tool/README.md](tool/README.md).
- `method/apply.md`: the guide for people outside the project.
- `site/`: the website for method.footnoted.net, a Next.js app with its own
  `package.json`.
- `scripts/check-method.mjs`: checks that every rule is complete.

## Before every pull request

- Run `npm run check` in the root. It needs Node.js and nothing else.
- If you changed `site/`, also run `npm ci`, `npm run build` and `npm run check` in `site/`.
- A rule needs the sections Rule, Why, Example, Counterexample, Check and
  Evidence so far. Its title and check must match the index in
  `method/README.md`.

## Do not

- Merge into `main` or push to it. Only the maintainer merges. Work on a branch
  and open a pull request.
- Force-push.
- Overwrite or edit files in `benchmark/results/`. A new run gets a new file.
  `run.mjs` refuses to overwrite one.
- Commit `benchmark/cases/*.local.jsonl`. These are other people's texts that
  are not ours to publish, or sealed holdouts. Only results of them are
  published. A holdout goes into the repository only encrypted, as
  `*-holdout.sealed.json`, made with `benchmark/seal.mjs`.
- Unseal a holdout or run a reader on it, unless the maintainer asked for the
  preregistered main analysis.
- Commit `.env` files or keys.
- Change the "Rule" section of FM-03, FM-04 or FM-07 without saying so in the
  pull request. The benchmark reads those sections, so the change changes the
  test.

## Writing

Texts are in English. Keep them short and plain:

- short sentences, one statement each
- say what was measured and how many cases, not how good it is
- report poor results as plainly as good ones
- state limits next to the result, not somewhere else

Commit messages use `feat(site):`, `fix(site):` and similar prefixes for code.
For texts, a plain sentence in the imperative is enough, such as "Add FM-15".

## Benchmark

To run or score the benchmark, follow
[.agents/skills/run-benchmark/SKILL.md](.agents/skills/run-benchmark/SKILL.md).
A run calls a paid model. Do not start one unless you were asked to.
