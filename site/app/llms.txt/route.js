import { REPO, rules, SITE, version } from '../../lib/content'
export const dynamic = 'force-static'
const raw = REPO.replace('github.com', 'raw.githubusercontent.com') + '/main'
export const GET = () =>
  new Response(`# The Footnoted Method

> An open methodology for texts that readers can verify. Version ${version}, public draft, CC BY 4.0. The core is a second check: someone who did not write a text compares every sentence with its quote.

## Rules

- [Overview and procedure](${raw}/method/README.md)
${rules.map((r) => `- [${r.id}: ${r.title}](${raw}/method/${r.id}.md)`).join('\n')}

## Results

- [Pilot](${raw}/benchmark/pilot.md): a second check afterwards, and rules while writing
- [Benchmark](${raw}/benchmark/README.md): cases, results and limits

Website: ${SITE}/
`, { headers: { 'content-type': 'text/plain; charset=utf-8' } })
