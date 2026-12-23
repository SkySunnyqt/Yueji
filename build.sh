#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
npm test
npm run build
python3 prepare.py
if [[ ${1:-} == web ]]; then exit 0; fi
bt=${BUILD_TOOLS:-${ANDROID_HOME:-}/build-tools/35.0.0}
jar=${ANDROID_JAR:-${ANDROID_HOME:-}/platforms/android-35/android.jar}
test -f "$jar" && test -x "$bt/aapt2" || { echo "Check ANDROID_HOME or BUILD_TOOLS and ANDROID_JAR" >&2; exit 1; }
tmp=$(mktemp -d out/build.XXXXXX)
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/classes"
if [[ -n ${ECJ_JAR:-} ]]; then
  java -jar "$ECJ_JAR" -8 -proc:none -classpath "$jar" -d "$tmp/classes" android/MainActivity.java
else
  javac -encoding UTF-8 -source 8 -target 8 -proc:none -classpath "$jar" -d "$tmp/classes" android/MainActivity.java
fi
"$bt/d8" --min-api 26 --lib "$jar" --output "$tmp" "$tmp"/classes/app/yueji/calendar/*.class
"$bt/aapt2" compile --dir android/res -o "$tmp/compiled.zip"
"$bt/aapt2" link -I "$jar" --manifest android/AndroidManifest.xml -A out/assets -o "$tmp/raw.apk" "$tmp/compiled.zip"
zip -qj "$tmp/raw.apk" "$tmp/classes.dex"
"$bt/zipalign" -f 4 "$tmp/raw.apk" out/unsigned.apk
"$bt/zipalign" -c 4 out/unsigned.apk
"$bt/aapt2" dump badging out/unsigned.apk >out/badging.txt
head -1 out/badging.txt
