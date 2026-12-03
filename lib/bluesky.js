import { readFile } from 'node:fs/promises'
import { extname, resolve as resolvePath } from 'node:path'
import { imageSize } from './image-size.js'
import { APPVIEW_PROXY, PUBLIC_APPVIEW, PUBLIC_SEARCH_APPVIEW } from './constants.js'
import {
  MAX_IMAGE_BYTES,
  MAX_IMAGES,
  assertLangs,
  assertText,
  inferLangs,
  buildPostRecord,
  detectFacets,
  imageEmbed,
  measure,
  quoteEmbed,
  quoteWithMedia,
  replyRefs,
  selfLabels
} from './post.js'
import { nextTid } from './tid.js'

const MIME_BY_EXTENSION = new Map([
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.png', 'image/png'],
  ['.webp', 'image/webp'],
  ['.gif', 'image/gif']
])

const MAX_THREAD_POSTS = 10
const PENDING_TTL_MS = 60 * 60 * 1000
const MENTION_TTL_MS = 10 * 60 * 1000
const LABELER_URI_RE = /^at:\/\/(did:[^/]+)\/app\.bsky\.labeler\.service\/self$/u

export function parsePostUri(uri) {
  const match = /^at:\/\/(did:[^/]+)\/app\.bsky\.feed\.post\/([^/]+)$/u.exec(String(uri ?? ''))
  return match === null ? null : { did: match[1], rkey: match[2] }
}

export function parseLabelerUri(uri) {
  const match = LABELER_URI_RE.exec(String(uri ?? ''))
  return match === null ? null : { did: match[1] }
}

export class Bluesky {
  constructor({
    session,
    xrpc,
    settings,
    store,
    now = () => Date.now(),
    readFileImpl = readFile
  }) {
    this.session = session
    this.xrpc = xrpc
    this.settings = settings
    this.store = store
    this.now = now
    this.readFile = readFileImpl
    this.pending = new Map()
    this.mentionCache = new Map()
  }

  publicRequest(nsid, options = {}) {
    return this.xrpc.request(nsid, { ...options, base: PUBLIC_APPVIEW })
  }

  async authedRequest(nsid, options = {}) {
    let session = await this.session.ensure()
    const headers = { ...options.headers }
    if (nsid.startsWith('app.bsky.')) headers['atproto-proxy'] = APPVIEW_PROXY
    try {
      return await this.xrpc.request(nsid, {
        ...options,
        base: session.pds,
        token: session.accessJwt,
        headers
      })
    } catch (error) {
      if (error?.status !== 401) throw error
      session = await this.session.refresh()
      return this.xrpc.request(nsid, {
        ...options,
        base: session.pds,
        token: session.accessJwt,
        headers
      })
    }
  }

  async profile(actor = undefined) {
    const target = typeof actor === 'string' && actor.trim() !== ''
      ? actor.trim().replace(/^@/u, '')
      : (this.session.current?.handle ?? (await this.session.ensure()).handle)
    if (this.session.current !== null) {
      try {
        return await this.authedRequest('app.bsky.actor.getProfile', { params: { actor: target } })
      } catch (error) {
        if (error?.status !== 401 && error?.status !== 403 && error?.code !== 'SESSION_EXPIRED') throw error
      }
    }
    return this.publicRequest('app.bsky.actor.getProfile', { params: { actor: target } })
  }

  async timeline({ limit = 20, cursor = undefined } = {}) {
    return this.authedRequest('app.bsky.feed.getTimeline', {
      params: { limit, cursor, algorithm: undefined }
    })
  }

  async notifications({ limit = 20, cursor = undefined } = {}) {
    const [list, unread] = await Promise.all([
      this.authedRequest('app.bsky.notification.listNotifications', { params: { limit, cursor } }),
      this.authedRequest('app.bsky.notification.getUnreadCount')
    ])
    return { ...list, unreadCount: Number(unread?.count ?? 0) }
  }

