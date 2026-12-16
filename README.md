# WarEra Trener

A coach for new players of [WarEra](https://app.warera.io). Enter a player name and the trainer reads the public profile, works out the next economic move (a skill point, a company, an automation upgrade) and explains it in plain Serbian.

Live at [trener.e-srbija.org](https://trener.e-srbija.org/).

*Besplatan trener za nove WarEra igrače: otvori javni profil i kaže šta je sledeći potez i zašto.*

## What it does

- Searches public profiles and opens one at `/<username>`.
- Recommends the next skill point, company or automation level from a fixed early-game plan, checked against the account's real state.
- Shows daily production, self-work income, wages, bottlenecks and whether companies stand in the country's home region.
- Estimates when the next levels arrive from missions and daily rewards, including the mastery points after level 50.
- Market calculators for scrapping and reselling. It never buys or sells anything.
- With an optional WarEra API key, shows the player's employees: who is working, what they produce against their wage, and who is about to quit or retire.
- Keeps goals, notes, lessons and saved profiles in the browser. There are no accounts.

The trainer is meant for accounts up to roughly level 25. It is not a war planner, an inventory manager or a trading bot.

## Running it locally

Node 24 is required.

```sh
npm ci
npm run dev          # http://localhost:5173
```

The profile pages call the WarEra API directly from the browser. Feedback, wealth history and the image proxy are served by the Node server; run `npm run start` in a second terminal and Vite will proxy `/api`, `/healthz` and `/readyz` to it.

For a production build:

```sh
npm run build
npm run start        # http://127.0.0.1:4173
```

## Checks

```sh
npm run check        # oxlint, TypeScript, Vitest, production build
npm run test:e2e     # Playwright, against recorded WarEra responses
```

The Playwright tests start the server on the production build, so run `npm run check` (or `npm run build`) first. The first run also needs `npx playwright install chromium`. The end-to-end tests never call the live API; their responses are in `tests/e2e/fixtures/warera/`, and `scripts/capture-warera-fixtures.mjs` records new ones.

## Configuration

Copy `.env.example` to `.env`. Vite reads the `VITE_` variables when it builds; `npm run start` reads the rest from the same file, and in production they come from the environment (see [docs/deployment.md](docs/deployment.md)).

| Variable | Purpose |
| --- | --- |
| `VITE_PLAUSIBLE_API_HOST` | Plausible instance to report to. Analytics are off when it is empty. |
| `VITE_PLAUSIBLE_ENABLED` | Set to `false` to turn analytics off even with a host. |
| `VITE_PLAUSIBLE_DOMAIN` | Site name in Plausible. Defaults to the page's hostname. |
| `VITE_PLAUSIBLE_SCRIPT_INTEGRITY` | Optional SRI hash for the Plausible script. |
| `VITE_PLAUSIBLE_CAPTURE_LOCALHOST` | Report events from `localhost` too. |
| `VITE_WARERA_REQUEST_SPACING_MS` | Minimum gap between anonymous WarEra requests (at least 250 ms). |
| `VITE_WARERA_AUTH_REQUEST_SPACING_MS` | Minimum gap between requests sent with an API key (at least 25 ms). |
| `VITE_WARERA_AUTH_MAX_REQUESTS_PER_MINUTE` | Per-minute budget for keyed requests, shared across tabs. |
| `HOST`, `PORT` | Server address. Defaults to `127.0.0.1:4173`. |
| `TRUST_PROXY` | `loopback` when the server sits behind a reverse proxy on the same host. |
| `TRAINER_DATA_DIR` | Where the server keeps its JSONL files. Must survive deploys. |
| `ADMIN_STATS_TOKEN` | Bearer token for `GET /api/profile-views`. The route is closed when it is empty. |
| `ANALYTICS_ORIGIN` | Origin of the Plausible instance, added to the Content Security Policy. |
| `FEEDBACK_TO_EMAIL` | Where feedback goes. The feedback form is off when it is empty. |
| `FEEDBACK_FROM_EMAIL`, `FEEDBACK_FALLBACK_DOMAIN` | Sender address, or the domain for a `noreply@` sender. |
| `RESEND_API_KEY` | Sends feedback through Resend. Without it the server uses the local `sendmail`. |
| `WARERA_API_BASE_URL` | Alternative WarEra API for testing. |
| `SPYWARERA_ENABLED`, `SPYWARERA_BASE_URL` | Backfill of public wealth history from SpyWarEra. |
| `TRAINER_APP_DIR`, `TRAINER_USER` | Release directory and service account for PM2. |

The public address of the site, `https://trener.e-srbija.org`, is written into `index.html`, `src/lib/pageMetadata.ts`, `server.mjs`, `public/robots.txt` and `public/sitemap.xml`. Change it there when running the trainer under another domain.

## Privacy

- A WarEra API key, if the player adds one, stays in that browser's local storage and goes only to the WarEra API. The trainer's server never sees it.
- Goals, notes and saved profiles stay in the browser. They can be exported and imported as a backup file.
- The server stores public data only: wealth snapshots (checked against the WarEra API before they are saved), market prices and a count of opened profiles.
- Analytics events carry no player names.

## Documentation

- [docs/architecture.md](docs/architecture.md): how the app is put together and how recommendations are made.
- [docs/warera-api.md](docs/warera-api.md): the WarEra API routes the app uses, their limits and quirks.
- [docs/deployment.md](docs/deployment.md): running the server in production, deploys, rollbacks and backups.
- [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), [CHANGELOG.md](CHANGELOG.md).

## License

Apache License 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).

WarEra Trener is an independent project and is not affiliated with the makers of WarEra.
