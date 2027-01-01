import Link from 'next/link'
import { CHECK, pilot, REPO, rules, SITE, version } from '../lib/content'

export const metadata = { alternates: { canonical: '/' } }

const STEPS = [
  ['Gather', 'Open the sources and hand over quotes, word for word.', 'fm-11'],
  ['Write', 'Give every sentence its own reference and quote.', 'fm-01'],
  ['Check', 'Someone who did not write the text compares every sentence with its quote.', 'fm-15'],
  ['Correct', 'Change what is not covered, check it again, remove what still fails.', 'fm-15'],
]

const OPEN = [
  ['People as the standard', 'So far, models have judged models. People have to confirm the standard they judge by. A guideline, an annotation tool and two samples of 230 cases are ready. Nobody has annotated yet.'],
  ['Use by others', 'The rules come from one archive. Someone outside has to apply them with nothing but this documentation. A guide and a report form are ready. Nobody outside has used them yet.'],
  ['A tool', 'A format and a command that checks your own text exist. Its number check flagged 23 of 586 sound statements and found 19 of 150 errors in texts that models wrote. It has not been used on a real text yet.'],
  ['Harder tests', 'Harder cases exist now: 1,328 from 130 texts that models wrote, 30 % of them sealed. Three readers ran on the public part. With the rules, all three found more planted errors, but only one found more natural errors, and all three objected to more sound statements. The sealed part has not been read. The comparison with writers who check their own text is built but has not run.'],
]

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'TechArticle',
  headline: 'The Footnoted Method',
  url: `${SITE}/`,
  version,
  inLanguage: 'en',
  license: 'https://creativecommons.org/licenses/by/4.0/',
  isBasedOn: REPO,
}

/** The example of FM-15, filled in like a form. */
function Record() {
  return (
    <figure className="record">
      <figcaption>
        <b>Check record</b>
        <span>Invented example from FM-15</span>
      </figcaption>
      <dl>
        <div>
          <dt>Quote from the source</dt>
          <dd className="quote">“Traffic fell by 57 % on the first bridge, 73 % on the second and <mark>82 % on the third</mark>.”</dd>
        </div>
        <div>
          <dt>Sentence as written</dt>
          <dd>Traffic on the bridges fell by 57 % to <del>73 %</del>.<sup>1</sup></dd>
        </div>
        <div className="finding">
          <dt>Finding by the second reader</dt>
          <dd>The third bridge is missing.</dd>
        </div>
        <div>
          <dt>Corrected</dt>
          <dd>Traffic on the bridges fell by 57 % to <ins>82 %</ins>.<sup>1</sup></dd>
        </div>
      </dl>
      <p className="stamp">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 10.5 4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        Checked again: covered
      </p>
    </figure>
  )
}

export default function Home() {
  const width = (value) => ({ width: `${(Number(value) / 15) * 100}%` })
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="hero">
        <div className="wrap">
          <div>
            <h1>Every sentence, checked against its source</h1>
            <p className="lead">
              The Footnoted Method is an open set of rules for texts that readers can verify, whether a person or a model wrote them.
            </p>
            <p className="actions">
              <Link className="button" href="/method/">Read the {rules.length} rules</Link>
              <Link className="button quiet" href="/results/">See the pilot results</Link>
            </p>
            <p className="status">Version {version}, public draft. Free to use under CC BY 4.0.</p>
          </div>
          <Record />
        </div>
      </section>

      <section className="wrap">
        <h2>Four steps, and the third one matters most</h2>
        <p className="intro">A text that was only written with the rules in mind has not been checked. That takes a second reader.</p>
        <ol className="steps">
          {STEPS.map(([name, text, rule], i) => (
            <li key={name} className={i === 2 ? 'core' : undefined}>
              <b>{i + 1}. {name}</b>
              <p>{text}</p>
              <Link href={`/method/${rule}/`}>{rule.toUpperCase()}</Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="tint">
        <div className="wrap evidence">
          <div>
            <h2>What the pilot found</h2>
            <p>
              A second reader checked and corrected 50 texts. The share of sentences objected to fell
              by {pilot.change.slice(1)} points (95 % interval {pilot.high.slice(1)} to {pilot.low.slice(1)}).
            </p>
            <p>
              Rules alone did not do that. Texts written with the rules in the prompt had {pilot.withRules} % of
              sentences objected to, texts without them {pilot.without} %.
            </p>
            <p className="caveat">
              <b>How far this goes:</b> an AI model was the judge, not a person. Many corrections only removed a side
              detail, and one turned a correct number into a wrong one.
            </p>
            <p><Link href="/results/">Read the full report, including its limits</Link></p>
          </div>
          <figure className="bars">
            <figcaption>Sentences objected to</figcaption>
            <div className="bar">
              <span>Before the second check</span>
              <div><i className="before" style={width(pilot.before)} /><b>{pilot.before} %</b></div>
              <small>{pilot.hitBefore} of {pilot.allBefore} sentences</small>
            </div>
            <div className="bar">
              <span>After the second check</span>
              <div><i style={width(pilot.after)} /><b>{pilot.after} %</b></div>
              <small>{pilot.hitAfter} of {pilot.allAfter} sentences</small>
            </div>
          </figure>
        </div>
      </section>

      <section className="wrap">
        <h2>{rules.length} rules, each with a permanent number</h2>
        <p className="intro">
          Every rule states its reason, an example, a counterexample, how to check it and what speaks for it so far.
          You can cite a rule by its number.
        </p>
        <ul className="rules">
          {rules.map((r) => (
            <li key={r.id}>
              <Link href={`/method/${r.slug}/`}>
                <span className="id">{r.id}</span>
                <b>{r.title}</b>
                <small>{CHECK[r.check]}</small>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="tint">
        <div className="wrap">
          <h2>What is missing before version 1.0</h2>
          <p className="intro">The method holds itself to its own rules, so it does not claim more than has been shown.</p>
          <dl className="open">
            {OPEN.map(([name, text]) => (
              <div key={name}><dt>{name}</dt><dd>{text}</dd></div>
            ))}
          </dl>
        </div>
      </section>

      <section className="wrap close">
        <div>
          <h2>Where it comes from</h2>
          <p>
            The rules were learned while building <a href="https://footnoted.net/">footnoted.net</a>, a German archive in
            which every entry names its sources. The archive will also be the first user of the published method.
          </p>
        </div>
        <div>
          <h2>Object to it</h2>
          <p>
            If a rule is wrong or an example does not hold, <a href={`${REPO}/issues`}>open an issue</a>. Rules, cases and
            results are in <a href={REPO}>one public repository</a>.
          </p>
        </div>
      </section>
    </>
  )
}
