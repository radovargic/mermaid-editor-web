#!/bin/bash
# Zostaví "Mermaid Editor Web.app" (s pribaleným priečinkom web/) a DMG na distribúciu.
# Spustenie: dvojklik vo Finderi alebo ./packaging/build_dmg.command
# Verzia: premenná prostredia VERSION (v GitHub Actions z tagu), inak súbor VERSION v koreni repozitára.
# Výstup: dist/MermaidEditorWeb-<verzia>.dmg
set -euo pipefail

APP_NAME="Mermaid Editor Web"
BUNDLE_ID="local.mermaid-editor-web"

PKG_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(dirname "$PKG_DIR")"
WEB="$ROOT/web"
DIST="$ROOT/dist"

VERSION="${VERSION:-$(tr -d '[:space:]' < "$ROOT/VERSION")}"
VERSION="${VERSION#v}"
DMG="$DIST/MermaidEditorWeb-$VERSION.dmg"
echo "==> Verzia $VERSION"

BUILD="$(mktemp -d "${TMPDIR:-/tmp}/mermaid-dmg.XXXXXX")"
trap 'rm -rf "$BUILD"' EXIT
STAGE="$BUILD/stage"
APP="$STAGE/$APP_NAME.app"
mkdir -p "$STAGE" "$DIST"

echo "==> Aplikácia"
osacompile -o "$APP" "$PKG_DIR/launcher.applescript"
cp "$PKG_DIR/applet.icns" "$APP/Contents/Resources/applet.icns"
# web bez .DS_Store a iných skrytých súborov
rsync -a --exclude '.*' "$WEB/" "$APP/Contents/Resources/web/"

PL="$APP/Contents/Info.plist"
plutil -replace CFBundleIdentifier -string "$BUNDLE_ID" "$PL"
plutil -replace CFBundleName -string "$APP_NAME" "$PL"
plutil -replace CFBundleShortVersionString -string "$VERSION" "$PL"
plutil -replace CFBundleVersion -string "$VERSION" "$PL"
plutil -replace OSAAppletShowStartupScreen -bool NO "$PL"
plutil -replace NSAppleEventsUsageDescription -string "Mermaid Editor Web otvára editor v prehliadači." "$PL"

xattr -cr "$APP"
codesign --force --deep -s - "$APP"
codesign -v "$APP"

echo "==> DMG"
ln -s /Applications "$STAGE/Applications"
cp "$PKG_DIR/PRECITAJ_MA.txt" "$STAGE/PRECITAJ_MA.txt"
rm -f "$DMG"
# hdiutil občas zlyhá s "Resource busy" (najmä v CI), preto niekoľko pokusov
for i in 1 2 3 4 5; do
  if hdiutil create -volname "$APP_NAME" -srcfolder "$STAGE" -fs HFS+ -format UDZO -ov "$DMG" >/dev/null; then
    break
  fi
  [ "$i" -eq 5 ] && { echo "hdiutil create zlyhal" >&2; exit 1; }
  echo "hdiutil zlyhal, skúšam znova ($i)…"; sleep 3
done

echo "Hotovo: $DMG"
ls -lh "$DMG"
