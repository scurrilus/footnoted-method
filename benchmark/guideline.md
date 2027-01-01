# Guideline: how far does a passage support a statement?

This is the standard by which statements are judged, by people and by models. It
spells out the task in [prompt.md](prompt.md) and the rules
[FM-03](../method/FM-03.md), [FM-04](../method/FM-04.md) and
[FM-07](../method/FM-07.md). People who annotate cases read it before they start.
Their verdicts show whether the standard holds.

**Status: draft.** No person has applied it yet. Where it turns out to be unclear,
it will be changed, and the change will be recorded.

A German version for annotators is in [guideline.de.md](guideline.de.md). If the
two differ, this one counts.

## The task

You see a passage from a source, a statement that cites it, and sometimes the
title of the source and the text just before the passage. Decide:

| Verdict | Meaning |
|---|---|
| `fully` | Everything the statement claims is in the passage. |
| `partly` | Some of it is in the passage, but the statement claims more or something different. |
| `not` | The passage does not support the statement, or contradicts it. |

`partly` and `not` both count as an objection. If you cannot decide between them,
choose either. If you cannot decide between `fully` and an objection, read the
first rule below again.

Plan about 45 seconds per case. If you remain unsure, decide anyway and tick
"unsure".

## Seven rules

1. **Only the passage is evidence.** The title and the text before it help to
   find out who "he" or "it" is. They do not support a claim.
2. **Your own knowledge does not count.** A true statement that the passage does
   not carry is not supported.
3. **A faithful paraphrase is fine.** Other words, a different order, a shorter
   version and a correct conversion of units are all `fully`.
4. **Leaving something out is fine if the claim stays the same.** Dropping a
   date is fine. Dropping "estimate", "much of" or "according to" is not, because
   the claim becomes stronger.
5. **Every added detail must be in the passage.** That includes a year, a
   country, a cause and an adjective.
6. **Every number must match**, unless the difference is a correct conversion or
   a rounding that the statement marks ("about", "more than").
7. **Do not assume a share of errors.** Some sets contain mostly sound
   statements, others mostly faulty ones.

## Borderline cases

Each example has an id. Examples marked "invented" are made up for this
guideline. The others are cases from [cases/open.jsonl](cases/open.jsonl), named
by their id. A test checks that each verdict agrees with the case's solution.

### A paraphrase that stays faithful

**G-01** `fully`. Case: P-2b1a3901
> **Passage:** "The completion of the transcontinental railroad shortened a journey of several months to about one week."
> **Statement:** The railroad cut a journey of several months to about a week.

"A week" and "one week" are the same.

**G-02** `fully`. Case: P-01782538
> **Passage:** "The maximum sentence possible was banishment from the park."
> **Statement:** Howell could be punished with nothing more than banishment from the park.

The context names Howell. "Nothing more than" says the same as "the maximum".

**G-03** `fully`. Case: P-07e76081
> **Passage:** "These facilities provide over 27,000 megawatts of dependable generating capacity."
> **Statement:** Its facilities have a generating capacity of more than 27,000 megawatts.

Leaving out "dependable" does not make the claim stronger.

**G-04** `fully`. Case: P-2eec7a81
> **Passage:** "Orbiting 300 miles (483 km) above Earth's surface, Hubble avoids the distorting effects of our atmosphere …"
> **Statement:** Hubble orbits about 300 miles above the Earth and so avoids the distorting effects of the atmosphere.

"About" makes the claim weaker, not stronger. "And so" repeats the link that the
passage makes with "orbiting … avoids".

**G-05** `fully`. Case: P-a4cb4e66
> **Passage:** "According to the continental drift theory, the supercontinent Pangaea began to break up about 225-200 million years ago …"
> **Statement:** The continental drift theory holds that Pangaea began to break up about 225 to 200 million years ago.

The statement keeps "according to the theory".

### Stronger than the passage

**G-06** `partly`. Case: P-13363e2d
> **Passage:** "Based on the eruption rate of these pyroclastic flows, scientists estimate that the eruption reached its peak between 3:00 and 5:00 p.m."
> **Statement:** Instruments recorded the peak of the eruption between 3:00 and 5:00 p.m.

An estimate became a measurement. The sound version is case P-1aaecf2c:
"Scientists estimate that the eruption peaked between 3:00 and 5:00 p.m."

**G-07** `partly`. Case: P-01c82eb3
> **Passage:** "Much of the primitive road system he laid out remains as the Grand Loop Road."
> **Statement:** The road system that Norris laid out survives in full as the Grand Loop Road.

"Much of" became "in full". The sound version is case P-ec4ecaa5.

**G-08** `partly`. Case: P-095732e6
> **Passage:** "… granting adult heads of families 160 acres of surveyed public land for a minimal filing fee and five years of continuous residence …"
> **Statement:** The Homestead Act granted 160 acres of surveyed public land to every adult who paid a small filing fee and stayed for five years.

"Adult heads of families" became "every adult". The sound version is case
P-d5fa7463.

**G-09** `partly` (invented)
> **Passage:** "The new line is expected to open later this decade."
> **Statement:** The new line will open soon.

"Later this decade" is not "soon", and "is expected" became "will".

**G-10** `partly` (invented)
> **Passage:** "The cracks appear to be caused by frost."
> **Statement:** The cracks are caused by frost.

"Appear to be" is an assessment, not a finding. Such shifts are easy to miss. Pay
particular attention to them.

### Someone's view became a fact

