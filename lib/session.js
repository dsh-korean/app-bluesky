import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { DEFAULT_CREDENTIAL, DEFAULT_PDS, PUBLIC_APPVIEW } from './constants.js'

const REFRESH_MARGIN_MS = 60_000

export class SessionError extends Error {
  constructor(message, code) {
    super(message)
    this.name = 'SessionError'
    this.code = code
  }
}

function normalizePds(value) {
  const text = typeof value === 'string' ? value.trim() : ''
  if (text === '') return ''
  try {
    return new URL(text).origin
  } catch {
    return ''
  }
}

/** Read the `exp` claim as a scheduling hint. It is not a stable API. */
export function accessExpiresAt(accessJwt) {
  try {
    const payload = String(accessJwt).split('.')[1]
    if (payload === undefined) return 0
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    return Number.isFinite(Number(data?.exp)) ? Number(data.exp) * 1000 : 0
  } catch {
    return 0
  }
}

export class Session {
  constructor({
    store,
    credentials,
    settings,
    xrpc,
    now = () => Date.now(),
    credentialName = DEFAULT_CREDENTIAL
  }) {
    this.store = store
    this.credentials = credentials
    this.settings = settings
    this.xrpc = xrpc
    this.now = now
    this.credentialName = credentialName
    this.session = null
    this.refreshPromise = null
    this.loginPromise = null
  }

  get current() {
    return this.session
  }

  /** Return a usable session, logging in or refreshing when needed. */
  async ensure() {
    if (this.session !== null && !this.isExpiring(this.session)) return this.session
    if (this.session !== null) {
      try {
        return await this.refresh()
      } catch (error) {
        if (!isAuthError(error)) throw error
        this.session = null
        await this.store.clearSession()
      }
    }
    const saved = await this.store.loadSession()
    if (saved !== null) {
      this.session = saved
      if (!this.isExpiring(saved)) return saved
      try {
        return await this.refresh()
      } catch (error) {
        if (!isAuthError(error)) throw error
        this.session = null
        await this.store.clearSession()
      }
    }
    return this.login()
  }

  async login() {
    if (this.loginPromise !== null) return this.loginPromise
    this.loginPromise = (async () => {
      const handle = typeof this.settings.handle === 'string' ? this.settings.handle.trim() : ''
      if (handle === '') throw new SessionError('set your Bluesky handle on the plugin page first', 'MISSING_HANDLE')
      const password = await this.readPassword()
      const configuredPds = normalizePds(this.settings.pds)
      const pds = configuredPds === '' ? await this.resolvePds(handle) : configuredPds
      let data
      try {
        data = await this.xrpc.request('com.atproto.server.createSession', {
          method: 'POST',
          base: pds,
          body: { identifier: handle, password }
        })
      } catch (error) {
        if (error?.status === 401 || error?.code === 'AuthenticationRequired') {
          throw new SessionError('Bluesky rejected the handle or app password', 'LOGIN_FAILED')
        }
        throw error
      }
      const session = toSession(data, pds)
      if (session.accessJwt === '' || session.refreshJwt === '' || session.did === '') {
        throw new SessionError('Bluesky returned an incomplete session', 'LOGIN_FAILED')
      }
      this.session = session
      await this.store.saveSession(session)
      return session
    })().finally(() => {
      this.loginPromise = null
    })
    return this.loginPromise
  }

  async refresh() {
    if (this.refreshPromise !== null) return this.refreshPromise
    this.refreshPromise = (async () => {
      const current = this.session ?? await this.store.loadSession()
      if (current === null || typeof current.refreshJwt !== 'string' || current.refreshJwt === '') {
        throw new SessionError('no refresh token is stored', 'NO_SESSION')
      }
      let data
      try {
        data = await this.xrpc.request('com.atproto.server.refreshSession', {
          method: 'POST',
          base: current.pds,
          token: current.refreshJwt
        })
      } catch (error) {
        if (error?.status === 400 || error?.status === 401 || error?.code === 'ExpiredToken') {
          throw new SessionError('the Bluesky session expired; log in again', 'SESSION_EXPIRED')
        }
        throw error
      }
      const session = toSession({ ...current, ...data }, current.pds)
      if (session.accessJwt === '' || session.refreshJwt === '' || session.did === '') {
        throw new SessionError('Bluesky returned an incomplete session', 'SESSION_EXPIRED')
      }
      this.session = session
      await this.store.saveSession(session)
      return session
    })().finally(() => {
      this.refreshPromise = null
    })
    return this.refreshPromise
  }

