// Run from the repository root: node tests/qa-server.mjs
// Isolated mock API; no requests or writes reach the real Supabase project.
import { createServer } from 'vite'
import { readFile } from 'node:fs/promises'
process.env.VITE_SUPABASE_URL = 'https://lifetracker-qa.supabase.co'
process.env.VITE_SUPABASE_ANON_KEY = 'qa-public-key'
const fixture = await readFile(new URL('./qa-fixture.js', import.meta.url), 'utf8')
const server = await createServer({
  plugins: [{
    name: 'lifetracker-qa',
    transformIndexHtml: html => html.replace('<head>', '<head><script src="/__qa_fixture.js"></script>'),
    configureServer(server) {
      server.middlewares.use('/__qa_fixture.js', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript'); res.end(fixture)
      })
    },
  }],
  server: { host: '127.0.0.1', port: 5175, strictPort: true },
})
await server.listen()
server.printUrls()