  async search({ query, limit = 20, cursor = undefined, sort = undefined, author = undefined, since = undefined, until = undefined, lang = undefined, languageMode = 'auto' } = {}) {
    // `lang` is an explicit tag; otherwise the mode decides. Auto keeps a
    // Korean query in Korean and leaves other languages unfiltered.
    let language = lang
    if (typeof language !== 'string' || language.trim() === '') {
      if (languageMode === 'ko') language = 'ko'
      else if (languageMode === 'any') language = undefined
      else if (/\p{Script=Hangul}/u.test(String(query ?? ''))) language = 'ko'
      else language = undefined
    }
    // public.api.bsky.app serves searchPosts with 403; the uncached AppView
    // host answers the same query without authentication.
    return this.xrpc.request('app.bsky.feed.searchPosts', {
      base: PUBLIC_SEARCH_APPVIEW,
      params: { q: query, limit, cursor, sort, author, since, until, lang: language }
    })
  }

  async searchActors({ query, limit = 30, cursor = undefined } = {}) {
    return this.publicRequest('app.bsky.actor.searchActors', {
      params: { q: query, limit, cursor }
    })
  }

  /**
   * Check which DIDs run a labeler service. getServices accepts at most 25
   * DIDs per request, so chunk the candidates instead of dropping the rest.
   * Only verified `app.bsky.labeler.service/self` records are kept, deduplicated by DID.
   */
  async labelerServices({ dids = [] } = {}) {
    const unique = [...new Set((Array.isArray(dids) ? dids : []).filter((did) => typeof did === 'string' && did.trim() !== ''))]
    const byDid = new Map()
    for (let start = 0; start < unique.length; start += 25) {
      const data = await this.publicRequest('app.bsky.labeler.getServices', {
        params: { dids: unique.slice(start, start + 25), detailed: true }
      })
      for (const view of Array.isArray(data?.views) ? data.views : []) {
        const parsed = parseLabelerUri(view?.uri)
        if (parsed === null) continue
        const creatorDid = typeof view?.creator?.did === 'string' && view.creator.did.trim() !== ''
          ? view.creator.did.trim()
          : null
        if (creatorDid !== null && creatorDid !== parsed.did) continue
        const did = creatorDid ?? parsed.did
        if (!byDid.has(did)) byDid.set(did, view)
      }
    }
    return [...byDid.values()]
  }

  /**
   * One-call investigation for "블루스카이에서 X 조사해서 정리해줘": search
   * posts and accounts, then detect labeler services among the accounts.
   * Labeler/moderation topics also try the Korean/English spelling so a
   * Korean request does not miss English-language labeler accounts.
   */
  async research({ query, languageMode = 'auto', limit = 20, actorLimit = 30 } = {}) {
    const topic = String(query ?? '').trim()
    if (topic === '') {
      const error = new Error('query is required')
      error.code = 'EMPTY_QUERY'
      throw error
    }
    const postLimit = Math.max(1, Math.min(100, Number(limit) || 20))
    const actorCap = Math.max(1, Math.min(100, Number(actorLimit) || 30))
    const labelerTopic = /라벨러|모더레이션|labeler|moderation/iu.test(topic)
    const postQueries = [...new Set([topic, ...(labelerTopic ? ['labeler', '라벨러'] : [])])]
    const actorQueries = [...new Set([topic, ...(labelerTopic ? ['labeler', 'moderation'] : [])])]
    const [postLists, actorLists] = await Promise.all([
      Promise.all(postQueries.map((value) => this.search({ query: value, limit: postLimit, languageMode }))),
      Promise.all(actorQueries.map((value) => this.searchActors({ query: value, limit: actorCap })))
    ])
    const byUri = new Map()
    for (const result of postLists) {
      for (const post of result?.posts ?? []) {
        if (typeof post?.uri === 'string' && !byUri.has(post.uri)) byUri.set(post.uri, post)
      }
    }
    const byDid = new Map()
    for (const result of actorLists) {
      for (const actor of result?.actors ?? []) {
        if (typeof actor?.did === 'string' && !byDid.has(actor.did)) byDid.set(actor.did, actor)
      }
    }
    const posts = [...byUri.values()].slice(0, postLimit)
    const actors = [...byDid.values()].slice(0, actorCap)
    const labelers = await this.labelerServices({ dids: actors.map((actor) => actor.did) })
    const snapshotAt = new Date(this.now()).toISOString()
    return { query: topic, snapshotAt, postQueries, actorQueries, posts, actors, labelers }
  }

