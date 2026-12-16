# Deployment

The production setup is a Node server behind a reverse proxy, managed by PM2. Each release lives in its own directory, and a `current` symlink points at the live one, so a rollback is a symlink switch.

```
/var/www/warera-trener/
├── current -> releases/<release-id>
├── releases/<release-id>/
├── data/            # TRAINER_DATA_DIR, shared by every release
└── trainer.env      # server settings, readable only by root
```

## Building a release

Build on Node 24 from a commit that passes CI. Analytics settings are compiled into the browser build, so set the `VITE_PLAUSIBLE_*` variables (in `.env` or the shell) before building.

```sh
npm ci
npm run check
npm run test:e2e

mkdir -p release/server
cp -r dist server.mjs start-server.mjs ecosystem.config.cjs package.json package-lock.json release/
cp server/*.mjs release/server/ && rm release/server/*.test.mjs
```

Copy `release/` to the host and deploy it from there.

## Settings

Server settings go in `trainer.env` next to the releases, outside the repository:

```sh
ADMIN_STATS_TOKEN=<long random string>
ANALYTICS_ORIGIN=https://plausible.example.com
FEEDBACK_TO_EMAIL=feedback@example.com
FEEDBACK_FROM_EMAIL='WarEra Trener <feedback@example.com>'
FEEDBACK_FALLBACK_DOMAIN=example.com
```

The deploy and rollback scripts load this file, and `ecosystem.config.cjs` passes its values on to the app. See the README for every variable.

## Service account

PM2 runs the app as the unprivileged `warera-trener` account (`TRAINER_USER` overrides the name). Switching users needs a PM2 daemon running as root. Release code should be owned by root and read-only to that account; only `data/` belongs to it.

```sh
useradd --system --no-create-home --shell /usr/sbin/nologin warera-trener
chown -R warera-trener: /var/www/warera-trener/data
```

## Reverse proxy

The server listens on `127.0.0.1:4173`. With `TRUST_PROXY=loopback` it reads the client address from `X-Forwarded-For`, so the proxy must replace any value the client sent. With Apache:

```apache
RequestHeader unset X-Forwarded-For early
ProxyAddHeaders On
ProxyPass / http://127.0.0.1:4173/
ProxyPassReverse / http://127.0.0.1:4173/
```

## Deploy and rollback

```sh
scripts/deploy-release.sh /path/to/artifact /var/www/warera-trener
scripts/rollback-release.sh <release-id> /var/www/warera-trener
```

The deploy script copies the artifact into `releases/<UTC timestamp>`, installs production dependencies, switches `current`, reloads PM2 and waits for `/readyz` to return `{"ok":true}`. It stops before touching anything if `ADMIN_STATS_TOKEN` is missing. Rollback switches `current` back and runs the same readiness check. Neither script touches `data/`.

Keep at least the previous release until the new one has been checked. Afterwards:

```sh
curl -f https://<host>/healthz
curl -f https://<host>/readyz
curl -f https://<host>/robots.txt
```

## Backups

```sh
node scripts/backup-data.mjs /var/www/warera-trener/data /srv/backups/warera-trener
node scripts/verify-backup.mjs /srv/backups/warera-trener/warera-trener-<timestamp>
node scripts/restore-data.mjs /srv/backups/warera-trener/warera-trener-<timestamp> /srv/restore/data
```

A backup is a copy of `data/` with a checksum manifest. Restore into a new, empty directory, verify it, and only then point `TRAINER_DATA_DIR` at it. Copy backups off the host.

## Monitoring

Watch `/healthz` and `/readyz`, PM2 restarts, 5xx responses, `429` responses from WarEra, free space on the data volume, and failed feedback emails. The server logs one JSON line per request; it never logs request bodies, authorization headers or API keys.
