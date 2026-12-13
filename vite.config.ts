import { defineConfig, loadEnv, type Connect } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { search } from './server/search.ts'

function localApi(env: Record<string, string>): Connect.NextHandleFunction {
  return async (req, res, next) => {
    const path = req.url
    if (path !== '/api/geocode' && path !== '/api/suggest') return next()
    try {
      let body = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body += chunk
        if (body.length > 4096) {
          res.writeHead(413).end()
          return
        }
      }
      const request = new Request('http://localhost' + path, {
        method: req.method,
        headers: { 'Content-Type': req.headers['content-type'] ?? '' },
        body: req.method === 'POST' ? body : undefined,
      })
      const response = await search(path === '/api/geocode' ? 'geocode' : 'suggest', request, env)
      res
        .writeHead(response.status, Object.fromEntries(response.headers))
        .end(await response.text())
    } catch {
      res.writeHead(400).end()
    }
  }
}
export default defineConfig(({ mode }) => {
  const middleware = localApi(mode === 'e2e' ? {} : loadEnv(mode, process.cwd(), 'YANDEX_'))
  return {
    server: { host: '127.0.0.1' },
    plugins: [
      react(),
      tailwind(),
      {
        name: 'atlas-local-api',
        configureServer(server) {
          server.middlewares.use(middleware)
        },
        configurePreviewServer(server) {
          server.middlewares.use(middleware)
        },
      },
    ],
  }
})
