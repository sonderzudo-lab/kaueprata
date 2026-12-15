#!/bin/sh
# atualiza kaueprata.com na vps: puxa do github e recarrega o caddy do site.
# uso, na vps: sh /opt/kaueprata/deploy/deploy.sh
set -eu
cd /opt/kaueprata
git pull --ff-only
cd deploy
docker compose up -d
docker exec kaueprata-web caddy reload --config /etc/caddy/Caddyfile
echo "ok: $(git log --oneline -1)"
