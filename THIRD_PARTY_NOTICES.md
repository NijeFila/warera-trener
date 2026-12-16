# Third-party notices

WarEra Trener is licensed under Apache-2.0. It uses the packages below, unmodified, under their own licenses. Their full license texts are in each package's directory under `node_modules/` after `npm ci`.

## In the browser build

| Package | Version | License |
| --- | --- | --- |
| [React](https://github.com/facebook/react) (react, react-dom, scheduler) | 19.2.8, 0.27.0 | MIT |
| [TanStack Query](https://github.com/TanStack/query) (@tanstack/react-query, @tanstack/query-core) | 5.101.4 | MIT |

## On the server

| Package | Version | License |
| --- | --- | --- |
| [resend](https://github.com/resend/resend-node) | 6.19.0 | MIT |
| [postal-mime](https://github.com/postalsys/postal-mime) (via resend) | 2.7.5 | MIT-0 |
| [standardwebhooks](https://github.com/standard-webhooks/standard-webhooks) (via resend) | 1.0.0 | MIT |
| [@stablelib/base64](https://github.com/StableLib/stablelib) (via resend) | 1.0.1 | MIT |
| [fast-sha256](https://github.com/dchest/fast-sha256-js) (via resend) | 1.3.0 | Unlicense |

## Services

These are called at run time and are not part of the code:

- The [WarEra](https://app.warera.io) API, for all game data. WarEra and its names, images and data belong to their owners.
- [SpyWarEra](https://spywarera.com), for older wealth history (optional, `SPYWARERA_ENABLED`).
- [Plausible Analytics](https://plausible.io), self-hosted, for page views and events without cookies (optional, `VITE_PLAUSIBLE_ENABLED`).
- [Resend](https://resend.com), for feedback email (optional, `RESEND_API_KEY`).

Development tools (Vite, TypeScript, Vitest, Playwright, oxlint) are not shipped and are listed in `package.json`.
