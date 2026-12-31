# Rules

What a sourced statement has to satisfy. The rules apply to any research result:
a report, an article, an encyclopedia entry, an answer written by an AI agent.
They work without any tool.

**Status: draft.** The rules were learned in a single project. In a first
[pilot](../benchmark/pilot.md), giving them to a model while it writes made no
visible difference. A second check afterwards did.

## The procedure

1. **Gather:** open sources and hand over quotes ([FM-11](FM-11.md)).
2. **Write:** give every sentence its reference and quote
   ([FM-01](FM-01.md), [FM-02](FM-02.md)).
3. **Check:** someone who did not write the text compares every sentence with
   its quote ([FM-15](FM-15.md)).
4. **Correct:** change what is not covered, check it again, and remove what still
   fails.

Step 3 is the core. A text that has only been written with the rules in mind has
not been checked. The other rules say what the checker looks for.

[apply.md](apply.md) goes through these steps for your own text, with the format
and the command of the [tool](../tool/README.md). Nobody outside the project has
followed it yet.

## All rules

| | Rule | Check |
|---|---|---|
| [FM-01](FM-01.md) | Give every sentence its own reference | both |
| [FM-02](FM-02.md) | Quote the passage verbatim, in the original language | both |
| [FM-03](FM-03.md) | Cut the sentence to fit the quote | judgement |
| [FM-04](FM-04.md) | Ask four questions of every claim | judgement |
| [FM-05](FM-05.md) | Support the core statement with two independent sources | both |
| [FM-06](FM-06.md) | Count sources as independent only if their origin differs | both |
| [FM-07](FM-07.md) | Find every number in the quote, or explain it | both |
| [FM-08](FM-08.md) | Show disagreement and uncertainty | both |
| [FM-09](FM-09.md) | Cite only what you have opened | both |
| [FM-10](FM-10.md) | Quote the original, not the reprint | judgement |
| [FM-11](FM-11.md) | Separate gathering from judging | judgement |
| [FM-12](FM-12.md) | Accept "cannot be supported" as a result | judgement |
| [FM-13](FM-13.md) | Record failed attempts and refuted suspicions | both |
| [FM-14](FM-14.md) | Cite only what readers can reach | both |
| [FM-15](FM-15.md) | Have every sentence checked by someone who did not write it | both |

## How to read a rule

Each rule has the same parts: the rule, why it exists, an example, a
counterexample, how to check it and the evidence so far. The `check` field says who can do that:

- **machine:** a script can decide it. No rule is covered by a script alone.
- **judgement:** a person or a model has to read and decide.
- **both:** a script finds part of the violations. The rest needs reading.

A passed machine check never means that a statement is true. It means that no
violation was found that a script can see.

All examples are invented, including the places, publishers and quotes.

The figures under "Evidence so far" come from one project, the archive at
[footnoted.net](https://footnoted.net/), counted between September and December
2026. They are observations, not experiments. The exception is FM-15, whose
figures come from the pilot.

Rule numbers are permanent. If a rule is dropped, its number is not reused.

## Terms

| Term | Meaning |
|---|---|
| Result | the finished text or answer |
| Claim | one thing that a sentence says is so |
| Core statement | what the result is mainly about; without it, the result has no subject |
| Source | a document or data set, with title, publisher, address or place, and access date |
| Quote | the passage in the source that carries the claim, word for word |
| Reference | the link from a sentence to a source and its quote |
