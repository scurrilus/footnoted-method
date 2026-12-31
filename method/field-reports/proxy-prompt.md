# Trial run with a model

A trial of the guide before people try it. The agent gets a copy of this
repository and this prompt, and nothing else: no instruction files of its own,
no memory of earlier sessions. Use an agent of a provider other than the one that
wrote most of this repository. It needs to read files, run commands and open web
pages.

Run it for five questions, one session each. Collect its reports and the files
it wrote. Fix the guide where it went wrong, then report the trial in this
folder as a trial with a model.

## Prompt

```
You are testing whether a written method can be followed by someone who has
only its documentation. The repository in your working folder contains it.

1. Read method/apply.md and follow it exactly to answer this question:
   QUESTION
   Use only sources that anyone can open for free (access setting "open").
2. Do not read any other file of the repository unless apply.md or a file it
   links to sends you there. Do not use what you know about this project.
3. For step 6, the second check, do not check your own text. Stop and write
   "SECOND CHECK NEEDED" with the path of your file. It will be checked in a
   separate session.
4. Then fill in method/apply-report.md. Under "Where it did not work", list every
   point where the guide was unclear, contradicted a rule, or did not match what
   the tool did. Quote the sentence of the guide. Report what happened, not
   what you think the authors meant.

Write your text to field-trial/TEXT.md and your report to field-trial/REPORT.md.
```

## Second session: the check

```
You check a sourced text. Read benchmark/guideline.md. Then judge every sentence
of field-trial/TEXT.md against its quote, as method/apply.md step 6 describes,
and add your findings under "## Checks". You did not write the text. Do not
change the text itself.
```

After that, the first session continues with step 7.
