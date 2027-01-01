import Annotate from '../../components/annotate'
import { crowdData } from '../../lib/crowd'
import { REPO } from '../../lib/content'

const title = 'Judge twelve cases'
const description = 'Ten minutes: does a passage support the statement that cites it? Your verdicts check the standard by which the benchmark is scored.'
const image = { url: '/annotate/preview.png', width: 1200, height: 630, type: 'image/png', alt: 'Does the source really say that? Judge twelve short cases. Free, no sign-up, no special knowledge, about 10 minutes.' }

// openGraph and twitter replace the ones in the layout as a whole, so siteName and type are repeated here.
export const metadata = {
  title,
  description,
  alternates: { canonical: '/annotate/' },
  openGraph: { siteName: 'The Footnoted Method', type: 'website', locale: 'en', title, description, url: '/annotate/', images: [image] },
  twitter: { card: 'summary_large_image', title, description, images: [image] },
}

export default function Page() {
  return (
    <article className="wrap doc crowd">
      <h1>Judge twelve cases</h1>
      <Annotate data={crowdData()} repo={REPO} />
    </article>
  )
}
