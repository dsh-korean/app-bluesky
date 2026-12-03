import z from '@deepseek-ai/schemastery'
import { Bluesky } from './lib/bluesky.js'
import { registerRoutingPrompt } from './lib/routing.js'
import { Session } from './lib/session.js'
import { FileStore, defaultDataDir } from './lib/store.js'
import { createTools } from './lib/tools.js'
import { Xrpc } from './lib/xrpc.js'

export const name = 'bluesky'
export const inject = ['tools']

/**
 * Settings DSH renders on the plugin page. The app password is NOT here: it
 * lives in the credential store under the fixed `BLUESKY_APP_PASSWORD` name.
 */
export const Config = z.object({
  handle: z.string().default('').volatile().description('블루스카이 핸들 (예: alice.bsky.social)'),
  pds: z.string().default('').volatile().description('PDS 주소. 비우면 핸들의 DID 문서에서 찾아요.'),
  defaultLangs: z.array(z.string()).default(['ko']).volatile().description('새 글의 언어 태그. 비우면 AI가 글에 맞춰 골라요(자동). 최대 3개.'),
  dataDir: z.string().default('').description('세션 파일을 둘 폴더. 비우면 ~/.dsh/dsh-bluesky.')
})

export function normalizeConfig(config = {}) {
  const hasLangs = Array.isArray(config?.defaultLangs)
  const langs = hasLangs
    ? config.defaultLangs.map((value) => String(value).trim()).filter((value) => value !== '')
    : []
  return {
    handle: typeof config?.handle === 'string' ? config.handle.trim().replace(/^@/u, '') : '',
    pds: typeof config?.pds === 'string' ? config.pds.trim() : '',
    // An explicit empty list means auto: the model picks, with a script fallback.
    defaultLangs: hasLangs ? langs.slice(0, 3) : ['ko'],
    dataDir: typeof config?.dataDir === 'string' ? config.dataDir.trim() : ''
  }
}

export function apply(ctx, config = {}) {
  const settings = normalizeConfig(config)
  // The plugin card edits handle, PDS, default languages and the app password;
  // DSH's generated form would duplicate those fields.
  try {
    const host = ctx.get?.('settings')
    if (typeof host?.configure === 'function') {
      const disable = () => host.configure({ auto: false })
      if (typeof ctx.effect === 'function') ctx.effect(disable, 'bluesky: settings page')
      else disable()
    }
  } catch {
    // An older Host without settings pages keeps its generated form.
  }
  const store = new FileStore(settings.dataDir === '' ? defaultDataDir() : settings.dataDir)
  const xrpc = new Xrpc()
  const session = new Session({
    store,
    credentials: ctx.get?.('credentials'),
    settings,
    xrpc
  })
  const bluesky = new Bluesky({ session, xrpc, settings, store })
  const tools = createTools({ bluesky, session, settings })
  for (const item of tools) {
    try {
      ctx.tools?.register?.(item)
    } catch (error) {
      ctx.logger?.warn?.(`bluesky: could not register ${item.name}: ${error?.message ?? error}`)
    }
  }
  registerRoutingPrompt(ctx)
  return { tools }
}

apply.testing = { normalizeConfig, createTools }
