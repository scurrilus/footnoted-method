# Task: topics

Propose {{count}} topics for short sourced texts. Each topic must be one that the
pages of these sites cover in detail:

{{hosts}}

Choose topics where a careful writer can go wrong: numbers and dates, causes,
estimates and uncertainty, several people or bodies, claims that only some
sources make. Mix history, science, health, economy and public works. Write the
topic and the questions in {{lang}}.

For each topic give three questions that a text of 10 to 14 sentences can answer,
and up to five addresses of pages on the sites above that you expect to cover it.
Give only addresses that you are confident exist. They will be opened and checked.

## Answer

Return only JSON:

[{"topic": "...", "lang": "{{lang}}", "questions": ["...", "...", "..."], "urls": ["https://..."]}]
