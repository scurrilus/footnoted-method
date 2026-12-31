---
title: A text that breaks rules
lang: en
access_setting: open
level: supported
---

The flood destroyed 40 houses around the mill.[^1] {core}

It was the worst flood in a century.

The council therefore failed. {conclusion}

The repairs cost 2311 dollars.[^2]

## Sources

- paper | title=Valley News | publisher=Valley News | url=https://news.example/flood | accessed=02.11.2026 | reader_access=payment | snapshot=../examples/pages/report.txt
- paper2 | title=Valley News, evening edition | publisher=Valley News | url=https://news.example/flood-evening | accessed=2026-11-02 | reader_access=open

## Disagreements

- s1 | paper=40 | note=only one source

## Failed attempts

- url=https://archive.example/flood | publisher=Archive | date=2026-11-01

## Checks

- s1 | round=1 | checker=model:writer | separate=no | verdict=partly | reason=destroyed vs damaged
- s4 | round=1 | checker=person:B | separate=yes | verdict=partly | checked=The repairs cost 231 dollars.

[^1]: paper | "The flood damaged several houses near the mill."
[^2]: paper2 | "The repairs cost 231 dollars."
