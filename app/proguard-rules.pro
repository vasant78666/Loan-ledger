# Keep JavaScript bridge methods exposed to the local WebView
-keepclassmembers class com.rupeeledger.app.MainActivity$AndroidBridge {
    @android.webkit.JavascriptInterface <methods>;
}
