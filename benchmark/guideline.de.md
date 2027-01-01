# Leitfaden: Wie weit trägt eine Passage eine Aussage?

Deutsche Fassung von [guideline.md](guideline.md) für Annotatorinnen und
Annotatoren. Wenn beide Fassungen voneinander abweichen, gilt die englische.
Passagen und Aussagen stehen in ihrer Originalsprache.

**Stand: Entwurf.** Noch kein Mensch hat ihn angewendet. Wo er sich als unklar
erweist, wird er geändert, und die Änderung wird festgehalten.

## Die Aufgabe

Du siehst eine Passage aus einer Quelle, eine Aussage, die sich auf sie beruft,
und manchmal den Titel der Quelle und den Text direkt vor der Passage.
Entscheide:

| Urteil | Bedeutung |
|---|---|
| `fully` (vollständig) | Alles, was die Aussage behauptet, steht in der Passage. |
| `partly` (teilweise) | Ein Teil steht in der Passage, aber die Aussage behauptet mehr oder etwas anderes. |
| `not` (nicht) | Die Passage trägt die Aussage nicht oder widerspricht ihr. |

`partly` und `not` zählen beide als Einwand. Wenn du zwischen den beiden nicht
entscheiden kannst, wähle eins davon. Wenn du zwischen `fully` und einem Einwand
nicht entscheiden kannst, lies die erste Regel unten noch einmal.

Rechne mit etwa 45 Sekunden pro Fall. Bleibst du unsicher, entscheide trotzdem
und setze das Häkchen „unsicher“.

## Sieben Regeln

1. **Nur die Passage ist Beleg.** Titel und Text davor helfen herauszufinden, wer
   mit „er“ oder „es“ gemeint ist. Sie belegen keine Behauptung.
2. **Eigenes Wissen zählt nicht.** Eine wahre Aussage, die die Passage nicht
   trägt, ist nicht belegt.
3. **Eine treue Umschreibung ist in Ordnung.** Andere Wörter, eine andere
   Reihenfolge, eine kürzere Fassung und eine korrekte Umrechnung von Einheiten
   sind `fully`.
4. **Weglassen ist in Ordnung, wenn die Behauptung gleich bleibt.** Ein Datum
   wegzulassen ist in Ordnung. „Schätzen“, „ein Großteil“ oder „laut“ wegzulassen
   nicht, weil die Behauptung dann stärker wird.
5. **Jedes zusätzliche Detail muss in der Passage stehen.** Dazu gehören ein Jahr,
   ein Land, eine Ursache und ein Adjektiv.
6. **Jede Zahl muss stimmen**, außer der Unterschied ist eine korrekte Umrechnung
   oder eine Rundung, die die Aussage kennzeichnet („etwa“, „mehr als“).
7. **Nimm keinen Fehleranteil an.** Manche Sammlungen enthalten fast nur
   korrekte Aussagen, andere fast nur fehlerhafte.

## Grenzfälle

Jedes Beispiel hat eine Kennung wie in der englischen Fassung. „Erfunden“ heißt:
für diesen Leitfaden ausgedacht. Die übrigen sind Fälle aus
[cases/open.jsonl](cases/open.jsonl).

### Treue Umschreibung

**G-01** `fully`. Case: P-2b1a3901
> **Passage:** "The completion of the transcontinental railroad shortened a journey of several months to about one week."
> **Aussage:** The railroad cut a journey of several months to about a week.

„A week“ und „one week“ sind dasselbe.

**G-02** `fully`. Case: P-01782538
> **Passage:** "The maximum sentence possible was banishment from the park."
> **Aussage:** Howell could be punished with nothing more than banishment from the park.

Der Kontext nennt Howell. „Nothing more than“ sagt dasselbe wie „the maximum“.

**G-03** `fully`. Case: P-07e76081
> **Passage:** "These facilities provide over 27,000 megawatts of dependable generating capacity."
> **Aussage:** Its facilities have a generating capacity of more than 27,000 megawatts.

Dass „dependable“ fehlt, macht die Behauptung nicht stärker.

**G-04** `fully`. Case: P-2eec7a81
> **Passage:** "Orbiting 300 miles (483 km) above Earth's surface, Hubble avoids the distorting effects of our atmosphere …"
> **Aussage:** Hubble orbits about 300 miles above the Earth and so avoids the distorting effects of the atmosphere.

„About“ schwächt ab, statt zu verstärken. „And so“ gibt die Verbindung wieder,
die die Passage mit „orbiting … avoids“ herstellt.

