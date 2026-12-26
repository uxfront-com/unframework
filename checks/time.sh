#!/usr/bin/env bash
# time.sh <components dir> [--target <t>]...: seconds of one preview build, awake on macOS
d=$1; shift; awake=$(command -v caffeinate >/dev/null && echo "caffeinate -is" || true)
cd "$d"; s=$(node -p 'Date.now()'); $awake node node_modules/@uxfront/unframework/bin/unframework.js preview build "$@" --out preview-time > preview-time.log 2>&1; x=$?
echo "$(basename "$d") $* exit $x $(node -p "((Date.now()-$s)/1000).toFixed(1)")s"
