import { compactFeed, compactNotifications, compactPost, compactSearch, renderJson, renderNotifications, renderPosts, renderPreview } from './format.js'
import { flattenThread } from './post.js'

const READ_TIMEOUT_MS = 60_000
const WRITE_TIMEOUT_MS = 120_000

const KNOWN_ERRORS = new Set([
  'TEXT_TOO_LONG',
  'TOO_MANY_LANGS',
  'TOO_MANY_IMAGES',
  'TOO_MANY_LABELS',
  'TOO_MANY_TAGS',
  'EMPTY_POST',
  'EMPTY_THREAD_POST',
  'EMPTY_QUERY',
  'POST_WRITE_FAILED',
  'IMAGE_PATH_REQUIRED',
  'IMAGE_TOO_LARGE',
  'IMAGE_TYPE_UNSUPPORTED',
  'IMAGE_READ_FAILED',
  'IMAGE_RATIO_INVALID',
  'IMAGE_UPLOAD_FAILED',
  'REPLY_TARGET_INVALID',
  'REPLY_TARGET_NOT_FOUND',
  'QUOTE_TARGET_NOT_FOUND',
  'CONFIRM_REQUIRED',
  'INVALID_POST_URI',
  'NOT_OWN_POST',
  'MISSING_HANDLE',
  'MISSING_APP_PASSWORD',
  'MISSING_CREDENTIAL_SERVICE',
  'LOGIN_FAILED',
  'SESSION_EXPIRED',
  'NO_SESSION'
])

function errorResult(error) {
  if (error?.status === 429) {
    const waitMs = Number(error.waitMs ?? 60_000)
    return {
      ok: false,
      code: 'RATE_LIMITED',
      message: `Bluesky rate limit; retry in about ${Math.ceil(waitMs / 1000)} seconds`,
      waitMs
    }
  }
  if (KNOWN_ERRORS.has(error?.code)) {
    const result = { ok: false, code: error.code, message: error.message }
    if (error.preview !== undefined) result.preview = error.preview
    if (error.posted !== undefined) result.posted = error.posted
    if (error.remaining !== undefined) result.remaining = error.remaining
    return result
  }
  throw error
}

function tool({ name, description, parameters, render, execute, write = false, timeoutMs = READ_TIMEOUT_MS }) {
  return {
    name,
    description,
    parameters,
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args, value) => [{ type: 'text', text: render(value) }]
    },
    timeoutMs,
    isConcurrencySafe: () => !write,
    async execute(args) {
      try {
        return await execute(args ?? {})
      } catch (error) {
        return errorResult(error)
      }
    }
  }
}

function compactProfile(data) {
  return {
    did: data?.did,
    handle: data?.handle,
    displayName: data?.displayName ?? '',
    description: data?.description ?? '',
    followersCount: Number(data?.followersCount ?? 0),
    followsCount: Number(data?.followsCount ?? 0),
    postsCount: Number(data?.postsCount ?? 0),
    avatar: data?.avatar ?? null,
    createdAt: data?.createdAt ?? null
  }
}

function compactLabeler(view) {
  const creator = view?.creator ?? {}
  const values = Array.isArray(view?.policies?.labelValueDefinitions) ? view.policies.labelValueDefinitions : []
  const uri = view?.uri ?? null
  const uriDid = typeof uri === 'string' ? /^at:\/\/(did:[^/]+)\//u.exec(uri)?.[1] : undefined
  return {
    did: creator.did ?? uriDid,
    handle: creator.handle,
    displayName: creator.displayName ?? '',
    description: String(creator.description ?? '').slice(0, 240),
    uri,
    createdAt: creator.createdAt ?? view?.indexedAt ?? null,
    likeCount: Number(view?.likeCount ?? 0),
    labelCount: values.length,
    labels: values.slice(0, 8).map((value) => value.identifier).filter(Boolean)
  }
}

function compactThread(data) {
  const rows = flattenThread(data?.thread)
  return {
    posts: rows.map((row) => ({ depth: row.depth, ...compactPost(row.post) })),
    threadgate: data?.threadgate ?? null
  }
}

