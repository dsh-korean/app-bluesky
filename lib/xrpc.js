/**
 * Small XRPC transport. It knows URLs, JSON and binary bodies, timeouts and the
 * 429 headers; it does not know sessions or Bluesky records.
 */

const DEFAULT_TIMEOUT_MS = 30_000
const MAX_WAIT_MS = 24 * 60 * 60 * 1000

export class XrpcError extends Error {
  constructor(message, { status = 0, code = '', waitMs = 0, body = '' } = {}) {
    super(message)
    this.name = 'XrpcError'
    this.status = status
    this.code = code
    this.waitMs = waitMs
    this.body = body
  }
}

/** Read a Retry-After or RateLimit-Reset header as milliseconds to wait. */
export function parseWaitMs(headers, now = Date.now()) {
  const clamp = (value) => Math.max(1_000, Math.min(MAX_WAIT_MS, Math.round(value)))
  const retryAfter = headers?.get?.('retry-after')
  if (typeof retryAfter === 'string' && retryAfter.trim() !== '') {
    const seconds = Number(retryAfter)
    if (Number.isFinite(seconds)) return clamp(seconds * 1000)
    const date = Date.parse(retryAfter)
    if (Number.isFinite(date)) return clamp(date - now)
  }
  const reset = headers?.get?.('ratelimit-reset') ?? headers?.get?.('x-ratelimit-reset')
  if (typeof reset === 'string' && reset.trim() !== '') {
    const value = Number(reset)
    if (Number.isFinite(value)) {
      const millis = value > 1e12 ? value : value * 1000
      return clamp(millis - now)
    }
  }
  return 60_000
}

/** Build `/xrpc/{nsid}` with query parameters (arrays repeat the name). */
export function buildUrl(base, nsid, params = undefined) {
  const origin = String(base ?? '').trim()
  if (origin === '') throw new XrpcError('missing service URL', { code: 'MISSING_SERVICE' })
  const url = new URL(`/xrpc/${nsid}`, origin.endsWith('/') ? origin : `${origin}/`)
  if (params !== undefined && params !== null) {
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null) continue
      if (Array.isArray(value)) {
        for (const item of value) if (item !== undefined && item !== null) url.searchParams.append(key, String(item))
      } else {
        url.searchParams.append(key, String(value))
      }
    }
  }
  return url
}

export class Xrpc {
  constructor({ fetchImpl = globalThis.fetch, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
    this.fetchImpl = fetchImpl
    this.timeoutMs = timeoutMs
  }

  async request(nsid, {
    method = 'GET',
    params = undefined,
    body = undefined,
    base,
    token = undefined,
    headers = {},
    signal = undefined,
    timeoutMs = this.timeoutMs,
    contentType = undefined
  } = {}) {
    const url = buildUrl(base, nsid, params)
    const nextHeaders = { ...headers }
    if (token) nextHeaders.Authorization = `Bearer ${token}`
    const init = { method, headers: nextHeaders }
    if (body !== undefined) {
      if (body instanceof Uint8Array) {
        init.body = body
        nextHeaders['Content-Type'] = contentType ?? 'application/octet-stream'
      } else {
        init.body = JSON.stringify(body)
        nextHeaders['Content-Type'] = 'application/json'
      }
    }
    const timeout = AbortSignal.timeout(timeoutMs)
    init.signal = signal === undefined ? timeout : AbortSignal.any([signal, timeout])

    let response
    try {
      response = await this.fetchImpl(url, init)
    } catch (error) {
      if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
        throw new XrpcError(`request timed out after ${timeoutMs} ms`, { code: 'TIMEOUT' })
      }
      throw new XrpcError(`network error: ${error?.message ?? error}`, { code: 'NETWORK' })
    }

    const text = await response.text()
    let data
    try {
      data = text === '' ? {} : JSON.parse(text)
    } catch {
      data = undefined
    }
    if (!response.ok) {
      const code = typeof data?.error === 'string' ? data.error : `HTTP_${response.status}`
      const message = typeof data?.message === 'string' && data.message.trim() !== ''
        ? data.message
        : text.slice(0, 300) || response.statusText
      throw new XrpcError(message, {
        status: response.status,
        code,
        waitMs: response.status === 429 ? parseWaitMs(response.headers) : 0,
        body: text.slice(0, 500)
      })
    }
    return data ?? {}
  }

  /** Fetch a plain JSON document (DID documents and other non-XRPC URLs). */
  async fetchJson(url, { timeoutMs = this.timeoutMs } = {}) {
    let response
    try {
      response = await this.fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs) })
    } catch (error) {
      if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
        throw new XrpcError(`request timed out after ${timeoutMs} ms`, { code: 'TIMEOUT' })
      }
      throw new XrpcError(`network error: ${error?.message ?? error}`, { code: 'NETWORK' })
    }
    if (!response.ok) throw new XrpcError(`HTTP ${response.status}`, { status: response.status, code: `HTTP_${response.status}` })
    return response.json()
  }
}
