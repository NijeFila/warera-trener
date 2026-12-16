#!/usr/bin/env bash
set -euo pipefail

release_id="${1:?Usage: rollback-release.sh <release-id> [install-root]}"
install_root="${2:-/var/www/warera-trener}"
install_root="$(cd "$install_root" && pwd -P)"

# Server settings (ADMIN_STATS_TOKEN, FEEDBACK_*) live in an env file next to the releases.
if [[ -f "$install_root/trainer.env" ]]; then
  set -a
  # shellcheck source=/dev/null
  source "$install_root/trainer.env"
  set +a
fi
: "${ADMIN_STATS_TOKEN:?ADMIN_STATS_TOKEN must be set in $install_root/trainer.env or the environment}"
release_dir="$install_root/releases/$release_id"

if [[ ! -d "$release_dir" || ! -f "$release_dir/ecosystem.config.cjs" ]]; then
  printf '%s\n' "Release is not valid: $release_dir" >&2
  exit 2
fi

next_link="$install_root/.current-rollback-$$"
ln -s "$release_dir" "$next_link"
mv -Tf "$next_link" "$install_root/current"

export TRAINER_APP_DIR="$install_root/current"
export TRAINER_DATA_DIR="$install_root/data"
pm2 startOrReload "$install_root/current/ecosystem.config.cjs" --update-env
ready=0
for _attempt in $(seq 1 20); do
  if [[ "$(curl -fsS "http://127.0.0.1:${PORT:-4173}/readyz" 2>/dev/null || true)" == *'"ok":true'* ]]; then
    ready=1
    break
  fi
  sleep 1
done
[[ "$ready" == 1 ]]
printf '%s\n' "Rolled back to release $release_id"
