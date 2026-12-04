#!/bin/sh
# Railway mounts the media volume as root. Fix its owner, copy in the images
# that ship with the code without overwriting uploads, then drop root.
set -e
mkdir -p /app/media
# Busybox cp -n skips files that already exist.
if [ -n "$(ls -A /app/media-seed 2>/dev/null)" ]; then cp -n /app/media-seed/* /app/media/; fi
chown -R nextjs:nodejs /app/media
exec su-exec nextjs "$@"
