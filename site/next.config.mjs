/** Static files only: no server, no functions, no cookies. */
export default {
  output: 'export',
  trailingSlash: true,
  // The rules live one level up, outside this folder.
  turbopack: { root: new URL('..', import.meta.url).pathname },
}
