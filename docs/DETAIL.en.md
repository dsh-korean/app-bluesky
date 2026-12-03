# Bluesky

Logs in to Bluesky with an app password to read your home timeline, notifications, profiles, threads, search, and labeler services, and publishes posts, replies, quotes, images, and threads after showing a preview. Connects to Bluesky's PDS/AppView AT Protocol API using an app password stored in the DSH credential store (`BLUESKY_APP_PASSWORD`).

Not an official Bluesky or DeepSeek plugin.

## How to use

1. Create a new app password in Bluesky **Settings → Privacy and security → App passwords** (do not use your main account password).
2. Open the **Bluesky** card on the DSH Plugins page, save your handle (for example `alice.bsky.social`), optional PDS URL, and default post language (`Auto` or a pinned language), then save your app password.
3. Ask the assistant to run `bsky_status` to verify login.
4. Use natural language in chat or type `/bluesky`, `/bsky`.

Example prompts:

- "Read recent posts from my Bluesky home timeline"
- "Search Bluesky for open source AI agents"
- "/bluesky post Hello from DSH"

## What the AI recognizes

| Phrase / Intent | Action | Tool |
|---|---|---|
| Connection status, check login | Checks handle, DID, PDS URL, and session expiry | `bsky_status` |
| Profile, account details | Reads your profile or a named account | `bsky_profile` |
| Home timeline, feed | Reads posts from your following feed | `bsky_timeline` |
| Notifications, unread count | Lists notifications and unread count | `bsky_notifications` |
| Search Bluesky | Searches public posts (`auto` / `ko` / `any` mode) | `bsky_search` |
| Investigate labelers or topics | Combines post/account search and `app.bsky.labeler.getServices` | `bsky_research` |
| Replies, thread | Reads parent chain and replies for an `at://…` post | `bsky_thread` |
| Post, reply, quote, thread | Previews first and publishes only after confirmation | `bsky_post` |
| Delete post | Previews first and deletes your post after confirmation | `bsky_delete` |

## Capabilities

| Feature | Details | Tools & Commands |
|---|---|---|
| Session auth | App password sign-in with automatic session reuse | `bsky_status` |
| Read & search | Home timeline, notifications, profiles, threads, search, labeler research | `bsky_timeline`, `bsky_notifications`, `bsky_profile`, `bsky_thread`, `bsky_search`, `bsky_research` |
| Publish & thread | Text (up to 300 graphemes), replies, quotes, up to 10 images, threads up to 10 posts | `bsky_post` |
| Delete | Deletes one of your own posts after preview confirmation | `bsky_delete` |
| Slash commands | `/bluesky`, `/bsky` actions and drill-down menu | `/bluesky`, `/bsky` |

Reading tools are read-only; `bsky_post` and `bsky_delete` write or remove posts on your Bluesky account after confirmation.

## Limitations

- **Quantity & size**: Timeline, notifications, and search return 1–100 items per request (default 20); threads allow reply depth 0–10 and up to 10 parent posts; posts allow 300 graphemes / 3,000 bytes, 3 language tags, 10 self-labels, up to 10 images (5+ rendered as a gallery, max 2,000,000 bytes each), and up to 10 posts per thread call; `bsky_delete` removes one post per call.
- **Rate limits**: Bluesky enforces 30 logins per 5 min / 300 per day, 5,000 write points/hour / 35,000/day (3 points per post), and 3,000 HTTP calls per 5 min per IP. On HTTP 429, no automatic retry is made and the tool reports how long to wait.
- **Login & permissions**: Public search, profiles, threads, and labeler inspection work without signing in; reading your own profile, timeline, notifications, posting, and deleting require a handle and app password. OAuth and multiple accounts are not supported.
- **Data currency**: Results reflect Bluesky server state at query time; `bsky_research` reports results as a snapshot at search time.
- **Unsupported features**: Likes, reposts, follows, direct messages, and video uploads are not supported. Image EXIF metadata is not stripped automatically.
- **Service status**: Relies on AT Protocol / Bluesky PDS and public AppView APIs, which may change upstream.
- **Cost**: Free to use; requires only a Bluesky account.
- **Privacy & storage**: App password is kept in DSH credentials (`BLUESKY_APP_PASSWORD`) or fallback `~/.dsh/dsh-bluesky/app-password` (`0600`); session tokens in `~/.dsh/dsh-bluesky/session.json` (`0600`); post/delete audit log (timestamp, URI, snippet, image count only) in `~/.dsh/dsh-bluesky/audit.ndjson`.
- **Regions & languages**: Settings UI and `/` menu support all 9 DSH languages; `bsky_search` supports `auto`, `ko`, and `any` language modes.
- **Network**: Requires internet access (HTTPS) to reach Bluesky's PDS and public AppView.

## Connection details

- Credential key: `BLUESKY_APP_PASSWORD`
- Fallback app password file: `~/.dsh/dsh-bluesky/app-password`
- Session cache: `~/.dsh/dsh-bluesky/session.json`
- Audit log: `~/.dsh/dsh-bluesky/audit.ndjson`

## Disabling & removal

- Turning off **Bluesky** on the Plugins page unregisters the 9 tools and `/` commands.
- Already published posts stay on Bluesky; local files in `~/.dsh/dsh-bluesky/` and the saved app password in DSH credentials remain until removed manually.
