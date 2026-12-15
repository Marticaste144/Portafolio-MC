import { readFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { defineConfig, loadEnv, type Plugin, type ProxyOptions, type ViteDevServer } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * `vite preview` sirve el build con los MISMOS encabezados de seguridad que
 * vercel.json, para verificar la política de contenido (CSP) en local antes
 * de publicar (npm run test:security).
 */
const vercel = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8')) as {
  headers: { source: string; headers: { key: string; value: string }[] }[]
}
const securityHeaders = Object.fromEntries(
  vercel.headers.find((h) => h.source === '/(.*)')!.headers.map((h) => [h.key, h.value]),
)
// HSTS no aplica a http://localhost
delete securityHeaders['Strict-Transport-Security']

/**
 * Entorno local (npm run local:up): Auth y la API REST de Supabase corren en
 * contenedores propios y el servidor de desarrollo los expone en el mismo
 * origen, bajo /supabase/auth/v1 y /supabase/rest/v1 (como el gateway de
 * Supabase). Así la CSP «connect-src 'self'» sigue valiendo y no hace falta CORS.
 */
function localProxy(env: Record<string, string>): Record<string, ProxyOptions> {
  if (!env.MC_LOCAL_AUTH_URL || !env.MC_LOCAL_REST_URL) return {}
  return {
    '/supabase/auth/v1': { target: env.MC_LOCAL_AUTH_URL, changeOrigin: true, rewrite: (p) => p.replace(/^\/supabase\/auth\/v1/, '') },
    '/supabase/rest/v1': { target: env.MC_LOCAL_REST_URL, changeOrigin: true, rewrite: (p) => p.replace(/^\/supabase\/rest\/v1/, '') },
  }
}

/**
 * POST /api/solicitudes en local: el MISMO código que la función de Vercel
 * (server/solicitudes.ts), con las variables de servidor de .env.local.
 * Nada de esto llega al bundle del navegador.
 */
function localIntake(env: Record<string, string>): Plugin {
  const mount = (server: { middlewares: { use: (path: string, fn: (req: IncomingMessage, res: ServerResponse) => void) => void } }, load: () => Promise<typeof import('./server/solicitudes.ts')>) => {
    server.middlewares.use('/api/solicitudes', (req, res) => {
      void (async () => {
        try {
          const { handleSolicitud, intakeEnv } = await load()
          const chunks: Buffer[] = []
          let size = 0
          for await (const c of req) {
            size += (c as Buffer).length
            if (size > 64 * 1024) break
            chunks.push(c as Buffer)
          }
          const headers = new Headers()
          for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
          const request = new Request(`http://${req.headers.host ?? 'localhost'}/api/solicitudes`, {
            method: req.method,
            headers,
            body: req.method === 'GET' || req.method === 'HEAD' ? undefined : Buffer.concat(chunks),
          })
          const response = await handleSolicitud(request, intakeEnv(env), {
            fetch,
            clientIp: req.socket.remoteAddress ?? 'local',
            log: (event, detail) => console.info(`[solicitudes] ${event}`, detail ?? ''),
          })
          res.statusCode = response.status
          response.headers.forEach((v, k) => res.setHeader(k, v))
          res.end(Buffer.from(await response.arrayBuffer()))
        } catch {
          res.statusCode = 503
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(JSON.stringify({ ok: false, code: 'unavailable' }))
        }
      })()
    })
  }
  return {
    name: 'mc-local-intake',
    configureServer(server: ViteDevServer) {
      mount(server, () => server.ssrLoadModule('/server/solicitudes.ts') as Promise<typeof import('./server/solicitudes.ts')>)
    },
    configurePreviewServer(server) {
      mount(server, () => import('./server/solicitudes.ts'))
    },
  }
}

export default defineConfig(({ mode }) => {
  // Modo «security» (npm run test:security): el bundle se arma sin los .env de
  // esta máquina, como en un build limpio, para que el escáner revise solo lo
  // que viene del repositorio.
  const envDir = mode === 'security' ? 'scripts/security' : process.cwd()
  // Todas las variables (también las de servidor) para los complementos locales.
  // Las del entorno del proceso tienen prioridad sobre .env.local.
  const env = { ...loadEnv(mode, envDir, ''), ...process.env } as Record<string, string>
  const proxy = localProxy(env)
  return {
    envDir,
    plugins: [react(), tailwindcss(), localIntake(env)],
    server: { proxy },
    preview: { headers: securityHeaders, proxy },
  }
})
