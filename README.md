# The Footnoted Method

An open methodology for documenting, examining and connecting verifiable
knowledge.

> Footnoted does not define what is true. It makes the evidence behind
> knowledge transparent, traceable and independently verifiable.

**Status: draft.** The [14 rules](method/README.md) can be read and applied.
Whether they reduce errors outside the project they come from has not been
measured yet. There is no schema and no tool for checking your own research.

## Parts

- **Rules:** what a sourced statement has to satisfy, for example that every
  sentence carries its own evidence and that the evidence is quoted verbatim.
  See [method/](method/README.md).
- **Benchmark, first part:** whether a reader who applies the rules notices
  statements that say more than their source. See
  [benchmark/](benchmark/README.md).

Planned:

- **Checks:** what a script can verify without judgement, and where a person or
  a model still has to decide.
- **Measurements:** harder cases, and a comparison of research done with and
  without the method. Poor results will be published too.

This repository will be the single source for the method. The archive at
[footnoted.net](https://footnoted.net/) is where it comes from and will be its
first user. The archive's source code is not part of this project.

## Contributing

`npm run check` tests whether every rule is complete and matches the overview, and
runs the tests of the benchmark. It needs Node.js and nothing else. It does not
check research.

Please open an issue or send a pull request from a fork. Only the maintainer
merges into `main`.

## License

Code and schemas are licensed under [MIT](LICENSE). The method and all other
texts are licensed under [CC BY 4.0](LICENSE-CONTENT). Please credit
"The Footnoted Method" with a link to this repository.
