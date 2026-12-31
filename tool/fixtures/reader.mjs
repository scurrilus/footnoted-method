// A stand-in reader for tests: answers every case with the verdict given as argument.
let s = ''
process.stdin.on('data', (d) => (s += d)).on('end', () => {
  const ids = [...s.split('## Cases')[1].matchAll(/"id": "([^"]+)"/g)].map((m) => m[1])
  const verdict = process.argv[2]
  console.log(JSON.stringify(ids.map((id) => ({ id, verdict, reason: verdict === 'fully' ? '' : 'test' }))))
})
