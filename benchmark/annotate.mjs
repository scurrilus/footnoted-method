// Lets a person judge the cases of a sample, blind to solutions and model verdicts.
//
//   node benchmark/annotate.mjs --sample benchmark/annotations/NAME.json --annotator AB [--lang de] [--port 4321]
//   node benchmark/annotate.mjs --sample S --annotator C --adjudicate AB,CD     the cases on which AB and CD disagree
//   node benchmark/annotate.mjs --sample S --export-csv FILE.local.csv [--adjudicate AB,CD]
//   node benchmark/annotate.mjs --sample S --annotator AB --import-csv FILE.local.csv
//
// Verdicts are written to benchmark/annotations/NAME.AB.jsonl (adjudications to
// NAME.C.adjudication.jsonl): one line per answer, the last answer for a case
// counts. The files hold ids and verdicts, not the texts of the cases.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { parseArgs } from 'node:util'
import { VERDICTS, latest, loadSample, parseCsv, toCsv } from './annotate-lib.mjs'
import { random, readJsonl } from './lib.mjs'

const { values: o } = parseArgs({
  options: {
    sample: { type: 'string' },
    annotator: { type: 'string' },
    adjudicate: { type: 'string' },
    lang: { type: 'string', default: 'en' },
    port: { type: 'string', default: '4321' },
    'export-csv': { type: 'string' },
    'import-csv': { type: 'string' },
  },
})
const fail = (m) => {
  console.error(m)
  process.exit(2)
}
if (!o.sample) fail('--sample is required')
if (o.annotator !== undefined && !/^[A-Za-z0-9-]{1,20}$/.test(o.annotator)) fail('--annotator is a short code of letters and digits, for example initials')
const base = o.sample.replace(/\.json$/, '')
const cases = loadSample(JSON.parse(readFileSync(o.sample, 'utf8')))
const fileOf = (who) => `${base}.${who}.jsonl`
const read = (path) => (existsSync(path) ? readJsonl(path) : [])

// In adjudication, only the cases on which the two disagree are shown, with both verdicts.
let shown = cases
let others = null
if (o.adjudicate) {
  const [a, b] = o.adjudicate.split(',').map((w) => latest(read(fileOf(w))))
  if (!a || !b) fail('--adjudicate needs two annotator codes, for example AB,CD')
  shown = cases.filter((c) => a.has(c.id) && b.has(c.id) && (a.get(c.id).verdict === 'fully') !== (b.get(c.id).verdict === 'fully'))
  others = Object.fromEntries(shown.map((c) => [c.id, [a.get(c.id), b.get(c.id)].map((x) => ({ verdict: x.verdict, reason: x.reason ?? '' }))]))
}

if (o['export-csv']) {
  // The export holds the texts, so it must not be committed (*.local.csv is ignored by git).
  if (!o['export-csv'].endsWith('.local.csv')) fail('the export holds the texts of the cases; name it *.local.csv so that it is not committed')
  const rows = shown.map((c) => ({
    id: c.id, title: c.title ?? c.source ?? '', context: c.context ?? '', passage: c.passage, statement: c.statement,
    ...(others ? { first: `${others[c.id][0].verdict}: ${others[c.id][0].reason}`, second: `${others[c.id][1].verdict}: ${others[c.id][1].reason}` } : {}),
    verdict: '', unsure: '', reason: '',
  }))
  const columns = ['id', 'title', 'context', 'passage', 'statement', ...(others ? ['first', 'second'] : []), 'verdict', 'unsure', 'reason']
  writeFileSync(o['export-csv'], toCsv(rows, columns))
  console.log(`${rows.length} cases in ${o['export-csv']}. Fill in verdict (fully, partly or not), unsure (x) and reason.`)
  process.exit(0)
}

if (!o.annotator) fail('--annotator is required')
const out = o.adjudicate ? `${base}.${o.annotator}.adjudication.jsonl` : fileOf(o.annotator)
const known = new Set(shown.map((c) => c.id))

