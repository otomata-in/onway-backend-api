# ==============================================================================
# Sell-Ox Android R8 / ProGuard Rules (app.sellox.android)
# ==============================================================================

# Preserve line numbers and source file metadata for Play Console crash symbolication
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile

# Preserve annotations, generics, and reflection metadata required by platform channels & JSON/Protobuf
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod

# Keep @Keep-annotated classes and members
-keep class androidx.annotation.Keep
-keep @androidx.annotation.Keep class * { *; }
-keepclasseswithmembers class * {
    @androidx.annotation.Keep <methods>;
}
-keepclasseswithmembers class * {
    @androidx.annotation.Keep <fields>;
}
-keepclasseswithmembers class * {
    @androidx.annotation.Keep <init>(...);
}

# ------------------------------------------------------------------------------
# Flutter Engine, Embedding & Plugin Registrant
# ------------------------------------------------------------------------------
-keep class io.flutter.app.** { *; }
-keep class io.flutter.plugin.** { *; }
-keep class io.flutter.util.** { *; }
-keep class io.flutter.view.** { *; }
-keep class io.flutter.** { *; }
-keep class io.flutter.plugins.** { *; }

# Optional Play Core split-install / deferred component classes referenced by Flutter engine
-dontwarn com.google.android.play.core.**

# ------------------------------------------------------------------------------
# AndroidX Lifecycle
# ------------------------------------------------------------------------------
-keep class androidx.lifecycle.** { *; }

# ------------------------------------------------------------------------------
# flutter_secure_storage / Jetpack EncryptedSharedPreferences / Google Tink
# ------------------------------------------------------------------------------
-keep class com.google.crypto.tink.** { *; }
-keep class com.it_nomads.fluttersecurestorage.** { *; }
-dontwarn com.google.errorprone.annotations.**

# ------------------------------------------------------------------------------
# Firebase (firebase_core, firebase_messaging)
# ------------------------------------------------------------------------------
-keep class com.google.firebase.** { *; }

# ------------------------------------------------------------------------------
# OkHttp / Networking / Platform Channel Annotations
# ------------------------------------------------------------------------------
-keepnames class okhttp3.internal.publicsuffix.PublicSuffixDatabase
-dontwarn okhttp3.**
-dontwarn okio.**
-dontwarn javax.annotation.**
-dontwarn org.codehaus.mojo.animal_sniffer.**
-dontwarn org.conscrypt.**
-dontwarn org.bouncycastle.**
-dontwarn org.openjsse.**
