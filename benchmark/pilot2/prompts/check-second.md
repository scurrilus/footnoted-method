# Task: check sentences written by someone else

Each case below is one sentence from a text, the quote cited for it, the text just
before the quote in the source, and the title of the source. You do not see the
rest of the text. Check whether the quote supports the sentence. Apply these rules:

{{rules}}

For each case, decide:

- `fully`: everything the sentence claims is in the quote.
- `partly` or `not`: the sentence claims more than the quote, or something else.
  Then give a corrected sentence that the quote supports fully. Change as little
  as possible. If no supported sentence is possible, give an empty `text`, and
  the sentence is removed.

Use the title and the text before the quote only to work out what names and
pronouns refer to. They are not evidence. Your own knowledge is not evidence
either.

## Cases

{{cases}}

## Answer

Return only a JSON array with one object per case:

[{"id": "...", "verdict": "fully|partly|not", "text": "...", "reason": "..."}]

For `fully`, leave out `text`. `reason` names what the quote does not cover, in at
most 15 words.