  async thread({ uri, depth = 6, parentHeight = 0 } = {}) {
    return this.publicRequest('app.bsky.feed.getPostThread', {
      params: { uri, depth, parentHeight }
    })
  }

  async resolveHandle(handle) {
    const key = String(handle ?? '').trim().toLowerCase()
    if (key === '') return null
    const cached = this.mentionCache.get(key)
    if (cached !== undefined && this.now() - cached.at < MENTION_TTL_MS) return cached.did
    try {
      const data = await this.publicRequest('com.atproto.identity.resolveHandle', { params: { handle: key } })
      const did = typeof data?.did === 'string' ? data.did : null
      if (did !== null) this.mentionCache.set(key, { did, at: this.now() })
      return did
    } catch {
      return null
    }
  }

  async getPost(uri) {
    const data = await this.publicRequest('app.bsky.feed.getPosts', { params: { uris: [uri] } })
    const posts = Array.isArray(data?.posts) ? data.posts : []
    return posts[0] ?? null
  }

  async replyRefsFor(uri) {
    const data = await this.publicRequest('app.bsky.feed.getPostThread', {
      params: { uri, depth: 0, parentHeight: 0 }
    })
    const node = data?.thread
    const post = node?.post ?? (typeof node?.uri === 'string' ? node : null)
    if (post === null) {
      const error = new Error('the reply target was not found')
      error.code = 'REPLY_TARGET_NOT_FOUND'
      throw error
    }
    return replyRefs(post)
  }

  async quoteRef(uri) {
    const post = await this.getPost(uri)
    if (post === null || typeof post.cid !== 'string') {
      const error = new Error('the quote target was not found')
      error.code = 'QUOTE_TARGET_NOT_FOUND'
      throw error
    }
    return { uri: post.uri, cid: post.cid }
  }

