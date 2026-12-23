#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
bt=${BUILD_TOOLS:-${ANDROID_HOME:-}/build-tools/35.0.0}
: "${KEYSTORE:?Set KEYSTORE to an absolute path}" "${KEY_ALIAS:?Set KEY_ALIAS}"
version=$(node -p "require('./package.json').version")
apk="out/Yueji-$version.apk"
"$bt/apksigner" sign --ks "$KEYSTORE" --ks-key-alias "$KEY_ALIAS" --out "$apk" out/unsigned.apk
"$bt/apksigner" verify --verbose --print-certs "$apk"
"$bt/zipalign" -c 4 "$apk"
