# The Footnoted Method

An open methodology for documenting, examining and connecting verifiable
knowledge.

> Footnoted does not define what is true. It makes the evidence behind
> knowledge transparent, traceable and independently verifiable.

**Status: version 0.2, draft.** The [15 rules](method/README.md) can be read and applied.
A first format and a command that checks your own text exist. They have not been
used on a real text yet.

The core is a second check: someone who did not write a text compares every
sentence with its quote. In a first [pilot](benchmark/pilot.md) with 50 texts,
judged by a model and not by a person:

- giving a model the rules while it writes made no visible difference: 12.7 % of
  sentences were objected to without them, 12.8 % with them
- a second check afterwards lowered the share from 12.8 % to 3.3 %, although many
  corrections only removed a side detail

## Parts

- **Rules:** what a sourced statement has to satisfy, for example that every
  sentence carries its own evidence and that the evidence is quoted verbatim.
  See [method/](method/README.md).
- **Benchmark, first part:** whether a reader who applies the rules notices
  statements that say more than their source. See
  [benchmark/](benchmark/README.md).
- **Pilot:** texts written with and without the rules, before and after a second
  check. See [benchmark/pilot.md](benchmark/pilot.md).
- **Tool:** a format for sourced texts and a command that checks what a script
  can see of the rules. See [tool/](tool/README.md).
- **Guide:** how to apply the method to your own text, for people outside the
  project. See [method/apply.md](method/apply.md).
- **Website:** built from these files, for method.footnoted.net. See [site/](site).

Planned before version 1.0, with criteria fixed in
[benchmark/preregistration-1.0.md](benchmark/preregistration-1.0.md):

- **People as the standard:** two people judge a sample with a
  [guideline](benchmark/guideline.md). That shows whether model judges and
  solutions hold. 175 cases are drawn; nobody has judged them yet.
- **Harder cases:** made from 130 texts that models wrote with openly licensed
  sources: 1,328 cases with a solution, 30 % of them sealed, and 571 that the
  judges disagreed on. See [benchmark/forge/](benchmark/forge/README.md). No
  reader has been tested on them yet.
- **A second check compared with writers who check their own text.**
- **Use by others:** people outside the project apply the method.

Poor results will be published too.

This repository will be the single source for the method. The archive at
[footnoted.net](https://footnoted.net/) is where it comes from and will be its
first user. The archive's source code is not part of this project.

## Contributing

`npm run check` tests whether every rule is complete and matches the overview, and
runs the tests of the benchmark and the tool. It needs Node.js and nothing else. It does not
check research.

Please open an issue or send a pull request from a fork. Only the maintainer
merges into `main`.

## License

Code and schemas are licensed under [MIT](LICENSE). The method and all other
texts are licensed under [CC BY 4.0](LICENSE-CONTENT). Please credit
"The Footnoted Method" with a link to this repository. The logo is
[not covered by either license](LICENSE-LOGO).
