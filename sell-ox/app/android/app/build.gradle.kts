import org.gradle.api.GradleException
import java.io.File
import java.io.FileInputStream
import java.util.Properties

plugins {
    id("com.android.application")
    id("kotlin-android")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

val keystoreProperties = Properties()
val keystorePropertiesFile = rootProject.file("key.properties")
if (keystorePropertiesFile.exists()) {
    FileInputStream(keystorePropertiesFile).use { keystoreProperties.load(it) }
}

val releaseStoreFile: File? =
    keystoreProperties.getProperty("storeFile")
        ?.trim()
        ?.takeIf { it.isNotEmpty() }
        ?.let { path ->
            val candidate = File(path)
            if (candidate.isAbsolute) candidate else rootProject.file(path)
        }
        ?: System.getenv("ANDROID_KEYSTORE_PATH")
            ?.trim()
            ?.takeIf { it.isNotEmpty() }
            ?.let { path ->
                val candidate = File(path)
                if (candidate.isAbsolute) candidate else rootProject.file(path)
            }
        ?: rootProject.file("upload-keystore.jks").takeIf { it.exists() }

val releaseStorePassword: String? =
    keystoreProperties.getProperty("storePassword")?.trim()?.takeIf { it.isNotEmpty() }
        ?: System.getenv("ANDROID_KEYSTORE_PASSWORD")?.trim()?.takeIf { it.isNotEmpty() }

val releaseKeyAlias: String? =
    keystoreProperties.getProperty("keyAlias")?.trim()?.takeIf { it.isNotEmpty() }
        ?: System.getenv("ANDROID_KEY_ALIAS")?.trim()?.takeIf { it.isNotEmpty() }

val releaseKeyPassword: String? =
    keystoreProperties.getProperty("keyPassword")?.trim()?.takeIf { it.isNotEmpty() }
        ?: System.getenv("ANDROID_KEY_PASSWORD")?.trim()?.takeIf { it.isNotEmpty() }
        ?: releaseStorePassword

val hasReleaseKeystore: Boolean =
    releaseStoreFile != null &&
        releaseStoreFile.exists() &&
        !releaseStorePassword.isNullOrBlank() &&
        !releaseKeyAlias.isNullOrBlank() &&
        !releaseKeyPassword.isNullOrBlank()

val requireReleaseSigning: Boolean =
    (project.findProperty("requireReleaseSigning")?.toString()?.equals("true", ignoreCase = true) == true) ||
        (System.getenv("REQUIRE_RELEASE_SIGNING")?.equals("true", ignoreCase = true) == true)

android {
    namespace = "app.sellox.android"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = flutter.ndkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = JavaVersion.VERSION_17.toString()
    }

    defaultConfig {
        applicationId = "app.sellox.android"
        minSdk = 24
        targetSdk = 35
        versionCode = flutter.versionCode
        versionName = flutter.versionName
    }

    signingConfigs {
        if (hasReleaseKeystore) {
            create("release") {
                storeFile = releaseStoreFile
                storePassword = releaseStorePassword
                keyAlias = releaseKeyAlias
                keyPassword = releaseKeyPassword
            }
        }
    }

    flavorDimensions += "env"
    productFlavors {
        create("dev") {
            dimension = "env"
            applicationIdSuffix = ".dev"
            versionNameSuffix = "-dev"
            resValue("string", "app_name", "Sell-Ox Dev")
        }
        create("staging") {
            dimension = "env"
            applicationIdSuffix = ".staging"
            versionNameSuffix = "-staging"
            resValue("string", "app_name", "Sell-Ox Staging")
        }
        create("prod") {
            dimension = "env"
            resValue("string", "app_name", "Sell-Ox")
        }
    }

    buildTypes {
        release {
            signingConfig =
                when {
                    hasReleaseKeystore -> signingConfigs.getByName("release")
                    requireReleaseSigning ->
                        throw GradleException("Release signing credentials missing for Play Store build")
                    else -> signingConfigs.getByName("debug")
                }
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro",
            )
            ndk {
                debugSymbolLevel = "FULL"
            }
        }
    }
}

flutter {
    source = "../.."
}

// Conditional Firebase / Google Services hook:
// Activates automatically once `google-services.json` is provisioned for any flavor
// AND `com.google.gms:google-services` is declared on the Gradle buildscript classpath.
val hasGoogleServicesJson: Boolean =
    file("google-services.json").exists() ||
        file("src/prod/google-services.json").exists() ||
        file("src/staging/google-services.json").exists() ||
        file("src/dev/google-services.json").exists()

if (hasGoogleServicesJson) {
    val isGoogleServicesPluginOnClasspath =
        runCatching {
            buildscript.classLoader.loadClass("com.google.gms.googleservices.GoogleServicesPlugin")
        }.isSuccess
    if (isGoogleServicesPluginOnClasspath) {
        apply(plugin = "com.google.gms.google-services")
    } else {
        logger.lifecycle(
            "Sell-Ox: google-services.json found, skipping com.google.gms.google-services plugin " +
                "until declared in settings.gradle.kts plugins block.",
        )
    }
}
