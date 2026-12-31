// Calls a reader, writer or judge command the same way run.mjs does: the task
// goes to standard input, the answer comes from standard output, and the
// command runs in a temporary folder so that no local instructions reach it.
//
// run.mjs keeps its own copy of this code, so that published runs stay
// reproducible with the script they were made with.
import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'

export function callCommand(command, input) {
  return new Promise((resolve) => {
    const child = spawn(command, { shell: true, cwd: tmpdir(), stdio: ['pipe', 'pipe', 'inherit'] })
    let out = ''
    child.stdout.on('data', (d) => (out += d))
    child.on('error', () => resolve({ out, code: -1 }))
    child.on('close', (code) => resolve({ out, code }))
    child.stdin.on('error', () => {})
    child.stdin.end(input)
  })
}

/**
 * Reads the output of a command. If it is JSON with a "result" field, as
 * `claude --output-format json` and readers/chat.mjs print, the field is the
 * answer and the cost is taken from it. Otherwise the output is the answer.
 */
export function unwrap(raw) {
  try {
    const parsed = JSON.parse(raw)
    if (typeof parsed.result === 'string') {
      return { answer: parsed.result, cost: typeof parsed.total_cost_usd === 'number' ? parsed.total_cost_usd : null, usage: parsed.usage ?? null }
    }
  } catch {
    // Plain text answer.
  }
  return { answer: raw, cost: null, usage: null }
}

/** The first JSON value of a kind ("[" or "{") in a text, or null. */
export function extractJson(text, open = '[') {
  const close = open === '[' ? ']' : '}'
  const start = text.indexOf(open)
  const end = text.lastIndexOf(close)
  if (start < 0 || end < start) return null
  try {
    return JSON.parse(text.slice(start, end + 1))
  } catch {
    return null
  }
}

/** Runs jobs with at most `parallel` at a time and keeps their order. */
export async function pool(items, parallel, job) {
  const out = new Array(items.length)
  let next = 0
  const worker = async () => {
    for (let i = next++; i < items.length; i = next++) out[i] = await job(items[i], i)
  }
  await Promise.all(Array.from({ length: Math.max(1, parallel) }, worker))
  return out
}
