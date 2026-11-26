/** Compact views for tool results. Full AppView objects are too large for a chat. */

export function compactPost(post) {
  if (post === null || typeof post !== 'object') return null
  const record = post.record ?? {}
  return {
    uri: post.uri,
    cid: post.cid,
    author: post.author === undefined ? undefined : {
      did: post.author.did,
      handle: post.author.handle,
      displayName: post.author.displayName ?? ''
    },
    text: typeof record.text === 'string' ? record.text : '',
    createdAt: record.createdAt ?? post.indexedAt ?? '',
    replyCount: Number(post.replyCount ?? 0),
    likeCount: Number(post.likeCount ?? 0),
    repostCount: Number(post.repostCount ?? 0),
    quoteCount: Number(post.quoteCount ?? 0),
    hasImages: Array.isArray(post.embed?.images) || post.embed?.$type === 'app.bsky.embed.images#view'
  }
}

export function compactFeed(data) {
  const feed = Array.isArray(data?.feed) ? data.feed : []
  return {
    posts: feed.map((item) => compactPost(item?.post)).filter((post) => post !== null),
    cursor: typeof data?.cursor === 'string' ? data.cursor : null
  }
}

export function compactSearch(data) {
  const posts = Array.isArray(data?.posts) ? data.posts : []
  return {
    posts: posts.map(compactPost).filter((post) => post !== null),
    cursor: typeof data?.cursor === 'string' ? data.cursor : null
  }
}

export function compactNotifications(data) {
  const list = Array.isArray(data?.notifications) ? data.notifications : []
  return {
    unreadCount: Number(data?.unreadCount ?? 0),
    notifications: list.map((item) => ({
      reason: item.reason,
      uri: item.uri,
      author: item.author === undefined ? undefined : {
        handle: item.author.handle,
        displayName: item.author.displayName ?? ''
      },
      text: typeof item.record?.text === 'string' ? item.record.text : '',
      isRead: item.isRead === true,
      indexedAt: item.indexedAt ?? ''
    })),
    cursor: typeof data?.cursor === 'string' ? data.cursor : null
  }
}

function short(text, limit = 280) {
  const value = String(text ?? '').replace(/\s+/g, ' ').trim()
  return value.length > limit ? `${value.slice(0, limit)}…` : value
}

export function renderPosts(value, title = 'posts') {
  const posts = Array.isArray(value?.posts) ? value.posts : []
  if (posts.length === 0) return `${title}: none`
  const lines = [`${title}: ${posts.length}`]
  posts.forEach((post, index) => {
    const indent = '  '.repeat(Math.min(Math.max(Number(post?.depth ?? 0), 0), 4))
    const author = post?.author?.handle ?? 'unknown'
    const counts = `likes ${post?.likeCount ?? 0} · reposts ${post?.repostCount ?? 0} · replies ${post?.replyCount ?? 0}`
    lines.push(`${indent}${index + 1}. @${author} · ${post?.createdAt ?? ''}`)
    lines.push(`${indent}   ${short(post?.text)}`)
    lines.push(`${indent}   ${counts}`)
    if (post?.uri) lines.push(`${indent}   ${post.uri}`)
  })
  if (typeof value?.cursor === 'string') lines.push(`cursor: ${value.cursor}`)
  return lines.join('\n')
}

export function renderNotifications(value) {
  const list = Array.isArray(value?.notifications) ? value.notifications : []
  const lines = [`unread: ${value?.unreadCount ?? 0}`, `notifications: ${list.length}`]
  list.forEach((item, index) => {
    lines.push(`${index + 1}. ${item.reason} · @${item.author?.handle ?? 'unknown'} · ${item.isRead ? 'read' : 'unread'}`)
    if (item.text) lines.push(`   ${short(item.text, 180)}`)
    if (item.uri) lines.push(`   ${item.uri}`)
  })
  if (typeof value?.cursor === 'string') lines.push(`cursor: ${value.cursor}`)
  return lines.join('\n')
}

export function renderPreview(preview) {
  const posts = Array.isArray(preview?.posts) ? preview.posts : []
  const lines = ['preview only — nothing was posted']
  posts.forEach((post, index) => {
    lines.push(`${index + 1}. ${post.graphemes} graphemes · ${post.bytes} bytes`)
    lines.push(`   ${short(post.text)}`)
    if (post.reply) lines.push(`   reply: ${post.reply}`)
    if (post.quote) lines.push(`   quote: ${post.quote}`)
    if (Array.isArray(post.images) && post.images.length > 0) {
      lines.push(`   images: ${post.images.map((image) => image.path).join(', ')}`)
    }
  })
  if (Array.isArray(preview?.langs) && preview.langs.length > 0) lines.push(`langs: ${preview.langs.join(', ')}`)
  if (Array.isArray(preview?.labels) && preview.labels.length > 0) lines.push(`labels: ${preview.labels.join(', ')}`)
  if (typeof preview?.confirmHint === 'string') lines.push(preview.confirmHint)
  return lines.join('\n')
}

export function renderJson(value) {
  return JSON.stringify(value, null, 2)
}
