# Bluesky

使用应用密码登录 Bluesky，读取主页时间线、通知、个人资料、帖文串、搜索与标签服务，并在预览确认后发布帖文、回复、引用、图片及连发帖文。本插件通过 AT Protocol 连接 Bluesky 官方 PDS/AppView 接口，需要保存在 DSH 凭据库（`BLUESKY_APP_PASSWORD`）中的应用密码。

非 Bluesky 或 DeepSeek 官方插件。

## 使用方法

1. 在 Bluesky **设置 → 隐私与安全 → 应用密码** 中生成新的应用密码（不要使用账户主密码）。
2. 在 DSH 插件页面的 **Bluesky** 卡片中填写用户句柄（如 `alice.bsky.social`）、可选的自定义 PDS 地址与默认发帖语言（自动或固定语言）并保存，然后保存应用密码。
3. 在对话中请 AI 运行 `bsky_status` 验证登录状态。
4. 直接用自然语言对话，或使用 `/bluesky`、`/bsky` 命令。

常见示例：

- "读取我的 Bluesky 主页时间线最近帖文"
- "在 Bluesky 搜索相关讨论"
- "/bluesky post 测试发帖内容"

## AI 可识别的指令

| 表达 / 意图 | 执行操作 | 工具 |
|---|---|---|
| 检查连接状态、验证登录 | 查看句柄、DID、PDS 与会话过期时间 | `bsky_status` |
| 查看个人资料、账户信息 | 读取自己或指定账号的资料 | `bsky_profile` |
| 主页时间线、关注动态 | 读取已登录账号的主页时间线 | `bsky_timeline` |
| 通知、未读数量 | 读取通知列表与未读计数 | `bsky_notifications` |
| 搜索 Bluesky 帖文 | 搜索公开帖文（支持 auto / ko / any） | `bsky_search` |
| 调查标签服务或话题 | 综合检索帖文、账号与 `app.bsky.labeler.getServices` | `bsky_research` |
| 查看回复、帖文串 | 读取指定 `at://…` 帖子的上下文与回复树 | `bsky_thread` |
| 发帖、回复、引用、连发 | 先预览再由用户确认发布 | `bsky_post` |
| 删除自己的帖文 | 先预览再由用户确认删除 | `bsky_delete` |

## 支持的功能

| 功能 | 说明 | 工具 / 命令 |
|---|---|---|
| 会话认证 | 应用密码登录并复用会话令牌 | `bsky_status` |
| 读取与搜索 | 主页时间线、通知、资料、帖文串、公开搜索、标签服务调查 | `bsky_timeline`, `bsky_notifications`, `bsky_profile`, `bsky_thread`, `bsky_search`, `bsky_research` |
| 发布与连发 | 最多 300 字形文字、回复、引用、最多 10 张图片、最多 10 条连发 | `bsky_post` |
| 删除 | 预览确认后删除自己的单条帖文 | `bsky_delete` |
| 斜杠命令 | `/bluesky`、`/bsky` 子命令菜单 | `/bluesky`, `/bsky` |

读取类工具不会修改账户内容；`bsky_post` 与 `bsky_delete` 会在确认后写入或删除实际帖文。

## 使用限制

- **数量与大小**：时间线、通知与搜索单次最多返回 100 条（默认 20 条）；帖文串回复深度最多 10 层、父帖最多 10 条；单条正文上限 300 字符（3,000 字节）、3 个语言标签、10 个自定标签、10 张图片（5 张及以上为画廊，单张上限 2,000,000 字节），连发单次最多 10 条，删除单次 1 条。
- **调用频率限制**：登录限 5 分钟 30 次 / 每天 300 次；写入限每小时 5,000 点 / 每天 35,000 点（发帖每条 3 点）；单 IP 每 5 分钟 HTTP 限 3,000 次。遇到 HTTP 429 不会自动重试，会返回需等待的时间。
- **登录与权限**：公开搜索、查看他人资料、帖文串与标签服务调查无需登录；读取本人资料/时间线/通知及发帖、删帖需要句柄与应用密码。不支持 OAuth 与多账号切换。
- **数据时效**：均以请求时刻 Bluesky 服务器返回的数据为准。
- **暂不支持的功能**：点赞、转发、关注、私信与视频上传暂不支持；不会自动清除图片 EXIF 信息。
- **服务状态**：依赖 AT Protocol 与 Bluesky 公共接口，上游接口变更可能影响部分功能。
- **费用**：免费使用，仅需 Bluesky 账号。
- **隐私与存储**：应用密码保存在 DSH 凭据库（或备用文件 `~/.dsh/dsh-bluesky/app-password`）；会话令牌存于 `~/.dsh/dsh-bluesky/session.json`（0600）；发布与删除审计日志存于 `~/.dsh/dsh-bluesky/audit.ndjson`。
- **地区与语言**：设置页与 `/` 菜单支持 DSH 全部 9 种语言；搜索支持 `auto`、`ko`、`any` 语言模式。
- **网络要求**：需要互联网（HTTPS）连接 Bluesky PDS 与 AppView。

## 连接信息

- 凭据存储键：`BLUESKY_APP_PASSWORD`
- 备用应用密码文件：`~/.dsh/dsh-bluesky/app-password`
- 会话文件：`~/.dsh/dsh-bluesky/session.json`
- 审计日志：`~/.dsh/dsh-bluesky/audit.ndjson`

## 停用与卸载

- 关闭插件开关即可注销 9 个工具与 `/` 命令。
- 已发布的内容会保留在 Bluesky；`~/.dsh/dsh-bluesky/` 与 DSH 凭据库中的应用密码需手动清理。
