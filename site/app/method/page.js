import { Html } from '../../components/frame'
import { page, version } from '../../lib/content'

export const metadata = {
  title: 'Rules',
  description: 'What a sourced statement has to satisfy: the procedure and all rules of the Footnoted Method, FM-01 to FM-15.',
  alternates: { canonical: '/method/' },
}

export default function Method() {
  const { title, html } = page('method/README.md')
  return (
    <article className="wrap doc">
      <p className="meta">The Footnoted Method, version {version}</p>
      <h1>{title}</h1>
      <Html className="index">{html}</Html>
    </article>
  )
}
