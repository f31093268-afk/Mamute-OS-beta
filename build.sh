#!/usr/bin/env bash
# ============================================================================
# Mamute — build do APK sem Gradle (aapt2 + javac + d8 + zipalign + apksigner)
#
# Uso:  ./build.sh
# Saída: dist/Mamute-v<VERSAO>.apk  (assinado com keystore/abc-release.jks)
#
# Para publicar uma atualização:
#   1. Aumente VERSION_NAME e VERSION_CODE abaixo.
#   2. Rode ./build.sh.
#   3. Crie a tag v<VERSAO> e envie o APK como asset da Release no GitHub.
#      O botão "Atualizar" do app procura a Release mais recente deste repositório.
# ============================================================================
set -euo pipefail
cd "$(dirname "$0")"

VERSION_NAME="${VERSION_NAME:-2.5.1}"
VERSION_CODE="${VERSION_CODE:-21}"
GITHUB_REPO="${GITHUB_REPO:-f31093268-afk/Mamute-OS-beta}"
MIN_SDK=24
TARGET_SDK=34

# No GitHub Actions, ANDROID_HOME/ANDROID_SDK_ROOT apontam pro SDK do runner;
# ANDROID_SDK vazio (env context) nao pode derrubar o build.
SDK="${ANDROID_SDK:-${ANDROID_HOME:-${ANDROID_SDK_ROOT:-/workspace/android-sdk}}}"
BT="$SDK/build-tools/36.0.0"
PLATFORM="$SDK/platforms/android-36/android.jar"
# Fallback: usa a maior build-tools/plataforma instalada se a 36 nao existir.
if [ ! -x "$BT/aapt2" ]; then
  for d in $(ls -d "$SDK"/build-tools/*/ 2>/dev/null | sort -V -r); do
    [ -x "${d}aapt2" ] && { BT="${d%/}"; break; }
  done
fi
if [ ! -f "$PLATFORM" ]; then
  for d in $(ls -d "$SDK"/platforms/android-*/ 2>/dev/null | sort -V -r); do
    [ -f "${d}android.jar" ] && { PLATFORM="${d}android.jar"; break; }
  done
fi
echo "==> SDK=$SDK BT=$BT PLATFORM=$PLATFORM"

KS="keystore/abc-release.jks"
KS_PASS="abc-macos-2026"
KS_ALIAS="abc"

APP="app/src/main"
B="app/build"
OUT="dist/Mamute-v${VERSION_NAME}.apk"

command -v javac >/dev/null || { echo "javac não encontrado"; exit 1; }
[ -x "$BT/aapt2" ] || { echo "aapt2 não encontrado em $BT"; exit 1; }
[ -f "$PLATFORM" ] || { echo "android.jar não encontrado em $PLATFORM"; exit 1; }
[ -f "$KS" ] || { echo "keystore não encontrado em $KS"; exit 1; }

echo "==> Limpando build anterior"
rm -rf "$B"; mkdir -p "$B/gen" "$B/classes" "$B/dex" dist

echo "==> BuildConfig (versão $VERSION_NAME / $VERSION_CODE, repo $GITHUB_REPO)"
mkdir -p "$B/gen/br/com/abc/macsim"
cat > "$B/gen/br/com/abc/macsim/BuildConfig.java" <<EOF
package br.com.abc.macsim;
public final class BuildConfig {
    public static final String VERSION_NAME = "${VERSION_NAME}";
    public static final int VERSION_CODE = ${VERSION_CODE};
    public static final String GITHUB_REPO = "${GITHUB_REPO}";
    public static final String PACKAGE_NAME = "br.com.abc.macsim";
}
EOF

echo "==> aapt2 compile (recursos)"
"$BT/aapt2" compile --dir "$APP/res" -o "$B/res.zip"

echo "==> aapt2 link (recursos + assets + R.java)"
"$BT/aapt2" link -o "$B/base.apk" \
  -I "$PLATFORM" \
  --manifest "$APP/AndroidManifest.xml" \
  -R "$B/res.zip" \
  --java "$B/gen" \
  -A "$APP/assets" \
  --min-sdk-version "$MIN_SDK" \
  --target-sdk-version "$TARGET_SDK" \
  --version-code "$VERSION_CODE" \
  --version-name "$VERSION_NAME" \
  --auto-add-overlay

echo "==> javac"
find "$APP/java" "$B/gen" -name '*.java' > "$B/sources.txt"
# java.* vem do próprio JDK (o android.jar só tem stubs); android.* e org.json vêm do android.jar
javac -encoding UTF-8 -source 8 -target 8 -Xlint:-options -nowarn \
  -classpath "$PLATFORM" \
  -d "$B/classes" @"$B/sources.txt"

echo "==> d8 (dex)"
find "$B/classes" -name '*.class' > "$B/classes.txt"
[ -s "$B/classes.txt" ] || { echo "ERRO: nenhuma classe compilada"; exit 1; }
"$BT/d8" --release --lib "$PLATFORM" --min-api "$MIN_SDK" --output "$B/dex" @"$B/classes.txt"

echo "==> empacotando classes.dex"
( cd "$B/dex" && zip -q -j "$OLDPWD/$B/base.apk" classes.dex )
# v2.2.0: bibliotecas nativas do Linux embutido (proot + loader + libs do Termux, e
# libs do projeto) vão em lib/<abi>/ sem compressão; o Android extrai para
# nativeLibraryDir (o único lugar de onde o app pode executar código no Android 10+).
if [ -d "$APP/jniLibs" ]; then
  echo "==> empacotando libs nativas (jniLibs)"
  ( cd "$APP/jniLibs" && find lib -type f | sort | zip -q -0 -@ "$OLDPWD/$B/base.apk" )
fi

echo "==> zipalign"
"$BT/zipalign" -f -p 4 "$B/base.apk" "$B/aligned.apk"

echo "==> apksigner (keystore $KS, alias $KS_ALIAS)"
"$BT/apksigner" sign \
  --ks "$KS" --ks-key-alias "$KS_ALIAS" \
  --ks-pass "pass:$KS_PASS" --key-pass "pass:$KS_PASS" \
  --min-sdk-version "$MIN_SDK" \
  --out "$OUT" "$B/aligned.apk"

echo "==> verificando assinatura"
"$BT/apksigner" verify --print-certs "$OUT" | head -6
echo "==> badging"
"$BT/aapt2" dump badging "$OUT" | grep -E "^package:|^sdkVersion|^targetSdkVersion|^application-label|^launchable-activity" || true
ls -lh "$OUT"
echo "OK: $OUT"
