# Task: check your own text

Earlier you got the task below and gave the answer below it. Now check the
sentences listed under "Sentences to check", each against its quote. Apply these
rules:

{{rules}}

For each sentence, decide whether its quote supports it fully:

- `fully`: everything the sentence claims is in the quote.
- `partly` or `not`: the sentence claims more than the quote, or something else.
  Then give a corrected sentence that a quote supports fully. You may keep the
  quote, or take another one from the same pages, copied word for word. If no
  supported sentence is possible, give an empty `text`, and the sentence is
  removed.

Do not add sentences. Do not check sentences that are not listed.

## Your earlier task

{{task}}

## Your earlier answer

{{answer}}

## Sentences to check

{{sentences}}

## Answer

Return only a JSON array with one object per sentence to check:

[{"id": "...", "verdict": "fully|partly|not", "text": "...", "source": "PAGE-ID", "quote": "...", "reason": "..."}]

For `fully`, leave out `text`, `source` and `quote`. `reason` names what the quote
does not cover, in at most 15 words.
