// Reads the finished site: every internal link and anchor must lead somewhere,
// every page needs its own title, one h1, a canonical address and a preview image
// whose address ends in .png, because the server takes the type from the ending.
//
// Run after `next build` on a local machine or in CI. On Vercel, the build puts
// the pages elsewhere, so this check is not part of `npm run build`.
//
// The pages are prerendered into .next/server/app: index.html, method.html,
// method/fm-01.html and so on. Static files are there as NAME.body or in public/.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const app = new URL('.next/server/app', import.meta.url).pathname
const pub = new URL('public', import.meta.url).pathname
const skip = (f) => /^_(not-found|global-error)/.test(f)
const pages = readdirSync(app, { recursive: true }).filter((f) => f.endsWith('.html') && !skip(f))
// The address of a page file, with the trailing slash the site uses.
const address = (f) => (f === 'index.html' ? '' : `${f.replace(/\.html$/, '')}/`)
// The file behind an address, or null.
const fileOf = (path) => {
  const bare = path.replace(/^\/|\/$/g, '')
  for (const f of [bare === '' ? 'index.html' : `${bare}.html`, `${bare}.body`]) if (existsSync(join(app, f))) return join(app, f)
  return existsSync(join(pub, bare)) && bare ? join(pub, bare) : null
}
const errors = []
const titles = new Map()
const ids = new Map()
const load = (file) => {
  if (!ids.has(file)) ids.set(file, new Set([...readFileSync(file, 'utf8').matchAll(/ id="([^"]+)"/g)].map((m) => m[1])))
  return ids.get(file)
}
const isPng = (file) => Boolean(file) && readFileSync(file).subarray(1, 4).toString() === 'PNG'

for (const page of pages) {
  const text = readFileSync(join(app, page), 'utf8')
  const fail = (m) => errors.push(`${page}: ${m}`)
  const title = /<title>(.*?)<\/title>/.exec(text)?.[1]
  if (titles.has(title)) fail(`same title as ${titles.get(title)}`)
  titles.set(title, page)
  if ((text.match(/<h1[ >]/g) ?? []).length !== 1) fail('needs exactly one h1')
  const canonical = `https://method.footnoted.net/${address(page)}`
  if (!text.includes(`rel="canonical" href="${canonical}"`)) fail(`canonical is not ${canonical}`)
  for (const name of ['og:image', 'twitter:image']) {
    const image = new RegExp(`<meta (?:property|name)="${name}" content="([^"]+)"`).exec(text)?.[1]
    if (!image?.startsWith('https://method.footnoted.net/') || !image.endsWith('.png')) fail(`${name} is ${image}`)
    else if (!isPng(fileOf(new URL(image).pathname))) fail(`${name} is no PNG file`)
  }
  for (const [, href] of text.matchAll(/<a [^>]*href="([^"]+)"/g)) {
    if (/^(https?:|mailto:)/.test(href)) continue
    const [path, hash] = href.split('#')
    const file = path === '' ? join(app, page) : fileOf(path)
    if (!file) fail(`dead link ${href}`)
    else if (hash && !load(file).has(hash)) fail(`dead anchor ${href}`)
  }
}
if (pages.length < 20) errors.push(`only ${pages.length} pages`)
if (errors.length) { console.error(errors.join('\n')); process.exit(1) }
console.log(`${pages.length} pages, links, titles and preview image fine`)
