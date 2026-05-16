package com.vedicmeet.user;

import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.Promise;
import com.android.installreferrer.api.InstallReferrerClient;
import com.android.installreferrer.api.InstallReferrerStateListener;
import com.android.installreferrer.api.ReferrerDetails;
import android.util.Log;
import android.content.SharedPreferences;
import android.content.Context;

public class InstallReferrerModule extends ReactContextBaseJavaModule {
    private static final String MODULE_NAME = "InstallReferrer";
    private ReactApplicationContext reactContext;

    public InstallReferrerModule(ReactApplicationContext reactContext) {
        super(reactContext);
        this.reactContext = reactContext;
    }

    @Override
    public String getName() {
        return MODULE_NAME;
    }

    @ReactMethod
    public void getReferrer(Promise promise) {
        try {
            InstallReferrerClient referrerClient = InstallReferrerClient.newBuilder(reactContext).build();
            
            referrerClient.startConnection(new InstallReferrerStateListener() {
                @Override
                public void onInstallReferrerSetupFinished(int responseCode) {
                    switch (responseCode) {
                        case InstallReferrerClient.InstallReferrerResponse.OK:
                            try {
                                ReferrerDetails response = referrerClient.getInstallReferrer();
                                String referrerUrl = response.getInstallReferrer();
                                long referrerClickTime = response.getReferrerClickTimestampSeconds();
                                long appInstallTime = response.getInstallBeginTimestampSeconds();
                                
                                Log.d(MODULE_NAME, "Referrer: " + referrerUrl);
                                Log.d(MODULE_NAME, "Click Time: " + referrerClickTime);
                                Log.d(MODULE_NAME, "Install Time: " + appInstallTime);
                                
                                promise.resolve(referrerUrl != null ? referrerUrl : "");
                                referrerClient.endConnection();
                            } catch (Exception e) {
                                Log.e(MODULE_NAME, "Error getting referrer: " + e.getMessage());
                                promise.reject("REFERRER_ERROR", "Failed to get referrer: " + e.getMessage(), e);
                                referrerClient.endConnection();
                            }
                            break;
                            
                        case InstallReferrerClient.InstallReferrerResponse.FEATURE_NOT_SUPPORTED:
                            Log.w(MODULE_NAME, "Install Referrer API not supported");
                            promise.resolve("");
                            break;
                            
                        case InstallReferrerClient.InstallReferrerResponse.SERVICE_UNAVAILABLE:
                            Log.w(MODULE_NAME, "Install Referrer service unavailable");
                            promise.resolve("");
                            break;
                            
                        default:
                            Log.w(MODULE_NAME, "Install Referrer response: " + responseCode);
                            promise.resolve("");
                            break;
                    }
                }

                @Override
                public void onInstallReferrerServiceDisconnected() {
                    Log.w(MODULE_NAME, "Install Referrer service disconnected");
                    promise.resolve("");
                }
            });
        } catch (Exception e) {
            Log.e(MODULE_NAME, "Error initializing referrer client: " + e.getMessage());
            promise.reject("INIT_ERROR", "Failed to initialize referrer client: " + e.getMessage(), e);
        }
    }

    /**
     * Get referrer from SharedPreferences (stored by InstallReferrerReceiver)
     * This is useful for testing with adb broadcast
     */
    @ReactMethod
    public void getReferrerFromPrefs(Promise promise) {
        try {
            SharedPreferences prefs = reactContext.getSharedPreferences("referrer_prefs", Context.MODE_PRIVATE);
            String referrer = prefs.getString("install_referrer", null);
            Log.d(MODULE_NAME, "Referrer from SharedPreferences: " + (referrer != null ? referrer : "null"));
            promise.resolve(referrer != null ? referrer : "");
        } catch (Exception e) {
            Log.e(MODULE_NAME, "Error getting referrer from prefs: " + e.getMessage());
            promise.reject("PREF_ERROR", "Failed to get referrer from prefs: " + e.getMessage(), e);
        }
    }
}

