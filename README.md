# RupeeLedger (Android + Web)

This project is pre-configured to build directly into an offline Android APK using **Code on the Go** (Gradle 9.6.1 / AGP 9.3.1 / JDK 21) — no Node.js is required on your phone.

## Build in Code on the Go

1. Open this project folder in **Code on the Go**.
2. Wait for Gradle sync to finish.
3. Tap **Build / Run** to compile and install the **RupeeLedger** APK.

All web assets are already pre-bundled inside `app/src/main/assets/www/` and served locally using Android's `WebViewAssetLoader`, so:
- Loans, edits, EMI payments, and theme preferences persist offline in `localStorage`.
- **Export JSON** opens Android's native Save dialog.
- **Import JSON** opens Android's native file picker.
- Light/dark mode automatically updates the Android status and navigation bars.

## Android Project Files Used by Code on the Go

- `settings.gradle.kts`
- `build.gradle.kts`
- `gradle.properties`
- `gradle/wrapper/gradle-wrapper.properties`
- `app/build.gradle.kts`
- `app/proguard-rules.pro`
- `app/src/main/AndroidManifest.xml`
- `app/src/main/java/com/rupeeledger/app/MainActivity.kt`
- `app/src/main/res/`
- `app/src/main/assets/www/` (compiled app bundle)

## Updating Web UI (Optional, on a computer or CI)

The React/Vite source files (`src/`, `index.html`, `package.json`, `vite.config.ts`, `tsconfig.json`) are only needed if you modify the UI or rebuild in GitHub Actions (`.github/workflows/build.yml`). Running `npm run build` automatically refreshes `app/src/main/assets/www/`.
