#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
mkdir -p build/test-transport
java -jar "${NIDO_TOOLS:-/tmp/nido-tools}/ecj.jar" -proc:none -17 -d build/test-transport install/android/WifiFrames.java tests/WifiFramesTest.java
java -cp build/test-transport app.nido.pareja.local.WifiFramesTest
