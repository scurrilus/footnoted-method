# Anleitung für Annotatorinnen und Annotatoren

Danke, dass du mitmachst. Du beurteilst kurze Fälle: eine Passage aus einer
Quelle und eine Aussage, die sich auf sie beruft. Die Frage ist immer dieselbe:
Steht alles, was die Aussage behauptet, in der Passage?

Du brauchst kein Fachwissen und musst nichts recherchieren. Im Gegenteil: Dein
eigenes Wissen zählt nicht, nur die Passage.

## Bevor du anfängst

1. Lies den [Leitfaden](../guideline.de.md). Das dauert etwa 20 Minuten. Die
   Beispiele sind der wichtigste Teil.
2. Plane etwa 45 Sekunden pro Fall ein, bei 240 Fällen also rund 3 bis 4 Stunden.
   Mach Pausen. Dein Fortschritt wird nach jedem Fall gespeichert.
3. Sprich während der Arbeit nicht mit anderen Annotatoren über die Fälle. Es
   geht gerade darum, ob ihr unabhängig voneinander zum selben Urteil kommt.

## Im Browser

Du bekommst von der Projektleitung einen Befehl wie diesen (dein Kürzel statt AB):

```
node benchmark/annotate.mjs --sample benchmark/annotations/1.0.json --annotator AB --lang de
```

Öffne danach http://localhost:4321 im Browser.

- **1**, **2** oder **3** wählt `fully`, `partly` oder `not`, und der nächste Fall
  erscheint.
- **u** setzt das Häkchen „unsicher“.
- Eine Begründung ist freiwillig. Bei einem Einwand hilft sie bei der späteren
  Schlichtung.
- Mit „Zurück“ kannst du ein Urteil ändern. Es zählt das letzte.
- Oben rechts öffnet sich der Leitfaden.

## In einer Tabelle

Ohne Node.js bekommst du eine Datei `….local.csv`, die du in Excel, Numbers oder
LibreOffice öffnest. Fülle drei Spalten aus:

- `verdict`: `fully`, `partly` oder `not`
- `unsure`: ein `x`, wenn du unsicher bist
- `reason`: freiwillig, was nicht gedeckt ist

Ändere die anderen Spalten nicht und schicke die Datei als CSV zurück. Die Datei
enthält fremde Texte. Gib sie nicht weiter.

## Was mit deinen Urteilen passiert

Gespeichert werden nur die Kennung des Falls, dein Urteil, das Häkchen, deine
Begründung und die Zeit. Dein Name wird nur mit deiner Zustimmung veröffentlicht.
Die Ergebnisse werden veröffentlicht, auch wenn sie zeigen, dass der Maßstab
nicht trägt.
