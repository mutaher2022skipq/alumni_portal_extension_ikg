#!/usr/bin/env bash
# Build the Android APK and copy it to frontend/public/apk/ for deployment.
# Requires Android SDK (via Android Studio or command-line tools).
set -euo pipefail

cd "$(dirname "$0")/android"

# 1. Build the debug APK
./gradlew assembleDebug

# 2. Copy to Vite's public directory
mkdir -p ../public/apk
cp app/build/outputs/apk/debug/app-debug.apk ../public/apk/ikghar.apk

echo "APK copied to public/apk/ikghar.apk"
