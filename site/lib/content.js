// Everything the site says about the method is read from the repository.
// Nothing here repeats a rule or a figure by hand.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { Marked } from 'marked'

// Read at build time only, for prerendered pages; the server function never reads the repository.
const ROOT = join(/*turbopackIgnore: true*/ process.cwd(), '..')
export const REPO = 'https://github.com/scurrilus/footnoted-method'
export const SITE = 'https://method.footnoted.net'

const read = (path) => readFileSync(join(/*turbopackIgnore: true*/ ROOT, path), 'utf8')
export const version = JSON.parse(read('package.json')).version.replace(/\.0$/, '')

const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const slug = (s) => s.toLowerCase().replace(/<[^>]+>|&\w+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** Turns a link between files of the repository into a link on this site. */
function target(href, folder) {
  if (/^(https?:|mailto:|#)/.test(href)) return href
  const [file, hash] = href.split('#')
  const path = new URL(file, `file:///${folder}/`).pathname.slice(1)
  const end = hash ? `#${hash}` : ''
  const rule = /^method\/(FM-\d+)\.md$/.exec(path)
  if (rule) return `/method/${rule[1].toLowerCase()}/${end}`
  if (path === 'method/README.md') return `/method/${end}`
  if (path === 'benchmark/pilot.md') return `/results/${end}`
  if (path === 'benchmark/README.md') return `/results/benchmark/${end}`
  return `${REPO}/blob/main/${path}${end}`
}

export function html(markdown, folder) {
  const marked = new Marked({
    renderer: {
      heading({ tokens, depth }) {
        const text = this.parser.parseInline(tokens)
        return `<h${depth} id="${slug(text)}">${text}</h${depth}>\n`
      },
      link({ href, tokens }) {
        return `<a href="${escape(target(href, folder))}">${this.parser.parseInline(tokens)}</a>`
      },
      table(token) {
        const cell = (c, tag, label) => `<${tag}${label ? ` data-label="${escape(label)}"` : ''}>${this.parser.parseInline(c.tokens)}</${tag}>`
        const heads = token.header.map((h) => h.text.replace(/[*`]/g, ''))
        return `<div class="table" tabindex="0"><table><thead><tr>${token.header.map((c) => cell(c, 'th')).join('')}</tr></thead><tbody>${token.rows
          .map((r) => `<tr>${r.map((c, i) => cell(c, 'td', heads[i])).join('')}</tr>`)
          .join('')}</tbody></table></div>\n`
      },
    },
  })
  // In the examples, every line that starts with a bold label is a line of its own.
  return marked.parse(markdown.replace(/^(> .+)\n(?=> \*\*)/gm, '$1\\\n'))
}

const body = (text) => text.replace(/^---\n[\s\S]*?\n---\n/, '').replace(/^\s*# .+\n/, '')

export const rules = readdirSync(join(/*turbopackIgnore: true*/ ROOT, 'method'))
  .filter((f) => /^FM-\d+\.md$/.test(f))
  .sort()
  .map((file) => {
    const text = read(`method/${file}`)
    const field = (name) => new RegExp(`^${name}: (.+)$`, 'm').exec(text)[1].replace(/^'(.*)'$/, '$1')
    const sections = Object.fromEntries(
      body(text).split(/^## /m).slice(1).map((part) => {
        const [name, ...rest] = part.split('\n')
        return [name.trim(), rest.join('\n').trim()]
      }),
    )
    return { id: field('id'), slug: field('id').toLowerCase(), title: field('title'), check: field('check'), sections }
  })

export const page = (path) => ({ title: /^# (.+)$/m.exec(read(path))[1], html: html(body(read(path)), path.split('/')[0]) })

/** The main result of the pilot. The build stops if the report no longer says it. */
export const pilot = (() => {
  const text = read('benchmark/pilot.md')
  const row = /\*\*all 50 texts\*\* \| ([\d.]+) % \((\d+) of (\d+)\) \| ([\d.]+) % \((\d+) of (\d+)\) \| (−[\d.]+) \((−[\d.]+) to (−[\d.]+)\)/.exec(text)
  const rule = /\(main value\)\*\* \| ([\d.]+) % \| ([\d.]+) % \|/.exec(text)
  if (!row || !rule) throw new Error('benchmark/pilot.md: the main result was not found')
  const [, before, hitBefore, allBefore, after, hitAfter, allAfter, change, low, high] = row
  return { before, hitBefore, allBefore, after, hitAfter, allAfter, change, low, high, without: rule[1], withRules: rule[2] }
})()

export const CHECK = { machine: 'Script', judgement: 'Judgement', both: 'Script and judgement' }