if (o['import-csv']) {
  const rows = parseCsv(readFileSync(o['import-csv'], 'utf8'))
  let n = 0
  const skipped = []
  for (const r of rows) {
    const verdict = r.verdict?.toLowerCase()
    if (!known.has(r.id) || !VERDICTS.includes(verdict)) {
      if (r.id) skipped.push(r.id)
      continue
    }
    appendFileSync(out, `${JSON.stringify({ id: r.id, verdict, unsure: /\S/.test(r.unsure ?? ''), reason: r.reason ?? '', via: 'csv', at: new Date().toISOString() })}\n`)
    n += 1
  }
  console.log(`${n} verdicts written to ${out}${skipped.length ? `; ${skipped.length} rows without a valid verdict: ${skipped.slice(0, 10).join(', ')}` : ''}`)
  process.exit(0)
}

// Each annotator gets an order of their own, so that order effects do not add up.
const seed = [...o.annotator].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7)
const next = random(seed)
const order = shown.map((c) => [next(), c]).sort((a, b) => a[0] - b[0]).map(([, c]) => c)

const TEXT = {
  en: { title: 'Annotation', of: 'of', passage: 'Passage', statement: 'Statement', context: 'Context (not evidence)', source: 'Source', unsure: 'unsure', reason: 'Reason (optional, what is not covered)', back: 'Back', done: 'All cases are judged. Thank you. You can close this window.', guide: 'Guideline', first: 'First annotator', second: 'Second annotator' },
  de: { title: 'Annotation', of: 'von', passage: 'Passage', statement: 'Aussage', context: 'Kontext (kein Beleg)', source: 'Quelle', unsure: 'unsicher', reason: 'Begründung (optional, was nicht gedeckt ist)', back: 'Zurück', done: 'Alle Fälle sind beurteilt. Danke! Du kannst das Fenster schließen.', guide: 'Leitfaden', first: 'Erste Annotation', second: 'Zweite Annotation' },
}[o.lang === 'de' ? 'de' : 'en']

const page = `<!doctype html><html lang="${o.lang}"><head><meta charset="utf-8"><title>${TEXT.title}</title>
<style>
body{font:17px/1.5 system-ui,sans-serif;max-width:52rem;margin:2rem auto;padding:0 1rem;color:#222}
.meta{color:#666;font-size:.9rem;display:flex;justify-content:space-between}
.box{border:1px solid #ccc;border-radius:6px;padding:.8rem 1rem;margin:.8rem 0;white-space:pre-wrap}
.ctx{color:#666;background:#f7f7f7}.stm{background:#fffbe6;border-color:#e6d27a}
h3{margin:.2rem 0;font-size:.8rem;text-transform:uppercase;letter-spacing:.05em;color:#777}
.btns button{font-size:1rem;padding:.6rem 1.2rem;margin-right:.5rem;border-radius:6px;border:1px solid #888;background:#fff;cursor:pointer}
.btns button:hover{background:#eef}.others{font-size:.9rem;color:#444}
textarea{width:100%;font:inherit;margin-top:.5rem}
</style></head><body>
<div class="meta"><span id="progress"></span><a href="/guide" target="_blank">${TEXT.guide}</a></div>
<div id="case"></div>
<script>
const T=${JSON.stringify(TEXT)};let cur=null,start=0;
const esc=s=>String(s??'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
async function load(i){const r=await fetch('/api/case'+(i!==undefined?'?i='+i:''));const d=await r.json();cur=d;start=Date.now();
document.getElementById('progress').textContent=d.done+' '+T.of+' '+d.total;
if(!d.case){document.getElementById('case').innerHTML='<p>'+T.done+'</p>';return}
const c=d.case;const prev=d.previous||{};
document.getElementById('case').innerHTML=
(c.title?'<h3>'+T.source+'</h3><div>'+esc(c.title)+'</div>':'')+
(c.context?'<h3>'+T.context+'</h3><div class="box ctx">'+esc(c.context)+'</div>':'')+
'<h3>'+T.passage+'</h3><div class="box">'+esc(c.passage)+'</div>'+
'<h3>'+T.statement+'</h3><div class="box stm">'+esc(c.statement)+'</div>'+
(d.others?'<div class="others">'+T.first+': <b>'+esc(d.others[0].verdict)+'</b> '+esc(d.others[0].reason)+'<br>'+T.second+': <b>'+esc(d.others[1].verdict)+'</b> '+esc(d.others[1].reason)+'</div>':'')+
'<label><input type="checkbox" id="unsure" '+(prev.unsure?'checked':'')+'> '+T.unsure+' (u)</label>'+
'<textarea id="reason" rows="2" placeholder="'+T.reason+'">'+esc(prev.reason)+'</textarea>'+
'<div class="btns"><button onclick="answer(\\'fully\\')">1 fully</button><button onclick="answer(\\'partly\\')">2 partly</button><button onclick="answer(\\'not\\')">3 not</button>'+
(d.index>0?'<button onclick="load('+(d.index-1)+')">← '+T.back+'</button>':'')+'</div>'}
async function answer(v){await fetch('/api/answer',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({id:cur.case.id,verdict:v,unsure:document.getElementById('unsure').checked,reason:document.getElementById('reason').value,seconds:Math.round((Date.now()-start)/1000)})});load()}
document.addEventListener('keydown',e=>{if(e.target.tagName==='TEXTAREA')return;if(e.key==='1')answer('fully');if(e.key==='2')answer('partly');if(e.key==='3')answer('not');if(e.key==='u'){const u=document.getElementById('unsure');u.checked=!u.checked}});
load();
</script></body></html>`