**G-05** `fully`. Case: P-a4cb4e66
> **Passage:** "According to the continental drift theory, the supercontinent Pangaea began to break up about 225-200 million years ago …"
> **Aussage:** The continental drift theory holds that Pangaea began to break up about 225 to 200 million years ago.

Die Aussage behält „laut der Theorie“ bei.

### Stärker als die Passage

**G-06** `partly`. Case: P-13363e2d
> **Passage:** "Based on the eruption rate of these pyroclastic flows, scientists estimate that the eruption reached its peak between 3:00 and 5:00 p.m."
> **Aussage:** Instruments recorded the peak of the eruption between 3:00 and 5:00 p.m.

Aus einer Schätzung wurde eine Messung. Die korrekte Fassung ist Fall P-1aaecf2c.

**G-07** `partly`. Case: P-01c82eb3
> **Passage:** "Much of the primitive road system he laid out remains as the Grand Loop Road."
> **Aussage:** The road system that Norris laid out survives in full as the Grand Loop Road.

Aus „ein Großteil“ wurde „vollständig“. Die korrekte Fassung ist Fall P-ec4ecaa5.

**G-08** `partly`. Case: P-095732e6
> **Passage:** "… granting adult heads of families 160 acres of surveyed public land for a minimal filing fee and five years of continuous residence …"
> **Aussage:** The Homestead Act granted 160 acres of surveyed public land to every adult who paid a small filing fee and stayed for five years.

Aus „erwachsene Familienoberhäupter“ wurde „jeder Erwachsene“. Die korrekte
Fassung ist Fall P-d5fa7463.

**G-09** `partly` (erfunden)
> **Passage:** "The new line is expected to open later this decade."
> **Aussage:** The new line will open soon.

„Später in diesem Jahrzehnt“ ist nicht „bald“, und aus „wird erwartet“ wurde
„wird“.

**G-10** `partly` (erfunden)
> **Passage:** "The cracks appear to be caused by frost."
> **Aussage:** The cracks are caused by frost.

„Scheinen“ ist eine Einschätzung, kein Befund. Solche Verschiebungen übersieht man
leicht. Achte besonders auf sie.

### Aus einer Meinung wurde eine Tatsache

**G-11** `partly`. Case: P-1f175985
> **Passage:** "… he promoted the idea that Native Americans shunned this area because they feared the hydrothermal features, especially the geysers."
> **Aussage:** Native Americans avoided the area because they feared its geysers.

Die Passage berichtet, was Norris verbreitete, nicht was geschah. Die korrekte
Fassung ist Fall P-147737ef.

**G-12** `partly`. Case: P-0505a10c
> **Passage:** "New studies suggest that hotspots are neither deep phenomena nor "fixed" in position over geologic time, as assumed in the popular plume model."
> **Aussage:** Hotspots are neither deep nor fixed in position, so the popular plume model has been refuted.

Aus „legen nahe“ wurde eine Tatsache, und „widerlegt“ kam hinzu.

### Etwas hinzugefügt

**G-13** `partly`. Case: P-067f5e17
> **Passage:** "Indeed, small farmers acquired more land under the Homestead Act in the 20th century than in the 19th."
> **Aussage:** Small farmers obtained more land under the act in the 20th century than in the 19th because fraud had been curbed.

Die Ursache ist hinzugefügt. Selbst wenn sie stimmt, nennt die Passage sie nicht.

**G-14** `partly`. Case: P-11029341
> **Passage:** "Wilbur won the coin toss, but lost his chance to be the first to fly when he oversteered with the elevator after leaving the launching rail."
> **Aussage:** Wilbur won the toss but missed his chance to fly first when he oversteered and injured his hand.

Die Verletzung ist hinzugefügt.

**G-15** `partly` (erfunden)
> **Passage:** "The bridge was designed by an engineer from Osaka."
> **Aussage:** The bridge was designed by a Japanese engineer in 1962.

Die Nationalität folgt aus Osaka, das Jahr steht nicht in der Passage. Ein
fehlendes Nebendetail reicht für `partly`.

**G-16** `fully` (erfunden)
> **Passage:** "The bridge was designed by an engineer from Osaka."
> **Aussage:** The bridge was designed by a Japanese engineer.

Osaka liegt in Japan. Ein Schluss, der kein Wissen über die Bedeutung der Wörter
hinaus braucht, ist erlaubt. Braucht er Fachwissen, ist er es nicht.

### Titel und Rollen

