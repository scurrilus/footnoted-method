import Link from 'next/link'
import { Html } from '../../../components/frame'
import { page } from '../../../lib/content'

export const metadata = { title: 'Benchmark', description: 'Does a reader who applies the rules notice when a statement says more than its passage? Cases, results and limits.', alternates: { canonical: '/results/benchmark/' } }

export default function Results() {
  const { title, html } = page('benchmark/README.md')
  return (
    <article className="wrap doc">
      <nav className="tabs" aria-label="Results">
        <Link href="/results/">Pilot</Link>
        <Link href="/results/benchmark/" aria-current="page">Benchmark</Link>
      </nav>
      <h1>{title}</h1>
      <Html>{html}</Html>
    </article>
  )
}
