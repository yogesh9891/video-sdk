package com.vedicmeet.user;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import androidx.core.app.NotificationCompat;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.bridge.Arguments;
import org.json.JSONObject;
import android.provider.Settings;
import android.net.Uri;
import android.util.Log;

public class ReactNativeUtils extends ReactContextBaseJavaModule {
    private final ReactApplicationContext reactContext;
    private static final String CHANNEL_ID = "incoming_calls";
    private static final int NOTIFICATION_ID = 1;
    private static final String ACTION_ANSWER = "ANSWER_CALL";
    private static final String ACTION_DECLINE = "DECLINE_CALL";
    private static MediaPlayer mediaPlayer;
    private static Vibrator vibrator;
    private static NotificationManager notificationManager;
    private static boolean isCallNotificationActive = false;

    public ReactNativeUtils(ReactApplicationContext reactContext) {
        super(reactContext);
        this.reactContext = reactContext;
        Log.d("ReactNativeUtils", "=== ReactNativeUtils constructor called ===");
        Log.d("ReactNativeUtils", "reactContext is null: " + (reactContext == null));
        createNotificationChannel();
        Log.d("ReactNativeUtils", "=== ReactNativeUtils constructor completed ===");
    }

    @Override
    public String getName() {
        Log.d("ReactNativeUtils", "getName() called, returning: ReactNativeUtils");
        return "ReactNativeUtils";
    }

