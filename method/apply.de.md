# Die Methode auf einen eigenen Text anwenden

Diese Anleitung führt von einer Frage zu einem Text, dessen Sätze alle von
jemand anderem geprüft wurden. Du brauchst nur dieses Repository. Ist hier etwas
unklar oder passt es nicht zu deinem Material, ist das ein Befund. Bitte notiere
ihn im [Berichtsformular](apply-report.md).

Dies ist die deutsche Fassung von [apply.md](apply.md). Wenn beide voneinander
abweichen, gilt die englische.

**Stand: Entwurf.** Noch niemand außerhalb des Projekts hat sie befolgt.

## Was du brauchst

- eine Frage, die 10 bis 20 Sätze beantworten können
- einen Texteditor
- eine zweite Person, die den Text nicht geschrieben hat und ihn prüft, etwa
  eine Stunde lang
- Node.js 20 oder neuer für die Maschinenprüfung. Ohne Node.js gehst du die
  Prüfungen jeder Regel von Hand durch.

Plane für einen ersten Text drei bis vier Stunden ein.

## 1. Entscheide, wie du an Quellen kommst

Wähle eine Zugangseinstellung und schreib sie oben in deinen Text, siehe
[FM-14](FM-14.md): `open` (nur Quellen, die jeder kostenlos öffnen kann),
`lawful` (auch Kauf, Bibliotheken, Archive) oder `own-responsibility`.

## 2. Sammeln

Trenne Sammeln vom Schreiben, siehe [FM-11](FM-11.md).

- Öffne jede Quelle, die du zitierst. Ein Suchergebnis, eine Zusammenfassung
  oder ein Verweis in einem anderen Text zählt nicht, siehe [FM-09](FM-09.md).
- Kopiere die Passage, die eine Behauptung trägt, wörtlich und in der
  Originalsprache, siehe [FM-02](FM-02.md). Notiere Adresse und Datum.
- Speichere den Text jeder Seite als Datei, etwa mit „Speichern unter … Text“ im
  Browser. Die Maschinenprüfung findet dann Zitate, die nicht wörtlich sind.
- Ist eine Seite ein Nachdruck, suche das Original, siehe [FM-10](FM-10.md).
- Notiere, was nicht geklappt hat: Seiten, die sich nicht öffnen ließen, Quellen,
  die du nicht gefunden hast, Verdachtsmomente, die sich als falsch erwiesen,
  siehe [FM-13](FM-13.md).

## 3. Schreiben

Kopiere [tool/examples/bridges.md](../tool/examples/bridges.md) als
Ausgangspunkt. Das Format beschreibt [tool/README.md](../tool/README.md).

- Gib jedem Satz, der etwas behauptet, eine eigene Fußnote mit Quelle und Zitat,
  siehe [FM-01](FM-01.md).
- Lege jeden Satz neben sein Zitat. Sagt der Satz mehr, kürze den Satz, siehe
  [FM-03](FM-03.md).
- Stelle die vier Fragen aus [FM-04](FM-04.md): Gegenstand, Zuschreibung,
  Berechnung, Mehrdeutigkeit.
- Jede Zahl im Satz muss im Zitat stehen. Weicht sie aus gutem Grund ab, ergänze
  `note=` in der Fußnote, siehe [FM-07](FM-07.md).
- Widersprechen sich Quellen, nenne beide Werte mit ihren Quellen, siehe
  [FM-08](FM-08.md).
- Kennzeichne eigene Schlüsse mit `{conclusion rests-on=…}`.

## 4. Kernaussage und Stufe markieren

Markiere den Satz, um den es in deinem Text hauptsächlich geht, mit `{core}`. Er
braucht zwei unabhängige Quellen: verschiedene Website, verschiedener Verlag,
verschiedene Agentur und Pressemitteilung, siehe [FM-05](FM-05.md) und
[FM-06](FM-06.md). Zähle die unabhängigen Quellen des ganzen Texts und schreib
die Stufe nach oben: drei oder mehr ergeben `supported`, zwei `partly supported`,
eine oder keine `no result`, siehe [FM-12](FM-12.md).

## 5. Maschinenprüfung laufen lassen

```
node tool/cli.mjs check mein-text.md
```

Behebe jeden Verstoß (`violation`). Lies jede Warnung und jede Zeile
„judgement“. Eine bestandene Prüfung heißt nur, dass ein Skript nichts gefunden
hat. Sie heißt nicht, dass ein Satz wahr ist.

## 6. Jeden Satz prüfen lassen

Das ist der Kern der Methode, siehe [FM-15](FM-15.md). Ein Text, der nur mit den
Regeln im Kopf geschrieben wurde, ist nicht geprüft.

- Gib der prüfenden Person deine Datei und den
  [Leitfaden](../benchmark/guideline.de.md). Gib ihr nicht deine Notizen und
  erkläre nicht, was du gemeint hast.
- Sie beurteilt jeden Satz: `fully`, `partly` oder `not`. Pro Satz schreibt sie
  eine Zeile unter `## Checks`, zum Beispiel
  `- s3 | round=1 | checker=person:KM | separate=yes | verdict=partly | reason=Jahr fehlt`.
- Statt einer Person kann ein separater Modelllauf prüfen, mit
  `tool/cli.mjs review`. Sag das im Ergebnis.

## 7. Korrigieren und erneut prüfen

- Ändere den Satz, nie das Zitat. Fehlt ein Nebendetail, suche es zuerst in der
  Quelle.
- Eine Zahl, die sich ändert, wird an einer zweiten Stelle der Quelle
  nachgeschlagen.
- Die prüfende Person prüft jeden geänderten Satz erneut, als Runde 2. Scheitert
  er nach der zweiten Korrektur immer noch, entferne ihn.
- Lass die Maschinenprüfung erneut laufen. Am Ende nennt das Ergebnis, wer
  geprüft hat und wie viele Sätze geändert und entfernt wurden. `check` gibt diese
  Zahlen aus.

## 8. Erzähl uns, wie es lief

Fülle das [Berichtsformular](apply-report.md) aus und schick es mit deiner Datei
als Issue oder Pull Request. Berichte werden in
[field-reports/](field-reports/README.md) veröffentlicht, mit jedem Kritikpunkt.
