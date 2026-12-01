#!/usr/bin/env bash
# Download every service/bookmark icon Homepage pulls from a CDN into
# data/homepage/icons and point the config at the local copy (/icons/...).
# Safe to re-run after adding services: icons already local are skipped.
#
#   name.png / .svg / .webp   -> dashboard-icons (homarr-labs)
#   sh-name.png / .svg / .webp -> selfh.st icons
#   mdi-* and si-* icons are left alone (they come from npm and are styled by Homepage).
set -euo pipefail

DIR="${1:-/srv/stack/data/homepage}"
cd "$DIR"
mkdir -p icons

for f in services.yaml bookmarks.yaml; do
  [ -f "$f" ] || continue
  cp "$f" "$f.bak-$(date +%F-%H%M)"
  grep -oE 'icon:[[:space:]]*[^[:space:]/#"]+\.(png|svg|webp)' "$f" \
    | sed -E 's/icon:[[:space:]]*//' | sort -u | while read -r icon; do
      case "$icon" in
        sh-*) name="${icon#sh-}"; url="https://cdn.jsdelivr.net/gh/selfhst/icons@main/${name##*.}/$name" ;;
        *)    name="$icon";       url="https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons/${name##*.}/$name" ;;
      esac
      if curl -fsSL -o "icons/$name.tmp" "$url"; then
        mv "icons/$name.tmp" "icons/$name"
        sed -i -E "s#(icon:[[:space:]]*)${icon//./\\.}([[:space:]]|\$)#\1/icons/$name\2#" "$f"
        echo "saved   $name"
      else
        rm -f "icons/$name.tmp"
        echo "MISSING $icon (left as is; try sh-$icon)"
      fi
    done
done

chown -R 1000:1000 icons
echo "Done. Icons in $DIR/icons"
