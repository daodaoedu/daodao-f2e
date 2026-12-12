#!/bin/sh
# Append public (non-secret) build values to a website/product build .env file:
# the Cloudflare Turnstile site key and the action-maker worker origin.
#
# Usage: TURNSTILE_SITE_KEY=<public key> WORKER_URL=<https origin> \
#          sh .github/scripts/append-turnstile-site-key.sh <env-file>
#
# Both are public values set by the trusted workflow (repo variables
# TURNSTILE_SITE_KEY_PROD／_DEV, and a literal worker origin per branch), never in the
# ENV_* secrets. Every workflow that writes apps/website/.env must call this before
# copying .env, otherwise action-maker ships without a Turnstile widget
# (daodaoedu/daodao-worker#36, daodaoedu/daodao-f2e#1341), and non-production builds
# fall back to the production worker, whose Origin allowlist rejects them.
#
# - Empty value: that variable is not written (production keeps the code default
#   https://worker.daodao.so; environments without Turnstile get no widget).
# - ENV_* already defines the variable: keep that value.
# - TURNSTILE_SITE_KEY must be [A-Za-z0-9_-]; WORKER_URL must be https://<host> with
#   host in [a-z0-9.-]. Anything else is rejected before the file is touched, so a
#   variable can never inject extra lines into the .env file.
set -eu

if [ "$#" -ne 1 ]; then
  echo "usage: TURNSTILE_SITE_KEY=<key> WORKER_URL=<https origin> $0 <env-file>" >&2
  exit 2
fi

file=$1
key=${TURNSTILE_SITE_KEY:-}
worker=${WORKER_URL:-}

case $key in
  *[!A-Za-z0-9_-]*)
    echo "::error::TURNSTILE_SITE_KEY contains characters outside [A-Za-z0-9_-]" >&2
    exit 1
    ;;
esac

if [ -n "$worker" ]; then
  host=${worker#https://}
  case $worker in
    https://*) ;;
    *)
      echo "::error::WORKER_URL must start with https://" >&2
      exit 1
      ;;
  esac
  case $host in
    '' | *[!a-z0-9.-]*)
      echo "::error::WORKER_URL must be https://<host> with host in [a-z0-9.-]" >&2
      exit 1
      ;;
  esac
fi

defined() {
  [ -f "$file" ] && grep -q "^$1=" "$file"
}

if [ -z "$key" ]; then
  echo "TURNSTILE_SITE_KEY is empty; $file left without NEXT_PUBLIC_TURNSTILE_SITE_KEY" >&2
elif ! defined NEXT_PUBLIC_TURNSTILE_SITE_KEY; then
  printf '\nNEXT_PUBLIC_TURNSTILE_SITE_KEY=%s\n' "$key" >> "$file"
fi

if [ -n "$worker" ] && ! defined NEXT_PUBLIC_WORKER_URL; then
  printf '\nNEXT_PUBLIC_WORKER_URL=%s\n' "$worker" >> "$file"
fi
