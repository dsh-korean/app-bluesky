import { chmod, mkdir, open, readFile, rename, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { homedir } from 'node:os'

/** The folder DSH uses when no explicit data folder is set. */
export function defaultDataDir(env = process.env) {
  const root = typeof env.DSH_HOME === 'string' && env.DSH_HOME.trim() !== ''
    ? env.DSH_HOME.trim()
    : join(homedir(), '.dsh')
  return join(root, 'dsh-bluesky')
}

/** Keep only the fields a session needs, and reject anything incomplete. */
export function normalizeSession(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return null
  const accessJwt = typeof value.accessJwt === 'string' ? value.accessJwt : ''
  const refreshJwt = typeof value.refreshJwt === 'string' ? value.refreshJwt : ''
  const did = typeof value.did === 'string' ? value.did : ''
  const handle = typeof value.handle === 'string' ? value.handle : ''
  const pds = typeof value.pds === 'string' ? value.pds : ''
  if (accessJwt === '' || refreshJwt === '' || did === '' || pds === '') return null
  return {
    accessJwt,
    refreshJwt,
    did,
    handle,
    pds,
    savedAt: typeof value.savedAt === 'string' ? value.savedAt : ''
  }
}

/**
 * Session and audit storage. Tokens live in one 0600 file under the plugin's
 * data folder; the audit log never carries tokens or the app password.
 */
export class FileStore {
  constructor(dir) {
    this.dir = dir
    this.sessionPath = join(dir, 'session.json')
    this.auditPath = join(dir, 'audit.ndjson')
  }

  async loadSession() {
    try {
      const raw = await readFile(this.sessionPath, 'utf8')
      return normalizeSession(JSON.parse(raw))
    } catch {
      return null
    }
  }

  async saveSession(session) {
    const record = normalizeSession({ ...session, pds: session.pds })
    if (record === null) throw new Error('session is incomplete')
    await mkdir(this.dir, { recursive: true, mode: 0o700 })
    const temp = `${this.sessionPath}.tmp`
    const handle = await open(temp, 'w', 0o600)
    try {
      await handle.writeFile(`${JSON.stringify(record)}\n`, 'utf8')
      await handle.sync()
    } finally {
      await handle.close()
    }
    await rename(temp, this.sessionPath)
    await chmod(this.sessionPath, 0o600).catch(() => {})
  }

  async clearSession() {
    try {
      await unlink(this.sessionPath)
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error
    }
  }

  async appendAudit(entry) {
    await mkdir(this.dir, { recursive: true, mode: 0o700 })
    const line = JSON.stringify({ at: new Date().toISOString(), ...entry })
    const handle = await open(this.auditPath, 'a', 0o600)
    try {
      await handle.writeFile(`${line}\n`, 'utf8')
    } finally {
      await handle.close()
    }
  }
}

/** In-memory store for tests. */
export class MemoryStore {
  constructor(session = null) {
    this.session = session
    this.audit = []
  }

  async loadSession() {
    return this.session === null ? null : normalizeSession(this.session)
  }

  async saveSession(session) {
    this.session = normalizeSession(session)
  }

  async clearSession() {
    this.session = null
  }

  async appendAudit(entry) {
    this.audit.push(entry)
  }
}
