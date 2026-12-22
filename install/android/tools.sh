#!/usr/bin/env bash
# Linux x86_64. Downloads to a private directory without changing system packages.
set -euo pipefail
umask 077
tools="${NIDO_TOOLS:-/tmp/nido-tools}"
mkdir -p "$tools"
cd "$tools"
get(){
 curl --fail --silent --show-error --location "$1" --output "$2"
 printf '%s  %s\n' "$3" "$2" | sha256sum --check -
}
get https://dl.google.com/dl/android/maven2/com/android/tools/build/aapt2/8.7.3-12006047/aapt2-8.7.3-12006047-linux.jar aapt.jar 028916a040b58f34c9c89984e1bc48f8da6581662014f2b66391860def8b9c36
get https://storage.googleapis.com/r8-releases/raw/8.3.37/r8.jar r8.jar 900dfbc649519969fc5a4c7520d6b7355338e565fa1249874e0190b8d61b1199
get https://repo.maven.apache.org/maven2/org/eclipse/jdt/ecj/3.38.0/ecj-3.38.0.jar ecj.jar 97c566b120009c203a2fc8b291f4a9adbc171cf1ccb70f06f6b4e1828c00ce8e
get https://repo.maven.apache.org/maven2/org/robolectric/android-all/12.1-robolectric-8229987/android-all-12.1-robolectric-8229987.jar android.jar 75e7ac8ad3817d4cdfa24c8479ea8244b752575b03122d79d1e5a4f6e4f33879
get https://deb.debian.org/debian/pool/main/a/android-platform-tools-apksig/apksigner_35.0.2-1_all.deb apksigner.deb 5525a18d6a4cbb5025c2f74def51fa170b9eefdb98e3be18bb3d5207ed857797
get https://deb.debian.org/debian/pool/main/a/android-platform-tools-apksig/libapksig-java_35.0.2-1_all.deb libapksig-java.deb 231c0f14ff5362b62bf92cdfdfbad6338f45f8c2e612dc4c1c96b542160ffe2f
unzip -o aapt.jar aapt2
chmod +x aapt2
dpkg-deb -x apksigner.deb .
dpkg-deb -x libapksig-java.deb .
