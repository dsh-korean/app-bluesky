# Bluesky (@dsh-korean/app-bluesky)

DSH에 블루스카이 도구 9개를 더해요. 앱 비밀번호로 한 번 로그인하면 세션을 이어서 쓰고, 홈 타임라인·알림·프로필·스레드·검색을 읽고, 글·답글·인용·이미지를 미리보기 후 게시해요.

블루스카이·DeepSeek 공식 플러그인이 아니에요.

## 설치

저장소를 받아 필요한 패키지를 내려받은 뒤 DSH에 붙여요(`dsh`는 `/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh`에 있어요).

```bash
git clone https://github.com/dsh-korean/app-bluesky.git ~/dsh-app-bluesky
cd ~/dsh-app-bluesky && npm install --omit=dev
dsh plugin --profile desktop add link:$HOME/dsh-app-bluesky
```

그다음 DSH를 완전히 끄고(⌘Q) 다시 켜면 플러그인 화면에 **Bluesky** 카드가 생겨요.

## 준비

1. Bluesky **설정 → 개인정보 및 보안 → 앱 비밀번호**에서 새 앱 비밀번호를 만들어요. 계정 비밀번호는 쓰지 않아요.
2. DSH 플러그인 화면의 **Bluesky** 카드에서 핸들(예: `alice.bsky.social`)과 PDS(비우면 핸들에서 자동으로 찾아요), 게시 언어를 정해요.
3. 같은 카드의 **앱 비밀번호** 칸에 1번에서 만든 값을 저장해요.
4. AI에게 `bsky_status`를 실행해 달라고 해요. 로그인되면 핸들·DID·PDS가 보여요.

핸들·PDS를 바꾸면 DSH를 다시 켠 뒤 적용돼요. 앱 비밀번호는 저장하면 다음 도구 호출부터 바로 써요.

게시 언어는 **자동**을 고르면 AI가 글에 맞춰 고르고, 특정 언어를 고르면 그 언어로 고정해요. 대화에서 "이번 글은 영어로"처럼 말하면 `bsky_post`의 `langs`로 그 글만 덮어쓸 수 있어요.

설정 카드가 뜨지 않는 DSH 판에서는 `~/.dsh/dsh-bluesky/app-password` 파일(0600)에 앱 비밀번호를 한 줄로 두면 그 값을 읽어요. 이 파일은 설정 카드가 없을 때만 쓰는 대체 경로예요.

## 도구

| 도구 | 하는 일 | 로그인 |
| --- | --- | --- |
| `bsky_status` | 로그인 상태·핸들·DID·PDS·토큰 만료 시각 | 필요할 때 로그인 |
| `bsky_profile` | 프로필 조회(내 것 또는 다른 계정) | 내 프로필만 |
| `bsky_timeline` | 홈 타임라인 | 필요 |
| `bsky_notifications` | 알림·안 읽은 수 | 필요 |
| `bsky_search` | 공개 글 검색 | 불필요 |
| `bsky_research` | 게시물·계정 검색과 라벨러 서비스 판별을 한 번에 (조사·정리) | 불필요 |
| `bsky_thread` | 글과 답글 트리 | 불필요 |
| `bsky_post` | 글·답글·인용·이미지·타래 게시 | 필요 |
| `bsky_delete` | 내 글 삭제 | 필요 |

"블루스카이에서 라벨러 계정을 조사해서 정리해줘"처럼 여러 단계가 필요한 요청은 `bsky_research`가 게시물 검색, 계정 검색, `app.bsky.labeler.getServices` 판별(`app.bsky.labeler.service/self` 확인 및 DID 중복 제거)을 한 번에 해요. 단일 검색은 `bsky_search`, 계정 상세는 `bsky_profile`, 글 답글은 `bsky_thread`로 분기해요. 블루스카이·모더레이션·트렌드 질문에 모델이 `web_search`나 기억 대신 `bsky_*` 도구를 우선 쓰고, 라벨러 표·"검색 시점 기준 스냅샷"·미확인 항목 금지 규칙을 따르도록 도구 설명과 DSH `systemPrompt` 섹션(`bluesky:routing`)에 최우선 라우팅 규칙을 함께 등록해요.

`bsky_post`는 기본이 **미리보기**예요. 본문·글자 수·바이트·이미지·답글/인용 대상·언어를 보여 주고, 사용자가 확인한 뒤 `dryRun:false`와 `confirm:true`를 함께 줄 때만 실제로 써요. `bsky_delete`도 `confirm:true`가 필요해요.

## 명령

