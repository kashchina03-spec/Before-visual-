#!/usr/bin/env bash
# Run from the repository root with a JDK and Android SDK installed.
set -euo pipefail
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:?Set ANDROID_HOME to your Android SDK}}"
tools=$(find "$sdk/build-tools" -mindepth 1 -maxdepth 1 -type d | grep -E '/[0-9]+\.[0-9]+\.[0-9]+$' | sort -V | tail -1)
platform=$(find "$sdk/platforms" -name android.jar | grep -E '/android-[0-9]+/android.jar$' | sort -V | tail -1)
echo "Building with $tools and $platform"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work"/{assets,classes,dex} out
cp index.html "$work/assets/"
"$tools/aapt2" compile --dir android/res -o "$work/res.zip"
"$tools/aapt2" link -I "$platform" --manifest android/AndroidManifest.xml \
  -A "$work/assets" -o "$work/base.apk" "$work/res.zip"
javac -source 8 -target 8 -classpath "$platform" -d "$work/classes" android/MainActivity.java
jar cf "$work/classes.jar" -C "$work/classes" .
"$tools/d8" --lib "$platform" --min-api 26 --output "$work/dex" "$work/classes.jar"
(cd "$work/dex" && jar uf "$work/base.apk" classes.dex)
"$tools/zipalign" -f 4 "$work/base.apk" "$work/aligned.apk"

# Ephemeral test signing by default. A private CI context can provide a stable key.
if [[ -z "${CUTLAB_KEYSTORE:-}" ]]; then
  export CUTLAB_PASSWORD="$(openssl rand -hex 24)"
  export CUTLAB_KEYSTORE="$work/test.p12"
  keytool -genkeypair -alias cutlab -keyalg RSA -keysize 3072 -validity 3650 \
    -storetype PKCS12 -keystore "$CUTLAB_KEYSTORE" -storepass:env CUTLAB_PASSWORD \
    -dname "CN=CutLab Test Build" -noprompt
fi
"$tools/apksigner" sign --ks "$CUTLAB_KEYSTORE" --ks-pass env:CUTLAB_PASSWORD \
  --out out/CutLabCreator.apk "$work/aligned.apk"
"$tools/apksigner" verify --verbose out/CutLabCreator.apk
echo 'Verified out/CutLabCreator.apk'
