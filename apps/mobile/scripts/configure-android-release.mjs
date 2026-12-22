import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const androidRoot = resolve(__dirname, "../src-tauri/gen/android");

if (!existsSync(androidRoot)) {
  throw new Error(
    `Android project directory not found at ${androidRoot}. Run 'npx tauri android init --ci' first.`
  );
}

// 1. Solid #202945 adaptive icon background (replaces default Android green grid)
const bgPath = resolve(androidRoot, "app/src/main/res/drawable/ic_launcher_background.xml");
mkdirSync(dirname(bgPath), { recursive: true });
writeFileSync(
  bgPath,
  `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="#202945"
        android:pathData="M0,0h108v108h-108z" />
</vector>
`,
  "utf8"
);

// 2. Harden AndroidManifest.xml (allowBackup=false + legacy storage write permission for Android <= 9)
const manifestPath = resolve(androidRoot, "app/src/main/AndroidManifest.xml");
let manifest = readFileSync(manifestPath, "utf8");
if (/android:allowBackup="[^"]*"/.test(manifest)) {
  manifest = manifest.replace(/android:allowBackup="[^"]*"/, 'android:allowBackup="false"');
} else {
  manifest = manifest.replace("<application", '<application\n        android:allowBackup="false"');
}
const legacyWritePerm =
  '<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28" />';
if (!manifest.includes("android.permission.WRITE_EXTERNAL_STORAGE")) {
  manifest = manifest.replace(
    '<uses-permission android:name="android.permission.INTERNET" />',
    `<uses-permission android:name="android.permission.INTERNET" />\n    ${legacyWritePerm}`
  );
}
writeFileSync(manifestPath, manifest, "utf8");

// 2b. Install native MediaStore wallpaper saver bridge in MainActivity.kt
const mainActivityPath = resolve(
  androidRoot,
  "app/src/main/java/app/stoa/companion/MainActivity.kt"
);
mkdirSync(dirname(mainActivityPath), { recursive: true });
writeFileSync(
  mainActivityPath,
  `package app.stoa.companion

import android.content.ContentValues
import android.media.MediaScannerConnection
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import java.io.File
import java.io.FileOutputStream

class StoaAndroidBridge(private val activity: MainActivity) {
  @JavascriptInterface
  fun saveImage(base64Png: String, fileName: String): String {
    return try {
      val cleanBase64 = base64Png.substringAfter("base64,", base64Png).trim()
      val bytes = Base64.decode(cleanBase64, Base64.DEFAULT)
      if (bytes.isEmpty()) {
        return "ERROR:Empty image payload"
      }
      val safeBase = fileName.replace(Regex("[^a-zA-Z0-9._-]"), "-").take(80)
      val safeName = if (safeBase.endsWith(".png", ignoreCase = true)) safeBase else "\${safeBase}.png"

      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        val resolver = activity.contentResolver
        val values = ContentValues().apply {
          put(MediaStore.Images.Media.DISPLAY_NAME, safeName)
          put(MediaStore.Images.Media.MIME_TYPE, "image/png")
          put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/STOA")
          put(MediaStore.Images.Media.IS_PENDING, 1)
        }
        val uri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)
          ?: return "ERROR:Could not create gallery entry"
        resolver.openOutputStream(uri)?.use { out ->
          out.write(bytes)
          out.flush()
        } ?: run {
          resolver.delete(uri, null, null)
          return "ERROR:Could not open gallery output stream"
        }
        values.clear()
        values.put(MediaStore.Images.Media.IS_PENDING, 0)
        resolver.update(uri, values, null, null)
        "OK"
      } else {
        @Suppress("DEPRECATION")
        val picturesDir = File(
          Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES),
          "STOA"
        )
        if (!picturesDir.exists() && !picturesDir.mkdirs()) {
          return "ERROR:Could not create Pictures/STOA folder"
        }
        val target = File(picturesDir, safeName)
        FileOutputStream(target).use { out ->
          out.write(bytes)
          out.flush()
        }
        MediaScannerConnection.scanFile(
          activity,
          arrayOf(target.absolutePath),
          arrayOf("image/png"),
          null
        )
        "OK"
      }
    } catch (ex: Exception) {
      "ERROR:\${ex.message ?: "Failed to save image"}"
    }
  }
}

class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
  }

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    webView.addJavascriptInterface(StoaAndroidBridge(this), "StoaAndroidBridge")
  }
}
`,
  "utf8"
);

// 3. Configure release keystore signing & non-cleartext defaultConfig in app/build.gradle.kts
const gradlePath = resolve(androidRoot, "app/build.gradle.kts");
let gradle = readFileSync(gradlePath, "utf8");

const signingEnvVarsBlock = `val keystorePath = System.getenv("STOA_KEYSTORE_PATH")
val keystorePassword = System.getenv("STOA_KEYSTORE_PASSWORD")
val keyAliasEnv = System.getenv("STOA_KEY_ALIAS")
val keyPasswordEnv = System.getenv("STOA_KEY_PASSWORD")
val hasReleaseSigning = !keystorePath.isNullOrBlank() &&
    !keystorePassword.isNullOrBlank() &&
    !keyAliasEnv.isNullOrBlank() &&
    !keyPasswordEnv.isNullOrBlank() &&
    file(keystorePath).exists()

`;

if (!gradle.includes("STOA_KEYSTORE_PATH")) {
  if (!gradle.includes("android {")) {
    throw new Error("Could not find 'android {' block in app/build.gradle.kts");
  }
  gradle = gradle.replace("android {", `${signingEnvVarsBlock}android {`);
}

if (!gradle.includes("signingConfigs {")) {
  if (!gradle.includes("    buildTypes {")) {
    throw new Error("Could not find 'buildTypes {' block in app/build.gradle.kts");
  }
  const signingConfigsBlock = `    signingConfigs {
        if (hasReleaseSigning) {
            create("release") {
                storeFile = file(keystorePath!!)
                storePassword = keystorePassword
                keyAlias = keyAliasEnv
                keyPassword = keyPasswordEnv
                enableV1Signing = true
                enableV2Signing = true
                enableV3Signing = true
            }
        }
    }
`;
  gradle = gradle.replace("    buildTypes {", `${signingConfigsBlock}    buildTypes {`);
}

if (!gradle.includes('signingConfig = signingConfigs.getByName("release")')) {
  const releaseStart = '        getByName("release") {';
  if (!gradle.includes(releaseStart)) {
    throw new Error('Could not find release buildType in app/build.gradle.kts');
  }
  gradle = gradle.replace(
    releaseStart,
    `${releaseStart}
            if (hasReleaseSigning) {
                signingConfig = signingConfigs.getByName("release")
            }`
  );
}

if (/defaultConfig\s*\{[\s\S]*?manifestPlaceholders\["usesCleartextTraffic"\]\s*=\s*"true"/.test(gradle)) {
  gradle = gradle.replace(
    /(defaultConfig\s*\{[\s\S]*?)manifestPlaceholders\["usesCleartextTraffic"\]\s*=\s*"true"/,
    '$1manifestPlaceholders["usesCleartextTraffic"] = "false"'
  );
} else if (!gradle.includes('manifestPlaceholders["usesCleartextTraffic"]')) {
  gradle = gradle.replace(
    "    defaultConfig {",
    '    defaultConfig {\n        manifestPlaceholders["usesCleartextTraffic"] = "false"'
  );
}

writeFileSync(gradlePath, gradle, "utf8");
console.log("Configured Android release settings in", androidRoot);
