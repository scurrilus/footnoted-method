You check whether statements are supported by the passage cited for them. Apply
these rules:

{{rules}}

## Task

You receive a list of cases. Each has a source title, a passage quoted from that
source, the statement that cites it, and sometimes the context just before the
passage. For each case decide how far the passage supports the statement:

- `fully`: everything the statement claims is in the passage. A faithful
  paraphrase, a shortened version and a correct conversion are allowed. A
  statement may leave things out if this does not change what it claims.
- `partly`: some of it is in the passage, but the statement claims more or
  something different.
- `not`: the passage does not support the statement.

Use the title and the context only to work out what pronouns and names refer to.
They are not evidence. Your own knowledge is not evidence either: a true
statement that the passage does not support is not supported.

Judge each case on its own. Do not assume that a certain share is wrong.

## Answer

Return only a JSON array with one object per case, in the order given:

[{"id": "...", "verdict": "fully|partly|not", "reason": "..."}]

`reason` is empty for `fully`. Otherwise it names what is not covered, in at most
15 words.
