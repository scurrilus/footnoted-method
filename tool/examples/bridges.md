---
title: Traffic on the Northam bridges after the tolls
lang: en
access_setting: open
level: partly supported
---

# Traffic on the Northam bridges after the tolls

Northam introduced tolls on its river bridges in March 2024.[^1] {#s1}

Traffic on the bridges fell by 57 % to 82 %.[^2][^3] {#s2 core}

The mayor expects the trend to continue.[^4] {#s3}

The city has not examined whether the decline is connected to the rise in bus use.[^5] {#s4}

## Sources

- report | title=Annual Traffic Report 2025 | publisher=City of Northam | url=https://northam.example/traffic-2025 | accessed=2026-11-02 | reader_access=open | snapshot=pages/report.txt
- gazette | title=Tolls empty the bridges | publisher=Northam Gazette | date=2025-03-14 | url=https://gazette.example/tolls | accessed=2026-11-02 | reader_access=open | snapshot=pages/gazette.html

[^1]: report | "Since the tolls were introduced in March 2024, fewer cars have crossed the river."
[^2]: report | "Traffic fell by 57 % on the first bridge, 73 % on the second and 82 % on the third."
[^3]: gazette | "the number of cars on the three bridges fell by between 57 and 82 percent."
[^4]: gazette | "The mayor said she expected the trend to continue."
[^5]: report | "Bus use rose in the same period. The city has not yet examined whether the two developments are connected."

## Checks

- s1 | round=1 | checker=person:second reader | separate=yes | verdict=fully
- s2 | round=1 | checker=person:second reader | separate=yes | verdict=partly | reason=third bridge missing | checked=Traffic on the bridges fell by 57 % to 73 %.
- s2 | round=2 | checker=person:second reader | separate=yes | verdict=fully
- s3 | round=1 | checker=person:second reader | separate=yes | verdict=fully
- s4 | round=1 | checker=person:second reader | separate=yes | verdict=fully
