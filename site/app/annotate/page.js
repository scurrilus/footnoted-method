import Annotate from '../../components/annotate'
import { crowdData } from '../../lib/crowd'
import { REPO } from '../../lib/content'

export const metadata = {
  title: 'Judge twelve cases',
  description: 'Ten minutes: does a passage support the statement that cites it? Your verdicts check the standard by which the benchmark is scored.',
  alternates: { canonical: '/annotate/' },
}

export default function Page() {
  return (
    <article className="wrap doc crowd">
      <h1>Judge twelve cases</h1>
      <Annotate data={crowdData()} repo={REPO} />
    </article>
  )
}
