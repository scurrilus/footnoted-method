import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Shared parts of the preview pictures. The logo is not under the MIT license, see LICENSE-LOGO.
export const NIGHT = '#0C1316'
export const GREEN = '#0E6B54'
export const BRIGHT = '#2FD3A8'
export const ORANGE = '#FF8A3D'
export const LINE = '#1E2A30'
export const SOFT = '#B8C6CB'
export const DIM = '#7D8F95'

export const fonts = [500, 600, 700].map((weight) => ({
  name: 'Inter',
  weight,
  style: 'normal',
  data: readFileSync(join(process.cwd(), `node_modules/@fontsource/inter/files/inter-latin-${weight}-normal.woff`)),
}))

export const Logo = () => (
  <svg width="66" height="69" viewBox="0 0 44 46" fill="none">
    <path d="M26 10H11a8 8 0 0 0-8 8v17a8 8 0 0 0 8 8h18a8 8 0 0 0 8-8V23" stroke={BRIGHT} strokeWidth="3.4" strokeLinecap="round" />
    <rect x="11" y="20" width="17" height="3.4" rx="1.7" fill={BRIGHT} />
    <rect x="11" y="26" width="17" height="3.4" rx="1.7" fill={BRIGHT} />
    <rect x="11" y="32" width="18" height="3.4" rx="1.7" fill={ORANGE} />
    <path d="M29.6 7.4 33.6 4v14.4" stroke={BRIGHT} strokeWidth="3.2" strokeLinejoin="round" />
  </svg>
)

export const Brand = () => (
  <div style={{ display: 'flex', alignItems: 'center' }}>
    <Logo />
    <div style={{ display: 'flex', marginLeft: 22, fontSize: 50, fontWeight: 700, lineHeight: 1, letterSpacing: '-0.015em' }}>
      <span>foot</span>
      <span style={{ color: BRIGHT }}>noted</span>
      <span style={{ fontWeight: 500, marginLeft: 12 }}>method</span>
    </div>
  </div>
)
