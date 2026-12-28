// Reads the finished site: every internal link and anchor must lead somewhere,
// every page needs its own title, one h1, a canonical address and a preview image
// whose address ends in .png, because the server takes the type from the ending.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const out = new URL('out', import.meta.url).pathname
// 404 and _not-found are the same page under two addresses.
const pages = readdirSync(out, { recursive: true }).filter((f) => f.endsWith('index.html') && !f.startsWith('_not-found'))
const errors = []
const titles = new Map()
const ids = new Map()
const load = (file) => {
  if (!ids.has(file)) ids.set(file, new Set([...readFileSync(file, 'utf8').matchAll(/ id="([^"]+)"/g)].map((m) => m[1])))
  return ids.get(file)
}
const isPng = (file) => existsSync(file) && readFileSync(file).subarray(1, 4).toString() === 'PNG'

for (const page of pages) {
  const text = readFileSync(join(out, page), 'utf8')
  const fail = (m) => errors.push(`${page}: ${m}`)
  const title = /<title>(.*?)<\/title>/.exec(text)?.[1]
  if (titles.has(title) && !page.startsWith('404')) fail(`same title as ${titles.get(title)}`)
  titles.set(title, page)
  if ((text.match(/<h1[ >]/g) ?? []).length !== 1) fail('needs exactly one h1')
  const canonical = `https://method.footnoted.net/${page.replace(/index\.html$/, '')}`
  if (!page.startsWith('_') && !page.startsWith('404') && !text.includes(`rel="canonical" href="${canonical}"`)) fail(`canonical is not ${canonical}`)
  for (const name of ['og:image', 'twitter:image']) {
    const image = new RegExp(`<meta (?:property|name)="${name}" content="([^"]+)"`).exec(text)?.[1]
    if (!image?.startsWith('https://method.footnoted.net/') || !image.endsWith('.png')) fail(`${name} is ${image}`)
    else if (!isPng(join(out, new URL(image).pathname))) fail(`${name} is no PNG file`)
  }
  for (const [, href] of text.matchAll(/<a [^>]*href="([^"]+)"/g)) {
    if (/^(https?:|mailto:)/.test(href)) continue
    const [path, hash] = href.split('#')
    const file = path === '' ? join(out, page) : join(out, path, path.endsWith('/') ? 'index.html' : '')
    if (!existsSync(file)) fail(`dead link ${href}`)
    else if (hash && !load(file).has(hash)) fail(`dead anchor ${href}`)
  }
}
if (pages.length < 20) errors.push(`only ${pages.length} pages`)
if (errors.length) { console.error(errors.join('\n')); process.exit(1) }
console.log(`${pages.length} pages, links, titles and preview image fine`)
