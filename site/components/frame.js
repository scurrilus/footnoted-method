import Link from 'next/link'
import { REPO, version } from '../lib/content'

/** Not under the MIT license, see LICENSE-LOGO. */
export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 340 46" fill="none" role="img" aria-label="Footnoted Method">
      <path d="M26 10H11a8 8 0 0 0-8 8v17a8 8 0 0 0 8 8h18a8 8 0 0 0 8-8V23" stroke="var(--mark)" strokeWidth="3.4" strokeLinecap="round" />
      <rect x="11" y="20" width="17" height="3.4" rx="1.7" fill="var(--mark)" />
      <rect x="11" y="26" width="17" height="3.4" rx="1.7" fill="var(--mark)" />
      <rect x="11" y="32" width="18" height="3.4" rx="1.7" fill="#E8701A" />
      <path d="M29.6 7.4 33.6 4v14.4" stroke="var(--mark)" strokeWidth="3.2" strokeLinejoin="round" />
      <text x="45" y="35" fontSize="32" fontWeight="700" letterSpacing="-0.8">
        <tspan fill="var(--strong)">foot</tspan>
        <tspan fill="var(--mark)">noted</tspan>
        <tspan fill="var(--strong)" fontWeight="400" dx="9">method</tspan>
      </text>
    </svg>
  )
}

export function Header() {
  return (
    <header className="top">
      <div className="wrap">
        <Link href="/" className="home"><Logo /></Link>
        <nav aria-label="Main">
          <Link href="/method/">Rules</Link>
          <Link href="/results/">Results</Link>
          <a href={REPO}>GitHub</a>
        </nav>
      </div>
    </header>
  )
}

export function Footer() {
  return (
    <footer className="foot">
      <div className="wrap">
        <div>
          <Logo />
          <p>An open methodology for documenting, examining and connecting verifiable knowledge.</p>
          <p>Version {version}, public draft.</p>
        </div>
        <nav aria-label="Method">
          <h2>Method</h2>
          <Link href="/method/">All rules</Link>
          <Link href="/results/">Pilot</Link>
          <Link href="/results/benchmark/">Benchmark</Link>
        </nav>
        <nav aria-label="Project">
          <h2>Project</h2>
          <a href={REPO}>Source on GitHub</a>
          <a href={`${REPO}/issues`}>Object to a rule</a>
          <a href="https://footnoted.net/">The Footnoted archive</a>
        </nav>
        <nav aria-label="Legal">
          <h2>Legal</h2>
          <a href="https://creativecommons.org/licenses/by/4.0/" rel="license">Texts: CC BY 4.0</a>
          <a href={`${REPO}/blob/main/LICENSE`}>Code: MIT</a>
          <a href={`${REPO}/blob/main/LICENSE-LOGO`}>Logo: all rights reserved</a>
          <Link href="/imprint/">Imprint</Link>
          <Link href="/privacy/">Privacy</Link>
        </nav>
      </div>
    </footer>
  )
}

export const Html = ({ children, className }) => <div className={`prose ${className ?? ''}`} dangerouslySetInnerHTML={{ __html: children }} />
