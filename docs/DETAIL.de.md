# Bluesky

Meldet sich mit einem App-Passwort bei Bluesky an, liest Startseiten-Timeline, Benachrichtigungen, Profile, Threads, Suche und Labeler-Dienste und veröffentlicht Beiträge, Antworten, Zitate, Bilder sowie Threads nach vorheriger Vorschau. Verbindet über das AT-Protokoll mit Bluesky und nutzt das im DSH-Anmeldespeicher gesicherte App-Passwort (`BLUESKY_APP_PASSWORD`).

Kein offizielles Plugin von Bluesky oder DeepSeek.

## Verwendung

1. Erstelle unter Bluesky **Einstellungen → Datenschutz und Sicherheit → App-Passwörter** ein neues App-Passwort.
2. Speichere auf der **Bluesky**-Karte in DSH dein Handle (z. B. `alice.bsky.social`), optional eine PDS-URL, die Standard-Beitragssprache und das App-Passwort.
3. Bitte den Assistenten, `bsky_status` auszuführen, um den Login zu prüfen.
4. Nutze natürliche Sprache oder die Befehle `/bluesky` bzw. `/bsky`.

Beispiele:

- „Lies die letzten Beiträge aus meiner Bluesky-Timeline“
- „Suche auf Bluesky nach Beiträgen über CLI-Tools“
- „/bluesky post Hallo aus DSH“

## Was die KI versteht

| Anfrage | Aktion | Tool |
|---|---|---|
| Verbindungsstatus | Prüft Handle, DID, PDS und Sitzungsablauf | `bsky_status` |
| Profil | Liest eigenes oder angegebenes Konto | `bsky_profile` |
| Timeline | Liest Startseiten-Timeline | `bsky_timeline` |
| Benachrichtigungen | Liest Benachrichtigungen und Ungelesene | `bsky_notifications` |
| Suche | Durchsucht öffentliche Beiträge (`auto`, `ko`, `any`) | `bsky_search` |
| Recherche & Labeler | Kombiniert Suche und `app.bsky.labeler.getServices` | `bsky_research` |
| Thread & Antworten | Liest Antworten zu einer URI `at://…` | `bsky_thread` |
| Posten & Antworten | Zeigt Vorschau und postet nach Bestätigung | `bsky_post` |
| Löschen | Zeigt Vorschau und löscht eigenen Beitrag | `bsky_delete` |

## Funktionsumfang

| Bereich | Beschreibung | Tools / Befehle |
|---|---|---|
| Sitzung | Anmeldung per App-Passwort mit Sitzungs-Cache | `bsky_status` |
| Lesen & Suchen | Timeline, Benachrichtigungen, Profile, Threads, Suche, Labeler | `bsky_timeline`, `bsky_notifications`, `bsky_profile`, `bsky_thread`, `bsky_search`, `bsky_research` |
| Veröffentlichen | Bis 300 Grapheme, Antworten, Zitate, 10 Bilder, Threads bis 10 Posts | `bsky_post` |
| Löschen | Löscht einen eigenen Beitrag nach Bestätigung | `bsky_delete` |
| Slash-Befehle | `/bluesky`, `/bsky` | `/bluesky`, `/bsky` |

Lese-Tools verändern das Konto nicht; `bsky_post` und `bsky_delete` schreiben oder entfernen Beiträge erst nach Bestätigung.

## Einschränkungen

- **Menge & Größe**: Bis 100 Einträge pro Abruf (Standard 20) bei Timeline, Benachrichtigungen und Suche; Threads bis Tiefe 10 und 10 übergeordnete Posts; Beiträge bis 300 Grapheme / 3.000 Bytes, 3 Sprach-Tags, 10 eigene Labels, bis 10 Bilder (ab 5 als Galerie, je max. 2.000.000 Bytes), Threads bis 10 Posts, 1 Löschung pro Aufruf.
- **Ratenlimits**: Login 30 pro 5 Min / 300 pro Tag; Schreiben 5.000 Punkte/Std. und 35.000/Tag (3 Punkte pro Post); 3.000 HTTP-Aufrufe pro 5 Min pro IP. Bei HTTP 429 erfolgt kein automatischer Neuversuch.
- **Anmeldung & Rechte**: Öffentliche Suche, Profile, Threads und Labeler funktionieren ohne Login; eigene Timeline, Benachrichtigungen, Posten und Löschen benötigen Handle und App-Passwort. Kein OAuth, kein Multi-Konto.
- **Datenstand**: Entspricht dem Bluesky-Serverstand zum Abrufzeitpunkt.
- **Nicht unterstützt**: Likes, Reposts, Folgen, DMs und Videos werden nicht unterstützt; Bild-EXIF-Daten werden nicht automatisch entfernt.
- **Dienststatus**: Abhängig von der öffentlichen Bluesky-/AT-Protocol-API.
- **Kosten**: Kostenlos; erfordert nur ein Bluesky-Konto.
- **Datenschutz & Speicherung**: App-Passwort im DSH-Anmeldespeicher (`BLUESKY_APP_PASSWORD`) oder `~/.dsh/dsh-bluesky/app-password`; Sitzung in `~/.dsh/dsh-bluesky/session.json` (`0600`); Audit-Log in `~/.dsh/dsh-bluesky/audit.ndjson`.
- **Region & Sprachen**: Einstellungen und `/`-Menü unterstützen alle 9 DSH-Sprachen; Suchmodi `auto`, `ko`, `any`.
- **Netzwerk**: Erfordert eine HTTPS-Internetverbindung.

## Verbindungsdaten

- Anmeldeschlüssel: `BLUESKY_APP_PASSWORD`
- Lokale Dateien: `~/.dsh/dsh-bluesky/app-password`, `session.json`, `audit.ndjson`

## Deaktivieren & Entfernen

- Das Deaktivieren von **Bluesky** in DSH entfernt die 9 Tools und `/`-Befehle.
- Bereits veröffentlichte Beiträge bleiben auf Bluesky; lokale Dateien unter `~/.dsh/dsh-bluesky/` und das gespeicherte Passwort müssen manuell gelöscht werden.
