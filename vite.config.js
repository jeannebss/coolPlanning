import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'
import process from 'process'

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

// ── Second copy, in a folder chosen in the app (settings.backupDir): USB stick, other disk… ──
// One file per day, refreshed at most every five minutes. A missing folder (stick unplugged) is skipped.
const COPY_FOLDER = 'coolPlanning-copies'
const COPY_EVERY = 5 * 60 * 1000
let lastCopy = 0, copying = false

const copiesIn = async dir => (await fs.promises.readdir(path.join(dir, COPY_FOLDER)).catch(() => []))
  .filter(f => /^coolplanning-data-\d{4}-\d\d-\d\d\.json$/.test(f)).sort()

async function checkCopyDir(dir) {
  if (typeof dir !== 'string' || !path.isAbsolute(dir)) return 'path'
  const rel = path.relative(path.resolve('.'), path.resolve(dir))
  if (!rel || (!rel.startsWith('..') && !path.isAbsolute(rel))) return 'same'
  const st = await fs.promises.stat(dir).catch(() => null)
  return st?.isDirectory() ? null : 'missing'
}

async function copyOutside(dir) {
  const d = new Date(), folder = path.join(dir, COPY_FOLDER)
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const target = path.join(folder, `coolplanning-data-${day}.json`)
  await fs.promises.mkdir(folder, { recursive: true })
  await fs.promises.copyFile(DATA_FILE, target + '.tmp')
  await fs.promises.rename(target + '.tmp', target) // unplugged halfway: the previous copy stays whole
  const old = await copiesIn(dir)
  for (const f of old.slice(0, Math.max(0, old.length - MAX_BACKUPS))) await fs.promises.unlink(path.join(folder, f))
  lastCopy = Date.now()
  return lastCopy
}

async function autoCopy(dir) {
  if (!dir || copying || Date.now() - lastCopy < COPY_EVERY) return
  copying = true
  try { if (!(await checkCopyDir(dir))) await copyOutside(dir) } catch (e) { console.warn('[coolplanning] second copy failed:', e.message) }
  copying = false
}

async function copyInfo() {
  let dir = ''
  try { dir = JSON.parse(await fs.promises.readFile(DATA_FILE, 'utf8')).settings?.backupDir || '' } catch { /* no data yet */ }
  const drives = process.platform !== 'win32' ? [] : 'DEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(x => `${x}:\\`).filter(x => fs.existsSync(x))
  const available = !!dir && !(await checkCopyDir(dir)), files = available ? await copiesIn(dir) : []
  const last = files.length ? (await fs.promises.stat(path.join(dir, COPY_FOLDER, files.at(-1)))).mtimeMs : null
  return { drives, available, last }
}

// Only the app itself may write: a request sent by another website is refused
const fromElsewhere = req => { try { return !!req.headers.origin && new URL(req.headers.origin).host !== req.headers.host } catch { return true } }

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
      server.middlewares.use('/api/backup', (req, res) => {
        const send = (code, x) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(x)) }
        if (req.method === 'GET') { copyInfo().then(x => send(200, x), () => send(500, {})); return }
        if (req.method !== 'POST' || fromElsewhere(req)) { send(403, {}); return }
        let body = ''
        req.setEncoding('utf8') // an accent split between two chunks stays whole
        req.on('data', chunk => body += chunk)
        req.on('end', async () => {
          try {
            const { dir } = JSON.parse(body), error = await checkCopyDir(dir)
            send(200, error ? { error } : { ok: true, last: await copyOutside(dir) })
          } catch { send(200, { error: 'write' }) }
        })
      })
      server.middlewares.use('/api/save', (req, res) => {
        if (req.method !== 'POST' || fromElsewhere(req)) { res.statusCode = 405; res.end(); return; }
        let body = ''
        req.setEncoding('utf8') // an accent split between two chunks stays whole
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
            autoCopy(parsed.settings?.backupDir)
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
