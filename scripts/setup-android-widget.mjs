import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const androidAppDir = path.join(root, 'android', 'app', 'src', 'main');
const packagePath = path.join(androidAppDir, 'java', 'com', 'hisabkitab', 'expensetracker');
const widgetSrcDir = path.join(root, 'android-widget');

if (!fs.existsSync(androidAppDir)) {
  throw new Error('android/ directory does not exist. Run "npx cap add android" first.');
}

// 1. Copy Java sources for the home screen widget, dialog, storage, and Capacitor plugin
fs.mkdirSync(packagePath, { recursive: true });
const javaFiles = fs.readdirSync(path.join(widgetSrcDir, 'java'));
for (const file of javaFiles) {
  if (file.endsWith('.java')) {
    fs.copyFileSync(
      path.join(widgetSrcDir, 'java', file),
      path.join(packagePath, file)
    );
  }
}

// 2. Copy Android widget layouts, drawables, XML metadata, and values
const resSrc = path.join(widgetSrcDir, 'res');
const resDest = path.join(androidAppDir, 'res');
fs.cpSync(resSrc, resDest, { recursive: true, force: true });

// 3. Register HisabWidgetPlugin & HisabBiometricPlugin in MainActivity.java
const mainActivityPath = path.join(packagePath, 'MainActivity.java');
const mainActivitySource = `package com.hisabkitab.expensetracker;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(HisabWidgetPlugin.class);
        registerPlugin(HisabBiometricPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
`;
fs.writeFileSync(mainActivityPath, mainActivitySource, 'utf8');

// 4. Patch versionCode, versionName, and androidx.biometric dependency in app/build.gradle
const parsedVersionCode = Number.parseInt(process.env.ANDROID_VERSION_CODE || '', 10);
const versionCode = Number.isFinite(parsedVersionCode) && parsedVersionCode >= 100 ? parsedVersionCode : 100;
const versionName = (process.env.ANDROID_VERSION_NAME || '1.0.0').replace(/"/g, '');

const buildGradlePath = path.join(root, 'android', 'app', 'build.gradle');
if (fs.existsSync(buildGradlePath)) {
  let gradleContent = fs.readFileSync(buildGradlePath, 'utf8');
  gradleContent = gradleContent
    .replace(/versionCode\s+\d+/, `versionCode ${versionCode}`)
    .replace(/versionName\s+"[^"]*"/, `versionName "${versionName}"`);

  if (!gradleContent.includes('HISAB_RELEASE_KEYSTORE')) {
    gradleContent = gradleContent.replace(
      '    buildTypes {',
      `    signingConfigs {
        debug {
            def customDebugKeystore = System.getenv("HISAB_DEBUG_KEYSTORE")
            if (customDebugKeystore != null && file(customDebugKeystore).exists()) {
                storeFile file(customDebugKeystore)
                storePassword System.getenv("HISAB_DEBUG_KEYSTORE_PASSWORD") ?: "android"
                keyAlias System.getenv("HISAB_DEBUG_KEY_ALIAS") ?: "androiddebugkey"
                keyPassword System.getenv("HISAB_DEBUG_KEY_PASSWORD") ?: "android"
            }
        }
        release {
            def customReleaseKeystore = System.getenv("HISAB_RELEASE_KEYSTORE")
            if (customReleaseKeystore != null && file(customReleaseKeystore).exists()) {
                storeFile file(customReleaseKeystore)
                storePassword System.getenv("HISAB_RELEASE_KEYSTORE_PASSWORD") ?: "hisab-kitab-release-key"
                keyAlias System.getenv("HISAB_RELEASE_KEY_ALIAS") ?: "hisabkitab"
                keyPassword System.getenv("HISAB_RELEASE_KEY_PASSWORD") ?: "hisab-kitab-release-key"
            }
        }
    }
    buildTypes {`
    );

    gradleContent = gradleContent.replace(
      /buildTypes\s*\{\s*release\s*\{/,
      `buildTypes {
        release {
            if (signingConfigs.release.storeFile != null) {
                signingConfig signingConfigs.release
            }`
    );
  }

  if (!gradleContent.includes('androidx.biometric:biometric')) {
    gradleContent = gradleContent.replace(
      'dependencies {',
      'dependencies {\n    implementation "androidx.biometric:biometric:1.1.0"'
    );
  }
  fs.writeFileSync(buildGradlePath, gradleContent, 'utf8');
}

const proguardPath = path.join(root, 'android', 'app', 'proguard-rules.pro');
if (fs.existsSync(proguardPath)) {
  let proguard = fs.readFileSync(proguardPath, 'utf8');
  if (!proguard.includes('com.hisabkitab.expensetracker')) {
    proguard += `
# Keep Hisab Kitab native plugins, widgets, and QuickLogActivity under R8 release shrinking
-keepattributes *Annotation*
-keep class com.hisabkitab.expensetracker.** { *; }
-keepclassmembers class com.hisabkitab.expensetracker.** { *; }
`;
    fs.writeFileSync(proguardPath, proguard, 'utf8');
  }
}

// 5. Patch AndroidManifest.xml with USE_BIOMETRIC, QuickLogActivity, and widget receivers
const manifestPath = path.join(androidAppDir, 'AndroidManifest.xml');
let manifest = fs.readFileSync(manifestPath, 'utf8');

if (!manifest.includes('android.permission.USE_BIOMETRIC')) {
  manifest = manifest.replace(
    '</manifest>',
    '    <uses-permission android:name="android.permission.USE_BIOMETRIC" />\n</manifest>'
  );
}

if (!manifest.includes('ExpenseWidgetProvider')) {
  const widgetDeclarations = `
        <activity
            android:name=".QuickLogActivity"
            android:exported="false"
            android:excludeFromRecents="true"
            android:taskAffinity=""
            android:theme="@style/HisabQuickDialogTheme"
            android:windowSoftInputMode="stateVisible|adjustResize" />

        <receiver
            android:name=".ExpenseWidgetProvider"
            android:exported="true"
            android:label="@string/app_name">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
                <action android:name="com.hisabkitab.expensetracker.ACTION_QUICK_LOG" />
            </intent-filter>
            <meta-data
                android:name="android.appwidget.provider"
                android:resource="@xml/hisab_widget_info" />
        </receiver>

        <receiver
            android:name=".QuickLogWidget1x1Provider"
            android:exported="true"
            android:label="@string/widget_1x1_label">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
            </intent-filter>
            <meta-data
                android:name="android.appwidget.provider"
                android:resource="@xml/hisab_widget_1x1_info" />
        </receiver>
    </application>`;

  if (!manifest.includes('</application>')) {
    throw new Error('Could not find </application> closing tag in AndroidManifest.xml');
  }
  manifest = manifest.replace('</application>', widgetDeclarations);
}

fs.writeFileSync(manifestPath, manifest, 'utf8');

console.log(
  `Configured Hisab Kitab Android widgets, biometric lock plugin, and version v${versionName} (${versionCode}).`
);
