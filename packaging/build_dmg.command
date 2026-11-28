#!/bin/bash
# Builds "Mermaid Editor Web.app" (with the web/ folder bundled inside) and a DMG for distribution.
# Run: double-click in Finder or ./packaging/build_dmg.command
# Version: the VERSION environment variable (set from the tag in GitHub Actions), otherwise the VERSION file in the repo root.
# Output: dist/MermaidEditorWeb-<version>.dmg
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
echo "==> Version $VERSION"

BUILD="$(mktemp -d "${TMPDIR:-/tmp}/mermaid-dmg.XXXXXX")"
trap 'rm -rf "$BUILD"' EXIT
STAGE="$BUILD/stage"
APP="$STAGE/$APP_NAME.app"
mkdir -p "$STAGE" "$DIST"

echo "==> App"
osacompile -o "$APP" "$PKG_DIR/launcher.applescript"
cp "$PKG_DIR/applet.icns" "$APP/Contents/Resources/applet.icns"
# web without .DS_Store and other hidden files
rsync -a --exclude '.*' "$WEB/" "$APP/Contents/Resources/web/"
# the version shown in the app header
printf "window.APP_VERSION = '%s';\n" "$VERSION" > "$APP/Contents/Resources/web/version.js"

PL="$APP/Contents/Info.plist"
plutil -replace CFBundleIdentifier -string "$BUNDLE_ID" "$PL"
plutil -replace CFBundleName -string "$APP_NAME" "$PL"
plutil -replace CFBundleShortVersionString -string "$VERSION" "$PL"
plutil -replace CFBundleVersion -string "$VERSION" "$PL"
plutil -replace OSAAppletShowStartupScreen -bool NO "$PL"
plutil -replace NSAppleEventsUsageDescription -string "Mermaid Editor Web opens the editor in a web browser." "$PL"

xattr -cr "$APP"
codesign --force --deep -s - "$APP"
codesign -v "$APP"

echo "==> DMG"
ln -s /Applications "$STAGE/Applications"
cp "$PKG_DIR/README.txt" "$STAGE/README.txt"
cp "$PKG_DIR/PRECITAJ_MA.txt" "$STAGE/PRECITAJ_MA.txt"
rm -f "$DMG"
# hdiutil sometimes fails with "Resource busy" (especially in CI), so retry a few times
for i in 1 2 3 4 5; do
  if hdiutil create -volname "$APP_NAME" -srcfolder "$STAGE" -fs HFS+ -format UDZO -ov "$DMG" >/dev/null; then
    break
  fi
  [ "$i" -eq 5 ] && { echo "hdiutil create failed" >&2; exit 1; }
  echo "hdiutil failed, retrying ($i)…"; sleep 3
done

echo "Done: $DMG"
ls -lh "$DMG"
