'use client'
// The crowd annotation: a short introduction, two practice cases with feedback,
// then one package of twelve cases. The verdicts go back as a GitHub issue, which
// can only be opened once every case is answered. Nothing is sent anywhere else;
// progress is kept in this browser only.
import { useEffect, useMemo, useState } from 'react'

const FORM = 'crowd-1'
const REASON = 250
// GitHub refuses longer addresses for a new issue. Longer answers go through the clipboard.
const MAX_URL = 7500
const VERDICTS = [
  ['fully', 'Fully', 'Everything the statement claims is in the passage.'],
  ['partly', 'Partly', 'Some of it is there, but the statement claims more or something different.'],
  ['not', 'Not', 'The passage does not support the statement, or contradicts it.'],
]
// Invented, as the examples in the rules are.
const PRACTICE = [
  {
    id: 'practice-1', title: 'Annual Traffic Report (invented)', context: '', passage: 'The flood damaged several houses near the mill.',
    statement: 'The flood destroyed the houses around the mill.', answer: 'partly',
    why: '"Damaged" became "destroyed", and "several houses" became all of them. Both say more than the passage.',
  },
  {
    id: 'practice-2', title: 'Northam Gazette (invented)', context: '', passage: 'Since the tolls were introduced in March 2024, fewer cars have crossed the river.',
    statement: 'Fewer cars have crossed the river since tolls came in.', answer: 'fully',
    why: 'Other words, and the date is left out. That does not change the claim, so the passage supports it fully.',
  },
]

/** The package that has the fewest issues so far, read from GitHub's search. A random one if that fails. */
async function choosePackage(data, repo) {
  const random = () => data.packages[Math.floor(Math.random() * data.packages.length)].id
  try {
    const q = encodeURIComponent(`repo:${repo.replace('https://github.com/', '')} in:title "[${data.name}]"`)
    const res = await fetch(`https://api.github.com/search/issues?q=${q}&per_page=100`)
    if (!res.ok) return random()
    const count = new Map(data.packages.map((p) => [p.id, 0]))
    for (const item of (await res.json()).items ?? []) {
      const m = /package (P\d+)/.exec(item.title)
      if (m && count.has(m[1])) count.set(m[1], count.get(m[1]) + 1)
    }
    const least = Math.min(...count.values())
    const ids = [...count].filter(([, n]) => n === least).map(([id]) => id)
    return ids[Math.floor(Math.random() * ids.length)]
  } catch {
    return random()
  }
}

