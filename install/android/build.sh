#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "$0")/../.."
base="$PWD"
src="$base/install/android"
tools="${NIDO_TOOLS:-/tmp/nido-tools}"
keys="${NIDO_KEYS:-$base/.nido-signing}"
work="$(mktemp -d)"
mkdir -p "$keys" "$work/classes" "$work/assets" "$work/dex" "$base/build"
if [ ! -s "$keys/nido.p12" ]; then
  openssl rand -hex 32 > "$keys/password"
  keytool -genkeypair -keystore "$keys/nido.p12" -storetype PKCS12 -storepass:file "$keys/password" -alias nido -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=Nido Local'
fi
variant="${1:-local}"
test "$variant" = local || test "$variant" = internet
test -f "build/$variant/index.html"
cp -R "build/$variant" "$work/assets/www"
manifest="$src/AndroidManifest.xml"
artifact=Nido-Android.apk
host=""
if [ "$variant" = internet ]; then
  host="${EXPO_PUBLIC_SUPABASE_URL#https://}"
  [[ "$host" =~ ^[a-z0-9]{20}\.supabase\.co$ ]]
  [[ "$EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY" =~ ^sb_publishable_[A-Za-z0-9_-]+$ ]]
  grep -Frq "$EXPO_PUBLIC_SUPABASE_URL" "$work/assets/www/_expo"
  grep -Frq "$EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY" "$work/assets/www/_expo"
  artifact=Nido.apk
  node install/personal.mjs
  cp Nido-para-dos.sql "$work/assets/setup.sql"
  sed -e 's/package="app.nido.pareja.local"/package="app.nido.pareja.internet"/' \
    -e 's/android:name="\./android:name="app.nido.pareja.local./g' \
    -e 's/versionCode="4"/versionCode="6"/; s/versionName="0.4.0"/versionName="0.5.1"/' \
    "$manifest" > "$work/AndroidManifest.xml"
  manifest="$work/AndroidManifest.xml"
  python3 - "$work/assets/www/index.html" "$host" <<'PY'
from pathlib import Path
import sys
p=Path(sys.argv[1])
host=sys.argv[2]
csp=f"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' blob: data: https://{host}; media-src 'self' blob: data: https://{host}; connect-src 'self' blob: data: https://{host} wss://{host}; worker-src 'self' blob:; base-uri 'none'; form-action 'none'; frame-src 'none'"
p.write_text(p.read_text().replace('lang="en"','lang="es"').replace('<head>',f'<head><meta http-equiv="Content-Security-Policy" content="{csp}"/>'))
PY
fi
printf 'package app.nido.pareja.local; final class Endpoint { static final String HOST="%s"; }\n' "$host" > "$work/Endpoint.java"
cd "$work"
java -jar "$tools/ecj.jar" -proc:none -1.8 -classpath "$tools/android.jar" -d classes Endpoint.java "$src"/*.java
java -cp "$tools/r8.jar" com.android.tools.r8.D8 --min-api 26 --lib "$tools/android.jar" --output dex classes/app/nido/pareja/local/*.class
"$tools/aapt2" compile --dir "$src/res" -o res.zip
"$tools/aapt2" link --manifest "$manifest" -I "$tools/android.jar" res.zip -A assets -o linked.apk
python3 - <<'PY'
from zipfile import ZipFile,ZIP_STORED,ZIP_DEFLATED
import struct
with ZipFile('linked.apk') as source,ZipFile('aligned.apk','w') as out:
 for info in source.infolist():
  content=source.read(info)
  if info.compress_type==ZIP_STORED:
   n=(-(out.fp.tell()+30+len(info.filename.encode())))%4
   info.extra=struct.pack('<HH',0xaaaa,n)+bytes(n)
  out.writestr(info,content)
 out.write('dex/classes.dex','classes.dex',ZIP_DEFLATED)
PY
signer=(java -cp "$tools/usr/share/java/*" com.android.apksigner.ApkSignerTool)
"${signer[@]}" sign --ks "$keys/nido.p12" --ks-pass "file:$keys/password" --out signed.apk aligned.apk
"${signer[@]}" verify --verbose --print-certs signed.apk
"$tools/aapt2" dump badging signed.apk |sed -n "1,16p"
cp signed.apk "$base/$artifact"
