# Contributing

Bug reports and fixes are welcome.

WarEra changes its rules often, and the trainer is only useful while its advice matches the current game. A change to a game number or rule should say where the number comes from (the game config, a live profile, the patch notes) and come with a test.

The trainer is for new players, so the first screen stays simple. A feature that adds data without helping the player decide what to do next belongs in the guide or in a secondary view, not on Sada.

## Setup

Node 24.

```sh
npm ci
npm run dev          # http://localhost:5173
npm run start        # API routes, in a second terminal
```

## Checks

```sh
npm run check        # oxlint, TypeScript, Vitest, production build
npm run test:e2e     # Playwright, after a build
```

The Playwright tests run against recorded WarEra responses in `tests/e2e/fixtures/warera/`. If a change needs a route that is not recorded yet, add it to `tests/e2e/fixtures/warera.ts` and record it with `node scripts/capture-warera-fixtures.mjs <username>`. Remove anything personal from recorded data before committing it.

Check layout changes on a phone-sized screen (390 px wide) as well as on desktop. `tests/e2e/screenshots.spec.ts` captures every view at both sizes into `output/playwright/screens/`.

## Where things go

Game rules go in `src/domain` as plain functions with unit tests, and React components only display what those functions return. [docs/architecture.md](docs/architecture.md) describes the layout, and [docs/warera-api.md](docs/warera-api.md) the API.

## Copy

The interface is in Serbian, Latin script, ekavian. Keep it short and direct: say what to do and why, and leave out API or server terms. Match the count forms (1 firma, 2 firme, 5 firmi). Code, comments and commit messages are in English.

## Pull requests

Keep them small and focused, with a message that says why. By contributing you agree that your contribution is licensed under the Apache License 2.0.
