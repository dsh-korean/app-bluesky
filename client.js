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
      { id: 'de', label: 'Deutsch (de)' },
      { id: 'ru', label: 'Русский (ru)' },
      { id: 'pt', label: 'Português (pt)' }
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
      lang: '게시물 언어',
      langHint: 'DSH 화면 언어가 아니라 게시물에 붙는 언어 태그이고, Bluesky가 글 언어를 구분·번역할 때 써요. 자동은 AI가 글에 맞춰 고르고, 직접 고르면 그 언어로 고정해요.',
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
      saveScope: '핸들·게시물 언어·PDS',
      settingsSaved: '저장했어요. 핸들·PDS·언어는 DSH를 다시 켜야 적용돼요.',
      settingsFailed: '저장하지 못했어요.',
      // 요청별 제한
      limitsTitle: '요청별 제한',
      limit1: '타임라인·알림·검색: 요청당 최대 100개(기본 20개), 커서로 다음 페이지.',
      limit2: '스레드: 답글 깊이 10단계, 부모 10개까지.',
      limit3: '글: 300그래핌·3,000바이트, 언어 3개, 자기 라벨 10개.',
      limit4: '이미지: 10장(5장부터 갤러리), 장당 2,000,000바이트, 대체 텍스트 선택.',
      limit5: '스레드 게시: 한 번에 게시물 10개까지. 삭제: 한 번에 1개.',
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
      'command.postDetail': '미리 보기를 보여 주고 확인 후 게시해요',
      'command.postHint': '글 내용 입력 (미리 보기 후 게시)',
      'command.delete': '삭제',
      'command.deleteDetail': '내 글을 미리 보기 후 삭제해요',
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
      'command.helpPrompt': '블루스카이 명령 사용법을 알려 줘. /블루스카이 검색 [자동|한국어만|모두] <검색어>, 타임라인, 알림, 프로필, 스레드, 글쓰기, 삭제가 있어.',
      'command.cmdWord': '블루스카이',
      'command.insertSearchAuto': '검색 자동 ',
      'command.insertSearchKo': '검색 한국어만 ',
      'command.insertSearchAny': '검색 모두 ',
      'command.insertTimeline': '타임라인 ',
      'command.insertNotifications': '알림 ',
      'command.insertProfile': '프로필 ',
      'command.insertThread': '스레드 ',
      'command.insertPost': '글쓰기 ',
      'command.insertDelete': '삭제 ',
      'command.insertHelp': '도움말 ',
      'command.promptSearch': '블루스카이에서 {query}를 검색해 줘. bsky_search를 쓰고 languageMode는 "{mode}"로 해 줘.',
      'command.promptTimeline': '블루스카이 홈 타임라인을 읽어 줘. bsky_timeline을 써.',
      'command.promptNotifications': '블루스카이 알림을 읽어 줘. bsky_notifications를 써.',
      'command.promptProfileSelf': '블루스카이 내 프로필을 읽어 줘. bsky_profile을 써.',
      'command.promptProfileActor': '블루스카이 프로필 {actor}을 읽어 줘. bsky_profile을 써.',
      'command.promptThread': '블루스카이 글 {uri}의 답글을 읽어 줘. bsky_thread를 써.',
      'command.promptPost': '블루스카이에 다음 글을 게시하기 전에 미리 보기만 보여 줘. 아직 게시하지 말고, 내가 확인하면 bsky_post를 dryRun:false, confirm:true로 호출해. 글: {text}',
      'command.promptDelete': '블루스카이 글 {uri}를 삭제하기 전에 미리 보기만 보여 줘. 내가 확인하면 bsky_delete를 confirm:true로 호출해.'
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
      'command.helpPrompt': 'Explain the Bluesky commands: /bluesky search [auto|ko|any] <query>, timeline, notifications, profile, thread, post, delete.',
      'command.cmdWord': 'bluesky',
      'command.insertSearchAuto': 'search auto ',
      'command.insertSearchKo': 'search ko ',
      'command.insertSearchAny': 'search any ',
      'command.insertTimeline': 'timeline ',
      'command.insertNotifications': 'notifications ',
      'command.insertProfile': 'profile ',
      'command.insertThread': 'thread ',
      'command.insertPost': 'post ',
      'command.insertDelete': 'delete ',
      'command.insertHelp': 'help ',
      'command.promptSearch': 'Search Bluesky for {query} using bsky_search with languageMode set to "{mode}".',
      'command.promptTimeline': 'Read my Bluesky home timeline using bsky_timeline.',
      'command.promptNotifications': 'Read my Bluesky notifications using bsky_notifications.',
      'command.promptProfileSelf': 'Read my Bluesky profile using bsky_profile.',
      'command.promptProfileActor': 'Read the Bluesky profile {actor} using bsky_profile.',
      'command.promptThread': 'Read the replies to Bluesky post {uri} using bsky_thread.',
      'command.promptPost': 'Show only a preview before publishing this post on Bluesky. Do not publish yet; once I confirm, call bsky_post with dryRun:false and confirm:true. Text: {text}',
      'command.promptDelete': 'Show only a preview before deleting Bluesky post {uri}. Once I confirm, call bsky_delete with confirm:true.'
    }

    const EN_CMD = {
      'command.cmdWord': 'bluesky',
      'command.insertSearchAuto': 'search auto ',
      'command.insertSearchKo': 'search ko ',
      'command.insertSearchAny': 'search any ',
      'command.insertTimeline': 'timeline ',
      'command.insertNotifications': 'notifications ',
      'command.insertProfile': 'profile ',
      'command.insertThread': 'thread ',
      'command.insertPost': 'post ',
      'command.insertDelete': 'delete ',
      'command.insertHelp': 'help '
    }

    const zh = {
      handle: '账号句柄',
      passwordLabel: '应用密码',
      stateSaved: '已保存',
      stateNeeded: '需要填写',
      stateChecking: '检查中',
      stateUnknown: '无法确认',
      accountTitle: '连接账号',
      handleHint: '不用加 @，请按 alice.bsky.social 格式填写。',
      handleRequired: '请输入账号句柄。',
      requiredMark: '必填',
      passwordHint: '请填写在 Bluesky 设置中生成的应用密码，而非登录密码。',
      link: '创建应用密码',
      passwordPlaceholder: 'xxxx-xxxx-xxxx-xxxx',
      savePassword: '保存应用密码',
      replacePassword: '更换',
      removePassword: '删除',
      removeConfirm: '要删除已保存的应用密码吗？',
      removeConfirmAction: '删除',
      cancel: '取消',
      passwordRequired: '请输入应用密码。',
      passwordSaved: '已保存应用密码，立即生效。',
      passwordFailed: '未能保存应用密码。',
      cleared: '已删除应用密码。',
      clearFailed: '未能删除应用密码。',
      settingsUnavailable: '无法读取 DSH 设置，请重新启用插件。',
      credentialsUnavailable: '未找到凭据存储，无法保存应用密码。',
      readOnly: '此处设置均为只读，无法保存。',
      postingTitle: '发帖默认值',
      lang: '帖子语言',
      langHint: '这是附加在帖子上的语言标签，而非 DSH 界面语言，Bluesky 会用它识别与翻译内容。“自动”由 AI 根据正文判断；也可指定固定语言。',
      langHint2: '当前保存了多个语言。在此保存后将只保留所选的那一项。',
      langAuto: '自动（由 AI 根据正文选择）',
      langCustom: '{lang}（已保存的值）',
      advanced: '高级设置',
      pds: 'PDS 地址',
      pdsPlaceholder: '留空则从句柄自动解析',
      pdsHint: '通常留空即可，仅在使用自定义 PDS 时填写。',
      save: '保存',
      saving: '保存中…',
      saveScope: '句柄 · 帖子语言 · PDS',
      settingsSaved: '已保存。句柄、PDS 与语言设置将在重启 DSH 后生效。',
      settingsFailed: '保存失败。',
      limitsTitle: '单次请求限制',
      limit1: '时间线·通知·搜索：单次最多 100 条（默认 20 条），可用游标翻页。',
      limit2: '帖文串：回复深度最多 10 层，父帖最多 10 条。',
      limit3: '帖文：最多 300 字符 / 3,000 字节、3 个语言标签、10 个自定标签。',
      limit4: '图片：最多 10 张（5 张起显示为画廊），单张上限 2,000,000 字节，ALT 文本可选。',
      limit5: '串帖：单次最多 10 条。删除：每次 1 条。',
      limit6: '账号限额：登录 30 次/5 分钟、300 次/天；写入 5,000 点/小时、35,000 点/天（发帖 3 点/条）；HTTP 3,000 次/5 分钟/IP。',
      limit7: '429：不自动重试，工具会返回需要等待的时间。',
      'command.name': 'Bluesky',
      'command.detail': '搜索 · 时间线 · 通知 · 主页 · 帖文串 · 发帖 · 删除',
      'command.prefix': 'bluesky:',
      'command.searchAuto': '搜索 · 自动',
      'command.searchAutoDetail': '韩文关键词只搜韩文帖，其他则不限语言',
      'command.searchKo': '搜索 · 仅韩文',
      'command.searchKoDetail': '仅搜索韩文帖子',
      'command.searchAny': '搜索 · 不限语言',
      'command.searchAnyDetail': '不加语言过滤',
      'command.searchHint': '输入搜索词',
      'command.timeline': '时间线',
      'command.timelineDetail': '读取主页时间线',
      'command.timelineHint': '按 Enter 执行',
      'command.notifications': '通知',
      'command.notificationsDetail': '读取通知和未读数',
      'command.notificationsHint': '按 Enter 执行',
      'command.profile': '个人资料',
      'command.profileDetail': '读取自己的或指定账号的资料',
      'command.profileHint': '@句柄（可省略）',
      'command.thread': '帖文串',
      'command.threadDetail': '读取帖子 URI 的回复串',
      'command.threadHint': '输入帖子 URI (at://…)',
      'command.post': '发帖',
      'command.postDetail': '先预览内容，确认后再发布',
      'command.postHint': '输入正文（先预览后发布）',
      'command.delete': '删除',
      'command.deleteDetail': '先预览自己的帖子，再确认删除',
      'command.deleteHint': '输入帖子 URI (at://…)',
      'command.help': '帮助',
      'command.helpDetail': '说明命令用法',
      'command.helpHint': '按 Enter 执行',
      'command.sectionSearch': 'Bluesky · 搜索',
      'command.sectionRead': 'Bluesky · 读取',
      'command.sectionWrite': 'Bluesky · 写入',
      'command.sectionHelp': 'Bluesky · 帮助',
      'command.hint': '搜索 · 时间线 · 通知 · 主页 · 帖文串 · 发帖 · 删除',
      'command.needQuery': '请输入搜索关键词。',
      'command.needUri': '请输入帖子 URI (at://…)。',
      'command.needText': '请输入帖子正文。',
      'command.needAction': '请选择 search、timeline、notifications、profile、thread、post 或 delete。',
      'command.attachments': '此命令不支持附件。',
      'command.sendFailed': '发送命令失败：{message}',
      'command.helpPrompt': '请说明 Bluesky 命令的用法：/bluesky search [auto|ko|any] <关键词>、timeline、notifications、profile、thread、post、delete。',
      'command.promptSearch': '请在 Bluesky 搜索 {query}，调用 bsky_search，并将 languageMode 设为 "{mode}"。',
      'command.promptTimeline': '请使用 bsky_timeline 读取 Bluesky 主页时间线。',
      'command.promptNotifications': '请使用 bsky_notifications 读取 Bluesky 通知。',
      'command.promptProfileSelf': '请使用 bsky_profile 读取我的 Bluesky 个人资料。',
      'command.promptProfileActor': '请使用 bsky_profile 读取 Bluesky 用户 {actor} 的个人资料。',
      'command.promptThread': '请使用 bsky_thread 读取 Bluesky 帖子 {uri} 的回复。',
      'command.promptPost': '在发布以下 Bluesky 帖文前请仅展示预览。先不要发布，待我确认后使用 dryRun:false 和 confirm:true 调用 bsky_post。正文：{text}',
      'command.promptDelete': '在删除 Bluesky 帖子 {uri} 前请仅展示预览。待我确认后使用 confirm:true 调用 bsky_delete。',
      ...EN_CMD
    }

    const ja = {
      handle: 'ハンドル',
      passwordLabel: 'アプリパスワード',
      stateSaved: '保存済み',
      stateNeeded: '必要',
      stateChecking: '確認中',
      stateUnknown: '確認不可',
      accountTitle: 'アカウント接続',
      handleHint: '@ は付けず、alice.bsky.social のように入力してください。',
      handleRequired: 'ハンドルを入力してください。',
      requiredMark: '必須',
      passwordHint: 'アカウントのパスワードではなく、Bluesky の設定で作成したアプリパスワードです。',
      link: 'アプリパスワードを作成',
      passwordPlaceholder: 'xxxx-xxxx-xxxx-xxxx',
      savePassword: 'アプリパスワードを保存',
      replacePassword: '変更',
      removePassword: '削除',
      removeConfirm: '保存したアプリパスワードを削除しますか？',
      removeConfirmAction: '削除',
      cancel: 'キャンセル',
      passwordRequired: 'アプリパスワードを入力してください。',
      passwordSaved: 'アプリパスワードを保存しました。すぐ反映されます。',
      passwordFailed: 'アプリパスワードを保存できませんでした。',
      cleared: 'アプリパスワードを削除しました。',
      clearFailed: 'アプリパスワードを削除できませんでした。',
      settingsUnavailable: 'DSH 設定を読み込めませんでした。プラグインを再度有効にしてください。',
      credentialsUnavailable: '資格情報ストアが見つからないため、アプリパスワードを保存できません。',
      readOnly: 'この設定は読み取り専用のため保存できません。',
      postingTitle: '投稿の既定値',
      lang: '投稿の言語',
      langHint: 'DSH 画面の言語ではなく投稿に付く言語タグで、Bluesky が言語判定や翻訳に使います。自動では AI が本文から選び、指定すると固定します。',
      langHint2: '複数の言語が保存されています。ここで保存すると選んだ 1 つだけが残ります。',
      langAuto: '自動（AI が本文に合わせて選択）',
      langCustom: '{lang}（保存済み）',
      advanced: '詳細設定',
      pds: 'PDS URL',
      pdsPlaceholder: '空欄ならハンドルから自動取得',
      pdsHint: '通常は空欄のままにしてください。カスタム PDS 用です。',
      save: '保存',
      saving: '保存中…',
      saveScope: 'ハンドル · 投稿言語 · PDS',
      settingsSaved: '保存しました。ハンドル・PDS・言語は DSH の再起動後に反映されます。',
      settingsFailed: '保存できませんでした。',
      limitsTitle: '1 回のリクエスト制限',
      limit1: 'タイムライン・通知・検索：1 回あたり最大 100 件（既定 20 件）、カーソルで次ページを取得。',
      limit2: 'スレッド：返信の深さ 10 段階、親投稿 10 件まで。',
      limit3: '投稿：300 グラフェム / 3,000 バイト、言語タグ 3 つ、自己ラベル 10 個まで。',
      limit4: '画像：最大 10 枚（5 枚以上はギャラリー）、1 枚 2,000,000 バイトまで、ALT テキスト任意。',
      limit5: '連続投稿：1 回に最大 10 件。削除：1 回 1 件。',
      limit6: 'アカウント上限：ログイン 30 回/5 分・300 回/日、書き込み 5,000 点/時・35,000 点/日（投稿 1 件 3 点）、HTTP 3,000 回/5 分/IP。',
      limit7: '429：自動再試行はせず、待機時間を返します。',
      'command.name': 'Bluesky',
      'command.detail': '検索 · タイムライン · 通知 · プロフィール · スレッド · 投稿 · 削除',
      'command.prefix': 'bluesky:',
      'command.searchAuto': '検索 · 自動',
      'command.searchAutoDetail': '韓国語クエリなら韓国語のみ、それ以外は全言語',
      'command.searchKo': '検索 · 韓国語のみ',
      'command.searchKoDetail': '韓国語の投稿のみを検索します',
      'command.searchAny': '検索 · 全言語',
      'command.searchAnyDetail': '言語フィルターなしで検索します',
      'command.searchHint': '検索キーワードを入力',
      'command.timeline': 'タイムライン',
      'command.timelineDetail': 'ホームタイムラインを読みます',
      'command.timelineHint': 'Enter で実行',
      'command.notifications': '通知',
      'command.notificationsDetail': '通知と未読数を読み込みます',
      'command.notificationsHint': 'Enter で実行',
      'command.profile': 'プロフィール',
      'command.profileDetail': '自分または指定アカウントのプロフィールを表示',
      'command.profileHint': '@ハンドル（省略可）',
      'command.thread': 'スレッド',
      'command.threadDetail': '投稿 URI の返信スレッドを読みます',
      'command.threadHint': '投稿 URI (at://…) を入力',
      'command.post': '投稿',
      'command.postDetail': 'プレビューを確認してから公開します',
      'command.postHint': '本文を入力（プレビュー後に公開）',
      'command.delete': '削除',
      'command.deleteDetail': '自分の投稿をプレビュー確認後に削除します',
      'command.deleteHint': '投稿 URI (at://…) を入力',
      'command.help': 'ヘルプ',
      'command.helpDetail': 'コマンドの使い方を表示します',
      'command.helpHint': 'Enter で実行',
      'command.sectionSearch': 'Bluesky · 検索',
      'command.sectionRead': 'Bluesky · 閲覧',
      'command.sectionWrite': 'Bluesky · 作成',
      'command.sectionHelp': 'Bluesky · ヘルプ',
      'command.hint': '検索 · タイムライン · 通知 · プロフィール · スレッド · 投稿 · 削除',
      'command.needQuery': '検索語を入力してください。',
      'command.needUri': '投稿 URI (at://…) を入力してください。',
      'command.needText': '投稿本文を入力してください。',
      'command.needAction': 'search・timeline・notifications・profile・thread・post・delete のいずれかを選んでください。',
      'command.attachments': 'このコマンドにはファイルを添付できません。',
      'command.sendFailed': 'コマンドを送信できませんでした: {message}',
      'command.helpPrompt': 'Bluesky コマンドの使い方を説明してください: /bluesky search [auto|ko|any] <検索語>, timeline, notifications, profile, thread, post, delete。',
      'command.promptSearch': 'Bluesky で {query} を検索してください。bsky_search を使い、languageMode は "{mode}" にしてください。',
      'command.promptTimeline': 'bsky_timeline で Bluesky のホームタイムラインを読んでください。',
      'command.promptNotifications': 'bsky_notifications で Bluesky の通知を読んでください。',
      'command.promptProfileSelf': 'bsky_profile で私の Bluesky プロフィールを読んでください。',
      'command.promptProfileActor': 'bsky_profile で Bluesky プロフィール {actor} を読んでください。',
      'command.promptThread': 'bsky_thread で Bluesky 投稿 {uri} の返信を読んでください。',
      'command.promptPost': 'Bluesky に次の投稿を公開する前にプレビューのみ表示してください。まだ公開せず、確認後に dryRun:false と confirm:true で bsky_post を呼び出してください。本文: {text}',
      'command.promptDelete': 'Bluesky 投稿 {uri} を削除する前にプレビューのみ表示してください。確認後に confirm:true で bsky_delete を呼び出してください。',
      ...EN_CMD
    }

    const es = {
      ...en,
      handle: 'Usuario',
      passwordLabel: 'Contraseña de aplicación',
      stateSaved: 'guardado',
      stateNeeded: 'necesario',
      stateChecking: 'comprobando',
      stateUnknown: 'no disponible',
      accountTitle: 'Conectar cuenta',
      handleHint: 'Sin la @ — introdúcelo como alice.bsky.social.',
      handleRequired: 'Introduce un usuario.',
      requiredMark: 'obligatorio',
      passwordHint: 'Es una contraseña de aplicación creada en los ajustes de Bluesky, no la contraseña de tu cuenta.',
      link: 'Crear contraseña de aplicación',
      savePassword: 'Guardar contraseña',
      replacePassword: 'Cambiar',
      removePassword: 'Eliminar',
      removeConfirm: '¿Eliminar la contraseña de aplicación guardada?',
      removeConfirmAction: 'Eliminar',
      cancel: 'Cancelar',
      passwordRequired: 'Introduce una contraseña de aplicación.',
      passwordSaved: 'Contraseña guardada. Se aplica al instante.',
      passwordFailed: 'No se pudo guardar la contraseña.',
      cleared: 'Contraseña eliminada.',
      clearFailed: 'No se pudo eliminar la contraseña.',
      settingsUnavailable: 'No se pudieron leer los ajustes de DSH. Vuelve a activar el complemento.',
      credentialsUnavailable: 'El almacén de credenciales no está disponible.',
      readOnly: 'Estos ajustes son de solo lectura aquí.',
      postingTitle: 'Valores predeterminados al publicar',
      lang: 'Idioma de publicación',
      langHint: 'Etiqueta de idioma añadida a cada publicación, no el idioma de la interfaz de DSH. En Automático la IA lo elige según el texto.',
      langHint2: 'Hay varios idiomas guardados. Al guardar aquí se conservará solo el elegido.',
      langAuto: 'Automático (la IA elige según el texto)',
      langCustom: '{lang} (guardado)',
      advanced: 'Avanzado',
      pds: 'URL del PDS',
      pdsPlaceholder: 'Vacío: resolver desde el usuario',
      pdsHint: 'Déjalo vacío normalmente; solo para PDS personalizados.',
      save: 'Guardar',
      saving: 'Guardando…',
      saveScope: 'usuario, idioma de publicación, PDS',
      settingsSaved: 'Guardado. El usuario, PDS e idioma se aplican al reiniciar DSH.',
      settingsFailed: 'No se pudo guardar.',
      limitsTitle: 'Límites por consulta',
      limit1: 'Cronología, notificaciones y búsqueda: hasta 100 elementos por consulta (20 por defecto), con cursor para la página siguiente.',
      limit2: 'Hilo: profundidad de respuestas hasta 10 y mensajes padre hasta 10.',
      limit3: 'Publicación: 300 grafemas / 3.000 bytes, 3 etiquetas de idioma y 10 autoetiquetas.',
      limit4: 'Imágenes: hasta 10 por publicación (5+ en galería), 2.000.000 bytes cada una, texto alternativo opcional.',
      limit5: 'Hilo nuevo: hasta 10 publicaciones por llamada. Eliminación: una publicación por llamada.',
      limit6: 'Límites de cuenta: inicio de sesión 30 cada 5 min / 300 al día, escrituras 5.000 puntos/h y 35.000/día (3 puntos por post), HTTP 3.000 cada 5 min por IP.',
      limit7: '429: sin reintento automático; la herramienta devuelve el tiempo de espera.',
      'command.detail': 'Buscar, cronología, notificaciones, perfil, hilo, publicar, eliminar',
      'command.searchAuto': 'Buscar · Automático',
      'command.searchKo': 'Buscar · Solo coreano',
      'command.searchAny': 'Buscar · Cualquier idioma',
      'command.searchHint': 'escribe tu búsqueda',
      'command.timeline': 'Cronología',
      'command.timelineDetail': 'Leer la cronología de inicio',
      'command.timelineHint': 'pulsa Enter para ejecutar',
      'command.notifications': 'Notificaciones',
      'command.notificationsDetail': 'Leer notificaciones y no leídas',
      'command.notificationsHint': 'pulsa Enter para ejecutar',
      'command.profile': 'Perfil',
      'command.profileDetail': 'Leer tu perfil o una cuenta concreta',
      'command.profileHint': '@usuario (opcional)',
      'command.thread': 'Hilo',
      'command.threadDetail': 'Leer respuestas de una entrada',
      'command.threadHint': 'escribe el URI (at://…)',
      'command.post': 'Publicar',
      'command.postDetail': 'Previsualizar antes y publicar tras confirmar',
      'command.postHint': 'escribe el texto (previsualiza primero)',
      'command.delete': 'Eliminar',
      'command.deleteDetail': 'Previsualizar una entrada tuya y eliminarla',
      'command.deleteHint': 'escribe el URI (at://…)',
      'command.help': 'Ayuda',
      'command.helpDetail': 'Mostrar el uso del comando',
      'command.helpHint': 'pulsa Enter para ejecutar',
      'command.sectionSearch': 'Bluesky · Buscar',
      'command.sectionRead': 'Bluesky · Leer',
      'command.sectionWrite': 'Bluesky · Escribir',
      'command.sectionHelp': 'Bluesky · Ayuda',
      'command.hint': 'buscar, cronología, notificaciones, perfil, hilo, publicar, eliminar',
      'command.needQuery': 'Escribe un texto de búsqueda.',
      'command.needUri': 'Introduce el URI de una entrada (at://…).',
      'command.needText': 'Introduce el texto de la publicación.',
      'command.attachments': 'Este comando no admite archivos adjuntos.',
      'command.sendFailed': 'No se pudo enviar el comando: {message}',
      'command.helpPrompt': 'Explica los comandos de Bluesky: /bluesky search [auto|ko|any] <consulta>, timeline, notifications, profile, thread, post, delete.',
      'command.promptSearch': 'Busca {query} en Bluesky usando bsky_search con languageMode en "{mode}".',
      'command.promptTimeline': 'Lee mi cronología de inicio en Bluesky usando bsky_timeline.',
      'command.promptNotifications': 'Lee mis notificaciones de Bluesky usando bsky_notifications.',
      'command.promptProfileSelf': 'Lee mi perfil de Bluesky usando bsky_profile.',
      'command.promptProfileActor': 'Lee el perfil de Bluesky {actor} usando bsky_profile.',
      'command.promptThread': 'Lee las respuestas de la publicación de Bluesky {uri} usando bsky_thread.',
      'command.promptPost': 'Muestra solo una vista previa antes de publicar en Bluesky. No publiques todavía; cuando confirme, llama a bsky_post con dryRun:false y confirm:true. Texto: {text}',
      'command.promptDelete': 'Muestra solo una vista previa antes de eliminar la publicación de Bluesky {uri}. Cuando confirme, llama a bsky_delete con confirm:true.'
    }

    const fr = {
      ...en,
      handle: 'Identifiant',
      passwordLabel: 'Mot de passe d’application',
      stateSaved: 'enregistré',
      stateNeeded: 'requis',
      stateChecking: 'vérification',
      stateUnknown: 'indisponible',
      accountTitle: 'Connecter le compte',
      handleHint: 'Sans le @ — par exemple alice.bsky.social.',
      handleRequired: 'Saisissez un identifiant.',
      requiredMark: 'requis',
      passwordHint: 'Mot de passe d’application créé dans les paramètres Bluesky, pas le mot de passe principal.',
      link: 'Créer un mot de passe d’application',
      savePassword: 'Enregistrer',
      replacePassword: 'Remplacer',
      removePassword: 'Supprimer',
      removeConfirm: 'Supprimer le mot de passe enregistré ?',
      removeConfirmAction: 'Supprimer',
      cancel: 'Annuler',
      passwordRequired: 'Saisissez un mot de passe d’application.',
      passwordSaved: 'Mot de passe enregistré. Effet immédiat.',
      passwordFailed: 'Impossible d’enregistrer le mot de passe.',
      cleared: 'Mot de passe supprimé.',
      clearFailed: 'Impossible de supprimer le mot de passe.',
      settingsUnavailable: 'Impossible de lire les paramètres DSH. Réactivez le plugin.',
      credentialsUnavailable: 'Le coffre d’identifiants est indisponible.',
      readOnly: 'Ces paramètres sont en lecture seule ici.',
      postingTitle: 'Paramètres de publication',
      lang: 'Langue des publications',
      langHint: 'Balise de langue ajoutée aux publications, indépendante de la langue de DSH.',
      langHint2: 'Plusieurs langues sont enregistrées. Seule celle choisie sera conservée.',
      langAuto: 'Auto (choisie par l’IA selon le texte)',
      langCustom: '{lang} (enregistré)',
      advanced: 'Avancé',
      pds: 'URL du PDS',
      pdsPlaceholder: 'Vide : résolu depuis l’identifiant',
      pdsHint: 'Laissez vide dans la plupart des cas.',
      save: 'Enregistrer',
      saving: 'Enregistrement…',
      saveScope: 'identifiant, langue, PDS',
      settingsSaved: 'Enregistré. Identifiant, PDS et langue s’appliquent après redémarrage de DSH.',
      settingsFailed: 'Échec de l’enregistrement.',
      limitsTitle: 'Limites par requête',
      limit1: 'Fil, notifications et recherche : jusqu’à 100 éléments par requête (20 par défaut), avec curseur.',
      limit2: 'Discussion : profondeur de réponses jusqu’à 10 et messages parents jusqu’à 10.',
      limit3: 'Publication : 300 graphèmes / 3 000 octets, 3 balises de langue et 10 auto-étiquettes.',
      limit4: 'Images : jusqu’à 10 par publication (galerie dès 5), 2 000 000 octets chacune, texte alternatif facultatif.',
      limit5: 'Fil publié : jusqu’à 10 posts par appel. Suppression : un post par appel.',
      limit6: 'Limites du compte : connexion 30 / 5 min et 300 / jour, écritures 5 000 pts/h et 35 000 pts/jour (3 pts par post), HTTP 3 000 / 5 min par IP.',
      limit7: '429 : aucune réessai automatique ; l’outil indique le délai d’attente.',
      'command.detail': 'Rechercher, fil, notifications, profil, discussion, publier, supprimer',
      'command.searchAuto': 'Rechercher · Auto',
      'command.searchKo': 'Rechercher · Coréen uniquement',
      'command.searchAny': 'Rechercher · Toutes langues',
      'command.searchHint': 'saisir la recherche',
      'command.timeline': 'Fil d’accueil',
      'command.timelineDetail': 'Lire le fil d’accueil',
      'command.timelineHint': 'Entrée pour exécuter',
      'command.notifications': 'Notifications',
      'command.notificationsDetail': 'Lire les notifications et le nombre non lu',
      'command.notificationsHint': 'Entrée pour exécuter',
      'command.profile': 'Profil',
      'command.profileDetail': 'Lire votre profil ou celui d’un compte',
      'command.profileHint': '@identifiant (facultatif)',
      'command.thread': 'Fil de discussion',
      'command.threadDetail': 'Lire les réponses à un post',
      'command.threadHint': 'saisir l’URI (at://…)',
      'command.post': 'Publier',
      'command.postDetail': 'Prévisualiser puis publier après confirmation',
      'command.postHint': 'saisir le texte (aperçu d’abord)',
      'command.delete': 'Supprimer',
      'command.deleteDetail': 'Prévisualiser l’un de vos posts puis le supprimer',
      'command.deleteHint': 'saisir l’URI (at://…)',
      'command.help': 'Aide',
      'command.helpDetail': 'Afficher l’aide de la commande',
      'command.helpHint': 'Entrée pour exécuter',
      'command.sectionSearch': 'Bluesky · Recherche',
      'command.sectionRead': 'Bluesky · Lecture',
      'command.sectionWrite': 'Bluesky · Écriture',
      'command.sectionHelp': 'Bluesky · Aide',
      'command.hint': 'rechercher, fil, notifications, profil, discussion, publier, supprimer',
      'command.needQuery': 'Saisissez un terme de recherche.',
      'command.needUri': 'Saisissez l’URI du post (at://…).',
      'command.needText': 'Saisissez le texte à publier.',
      'command.attachments': 'Cette commande n’accepte pas de pièces jointes.',
      'command.sendFailed': 'Échec de l’envoi : {message}',
      'command.helpPrompt': 'Explique les commandes Bluesky : /bluesky search [auto|ko|any] <requête>, timeline, notifications, profile, thread, post, delete.',
      'command.promptSearch': 'Recherche {query} sur Bluesky avec bsky_search et languageMode défini sur "{mode}".',
      'command.promptTimeline': 'Lis mon fil d’accueil Bluesky avec bsky_timeline.',
      'command.promptNotifications': 'Lis mes notifications Bluesky avec bsky_notifications.',
      'command.promptProfileSelf': 'Lis mon profil Bluesky avec bsky_profile.',
      'command.promptProfileActor': 'Lis le profil Bluesky {actor} avec bsky_profile.',
      'command.promptThread': 'Lis les réponses du post Bluesky {uri} avec bsky_thread.',
      'command.promptPost': 'Affiche uniquement un aperçu avant de publier sur Bluesky. Ne publie pas encore ; après ma confirmation, appelle bsky_post avec dryRun:false et confirm:true. Texte : {text}',
      'command.promptDelete': 'Affiche uniquement un aperçu avant de supprimer le post Bluesky {uri}. Après ma confirmation, appelle bsky_delete avec confirm:true.'
    }

    const de = {
      ...en,
      handle: 'Handle',
      passwordLabel: 'App-Passwort',
      stateSaved: 'gespeichert',
      stateNeeded: 'erforderlich',
      stateChecking: 'prüfe',
      stateUnknown: 'nicht verfügbar',
      accountTitle: 'Konto verbinden',
      handleHint: 'Ohne @ — z. B. alice.bsky.social.',
      handleRequired: 'Handle eingeben.',
      requiredMark: 'erforderlich',
      passwordHint: 'Ein in den Bluesky-Einstellungen erstelltes App-Passwort, nicht dein Kontopasswort.',
      link: 'App-Passwort erstellen',
      savePassword: 'App-Passwort speichern',
      replacePassword: 'Ersetzen',
      removePassword: 'Entfernen',
      removeConfirm: 'Gespeichertes App-Passwort entfernen?',
      removeConfirmAction: 'Entfernen',
      cancel: 'Abbrechen',
      passwordRequired: 'App-Passwort eingeben.',
      passwordSaved: 'App-Passwort gespeichert. Gilt sofort.',
      passwordFailed: 'App-Passwort konnte nicht gespeichert werden.',
      cleared: 'App-Passwort entfernt.',
      clearFailed: 'App-Passwort konnte nicht entfernt werden.',
      settingsUnavailable: 'DSH-Einstellungen konnten nicht gelesen werden.',
      credentialsUnavailable: 'Anmeldespeicher ist nicht verfügbar.',
      readOnly: 'Diese Einstellungen sind hier schreibgeschützt.',
      postingTitle: 'Beitrags-Standard',
      lang: 'Beitragssprache',
      langHint: 'Sprach-Tag für Beiträge, unabhängig von der DSH-Oberfläche.',
      langHint2: 'Mehrere Sprachen gespeichert. Hier bleibt nur die gewählte erhalten.',
      langAuto: 'Auto (KI wählt anhand des Textes)',
      langCustom: '{lang} (gespeichert)',
      advanced: 'Erweitert',
      pds: 'PDS-URL',
      pdsPlaceholder: 'Leer: aus Handle ermitteln',
      pdsHint: 'Meist leer lassen; nur für eigene PDS.',
      save: 'Speichern',
      saving: 'Speichere…',
      saveScope: 'Handle, Beitragssprache, PDS',
      settingsSaved: 'Gespeichert. Handle, PDS und Sprache gelten nach Neustart von DSH.',
      settingsFailed: 'Speichern fehlgeschlagen.',
      limitsTitle: 'Limits pro Abruf',
      limit1: 'Timeline, Benachrichtigungen und Suche: bis zu 100 Einträge pro Abruf (Standard 20), mit Cursor.',
      limit2: 'Thread: Antworttiefe bis 10, übergeordnete Beiträge bis 10.',
      limit3: 'Beitrag: 300 Grapheme / 3.000 Bytes, 3 Sprach-Tags, 10 eigene Labels.',
      limit4: 'Bilder: bis zu 10 pro Beitrag (ab 5 als Galerie), je 2.000.000 Bytes, Alt-Text optional.',
      limit5: 'Thread-Erstellung: bis zu 10 Beiträge pro Aufruf. Löschen: ein Beitrag pro Aufruf.',
      limit6: 'Kontolimits: Login 30 pro 5 Min / 300 pro Tag, Schreiben 5.000 Punkte/Std. / 35.000/Tag (3 Punkte pro Post), HTTP 3.000 pro 5 Min pro IP.',
      limit7: '429: kein automatischer Neuversuch; das Tool gibt die Wartezeit zurück.',
      'command.detail': 'Suche, Timeline, Benachrichtigungen, Profil, Thread, Posten, Löschen',
      'command.searchAuto': 'Suche · Auto',
      'command.searchKo': 'Suche · Nur Koreanisch',
      'command.searchAny': 'Suche · Alle Sprachen',
      'command.searchHint': 'Suchbegriff eingeben',
      'command.timeline': 'Timeline',
      'command.timelineDetail': 'Startseiten-Timeline lesen',
      'command.timelineHint': 'Enter zum Ausführen',
      'command.notifications': 'Benachrichtigungen',
      'command.notificationsDetail': 'Benachrichtigungen und Ungelesene lesen',
      'command.notificationsHint': 'Enter zum Ausführen',
      'command.profile': 'Profil',
      'command.profileDetail': 'Eigenes Profil oder Konto lesen',
      'command.profileHint': '@Handle (optional)',
      'command.thread': 'Thread',
      'command.threadDetail': 'Antworten zu einer Post-URI lesen',
      'command.threadHint': 'Post-URI eingeben (at://…)',
      'command.post': 'Posten',
      'command.postDetail': 'Erst Vorschau zeigen, nach Bestätigung senden',
      'command.postHint': 'Beitragstext eingeben (erst Vorschau)',
      'command.delete': 'Löschen',
      'command.deleteDetail': 'Eigenen Beitrag als Vorschau prüfen und löschen',
      'command.deleteHint': 'Post-URI eingeben (at://…)',
      'command.help': 'Hilfe',
      'command.helpDetail': 'Befehlsübersicht anzeigen',
      'command.helpHint': 'Enter zum Ausführen',
      'command.sectionSearch': 'Bluesky · Suche',
      'command.sectionRead': 'Bluesky · Lesen',
      'command.sectionWrite': 'Bluesky · Schreiben',
      'command.sectionHelp': 'Bluesky · Hilfe',
      'command.hint': 'Suche, Timeline, Benachrichtigungen, Profil, Thread, Posten, Löschen',
      'command.needQuery': 'Suchbegriff eingeben.',
      'command.needUri': 'Post-URI (at://…) eingeben.',
      'command.needText': 'Beitragstext eingeben.',
      'command.attachments': 'Dieser Befehl unterstützt keine Anhänge.',
      'command.sendFailed': 'Befehl konnte nicht gesendet werden: {message}',
      'command.helpPrompt': 'Erkläre die Bluesky-Befehle: /bluesky search [auto|ko|any] <Abfrage>, timeline, notifications, profile, thread, post, delete.',
      'command.promptSearch': 'Suche auf Bluesky nach {query} mit bsky_search und languageMode "{mode}".',
      'command.promptTimeline': 'Lies meine Bluesky-Startseiten-Timeline mit bsky_timeline.',
      'command.promptNotifications': 'Lies meine Bluesky-Benachrichtigungen mit bsky_notifications.',
      'command.promptProfileSelf': 'Lies mein Bluesky-Profil mit bsky_profile.',
      'command.promptProfileActor': 'Lies das Bluesky-Profil {actor} mit bsky_profile.',
      'command.promptThread': 'Lies die Antworten zum Bluesky-Beitrag {uri} mit bsky_thread.',
      'command.promptPost': 'Zeige vor dem Veröffentlichen auf Bluesky nur eine Vorschau. Noch nicht posten; nach meiner Bestätigung bsky_post mit dryRun:false und confirm:true aufrufen. Text: {text}',
      'command.promptDelete': 'Zeige vor dem Löschen des Bluesky-Beitrags {uri} nur eine Vorschau. Nach meiner Bestätigung bsky_delete mit confirm:true aufrufen.'
    }

    const ru = {
      ...en,
      handle: 'Хендл',
      passwordLabel: 'Пароль приложения',
      stateSaved: 'сохранён',
      stateNeeded: 'нужен',
      stateChecking: 'проверка',
      stateUnknown: 'недоступно',
      accountTitle: 'Подключить аккаунт',
      handleHint: 'Без @ — например, alice.bsky.social.',
      handleRequired: 'Введите хендл.',
      requiredMark: 'обязательно',
      passwordHint: 'Пароль приложения из настроек Bluesky, а не основной пароль.',
      link: 'Создать пароль приложения',
      savePassword: 'Сохранить пароль',
      replacePassword: 'Заменить',
      removePassword: 'Удалить',
      removeConfirm: 'Удалить сохранённый пароль приложения?',
      removeConfirmAction: 'Удалить',
      cancel: 'Отмена',
      passwordRequired: 'Введите пароль приложения.',
      passwordSaved: 'Пароль сохранён и действует сразу.',
      passwordFailed: 'Не удалось сохранить пароль.',
      cleared: 'Пароль удалён.',
      clearFailed: 'Не удалось удалить пароль.',
      settingsUnavailable: 'Не удалось прочитать настройки DSH.',
      credentialsUnavailable: 'Хранилище учётных данных недоступно.',
      readOnly: 'Эти настройки здесь только для чтения.',
      postingTitle: 'Настройки публикации',
      lang: 'Язык постов',
      langHint: 'Тег языка для постов, независимо от языка интерфейса DSH.',
      langHint2: 'Сохранено несколько языков. Останется только выбранный здесь.',
      langAuto: 'Авто (ИИ подбирает по тексту)',
      langCustom: '{lang} (сохранено)',
      advanced: 'Дополнительно',
      pds: 'URL PDS',
      pdsPlaceholder: 'Пусто: определить по хендлу',
      pdsHint: 'Обычно оставляйте пустым.',
      save: 'Сохранить',
      saving: 'Сохранение…',
      saveScope: 'хендл, язык постов, PDS',
      settingsSaved: 'Сохранено. Хендл, PDS и язык применятся после перезапуска DSH.',
      settingsFailed: 'Не удалось сохранить.',
      limitsTitle: 'Ограничения на запрос',
      limit1: 'Лента, уведомления и поиск: до 100 записей за запрос (по умолчанию 20), с курсором для следующей страницы.',
      limit2: 'Ветка: глубина ответов до 10, родительских постов до 10.',
      limit3: 'Пост: 300 графем / 3 000 байт, 3 языковых тега, 10 собственных меток.',
      limit4: 'Изображения: до 10 на пост (от 5 — галерея), до 2 000 000 байт каждое, alt-текст по желанию.',
      limit5: 'Тред: до 10 постов за вызов. Удаление: один пост за вызов.',
      limit6: 'Лимиты аккаунта: вход 30 за 5 мин / 300 в день, запись 5 000 очков/ч / 35 000 в день (3 очка за пост), HTTP 3 000 за 5 мин на IP.',
      limit7: '429: без автоповтора; инструмент возвращает время ожидания.',
      'command.detail': 'Поиск, лента, уведомления, профиль, ветка, пост, удаление',
      'command.searchAuto': 'Поиск · Авто',
      'command.searchKo': 'Поиск · Только корейский',
      'command.searchAny': 'Поиск · Любой язык',
      'command.searchHint': 'введите запрос',
      'command.timeline': 'Лента',
      'command.timelineDetail': 'Прочитать домашнюю ленту',
      'command.timelineHint': 'Enter для запуска',
      'command.notifications': 'Уведомления',
      'command.notificationsDetail': 'Прочитать уведомления и непрочитанные',
      'command.notificationsHint': 'Enter для запуска',
      'command.profile': 'Профиль',
      'command.profileDetail': 'Прочитать свой или указанный профиль',
      'command.profileHint': '@хендл (необязательно)',
      'command.thread': 'Ветка',
      'command.threadDetail': 'Прочитать ответы по URI поста',
      'command.threadHint': 'введите URI поста (at://…)',
      'command.post': 'Написать',
      'command.postDetail': 'Сначала предпросмотр, публикация после подтверждения',
      'command.postHint': 'введите текст (сначала предпросмотр)',
      'command.delete': 'Удалить',
      'command.deleteDetail': 'Предпросмотр и удаление вашего поста',
      'command.deleteHint': 'введите URI поста (at://…)',
      'command.help': 'Справка',
      'command.helpDetail': 'Показать справку по команде',
      'command.helpHint': 'Enter для запуска',
      'command.sectionSearch': 'Bluesky · Поиск',
      'command.sectionRead': 'Bluesky · Чтение',
      'command.sectionWrite': 'Bluesky · Запись',
      'command.sectionHelp': 'Bluesky · Справка',
      'command.hint': 'поиск, лента, уведомления, профиль, ветка, пост, удаление',
      'command.needQuery': 'Введите поисковый запрос.',
      'command.needUri': 'Введите URI поста (at://…).',
      'command.needText': 'Введите текст поста.',
      'command.attachments': 'Эта команда не поддерживает вложения.',
      'command.sendFailed': 'Не удалось отправить команду: {message}',
      'command.helpPrompt': 'Объясни команды Bluesky: /bluesky search [auto|ko|any] <запрос>, timeline, notifications, profile, thread, post, delete.',
      'command.promptSearch': 'Найди в Bluesky {query} с помощью bsky_search и languageMode "{mode}".',
      'command.promptTimeline': 'Прочитай мою домашнюю ленту Bluesky с помощью bsky_timeline.',
      'command.promptNotifications': 'Прочитай мои уведомления Bluesky с помощью bsky_notifications.',
      'command.promptProfileSelf': 'Прочитай мой профиль Bluesky с помощью bsky_profile.',
      'command.promptProfileActor': 'Прочитай профиль Bluesky {actor} с помощью bsky_profile.',
      'command.promptThread': 'Прочитай ответы на пост Bluesky {uri} с помощью bsky_thread.',
      'command.promptPost': 'Покажи только предпросмотр перед публикацией в Bluesky. Пока не публикуй; после моего подтверждения вызови bsky_post с dryRun:false и confirm:true. Текст: {text}',
      'command.promptDelete': 'Покажи только предпросмотр перед удалением поста Bluesky {uri}. После моего подтверждения вызови bsky_delete с confirm:true.'
    }

    const pt = {
      ...en,
      handle: 'Usuário',
      passwordLabel: 'Senha de app',
      stateSaved: 'salvo',
      stateNeeded: 'necessário',
      stateChecking: 'verificando',
      stateUnknown: 'indisponível',
      accountTitle: 'Conectar conta',
      handleHint: 'Sem o @ — ex.: alice.bsky.social.',
      handleRequired: 'Digite um usuário.',
      requiredMark: 'obrigatório',
      passwordHint: 'Senha de aplicativo criada nas configurações do Bluesky, não a senha da conta.',
      link: 'Criar senha de aplicativo',
      savePassword: 'Salvar senha',
      replacePassword: 'Substituir',
      removePassword: 'Remover',
      removeConfirm: 'Remover a senha de app salva?',
      removeConfirmAction: 'Remover',
      cancel: 'Cancelar',
      passwordRequired: 'Digite a senha de app.',
      passwordSaved: 'Senha salva. Aplica imediatamente.',
      passwordFailed: 'Não foi possível salvar a senha.',
      cleared: 'Senha removida.',
      clearFailed: 'Não foi possível remover a senha.',
      settingsUnavailable: 'Não foi possível ler as configurações do DSH.',
      credentialsUnavailable: 'O cofre de credenciais não está disponível.',
      readOnly: 'Estas configurações são somente leitura aqui.',
      postingTitle: 'Padrões de publicação',
      lang: 'Idioma do post',
      langHint: 'Tag de idioma enviada nos posts, independente do idioma da interface do DSH.',
      langHint2: 'Mais de um idioma salvo. Ao salvar aqui, só o escolhido permanece.',
      langAuto: 'Automático (a IA escolhe pelo texto)',
      langCustom: '{lang} (salvo)',
      advanced: 'Avançado',
      pds: 'URL do PDS',
      pdsPlaceholder: 'Vazio: obter pelo usuário',
      pdsHint: 'Deixe vazio na maioria dos casos.',
      save: 'Salvar',
      saving: 'Salvando…',
      saveScope: 'usuário, idioma do post, PDS',
      settingsSaved: 'Salvo. Usuário, PDS e idioma valem após reiniciar o DSH.',
      settingsFailed: 'Não foi possível salvar.',
      limitsTitle: 'Limites por solicitação',
      limit1: 'Linha do tempo, notificações e busca: até 100 itens por consulta (padrão 20), com cursor para próxima página.',
      limit2: 'Tópico: profundidade de respostas até 10 e posts anteriores até 10.',
      limit3: 'Post: 300 grafemas / 3.000 bytes, 3 tags de idioma e 10 autorrótulos.',
      limit4: 'Imagens: até 10 por post (galeria a partir de 5), 2.000.000 bytes cada, texto alternativo opcional.',
      limit5: 'Sequência: até 10 posts por chamada. Exclusão: um post por chamada.',
      limit6: 'Limites da conta: login 30 por 5 min / 300 por dia, escritas 5.000 pts/h / 35.000/dia (3 pts por post), HTTP 3.000 por 5 min por IP.',
      limit7: '429: sem repetição automática; a ferramenta informa o tempo de espera.',
      'command.detail': 'Busca, linha do tempo, notificações, perfil, tópico, postar, excluir',
      'command.searchAuto': 'Buscar · Automático',
      'command.searchKo': 'Buscar · Só coreano',
      'command.searchAny': 'Buscar · Qualquer idioma',
      'command.searchHint': 'digite a busca',
      'command.timeline': 'Linha do tempo',
      'command.timelineDetail': 'Ler a linha do tempo inicial',
      'command.timelineHint': 'Enter para executar',
      'command.notifications': 'Notificações',
      'command.notificationsDetail': 'Ler notificações e não lidas',
      'command.notificationsHint': 'Enter para executar',
      'command.profile': 'Perfil',
      'command.profileDetail': 'Ler seu perfil ou o de outra conta',
      'command.profileHint': '@usuário (opcional)',
      'command.thread': 'Tópico',
      'command.threadDetail': 'Ler respostas de um post',
      'command.threadHint': 'digite o URI (at://…)',
      'command.post': 'Postar',
      'command.postDetail': 'Pré-visualizar antes e publicar após confirmar',
      'command.postHint': 'digite o texto (pré-visualiza antes)',
      'command.delete': 'Excluir',
      'command.deleteDetail': 'Pré-visualizar seu post e excluir',
      'command.deleteHint': 'digite o URI (at://…)',
      'command.help': 'Ajuda',
      'command.helpDetail': 'Mostrar uso do comando',
      'command.helpHint': 'Enter para executar',
      'command.sectionSearch': 'Bluesky · Busca',
      'command.sectionRead': 'Bluesky · Leitura',
      'command.sectionWrite': 'Bluesky · Escrita',
      'command.sectionHelp': 'Bluesky · Ajuda',
      'command.hint': 'buscar, linha do tempo, notificações, perfil, tópico, postar, excluir',
      'command.needQuery': 'Digite um termo de busca.',
      'command.needUri': 'Digite o URI do post (at://…).',
      'command.needText': 'Digite o texto do post.',
      'command.attachments': 'Este comando não aceita anexos.',
      'command.sendFailed': 'Não foi possível enviar o comando: {message}',
      'command.helpPrompt': 'Explique os comandos do Bluesky: /bluesky search [auto|ko|any] <consulta>, timeline, notifications, profile, thread, post, delete.',
      'command.promptSearch': 'Pesquise {query} no Bluesky usando bsky_search com languageMode "{mode}".',
      'command.promptTimeline': 'Leia minha linha do tempo inicial do Bluesky usando bsky_timeline.',
      'command.promptNotifications': 'Leia minhas notificações do Bluesky usando bsky_notifications.',
      'command.promptProfileSelf': 'Leia meu perfil do Bluesky usando bsky_profile.',
      'command.promptProfileActor': 'Leia o perfil do Bluesky {actor} usando bsky_profile.',
      'command.promptThread': 'Leia as respostas do post do Bluesky {uri} usando bsky_thread.',
      'command.promptPost': 'Mostre apenas uma pré-visualização antes de publicar no Bluesky. Não publique ainda; após confirmar, chame bsky_post com dryRun:false e confirm:true. Texto: {text}',
      'command.promptDelete': 'Mostre apenas uma pré-visualização antes de excluir o post do Bluesky {uri}. Após confirmar, chame bsky_delete com confirm:true.'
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
        { id: 'search-auto', name: 'search-auto', action: 'search', mode: 'auto', label: t('command.searchAuto'), description: t('command.searchAutoDetail'), hint: t('command.searchHint'), section: t('command.sectionSearch'), insert: t('command.insertSearchAuto') },
        { id: 'search-ko', name: 'search-ko', action: 'search', mode: 'ko', label: t('command.searchKo'), description: t('command.searchKoDetail'), hint: t('command.searchHint'), section: t('command.sectionSearch'), insert: t('command.insertSearchKo') },
        { id: 'search-any', name: 'search-any', action: 'search', mode: 'any', label: t('command.searchAny'), description: t('command.searchAnyDetail'), hint: t('command.searchHint'), section: t('command.sectionSearch'), insert: t('command.insertSearchAny') },
        { id: 'timeline', name: 'timeline', action: 'timeline', label: t('command.timeline'), description: t('command.timelineDetail'), hint: t('command.timelineHint'), section: t('command.sectionRead'), insert: t('command.insertTimeline') },
        { id: 'notifications', name: 'notifications', action: 'notifications', label: t('command.notifications'), description: t('command.notificationsDetail'), hint: t('command.notificationsHint'), section: t('command.sectionRead'), insert: t('command.insertNotifications') },
        { id: 'profile', name: 'profile', action: 'profile', label: t('command.profile'), description: t('command.profileDetail'), hint: t('command.profileHint'), section: t('command.sectionRead'), insert: t('command.insertProfile') },
        { id: 'thread', name: 'thread', action: 'thread', label: t('command.thread'), description: t('command.threadDetail'), hint: t('command.threadHint'), section: t('command.sectionRead'), insert: t('command.insertThread') },
        { id: 'post', name: 'post', action: 'post', label: t('command.post'), description: t('command.postDetail'), hint: t('command.postHint'), section: t('command.sectionWrite'), insert: t('command.insertPost') },
        { id: 'delete', name: 'delete', action: 'delete', label: t('command.delete'), description: t('command.deleteDetail'), hint: t('command.deleteHint'), section: t('command.sectionWrite'), insert: t('command.insertDelete') },
        { id: 'help', name: 'help', action: 'help', label: t('command.help'), description: t('command.helpDetail'), hint: t('command.helpHint'), section: t('command.sectionHelp'), insert: t('command.insertHelp') }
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
      const msg = (key, vars = {}) => {
        const raw = t(key)
        const resolved = raw === key ? (en[key] ?? key) : raw
        return fill(resolved, vars)
      }
      if (parsed === undefined || parsed.action === null) return { ok: false, error: t('command.needAction') }
      if (parsed.action === 'search') {
        const query = String(parsed.query ?? '').trim()
        if (query === '') return { ok: false, error: t('command.needQuery') }
        return { ok: true, text: msg('command.promptSearch', { query: JSON.stringify(query), mode: parsed.mode }) }
      }
      if (parsed.action === 'timeline') return { ok: true, text: msg('command.promptTimeline') }
      if (parsed.action === 'notifications') return { ok: true, text: msg('command.promptNotifications') }
      if (parsed.action === 'profile') {
        const actor = String(parsed.actor ?? '').trim()
        return { ok: true, text: actor === '' ? msg('command.promptProfileSelf') : msg('command.promptProfileActor', { actor: JSON.stringify(actor) }) }
      }
      if (parsed.action === 'thread') {
        const uri = String(parsed.uri ?? '').trim()
        if (uri === '') return { ok: false, error: t('command.needUri') }
        return { ok: true, text: msg('command.promptThread', { uri }) }
      }
      if (parsed.action === 'post') {
        const text = String(parsed.text ?? '').trim()
        if (text === '') return { ok: false, error: t('command.needText') }
        return { ok: true, text: msg('command.promptPost', { text }) }
      }
      if (parsed.action === 'delete') {
        const uri = String(parsed.uri ?? '').trim()
        if (uri === '') return { ok: false, error: t('command.needUri') }
        return { ok: true, text: msg('command.promptDelete', { uri }) }
      }
      if (parsed.action === 'help') return { ok: true, text: t('command.helpPrompt') }
      return { ok: false, error: t('command.needAction') }
    }

    function createCommandSource({ t, send }) {
      const cmdWord = t('command.cmdWord')
      const defaultAlias = cmdWord === 'command.cmdWord' ? 'bluesky' : cmdWord
      const cmdName = t('command.name')
      const claimName = cmdName === 'command.name' ? 'Bluesky' : cmdName
      const helpWord = t('command.insertHelp')
      const defaultHelp = helpWord === 'command.insertHelp' ? 'help' : helpWord.trim()
      const claimFor = (session, { alias = defaultAlias, preset = '', fallback = '', token, hint } = {}) => ({
        name: claimName,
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
          const cmdWord = t('command.cmdWord')
          const aliasWord = cmdWord === 'command.cmdWord' ? '블루스카이' : cmdWord
          return {
            claim: claimFor(session, {
              alias: aliasWord,
              preset,
              token: `/${aliasWord} ${row.insert}`,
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
              fallback: split.rest === '' ? defaultHelp : split.rest,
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
    // 공개 저장소와 지금 버전의 릴리스. 버전을 모르면 릴리스 목록으로 간다.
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
      'zh-TW': { title: '開發者', name: '名字', maker: '李榮敏 (이영민)', source: '來源', repository: '儲存庫', releases: '發行版本' },
      es: { title: 'Creador', name: 'Nombre', maker: 'Youngmin Lee (이영민)', source: 'Fuente', repository: 'Repositorio', releases: 'Versiones' },
      fr: { title: 'Auteur', name: 'Nom', maker: 'Youngmin Lee (이영민)', source: 'Source', repository: 'Dépôt', releases: 'Versions' },
      de: { title: 'Ersteller', name: 'Name', maker: 'Youngmin Lee (이영민)', source: 'Quelle', repository: 'Repository', releases: 'Versionen' },
      ru: { title: 'Автор', name: 'Имя', maker: 'Youngmin Lee (이영민)', source: 'Источник', repository: 'Репозиторий', releases: 'Релизы' },
      pt: { title: 'Criador', name: 'Nome', maker: 'Youngmin Lee (이영민)', source: 'Fonte', repository: 'Repositório', releases: 'Versões' }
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
        dictionaries: { ko, en, zh, ja, es, fr, de, ru, pt }
      },
      apply(ctx) {
        showMaker(ctx)
        const t = typeof ctx.locale?.bind === 'function' ? ctx.locale.bind(NS) : (key) => key
        ctx.effect(() => ctx.locale.register(NS, { ko, en, zh, ja, es, fr, de, ru, pt }), 'bluesky: dictionaries')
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
