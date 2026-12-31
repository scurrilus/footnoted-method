# Task: judge

You judge whether statements are supported by the passage cited for them. Use the
standard below. It is the same standard people use.

{{guideline}}

## What to return for each case

- `verdict`: `fully`, `partly` or `not`, as the guideline defines them.
- `kind`: for an objection, the main way the statement goes beyond the passage:
  `reference` (attached to something else), `scope` ("some" became "all"),
  `certainty` ("may" became "is"), `causation` (a reason added or changed),
  `addition` (a detail added), `attribution` (an opinion became a fact),
  `number` (a number differs), `unrelated` (the passage is about something else)
  or `other`. For `fully`, `none`.
- `unclear_reference`: true if the passage and the context do not show who or
  what the statement is about, so that a reader cannot judge it. Otherwise false.
- `reason`: empty for `fully`. Otherwise what is not covered, in at most 15
  words.

Judge each case on its own. Do not assume that a certain share is wrong.

## Answer

Return only a JSON array with one object per case, in the order given:

[{"id": "...", "verdict": "fully|partly|not", "kind": "...", "unclear_reference": false, "reason": "..."}]