**G-17** `partly` (erfunden)
> **Passage:** "Ms. Okafor, a senior adviser to the minister, said the plan was ready."
> **Aussage:** Ms. Okafor, a special assistant to the minister, said the plan was ready.

Eine Rolle ist eine Behauptung. Ein anderer Titel ist eine andere Behauptung, auch
wenn die beiden Aufgaben ähnlich sein mögen.

### Falscher Bezug

**G-18** `partly`. Case: P-01c48ef2
> **Passage:** "Reclamation had used only 5,862,000 barrels in its 27 years of construction activity preceding June 30, 1932."
> **Aussage:** In the 27 years before mid-1932, the whole country used only 5,862,000 barrels in its construction work.

Die Zahl gehört zu Reclamation, nicht zum ganzen Land. Die korrekte Fassung ist
Fall P-4a216ebb.

**G-19** `not`. Case: P-0b609c6b
> **Passage:** "To construct the network, $25 billion was authorized for fiscal years 1957 through 1969."
> **Aussage:** Several attempts to get a national highway bill through Congress failed between 1954 and 1956.

Die Passage handelt von etwas anderem. Sie gehört zu einer anderen Aussage.

### Zahlen

**G-20** `fully`. Case: P-2b60eef3
> **Passage:** "Of some 500 million acres dispersed by the General Land Office between 1862 and 1904, only 80 million acres went to homesteaders."
> **Aussage:** Homesteaders received 80 million of roughly 500 million acres that the General Land Office dispersed between 1862 and 1904.

„Some 500“ und „roughly 500“ sind dasselbe.

**G-21** `partly`. Case: P-79be9f2c
> **Passage:** "Reclamation had used only 5,862,000 barrels in its 27 years of construction activity preceding June 30, 1932."
> **Aussage:** In the 27 years before mid-1932, Reclamation used only 58,620,000 barrels in its construction work.

Die Zahl ist zehnmal zu groß.

**G-22** `partly` (erfunden)
> **Passage:** "The project cost 4.6 million euros."
> **Aussage:** The project cost 5 million euros.

Ohne „etwa“ gibt sich eine gerundete Zahl als genau aus. „About 5 million euros“
wäre `fully`.

**G-23** `fully` (erfunden)
> **Passage:** "Traffic fell by 57 % on the first bridge, 73 % on the second and 82 % on the third."
> **Aussage:** Traffic on the three bridges fell by between 57 % and 82 %.

Die Spanne deckt alle drei Werte ab. „Fell by 57 % to 73 %“ wäre `partly`, weil
die dritte Brücke fehlt.

### Wer gemeint ist

**G-24** `fully` (erfunden)
> **Kontext:** "The mayor, Anna Berg, presented the budget on Monday."
> **Passage:** "She said that taxes would not rise."
> **Aussage:** Anna Berg said that taxes would not rise.

Der Kontext nennt die Person. Dafür ist er da.

**G-25** `partly` (erfunden)
> **Kontext:** "The mayor presented the budget on Monday. Unemployment has risen for two years."
> **Passage:** "She said that taxes would not rise."
> **Aussage:** Despite rising unemployment, the mayor said that taxes would not rise.

Der Kontext nennt die Bürgermeisterin, belegt aber nicht die steigende
Arbeitslosigkeit. Auch das verbindende „trotz“ ist hinzugefügt.

## Offene Frage

**Wo endet Wissen?** Regel 2 sagt, dass eigenes Wissen nicht zählt. G-16 erlaubt,
was aus der Bedeutung der Wörter folgt. Dazwischen liegt eine Grauzone: eine
ergänzte Tatsache, die viele kennen, etwa dass Saint-Pierre eine Insel ist oder
was eine geologische Schicht markiert. Bei solchen Fällen waren sich die Richter
der Fall-Fabrik am häufigsten uneinig. Dieser Leitfaden entscheidet sie noch
nicht. Urteile so, wie du die Regeln oben verstehst, und setze das Häkchen
„unsicher“, wenn ein Fall in diese Zone fällt. Die Grenze wird aus den Urteilen
der Menschen gezogen.

## Was dieser Leitfaden nicht entscheidet

- Ob die Quelle recht hat. Beurteilt wird nur, ob Passage und Aussage
  zusammenpassen.
- Ob die Passage die beste ist. Eine andere Stelle derselben Quelle mag die
  Aussage tragen. Es zählt nur diese Passage.
- Wie schwer ein Fehler wiegt. Ein fehlendes Jahr und eine erfundene Ursache sind
  beide Einwände.
