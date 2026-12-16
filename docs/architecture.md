# Architecture

WarEra Trener is a single-page React app with a small Node server next to it. The browser does almost all of the work: it calls the WarEra API directly, builds the player's profile, runs the recommendation rules and keeps personal data in local storage. The server serves the build and stores a few kinds of public data that are worth keeping between visits.

```
browser ──── WarEra API (api2.warera.io)
   │
   └──── trainer server ── data/*.jsonl
             └─ WarEra API (to verify snapshots), SpyWarEra (wealth history backfill)
```

## Layout

| Path | Contents |
| --- | --- |
| `src/api/warera` | API client, request scheduler, TanStack Query hooks, and `profile.ts`, which turns raw API responses into a `PlayerProfile`. |
| `src/domain` | Game rules with no React in them: self-work income, employees and taxes, manager pay, the level forecast, unlock levels, market maths. |
| `src/domain/trainer` | The recommendation engine (`recommend.ts`), lessons, goals and progress snapshots (`workspace.ts`), and which views a profile gets (`views.ts`). |
| `src/pages` | The landing page, the guide (`/vodic`), the privacy page and the trainer itself. |
| `src/pages/trainer` | The trainer's views and their cards. |
| `src/shared` | Header, search, feedback dialog and components used on several pages. |
| `src/lib` | Router, analytics, glossary, API key storage, local backup and other browser helpers. |
| `src/content` | Copy for the guide. |
| `server.mjs` | HTTP server: routing, security headers, the image proxy, feedback email and the snapshot stores. |
| `server/` | Request limits, the profile-view store and the WarEra and SpyWarEra clients the server uses. |
| `tests/e2e` | Playwright tests and the recorded WarEra responses they run against. |

## A profile load

1. `/<username>` resolves the name through `search.searchAnything`.
2. `fetchPlayerProfile` loads the user, then the company list (paged), each company, its region and that region's country. Game config, prices and the money value of production load once and are cached.
3. `createTrainerAdvice` takes the profile and the game rules and returns the next move, the plan stage, warnings and the improvement list. It is a pure function, and most unit tests target it.
4. The trainer shows four views: **Sada** (now), **Ekonomija**, **Market** and **Napredak** (progress). The active view is in the URL as `?pogled=`. Market appears once the player has unlocked the market in the game.

A profile load is about 30 requests, so it is spaced out by the request scheduler to stay within WarEra's limits. With an API key the trainer also loads the employee roster of every company (`useWorkforceQuery`).

## Recommendations

The engine follows one early-game plan and checks the account against it at every step:

- Missions first until the market unlocks at level 5.
- Spend energy on self-work every day. It is the largest source of production for a new account.
- Never leave skill points unspent. Alternate Energy and Production, and put a point into Companies only when the plan needs a new company.
- Start the chain the way the game's tutorial does, with iron and steel, then limestone and concrete.
- Money goes into companies and automation before war.
- Grow to six companies at automation 5, then ten at automation 6, then twelve at automation 7. Break rooms come in from automation 4.

The company targets were set with a day-by-day simulation of a new account and checked again when the economy changed in WarEra 0.28. The real state of the profile always wins over the plan: a disabled company, a company outside the home region or a missing input in the production chain comes before the next step of the plan.

## Local data

Nothing personal is sent to the server. The main local storage keys are:

- `warera-trener-api-key`: the optional WarEra API key.
- `warera-trener-workspace-<userId>-*`: goals, notes, daily snapshots and completed lessons for a profile the player has marked as their own.
- `warera-trener-saved-profiles`: the profile switcher.
- `warera-trener-own-profile`: which profile the player marked as their own.

Smaller keys remember open sections, dismissed hints and the shared request budget.

The backup in the header exports and imports these keys (except the API key) as one JSON file, and the import accepts only known keys with valid content.

## Server

`server.mjs` serves `dist/` with long cache headers for hashed assets, renders the page metadata for `/`, `/vodic` and `/privatnost`, and answers:

| Route | |
| --- | --- |
| `GET /healthz`, `GET /readyz` | Liveness, and readiness once the build is present. |
| `POST /api/feedback` | Feedback form. Sent by email, through Resend or `sendmail`. |
| `POST /api/wealth-snapshot` | Stores a player's wealth for the day after checking it against `user.getUserById`. |
| `GET /api/wealth-history?userId=` | Stored wealth history, backfilled from SpyWarEra when enabled. |
| `GET`, `POST /api/market-history` | Daily market prices for the price charts. |
| `GET /api/profile-views` | Counts of opened profiles. Requires `Authorization: Bearer <ADMIN_STATS_TOKEN>`. |
| `GET /api/image?url=` | Proxy for WarEra avatars and item images, limited to known hosts and image types. |

Each route has its own per-IP rate limit. Data is kept in JSONL files in `TRAINER_DATA_DIR`, written to a temporary file and renamed into place so a crash cannot leave half a file. Every response carries a strict Content Security Policy and the usual security headers.
