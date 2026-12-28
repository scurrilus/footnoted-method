import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import { rules, version } from '../../lib/content'

// The logo in this picture is not under the MIT license, see LICENSE-LOGO.
export const dynamic = 'force-static'

const NIGHT = '#0C1316'
const GREEN = '#0E6B54'
const BRIGHT = '#2FD3A8'
const LINE = '#1E2A30'
const SOFT = '#B8C6CB'

const fonts = [500, 600, 700].map((weight) => ({
  name: 'Inter',
  weight,
  style: 'normal',
  data: readFileSync(join(process.cwd(), `node_modules/@fontsource/inter/files/inter-latin-${weight}-normal.woff`)),
}))

const STEPS = [
  ['Gather', 'Open the sources, quote word for word'],
  ['Write', 'Give every sentence its own reference'],
  ['Check', 'A second reader compares each sentence'],
  ['Correct', 'Fix or remove what is not covered'],
]

const Logo = () => (
  <svg width="66" height="69" viewBox="0 0 44 46" fill="none">
    <path d="M26 10H11a8 8 0 0 0-8 8v17a8 8 0 0 0 8 8h18a8 8 0 0 0 8-8V23" stroke={BRIGHT} strokeWidth="3.4" strokeLinecap="round" />
    <rect x="11" y="20" width="17" height="3.4" rx="1.7" fill={BRIGHT} />
    <rect x="11" y="26" width="17" height="3.4" rx="1.7" fill={BRIGHT} />
    <rect x="11" y="32" width="18" height="3.4" rx="1.7" fill="#FF8A3D" />
    <path d="M29.6 7.4 33.6 4v14.4" stroke={BRIGHT} strokeWidth="3.2" strokeLinejoin="round" />
  </svg>
)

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
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <Logo />
            <div style={{ display: 'flex', marginLeft: 22, fontSize: 50, fontWeight: 700, lineHeight: 1, letterSpacing: '-0.015em' }}>
              <span>foot</span>
              <span style={{ color: BRIGHT }}>noted</span>
              <span style={{ fontWeight: 500, marginLeft: 12 }}>method</span>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: 46, fontWeight: 700, lineHeight: 1.1, letterSpacing: '-0.025em' }}>Every sentence, checked against its source</div>
            <div style={{ fontSize: 29, lineHeight: 1.35, marginTop: 12, color: SOFT }}>An open method for texts that readers can verify.</div>
          </div>
          <div style={{ display: 'flex', gap: 14 }}>
            {STEPS.map(([name, text], i) => <Step key={name} number={`${i + 1}`} name={name} text={text} main={name === 'Check'} />)}
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', borderTop: `2px solid ${LINE}`, paddingTop: 20 }}>
            <div style={{ fontSize: 25, fontWeight: 600, letterSpacing: '-0.012em', color: '#E4ECEE' }}>{`${rules.length} rules, for people and models.`}</div>
            <div style={{ fontSize: 19, color: '#7D8F95' }}>{`Version ${version}, public draft`}</div>
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts },
  )
