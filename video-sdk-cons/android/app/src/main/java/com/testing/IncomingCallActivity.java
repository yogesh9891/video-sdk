package com.vedicmeet.consultant;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.TextView;
import android.graphics.Color;
import android.view.Gravity;
import android.widget.LinearLayout;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.media.MediaPlayer;
import android.media.AudioManager;
import android.os.Build;
import android.util.Log;
import android.content.Context;
import android.app.KeyguardManager;
import android.os.Handler;
import android.os.Looper;
import org.json.JSONObject;
import java.io.IOException;
import java.util.concurrent.TimeUnit;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;
import android.widget.ImageView;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import java.io.InputStream;
import java.net.URL;
import android.graphics.drawable.GradientDrawable;
import android.graphics.Outline;
import android.graphics.Typeface;
import android.view.ViewOutlineProvider;
import android.view.KeyEvent;

public class IncomingCallActivity extends Activity {
    private static final String TAG = "IncomingCallActivity";
    private static final String ACTION_ANSWER = "ANSWER_CALL";
    private static final String ACTION_DECLINE = "DECLINE_CALL";
    private static MediaPlayer mediaPlayer;
    private static Vibrator vibrator;
    private PowerManager.WakeLock wakeLock;
    private String callData;
    private String callerName = "Unknown Caller";
    private String roomId = null;
    private Handler timeoutHandler;
    private Runnable timeoutRunnable;
    private static final int RING_TIMEOUT_SECONDS = 60;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        
        Log.d(TAG, "IncomingCallActivity onCreate called");
        
        // Initialize timeout handler
        timeoutHandler = new Handler(Looper.getMainLooper());
        
        // Get call data from intent
        Intent intent = getIntent();
        callData = intent.getStringExtra("callData");
        
        // Also check for notifee data
        if (callData == null) {
            callData = intent.getStringExtra("notifee_data");
        }
        
        if (callData == null) {
            // Try to get data from notification extras
            Bundle extras = intent.getExtras();
            if (extras != null) {
                callData = extras.getString("callData");
            }
        }
        
        if (callData != null) {
            try {
                JSONObject jsonData = new JSONObject(callData);
                callerName = jsonData.optString("callerName", "Unknown Caller");
                roomId = jsonData.optString("callId", null);
                Log.d(TAG, "Caller name: " + callerName + ", Room ID: " + roomId);
            } catch (Exception e) {
                Log.e(TAG, "Error parsing call data: " + e.getMessage());
                e.printStackTrace();
            }
        }

        // Check if this is an answer or decline action
        String action = intent.getAction();
        String notifeeAction = intent.getStringExtra("notifee_action");
        
        if (ACTION_ANSWER.equals(action) || "answer".equals(notifeeAction)) {
            Log.d(TAG, "Handling answer call action");
            handleAnswerCall();
            return;
        } else if (ACTION_DECLINE.equals(action) || "decline".equals(notifeeAction)) {
            Log.d(TAG, "Handling decline call action");
            handleDeclineCall();
            return;
        }

        Log.d(TAG, "Setting up incoming call screen");
        
        // Wake up the device FIRST before setting up UI
        wakeUpDevice();
        
        // Set up the activity for lock screen display
        setupLockScreenActivity();
        
        // Create the UI
        createIncomingCallUI();
        
        // Start ringing and vibration
        startRingtone();
        startVibration();
        
        // Start 60-second timeout
        startRingTimeout();
        
