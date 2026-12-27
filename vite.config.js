import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'

const DATA_FILE = path.resolve('./coolplanning-data.json')
const BACKUP_DIR = path.resolve('./backups')
const MAX_BACKUPS = 30
const ISOLATION = { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'credentialless' }

// Before the first save of each day, copy the current data file to backups/ (one per day,
// the 30 most recent are kept) so that a bad save can always be rolled back.
function backupDataFile() {
  try {
    if (!fs.existsSync(DATA_FILE)) return
    const d = new Date()
    const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const target = path.join(BACKUP_DIR, `coolplanning-data-${day}.json`)
    if (fs.existsSync(target)) return
    fs.mkdirSync(BACKUP_DIR, { recursive: true })
    fs.copyFileSync(DATA_FILE, target)
    const old = fs.readdirSync(BACKUP_DIR).filter(f => f.startsWith('coolplanning-data-') && f.endsWith('.json')).sort()
    old.slice(0, Math.max(0, old.length - MAX_BACKUPS)).forEach(f => fs.unlinkSync(path.join(BACKUP_DIR, f)))
  } catch (e) {
    console.warn('[coolplanning] backup failed:', e.message)
  }
}

function localFilePlugin() {
  return {
    name: 'local-file-storage',
    configureServer(server) {
      server.middlewares.use('/api/load', (req, res) => {
        if (req.method !== 'GET') { res.statusCode = 405; res.end(); return; }
        if (fs.existsSync(DATA_FILE)) {
          res.setHeader('Content-Type', 'application/json')
          res.end(fs.readFileSync(DATA_FILE, 'utf8'))
        } else {
          res.statusCode = 404
          res.end('{}')
        }
      })
      server.middlewares.use('/api/save', (req, res) => {
        if (req.method !== 'POST') { res.statusCode = 405; res.end(); return; }
        let body = ''
        req.on('data', chunk => body += chunk)
        req.on('end', () => {
          try {
            const parsed = JSON.parse(body) // validate JSON
            if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('invalid shape')
            backupDataFile()
            // Write to a temp file then rename: a crash mid-write cannot corrupt the data file
            const tmp = DATA_FILE + '.tmp'
            fs.writeFileSync(tmp, body, 'utf8')
            fs.renameSync(tmp, DATA_FILE)
            res.setHeader('Content-Type', 'application/json')
            res.end('{"ok":true}')
          } catch {
            res.statusCode = 400
            res.end('{"error":"invalid json"}')
          }
        })
      })
    }
  }
}

export default defineConfig({
  plugins: [react(), localFilePlugin()],
  // transformers.js (offline dictation) must not be pre-bundled: it loads its own WebAssembly
  optimizeDeps: { exclude: ['@huggingface/transformers'] },
  worker: { format: 'es' },
  // Cross-origin isolation lets the offline dictation use several CPU cores.
  server: { headers: ISOLATION },
  preview: { headers: ISOLATION },
})
