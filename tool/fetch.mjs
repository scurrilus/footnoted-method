// Opens the pages a text cites, as FM-09 and FM-14 ask: robots.txt is respected,
// and every response is recorded with its date, whatever it was.
import { htmlToText } from './quote.mjs'

export const USER_AGENT = 'footnoted-check (+https://method.footnoted.net)'

/** Whether robots.txt lets any program fetch a path. Reads only the group for "*". */
export function robotsAllow(robots, path) {
  let applies = false
  let inGroup = false
  const rules = []
  for (const raw of String(robots).split('\n')) {
    const line = raw.replace(/#.*/, '').trim()
    const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(line)
    if (!m) continue
    const key = m[1].toLowerCase()
    if (key === 'user-agent') {
      if (!inGroup) applies = false
      inGroup = true
      if (m[2].trim() === '*') applies = true
      continue
    }
    inGroup = false
    if (applies && (key === 'disallow' || key === 'allow') && m[2]) rules.push({ allow: key === 'allow', prefix: m[2].trim() })
  }
  // The longest matching rule wins, as in RFC 9309.
  const match = rules.filter((r) => path.startsWith(r.prefix.replace(/\*$/, ''))).sort((a, b) => b.prefix.length - a.prefix.length)[0]
  return match ? match.allow : true
}

/**
 * Fetches a page. Returns what happened, always with the address and the date:
 * { url, date, status, final_url, text } for a response, { url, date, refused: 'robots' }
 * if robots.txt refuses programs, { url, date, error } if nothing came back.
 * `robots` caches robots.txt per origin.
 */
export async function fetchPage(url, { robots = new Map(), timeout = 20000 } = {}) {
  const date = new Date().toISOString().slice(0, 10)
  let u
  try {
    u = new URL(url)
  } catch {
    return { url, date, error: 'not a valid address' }
  }
  if (!robots.has(u.origin)) {
    try {
      const r = await fetch(`${u.origin}/robots.txt`, { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(timeout) })
      robots.set(u.origin, r.ok ? await r.text() : '')
    } catch {
      robots.set(u.origin, '')
    }
  }
  if (!robotsAllow(robots.get(u.origin), u.pathname)) return { url, date, refused: 'robots' }
  try {
    const res = await fetch(url, { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(timeout) })
    return { url, date, status: res.status, final_url: res.url || url, ...(res.ok ? { text: htmlToText(await res.text()) } : {}) }
  } catch (e) {
    return { url, date, error: e.message }
  }
}

/** Findings for what the fetch recorded (FM-14: a refusal to a program does not prove that a person is refused). */
export function fetchNotes(source, r) {
  if (r.refused) return [{ rule: 'FM-14', status: 'judgement', where: source, message: `robots.txt refuses programs at ${r.url} (${r.date}); open it by hand` }]
  if (r.error) return [{ rule: 'FM-14', status: 'warning', where: source, message: `${r.url} could not be reached on ${r.date} (${r.error}); a person may still reach it` }]
  if (r.status >= 400) return [{ rule: 'FM-14', status: 'warning', where: source, message: `${r.url} answered ${r.status} on ${r.date}; a refusal to a program does not prove that a person is refused` }]
  if (r.final_url && r.final_url !== r.url) return [{ rule: 'FM-09', status: 'judgement', where: source, message: `${r.url} led to ${r.final_url} on ${r.date}; is that the page that was read?` }]
  return []
}