const guide = readFileSync(new URL(o.lang === 'de' ? './guideline.de.md' : './guideline.md', import.meta.url), 'utf8')
const json = (res, data) => {
  res.setHeader('content-type', 'application/json')
  res.end(JSON.stringify(data))
}
const server = createServer((req, res) => {
  // Only this page may talk to the server: other websites in the same browser could
  // otherwise add verdicts, and a rebound host name could read the cases.
  const port = server.address().port
  const local = [`localhost:${port}`, `127.0.0.1:${port}`]
  const origin = req.headers.origin
  if (!local.includes(req.headers.host) || (origin && !local.some((h) => origin === `http://${h}`))) {
    res.statusCode = 403
    return res.end()
  }
  const url = new URL(req.url, 'http://localhost')
  if (url.pathname === '/') return res.end(page)
  if (url.pathname === '/guide') {
    res.setHeader('content-type', 'text/plain; charset=utf-8')
    return res.end(guide)
  }
  if (url.pathname === '/api/case') {
    const answers = latest(read(out))
    const done = order.filter((c) => answers.has(c.id)).length
    const asked = url.searchParams.get('i')
    const index = asked !== null && Number.isInteger(Number(asked)) ? Math.max(0, Math.min(order.length - 1, Number(asked))) : order.findIndex((c) => !answers.has(c.id))
    const c = index >= 0 ? order[index] : null
    return json(res, {
      total: order.length, done, index,
      // The reader sees what a benchmark reader sees: never the solution, the kind or a model's verdict.
      case: c && { id: c.id, title: c.title ?? c.source ?? '', context: c.context ?? '', passage: c.passage, statement: c.statement },
      previous: c && answers.get(c.id),
      others: c && others ? others[c.id] : undefined,
    })
  }
  if (url.pathname === '/api/answer' && req.method === 'POST') {
    // A JSON content type cannot be sent by another site without the browser asking first.
    if (!String(req.headers['content-type']).startsWith('application/json')) {
      res.statusCode = 415
      return res.end()
    }
    let body = ''
    req.on('data', (d) => (body += d)).on('end', () => {
      try {
        const a = JSON.parse(body)
        if (!known.has(a.id) || !VERDICTS.includes(a.verdict)) throw new Error('bad answer')
        appendFileSync(out, `${JSON.stringify({ id: a.id, verdict: a.verdict, unsure: !!a.unsure, reason: String(a.reason ?? '').slice(0, 500), seconds: Number(a.seconds) || 0, at: new Date().toISOString() })}\n`)
        json(res, { ok: true })
      } catch {
        res.statusCode = 400
        json(res, { ok: false })
      }
    })
    return
  }
  res.statusCode = 404
  res.end()
})
// Only this computer can reach it.
server.listen(Number(o.port), '127.0.0.1', () => {
  console.log(`${shown.length} cases. Open http://localhost:${server.address().port} in a browser. Answers go to ${out}. Stop with Ctrl+C.`)
})
