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

// 2. Harden AndroidManifest.xml (allowBackup=false)
const manifestPath = resolve(androidRoot, "app/src/main/AndroidManifest.xml");
let manifest = readFileSync(manifestPath, "utf8");
if (/android:allowBackup="[^"]*"/.test(manifest)) {
  manifest = manifest.replace(/android:allowBackup="[^"]*"/, 'android:allowBackup="false"');
} else {
  manifest = manifest.replace("<application", '<application\n        android:allowBackup="false"');
}
writeFileSync(manifestPath, manifest, "utf8");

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
