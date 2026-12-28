import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Html } from '../../../components/frame'
import { CHECK, html, REPO, rules, SITE, version } from '../../../lib/content'

export const dynamicParams = false
export const generateStaticParams = () => rules.map((r) => ({ id: r.slug }))

const plain = (s) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*`]/g, '').replace(/\s+/g, ' ')

export async function generateMetadata({ params }) {
  const { id } = await params
  const rule = rules.find((r) => r.slug === id)
  const first = plain(rule.sections.Rule.split(/\n\n/)[0])
  return {
    title: `${rule.id}: ${rule.title}`,
    description: first.length > 160 ? `${first.slice(0, 157).replace(/\s\S*$/, '')}…` : first,
    alternates: { canonical: `/method/${rule.slug}/` },
  }
}

export default async function Rule({ params }) {
  const { id } = await params
  const i = rules.findIndex((r) => r.slug === id)
  if (i < 0) notFound()
  const rule = rules[i]
  const part = (name) => <Html>{html(rule.sections[name], 'method')}</Html>
  const near = [rules[i - 1], rules[i + 1]]
  return (
    <div className="wrap split">
      <nav className="side" aria-label="All rules">
        <Link href="/method/">All rules</Link>
        <ol>
          {rules.map((r) => (
            <li key={r.id}><Link href={`/method/${r.slug}/`} aria-current={r === rule ? 'page' : undefined}><span>{r.id}</span> {r.title}</Link></li>
          ))}
        </ol>
      </nav>
      <article className="rule">
        <p className="meta">{rule.id}, version {version}</p>
        <h1>{rule.title}</h1>
        <p className="who">Checked by: <b>{CHECK[rule.check]}</b></p>
        <section className="must"><h2>Rule</h2>{part('Rule')}</section>
        <section><h2>Why</h2>{part('Why')}</section>
        <section className="good"><h2>Example</h2>{part('Example')}</section>
        <section className="bad"><h2>Counterexample</h2>{part('Counterexample')}</section>
        <section><h2>How to check it</h2>{part('Check')}</section>
        <section><h2>Evidence so far</h2>{part('Evidence so far')}</section>
        <section className="cite">
          <h2>Cite this rule</h2>
          <p>The Footnoted Method, {rule.id}: {rule.title}. Version {version}. {SITE}/method/{rule.slug}/. CC BY 4.0.</p>
          <p><a href={`${REPO}/blob/main/method/${rule.id}.md`}>Source as Markdown</a></p>
        </section>
        <nav className="near" aria-label="Neighbouring rules">
          {near.map((r, n) => r ? <Link key={r.id} href={`/method/${r.slug}/`}><small>{n ? 'Next' : 'Previous'}: {r.id}</small><b>{r.title}</b></Link> : <span key={n} />)}
        </nav>
      </article>
    </div>
  )
}
