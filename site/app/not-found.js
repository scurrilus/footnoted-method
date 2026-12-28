import Link from 'next/link'

export const metadata = { title: 'Page not found' }

export default function NotFound() {
  return (
    <article className="wrap doc prose">
      <h1>This page does not exist</h1>
      <p>Rule numbers are permanent, so every rule is still in the <Link href="/method/">list of rules</Link>.</p>
    </article>
  )
}
