#!/usr/bin/env bash
set -euo pipefail

artifact_dir="${1:?Usage: deploy-release.sh <artifact-dir> [install-root]}"
install_root="${2:-/var/www/warera-trener}"
artifact_dir="$(cd "$artifact_dir" && pwd -P)"
install_root="$(mkdir -p "$install_root" && cd "$install_root" && pwd -P)"

# Server settings (ADMIN_STATS_TOKEN, FEEDBACK_*) live in an env file next to the releases.
if [[ -f "$install_root/trainer.env" ]]; then
  set -a
  # shellcheck source=/dev/null
  source "$install_root/trainer.env"
  set +a
fi
: "${ADMIN_STATS_TOKEN:?ADMIN_STATS_TOKEN must be set in $install_root/trainer.env or the environment}"
releases_dir="$install_root/releases"
release_id="$(date -u +%Y%m%dT%H%M%SZ)"
release_dir="$releases_dir/$release_id"

mkdir -p "$releases_dir" "$install_root/data"
mkdir "$release_dir"
cp -a "$artifact_dir/." "$release_dir/"
(
  cd "$release_dir"
  npm ci --omit=dev
)

next_link="$install_root/.current-$release_id"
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
printf '%s\n' "Deployed release $release_id"
