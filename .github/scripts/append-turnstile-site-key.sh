#!/bin/sh
# Append the public Cloudflare Turnstile site key to a website build .env file.
#
# Usage: TURNSTILE_SITE_KEY=<public key> sh .github/scripts/append-turnstile-site-key.sh <env-file>
#
# The site key is a public value kept in repo variables TURNSTILE_SITE_KEY_PROD／_DEV
# (not in the ENV_* secrets). Every workflow that writes apps/website/.env must call
# this before copying .env, otherwise action-maker ships without a Turnstile widget
# (daodaoedu/daodao-worker#36, daodaoedu/daodao-f2e#1341).
#
# - Empty key: leave the file unchanged (environment without Turnstile).
# - ENV_* already defines NEXT_PUBLIC_TURNSTILE_SITE_KEY: keep that value.
# - Anything other than [A-Za-z0-9_-] is rejected so a variable can never inject
#   extra lines into the .env file.
set -eu

if [ "$#" -ne 1 ]; then
  echo "usage: TURNSTILE_SITE_KEY=<key> $0 <env-file>" >&2
  exit 2
fi

file=$1
key=${TURNSTILE_SITE_KEY:-}

if [ -z "$key" ]; then
  echo "TURNSTILE_SITE_KEY is empty; $file left without NEXT_PUBLIC_TURNSTILE_SITE_KEY" >&2
  exit 0
fi

case $key in
  *[!A-Za-z0-9_-]*)
    echo "::error::TURNSTILE_SITE_KEY contains characters outside [A-Za-z0-9_-]" >&2
    exit 1
    ;;
esac

if [ -f "$file" ] && grep -q '^NEXT_PUBLIC_TURNSTILE_SITE_KEY=' "$file"; then
  exit 0
fi

printf '\nNEXT_PUBLIC_TURNSTILE_SITE_KEY=%s\n' "$key" >> "$file"