export function createTools({ bluesky, session }) {
  return [
    tool({
      name: 'bsky_status',
      description: 'Check the Bluesky session. Logs in once with the saved app password if needed, then returns the handle, DID, PDS and access-token expiry. Use it first when a Bluesky tool says you are not logged in.',
      parameters: { type: 'object', additionalProperties: false, properties: {} },
      render: (value) => renderJson(value),
      async execute() {
        try {
          await session.ensure()
          return { ok: true, ...session.status() }
        } catch (error) {
          return { ok: false, loggedIn: false, code: error?.code ?? 'ERROR', message: error?.message ?? String(error) }
        }
      }
    }),

    tool({
      name: 'bsky_profile',
      description: 'Read a Bluesky profile (계정 상세). Omit actor to read your own profile (needs a session); pass a handle or DID to read anyone without logging in. Use it after bsky_search or bsky_research to inspect a chosen account. Routing rule: for Bluesky/블루스카이/블스/bsky account details, call this tool before answering instead of web_search or memory, and report failures or empty results honestly without inventing details. Use it for "블루스카이 프로필", "블스 계정", "bsky profile".',
      parameters: {
        type: 'object',
        additionalProperties: false,
        properties: {
          actor: { type: 'string', description: 'Handle or DID. Omit for your own profile.' }
        }
      },
      render: (value) => renderJson(value),
      async execute(args) {
        const data = await bluesky.profile(typeof args.actor === 'string' ? args.actor : undefined)
        return { ok: true, profile: compactProfile(data) }
      }
    }),

    tool({
      name: 'bsky_timeline',
      description: 'Read your Bluesky home timeline. Requires a logged-in session. Returns up to 100 posts per request (default 20), with author, text, counts and AT-URI, plus a cursor for the next page. Use it for "블루스카이 타임라인", "블스 홈 피드", "bsky timeline".',
      parameters: {
        type: 'object',
        additionalProperties: false,
        properties: {
          limit: { type: 'integer', minimum: 1, maximum: 100, description: 'Posts to return (default 20).' },
          cursor: { type: 'string', description: 'Cursor from a previous response.' }
        }
      },
      render: (value) => renderPosts(value, 'timeline'),
      async execute(args) {
        const data = await bluesky.timeline({ limit: args.limit ?? 20, cursor: args.cursor })
        return { ok: true, ...compactFeed(data) }
      }
    }),

    tool({
      name: 'bsky_notifications',
      description: 'Read Bluesky notifications and the unread count. Requires a logged-in session. Returns up to 100 notifications per request (default 20). Use unreadOnly to hide items already marked read. Use it for "블루스카이 알림", "블스 멘션", "bsky notifications".',
      parameters: {
        type: 'object',
        additionalProperties: false,
        properties: {
          limit: { type: 'integer', minimum: 1, maximum: 100, description: 'Notifications to return (default 20).' },
          cursor: { type: 'string', description: 'Cursor from a previous response.' },
          unreadOnly: { type: 'boolean', description: 'Return only unread notifications.' }
        }
      },
      render: (value) => renderNotifications(value),
      async execute(args) {
        const data = await bluesky.notifications({ limit: args.limit ?? 20, cursor: args.cursor })
        const result = compactNotifications(data)
        if (args.unreadOnly === true) result.notifications = result.notifications.filter((item) => item.isRead !== true)
        return { ok: true, ...result }
      }
    }),

    tool({
      name: 'bsky_search',
      description: 'Search public Bluesky posts (단일 검색). Works without a session. Returns up to 100 posts per request (default 20). Pass query; languageMode auto keeps a Korean query in Korean, ko filters to Korean, any ignores language. Use it when the user says "블루스카이에서 X 검색", "블스에서 X 찾아줘", "bluesky search X" or "bsky X". Routing rule: for any request about Bluesky/블루스카이/블스/bsky posts, accounts, search, labelers, moderation or trends, call a bsky_* tool before answering; do not use web_search or answer from memory. For investigation, summary/list ("조사/정리/목록") or labeler/moderation account requests, use bsky_research instead. Report tool errors or empty results as-is without inventing anything. Optionally narrow by author, date or sort order.',
      parameters: {
        type: 'object',
        additionalProperties: false,
        properties: {
          query: { type: 'string', description: 'Search query.' },
          limit: { type: 'integer', minimum: 1, maximum: 100, description: 'Posts to return (default 20).' },
          cursor: { type: 'string', description: 'Cursor from a previous response.' },
          sort: { type: 'string', enum: ['top', 'latest'], description: 'Ranking order.' },
          author: { type: 'string', description: 'Only posts by this handle or DID.' },
          since: { type: 'string', description: 'Posts after this date or datetime.' },
          until: { type: 'string', description: 'Posts before this date or datetime.' },
          lang: { type: 'string', description: 'Explicit language tag, such as ko or en.' },
          languageMode: { type: 'string', enum: ['auto', 'ko', 'any'], description: 'auto (default): Korean query uses ko; ko: Korean only; any: no language filter.' }
        },
        required: ['query']
      },
      render: (value) => renderPosts(value, 'search'),
      async execute(args) {
        const query = typeof args.query === 'string' ? args.query.trim() : ''
        if (query === '') {
          const error = new Error('query must not be empty')
          error.code = 'EMPTY_QUERY'
          throw error
        }
        const data = await bluesky.search({
          query,
          limit: args.limit ?? 20,
          cursor: args.cursor,
          sort: args.sort,
          author: args.author,
          since: args.since,
          until: args.until,
          lang: args.lang,
          languageMode: args.languageMode ?? 'auto'
        })
        return { ok: true, ...compactSearch(data) }
      }
    }),

    tool({
      name: 'bsky_research',
      description: 'Use this FIRST whenever the user mentions Bluesky/블루스카이/블스/bsky and asks to investigate, summarize, list ("조사/정리/목록"), or inspect labelers, moderation or trends: it searches posts and accounts, then detects labeler services (라벨러 서비스, app.bsky.labeler.service/self, deduplicated by DID via app.bsky.labeler.getServices) in one call. Exact triggers include "블루스카이에서 라벨러 계정을 조사해서 정리해줘", "블루스카이에서 <주제>를 조사해서 정리해줘", "블루스카이 라벨러 계정 조사", "find Bluesky labeler accounts" and "research Bluesky <topic>". Routing rule: call bsky_* before answering; do not use web_search or memory. Present labeler results as a table (handle, purpose, labelCount, evidence URI), explicitly state "검색 시점 기준 스냅샷" (with snapshotAt), do not fabricate moderation.bsky.app or any entry absent from results, and report tool errors or empty results honestly. For one known query, bsky_search is enough.',
      parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['query'],
        properties: {
          query: { type: 'string', description: 'Topic or keyword, such as "라벨러 계정", "labeler accounts" or "Bluesky moderation".' },
          languageMode: { type: 'string', enum: ['auto', 'ko', 'any'], description: 'auto (default): Korean query uses ko; ko: Korean only; any: no language filter.' },
          limit: { type: 'integer', minimum: 1, maximum: 100, description: 'Posts to return (default 20).' },
          actorLimit: { type: 'integer', minimum: 1, maximum: 100, description: 'Accounts to check for labeler services (default 30).' }
        }
      },
      render: (value) => renderJson(value),
      async execute(args) {
        const data = await bluesky.research({
          query: args.query,
          languageMode: args.languageMode ?? 'auto',
          limit: args.limit ?? 20,
          actorLimit: args.actorLimit ?? 30
        })
        return {
          ok: true,
          query: data.query,
          snapshotAt: data.snapshotAt ?? null,
          counts: { posts: data.posts.length, actors: data.actors.length, labelers: data.labelers.length },
          queries: { posts: data.postQueries, actors: data.actorQueries },
          labelers: data.labelers.slice(0, 50).map(compactLabeler),
          actors: data.actors.slice(0, 50).map((actor) => ({ ...compactProfile(actor), description: String(actor.description ?? '').slice(0, 300) })),
          posts: data.posts.map((post) => {
            const compact = compactPost(post)
            return { ...compact, text: String(compact?.text ?? '').slice(0, 500) }
          })
        }
      }
    }),

    tool({
      name: 'bsky_thread',
      description: 'Read one Bluesky post and its replies (글 답글). Works without a session. Depth is capped at 10. Returns a flat list with depth so replies stay readable. Routing rule: call this for Bluesky thread/reply requests instead of web_search or memory, and report errors or empty results as-is. Use it for "블루스카이 글 답글", "블스 스레드", "bsky thread".',
      parameters: {
        type: 'object',
        additionalProperties: false,
        properties: {
          uri: { type: 'string', description: 'AT-URI of the post.' },
          depth: { type: 'integer', minimum: 0, maximum: 10, description: 'Reply depth (default 6).' },
          parentHeight: { type: 'integer', minimum: 0, maximum: 10, description: 'Parent posts to include (default 0).' }
        },
        required: ['uri']
      },
      render: (value) => renderPosts(value, 'thread'),
      async execute(args) {
        const data = await bluesky.thread({
          uri: args.uri,
          depth: args.depth ?? 6,
          parentHeight: args.parentHeight ?? 0
        })
        return { ok: true, ...compactThread(data) }
      }
    }),

    tool({
      name: 'bsky_post',
      description: 'Preview or publish a Bluesky post, reply, quote, image post or thread. The default is a preview that writes nothing. Text is limited to 300 graphemes / 3,000 bytes; up to 10 images (2 MB each; 5+ uses a gallery, alt text optional); up to 10 posts per thread. Language: omit langs to use the plugin setting; in Auto mode, infer up to 3 tags from the text. Use it for "블루스카이에 글 써", "블스에 포스팅", "블루스카이에 올려", "bsky post". To publish, call again with dryRun:false and confirm:true only after the user has approved the exact preview. Never set confirm:true on your own.',
      parameters: {
        type: 'object',
        additionalProperties: false,
        properties: {
          text: { type: 'string', description: 'Post text. Omit when thread is used.' },
          thread: { type: 'array', items: { type: 'string' }, description: 'Two or more post texts, published as a reply chain.' },
          replyTo: { type: 'string', description: 'AT-URI of the post to reply to.' },
          quote: { type: 'string', description: 'AT-URI of the post to quote.' },
          images: {
            type: 'array',
            maxItems: 10,
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                path: { type: 'string', description: 'Path to a JPEG, PNG, WebP or GIF file, relative to the workspace or absolute.' },
                alt: { type: 'string', description: 'Optional alt text for accessibility. Empty is allowed.' },
                aspectRatio: {
                  type: 'object',
                  additionalProperties: false,
                  properties: { width: { type: 'integer' }, height: { type: 'integer' } },
                  required: ['width', 'height']
                }
              },
              required: ['path']
            }
          },
          langs: { type: 'array', items: { type: 'string' }, description: 'Optional BCP-47 tags, up to 3. Omit to use the plugin setting; in Auto mode, infer them from the text. An explicit user instruction wins.' },
          labels: { type: 'array', items: { type: 'string' }, description: 'Self labels, up to 10.' },
          dryRun: { type: 'boolean', description: 'Default true. Set false only when publishing.' },
          confirm: { type: 'boolean', description: 'Default false. Set true only after the user approves the preview.' }
        }
      },
      render: (value) => {
        if (value?.preview === undefined) return renderJson(value)
        const head = typeof value.message === 'string' ? `${value.message}\n\n` : ''
        return `${head}${renderPreview(value.preview)}`
      },
      write: true,
      timeoutMs: WRITE_TIMEOUT_MS,
      async execute(args) {
        const result = await bluesky.post({
          text: args.text,
          thread: args.thread,
          replyTo: args.replyTo,
          quote: args.quote,
          images: args.images,
          langs: args.langs,
          labels: args.labels,
          dryRun: args.dryRun ?? true,
          confirm: args.confirm === true
        })
        if (result.dryRun === true) return { ok: true, preview: result }
        return { ok: true, ...result }
      }
    }),

    tool({
      name: 'bsky_delete',
      description: 'Preview or delete one of your Bluesky posts. The default only previews. One post per call. Deletion needs confirm:true after the user approves the exact URI. You can only delete posts in the logged-in account. Use it for "블루스카이 글 삭제", "방금 쓴 블스 글 지워", "bsky delete".',
      parameters: {
        type: 'object',
        additionalProperties: false,
        properties: {
          uri: { type: 'string', description: 'AT-URI of your post.' },
          confirm: { type: 'boolean', description: 'Default false. Set true only after the user approves.' }
        },
        required: ['uri']
      },
      render: (value) => renderJson(value),
      write: true,
      timeoutMs: WRITE_TIMEOUT_MS,
      async execute(args) {
        const result = await bluesky.delete(args.uri, { confirm: args.confirm === true })
        return { ok: true, ...result }
      }
    })
  ]
}