        Log.d(TAG, "Incoming call screen setup complete");
    }

    private void startRingTimeout() {
        Log.d(TAG, "Starting " + RING_TIMEOUT_SECONDS + "-second ring timeout");
        
        timeoutRunnable = new Runnable() {
            @Override
            public void run() {
                Log.d(TAG, "Ring timeout reached, auto-declining call");
                handleDeclineCall();
            }
        };
        
        timeoutHandler.postDelayed(timeoutRunnable, RING_TIMEOUT_SECONDS * 1000L);
    }

    private void cancelRingTimeout() {
        if (timeoutHandler != null && timeoutRunnable != null) {
            timeoutHandler.removeCallbacks(timeoutRunnable);
            Log.d(TAG, "Ring timeout cancelled");
        }
    }

    private void setupLockScreenActivity() {
        Log.d(TAG, "Setting up lock screen activity");
        
        // Make the activity show over lock screen with ALL possible flags
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
            Log.d(TAG, "Using new API for lock screen display");
        }
        
        // Add ALL possible window flags for maximum compatibility
        getWindow().addFlags(
            WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED |
            WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON |
            WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON |
            WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD |
            WindowManager.LayoutParams.FLAG_ALLOW_LOCK_WHILE_SCREEN_ON |
            WindowManager.LayoutParams.FLAG_IGNORE_CHEEK_PRESSES
        );
        
        // Set full screen
        getWindow().setFlags(
            WindowManager.LayoutParams.FLAG_FULLSCREEN,
            WindowManager.LayoutParams.FLAG_FULLSCREEN
        );
        
        // Additional flags for better wake-up behavior
        getWindow().addFlags(
            WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED |
            WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON |
            WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON |
            WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
        );
        
        Log.d(TAG, "Lock screen activity setup complete");
    }

    private void createIncomingCallUI() {
        Log.d(TAG, "Creating incoming call UI");
        
        // Create main layout with new theme
        LinearLayout mainLayout = new LinearLayout(this);
        mainLayout.setOrientation(LinearLayout.VERTICAL);
        mainLayout.setGravity(Gravity.CENTER);
        mainLayout.setBackgroundColor(Color.parseColor("#F6F6F6")); // New theme background
        mainLayout.setPadding(40, 80, 40, 80);

        // VEDIC MEET text at the very top with primary color
        TextView vedicMeetText = new TextView(this);
        vedicMeetText.setText("VEDIC MEET");
        vedicMeetText.setTextSize(32);
        vedicMeetText.setTextColor(Color.parseColor("#C92F38")); // Primary color
        vedicMeetText.setGravity(Gravity.CENTER);
        vedicMeetText.setPadding(0, 0, 0, 60);
        vedicMeetText.setTypeface(null, Typeface.BOLD);

        // Circular profile image container with shadow effect
        LinearLayout imageContainer = new LinearLayout(this);
        imageContainer.setOrientation(LinearLayout.VERTICAL);
        imageContainer.setGravity(Gravity.CENTER);
        
        // Add elevation for shadow effect
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            imageContainer.setElevation(20f);
        }
        
        LinearLayout.LayoutParams containerParams = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.WRAP_CONTENT, 
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        containerParams.gravity = Gravity.CENTER_HORIZONTAL;
        containerParams.bottomMargin = 40;
        imageContainer.setLayoutParams(containerParams);

        // Circular profile image (bigger size)
        ImageView profileImage = new ImageView(this);
        profileImage.setImageResource(R.drawable.ic_call_answer); // Default placeholder
        profileImage.setLayoutParams(new LinearLayout.LayoutParams(200, 200)); // Bigger size
        profileImage.setScaleType(ImageView.ScaleType.CENTER_CROP);
        
        // Make it circular with border
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            profileImage.setClipToOutline(true);
            profileImage.setOutlineProvider(new ViewOutlineProvider() {
                @Override
                public void getOutline(View view, Outline outline) {
                    outline.setOval(0, 0, view.getWidth(), view.getHeight());
                }
            });
        }
        
        // Create circular background with border
        GradientDrawable circleBackground = new GradientDrawable();
        circleBackground.setShape(GradientDrawable.OVAL);
        circleBackground.setColor(Color.WHITE);
        circleBackground.setStroke(8, Color.parseColor("#C92F38")); // Primary color border
        profileImage.setBackground(circleBackground);
        
        // Center the image
        LinearLayout.LayoutParams imageParams = new LinearLayout.LayoutParams(200, 200);
        imageParams.gravity = Gravity.CENTER_HORIZONTAL;
        profileImage.setLayoutParams(imageParams);

        // Add image to container
        imageContainer.addView(profileImage);

        // Load image from URL if available
        loadProfileImage(profileImage);

        // Caller name text below image with better styling
        TextView callerNameText = new TextView(this);
        callerNameText.setText(callerName);
        callerNameText.setTextSize(28);
        callerNameText.setTextColor(Color.parseColor("#333333")); // Dark text
        callerNameText.setGravity(Gravity.CENTER);
        callerNameText.setPadding(0, 0, 0, 20);
        callerNameText.setTypeface(null, Typeface.BOLD);

        // Incoming call text with better styling
        TextView incomingText = new TextView(this);
        incomingText.setText("Incoming Call");
        incomingText.setTextSize(18);
        incomingText.setTextColor(Color.parseColor("#666666")); // Medium gray
        incomingText.setGravity(Gravity.CENTER);
        incomingText.setPadding(0, 0, 0, 80);
        incomingText.setTypeface(null, Typeface.NORMAL);

        // Button container for horizontal layout with better spacing
        LinearLayout buttonContainer = new LinearLayout(this);
        buttonContainer.setOrientation(LinearLayout.HORIZONTAL);
        buttonContainer.setGravity(Gravity.CENTER);
        buttonContainer.setPadding(10, 20, 10, 50); // Increased bottom padding for shadow space

        // Answer button (left) with green color
        Button answerButton = new Button(this);
        answerButton.setText("View Caller");
        answerButton.setTextSize(18);
        answerButton.setTextColor(Color.WHITE);
        answerButton.setTypeface(null, Typeface.NORMAL);
        answerButton.setPadding(30, 20, 40, 20); // Reduced vertical padding
        
        // Create elegant background for answer button
        GradientDrawable answerButtonBg = new GradientDrawable();
        answerButtonBg.setShape(GradientDrawable.RECTANGLE);
        answerButtonBg.setCornerRadius(60);
        answerButtonBg.setColor(Color.parseColor("#B02020"));
        answerButton.setBackground(answerButtonBg);
        
        // Removed elevation to prevent shadow cutting
        
        LinearLayout.LayoutParams answerParams = new LinearLayout.LayoutParams(0, 120); // Increased height
        answerParams.weight = 1;
        answerParams.rightMargin = 20;
        answerButton.setLayoutParams(answerParams);

        // Decline button (right) with red color
        Button declineButton = new Button(this);
        declineButton.setText("Decline");
        declineButton.setTextSize(18);
        declineButton.setTextColor(Color.parseColor("#B02020"));
        declineButton.setTypeface(null, Typeface.NORMAL);
        declineButton.setPadding(30, 20, 40, 20); // Reduced vertical padding
        
        // Create elegant background for decline button
        GradientDrawable declineButtonBg = new GradientDrawable();
        declineButtonBg.setShape(GradientDrawable.RECTANGLE);
        declineButtonBg.setCornerRadius(60);
        declineButtonBg.setColor(Color.parseColor("#F3E8E8"));
        declineButton.setBackground(declineButtonBg);
        
        // Removed elevation to prevent shadow cutting
        
        LinearLayout.LayoutParams declineParams = new LinearLayout.LayoutParams(0, 120); // Increased height
        declineParams.weight = 1;
        declineParams.leftMargin = 20;
        declineButton.setLayoutParams(declineParams);

        // Add click listeners
        answerButton.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                Log.d(TAG, "Answer button clicked");
                handleAnswerCall();
            }
        });

        declineButton.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                Log.d(TAG, "Decline button clicked");
                handleDeclineCall();
            }
        });

        // Add views to button container
        buttonContainer.addView(answerButton);
        buttonContainer.addView(declineButton);

        // Add all views to main layout
        mainLayout.addView(vedicMeetText);
        mainLayout.addView(imageContainer);
        mainLayout.addView(callerNameText);
        mainLayout.addView(incomingText);
        mainLayout.addView(buttonContainer);

        setContentView(mainLayout);
        Log.d(TAG, "Incoming call UI created successfully");
    }

    private void loadProfileImage(final ImageView imageView) {
        try {
            if (callData != null) {
                JSONObject jsonData = new JSONObject(callData);
                // Fix: Check for both callerImage and imageUrl fields
                String imageUrl = jsonData.optString("callerImage", null);
                if (imageUrl == null || imageUrl.isEmpty()) {
                    imageUrl = jsonData.optString("imageUrl", null);
                }
                
                if (imageUrl != null && !imageUrl.isEmpty()) {
                    final String finalImageUrl = imageUrl;
                    Log.d(TAG, "Loading profile image from URL: " + finalImageUrl);
                    
                    // Load image in background thread
                    new Thread(new Runnable() {
                        @Override
                        public void run() {
                            try {
                                URL url = new URL(finalImageUrl);
                                InputStream inputStream = url.openConnection().getInputStream();
                                final Bitmap bitmap = BitmapFactory.decodeStream(inputStream);
                                
                                // Update UI on main thread
                                runOnUiThread(new Runnable() {
                                    @Override
                                    public void run() {
                                        if (bitmap != null) {
                                            imageView.setImageBitmap(bitmap);
                                            Log.d(TAG, "Profile image loaded successfully");
                                        } else {
                                            Log.e(TAG, "Failed to decode image from URL");
                                        }
                                    }
                                });
                                
                            } catch (Exception e) {
                                Log.e(TAG, "Error loading profile image: " + e.getMessage());
                                e.printStackTrace();
                            }
                        }
                    }).start();
                } else {
                    Log.d(TAG, "No image URL provided, using default icon");
                }
            }
        } catch (Exception e) {
            Log.e(TAG, "Error parsing call data for image: " + e.getMessage());
        }
    }

    private void startRingtone() {
        Log.d(TAG, "Starting ringtone using ReactNativeUtils");
        try {
            // Use ReactNativeUtils methods instead of local implementation
            ReactNativeUtils.startRingtone(this);
        } catch (Exception e) {
            Log.e(TAG, "Error starting ringtone: " + e.getMessage());
            e.printStackTrace();
        }
    }

    private void startVibration() {
        Log.d(TAG, "Starting vibration using ReactNativeUtils");
        try {
            // Use ReactNativeUtils methods instead of local implementation
            ReactNativeUtils.startVibration(this);
        } catch (Exception e) {
            Log.e(TAG, "Error starting vibration: " + e.getMessage());
            e.printStackTrace();
        }
    }

    private void stopRingtone() {
        Log.d(TAG, "Stopping ringtone using ReactNativeUtils");
        try {
            // Use ReactNativeUtils methods instead of local implementation
            ReactNativeUtils.stopRingtone();
        } catch (Exception e) {
            Log.e(TAG, "Error stopping ringtone: " + e.getMessage());
            e.printStackTrace();
        }
    }

    private void stopVibration() {
        Log.d(TAG, "Stopping vibration using ReactNativeUtils");
        try {
            // Use ReactNativeUtils methods instead of local implementation
            ReactNativeUtils.stopVibration();
        } catch (Exception e) {
            Log.e(TAG, "Error stopping vibration: " + e.getMessage());
            e.printStackTrace();
        }
    }

    private void stopRingtoneAndVibration() {
        Log.d(TAG, "Stopping ringtone and vibration using ReactNativeUtils");
        try {
            // Use ReactNativeUtils combined method for efficiency
            ReactNativeUtils.stopRingtoneAndVibration();
        } catch (Exception e) {
            Log.e(TAG, "Error stopping ringtone and vibration: " + e.getMessage());
            e.printStackTrace();
        }
    }

    private void wakeUpDevice() {
        Log.d(TAG, "Waking up device with enhanced methods");
        
        try {
            // Method 1: Power Manager Wake Lock
            PowerManager powerManager = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (powerManager != null) {
                wakeLock = powerManager.newWakeLock(
                    PowerManager.FULL_WAKE_LOCK |
                    PowerManager.ACQUIRE_CAUSES_WAKEUP |
                    PowerManager.ON_AFTER_RELEASE,
                    "VedicMeet:IncomingCallWakeLock"
                );
                wakeLock.acquire(60*1000L); // 60 seconds
                Log.d(TAG, "Power Manager wake lock acquired");
            }
            
            // Method 2: Keyguard Manager (for newer Android versions)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
                KeyguardManager keyguardManager = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
                if (keyguardManager != null && keyguardManager.isKeyguardLocked()) {
                    Log.d(TAG, "Keyguard is locked, attempting to dismiss");
                }
            }
            
            // Method 3: Force screen on through window manager
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            
            // Method 4: Additional wake-up flags
            getWindow().addFlags(
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED |
                WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
            );
            
            Log.d(TAG, "Device wake-up methods completed");
            
        } catch (Exception e) {
            Log.e(TAG, "Error in wakeUpDevice: " + e.getMessage());
            e.printStackTrace();
        }
    }

    private void handleAnswerCall() {
        Log.d(TAG, "Handling answer call");
        
        // Cancel timeout
        cancelRingTimeout();
        
        // Stop ringtone and vibration
        stopRingtoneAndVibration();
        
        // Release wake lock
        if (wakeLock != null && wakeLock.isHeld()) {
            wakeLock.release();
        }

        // Cancel the notification
        try {
            ReactNativeUtils.cancelNotification(this);
            Log.d(TAG, "Notification cancelled on answer");
        } catch (Exception e) {
            Log.e(TAG, "Error cancelling notification: " + e.getMessage());
        }

        // Reset call notification active flag
        try {
            ReactNativeUtils.stopRingtoneAndVibration();
        } catch (Exception e) {
            Log.e(TAG, "Error stopping ringtone and vibration: " + e.getMessage());
        }

        // Open the main app
        try {
            Intent mainAppIntent = new Intent(this, com.vedicmeet.consultant.MainActivity.class);
            mainAppIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            mainAppIntent.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP);
            mainAppIntent.putExtra("callAction", "answer");
            mainAppIntent.putExtra("callData", callData);
            startActivity(mainAppIntent);
            Log.d(TAG, "Main app launched for answered call");
        } catch (Exception e) {
            Log.e(TAG, "Error launching main app: " + e.getMessage());
        }

        // Send result back to React Native
        Intent resultIntent = new Intent();
        resultIntent.putExtra("action", "answer");
        resultIntent.putExtra("callData", callData);
        setResult(RESULT_OK, resultIntent);
        
        finish();
    }

    private void handleDeclineCall() {
        Log.d(TAG, "Handling decline call");
        
        // Cancel timeout
        cancelRingTimeout();
        
        // Stop ringtone and vibration
        stopRingtoneAndVibration();
        
        // Release wake lock
        if (wakeLock != null && wakeLock.isHeld()) {
            wakeLock.release();
        }

        // Cancel the notification
        try {
            ReactNativeUtils.cancelNotification(this);
            Log.d(TAG, "Notification cancelled on decline");
        } catch (Exception e) {
            Log.e(TAG, "Error cancelling notification: " + e.getMessage());
        }

        // Reset call notification active flag
        try {
            ReactNativeUtils.stopRingtoneAndVibration();
        } catch (Exception e) {
            Log.e(TAG, "Error stopping ringtone and vibration: " + e.getMessage());
        }

        // Make API call to decline the call
        if (roomId != null) {
            makeDeclineApiCall(roomId);
        } else {
            Log.w(TAG, "No room ID available for API call");
        }

        // Send result back to React Native
        Intent resultIntent = new Intent();
        resultIntent.putExtra("action", "decline");
        resultIntent.putExtra("callData", callData);
        setResult(RESULT_OK, resultIntent);
        
        finish();
    }

    private void makeDeclineApiCall(String roomId) {
        Log.d(TAG, "Making decline API call for room: " + roomId);
        
        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    OkHttpClient client = new OkHttpClient.Builder()
                        .connectTimeout(10, TimeUnit.SECONDS)
                        .readTimeout(10, TimeUnit.SECONDS)
                        .writeTimeout(10, TimeUnit.SECONDS)
                        .build();

                    String url = "https://api.vedicmeet.com/session?roomID=" + roomId;
                    Log.d(TAG, "API URL: " + url);

                    Request request = new Request.Builder()
                        .url(url)
                        .delete() // Using DELETE method for declining
                        .build();

                    Response response = client.newCall(request).execute();
                    
                    if (response.isSuccessful()) {
                        Log.d(TAG, "Decline API call successful: " + response.code());
                    } else {
                        Log.e(TAG, "Decline API call failed: " + response.code() + " - " + response.message());
                    }
                    
                    response.close();
                    
                } catch (IOException e) {
                    Log.e(TAG, "Error making decline API call: " + e.getMessage());
                } catch (Exception e) {
                    Log.e(TAG, "Unexpected error in decline API call: " + e.getMessage());
                }
            }
        }).start();
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        Log.d(TAG, "IncomingCallActivity onDestroy");
        
        // Cancel timeout
        cancelRingTimeout();
        
        // Stop ringtone and vibration
        stopRingtoneAndVibration();
        
        // Release wake lock
        if (wakeLock != null && wakeLock.isHeld()) {
            wakeLock.release();
        }
    }

    @Override
    public void onBackPressed() {
        // Prevent back button from closing the activity
        // User must either answer or decline
        Log.d(TAG, "Back button pressed - ignoring");
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        // Stop ringtone on individual volume down OR power button press
        if (keyCode == KeyEvent.KEYCODE_VOLUME_DOWN) {
            Log.d(TAG, "Volume down button pressed - stopping ringtone");
            stopRingtoneAndVibration();
            return true; // Consume the event
        } else if (keyCode == KeyEvent.KEYCODE_POWER) {
            Log.d(TAG, "Power button pressed - stopping ringtone");
            stopRingtoneAndVibration();
            return true; // Consume the event
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    public boolean onKeyUp(int keyCode, KeyEvent event) {
        // Also handle power button on key up (some devices trigger this instead)
        if (keyCode == KeyEvent.KEYCODE_POWER) {
            Log.d(TAG, "Power button released - stopping ringtone");
            stopRingtoneAndVibration();
            return true; // Consume the event
        }
        return super.onKeyUp(keyCode, event);
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        // Catch power button events that might not trigger onKeyDown/onKeyUp
        if (event.getKeyCode() == KeyEvent.KEYCODE_POWER) {
            Log.d(TAG, "Power button event dispatched - stopping ringtone");
            stopRingtoneAndVibration();
            return true; // Consume the event
        }
        return super.dispatchKeyEvent(event);
    }
} 