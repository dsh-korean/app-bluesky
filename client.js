/**
 * Browser half of the Bluesky bundle (@dsh-korean/app-bluesky).
 *
 * It adds the bundle's settings card on the Plugins page as one form:
 * - a short status line: handle saved or needed, app password saved or needed;
 * - "계정 연결": handle, then the app password with its own outline Save button.
 *   A saved password shows as "저장됨" with Replace and Remove; Remove asks a
 *   second time before it writes;
 * - "게시 기본값": the language tag new posts carry;
 * - Advanced: the PDS field, collapsed;
 * - one filled Save for the handle, post language and PDS. The tools read those
 *   at startup, so the card says a restart applies them; the app password is
 *   read from the credential store on every login and applies right away;
 * - the per-request limits under a details element.
 *
 * The app password goes to the Host credential service under
 * `BLUESKY_APP_PASSWORD` and is never rendered back. Handle, PDS and post
 * languages live in this entry's `bluesky` namespace; `dataDir` is not edited
 * here, so the settings patch leaves it alone.
 */
window.__ModuleLoader__.load({
  id: '@dsh-korean/app-bluesky',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'blueskySettings'
    const REF = 'BLUESKY_APP_PASSWORD'
    const SETTINGS_NS = 'bluesky'
    const APP_PASSWORDS_URL = 'https://bsky.app/settings/app-passwords'
    const HANDLE_PLACEHOLDER = 'alice.bsky.social'
    /** Bluesky logo on a 24-unit grid, the same path as icon.svg (https://simpleicons.org/icons/bluesky.svg, CC0 1.0). */
    const BLUESKY_LOGO_PATH = 'M12 10.8c-1.087-2.114-4.046-6.053-6.798-7.995C2.566.944 1.561 1.266.902 1.565.139 1.908 0 3.08 0 3.768c0 .69.378 5.65.624 6.479.815 2.736 3.713 3.66 6.383 3.364.136-.02.275-.039.415-.056-.138.022-.276.04-.415.056-3.912.58-7.387 2.005-2.83 7.078 5.013 5.19 6.87-1.113 7.823-4.308.953 3.195 2.05 9.271 7.733 4.308 4.267-4.308 1.172-6.498-2.74-7.078a8.741 8.741 0 0 1-.415-.056c.14.017.279.036.415.056 2.67.296 5.568-.628 6.383-3.364.246-.828.624-5.79.624-6.478 0-.69-.139-1.861-.902-2.206-.659-.298-1.664-.62-4.3 1.24C16.046 4.748 13.087 8.687 12 10.8Z'

    /** Post languages the select offers; `id` is the language tag sent to Bluesky. */
    const LANGUAGES = [
      { id: 'ko', label: '한국어 (ko)' },
      { id: 'en', label: 'English (en)' },
      { id: 'ja', label: '日本語 (ja)' },
      { id: 'zh', label: '中文 (zh)' },
      { id: 'es', label: 'Español (es)' },
      { id: 'fr', label: 'Français (fr)' },
      { id: 'de', label: 'Deutsch (de)' }
    ]

    const LIMIT_KEYS = ['limit1', 'limit2', 'limit3', 'limit4', 'limit5', 'limit6', 'limit7']

    /** `/블루스카이`, `/블스`, `/bsky`, `/bluesky` — case-insensitive. */
    const COMMAND_ALIASES = ['블루스카이', '블스', 'bsky', 'bluesky']
    const ROOT_COMMAND = 'bluesky'
    const DRILL_PREFIXES = COMMAND_ALIASES.map((alias) => `${alias}:`)
    const SEARCH_MODES = new Map([
      ['자동', 'auto'], ['auto', 'auto'],
      ['모두', 'any'], ['전체', 'any'], ['any', 'any'], ['all', 'any'],
      ['한국어만', 'ko'], ['한국어', 'ko'], ['ko', 'ko']
    ])
    const ACTION_ALIASES = new Map([
      ['검색', 'search'], ['찾기', 'search'], ['search', 'search'],
      ['타임라인', 'timeline'], ['홈', 'timeline'], ['timeline', 'timeline'],
      ['알림', 'notifications'], ['멘션', 'notifications'], ['notification', 'notifications'], ['notifications', 'notifications'],
      ['프로필', 'profile'], ['profile', 'profile'],
      ['스레드', 'thread'], ['thread', 'thread'],
      ['글쓰기', 'post'], ['작성', 'post'], ['게시', 'post'], ['post', 'post'],
      ['삭제', 'delete'], ['지우기', 'delete'], ['delete', 'delete'],
      ['도움말', 'help'], ['help', 'help']
    ])

    const ko = {
      // 상태 줄
      handle: '핸들',
      passwordLabel: '앱 비밀번호',
      stateSaved: '저장됨',
      stateNeeded: '필요',
      stateChecking: '확인 중',
      stateUnknown: '확인 못 함',
      // 계정 연결
      accountTitle: '계정 연결',
      handleHint: '@는 빼고 alice.bsky.social처럼 넣어요.',
      handleRequired: '핸들을 입력해 주세요.',
      requiredMark: '필수',
      passwordHint: '계정 비밀번호가 아니라 Bluesky 설정에서 만든 앱 비밀번호예요.',
      link: '앱 비밀번호 만들기',
      passwordPlaceholder: 'xxxx-xxxx-xxxx-xxxx',
      savePassword: '앱 비밀번호 저장',
      replacePassword: '바꾸기',
      removePassword: '삭제',
      removeConfirm: '앱 비밀번호를 지울까요?',
      removeConfirmAction: '지우기',
      cancel: '취소',
      passwordRequired: '앱 비밀번호를 입력해 주세요.',
      passwordSaved: '앱 비밀번호를 저장했어요. 바로 적용돼요.',
      passwordFailed: '앱 비밀번호를 저장하지 못했어요.',
      cleared: '앱 비밀번호를 지웠어요.',
      clearFailed: '앱 비밀번호를 지우지 못했어요.',
      settingsUnavailable: 'DSH 설정을 읽지 못했어요. 플러그인을 다시 켜 주세요.',
      credentialsUnavailable: '자격 증명 저장소를 찾지 못했어요. 앱 비밀번호는 저장할 수 없어요.',
      readOnly: '이 설정은 읽기 전용이라 저장할 수 없어요.',
      // 게시 기본값
      postingTitle: '게시 기본값',
      lang: '게시글 언어',
      langHint: 'DSH 화면 언어가 아니라 게시글에 붙는 언어 태그이고, Bluesky가 글 언어를 구분·번역할 때 써요. 자동은 AI가 글에 맞춰 고르고, 직접 고르면 그 언어로 고정해요.',
      langHint2: '저장된 언어가 여러 개예요. 여기서 저장하면 고른 언어 하나만 남아요.',
      langAuto: '자동 (AI가 글에 맞춰 고름)',
      langCustom: '{lang} (저장된 값)',
      // 고급 설정
      advanced: '고급 설정',
      pds: 'PDS 주소',
      pdsPlaceholder: '비우면 핸들에서 찾아요',
      pdsHint: '보통 비워 두세요. 커스텀 PDS만 입력.',
      // 저장
      save: '저장',
      saving: '저장 중…',
      saveScope: '핸들·게시글 언어·PDS',
      settingsSaved: '저장했어요. 핸들·PDS·언어는 DSH를 다시 켜야 적용돼요.',
      settingsFailed: '저장하지 못했어요.',
      // 요청별 제한
      limitsTitle: '요청별 제한',
      limit1: '타임라인·알림·검색: 요청당 최대 100개(기본 20개), 커서로 다음 페이지.',
      limit2: '스레드: 답글 깊이 10단계, 부모 10개까지.',
      limit3: '글: 300그래핌·3,000바이트, 언어 3개, 자기 라벨 10개.',
      limit4: '이미지: 10장(5장부터 갤러리), 장당 2,000,000바이트, 대체 텍스트 선택.',
      limit5: '타래: 한 번에 10개까지. 삭제: 한 번에 1개.',
      limit6: '계정 한도: 로그인 5분 30회·하루 300회, 쓰기 5,000점/시간·35,000점/일(글 1개 3점), HTTP 3,000회/5분(IP).',
      limit7: '429: 자동 재시도 없이 기다릴 시간을 알려 줘요.',
      // /블루스카이 명령
      'command.name': '블루스카이',
      'command.detail': '검색·타임라인·알림·프로필·스레드·글쓰기·삭제',
      'command.prefix': '블루스카이:',
      'command.searchAuto': '검색 · 자동',
      'command.searchAutoDetail': '한국어 검색어면 한국어 글, 아니면 언어 상관없이 찾아요',
      'command.searchKo': '검색 · 한국어만',
      'command.searchKoDetail': '한국어 글만 찾아요',
      'command.searchAny': '검색 · 모두',
      'command.searchAnyDetail': '언어 상관없이 찾아요',
      'command.searchHint': '검색어 입력',
      'command.timeline': '타임라인',
      'command.timelineDetail': '홈 타임라인을 읽어요',
      'command.timelineHint': 'Enter로 실행',
      'command.notifications': '알림',
      'command.notificationsDetail': '알림과 안 읽은 수를 읽어요',
      'command.notificationsHint': 'Enter로 실행',
      'command.profile': '프로필',
      'command.profileDetail': '내 프로필 또는 지정한 계정을 읽어요',
      'command.profileHint': '@핸들 (생략 가능)',
      'command.thread': '스레드',
      'command.threadDetail': '글 주소의 답글을 읽어요',
      'command.threadHint': 'at://… 글 주소 입력',
      'command.post': '글쓰기',
      'command.postDetail': '미리보기를 보여 주고 확인 후 게시해요',
      'command.postHint': '글 내용 입력 (미리보기 후 게시)',
      'command.delete': '삭제',
      'command.deleteDetail': '내 글을 미리보기 후 삭제해요',
      'command.deleteHint': 'at://… 글 주소 입력',
      'command.help': '도움말',
      'command.helpDetail': '명령 사용법을 알려 줘요',
      'command.helpHint': 'Enter로 실행',
      'command.sectionSearch': '블루스카이 · 검색',
      'command.sectionRead': '블루스카이 · 읽기',
      'command.sectionWrite': '블루스카이 · 쓰기',
      'command.sectionHelp': '블루스카이 · 도움말',
      'command.hint': '검색·타임라인·알림·프로필·스레드·글쓰기·삭제',
      'command.needQuery': '검색어를 입력해 주세요.',
      'command.needUri': '글 주소(at://…)를 입력해 주세요.',
      'command.needText': '글 내용을 입력해 주세요.',
      'command.needAction': '검색·타임라인·알림·프로필·스레드·글쓰기·삭제 중 하나를 골라 주세요.',
      'command.attachments': '이 명령에는 파일을 첨부할 수 없어요.',
      'command.sendFailed': '명령을 보내지 못했어요: {message}',
      'command.helpPrompt': '블루스카이 명령 사용법을 알려 줘. /블루스카이 검색 [자동|한국어만|모두] <검색어>, 타임라인, 알림, 프로필, 스레드, 글쓰기, 삭제가 있어.'
    }

    const en = {
      // Status line
      handle: 'Handle',
      passwordLabel: 'App password',
      stateSaved: 'saved',
      stateNeeded: 'needed',
      stateChecking: 'checking',
      stateUnknown: 'unavailable',
      // Account connection
      accountTitle: 'Connect account',
      handleHint: 'Leave the @ out — enter it like alice.bsky.social.',
      handleRequired: 'Enter a handle.',
      requiredMark: 'required',
      passwordHint: 'This is an app password made in Bluesky settings, not your account password.',
      link: 'Create an app password',
      passwordPlaceholder: 'xxxx-xxxx-xxxx-xxxx',
      savePassword: 'Save app password',
      replacePassword: 'Replace',
      removePassword: 'Remove',
      removeConfirm: 'Remove the saved app password?',
      removeConfirmAction: 'Remove',
      cancel: 'Cancel',
      passwordRequired: 'Enter an app password.',
      passwordSaved: 'App password saved. It applies right away.',
      passwordFailed: 'Could not save the app password.',
      cleared: 'App password removed.',
      clearFailed: 'Could not remove the app password.',
      settingsUnavailable: 'Could not read the DSH settings. Re-enable the plugin.',
      credentialsUnavailable: 'The credential store is not available, so the app password cannot be saved.',
      readOnly: 'These settings are read-only here, so they cannot be saved.',
      // Posting defaults
      postingTitle: 'Posting defaults',
      lang: 'Post language',
      langHint: 'The language tag added to posts, not the DSH interface language. Bluesky uses it to label and translate posts. Auto lets the AI pick from the text; a specific language pins it.',
      langHint2: 'More than one language is saved. Saving here keeps only the language you pick.',
      langAuto: 'Auto (the AI picks from the text)',
      langCustom: '{lang} (saved)',
      // Advanced
      advanced: 'Advanced',
      pds: 'PDS URL',
      pdsPlaceholder: 'Empty: resolve from the handle',
      pdsHint: 'Leave this empty most of the time. Only for a custom PDS.',
      // Saving
      save: 'Save',
      saving: 'Saving…',
      saveScope: 'handle, post language, PDS',
      settingsSaved: 'Saved. The handle, PDS and post language apply after you restart DSH.',
      settingsFailed: 'Could not save.',
      // Limits per request
      limitsTitle: 'Limits per request',
      limit1: 'Timeline, notifications and search: up to 100 items per request (default 20), with a cursor for the next page.',
      limit2: 'Thread: reply depth up to 10, parent posts up to 10.',
      limit3: 'Post: 300 graphemes / 3,000 bytes, 3 language tags, 10 self labels.',
      limit4: 'Images: up to 10 per post (5+ uses a gallery), 2,000,000 bytes each, alt text optional.',
      limit5: 'Thread: up to 10 posts per call. Delete: one post per call.',
      limit6: 'Account limits: login 30 per 5 minutes / 300 per day, writes 5,000 points per hour / 35,000 per day (3 points per post), HTTP 3,000 per 5 minutes per IP.',
      limit7: '429: no automatic retry; the tool returns how long to wait.',
      // /블루스카이 command
      'command.name': 'Bluesky',
      'command.detail': 'Search, timeline, notifications, profile, thread, post, delete',
      'command.prefix': 'bluesky:',
      'command.searchAuto': 'Search · Auto',
      'command.searchAutoDetail': 'Korean query stays Korean; otherwise no language filter',
      'command.searchKo': 'Search · Korean only',
      'command.searchKoDetail': 'Find Korean posts only',
      'command.searchAny': 'Search · Any language',
      'command.searchAnyDetail': 'Ignore the language filter',
      'command.searchHint': 'enter search query',
      'command.timeline': 'Timeline',
      'command.timelineDetail': 'Read the home timeline',
      'command.timelineHint': 'press Enter to run',
      'command.notifications': 'Notifications',
      'command.notificationsDetail': 'Read notifications and the unread count',
      'command.notificationsHint': 'press Enter to run',
      'command.profile': 'Profile',
      'command.profileDetail': 'Read your profile or a named account',
      'command.profileHint': '@handle (optional)',
      'command.thread': 'Thread',
      'command.threadDetail': 'Read the replies to a post URI',
      'command.threadHint': 'enter post URI (at://…)',
      'command.post': 'Post',
      'command.postDetail': 'Preview first, publish after confirmation',
      'command.postHint': 'enter post text (previews first)',
      'command.delete': 'Delete',
      'command.deleteDetail': 'Preview one of your posts, then delete it',
      'command.deleteHint': 'enter post URI (at://…)',
      'command.help': 'Help',
      'command.helpDetail': 'Show the command usage',
      'command.helpHint': 'press Enter to run',
      'command.sectionSearch': 'Bluesky · Search',
      'command.sectionRead': 'Bluesky · Read',
      'command.sectionWrite': 'Bluesky · Write',
      'command.sectionHelp': 'Bluesky · Help',
      'command.hint': 'search, timeline, notifications, profile, thread, post, delete',
      'command.needQuery': 'Enter a search query.',
      'command.needUri': 'Enter a post URI (at://…).',
      'command.needText': 'Enter the post text.',
      'command.needAction': 'Pick search, timeline, notifications, profile, thread, post or delete.',
      'command.attachments': 'This command cannot carry attachments.',
      'command.sendFailed': 'Could not send the command: {message}',
      'command.helpPrompt': 'Explain the Bluesky commands: /블루스카이 검색 [자동|한국어만|모두] <query>, timeline, notifications, profile, thread, post, delete.'
    }

    const color = {
      primary: 'var(--dsw-alias-label-primary, #111827)',
      secondary: 'var(--dsw-alias-label-secondary, #374151)',
      tertiary: 'var(--dsw-alias-label-tertiary, #4b5563)',
      border: 'var(--dsw-alias-border-secondary, #d1d5db)',
      divider: 'var(--dsw-alias-border-tertiary, #e5e7eb)',
      base: 'var(--dsw-alias-bg-base, #fff)',
      brand: 'var(--dsw-alias-brand-primary, #2563eb)',
      link: 'var(--dsw-alias-link, #2563eb)',
      success: 'var(--dsw-alias-label-success, #15803d)',
      danger: 'var(--dsw-alias-label-danger, #b91c1c)'
    }

    const styles = {
      card: { display: 'grid', gap: 20, maxWidth: 560, color: color.primary },
      status: { margin: 0, fontSize: 12, lineHeight: 1.5, color: color.tertiary, wordBreak: 'keep-all', overflowWrap: 'anywhere' },
      dot: { padding: '0 6px', color: color.tertiary },
      section: { display: 'grid', gap: 10, paddingTop: 16, borderTop: `1px solid ${color.divider}` },
      sectionTitle: { margin: 0, fontSize: 13, fontWeight: 600, lineHeight: 1.5, color: color.primary, wordBreak: 'keep-all', textWrap: 'pretty' },
      fields: { display: 'grid', gap: 12 },
      field: { display: 'grid', gap: 4 },
      fieldLabel: { fontSize: 12, fontWeight: 500, lineHeight: 1.5, color: color.secondary, wordBreak: 'keep-all' },
      labelRow: { display: 'flex', alignItems: 'baseline', gap: 4 },
      requiredMark: { fontSize: 11, fontWeight: 400, color: color.tertiary },
      input: {
        width: '100%',
        minWidth: 0,
        boxSizing: 'border-box',
        minHeight: 40,
        padding: '8px 10px',
        borderRadius: 6,
        border: `1px solid ${color.tertiary}`,
        background: color.base,
        color: color.primary,
        fontSize: 14
      },
      select: {
        width: '100%',
        maxWidth: 260,
        minWidth: 0,
        boxSizing: 'border-box',
        minHeight: 40,
        padding: '8px 10px',
        borderRadius: 6,
        border: `1px solid ${color.tertiary}`,
        background: color.base,
        color: color.primary,
        fontSize: 14,
        cursor: 'pointer'
      },
      hint: { margin: 0, fontSize: 12, lineHeight: 1.5, color: color.tertiary, wordBreak: 'keep-all', overflowWrap: 'break-word', textWrap: 'pretty' },
      details: { margin: 0, fontSize: 12, lineHeight: 1.6 },
      summary: { cursor: 'pointer', fontWeight: 500, fontSize: 12, color: color.secondary, minHeight: 32, width: 'fit-content', lineHeight: '32px', wordBreak: 'keep-all' },
      detailsBody: { display: 'grid', gap: 4, paddingTop: 8 },
      formFooter: { display: 'grid', gap: 12, paddingTop: 16, borderTop: `1px solid ${color.divider}` },
      footer: { display: 'grid', gap: 8 },
      actions: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
      caption: { fontSize: 12, lineHeight: 1.5, color: color.tertiary, wordBreak: 'keep-all' },
      row: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
      savedBlock: { display: 'grid', gap: 6 },
      stateValue: { fontSize: 13, lineHeight: 1.5, fontWeight: 500, color: color.secondary, wordBreak: 'keep-all' },
      primary: { minHeight: 40, padding: '0 16px', borderRadius: 6, border: '1px solid transparent', background: color.brand, color: '#fff', fontSize: 14, fontWeight: 500, cursor: 'pointer' },
      outline: { minHeight: 40, padding: '0 14px', borderRadius: 6, border: `1px solid ${color.secondary}`, background: 'transparent', color: color.primary, fontSize: 14, cursor: 'pointer' },
      secondarySmall: { minHeight: 36, padding: '0 10px', borderRadius: 6, border: `1px solid ${color.border}`, background: 'transparent', color: color.secondary, fontSize: 12, cursor: 'pointer' },
      dangerSmall: { minHeight: 36, padding: '0 10px', borderRadius: 6, border: `1px solid ${color.danger}`, background: 'transparent', color: color.danger, fontSize: 12, cursor: 'pointer' },
      success: { margin: 0, fontSize: 12, lineHeight: 1.5, color: color.success, wordBreak: 'keep-all', overflowWrap: 'break-word' },
      danger: { margin: 0, fontSize: 12, lineHeight: 1.5, color: color.danger, wordBreak: 'keep-all', overflowWrap: 'break-word' },
      link: { display: 'inline-flex', alignItems: 'center', minHeight: 36, color: color.link, textDecoration: 'underline', fontSize: 13 },
      limits: { margin: '6px 0 0', paddingLeft: 18, display: 'grid', gap: 4, wordBreak: 'keep-all', overflowWrap: 'break-word' },
      limitsDetails: { margin: 0, paddingTop: 16, borderTop: `1px solid ${color.divider}`, fontSize: 12, lineHeight: 1.6 }
    }

    function toneStyle(tone) {
      return tone === 'danger' ? styles.danger : styles.success
    }

    /** Fade a control while it is busy or not writable. */
    function disabledStyle(base, disabled) {
      return disabled ? { ...base, opacity: 0.55, cursor: 'not-allowed' } : base
    }

    /** Fill `{name}` placeholders in a dictionary string. */
    function fill(text, values) {
      return String(text).replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? ''))
    }

    /** `@alice.bsky.social ` → `alice.bsky.social`; the tools take the handle without the @. */
    function cleanHandle(value) {
      return String(value ?? '').trim().replace(/^@/u, '').trim()
    }

    /**
     * The `bluesky` settings patch the card writes: the handle without its @,
     * the PDS as typed, and one post language. Only these keys are sent, so
     * `dataDir` (set outside the card) keeps its value.
     */
    function settingsPatch(form) {
      const lang = typeof form?.lang === 'string' ? form.lang.trim() : ''
      return {
        handle: cleanHandle(form?.handle),
        pds: String(form?.pds ?? '').trim(),
        defaultLangs: lang === '' || lang === 'auto' ? [] : [lang]
      }
    }

    async function readBundleSettings(settings) {
      if (!settings || typeof settings.describe !== 'function') return null
      const response = await settings.describe()
      if (!response?.ok) return null
      const namespaces = Array.isArray(response.value?.namespaces) ? response.value.namespaces : []
      const own = namespaces.find((entry) => String(entry?.ns) === SETTINGS_NS) ??
        namespaces.find((entry) => String(entry?.ns).includes(SETTINGS_NS)) ??
        namespaces.find((entry) => entry?.value && ('handle' in entry.value || Array.isArray(entry.value.defaultLangs)))
      if (own === undefined) return null
      return {
        ns: String(own.ns),
        revision: own.revision,
        value: own.value ?? {},
        writable: response.value?.writable !== false
      }
    }

    /** The saved post languages as a list; the card edits the first one in the select. */
    function savedLangs(value) {
      if (!Array.isArray(value?.defaultLangs)) return ['ko']
      return value.defaultLangs.map((tag) => String(tag).trim()).filter(Boolean).slice(0, 3)
    }

    function formFromSettings(value) {
      const langs = savedLangs(value)
      return {
        handle: typeof value?.handle === 'string' ? value.handle : '',
        pds: typeof value?.pds === 'string' ? value.pds : '',
        lang: langs.length === 0 ? 'auto' : langs[0]
      }
    }

    function parseLangs(text) {
      const list = String(text ?? '').split(',').map((value) => value.trim()).filter(Boolean)
      return (list.length === 0 ? ['ko'] : list).slice(0, 3)
    }

    /** "저장됨" / "필요" / "확인 중" / "확인 못 함" for one half of the status line. */
    function stateLabel(entry, saved, t) {
      if (!entry || entry.phase === 'checking') return t('stateChecking')
      if (entry.phase !== 'ready') return t('stateUnknown')
      return saved ? t('stateSaved') : t('stateNeeded')
    }

    /** The select's options: the offered languages, plus the saved tag when it is not one of them. */
    function langOptions(current, t) {
      const options = [
        { id: 'auto', label: t('langAuto') },
        ...LANGUAGES.map((language) => ({ id: language.id, label: language.label }))
      ]
      if (!options.some((option) => option.id === current)) {
        options.push({ id: current, label: fill(t('langCustom'), { lang: current }) })
      }
      return options
    }

    /** `/블루스카이`, `/블스`, `/bsky`, `/bluesky` → canonical alias, case-insensitive. */
    function commandAlias(token) {
      const value = String(token ?? '').replace(/^\//u, '').trim().toLowerCase()
      return COMMAND_ALIASES.includes(value) ? value : undefined
    }

    /** Split a typed line into its alias and everything after the first space. */
    function splitCommand(line) {
      const text = String(line ?? '').trim()
      if (!text.startsWith('/')) return undefined
      const space = text.search(/\s/u)
      const token = space === -1 ? text : text.slice(0, space)
      const alias = commandAlias(token)
      if (alias === undefined) return undefined
      return { alias, rest: space === -1 ? '' : text.slice(space + 1).trim() }
    }

    /**
     * Parse one `/블루스카이 …` line. No action means the menu stays open;
     * an unknown first word is treated as a search query, so
     * `/블루스카이 서드파티` works without the word 검색.
     */
    function parseCommandLine(line) {
      const split = splitCommand(line)
      if (split === undefined) return undefined
      if (split.rest === '') return { alias: split.alias, action: null, raw: '' }
      const parts = split.rest.split(/\s+/u)
      const action = ACTION_ALIASES.get(parts[0].toLowerCase())
      const tail = parts.slice(1)
      if (action === undefined) {
        return { alias: split.alias, action: 'search', mode: 'auto', query: split.rest, implicit: true }
      }
      if (action === 'search') {
        let mode = 'auto'
        const first = tail[0] === undefined ? undefined : tail[0].toLowerCase()
        if (first !== undefined && tail.length > 1 && SEARCH_MODES.has(first)) {
          mode = SEARCH_MODES.get(first)
          tail.shift()
        }
        return { alias: split.alias, action, mode, query: tail.join(' ') }
      }
      if (action === 'post') return { alias: split.alias, action, text: tail.join(' ') }
      if (action === 'thread' || action === 'delete') return { alias: split.alias, action, uri: tail[0] ?? '' }
      if (action === 'profile') return { alias: split.alias, action, actor: tail[0] ?? '' }
      return { alias: split.alias, action }
    }

    /** Top-level `/` menu row that drills into the Bluesky action list. */
    function rootRow(t) {
      return {
        id: ROOT_COMMAND,
        name: ROOT_COMMAND,
        label: t('command.name'),
        description: t('command.detail'),
        hint: t('command.hint'),
        icon: MenuBlueskyIcon,
        drill: true
      }
    }

    /** The `/` menu row's butterfly: the card's Bluesky logo (Simple Icons, CC0) in the text colour on the menu's 16-unit grid. */
    function MenuBlueskyIcon({ size = 16, className }) {
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, className, 'aria-hidden': true, focusable: 'false', fill: 'currentColor' },
        h('path', { transform: 'translate(8 8) scale(0.583) translate(-12 -11.8)', d: BLUESKY_LOGO_PATH }))
    }

    /** Parse `/블루스카이:…`, `/블스:…`, `/bsky:…`, `/bluesky:…` drill queries. */
    function parseDrillQuery(query) {
      const text = String(query ?? '').normalize('NFC')
      const lower = text.toLowerCase()
      for (const prefix of DRILL_PREFIXES) {
        if (lower.startsWith(prefix)) return { prefix, rest: text.slice(prefix.length).trim() }
      }
      return undefined
    }

    /** Rows of the `/` menu. `name` is required by DSH MenuView; `insert` is what picking claims after `/블루스카이 `. */
    function commandRows(t) {
      return [
        { id: 'search-auto', name: 'search-auto', action: 'search', mode: 'auto', label: t('command.searchAuto'), description: t('command.searchAutoDetail'), hint: t('command.searchHint'), section: t('command.sectionSearch'), insert: '검색 자동 ' },
        { id: 'search-ko', name: 'search-ko', action: 'search', mode: 'ko', label: t('command.searchKo'), description: t('command.searchKoDetail'), hint: t('command.searchHint'), section: t('command.sectionSearch'), insert: '검색 한국어만 ' },
        { id: 'search-any', name: 'search-any', action: 'search', mode: 'any', label: t('command.searchAny'), description: t('command.searchAnyDetail'), hint: t('command.searchHint'), section: t('command.sectionSearch'), insert: '검색 모두 ' },
        { id: 'timeline', name: 'timeline', action: 'timeline', label: t('command.timeline'), description: t('command.timelineDetail'), hint: t('command.timelineHint'), section: t('command.sectionRead'), insert: '타임라인 ' },
        { id: 'notifications', name: 'notifications', action: 'notifications', label: t('command.notifications'), description: t('command.notificationsDetail'), hint: t('command.notificationsHint'), section: t('command.sectionRead'), insert: '알림 ' },
        { id: 'profile', name: 'profile', action: 'profile', label: t('command.profile'), description: t('command.profileDetail'), hint: t('command.profileHint'), section: t('command.sectionRead'), insert: '프로필 ' },
        { id: 'thread', name: 'thread', action: 'thread', label: t('command.thread'), description: t('command.threadDetail'), hint: t('command.threadHint'), section: t('command.sectionRead'), insert: '스레드 ' },
        { id: 'post', name: 'post', action: 'post', label: t('command.post'), description: t('command.postDetail'), hint: t('command.postHint'), section: t('command.sectionWrite'), insert: '글쓰기 ' },
        { id: 'delete', name: 'delete', action: 'delete', label: t('command.delete'), description: t('command.deleteDetail'), hint: t('command.deleteHint'), section: t('command.sectionWrite'), insert: '삭제 ' },
        { id: 'help', name: 'help', action: 'help', label: t('command.help'), description: t('command.helpDetail'), hint: t('command.helpHint'), section: t('command.sectionHelp'), insert: '도움말 ' }
      ]
    }

    const INITIAL = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
    const MEDIAL = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅗㅏ', 'ㅗㅐ', 'ㅗㅣ', 'ㅛ', 'ㅜ', 'ㅜㅓ', 'ㅜㅔ', 'ㅜㅣ', 'ㅠ', 'ㅡ', 'ㅡㅣ', 'ㅣ']
    const FINAL = ['', 'ㄱ', 'ㄲ', 'ㄱㅅ', 'ㄴ', 'ㄴㅈ', 'ㄴㅎ', 'ㄷ', 'ㄹ', 'ㄹㄱ', 'ㄹㅁ', 'ㄹㅂ', 'ㄹㅅ', 'ㄹㅌ', 'ㄹㅍ', 'ㄹㅎ', 'ㅁ', 'ㅂ', 'ㅂㅅ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ']

    /** Lowercase + Hangul Jamo decomposition so Korean IME prefix typing matches mid-syllable. */
    function fold(value) {
      let out = ''
      for (const ch of String(value ?? '').normalize('NFC').toLowerCase()) {
        const code = ch.codePointAt(0) - 0xac00
        out += code >= 0 && code < 11172 ? INITIAL[Math.floor(code / 588)] + MEDIAL[Math.floor((code % 588) / 28)] + FINAL[code % 28] : ch
      }
      return out
    }

    function commandMatches(query, ...keys) {
      const value = fold(query).trim()
      if (value === '') return true
      return keys.some((key) => fold(key).includes(value))
    }

    /** The message the command sends into the chat. Never posts or deletes on its own. */
    function buildCommandPrompt(parsed, t) {
      if (parsed === undefined || parsed.action === null) return { ok: false, error: t('command.needAction') }
      if (parsed.action === 'search') {
        const query = String(parsed.query ?? '').trim()
        if (query === '') return { ok: false, error: t('command.needQuery') }
        return { ok: true, text: `블루스카이에서 ${JSON.stringify(query)}를 검색해 줘. bsky_search를 쓰고 languageMode는 "${parsed.mode}"로 해 줘.` }
      }
      if (parsed.action === 'timeline') return { ok: true, text: '블루스카이 홈 타임라인을 읽어 줘. bsky_timeline을 써.' }
      if (parsed.action === 'notifications') return { ok: true, text: '블루스카이 알림을 읽어 줘. bsky_notifications를 써.' }
      if (parsed.action === 'profile') {
        const actor = String(parsed.actor ?? '').trim()
        return { ok: true, text: actor === '' ? '블루스카이 내 프로필을 읽어 줘. bsky_profile을 써.' : `블루스카이 프로필 ${JSON.stringify(actor)}을 읽어 줘. bsky_profile을 써.` }
      }
      if (parsed.action === 'thread') {
        const uri = String(parsed.uri ?? '').trim()
        if (uri === '') return { ok: false, error: t('command.needUri') }
        return { ok: true, text: `블루스카이 글 ${uri}의 답글을 읽어 줘. bsky_thread를 써.` }
      }
      if (parsed.action === 'post') {
        const text = String(parsed.text ?? '').trim()
        if (text === '') return { ok: false, error: t('command.needText') }
        return { ok: true, text: `블루스카이에 다음 글을 게시하기 전에 미리보기만 보여 줘. 아직 게시하지 말고, 내가 확인하면 bsky_post를 dryRun:false, confirm:true로 호출해. 글: ${text}` }
      }
      if (parsed.action === 'delete') {
        const uri = String(parsed.uri ?? '').trim()
        if (uri === '') return { ok: false, error: t('command.needUri') }
        return { ok: true, text: `블루스카이 글 ${uri}를 삭제하기 전에 미리보기만 보여 줘. 내가 확인하면 bsky_delete를 confirm:true로 호출해.` }
      }
      if (parsed.action === 'help') return { ok: true, text: t('command.helpPrompt') }
      return { ok: false, error: t('command.needAction') }
    }

    function createCommandSource({ t, send }) {
      const claimFor = (session, { alias = '블루스카이', preset = '', fallback = '', token, hint } = {}) => ({
        name: '블루스카이',
        token: token ?? `/${alias} `,
        hint: hint ?? t('command.hint'),
        async submit(inputArgs, _actx, attachments) {
          if (Array.isArray(attachments) && attachments.length > 0) {
            return { kind: 'error', text: t('command.attachments') }
          }
          const typed = String(inputArgs ?? '').trim()
          const rest = preset !== ''
            ? (typed === '' ? preset : `${preset} ${typed}`)
            : (typed !== '' ? typed : String(fallback ?? '').trim())
          const parsed = parseCommandLine(`/${alias} ${rest}`)
          if (parsed === undefined || parsed.action === null) return { kind: 'error', text: t('command.needAction') }
          const prompt = buildCommandPrompt(parsed, t)
          if (!prompt.ok) return { kind: 'error', text: prompt.error }
          try {
            await send(session.sessionId, prompt.text)
            return { kind: 'success' }
          } catch (error) {
            return { kind: 'error', text: fill(t('command.sendFailed'), { message: error?.message ?? String(error) }) }
          }
        }
      })

      return {
        trigger: '/',
        name: t('command.name'),
        order: 1.45,
        lexicon: () => ['bsky', 'bluesky'],
        async candidates(_session, { query, position, signal }) {
          if (position !== 'leading') return []
          if (signal?.aborted) return []
          const text = String(query ?? '').trim()
          const drill = parseDrillQuery(text)
          if (drill !== undefined) {
            const rows = commandRows(t)
            return drill.rest === '' ? rows : rows.filter((row) => commandMatches(drill.rest, row.label, row.description, row.name, row.section))
          }
          const split = splitCommand(`/${text}`)
          if (split !== undefined && split.rest !== '') {
            return commandRows(t).filter((row) => commandMatches(split.rest, row.label, row.description, row.name, row.section))
          }
          const root = rootRow(t)
          if (text === '') return [root]
          const folded = fold(text)
          if (COMMAND_ALIASES.some((alias) => fold(alias).startsWith(folded)) || commandMatches(text, root.label, root.description, root.name)) {
            return [root]
          }
          return []
        },
        onPick({ candidate, session }) {
          if (candidate.name === ROOT_COMMAND) {
            return { text: `/${t('command.prefix')}`, continue: true }
          }
          const row = commandRows(t).find((item) => item.name === candidate.name || item.id === candidate.name)
          if (row === undefined) return undefined
          const preset = row.insert.trim()
          return {
            claim: claimFor(session, {
              preset,
              token: `/블루스카이 ${row.insert}`,
              hint: row.hint
            })
          }
        },
        matchSpace(session, token) {
          const split = splitCommand(token)
          if (split === undefined || split.rest !== '') return undefined
          const leading = String(token ?? '').trim()
          return { claim: claimFor(session, { alias: split.alias, token: `${leading} ` }) }
        },
        matchEnter(session, line) {
          const split = splitCommand(line)
          if (split === undefined) return undefined
          const trimmed = String(line ?? '').trim()
          const space = trimmed.search(/\s/u)
          const leading = space === -1 ? trimmed : trimmed.slice(0, space)
          return {
            claim: claimFor(session, {
              alias: split.alias,
              fallback: split.rest === '' ? '도움말' : split.rest,
              token: `${leading} `
            })
          }
        },
        matchClaim(session, token) {
          const split = splitCommand(token)
          if (split === undefined) return undefined
          const leading = String(token ?? '').trim()
          if (split.rest === '') return claimFor(session, { alias: split.alias, token: `${leading} ` })
          const row = commandRows(t).find((item) => item.insert.trim() === split.rest)
          if (row === undefined) return undefined
          return claimFor(session, {
            alias: split.alias,
            preset: split.rest,
            token: `${leading} `,
            hint: row.hint
          })
        },
        warm() { }
      }
    }

    function withDetail(text, error) {
      const detail = typeof error?.message === 'string' ? error.message.trim() : ''
      return detail === '' ? text : `${text} (${detail})`
    }

    /**
     * Write the card's settings: handle without @, PDS, one post language. The
     * tools read this snapshot when DSH starts, so the message says a restart
     * applies it. Never throws; resolves to the message and whether it was saved.
     */
    async function writeSettings(input) {
      const { settings, form, settingsWritable, t } = input
      if (!settingsWritable) return { tone: 'danger', text: t('readOnly'), saved: false }
      const handle = cleanHandle(form?.handle)
      if (handle === '') return { tone: 'danger', text: t('handleRequired'), field: 'handle', saved: false }
      try {
        if (typeof settings?.update !== 'function') throw new Error(t('settingsUnavailable'))
        const latest = await readBundleSettings(settings)
        if (latest === null) throw new Error(t('settingsUnavailable'))
        if (!latest.writable) throw new Error(t('readOnly'))
        const response = await settings.update(latest.ns, settingsPatch(form), latest.revision)
        if (response && response.ok === false) throw new Error(response.error?.message ?? '')
        return { tone: 'success', text: t('settingsSaved'), saved: true }
      } catch (error) {
        return { tone: 'danger', text: withDetail(t('settingsFailed'), error), saved: false }
      }
    }

    /**
     * Save the app password on its own; the tools read it from the credential
     * store on every login, so it applies right away. An empty value is refused
     * here as well as by the disabled button. Never throws.
     */
    async function writePassword(input) {
      const { credentials, password, passwordWritable, t } = input
      const value = String(password ?? '').trim()
      if (value === '') return { tone: 'danger', text: t('passwordRequired'), saved: false }
      if (!passwordWritable || !credentials || typeof credentials.set !== 'function') {
        return { tone: 'danger', text: t('readOnly'), saved: false }
      }
      try {
        const response = await credentials.set(REF, value)
        if (response && response.ok === false) throw new Error(response.message ?? '')
        return { tone: 'success', text: t('passwordSaved'), saved: true }
      } catch (error) {
        return { tone: 'danger', text: withDetail(t('passwordFailed'), error), saved: false }
      }
    }

    /**
     * Remove the stored app password. The card asks once more before calling
     * this. Never throws; resolves to the message and whether it was erased.
     */
    async function erasePassword(input) {
      const { credentials, t } = input
      if (!credentials || typeof credentials.unset !== 'function') {
        return { tone: 'danger', text: t('readOnly'), erased: false }
      }
      try {
        const response = await credentials.unset(REF)
        if (response && response.ok === false) throw new Error(response.message ?? '')
        return { tone: 'success', text: t('cleared'), erased: true }
      } catch (error) {
        return { tone: 'danger', text: withDetail(t('clearFailed'), error), erased: false }
      }
    }

    /**
     * The app password field. Until a password is stored it is a password input
     * with its own outline Save; after that it shows "저장됨" with Replace and
     * Remove, and Remove asks a second time. The typed value never comes back.
     */
    function PasswordField(props) {
      const { t, ids, configured, editing, confirming, draft, working, saving, writable, unavailable, message } = props
      const showInput = !configured || editing
      const locked = working || !writable
      const blank = String(draft ?? '').trim() === ''
      return h('div', { style: styles.field },
        showInput
          ? h('label', { htmlFor: ids.password, style: styles.fieldLabel }, t('passwordLabel'))
          : h('span', { style: styles.fieldLabel }, t('passwordLabel')),
        showInput
          ? h('input', {
            id: ids.password,
            type: 'password',
            autoComplete: 'new-password',
            value: draft,
            placeholder: t('passwordPlaceholder'),
            disabled: locked,
            'aria-describedby': ids.passwordHint,
            onChange: (event) => props.onDraft(event.target.value),
            style: disabledStyle(styles.input, locked)
          })
          : null,
        configured && !showInput
          ? h('div', { style: styles.savedBlock },
            confirming ? h('p', { style: styles.hint }, t('removeConfirm')) : null,
            h('div', { style: styles.row },
              confirming ? null : h('span', { style: styles.stateValue }, t('stateSaved')),
              confirming ? null : h('button', {
                type: 'button',
                onClick: props.onEdit,
                disabled: locked,
                style: disabledStyle(styles.secondarySmall, locked)
              }, t('replacePassword')),
              h('button', {
                type: 'button',
                onClick: confirming ? props.onConfirmRemove : props.onRemove,
                disabled: locked,
                style: disabledStyle(confirming ? styles.dangerSmall : styles.secondarySmall, locked)
              }, confirming ? t('removeConfirmAction') : t('removePassword')),
              confirming ? h('button', {
                type: 'button',
                onClick: props.onCancel,
                disabled: working,
                style: disabledStyle(styles.secondarySmall, working)
              }, t('cancel')) : null
            )
          )
          : null,
        showInput
          ? h('div', { style: styles.row },
            h('button', {
              type: 'button',
              onClick: props.onSave,
              disabled: locked || blank,
              style: disabledStyle(styles.outline, locked || blank)
            }, saving ? t('saving') : t('savePassword')),
            editing ? h('button', {
              type: 'button',
              onClick: props.onCancel,
              disabled: working,
              style: disabledStyle(styles.secondarySmall, working)
            }, t('cancel')) : null,
            h('a', { href: APP_PASSWORDS_URL, target: '_blank', rel: 'noreferrer', style: styles.link }, t('link'))
          )
          : null,
        showInput ? h('p', { id: ids.passwordHint, style: styles.hint }, t('passwordHint')) : null,
        writable ? null : h('p', { style: styles.hint }, unavailable ? t('credentialsUnavailable') : t('readOnly')),
        message === null ? null : h('p', {
          role: message.tone === 'danger' ? 'alert' : 'status',
          style: toneStyle(message.tone)
        }, message.text)
      )
    }

    function LoginCard(props) {
      const t = typeof props.t === 'function' ? props.t : (key) => ko[key] ?? key
      const credentials = props.credentials
      const settings = props.settings
      const [password, setPassword] = React.useState({ phase: 'checking', configured: false, writable: true })
      const [account, setAccount] = React.useState({ phase: 'checking', writable: true, savedHandle: '', langsSaved: 0 })
      const [form, setForm] = React.useState({ handle: '', pds: '', lang: 'ko' })
      const [draft, setDraft] = React.useState('')
      const [editingPassword, setEditingPassword] = React.useState(false)
      const [confirmingClear, setConfirmingClear] = React.useState(false)
      const [advancedOpen, setAdvancedOpen] = React.useState(false)
      const [busy, setBusy] = React.useState(null)
      const [settingsMessage, setSettingsMessage] = React.useState(null)
      const [passwordMessage, setPasswordMessage] = React.useState(null)

      const working = busy !== null
      const settingsWritable = account.phase === 'ready' && account.writable
      const passwordWritable = password.writable !== false
      const settingsLocked = working || !settingsWritable
      const handleInvalid = settingsMessage !== null && settingsMessage.field === 'handle'

      const readCredentials = React.useCallback(async () => {
        if (!credentials || typeof credentials.describe !== 'function') {
          setPassword({ phase: 'unavailable', configured: false, writable: false })
          return false
        }
        try {
          const response = await credentials.describe([REF])
          const info = response?.value?.[REF] ?? {}
          setPassword({ phase: 'ready', configured: info.configured === true, writable: info.writable !== false })
          return true
        } catch {
          setPassword({ phase: 'failed', configured: false, writable: false })
          return false
        }
      }, [credentials])

      const readAccount = React.useCallback(async () => {
        try {
          const latest = await readBundleSettings(settings)
          if (latest === null) {
            setAccount({ phase: 'unavailable', writable: false, savedHandle: '', langsSaved: 0 })
            return false
          }
          const next = formFromSettings(latest.value)
          setForm(next)
          // A saved custom PDS stays visible instead of hiding behind a closed summary.
          if (next.pds !== '') setAdvancedOpen(true)
          setAccount({ phase: 'ready', writable: latest.writable, savedHandle: next.handle, langsSaved: savedLangs(latest.value).length })
          return true
        } catch {
          setAccount({ phase: 'unavailable', writable: false, savedHandle: '', langsSaved: 0 })
          return false
        }
      }, [settings])

      // The Host may still be starting: retry both reads a few times, then show what is missing.
      React.useEffect(() => {
        let alive = true
        let timer = null
        let attempts = 0
        const attempt = async () => {
          if (!alive) return
          const [credentialsOk, accountOk] = await Promise.all([readCredentials(), readAccount()])
          if (!alive || (credentialsOk && accountOk)) return
          if (attempts < 4) {
            attempts += 1
            timer = setTimeout(attempt, 1500)
          }
        }
        attempt()
        return () => {
          alive = false
          if (timer !== null) clearTimeout(timer)
        }
      }, [readCredentials, readAccount])

      /** Save the handle, post language and PDS. A restart applies them. */
      const saveSettings = async () => {
        if (working) return
        setBusy('settings')
        setSettingsMessage(null)
        const result = await writeSettings({ settings, form, settingsWritable, t })
        if (result.saved) await readAccount()
        setBusy(null)
        setSettingsMessage(result.field
          ? { tone: result.tone, text: result.text, field: result.field }
          : { tone: result.tone, text: result.text })
      }

      /** Save only the app password. It applies right away. */
      const savePassword = async () => {
        if (working) return
        setBusy('password')
        setPasswordMessage(null)
        const result = await writePassword({ credentials, password: draft, passwordWritable, t })
        if (result.saved) {
          setDraft('')
          setEditingPassword(false)
          await readCredentials()
        }
        setBusy(null)
        setPasswordMessage({ tone: result.tone, text: result.text })
      }

      /** Remove the app password after the second click. */
      const removePassword = async () => {
        if (working) return
        setBusy('clear')
        setPasswordMessage(null)
        const result = await erasePassword({ credentials, t })
        if (result.erased) {
          setConfirmingClear(false)
          setEditingPassword(false)
          await readCredentials()
        }
        setBusy(null)
        setPasswordMessage({ tone: result.tone, text: result.text })
      }

      const beginEditPassword = () => {
        setEditingPassword(true)
        setConfirmingClear(false)
        setPasswordMessage(null)
      }

      const beginRemovePassword = () => {
        setConfirmingClear(true)
        setPasswordMessage(null)
      }

      const cancelPasswordChange = () => {
        setEditingPassword(false)
        setConfirmingClear(false)
        setDraft('')
        setPasswordMessage(null)
      }

      const ids = {
        accountTitle: 'dsh-bluesky-account-title',
        postingTitle: 'dsh-bluesky-posting-title',
        handle: 'dsh-bluesky-handle',
        handleHint: 'dsh-bluesky-handle-hint',
        password: 'dsh-bluesky-password',
        passwordHint: 'dsh-bluesky-password-hint',
        pds: 'dsh-bluesky-pds',
        pdsHint: 'dsh-bluesky-pds-hint',
        lang: 'dsh-bluesky-lang',
        langHint: 'dsh-bluesky-lang-hint'
      }

      return h('div', { style: styles.card },
        h('p', { style: styles.status },
          h('span', null, `${t('handle')} ${stateLabel(account, account.savedHandle !== '', t)}`),
          h('span', { style: styles.dot, 'aria-hidden': 'true' }, '·'),
          h('span', null, `${t('passwordLabel')} ${stateLabel(password, password.configured, t)}`)
        ),

        h('section', { style: styles.section, 'aria-labelledby': ids.accountTitle },
          h('h3', { id: ids.accountTitle, style: styles.sectionTitle }, t('accountTitle')),
          account.phase === 'unavailable' ? h('p', { style: styles.hint }, t('settingsUnavailable')) : null,
          account.phase === 'ready' && !account.writable ? h('p', { style: styles.hint }, t('readOnly')) : null,
          h('div', { style: styles.fields },
            h('div', { style: styles.field },
              h('div', { style: styles.labelRow },
                h('label', { htmlFor: ids.handle, style: styles.fieldLabel }, t('handle')),
                h('span', { style: styles.requiredMark }, t('requiredMark'))
              ),
              h('input', {
                id: ids.handle,
                type: 'text',
                autoComplete: 'username',
                required: true,
                value: form.handle,
                placeholder: HANDLE_PLACEHOLDER,
                disabled: settingsLocked,
                'aria-describedby': ids.handleHint,
                'aria-invalid': handleInvalid ? 'true' : undefined,
                onChange: (event) => {
                  setForm({ ...form, handle: event.target.value })
                  if (handleInvalid) setSettingsMessage(null)
                },
                style: disabledStyle(styles.input, settingsLocked)
              }),
              h('p', { id: ids.handleHint, style: styles.hint }, t('handleHint'))
            ),
            h(PasswordField, {
              t,
              ids,
              configured: password.configured === true,
              editing: editingPassword,
              confirming: confirmingClear,
              draft,
              working,
              saving: busy === 'password',
              writable: passwordWritable,
              unavailable: password.phase === 'unavailable' || password.phase === 'failed',
              message: passwordMessage,
              onDraft: setDraft,
              onSave: savePassword,
              onEdit: beginEditPassword,
              onRemove: beginRemovePassword,
              onConfirmRemove: removePassword,
              onCancel: cancelPasswordChange
            })
          )
        ),

        h('section', { style: styles.section, 'aria-labelledby': ids.postingTitle },
          h('h3', { id: ids.postingTitle, style: styles.sectionTitle }, t('postingTitle')),
          h('div', { style: styles.field },
            h('label', { htmlFor: ids.lang, style: styles.fieldLabel }, t('lang')),
            h('select', {
              id: ids.lang,
              value: form.lang,
              disabled: settingsLocked,
              'aria-describedby': ids.langHint,
              onChange: (event) => setForm({ ...form, lang: event.target.value }),
              style: disabledStyle(styles.select, settingsLocked)
            },
              langOptions(form.lang, t).map((option) => h('option', { key: option.id, value: option.id }, option.label))
            ),
            h('p', { id: ids.langHint, style: styles.hint }, t('langHint')),
            account.phase === 'ready' && account.langsSaved > 1
              ? h('p', { style: styles.hint }, t('langHint2'))
              : null
          )
        ),

        h('div', { style: styles.formFooter },
          h('details', {
            style: styles.details,
            open: advancedOpen,
            onToggle: (event) => setAdvancedOpen(event.currentTarget.open)
          },
            h('summary', { style: styles.summary }, t('advanced')),
            h('div', { style: styles.detailsBody },
              h('label', { htmlFor: ids.pds, style: styles.fieldLabel }, t('pds')),
              h('input', {
                id: ids.pds,
                type: 'url',
                inputMode: 'url',
                value: form.pds,
                placeholder: t('pdsPlaceholder'),
                disabled: settingsLocked,
                'aria-describedby': ids.pdsHint,
                onChange: (event) => setForm({ ...form, pds: event.target.value }),
                style: disabledStyle(styles.input, settingsLocked)
              }),
              h('p', { id: ids.pdsHint, style: styles.hint }, t('pdsHint'))
            )
          ),
          h('div', { style: styles.footer },
            h('div', { style: styles.actions },
              h('button', {
                type: 'button',
                onClick: saveSettings,
                disabled: working || !settingsWritable,
                style: disabledStyle(styles.primary, working || !settingsWritable)
              }, busy === 'settings' ? t('saving') : t('save')),
              h('span', { style: styles.caption }, t('saveScope'))
            ),
            settingsMessage === null ? null : h('p', {
              role: settingsMessage.tone === 'danger' ? 'alert' : 'status',
              style: toneStyle(settingsMessage.tone)
            }, settingsMessage.text)
          )
        ),

        h('details', { style: styles.limitsDetails },
          h('summary', { style: styles.summary }, t('limitsTitle')),
          h('ul', { style: styles.limits }, LIMIT_KEYS.map((key) => h('li', { key }, t(key))))
        )
      )
    }

    // 제작자: 이 플러그인 상세 화면과 구성 요소 줄 화면 맨 아래에 DSH Korean 구역과 제작자 이름·연락처를 보여 주고,
    // DSH의 소스 구역에는 이 앱의 저장소·릴리스 주소 줄을 붙인다.
    const MAKER_NS = 'blueskyMaker'
    // 한국어 화면은 한글 이름 뒤에 한자를, 다른 언어 화면은 그 언어로 쓴 이름 뒤에 한글 본명을 둔다.
    const MAKER_LINKS = [
      { label: 'GitHub', text: '@LYNGMN', href: 'https://github.com/LYNGMN' },
      { label: 'X', text: '@LYNGMN', href: 'https://x.com/LYNGMN' },
      { label: 'Bluesky', text: '@dev.youngmin.kr', href: 'https://bsky.app/profile/dev.youngmin.kr' }
    ]
    // DSH Korean: 이 플러그인을 내는 GitHub 단체와 커뮤니티. Discord는 아직 없어 주소 없이 자리만 둔다.
    const COMMUNITY_TITLE = 'DSH Korean'
    const COMMUNITY_LINKS = [
      { label: 'GitHub', text: '@dsh-korean', href: 'https://github.com/dsh-korean' },
      { label: 'Discord' }
    ]
    // 공개 저장소와 지금 판의 릴리스. 판을 모르면 릴리스 목록으로 간다.
    const REPO = 'https://github.com/dsh-korean/app-bluesky'
    const sourceLinks = (version) => [
      { key: 'repository', text: 'dsh-korean/app-bluesky', href: REPO },
      version ? { key: 'releases', text: `v${version}`, href: `${REPO}/releases/tag/v${version}` } : { key: 'releases', text: 'dsh-korean/app-bluesky/releases', href: `${REPO}/releases` }
    ]
    const MAKER_TEXT = {
      en: { title: 'Maker', name: 'Name', maker: 'Youngmin Lee (이영민)', source: 'Source', repository: 'Repository', releases: 'Releases' },
      zh: { title: '开发者', name: '名字', maker: '李荣敏 (이영민)', source: '来源', repository: '仓库', releases: '发行版本' },
      ko: { title: '제작자', name: '이름', maker: '이영민 (李榮敏)', source: '소스', repository: '저장소', releases: '릴리스' },
      ja: { title: '制作者', name: '名前', maker: '李栄敏 (이영민)', source: 'ソース', repository: 'リポジトリ', releases: 'リリース' },
      'zh-TW': { title: '開發者', name: '名字', maker: '李榮敏 (이영민)', source: '來源', repository: '儲存庫', releases: '發行版本' }
    }
    // 상세 화면 "소스" 구역과 같은 간격·선·글자 크기를 쓴다.
    const MAKER_STYLE = `
.dshsource-link{display:inline-flex;align-items:center;min-height:44px;color:var(--dsw-alias-link,#2563eb);text-decoration:none;overflow-wrap:anywhere}
.dshsource-link:hover{text-decoration:underline}
.dshsource-link:focus-visible{outline:2px solid var(--dsw-alias-link,#2563eb);outline-offset:2px;border-radius:4px}
.dshmaker{display:flex;flex-direction:column;gap:12px}
.dshmaker-title{margin:0;font-size:14px;line-height:20px;font-weight:500}
.dshmaker-facts{margin:0}
.dshmaker-facts div{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:44px;padding:8px 2px;border-bottom:.5px solid var(--dsw-alias-border-l2)}
.dshmaker-facts dt{flex:none;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary)}
.dshmaker-facts dd{min-width:0;margin:0;font-size:13px;line-height:20px;text-align:end;overflow-wrap:anywhere}
.dshmaker-facts a{display:inline-flex;align-items:center;min-height:44px;color:var(--dsw-alias-link,#2563eb);text-decoration:none}
.dshmaker-facts a:hover{text-decoration:underline}
.dshmaker-facts a:focus-visible{outline:2px solid var(--dsw-alias-link,#2563eb);outline-offset:2px;border-radius:4px}
`

    const ownPage = (subject) => (subject?.kind === 'bundle' || subject?.kind === 'row') && subject.pkg?.name === '@dsh-korean/app-bluesky'
    const linkRow = (link) => h(
      'div',
      { key: link.label },
      h('dt', null, link.label),
      h('dd', null, link.href
        ? h('a', { href: link.href, target: '_blank', rel: 'noreferrer', 'aria-label': `${link.label} ${link.text}` }, `${link.text} ↗`)
        : null)
    )

    function CommunitySection({ subject }) {
      if (!ownPage(subject)) return null
      return h(
        'section',
        { className: 'dshmaker', 'data-dsh-community': '' },
        h('h4', { className: 'dshmaker-title' }, COMMUNITY_TITLE),
        h('dl', { className: 'dshmaker-facts' }, COMMUNITY_LINKS.map(linkRow))
      )
    }

    // DSH 소스 구역(코드 소스·현재 버전)에는 플러그인이 줄을 더할 자리가 없어, 그 목록에 포털로 줄을 붙인다.
    // DSH 화면이 바뀌어 소스 구역을 못 찾으면 같은 줄을 따로 그린다.
    function SourceRows({ subject, t }) {
      const pkg = subject?.kind === 'bundle' && subject.pkg?.name === '@dsh-korean/app-bluesky' ? subject.pkg : undefined
      const [target, setTarget] = React.useState(undefined)
      React.useLayoutEffect(() => {
        if (pkg === undefined) return
        const page = [...document.querySelectorAll('[data-plugin-detail]')].find((node) => node.getAttribute('data-plugin-detail') === pkg.name)
        setTarget(page?.querySelector('[data-plugin-source] dl') ?? false)
      }, [pkg?.name, pkg?.version])
      if (pkg === undefined || target === undefined) return null
      const rows = sourceLinks(pkg.version).map((link) => h(
        'div',
        { key: link.key, 'data-dsh-source': link.key },
        h('dt', null, t(link.key)),
        h('dd', null, h('a', { className: 'dshsource-link', href: link.href, target: '_blank', rel: 'noreferrer', 'aria-label': `${t(link.key)} ${link.text}` }, `${link.text} ↗`))
      ))
      if (target) return require('react-dom').createPortal(rows, target)
      return h(
        'section',
        { className: 'dshmaker', 'data-dsh-source-fallback': '' },
        h('h4', { className: 'dshmaker-title' }, t('source')),
        h('dl', { className: 'dshmaker-facts' }, rows)
      )
    }

    function MakerSection({ subject, t }) {
      if (!ownPage(subject)) return null
      return h(
        'section',
        { className: 'dshmaker', 'data-dsh-maker': '' },
        h('h4', { className: 'dshmaker-title' }, t('title')),
        h(
          'dl',
          { className: 'dshmaker-facts' },
          h('div', null, h('dt', null, t('name')), h('dd', null, t('maker'))),
          MAKER_LINKS.map(linkRow)
        )
      )
    }

    function showMaker(ctx) {
      // 슬롯 자리가 없는 DSH에서는 그리지 않는다.
      if (typeof ctx.slots?.inject !== "function" || typeof document === "undefined") return
      ctx.effect(() => ctx.locale.register(MAKER_NS, MAKER_TEXT), 'bluesky: maker dictionaries')
      ctx.effect(() => {
        const style = document.createElement('style')
        style.textContent = MAKER_STYLE
        document.head.append(style)
        return () => style.remove()
      }, 'bluesky: maker styles')
      ctx.slots.inject('plugins.detail.section', () => ctx.slots.register({
        name: 'plugins.detail.section',
        id: 'bluesky-source',
        order: 998,
        locale: MAKER_NS
      }, SourceRows))
      ctx.slots.inject('plugins.detail.section', () => ctx.slots.register({
        name: 'plugins.detail.section',
        id: 'bluesky-community',
        order: 999
      }, CommunitySection))
      ctx.slots.inject('plugins.detail.section', () => ctx.slots.register({
        name: 'plugins.detail.section',
        id: 'bluesky-maker',
        order: 1000,
        locale: MAKER_NS
      }, MakerSection))
    }

    return {
      inject: ['slots', 'locale', 'remote', 'remote.credentials', 'remote.settings', 'sessions', 'inputTriggers'],
      testing: {
        SourceRows,
        sourceLinks,
        CommunitySection,
        COMMUNITY_LINKS,
        MakerSection,
        MAKER_LINKS,
        readBundleSettings,
        formFromSettings,
        parseLangs,
        savedLangs,
        cleanHandle,
        settingsPatch,
        writeSettings,
        writePassword,
        erasePassword,
        stateLabel,
        langOptions,
        commandAlias,
        splitCommand,
        parseCommandLine,
        rootRow,
        parseDrillQuery,
        commandRows,
        buildCommandPrompt,
        createCommandSource,
        PasswordField,
        LoginCard,
        dictionaries: { ko, en }
      },
      apply(ctx) {
        showMaker(ctx)
        const t = typeof ctx.locale?.bind === 'function' ? ctx.locale.bind(NS) : (key) => key
        ctx.effect(() => ctx.locale.register(NS, { ko, en }), 'bluesky: dictionaries')
        ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
          name: 'plugins.bundle.config',
          key: '@dsh-korean/app-bluesky',
          locale: NS,
          inject: () => ({ credentials: ctx.remote.credentials, settings: ctx.remote.settings })
        }, LoginCard))
        if (typeof ctx.inputTriggers?.registerSource === 'function' && typeof ctx.effect === 'function') {
          const send = async (sessionId, text) => {
            const session = ctx.sessions?.binding?.(sessionId)?.session
            if (session === undefined) throw new Error('no session')
            const result = await session.prompt([{ type: 'text', text }], 'queue')
            if (result?.ok === false) throw new Error(result.error?.message ?? 'refused')
          }
          const source = createCommandSource({ t, send })
          ctx.effect(() => ctx.inputTriggers.registerSource(source), 'bluesky: / command')
        }
      }
    }
  }
})
