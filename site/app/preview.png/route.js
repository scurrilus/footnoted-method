import { ImageResponse } from 'next/og'
import { rules, version } from '../../lib/content'
import { BRIGHT, Brand, DIM, GREEN, LINE, NIGHT, SOFT, fonts } from '../../lib/og'

// The logo in this picture is not under the MIT license, see LICENSE-LOGO.
export const dynamic = 'force-static'

const STEPS = [
  ['Gather', 'Open the sources, quote word for word'],
  ['Write', 'Give every sentence its own reference'],
  ['Check', 'A second reader compares each sentence'],
  ['Correct', 'Fix or remove what is not covered'],
]

const Step = ({ number, name, text, main }) => (
  <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '22px 20px 24px', borderRadius: 12, background: main ? GREEN : '#131C20', border: `2px solid ${main ? BRIGHT : LINE}` }}>
    <div style={{ fontSize: 17, fontWeight: 700, color: main ? '#fff' : BRIGHT }}>{number}</div>
    <div style={{ fontSize: 30, fontWeight: 700, marginTop: 8 }}>{name}</div>
    <div style={{ fontSize: 20, lineHeight: 1.35, marginTop: 8, color: main ? '#fff' : SOFT }}>{text}</div>
  </div>
)

// A route with .png in its address, not opengraph-image.js: the static export
// writes that one without an extension, and the server then does not know the type.
export const GET = () =>
  new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: NIGHT, color: '#fff', fontFamily: 'Inter', fontWeight: 500 }}>
        <div style={{ display: 'flex', width: 42, height: '100%', background: GREEN }} />
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flex: 1, padding: '48px 72px 40px' }}>
          <Brand />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: 46, fontWeight: 700, lineHeight: 1.1, letterSpacing: '-0.025em' }}>Every sentence, checked against its source</div>
            <div style={{ fontSize: 29, lineHeight: 1.35, marginTop: 12, color: SOFT }}>An open method for texts that readers can verify.</div>
          </div>
          <div style={{ display: 'flex', gap: 14 }}>
            {STEPS.map(([name, text], i) => <Step key={name} number={`${i + 1}`} name={name} text={text} main={name === 'Check'} />)}
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', borderTop: `2px solid ${LINE}`, paddingTop: 20 }}>
            <div style={{ fontSize: 25, fontWeight: 600, letterSpacing: '-0.012em', color: '#E4ECEE' }}>{`${rules.length} rules, for people and models.`}</div>
            <div style={{ fontSize: 19, color: DIM }}>{`Version ${version}, public draft`}</div>
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts },
  )
