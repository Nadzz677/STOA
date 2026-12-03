$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:NDK_HOME = "$env:LOCALAPPDATA\Android\Sdk\ndk\28.2.13676358"
$env:PATH = "$env:USERPROFILE\.cargo\bin;$env:LOCALAPPDATA\Android\Sdk\platform-tools;$env:PATH"

$adb = Join-Path $env:ANDROID_HOME "platform-tools\adb.exe"
if (Test-Path $adb) {
    $devices = & $adb devices | Select-String "\bdevice$"
    if ($devices) {
        & $adb reverse tcp:8080 tcp:8080 | Out-Null
        Write-Host "Forwarded Android device port 8080 -> host stoa-api:8080"
    }
}

Set-Location (Join-Path $PSScriptRoot "..\apps\mobile")
npm run tauri android dev
