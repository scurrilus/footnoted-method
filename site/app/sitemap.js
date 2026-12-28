import { rules, SITE } from '../lib/content'
export const dynamic = 'force-static'
export default () => ['/', '/method/', ...rules.map((r) => `/method/${r.slug}/`), '/results/', '/results/benchmark/'].map((p) => ({ url: SITE + p }))
