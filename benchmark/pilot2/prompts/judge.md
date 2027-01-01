# Task: judge sentences against the pages of their text

Below are the stored pages of one topic, some sentences written about it, and
some texts made of these sentences. Use the standard below. It is the same
standard people use.

{{guideline}}

## What to decide

1. **Each sentence:** is it supported by the pages? Any page may support it, not
   only one quote. Answer `fully`, `partly` or `not`, as the guideline defines
   them, with the page text as the passage.
2. **Each text:** do its sentences that you judged `fully` answer its question?
   Answer `true` or `false`.

Judge each sentence and each text on its own. Do not assume that a certain share
is wrong.

## Pages

{{pages}}

## Sentences

{{sentences}}

## Texts

{{texts}}

## Answer

Return only JSON:

{"sentences": [{"id": "...", "verdict": "fully|partly|not", "reason": "..."}], "texts": [{"id": "...", "answered": true}]}

`reason` is empty for `fully`. Otherwise it names what is not covered, in at
most 15 words.
