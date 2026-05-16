package com.vedicmeet.user;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;
import android.content.SharedPreferences;

public class InstallReferrerReceiver extends BroadcastReceiver {
    private static final String TAG = "InstallReferrerReceiver";
    private static final String PREFS_NAME = "referrer_prefs";
    private static final String KEY_REFERRER = "install_referrer";

    @Override
    public void onReceive(Context context, Intent intent) {
        // Always log that receiver was triggered
        Log.i(TAG, "=== InstallReferrerReceiver triggered ===");
        
        if (intent == null) {
            Log.w(TAG, "Received null intent");
            return;
        }

        String action = intent.getAction();
        Log.i(TAG, "Received broadcast with action: " + action);
        Log.i(TAG, "Intent extras: " + (intent.getExtras() != null ? intent.getExtras().toString() : "null"));

        if ("com.android.vending.INSTALL_REFERRER".equals(action)) {
            String referrer = intent.getStringExtra("referrer");
            Log.i(TAG, "Referrer string: " + (referrer != null ? referrer : "null"));
            
            if (referrer != null && !referrer.isEmpty()) {
                Log.i(TAG, "✅ Install referrer received: " + referrer);
                
                // Store referrer in SharedPreferences for later retrieval
                try {
                    SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
                    prefs.edit().putString(KEY_REFERRER, referrer).apply();
                    Log.i(TAG, "✅ Referrer saved to SharedPreferences");
                } catch (Exception e) {
                    Log.e(TAG, "❌ Error saving referrer: " + e.getMessage(), e);
                }
            } else {
                Log.w(TAG, "⚠️ Received empty or null referrer");
            }
        } else {
            Log.w(TAG, "⚠️ Received unexpected action: " + action);
        }
        
        Log.i(TAG, "=== InstallReferrerReceiver finished ===");
    }
}

