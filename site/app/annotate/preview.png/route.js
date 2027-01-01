import { ImageResponse } from 'next/og'
import { BRIGHT, Brand, DIM, GREEN, LINE, NIGHT, ORANGE, SOFT, fonts } from '../../../lib/og'

// The preview picture for /annotate. The case on it is the first practice case, invented.
// The logo in this picture is not under the MIT license, see LICENSE-LOGO.
export const dynamic = 'force-static'

const FACTS = ['Free', 'No sign-up', 'No special knowledge', 'About 10 minutes']

const Fact = ({ text }) => (
  <div style={{ display: 'flex', alignItems: 'center', padding: '9px 16px', borderRadius: 999, border: `2px solid ${LINE}`, background: '#131C20', fontSize: 22, fontWeight: 600 }}>
    <div style={{ display: 'flex', width: 10, height: 10, borderRadius: 5, background: BRIGHT, marginRight: 10 }} />
    {text}
  </div>
)

const Label = ({ children }) => <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: '0.08em', color: DIM }}>{children}</div>

const Verdict = ({ text }) => (
  <div style={{ display: 'flex', flex: 1, justifyContent: 'center', padding: '10px 0', borderRadius: 8, border: `2px solid ${BRIGHT}`, color: BRIGHT, fontSize: 20, fontWeight: 700 }}>{text}</div>
)

const Case = () => (
  <div style={{ display: 'flex', flexDirection: 'column', width: 390, padding: '24px 24px 22px', borderRadius: 14, background: '#131C20', border: `2px solid ${LINE}` }}>
    <Label>PASSAGE</Label>
    <div style={{ fontSize: 22, lineHeight: 1.35, marginTop: 6, color: SOFT }}>The flood damaged several houses near the mill.</div>
    <div style={{ display: 'flex', height: 2, background: LINE, margin: '18px 0' }} />
    <Label>STATEMENT</Label>
    <div style={{ display: 'flex', fontSize: 22, lineHeight: 1.35, marginTop: 6, paddingLeft: 12, borderLeft: `4px solid ${ORANGE}` }}>The flood destroyed the houses around the mill.</div>
    <div style={{ fontSize: 19, fontWeight: 600, marginTop: 20 }}>Does the passage support it?</div>
    <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
      {['Fully', 'Partly', 'Not'].map((v) => <Verdict key={v} text={v} />)}
    </div>
  </div>
)

export const GET = () =>
  new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: NIGHT, color: '#fff', fontFamily: 'Inter', fontWeight: 500 }}>
        <div style={{ display: 'flex', width: 42, height: '100%', background: GREEN }} />
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flex: 1, padding: '48px 64px 40px 72px' }}>
          <Brand />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', flexDirection: 'column', width: 560 }}>
              <div style={{ fontSize: 54, fontWeight: 700, lineHeight: 1.08, letterSpacing: '-0.025em' }}>Does the source really say that?</div>
              <div style={{ fontSize: 27, lineHeight: 1.35, marginTop: 16, color: SOFT }}>Judge twelve short cases. Your verdicts test the standard behind an open benchmark.</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 26 }}>
                {FACTS.map((f) => <Fact key={f} text={f} />)}
              </div>
            </div>
            <Case />
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', borderTop: `2px solid ${LINE}`, paddingTop: 20 }}>
            <div style={{ fontSize: 25, fontWeight: 600, letterSpacing: '-0.012em', color: BRIGHT }}>method.footnoted.net/annotate</div>
            <div style={{ fontSize: 19, color: DIM }}>All results are published</div>
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts },
  )
