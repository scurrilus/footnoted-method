/**
 * Static pages, and one function: /api/crowd turns a finished package of the
 * crowd annotation into a GitHub issue, for people without a GitHub account.
 * No cookies. Every page is still prerendered at build time.
 */
export default {
  trailingSlash: true,
  // The rules live one level up, outside this folder.
  turbopack: { root: new URL('..', import.meta.url).pathname },
}