  async logout() {
    const current = this.session ?? await this.store.loadSession()
    if (current !== null && typeof current.refreshJwt === 'string' && current.refreshJwt !== '') {
      try {
        await this.xrpc.request('com.atproto.server.deleteSession', {
          method: 'POST',
          base: current.pds,
          token: current.refreshJwt,
          timeoutMs: 8_000
        })
      } catch {
        // A failed server-side delete must not block clearing the local copy.
      }
    }
    this.session = null
    await this.store.clearSession()
  }

  /** What the status tool may show. Never includes a token. */
  status() {
    const current = this.session
    if (current === null) return { loggedIn: false }
    return {
      loggedIn: true,
      handle: current.handle,
      did: current.did,
      pds: current.pds,
      expiresAt: accessExpiresAt(current.accessJwt) || null
    }
  }

  isExpiring(session) {
    const expiresAt = accessExpiresAt(session?.accessJwt)
    return expiresAt > 0 && expiresAt - this.now() < REFRESH_MARGIN_MS
  }

  async readPassword() {
    let value = ''
    if (this.credentials !== undefined && this.credentials !== null) {
      try {
        const hit = await this.credentials.resolve(this.credentialName)
        value = typeof hit?.value === 'string' ? hit.value.trim() : ''
      } catch {
        // A missing or broken credential store falls through to the file.
      }
    }
    if (value === '') value = await this.readPasswordFile()
    if (value === '') {
      throw new SessionError(
        `add your app password on the Bluesky plugin page (${this.credentialName}) or put it in app-password`,
        'MISSING_APP_PASSWORD'
      )
    }
    return value
  }

  /** Fallback for a DSH version whose credential page is unavailable. */
  async readPasswordFile() {
    const dir = typeof this.store?.dir === 'string' ? this.store.dir : ''
    if (dir === '') return ''
    try {
      return (await readFile(join(dir, 'app-password'), 'utf8')).trim()
    } catch {
      return ''
    }
  }

  /** Resolve handle → DID → the `#atproto_pds` service endpoint. */
  async resolvePds(handle) {
    try {
      const resolved = await this.xrpc.request('com.atproto.identity.resolveHandle', {
        base: PUBLIC_APPVIEW,
        params: { handle }
      })
      const did = typeof resolved?.did === 'string' ? resolved.did : ''
      if (did === '') return DEFAULT_PDS
      const docUrl = didDocumentUrl(did)
      if (docUrl === '') return DEFAULT_PDS
      const doc = await this.xrpc.fetchJson(docUrl)
      const service = Array.isArray(doc?.service) ? doc.service : []
      const pds = service.find((entry) => typeof entry?.id === 'string' && entry.id.endsWith('#atproto_pds'))
      const endpoint = normalizePds(pds?.serviceEndpoint)
      return endpoint === '' ? DEFAULT_PDS : endpoint
    } catch {
      return DEFAULT_PDS
    }
  }
}

function toSession(data, pds) {
  return {
    accessJwt: String(data?.accessJwt ?? ''),
    refreshJwt: String(data?.refreshJwt ?? ''),
    did: String(data?.did ?? ''),
    handle: String(data?.handle ?? ''),
    pds: normalizePds(pds) || DEFAULT_PDS,
    savedAt: new Date().toISOString()
  }
}

function isAuthError(error) {
  return error?.status === 400 || error?.status === 401 || error?.code === 'ExpiredToken' || error?.code === 'SESSION_EXPIRED'
}

function didDocumentUrl(did) {
  if (did.startsWith('did:plc:')) return `https://plc.directory/${did}`
  if (did.startsWith('did:web:')) {
    const rest = did.slice('did:web:'.length)
    const parts = rest.split(':').map((part) => decodeURIComponent(part))
    const host = parts.shift()
    if (host === undefined || host === '') return ''
    const path = parts.length === 0 ? '.well-known/did.json' : `${parts.join('/')}/did.json`
    return `https://${host}/${path}`
  }
  return ''
}