function Case({ c, value, onAnswer, feedback }) {
  const [unsure, setUnsure] = useState(value?.u ?? false)
  const [reason, setReason] = useState(value?.r ?? '')
  const [start] = useState(() => Date.now())
  // Time on this case adds to the time of an earlier visit, so that changing an answer does not look hasty.
  const answer = (v) => onAnswer({ v, u: unsure, r: reason.replace(/`/g, "'"), s: (value?.s ?? 0) + Math.round((Date.now() - start) / 1000) })
  useEffect(() => {
    const key = (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.target.tagName === 'TEXTAREA' || (e.target.tagName === 'INPUT' && e.target.type === 'text')) return
      const v = VERDICTS[Number(e.key) - 1]
      if (v) answer(v[0])
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  return (
    <div className="crowd-case" lang={c.lang}>
      <p className="crowd-source">Source: {c.url ? <a href={c.url} rel="noopener">{c.title}</a> : c.title}{c.license ? ` (${c.license})` : ''}</p>
      {c.context && <p className="crowd-context"><span>Text before the passage, only to tell who or what is meant:</span> {c.context}</p>}
      <blockquote className="crowd-passage"><span>Passage</span>{c.passage}</blockquote>
      <p className="crowd-statement"><span>Statement</span>{c.statement}</p>
      {!feedback && (
        <div className="crowd-extra">
          <label><input type="checkbox" checked={unsure} onChange={(e) => setUnsure(e.target.checked)} /> I am unsure</label>
          <label className="crowd-reason">
            <span>What is not covered, or why? (optional, up to {REASON} characters)</span>
            <textarea rows={4} maxLength={REASON} value={reason} onChange={(e) => setReason(e.target.value)} />
            <small>{reason.length} / {REASON}</small>
          </label>
        </div>
      )}
      <div className="crowd-verdicts">
        {VERDICTS.map(([v, label, help], i) => (
          <button key={v} type="button" className={value?.v === v ? 'chosen' : ''} onClick={() => answer(v)}>
            <b>{i + 1} · {label}</b><span>{help}</span>
          </button>
        ))}
      </div>
      {feedback}
    </div>
  )
}

export default function Annotate({ data, repo }) {
  const key = `fm-${data.name}`
  const [state, setState] = useState(null)
  const [practice, setPractice] = useState({ i: 0, answer: null })
  // The form: null before sending, then 'sending', { url } on success or { error }.
  const [sent, setSent] = useState(null)
  const [trap, setTrap] = useState('')
  useEffect(() => {
    // A stored state that no longer fits the packages starts over.
    const fresh = { step: 'intro', answers: {} }
    try {
      const s = JSON.parse(localStorage.getItem(key))
      const ok = s && ['intro', 'practice', 'cases', 'summary'].includes(s.step) && typeof s.answers === 'object' && s.answers !== null
        && (s.package === undefined || data.packages.some((p) => p.id === s.package))
        && (!['cases', 'summary'].includes(s.step) || s.package !== undefined)
      setState(ok ? s : fresh)
    } catch {
      setState(fresh)
    }
  }, [key, data])
  useEffect(() => {
    if (state) localStorage.setItem(key, JSON.stringify(state))
  }, [key, state])
  const pkg = useMemo(() => data.packages.find((p) => p.id === state?.package), [data, state?.package])
  const ids = useMemo(() => pkg?.order ?? [], [pkg])
  if (!state) return <p>Loading…</p>

  if (state.step === 'intro') {
    return (
      <div className="crowd-intro">
        <p className="intro">
          You will see twelve short cases. Each has a passage from a source and a statement that cites it. For each, decide
          whether the passage supports the statement. It takes about ten minutes. You need no special knowledge.
        </p>
        <h2>Three verdicts</h2>
        <ul>{VERDICTS.map(([v, label, help]) => <li key={v}><b>{label}:</b> {help}</li>)}</ul>
        <h2>Four rules</h2>
        <ol>
          <li>Only the passage counts. The text before it only tells you who or what is meant.</li>
          <li>Your own knowledge does not count. A true statement that the passage does not carry is not supported.</li>
          <li>Other words, a shorter version and a correct conversion are fine.</li>
          <li>Every added detail must be in the passage: a year, a place, a cause, an adjective. Leaving out “about”, “estimated” or “according to” makes a claim stronger.</li>
        </ol>
        <p>The full standard is in the <a href={`${repo}/blob/main/benchmark/guideline.md`}>guideline</a>. Please do not discuss the cases with others until you are done: what matters is whether people judge alike on their own.</p>
        <h2>What happens with your verdicts</h2>
        <p>
          At the end, your verdicts go into a public issue on GitHub: under your own GitHub account, or without one through this
          site. It holds only the ids of the cases and your answers. Before the cases start, the page asks GitHub which package of cases has the fewest
          answers so far; GitHub then sees your IP address. Your progress is kept in this browser&apos;s local storage and
          nowhere else. See <a href="/privacy/">privacy</a>. The results are published, also if they show that the standard
          does not hold.
        </p>
        <p className="actions"><button type="button" className="crowd-go" onClick={() => setState({ ...state, step: 'practice' })}>Start with two practice cases</button></p>
      </div>
    )
  }

  if (state.step === 'practice') {
    const c = PRACTICE[practice.i]
    const done = practice.answer !== null
    const right = practice.answer === c.answer || (c.answer !== 'fully' && practice.answer && practice.answer !== 'fully')
    return (
      <div>
        <p className="crowd-progress">Practice {practice.i + 1} of {PRACTICE.length}. These do not count.</p>
        <Case key={c.id} c={c} value={done ? { v: practice.answer } : null} onAnswer={(a) => !done && setPractice({ ...practice, answer: a.v })}
          feedback={done && (
            <div className={`crowd-feedback ${right ? 'good' : 'bad'}`}>
              <p><b>{right ? 'Yes.' : `This one is “${c.answer}”.`}</b> {c.why}</p>
              {practice.i + 1 >= PRACTICE.length && <p className="crowd-note">The next button asks GitHub which package of cases has the fewest answers so far.</p>}
              <button type="button" className="crowd-go" onClick={async () => {
                if (practice.i + 1 < PRACTICE.length) return setPractice({ i: practice.i + 1, answer: null })
                const id = state.package ?? (await choosePackage(data, repo))
                setState({ ...state, step: 'cases', package: id, at: 0 })
              }}>{practice.i + 1 < PRACTICE.length ? 'Next practice case' : 'Start the twelve cases'}</button>
            </div>
          )} />
      </div>
    )
  }

  const answered = ids.filter((id) => state.answers[id])
  if (state.step === 'cases' && state.at < ids.length) {
    const id = ids[state.at]
    // A case opened from the summary goes back to the summary once it is answered.
    const after = state.editing ? { step: 'summary', editing: false } : { at: state.at + 1 }
    return (
      <div>
        <p className="crowd-progress">Case {state.at + 1} of {ids.length}</p>
        <Case key={id} c={data.cases[id]} value={state.answers[id]} onAnswer={(a) => setState({ ...state, answers: { ...state.answers, [id]: a }, ...after })} />
        <p className="crowd-nav">
          {state.at > 0 && !state.editing && <button type="button" className="crowd-back" onClick={() => setState({ ...state, at: state.at - 1 })}>Back</button>}
          {state.answers[id] && <button type="button" className="crowd-back" onClick={() => setState({ ...state, ...after })}>{state.editing ? 'Keep this answer' : 'Next'}</button>}
        </p>
      </div>
    )
  }

  const complete = answered.length === ids.length
  const body = [
    'My verdicts for the crowd annotation of the Footnoted Method. Please do not edit the block below.',
    '',
    '```json',
    JSON.stringify({ form: FORM, sample: data.name, package: pkg.id, answers: ids.map((id) => ({ id, ...state.answers[id] })) }),
    '```',
  ].join('\n')
  const title = encodeURIComponent(`[${data.name}] package ${pkg.id}`)
  const url = `${repo}/issues/new?title=${title}&body=${encodeURIComponent(body)}`
  const long = url.length > MAX_URL
  const shortUrl = `${repo}/issues/new?title=${title}&body=${encodeURIComponent('Please paste your verdicts here: they were copied to the clipboard on the previous page.\n\n')}`
  // A random id kept in this browser, the only way to tell two form submissions of one person apart.
  const participant = () => {
    let id = localStorage.getItem('fm-participant')
    if (!id) {
      id = crypto.randomUUID().toLowerCase()
      localStorage.setItem('fm-participant', id)
    }
    return id
  }
  const sendForm = async () => {
    setSent('sending')
    try {
      const res = await fetch('/api/crowd/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ package: pkg.id, participant: participant(), website: trap, answers: ids.map((id) => ({ id, ...state.answers[id] })) }),
      })
      const out = await res.json().catch(() => ({}))
      setSent(res.ok ? { url: out.url } : { error: out.error ?? `The server answered ${res.status}.` })
    } catch {
      setSent({ error: 'The server could not be reached.' })
    }
  }
  const sendLong = async () => {
    try {
      await navigator.clipboard.writeText(body)
    } catch {
      // Without clipboard access, the text field below still holds the answers for copying by hand.
    }
    window.open(shortUrl, '_blank', 'noopener')
  }
  return (
    <div>
      <p className="intro">{complete ? 'Done. Thank you.' : `${ids.length - answered.length} cases are not answered yet.`}</p>
      <ol className="crowd-summary">
        {ids.map((id, i) => (
          <li key={id}>
            <button type="button" className="crowd-back" onClick={() => setState({ ...state, step: 'cases', at: i, editing: true })}>{data.cases[id].statement.slice(0, 90)}…</button>
            {' '}<b>{state.answers[id]?.v ?? 'open'}</b>
          </li>
        ))}
      </ol>
      {sent?.url !== undefined ? (
        <div className="crowd-feedback good">
          <p><b>Sent. Thank you.</b> {sent.url ? <>Your verdicts are in <a href={sent.url}>this issue</a>.</> : 'Your verdicts are on GitHub.'}</p>
        </div>
      ) : (
        <>
          <p>You can change your answers above until you send them. There are two ways to send them:</p>
          <ul>
            <li><b>Without a GitHub account:</b> this site opens the issue for you, under the project&apos;s account. It sends your verdicts, a random id kept in this browser and, for a limit against spam, your IP address to the site&apos;s server.</li>
            <li><b>With a GitHub account:</b> GitHub opens with your verdicts filled in. Check that you are signed in, then press “Create”.</li>
          </ul>
          {/* Only programs fill in this field. */}
          <label className="crowd-trap" aria-hidden="true">Website <input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} /></label>
          <p className="actions">
            {!complete && <button type="button" className="crowd-go" disabled>Answer every case first</button>}
            {complete && <button type="button" className="crowd-go" disabled={sent === 'sending'} onClick={sendForm}>{sent === 'sending' ? 'Sending…' : 'Send without a GitHub account'}</button>}
            {complete && !long && <a className="crowd-go quiet" href={url} rel="noopener">Send as a GitHub issue</a>}
            {complete && long && <button type="button" className="crowd-go quiet" onClick={sendLong}>Copy my verdicts and open GitHub</button>}
          </p>
          {sent?.error && <div className="crowd-feedback bad"><p>{sent.error}</p></div>}
        </>
      )}
      {complete && long && sent?.url === undefined && (
        <div className="crowd-long">
          <p>Your explanations are too long to fill into GitHub directly. The button copies your verdicts to the clipboard and opens a new issue. Paste them into its text field, then press “Create”. If the copy does not work, copy the text below by hand.</p>
          <textarea readOnly rows={6} value={body} onFocus={(e) => e.target.select()} />
        </div>
      )}
    </div>
  )
}