  async uploadImage({ path, alt, aspectRatio = undefined }) {
    const input = typeof path === 'string' ? path.trim() : ''
    const filePath = input === '' ? '' : resolvePath(input)
    if (filePath === '') {
      const error = new Error('each image needs a file path')
      error.code = 'IMAGE_PATH_REQUIRED'
      throw error
    }
    const altText = typeof alt === 'string' ? alt.trim() : ''
    const mimeType = MIME_BY_EXTENSION.get(extname(filePath).toLowerCase())
    if (mimeType === undefined) {
      const error = new Error(`unsupported image type: ${filePath}`)
      error.code = 'IMAGE_TYPE_UNSUPPORTED'
      throw error
    }
    let bytes
    try {
      bytes = await this.readFile(filePath)
    } catch (error) {
      const wrapped = new Error(`could not read image: ${filePath}`)
      wrapped.code = 'IMAGE_READ_FAILED'
      wrapped.cause = error
      throw wrapped
    }
    if (bytes.length > MAX_IMAGE_BYTES) {
      const error = new Error(`image is too large (${bytes.length} bytes): ${filePath}`)
      error.code = 'IMAGE_TOO_LARGE'
      throw error
    }
    const data = await this.authedRequest('com.atproto.repo.uploadBlob', {
      method: 'POST',
      body: bytes,
      contentType: mimeType,
      timeoutMs: 60_000
    })
    if (data?.blob === undefined) {
      const error = new Error(`upload did not return a blob: ${filePath}`)
      error.code = 'IMAGE_UPLOAD_FAILED'
      throw error
    }
    const image = { blob: data.blob, alt: altText }
    let ratio = null
    if (aspectRatio !== undefined) {
      const width = Number(aspectRatio?.width)
      const height = Number(aspectRatio?.height)
      if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
        const error = new Error(`invalid aspectRatio: ${filePath}`)
        error.code = 'IMAGE_RATIO_INVALID'
        throw error
      }
      ratio = { width: Math.round(width), height: Math.round(height) }
    } else {
      const measured = imageSize(bytes)
      ratio = measured !== null && measured.width > 0 && measured.height > 0 ? measured : null
    }
    if (ratio !== null) image.aspectRatio = ratio
    return image
  }

  /**
   * Preview or publish. A publish needs both `dryRun: false` and `confirm: true`;
   * a retry of the same content reuses the same rkeys and createdAt for an hour.
   */
  async post({
    text = '',
    thread = undefined,
    replyTo = undefined,
    quote = undefined,
    images = undefined,
    langs = undefined,
    labels = undefined,
    dryRun = true,
    confirm = false
  } = {}) {
    const texts = Array.isArray(thread) && thread.length > 0
      ? thread.map((value) => String(value ?? ''))
      : [String(text ?? '')]
    if (texts.length > MAX_THREAD_POSTS) {
      const error = new Error(`at most ${MAX_THREAD_POSTS} posts are allowed in one thread`)
      error.code = 'THREAD_TOO_LONG'
      throw error
    }
    for (const value of texts) assertText(value)
    const explicitLangs = Array.isArray(langs) ? assertLangs(langs) : null
    const configuredLangs = Array.isArray(this.settings.defaultLangs) ? assertLangs(this.settings.defaultLangs) : []
    const langList = explicitLangs !== null && explicitLangs.length > 0
      ? explicitLangs
      : (configuredLangs.length > 0 ? configuredLangs : inferLangs(texts.join('\n')))
    const labelRecord = selfLabels(labels)
    const imageList = Array.isArray(images) ? images : []
    if (imageList.length > MAX_IMAGES) {
      const error = new Error(`at most ${MAX_IMAGES} images are allowed`)
      error.code = 'TOO_MANY_IMAGES'
      throw error
    }

    const facets = await Promise.all(texts.map((value) => detectFacets(value, { resolveHandle: (handle) => this.resolveHandle(handle) })))
    const reply = typeof replyTo === 'string' && replyTo.trim() !== '' ? await this.replyRefsFor(replyTo.trim()) : undefined
    const quoteTarget = typeof quote === 'string' && quote.trim() !== '' ? await this.quoteRef(quote.trim()) : null
    if (texts[0].trim() === '' && imageList.length === 0 && quoteTarget === null) {
      const error = new Error('a post needs text, images or a quote')
      error.code = 'EMPTY_POST'
      throw error
    }
    for (let index = 1; index < texts.length; index++) {
      if (texts[index].trim() === '') {
        const error = new Error(`thread post ${index + 1} is empty`)
        error.code = 'EMPTY_THREAD_POST'
        throw error
      }
    }
    const previewPosts = texts.map((value, index) => ({
      index,
      text: value,
      ...measure(value),
      facets: facets[index].length,
      images: index === 0 ? imageList.map((image) => ({ path: image?.path, alt: image?.alt })) : [],
      reply: index === 0 ? (reply === undefined ? null : 'replyTo') : 'previous post',
      quote: index === 0 && quoteTarget !== null ? quoteTarget.uri : null
    }))
    const preview = {
      dryRun: true,
      willPost: false,
      posts: previewPosts,
      langs: langList,
      labels: labelRecord?.values?.map((item) => item.val) ?? [],
      confirmHint: 'Call again with dryRun:false and confirm:true to publish this exact content.'
    }
    if (dryRun !== false) return preview
    if (confirm !== true) {
      const error = new Error('publishing needs confirm:true after the preview')
      error.code = 'CONFIRM_REQUIRED'
      error.preview = preview
      throw error
    }

    const session = await this.session.ensure()
    const key = JSON.stringify({
      texts,
      replyTo: typeof replyTo === 'string' ? replyTo.trim() : '',
      quote: quoteTarget?.uri ?? '',
      langs: langList,
      labels: labelRecord?.values ?? [],
      images: imageList.map((image) => ({ path: image?.path, alt: image?.alt }))
    })
    const now = this.now()
    let plan = this.pending.get(key)
    if (plan === undefined || now - plan.at > PENDING_TTL_MS) {
      plan = {
        at: now,
        posts: texts.map(() => ({ rkey: nextTid(now), createdAt: new Date(now).toISOString(), uri: null, cid: null }))
      }
      this.pending.set(key, plan)
    }

    let media
    if (imageList.length > 0) {
      const uploaded = []
      for (const image of imageList) uploaded.push(await this.uploadImage(image))
      media = imageEmbed(uploaded)
    }
    const firstEmbed = quoteTarget === null
      ? media
      : (media === undefined ? quoteEmbed(quoteTarget.uri, quoteTarget.cid) : quoteWithMedia(quoteTarget.uri, quoteTarget.cid, media))

    let root = reply?.root
    let parent = reply?.parent
    const posted = []
    try {
      for (let index = 0; index < texts.length; index++) {
        const entry = plan.posts[index]
        if (entry.uri !== null) {
          posted.push({ uri: entry.uri, cid: entry.cid })
          root = root ?? { uri: entry.uri, cid: entry.cid }
          parent = { uri: entry.uri, cid: entry.cid }
          continue
        }
        const record = buildPostRecord({
          text: texts[index],
          createdAt: entry.createdAt,
          langs: langList,
          facets: facets[index],
          reply: index === 0 ? reply : (root === undefined || parent === undefined ? undefined : { root, parent }),
          embed: index === 0 ? firstEmbed : undefined,
          labels: labelRecord
        })
        const data = await this.authedRequest('com.atproto.repo.putRecord', {
          method: 'POST',
          body: {
            repo: session.did,
            collection: 'app.bsky.feed.post',
            rkey: entry.rkey,
            record,
            validate: true
          }
        })
        entry.uri = String(data?.uri ?? '')
        entry.cid = String(data?.cid ?? '')
        if (entry.uri === '' || entry.cid === '') {
          entry.uri = null
          entry.cid = null
          const error = new Error('putRecord did not return a uri/cid')
          error.code = 'POST_WRITE_FAILED'
          throw error
        }
        posted.push({ uri: entry.uri, cid: entry.cid })
        root = root ?? { uri: entry.uri, cid: entry.cid }
        parent = { uri: entry.uri, cid: entry.cid }
        await this.audit({ action: 'post', uri: entry.uri, text: texts[index].slice(0, 120), images: index === 0 ? imageList.length : 0 })
      }
      this.pending.delete(key)
      return { dryRun: false, willPost: true, posted, thread: texts.length > 1 }
    } catch (error) {
      error.posted = posted
      error.remaining = texts.length - posted.length
      throw error
    }
  }

  async delete(uri, { confirm = false } = {}) {
    const session = await this.session.ensure()
    const parsed = parsePostUri(uri)
    if (parsed === null) {
      const error = new Error('uri must be an at:// post URI')
      error.code = 'INVALID_POST_URI'
      throw error
    }
    if (parsed.did !== session.did) {
      const error = new Error('you can only delete your own posts')
      error.code = 'NOT_OWN_POST'
      throw error
    }
    if (confirm !== true) return { dryRun: true, willDelete: uri, confirmHint: 'Call again with confirm:true to delete this post.' }
    const data = await this.authedRequest('com.atproto.repo.deleteRecord', {
      method: 'POST',
      body: { repo: session.did, collection: 'app.bsky.feed.post', rkey: parsed.rkey }
    })
    await this.audit({ action: 'delete', uri })
    return { dryRun: false, deleted: true, uri, commit: data?.commit ?? null }
  }

  async audit(entry) {
    if (this.store?.appendAudit === undefined) return
    try {
      await this.store.appendAudit(entry)
    } catch {
      // The audit log is best effort; it must not fail a post.
    }
  }
}
