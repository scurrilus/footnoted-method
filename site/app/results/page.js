import Link from 'next/link'
import { Html } from '../../components/frame'
import { page } from '../../lib/content'

export const metadata = { title: 'Pilot results', description: 'Does a second check make texts more reliable? 50 texts, the figures with their intervals, and what they hide.', alternates: { canonical: '/results/' } }

export default function Results() {
  const { title, html } = page('benchmark/pilot.md')
  return (
    <article className="wrap doc">
      <nav className="tabs" aria-label="Results">
        <Link href="/results/" aria-current="page">Pilot</Link>
        <Link href="/results/benchmark/">Benchmark</Link>
      </nav>
      <h1>{title}</h1>
      <Html>{html}</Html>
    </article>
  )
}
