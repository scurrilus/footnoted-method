export const metadata = { title: 'Privacy', alternates: { canonical: '/privacy/' } }

export default function Privacy() {
  return (
    <article className="wrap doc prose">
      <h1>Privacy</h1>
      <p>This site consists of static pages and one server function, for sending verdicts without a GitHub account. It sets no cookies. Only the page for judging cases stores something in your browser, as described below. It counts page views with Vercel Web Analytics, as described below.</p>
      <h2>Controller</h2>
      <p>footnoted - Open Source<br /><a href="mailto:footnoted.datenschutz@email.de">footnoted.datenschutz@email.de</a></p>
      <h2>Delivery of the site</h2>
      <p>The site is hosted by Vercel Inc., 340 S Lemon Ave #4133, Walnut, CA 91789, USA. When you open a page, Vercel processes the data needed to deliver it: IP address, time, requested address, amount of data transferred, and the browser and operating system you use. The legal basis is the legitimate interest in running the site under Art. 6(1)(f) GDPR. Data may be transferred to the United States.</p>
      <h2>Page views</h2>
      <p>To see which pages are read, the site uses Vercel Web Analytics. A small script reports each page view to Vercel: the time, the address of the page, the page you came from, your approximate location, the type of device, the operating system and the browser with their versions. Vercel tells visitors apart by a value derived from the request, which it discards after 24 hours. It sets no cookies for this. According to Vercel, the data are not tied to a person or an IP address. We only see totals, for example how often a page was opened. The legal basis is the legitimate interest in knowing which parts of the method are read, under Art. 6(1)(f) GDPR. Data may be transferred to the United States.</p>
      <h2>Judging cases</h2>
      <p>The page <a href="/annotate/">Judge twelve cases</a> keeps your progress in your browser&apos;s local storage, so that you can come back to it. It stays on your device; you can delete it with your browser&apos;s site data. Before the cases start, the page asks the GitHub search (api.github.com, GitHub Inc., USA) which package of cases has the fewest answers. GitHub then receives your IP address and the usual request data. At the end, you can open an issue on GitHub with your verdicts yourself; it is public and published under your GitHub account, under GitHub&apos;s terms. Or you send them without a GitHub account: then the site&apos;s server (Vercel, see above) receives your verdicts, a random id kept in your browser and your IP address, and opens a public issue with the verdicts and the random id under the project&apos;s GitHub account. The IP address is kept only in the memory of the server, for at most ten minutes, to limit submissions against spam; it is not stored and not passed on. The legal basis is your consent by taking part, under Art. 6(1)(a) GDPR, and for the local storage § 25(2) no. 2 TDDDG, because it is needed for the service you asked for.</p>
      <h2>Links</h2>
      <p>Links to GitHub, footnoted.net and Creative Commons lead to other sites with their own privacy terms. Nothing is sent there until you follow a link.</p>
      <h2>Your rights</h2>
      <p>You can ask for access to your data, for its correction or deletion and for restriction of processing. You can object to processing based on legitimate interest and complain to a data protection authority.</p>
    </article>
  )
}
