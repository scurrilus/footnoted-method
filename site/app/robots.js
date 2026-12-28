import { SITE } from '../lib/content'
export const dynamic = 'force-static'
export default () => ({ rules: { userAgent: '*', allow: '/' }, sitemap: `${SITE}/sitemap.xml` })