    private void createNotificationChannel() {
        Log.d("ReactNativeUtils", "=== createNotificationChannel START ===");
        Log.d("ReactNativeUtils", "Android SDK version: " + Build.VERSION.SDK_INT);
        
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Log.d("ReactNativeUtils", "Creating notification channel for Android O+");
            AudioAttributes attributes = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build();

            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "Incoming Calls",
                NotificationManager.IMPORTANCE_HIGH
            );
            channel.setImportance(NotificationManager.IMPORTANCE_HIGH);
            channel.enableLights(true);
            channel.enableVibration(true);
            channel.setLockscreenVisibility(NotificationCompat.VISIBILITY_PUBLIC);
            channel.setBypassDnd(true);
            channel.setSound(null, attributes);
            channel.setVibrationPattern(new long[]{0, 1000, 500, 1000});
            channel.setShowBadge(true);
            
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) { // API 29
                channel.setAllowBubbles(true);
            }
            
            notificationManager = 
                (NotificationManager) reactContext.getSystemService(Context.NOTIFICATION_SERVICE);
            
            if (notificationManager != null) {
                notificationManager.createNotificationChannel(channel);
                Log.d("ReactNativeUtils", "Notification channel created successfully");
                Log.d("ReactNativeUtils", "Channel ID: " + CHANNEL_ID);
            } else {
                Log.e("ReactNativeUtils", "Failed to get NotificationManager service!");
            }
        } else {
            Log.d("ReactNativeUtils", "Android version < O, getting NotificationManager directly");
            notificationManager = 
                (NotificationManager) reactContext.getSystemService(Context.NOTIFICATION_SERVICE);
            if (notificationManager == null) {
                Log.e("ReactNativeUtils", "Failed to get NotificationManager service!");
            } else {
                Log.d("ReactNativeUtils", "NotificationManager obtained successfully");
            }
        }
        Log.d("ReactNativeUtils", "=== createNotificationChannel END ===");
    }

    public static void startRingtone(Context context) {
        try {
            Log.d("ReactNativeUtils", "Starting ringtone and vibration");
            
            // Stop any existing ringtone first
            if (mediaPlayer != null) {
                stopRingtone();
            }

            // Check if context is valid
            if (context == null) {
                Log.e("ReactNativeUtils", "Context is null, cannot start ringtone");
                return;
            }

            // Check if ringtone file exists
            try {
                android.content.res.AssetFileDescriptor afd = context.getResources().openRawResourceFd(R.raw.ringtone);
                if (afd == null) {
                    Log.e("ReactNativeUtils", "Ringtone file not found: R.raw.ringtone");
                    return;
                }
                afd.close();
                Log.d("ReactNativeUtils", "Ringtone file found and accessible");
            } catch (Exception e) {
                Log.e("ReactNativeUtils", "Error accessing ringtone file: " + e.getMessage());
                return;
            }

            // Initialize MediaPlayer with the ringtone (using the working approach)
            mediaPlayer = MediaPlayer.create(context, R.raw.ringtone);
            if (mediaPlayer == null) {
                Log.e("ReactNativeUtils", "Failed to create MediaPlayer with ringtone");
                return;
            }

            // Use STREAM_MUSIC instead of STREAM_RING (this is the key fix!)
            mediaPlayer.setAudioStreamType(AudioManager.STREAM_MUSIC);
            
            // Set volume to maximum
            AudioManager audioManager = (AudioManager) context.getSystemService(Context.AUDIO_SERVICE);
            if (audioManager != null) {
                int maxVolume = audioManager.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
                int currentVolume = audioManager.getStreamVolume(AudioManager.STREAM_MUSIC);
                audioManager.setStreamVolume(AudioManager.STREAM_MUSIC, maxVolume, 0);
                Log.d("ReactNativeUtils", "Set music volume to maximum: " + maxVolume + " (was: " + currentVolume + ")");
            }

            // Configure MediaPlayer for looping
            mediaPlayer.setLooping(true);
            mediaPlayer.setVolume(1.0f, 1.0f);
            
            // Set completion listener for error handling
            mediaPlayer.setOnCompletionListener(mp -> {
                Log.d("ReactNativeUtils", "Ringtone completed, restarting...");
                if (mediaPlayer != null && mediaPlayer.isPlaying()) {
                    mediaPlayer.start();
                }
            });
            
            // Set error listener
            mediaPlayer.setOnErrorListener((mp, what, extra) -> {
                Log.e("ReactNativeUtils", "MediaPlayer error: what=" + what + ", extra=" + extra);
                return false;
            });
            
            // Start playing immediately (like testSimpleRingtone)
            mediaPlayer.start();
            Log.d("ReactNativeUtils", "Ringtone started successfully");

            // Auto stop after 60 seconds
            new android.os.Handler().postDelayed(() -> {
                Log.d("ReactNativeUtils", "Auto-stopping ringtone after 60 seconds");
                stopRingtone();
                stopVibration();
            }, 60000);

        } catch (Exception e) {
            Log.e("ReactNativeUtils", "Error starting ringtone: " + e.getMessage());
            e.printStackTrace();
        }
    }

    public static void startVibration(Context context) {
        try {
            Log.d("ReactNativeUtils", "Starting vibration");
            vibrator = (Vibrator) context.getSystemService(Context.VIBRATOR_SERVICE);
            if (vibrator == null) {
                Log.e("ReactNativeUtils", "Vibrator service not available");
                return;
            }

            // Check if device has vibrator
            if (!vibrator.hasVibrator()) {
                Log.w("ReactNativeUtils", "Device does not have vibrator");
                return;
            }

            // Create a pattern for vibration (1 second on, 1 second off)
            long[] pattern = {0, 1000, 1000};

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                VibrationEffect effect = VibrationEffect.createWaveform(pattern, 0);
                vibrator.vibrate(effect);
                Log.d("ReactNativeUtils", "Vibration started with VibrationEffect");
            } else {
                vibrator.vibrate(pattern, 0);
                Log.d("ReactNativeUtils", "Vibration started with legacy method");
            }
        } catch (Exception e) {
            Log.e("ReactNativeUtils", "Error starting vibration: " + e.getMessage());
            e.printStackTrace();
        }
    }

    public static void startRingtoneAndVibration(Context context) {
        startRingtone(context);
        startVibration(context);
    }

    private void startRingtone() {
        startRingtone(reactContext);
    }

    private void startVibration() {
        startVibration(reactContext);
    }

    public static void stopVibration() {
        try {
            if (vibrator != null) {
                vibrator.cancel();
                vibrator = null;
                Log.d("ReactNativeUtils", "Vibration stopped");
            }
        } catch (Exception e) {
            Log.e("ReactNativeUtils", "Error stopping vibration: " + e.getMessage());
            e.printStackTrace();
        }
    }

    public static void stopRingtone() {
        try {
            if (mediaPlayer != null) {
                if (mediaPlayer.isPlaying()) {
                    mediaPlayer.stop();
                    Log.d("ReactNativeUtils", "Ringtone stopped");
                }
                mediaPlayer.release();
                mediaPlayer = null;
                Log.d("ReactNativeUtils", "MediaPlayer released");
            }
            stopVibration();
        } catch (Exception e) {
            Log.e("ReactNativeUtils", "Error stopping ringtone: " + e.getMessage());
            e.printStackTrace();
        }
    }

    public static void stopRingtoneAndVibration() {
        stopRingtone();
        stopVibration();
    }

    @ReactMethod
    public void isBatteryOptimizationBlocking(Promise promise) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                PowerManager powerManager = (PowerManager) reactContext.getSystemService(Context.POWER_SERVICE);
                String packageName = reactContext.getPackageName();
                boolean isIgnoring = powerManager.isIgnoringBatteryOptimizations(packageName);
                
                WritableMap result = Arguments.createMap();
                result.putBoolean("isBlocking", !isIgnoring);
                result.putBoolean("isIgnoring", isIgnoring);
                result.putString("packageName", packageName);
                promise.resolve(result);
            } else {
                WritableMap result = Arguments.createMap();
                result.putBoolean("isBlocking", false);
                result.putBoolean("isIgnoring", true);
                result.putString("packageName", reactContext.getPackageName());
                promise.resolve(result);
            }
        } catch (Exception e) {
            promise.reject("BATTERY_CHECK_ERROR", "Failed to check battery optimization: " + e.getMessage());
        }
    }


    // Private helper method that contains the actual implementation
    private void openIncomingCallInternal(String callData, Promise promise) {
        try {
            Log.d("ReactNativeUtils", "=== openIncomingCallInternal START ===");
            Log.d("ReactNativeUtils", "callData: " + callData);
            Log.d("ReactNativeUtils", "promise is null: " + (promise == null));
            Log.d("ReactNativeUtils", "isCallNotificationActive: " + isCallNotificationActive);
            Log.d("ReactNativeUtils", "notificationManager is null: " + (notificationManager == null));
            
            // Check for existing notifications before creating new ones
            if (isCallNotificationActive) {
                Log.w("ReactNativeUtils", "Call notification already active, skipping duplicate");
                if (promise != null) {
                    WritableMap result = Arguments.createMap();
                    result.putBoolean("success", false);
                    result.putString("message", "Call notification already active");
                    promise.resolve(result);
                }
                return;
            }
            
            JSONObject jsonData = new JSONObject(callData);
            String callerName = jsonData.optString("callerName", "Unknown Caller");
            Log.d("ReactNativeUtils", "Caller name: " + callerName);
            Log.d("ReactNativeUtils", "Call ID: " + jsonData.optString("callId", "N/A"));

            // Check if battery optimization is blocking
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                PowerManager powerManager = (PowerManager) reactContext.getSystemService(Context.POWER_SERVICE);
                String packageName = reactContext.getPackageName();
                boolean isIgnoring = powerManager.isIgnoringBatteryOptimizations(packageName);
                Log.d("ReactNativeUtils", "Battery optimization check - isIgnoring: " + isIgnoring);
                
                if (!isIgnoring) {
                    Log.w("ReactNativeUtils", "Battery optimization is blocking the app");
                    if (promise != null) {
                        WritableMap result = Arguments.createMap();
                        result.putBoolean("success", false);
                        result.putString("message", "Battery optimization is blocking the app. Please disable battery optimization for this app.");
                        promise.resolve(result);
                    }
                    return;
                }
            }

            // Cancel any existing notifications first to prevent duplicates
            if (notificationManager != null) {
                notificationManager.cancelAll();
                Log.d("ReactNativeUtils", "Cancelled all existing notifications");
            } else {
                Log.e("ReactNativeUtils", "notificationManager is NULL! Cannot show notification");
                if (promise != null) {
                    WritableMap result = Arguments.createMap();
                    result.putBoolean("success", false);
                    result.putString("message", "Notification manager not available");
                    promise.reject("NOTIFICATION_ERROR", "Notification manager not available");
                }
                return;
            }
            
            // Set flag when notification is shown
            isCallNotificationActive = true;
            Log.d("ReactNativeUtils", "Set isCallNotificationActive = true");

            // Wake up the device
            Log.d("ReactNativeUtils", "Acquiring wake lock");
            PowerManager powerManager = (PowerManager) reactContext.getSystemService(Context.POWER_SERVICE);
            PowerManager.WakeLock wakeLock = powerManager.newWakeLock(
                PowerManager.FULL_WAKE_LOCK |
                PowerManager.ACQUIRE_CAUSES_WAKEUP |
                PowerManager.ON_AFTER_RELEASE,
                "VedicMeet:IncomingCallWakeLock"
            );
            wakeLock.acquire(60*1000L);
            Log.d("ReactNativeUtils", "Wake lock acquired");

            // Start ringing
            Log.d("ReactNativeUtils", "Starting ringtone");
            startRingtone(reactContext);

            // Create full screen intent for IncomingCallActivity
            Intent fullScreenIntent = new Intent(reactContext, IncomingCallActivity.class);
            fullScreenIntent.addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK |
                Intent.FLAG_ACTIVITY_CLEAR_TOP |
                Intent.FLAG_ACTIVITY_SINGLE_TOP |
                Intent.FLAG_ACTIVITY_REORDER_TO_FRONT
            );
            fullScreenIntent.putExtra("callData", callData);

            PendingIntent fullScreenPendingIntent = PendingIntent.getActivity(
                reactContext,
                0,
                fullScreenIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            // Create answer intent
            Intent answerIntent = new Intent(reactContext, IncomingCallActivity.class);
            answerIntent.setAction(ACTION_ANSWER);
            answerIntent.putExtra("callData", callData);
            answerIntent.putExtra("acceptCall", true);
            answerIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent answerPendingIntent = PendingIntent.getActivity(
                reactContext,
                1,
                answerIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            // Create decline intent
            Intent declineIntent = new Intent(reactContext, IncomingCallActivity.class);
            declineIntent.setAction(ACTION_DECLINE);
            declineIntent.putExtra("callData", callData);
            declineIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent declinePendingIntent = PendingIntent.getActivity(
                reactContext,
                2,
                declineIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            // Build the notification
            NotificationCompat.Builder builder = new NotificationCompat.Builder(reactContext, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_call_answer)
                .setContentTitle(callerName)
                .setContentText("Incoming Call")
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_CALL)
                .setFullScreenIntent(fullScreenPendingIntent, true)
                .setAutoCancel(true)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setOngoing(true)
                .setOnlyAlertOnce(false)
                .setDefaults(NotificationCompat.DEFAULT_ALL)
                .addAction(R.drawable.ic_call_answer, "Answer", answerPendingIntent)
                .addAction(R.drawable.ic_call_decline, "Decline", declinePendingIntent);

            // Show the notification
            Log.d("ReactNativeUtils", "Showing notification with ID: " + NOTIFICATION_ID);
            notificationManager.notify(NOTIFICATION_ID, builder.build());
            Log.d("ReactNativeUtils", "Incoming call notification displayed with buttons");
            Log.d("ReactNativeUtils", "=== openIncomingCallInternal SUCCESS ===");
            
            if (promise != null) {
                WritableMap result = Arguments.createMap();
                result.putBoolean("success", true);
                result.putString("message", "Incoming call notification sent");
                promise.resolve(result);
                Log.d("ReactNativeUtils", "Promise resolved with success");
            }

        } catch (Exception e) {
            Log.e("ReactNativeUtils", "=== ERROR in openIncomingCallInternal ===");
            Log.e("ReactNativeUtils", "Error message: " + e.getMessage());
            Log.e("ReactNativeUtils", "Error class: " + e.getClass().getName());
            e.printStackTrace();
            // Reset the flag on error
            isCallNotificationActive = false;
            Log.d("ReactNativeUtils", "Reset isCallNotificationActive = false due to error");
            if (promise != null) {
                promise.reject("INCOMING_CALL_ERROR", "Failed to open incoming call: " + e.getMessage());
                Log.d("ReactNativeUtils", "Promise rejected");
            }
        }
    }

    @ReactMethod
    public void openIncomingCall(String callData, Promise promise) {
        Log.d("ReactNativeUtils", ">>> openIncomingCall called with Promise <<<");
        Log.d("ReactNativeUtils", "callData length: " + (callData != null ? callData.length() : 0));
        openIncomingCallInternal(callData, promise);
    }

    @ReactMethod
    public void openIncomingCall(String callData) {
        // React Native bridge doesn't support method overloading properly
        // This method is kept for backward compatibility but internally calls the helper
        // with a null promise (no callback)
        Log.d("ReactNativeUtils", ">>> openIncomingCall called without Promise <<<");
        Log.d("ReactNativeUtils", "callData length: " + (callData != null ? callData.length() : 0));
        openIncomingCallInternal(callData, null);
    }

    @ReactMethod
    public void stopIncomingCall() {
        Log.d("ReactNativeUtils", "Stopping incoming call - cleaning up everything");
        
        // Stop ringtone and vibration
        stopRingtoneAndVibration();
        
        // Cancel the notification
        if (notificationManager != null) {
            notificationManager.cancel(NOTIFICATION_ID);
            notificationManager.cancelAll(); // Also cancel all to be safe
            Log.d("ReactNativeUtils", "All notifications cancelled");
        }
        
        // Reset the call notification active flag
        isCallNotificationActive = false;
        Log.d("ReactNativeUtils", "Call notification stopped and flag reset");
    }

    @ReactMethod
    public void resetCallNotificationFlag() {
        Log.d("ReactNativeUtils", ">>> resetCallNotificationFlag called <<<");
        Log.d("ReactNativeUtils", "Previous flag value: " + isCallNotificationActive);
        isCallNotificationActive = false;
        Log.d("ReactNativeUtils", "New flag value: " + isCallNotificationActive);
    }

    @ReactMethod
    public void requestBatteryOptimizationBypass(Promise promise) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                PowerManager powerManager = (PowerManager) reactContext.getSystemService(Context.POWER_SERVICE);
                String packageName = reactContext.getPackageName();
                
                if (powerManager.isIgnoringBatteryOptimizations(packageName)) {
                    // App is already ignoring battery optimization
                    WritableMap result = Arguments.createMap();
                    result.putBoolean("success", true);
                    result.putString("message", "App is already ignoring battery optimization");
                    promise.resolve(result);
                    return;
                }
                
                // Request to ignore battery optimization
                Intent intent = new Intent();
                intent.setAction(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                intent.setData(Uri.parse("package:" + packageName));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                
                reactContext.startActivity(intent);
                
                WritableMap result = Arguments.createMap();
                result.putBoolean("success", true);
                result.putString("message", "Battery optimization bypass request sent");
                promise.resolve(result);
            } else {
                // For older Android versions, no battery optimization
                WritableMap result = Arguments.createMap();
                result.putBoolean("success", true);
                result.putString("message", "Battery optimization not available on this Android version");
                promise.resolve(result);
            }
        } catch (Exception e) {
            promise.reject("BATTERY_OPTIMIZATION_ERROR", "Failed to request battery optimization bypass: " + e.getMessage());
        }
    }

    @ReactMethod
    public void isBatteryOptimizationGranted(Promise promise) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                PowerManager powerManager = (PowerManager) reactContext.getSystemService(Context.POWER_SERVICE);
                String packageName = reactContext.getPackageName();
                boolean isGranted = powerManager.isIgnoringBatteryOptimizations(packageName);
                
                WritableMap result = Arguments.createMap();
                result.putBoolean("isGranted", isGranted);
                result.putString("packageName", packageName);
                promise.resolve(result);
            } else {
                // For older Android versions, battery optimization is not applicable
                WritableMap result = Arguments.createMap();
                result.putBoolean("isGranted", true);
                result.putString("packageName", reactContext.getPackageName());
                promise.resolve(result);
            }
        } catch (Exception e) {
            promise.reject("BATTERY_OPTIMIZATION_CHECK_ERROR", "Failed to check battery optimization status: " + e.getMessage());
        }
    }

    public static void cancelNotification(Context context) {
        Log.d("ReactNativeUtils", "Cancelling notification");
        if (notificationManager == null) {
            notificationManager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        }
        notificationManager.cancel(NOTIFICATION_ID);
        notificationManager.cancelAll(); // Also cancel all to be safe
        isCallNotificationActive = false; // Reset the flag
        Log.d("ReactNativeUtils", "Notification cancelled and flag reset");
    }
}