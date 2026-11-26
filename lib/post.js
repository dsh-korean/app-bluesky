/**
 * Pure(ish) post helpers: text limits, facets, reply references and embeds.
 * Network lookups are passed in as callbacks, so most of this file is testable
 * without a server.
 */

export const MAX_GRAPHEMES = 300
export const MAX_BYTES = 3_000
export const MAX_LANGS = 3
export const MAX_GRID_IMAGES = 4
export const MAX_IMAGES = 10
export const MAX_IMAGE_BYTES = 2_000_000
export const MAX_LABELS = 10
export const MAX_TAGS = 8

const SEGMENTER = new Intl.Segmenter('ko', { granularity: 'grapheme' })
const URL_RE = /https?:\/\/[^\s<>"'`]+/gu
const TAG_RE = /(^|[\s([{"'「『【（《〈“‘])#([\p{L}\p{N}_]{1,64})/gu
const MENTION_RE = /(^|[\s([{"'「『【（《〈“‘])@([a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+)/gu
const TRAILING_PUNCTUATION = /[.,;:!?、。)\]}”’]+$/u

/** Count graphemes and UTF-8 bytes the same way the Lexicon does. */
export function measure(text) {
  const value = String(text ?? '')
  let graphemes = 0
  for (const _ of SEGMENTER.segment(value)) graphemes += 1
  return { graphemes, bytes: Buffer.byteLength(value, 'utf8') }
}

export function assertText(text) {
  const metrics = measure(text)
  if (metrics.graphemes > MAX_GRAPHEMES || metrics.bytes > MAX_BYTES) {
    const error = new Error(`text is too long: ${metrics.graphemes}/${MAX_GRAPHEMES} graphemes, ${metrics.bytes}/${MAX_BYTES} bytes`)
    error.code = 'TEXT_TOO_LONG'
    error.metrics = metrics
    throw error
  }
  return metrics
}

/**
 * Best-effort language tags for the auto setting. Only scripts with a clear
 * mapping are inferred; Latin text is left to the model so French or German is
 * not mislabeled as English. The tool can always override this with `langs`.
 */
export function inferLangs(text) {
  const value = String(text ?? '')
  const tags = []
  if (/\p{Script=Hangul}/u.test(value)) tags.push('ko')
  if (/\p{Script=Hiragana}|\p{Script=Katakana}/u.test(value)) tags.push('ja')
  else if (/\p{Script=Han}/u.test(value) && !tags.includes('ko')) tags.push('zh')
  if (/\p{Script=Cyrillic}/u.test(value)) tags.push('ru')
  if (/\p{Script=Arabic}/u.test(value)) tags.push('ar')
  if (/\p{Script=Hebrew}/u.test(value)) tags.push('he')
  if (/\p{Script=Thai}/u.test(value)) tags.push('th')
  if (/\p{Script=Devanagari}/u.test(value)) tags.push('hi')
  return tags.slice(0, MAX_LANGS)
}

export function assertLangs(langs) {
  const list = Array.isArray(langs) ? langs.map(String).filter((value) => value.trim() !== '') : []
  if (list.length > MAX_LANGS) {
    const error = new Error(`at most ${MAX_LANGS} language tags are allowed`)
    error.code = 'TOO_MANY_LANGS'
    throw error
  }
  return list
}

/** Byte offset of a UTF-16 index, the form facet indexes use. */
function byteOffset(text, index) {
  return Buffer.byteLength(text.slice(0, index), 'utf8')
}

function overlaps(spans, start, end) {
  return spans.some((span) => start < span.end && end > span.start)
}

/**
 * Detect links, hashtags and mentions. Mentions are resolved with the given
 * callback; a handle that cannot be resolved stays plain text.
 */
export async function detectFacets(text, { resolveHandle = undefined } = {}) {
  const value = String(text ?? '')
  const spans = []

  for (const match of value.matchAll(URL_RE)) {
    const raw = match[0]
    const trimmed = raw.replace(TRAILING_PUNCTUATION, '')
    if (trimmed === '') continue
    const start = match.index
    const end = start + trimmed.length
    if (overlaps(spans, start, end)) continue
    spans.push({ start, end, feature: { $type: 'app.bsky.richtext.facet#link', uri: trimmed } })
  }

  for (const match of value.matchAll(TAG_RE)) {
    const start = match.index + match[1].length
    const end = start + match[0].length - match[1].length
    if (overlaps(spans, start, end)) continue
    spans.push({ start, end, feature: { $type: 'app.bsky.richtext.facet#tag', tag: match[2] } })
  }

  const mentions = []
  for (const match of value.matchAll(MENTION_RE)) {
    const handle = match[2].replace(TRAILING_PUNCTUATION, '')
    if (handle === '') continue
    const start = match.index + match[1].length
    const end = start + 1 + handle.length
    if (overlaps(spans, start, end)) continue
    mentions.push({ start, end, handle })
  }
  if (typeof resolveHandle === 'function' && mentions.length > 0) {
    const dids = await Promise.all(mentions.map((mention) => resolveHandle(mention.handle).catch(() => null)))
    for (let index = 0; index < mentions.length; index++) {
      const did = dids[index]
      if (typeof did !== 'string' || did === '') continue
      const { start, end } = mentions[index]
      for (const feature of [{ $type: 'app.bsky.richtext.facet#mention', did }]) {
        spans.push({ start, end, feature })
      }
    }
  }

  return spans
    .sort((a, b) => a.start - b.start || b.end - a.end)
    .map((span) => ({
      index: { byteStart: byteOffset(value, span.start), byteEnd: byteOffset(value, span.end) },
      features: [span.feature]
    }))
}

/** Build the self-label wrapper used by `app.bsky.feed.post`. */
export function selfLabels(values) {
  const list = Array.isArray(values) ? values.map(String).map((value) => value.trim()).filter(Boolean) : []
  if (list.length === 0) return undefined
  if (list.length > MAX_LABELS) {
    const error = new Error(`at most ${MAX_LABELS} self labels are allowed`)
    error.code = 'TOO_MANY_LABELS'
    throw error
  }
  for (const value of list) {
    if (value.length > 128) {
      const error = new Error('a self label is too long')
      error.code = 'LABEL_TOO_LONG'
      throw error
    }
  }
  return { $type: 'com.atproto.label.defs#selfLabels', values: list.map((val) => ({ val })) }
}

/**
 * Build the image embed: 1-4 images use `app.bsky.embed.images`, 5-10 use
 * `app.bsky.embed.gallery`. Alt text is optional and sent as an empty string;
 * gallery items always carry an aspectRatio (1:1 when the header was unknown).
 */
export function imageEmbed(images) {
  const list = Array.isArray(images) ? images : []
  if (list.length === 0) return undefined
  if (list.length > MAX_IMAGES) {
    const error = new Error(`at most ${MAX_IMAGES} images are allowed`)
    error.code = 'TOO_MANY_IMAGES'
    throw error
  }
  const normalized = list.map((image) => ({
    image: image?.blob,
    alt: typeof image?.alt === 'string' ? image.alt.trim() : '',
    aspectRatio: normalizeAspectRatio(image?.aspectRatio)
  }))
  if (normalized.length > MAX_GRID_IMAGES) {
    return {
      $type: 'app.bsky.embed.gallery',
      items: normalized.map((item) => ({
        $type: 'app.bsky.embed.gallery#image',
        image: item.image,
        alt: item.alt,
        aspectRatio: item.aspectRatio ?? { width: 1000, height: 1000 }
      }))
    }
  }
  return {
    $type: 'app.bsky.embed.images',
    images: normalized.map((item) => {
      const image = { image: item.image, alt: item.alt }
      if (item.aspectRatio !== null) image.aspectRatio = item.aspectRatio
      return image
    })
  }
}

function normalizeAspectRatio(value) {
  const width = Number(value?.width)
  const height = Number(value?.height)
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return null
  return { width: Math.round(width), height: Math.round(height) }
}

/** Quote-post embed. */
export function quoteEmbed(uri, cid) {
  return { $type: 'app.bsky.embed.record', record: { uri, cid } }
}

/** Quote plus images. */
export function quoteWithMedia(uri, cid, media) {
  return {
    $type: 'app.bsky.embed.recordWithMedia',
    record: { $type: 'app.bsky.embed.record', record: { uri, cid } },
    media
  }
}

/** Strong references for a reply, given the parent post view. */
export function replyRefs(parent) {
  if (typeof parent?.uri !== 'string' || typeof parent?.cid !== 'string') {
    const error = new Error('the reply target has no uri/cid')
    error.code = 'REPLY_TARGET_INVALID'
    throw error
  }
  const parentRef = { uri: parent.uri, cid: parent.cid }
  const root = parent.record?.reply?.root
  if (root !== undefined && typeof root.uri === 'string' && typeof root.cid === 'string') {
    return { root: { uri: root.uri, cid: root.cid }, parent: parentRef }
  }
  return { root: parentRef, parent: parentRef }
}

/** Build one `app.bsky.feed.post` record, omitting empty optional fields. */
export function buildPostRecord({
  text = '',
  createdAt = new Date().toISOString(),
  langs = undefined,
  facets = undefined,
  reply = undefined,
  embed = undefined,
  labels = undefined,
  tags = undefined
} = {}) {
  const record = { $type: 'app.bsky.feed.post', text, createdAt }
  const langList = langs === undefined ? [] : assertLangs(langs)
  if (langList.length > 0) record.langs = langList
  if (Array.isArray(facets) && facets.length > 0) record.facets = facets
  if (reply !== undefined) record.reply = reply
  if (embed !== undefined) record.embed = embed
  if (labels !== undefined) record.labels = labels
  if (Array.isArray(tags) && tags.length > 0) {
    if (tags.length > MAX_TAGS) {
      const error = new Error(`at most ${MAX_TAGS} tags are allowed`)
      error.code = 'TOO_MANY_TAGS'
      throw error
    }
    record.tags = tags.map(String)
  }
  return record
}

/** Flatten a `getPostThread` response into post rows with a depth. */
export function flattenThread(node, depth = 0, rows = []) {
  if (node === null || typeof node !== 'object') return rows
  if (node.$type === 'app.bsky.feed.defs#notFoundPost' || node.notFound === true) return rows
  if (node.$type === 'app.bsky.feed.defs#blockedPost' || node.blocked === true) return rows
  if (node.post !== undefined && node.post !== null) {
    rows.push({ depth, post: node.post })
    for (const reply of Array.isArray(node.replies) ? node.replies : []) flattenThread(reply, depth + 1, rows)
    return rows
  }
  if (typeof node.uri === 'string' && typeof node.cid === 'string') rows.push({ depth, post: node })
  return rows
}
