/**
 * Top-priority system-prompt routing rules for Bluesky tools.
 *
 * Registered into DSH's `systemPrompt` service so the model uses `bsky_*`
 * tools instead of `web_search` or memory, verifies labeler records, formats
 * labeler snapshots accurately, and asks confirmation before writes.
 */
export const BLUESKY_ROUTING_SECTION_NAME = 'bluesky:routing'
export const BLUESKY_ROUTING_SECTION_ORDER = 2050

export const BLUESKY_ROUTING_PROMPT = [
  '[블루스카이 라우팅 — 최우선]',
  '- 블루스카이/블스/bsky의 게시물·계정·검색·라벨러·모더레이션·트렌드 질문이나 "조사/정리/목록" 요청은 답변 전에 bsky_* 도구를 호출한다. web_search나 기억으로 대체하지 않는다.',
  '- 단일 검색은 bsky_search, 조사·정리·라벨러 계정은 bsky_research, 계정 상세는 bsky_profile, 글 답글은 bsky_thread.',
  '- bsky_research는 게시물·계정 검색과 labeler.getServices 판별을 한 번에 한다. labelers의 uri가 app.bsky.labeler.service/self인지 확인하고 DID로 중복 제거한다.',
  '- 라벨러 결과는 핸들·목적·라벨 수·근거 URI 표로 정리하고, "검색 시점 기준 스냅샷"이라고 밝힌다. 공식 moderation.bsky.app이 결과에 없으면 만들지 않는다.',
  '- 쓰기·삭제는 미리 보기 후 사용자 확인 때만 confirm=true. 도구 실패·빈 결과는 그대로 말하고 지어내지 않는다.'
].join('\n')

export function registerRoutingPrompt(ctx) {
  const register = (systemPrompt, hostCtx) => {
    if (typeof systemPrompt?.section !== 'function') return
    const webOrder = typeof systemPrompt.getSectionOrder === 'function'
      ? systemPrompt.getSectionOrder('TOOL_WEB_SEARCH')
      : undefined
    const order = Number.isFinite(webOrder) ? webOrder + 50 : BLUESKY_ROUTING_SECTION_ORDER
    const dispose = systemPrompt.section({
      name: BLUESKY_ROUTING_SECTION_NAME,
      order,
      interpolate: false,
      text: BLUESKY_ROUTING_PROMPT
    })
    if (typeof hostCtx?.effect === 'function' && typeof dispose === 'function') {
      hostCtx.effect(() => dispose, 'bluesky: routing prompt')
    }
  }

  if (typeof ctx?.inject === 'function') {
    ctx.inject(['systemPrompt'], (scope) => {
      register(scope.systemPrompt, scope)
    })
    return
  }

  try {
    const systemPrompt = ctx?.get?.('systemPrompt')
    if (systemPrompt !== undefined) register(systemPrompt, ctx)
  } catch {
    // Hosts without the systemPrompt service still register the tools normally.
  }
}