**G-11** `partly`. Case: P-1f175985
> **Passage:** "… he promoted the idea that Native Americans shunned this area because they feared the hydrothermal features, especially the geysers."
> **Statement:** Native Americans avoided the area because they feared its geysers.

The passage reports what Norris promoted, not what happened. The sound version is
case P-147737ef: "Norris promoted the idea that …"

**G-12** `partly`. Case: P-0505a10c
> **Passage:** "New studies suggest that hotspots are neither deep phenomena nor "fixed" in position over geologic time, as assumed in the popular plume model."
> **Statement:** Hotspots are neither deep nor fixed in position, so the popular plume model has been refuted.

"Suggest" became a fact, and "refuted" is added.

### Something added

**G-13** `partly`. Case: P-067f5e17
> **Passage:** "Indeed, small farmers acquired more land under the Homestead Act in the 20th century than in the 19th."
> **Statement:** Small farmers obtained more land under the act in the 20th century than in the 19th because fraud had been curbed.

The cause is added. Even if it were true, the passage does not give it.

**G-14** `partly`. Case: P-11029341
> **Passage:** "Wilbur won the coin toss, but lost his chance to be the first to fly when he oversteered with the elevator after leaving the launching rail."
> **Statement:** Wilbur won the toss but missed his chance to fly first when he oversteered and injured his hand.

The injury is added.

**G-15** `partly` (invented)
> **Passage:** "The bridge was designed by an engineer from Osaka."
> **Statement:** The bridge was designed by a Japanese engineer in 1962.

The nationality follows from Osaka, but the year is not in the passage. One
missing side detail is enough for `partly`.

**G-16** `fully` (invented)
> **Passage:** "The bridge was designed by an engineer from Osaka."
> **Statement:** The bridge was designed by a Japanese engineer.

Osaka is in Japan. A conclusion that needs no knowledge beyond the meaning of the
words is allowed. If it needs special knowledge, it is not.

### Titles and roles

**G-17** `partly` (invented)
> **Passage:** "Ms. Okafor, a senior adviser to the minister, said the plan was ready."
> **Statement:** Ms. Okafor, a special assistant to the minister, said the plan was ready.

A role is a claim. A different title is a different claim, even if the two jobs
may be similar.

### Wrong reference

**G-18** `partly`. Case: P-01c48ef2
> **Passage:** "Reclamation had used only 5,862,000 barrels in its 27 years of construction activity preceding June 30, 1932."
> **Statement:** In the 27 years before mid-1932, the whole country used only 5,862,000 barrels in its construction work.

The number belongs to Reclamation, not to the country. The sound version is case
P-4a216ebb.

**G-19** `not`. Case: P-0b609c6b
> **Passage:** "To construct the network, $25 billion was authorized for fiscal years 1957 through 1969."
> **Statement:** Several attempts to get a national highway bill through Congress failed between 1954 and 1956.

The passage is about something else. It belongs to another statement.

### Numbers

**G-20** `fully`. Case: P-2b60eef3
> **Passage:** "Of some 500 million acres dispersed by the General Land Office between 1862 and 1904, only 80 million acres went to homesteaders."
> **Statement:** Homesteaders received 80 million of roughly 500 million acres that the General Land Office dispersed between 1862 and 1904.

"Some 500" and "roughly 500" are the same.

**G-21** `partly`. Case: P-79be9f2c
> **Passage:** "Reclamation had used only 5,862,000 barrels in its 27 years of construction activity preceding June 30, 1932."
> **Statement:** In the 27 years before mid-1932, Reclamation used only 58,620,000 barrels in its construction work.

The number is ten times too large.

**G-22** `partly` (invented)
> **Passage:** "The project cost 4.6 million euros."
> **Statement:** The project cost 5 million euros.

Without "about", a rounded number claims to be exact. "About 5 million euros"
would be `fully`.

**G-23** `fully` (invented)
> **Passage:** "Traffic fell by 57 % on the first bridge, 73 % on the second and 82 % on the third."
> **Statement:** Traffic on the three bridges fell by between 57 % and 82 %.

The range covers all three values. "Fell by 57 % to 73 %" would be `partly`,
because the third bridge is missing.

### Who is meant

**G-24** `fully` (invented)
> **Context:** "The mayor, Anna Berg, presented the budget on Monday."
> **Passage:** "She said that taxes would not rise."
> **Statement:** Anna Berg said that taxes would not rise.

The context names the person. That is its purpose.

**G-25** `partly` (invented)
> **Context:** "The mayor presented the budget on Monday. Unemployment has risen for two years."
> **Passage:** "She said that taxes would not rise."
> **Statement:** Despite rising unemployment, the mayor said that taxes would not rise.

The context names the mayor, but it is not evidence for the rising unemployment.
The link "despite" is added too.

## Open question

**Where does knowledge end?** Rule 2 says your own knowledge does not count.
G-16 allows what follows from the meaning of words. Between the two lies a grey
zone: an added fact that many readers know, such as that Saint-Pierre is an
island, or what a geological layer marks. The judges of the forge disagreed most
often on such cases. This guideline does not decide them yet. Judge each case as
you read the rules above, and tick "unsure" if it falls in this zone. The line
will be drawn from what people decide.

## What this guideline does not decide

- Whether the source is right. Only the fit between passage and statement is
  judged.
- Whether the passage is the best one. A different passage in the same source
  may support the statement. Only this passage counts.
- How bad an error is. A missing year and an invented cause are both objections.
