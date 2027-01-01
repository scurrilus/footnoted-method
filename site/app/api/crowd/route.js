// Turns a finished package of the crowd annotation into a GitHub issue, for
// people without a GitHub account. It stores nothing itself. It only runs if
// CROWD_ISSUES is "on" and CROWD_ISSUE_TOKEN holds a token that may open issues
// in the repository (CROWD_ISSUE_REPO, by default the method's own).
//
// The protections follow the report form of footnoted.net: only requests from
// this site, a size limit, a field that only programs fill in, a minimum time
// on the package, and at most three submissions per address in ten minutes.
import manifest from '../../../../benchmark/annotations/1.0-b-crowd.json'
import { formIssue } from '../../../../benchmark/crowd-lib.mjs'

export const dynamic = 'force-dynamic'

const MAX_BYTES = 40000
// Twelve cases in less than a minute are not read.
const MIN_SECONDS = 60
const RATE = { count: 3, windowMs: 10 * 60 * 1000 }
const senders = new Map()

/** Counts a submission of an address; false if it is over the limit. Kept in memory per instance only. */
function inRate(ip, now = Date.now()) {
  const recent = (senders.get(ip) ?? []).filter((t) => now - t < RATE.windowMs)
  if (recent.length >= RATE.count) return false
  recent.push(now)
  senders.set(ip, recent)
  if (senders.size > 1000) for (const [k, ts] of senders) if (ts.every((t) => now - t >= RATE.windowMs)) senders.delete(k)
  return true
}

const answer = (status, data) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })

export async function POST(request) {
  if (process.env.CROWD_ISSUES !== 'on' || !process.env.CROWD_ISSUE_TOKEN) return answer(503, { error: 'The form is switched off. Please use GitHub.' })
  // Another site must not make a visitor's browser send here.
  const site = request.headers.get('sec-fetch-site')
  const origin = request.headers.get('origin')
  if (site ? site !== 'same-origin' : origin && origin !== new URL(request.url).origin) return answer(403, { error: 'Only from this site.' })
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BYTES) return answer(413, { error: 'Too large.' })
  let data
  try {
    data = JSON.parse(await request.text())
  } catch {
    return answer(400, { error: 'Not JSON.' })
  }
  if (data?.website) return answer(400, { error: 'Not accepted.' })
  const seconds = (Array.isArray(data?.answers) ? data.answers : []).reduce((n, a) => n + (Number(a?.s) || 0), 0)
  if (seconds < MIN_SECONDS) return answer(400, { error: 'That was too fast to have read the cases.' })
  const issue = formIssue(data, manifest)
  if (issue.error) return answer(400, { error: issue.error })
  const ip = request.headers.get('x-real-ip')?.trim() || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  if (ip && !inRate(ip)) return answer(429, { error: 'Too many submissions from this address. Please try again later.' })
  const repo = process.env.CROWD_ISSUE_REPO || 'scurrilus/footnoted-method'
  const res = await fetch(`https://api.github.com/repos/${repo}/issues`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.CROWD_ISSUE_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'User-Agent': 'footnoted-method-crowd',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify({ title: issue.title, body: issue.body }),
  }).catch(() => null)
  if (!res?.ok) {
    // Without the verdicts: the log is no place for what people sent.
    console.error(`crowd: GitHub answered ${res?.status ?? 'not at all'}`)
    return answer(502, { error: 'GitHub did not accept it. Please try again, or use GitHub directly.' })
  }
  const created = await res.json().catch(() => ({}))
  return answer(201, { url: created.html_url ?? null })
}
