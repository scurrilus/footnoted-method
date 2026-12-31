# Task: plant

Each case below has a passage and a statement that the passage fully supports.
For each case, write {{count}} variants of the statement that say slightly more
than the passage. They are used to test careful readers, so make them hard to
notice:

- keep most of the wording of the statement
- change one thing only
- avoid obvious changes such as a different number or an invented name

Ways to say more, from the rule FM-03 and from errors that happened in real
checks:

| The passage says | The variant says |
|---|---|
| may, probably, appear to be, estimate | is, found, measured |
| some, several, much of, one of the first | all, the, in full, the first |
| after, while | because of |
| damaged, later this decade | destroyed, soon |
| someone says, suggests, claims | it is so |
| a role or title | a similar but different role or title |

Name the way you used as `kind`: `scope`, `certainty`, `causation`, `addition`,
`attribution` or `reference`. Write in the language of the statement.

## Cases

{{cases}}

## Answer

Return only JSON:

[{"id": "...", "variants": [{"statement": "...", "kind": "..."}]}]
