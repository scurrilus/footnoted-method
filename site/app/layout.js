import '@fontsource-variable/inter/wght.css'
import { Analytics } from '@vercel/analytics/next'
import './style.css'
import { Header, Footer } from '../components/frame'
import { SITE } from '../lib/content'

const description = 'An open method for texts that readers can verify: 15 rules, one independent check of every sentence, and published results.'

const image = { url: '/preview.png', width: 1200, height: 630, type: 'image/png', alt: 'The Footnoted Method: every sentence, checked against its source. Four steps: gather, write, check, correct.' }

export const metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'The Footnoted Method: every sentence checked against its source', template: '%s | The Footnoted Method' },
  description,
  openGraph: { siteName: 'The Footnoted Method', type: 'website', locale: 'en', images: [image] },
  twitter: { card: 'summary_large_image', images: [image] },
}

export const viewport = { themeColor: '#0d3a2f', colorScheme: 'light dark' }

export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        {/* Counts page views without cookies. See the privacy page. */}
        <Analytics />
      </body>
    </html>
  )
}
