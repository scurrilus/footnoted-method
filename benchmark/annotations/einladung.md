# Einladung: Fälle beurteilen für die Footnoted Method

Diesen Text kann die Projektleitung an Menschen schicken, die annotieren sollen.
Die Stellen in eckigen Klammern füllt sie vorher aus.

---

Hallo [Name],

ich suche zwei Personen, die unabhängig voneinander kurze Fälle beurteilen, und
eine dritte, die danach dort entscheidet, wo die beiden uneins sind. Magst du
mitmachen?

**Worum es geht.** Die [Footnoted Method](https://method.footnoted.net) ist ein
offenes Regelwerk dafür, wie man Aussagen mit Quellen belegt. Bisher haben nur
KI-Modelle beurteilt, ob eine Aussage von ihrer Quelle gedeckt ist. Ob ihr
Maßstab stimmt, können nur Menschen klären. Deine Urteile entscheiden mit, ob
die bisherigen Ergebnisse tragen.

**Was du tust.** Du siehst jeweils eine Passage aus einer Quelle und eine
Aussage, die sich auf sie beruft. Du entscheidest: Steht alles, was die Aussage
behauptet, in der Passage? Ganz, teilweise oder gar nicht. Dein eigenes Wissen
zählt dabei nicht, nur die Passage. Fachwissen brauchst du nicht. Die Fälle sind
auf Deutsch und Englisch.

**Wie viel Zeit.** Etwa 20 Minuten für den Leitfaden, dann 230 Fälle. Wir
schätzen etwa 45 Sekunden pro Fall, zusammen rund 3 Stunden, gern über mehrere
Tage verteilt. Die Schätzung ist nicht gemessen; das Werkzeug misst die Zeit mit.

**Wie.** Im Browser auf deinem eigenen Rechner, wenn du Node.js installieren
kannst, sonst in einer Tabelle (Excel, Numbers oder LibreOffice). Die Anleitung
steht hier: [anleitung.md](anleitung.md).

**Eine Bitte.** Sprich während der Arbeit nicht mit den anderen über die Fälle.
Es geht gerade darum, ob ihr unabhängig zum selben Urteil kommt.

**Was mit deinen Urteilen passiert.** Gespeichert werden nur die Kennung des
Falls, dein Urteil, ob du unsicher warst, deine Begründung und die Zeit. Die
Ergebnisse werden veröffentlicht, auch wenn sie zeigen, dass der Maßstab nicht
trägt. Dein Name erscheint nur, wenn du zustimmst.

[Was die Person dafür bekommt, falls etwas.]

Bis wann: [Datum]. Bei Fragen: [Kontakt].

Danke!
[Name]

---

## Für die Projektleitung

- Jede Person bekommt ein Kürzel, etwa ihre Initialen. Die Urteile landen in
  `benchmark/annotations/1.0-a.KÜRZEL.jsonl` und `1.0-b.KÜRZEL.jsonl`.
- Für die Arbeit in einer Tabelle:
  `node benchmark/annotate.mjs --sample benchmark/annotations/1.0-a.json --export-csv 1.0-a.local.csv`,
  ebenso für `1.0-b`. Zurück mit `--annotator KÜRZEL --import-csv DATEI`. Die
  Tabellen enthalten die Texte der Fälle und werden nicht committet.
- Sag den Annotatoren nicht, wie `1.0-b` gezogen wurde. Wüssten sie, dass alle
  55 Aussagen dort nach dem Modellpanel korrekt sind, wären sie nicht mehr
  blind.
- Die schlichtende Person beginnt erst, wenn beide fertig sind:
  `--annotator KÜRZEL --adjudicate AB,CD`.
