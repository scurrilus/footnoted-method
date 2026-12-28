# Pilot: rules while writing, and a second check afterwards

25 to 27 December 2026. This pilot asked two questions:

1. Does a model write better sourced texts if it is given the rules?
2. Does a second check afterwards improve the texts?

**In short:** the rules made no visible difference while writing. The second
check did.

## Setup

- 20 topics with four questions each. Claude Sonnet 5.6 wrote 50 texts of 10 to
  14 sentences, 25 with FM-01 to FM-14 in the prompt and 25 without. Five topics
  were written twice in each version.
- The writer could search and open at most 15 pages. All opened pages were
  stored.
- Claude Opus 5.6 looked for passages in the stored pages and judged every
  sentence on its own, without seeing the text or the version. A sentence is
  objected to if the passages cover it only partly or not at all.
- **Main value:** share of sentences objected to, where any source of the text
  may cover the sentence. Intervals are 95 % and drawn over topics.

## Rules while writing

| | without rules | with rules | difference in points |
|---|---|---|---|
| **sentences objected to (main value)** | 12.7 % | 12.8 % | +0.1 (−5.9 to +6.0) |
| only the source cited at the sentence counts | 25.0 % | 16.5 % | −8.5 (−15.5 to −1.5) |
| questions answered with covered sentences | 55.0 % | 58.1 % | +3.1 (−10.0 to +15.6) |
| tokens per text | 326,000 | 526,000 | +200,000 (+131,000 to +267,000) |

The pilot is too small to rule out an effect of up to about six points in either
direction. With the rules, the source cited at a sentence carried it more often.
That is a hint only: it is one of several values and was not the main one.

## Second check

Claude Sonnet 5.6 checked all 50 texts in separate runs, with the "Rule" sections
of FM-03, FM-04 and FM-07 and without the judgements above. It corrected the
sentences it objected to at most twice. What still failed was removed. Opus then
judged the old and the new version of every changed sentence against the same
passages. Sentences that did not change kept their first judgement.

The criterion was fixed after a trial with two of the texts and before the full
run: at least five points fewer objections, an interval that excludes zero, and
at most five points fewer answered questions. It was met.

| Sentences objected to | before | after | change in points |
|---|---|---|---|
| **all 50 texts** | 12.8 % (82 of 637) | 3.3 % (21 of 632) | −9.5 (−13.1 to −6.6) |
| written without rules | 13.1 % | 3.1 % | −10.0 (−14.1 to −6.3) |
| written with rules | 12.6 % | 3.6 % | −9.0 (−12.8 to −5.6) |

Percentages are averaged over topics, so they can differ slightly from the
counts. They also differ slightly from the first table, because the old version
of every changed sentence was judged again. The two trial texts are included. After the check, texts written with and without rules
differ by 0.5 points (−2.4 to +3.4).

130 sentences were changed and 4 removed. The texts kept their length (20,297
words before, 20,209 after), and the number of questions they answer fully did
not change.

## What the figures hide

- **The gain in substance is smaller than 9.5 points.** Reading the changes, an
  AI model found five clear corrections of content. Many others only removed a
  side detail, such as a year or "Japanese". That lowers the share and makes the
  sentence poorer.
- **Half of the work was not needed by the judge's standard:** 68 of the 134
  sentences that were changed or removed had been judged covered before and
  after.
- **The check added an error.** "231 faults" became "2311 faults", because
  footnote mark 1 stuck to the number in the extracted text. Elsewhere the same
  source says 231.

## Limits

- **Models judged models.** Writer, checker and judge come from one provider, and
  writer and checker are the same model. No person has confirmed the judge's
  standard.
- The second check was compared with no check, not with a writer who checks the
  own text again.
- In five texts judged twice, the judge gave the same verdict for 63 of 64
  sentences. That shows that it is steady, not that it is right.
- Topics, prompts and analysis were made by a model of the same provider. The
  stored pages are other people's texts, so the data are not published and
  nobody outside can repeat the pilot as it was.
