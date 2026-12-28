import { ImageResponse } from 'next/og'
// The logo in this picture is not under the MIT license, see LICENSE-LOGO.
export const dynamic = 'force-static'
// A route with .png in its address, not opengraph-image.js: the static export
// writes that one without an extension, and the server then does not know the type.
export const GET = () =>
  new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 80, background: '#0d3a2f', color: '#fff' }}>
        <div style={{ display: 'flex', alignItems: 'center', fontSize: 40 }}>
          <svg width="66" height="76" viewBox="0 0 40 46" fill="none" style={{ marginRight: 24 }}>
            <path d="M26 10H11a8 8 0 0 0-8 8v17a8 8 0 0 0 8 8h18a8 8 0 0 0 8-8V23" stroke="#6fd3b6" strokeWidth="3.4" strokeLinecap="round" />
            <rect x="11" y="20" width="17" height="3.4" rx="1.7" fill="#6fd3b6" />
            <rect x="11" y="26" width="17" height="3.4" rx="1.7" fill="#6fd3b6" />
            <rect x="11" y="32" width="18" height="3.4" rx="1.7" fill="#E8701A" />
            <path d="M29.6 7.4 33.6 4v14.4" stroke="#6fd3b6" strokeWidth="3.2" strokeLinejoin="round" />
          </svg>
          The Footnoted Method
        </div>
        <div style={{ display: 'flex', fontSize: 84, lineHeight: 1.08, letterSpacing: -2, maxWidth: 960 }}>Every sentence, checked against its source</div>
        <div style={{ display: 'flex', fontSize: 32, color: '#b9dcd0' }}>method.footnoted.net</div>
      </div>
    ),
    { width: 1200, height: 630 },
  )