`/블루스카이`, `/블스`, `/bsky`, `/bluesky`를 대소문자 구분 없이 써요. `/` 메뉴에서는 먼저 **블루스카이** 한 줄이 보이고, 고르면(클릭·Enter·Tab) 검색·타임라인·알림·프로필·스레드·글쓰기·삭제 옵션 목록이 다음 단계로 펼쳐져요.

| 명령 | 하는 일 |
| --- | --- |
| `/블루스카이 검색 [자동/한국어만/모두] <검색어>` | 공개 글 검색. 언어를 생략하면 자동 |
| `/블루스카이 타임라인` | 홈 타임라인 |
| `/블루스카이 알림` | 알림과 안 읽은 수 |
| `/블루스카이 프로필 [@핸들]` | 내 프로필 또는 지정 계정 |
| `/블루스카이 스레드 at://…` | 글의 답글 |
| `/블루스카이 글쓰기 <글>` | 미리보기 후 확인하면 게시 |
| `/블루스카이 삭제 at://…` | 미리보기 후 확인하면 삭제 |
| `/블루스카이 도움말` | 명령 사용법 |

`/블루스카이 서드파티`처럼 검색어만 붙여도 자동 검색으로 동작해요. 자연어로 "블루스카이에서 서드파티 검색해 줘"라고 해도 도구 설명의 한국어 키워드로 잡아요. 글쓰기·삭제는 명령도 미리보기에서 멈추고, 확인한 뒤에만 실행해요.

## 안전과 저장 위치

- 앱 비밀번호는 DSH 자격 증명 저장소(`BLUESKY_APP_PASSWORD`)에 두고, 세션 파일에는 넣지 않아요. 설정 카드가 없는 판에서는 `app-password` 파일(0600)을 대신 읽어요.
- 세션 토큰은 `~/.dsh/dsh-bluesky/session.json`(0600)에 저장해요. `DSH_HOME`이 있으면 그 아래에 만들어요.
- 게시·삭제 기록은 `~/.dsh/dsh-bluesky/audit.ndjson`에 시각·URI·본문 앞부분·이미지 수만 남겨요. 토큰과 앱 비밀번호는 남기지 않아요.
- 429(레이트 리밋)는 자동으로 다시 보내지 않고, 기다릴 시간을 알려 줘요.
- 좋아요·팔로우·DM은 지원하지 않아요.

## 요청별 제한

| 도구·항목 | 제한 |
| --- | --- |
| `bsky_timeline` | 요청당 1~100개(기본 20개), `cursor`로 다음 페이지 |
| `bsky_notifications` | 요청당 1~100개(기본 20개), `cursor`로 다음 페이지 |
| `bsky_search` | 요청당 1~100개(기본 20개), `cursor`로 다음 페이지 |
| `bsky_thread` | 답글 깊이 0~10, 부모 0~10(플러그인 기준) |
| `bsky_post` | 300그래핌·3,000바이트, 이미지 10장(5장부터 갤러리)·장당 2,000,000바이트, 타래 10개, 언어 3개, 자기 라벨 10개 |
| `bsky_delete` | 한 번에 1개, `confirm:true` 필요 |
| 로그인 | `createSession` 5분 30회·하루 300회(계정) |
| 쓰기 | 글 1개 3점, 시간 5,000점·하루 35,000점(계정) |
| HTTP | IP당 5분 3,000회 |
| 429 | 자동 재시도 없이 기다릴 시간을 돌려줌 |

## 한계

- 이미지는 10장까지(1~4장은 이미지 그리드, 5~10장은 갤러리), 장당 2,000,000바이트까지예요. 대체 텍스트는 선택이지만 넣으면 접근성이 좋아져요. 동영상은 없어요.
- 본문은 300그래핌·3,000바이트, 언어 태그는 3개까지예요.
- 한 계정만 써요. OAuth·여러 계정은 아직 지원하지 않아요.
- 이미지 EXIF를 지우지 않아요. 위치 정보가 걱정되면 미리 지운 파일을 넣어 주세요.
- 미리보기 확인은 도구 설명과 `confirm`으로 강제하지만, AI가 확인 없이 `confirm`을 넣는 것까지 막는 보안 경계는 아니에요.

## DSH Korean

| 서비스 | 계정 |
|---|---|
| GitHub | [@dsh-korean](https://github.com/dsh-korean) |
| Discord | |

## 제작자

**이영민** (李榮敏)

| 서비스 | 계정 |
|---|---|
| GitHub | [@LYNGMN](https://github.com/LYNGMN) |
| X | [@LYNGMN](https://x.com/LYNGMN) |
| Bluesky | [@dev.youngmin.kr](https://bsky.app/profile/dev.youngmin.kr) |

## 라이선스

MIT. Bluesky 이름과 나비 로고는 Bluesky Social의 것이에요.
