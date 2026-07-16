# Build the Android APK and copy it to frontend/public/apk/ for deployment.
# Requires Android SDK (via Android Studio or command-line tools).
#
# Usage:
#   powershell -ExecutionPolicy Bypass -File build-apk.ps1

$ErrorActionPreference = "Stop"

# 1. Build the debug APK
Push-Location android
try {
    # Use gradlew (Linux/macOS) or gradlew.bat (Windows)
    if ($IsLinux -or $IsMacOS) {
        & ./gradlew assembleDebug
    } else {
        & ./gradlew.bat assembleDebug
    }
    if ($LASTEXITCODE -ne 0) { throw "Gradle build failed" }
} finally {
    Pop-Location
}

# 2. Copy the built APK to public/apk/ (so Vite includes it in dist/)
$src = "android/app/build/outputs/apk/debug/app-debug.apk"
$dstDir = "public/apk"
$null = New-Item -ItemType Directory -Path $dstDir -Force
Copy-Item -Path $src -Destination "$dstDir/ikghar.apk" -Force

Write-Host "APK copied to $dstDir/ikghar.apk" -ForegroundColor Green
