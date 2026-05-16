# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# Add any project specific keep options here:

# React Native specific rules
-keep class com.facebook.react.** { *; }
-keep class com.facebook.hermes.** { *; }
-keep class com.facebook.jni.** { *; }

# Keep native methods
-keepclassmembers class * {
    native <methods>;
}

# Keep JavaScript interface methods
-keepclassmembers class * {
    @com.facebook.react.bridge.ReactMethod *;
}

# Keep React Native bridge classes
-keep class com.facebook.react.bridge.** { *; }
-keep class com.facebook.react.uimanager.** { *; }
-keep class com.facebook.react.views.** { *; }

# Keep your app's main activity and application class
-keep class com.vedicmeet.consultant.MainActivity { *; }
-keep class com.vedicmeet.consultant.MainApplication { *; }

# Keep Firebase classes (if using Firebase)
-keep class com.google.firebase.** { *; }
-keep class com.google.android.gms.** { *; }

# Keep notification related classes
-keep class * extends android.app.Notification { *; }
-keep class * extends android.app.NotificationManager { *; }

# Keep WebRTC classes (if using WebRTC for calls)
-keep class org.webrtc.** { *; }

# Keep socket.io classes (if using socket.io)
-keep class io.socket.** { *; }

# Keep JSON classes
-keep class com.google.gson.** { *; }
-keep class org.json.** { *; }

# Keep image loading libraries
-keep class com.facebook.imagepipeline.** { *; }
-keep class com.facebook.drawee.** { *; }

# Keep vector icons
-keep class com.oblador.vectoricons.** { *; }

# Keep crash reporting libraries
-keep class com.crashlytics.** { *; }

# Keep audio/video related classes
-keep class * implements android.media.AudioManager$OnAudioFocusChangeListener { *; }
-keep class * implements android.media.MediaPlayer$OnCompletionListener { *; }

# Keep custom native modules
-keep class com.vedicmeet.consultant.** { *; }

# Keep classes that might be accessed via reflection
-keepattributes *Annotation*
-keepattributes SourceFile,LineNumberTable
-keepattributes Signature
-keepattributes Exceptions

# Keep Parcelable classes
-keep class * implements android.os.Parcelable {
    public static final android.os.Parcelable$Creator *;
}

# Keep Serializable classes
-keepclassmembers class * implements java.io.Serializable {
    static final long serialVersionUID;
    private static final java.io.ObjectStreamField[] serialPersistentFields;
    private void writeObject(java.io.ObjectOutputStream);
    private void readObject(java.io.ObjectInputStream);
    java.lang.Object writeReplace();
    java.lang.Object readResolve();
}

# Fix for R8 missing classes with API 35
-dontwarn com.google.devtools.build.android.desugar.runtime.ThrowableExtension
-keep class com.google.devtools.build.android.desugar.runtime.** { *; }

# Keep Agora SDK classes (if using Agora for calls)
-keep class io.agora.** { *; }
-dontwarn io.agora.**

# Additional rules for API 35 compatibility
-keep class androidx.** { *; }
-dontwarn androidx.**

-keep class com.henninghall.date_picker.** { *; }
