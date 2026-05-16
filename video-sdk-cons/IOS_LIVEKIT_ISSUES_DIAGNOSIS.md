# iOS LiveKit Issues - Complete Diagnosis & Solutions

## 🔴 Critical Issues Preventing LiveKit from Working on iOS

This document identifies all known issues preventing LiveKit from working properly on iOS for both **User App** and **Consultant App**.

---

## Table of Contents

1. [Missing iOS Native Initialization](#1-missing-ios-native-initialization)
2. [WebRTC Permissions Not Properly Configured](#2-webrtc-permissions-not-properly-configured)
3. [Audio Session Configuration Issues](#3-audio-session-configuration-issues)
4. [Podfile Configuration Gaps](#4-podfile-configuration-gaps)
5. [Background Modes Implementation](#5-background-modes-implementation)
6. [registerGlobals Timing Issues](#6-registerglobals-timing-issues)
7. [Info.plist Missing Entries](#7-infoplist-missing-entries)
8. [WebSocket Connection Issues](#8-websocket-connection-issues)

---

## 1. Missing iOS Native Initialization

### Problem
LiveKit React Native requires **native iOS initialization** in `AppDelegate.m` or `AppDelegate.swift`. The current implementation only calls `registerGlobals()` in JavaScript, which is **insufficient** for iOS.

### Current State
- ✅ `registerGlobals()` called in `index.js` (JavaScript only)
- ❌ **Missing native iOS initialization in AppDelegate**

### Required Fix

**File**: `ios/VedicMeetConsultant/AppDelegate.m` (Consultant App)  
**File**: `ios/VedicMeet/AppDelegate.m` (User App)

**Add this import at the top:**
```objc
#import <LiveKitReactNative/LiveKitReactNative.h>
```

**Add this in `didFinishLaunchingWithOptions` method:**
```objc
- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)launchOptions
{
  // ... existing code ...
  
  // Initialize LiveKit for iOS (REQUIRED)
  [LiveKitReactNative initialize];
  
  // ... rest of existing code ...
  
  return YES;
}
```

**If using Swift (AppDelegate.swift):**
```swift
import LiveKitReactNative

func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
  // ... existing code ...
  
  // Initialize LiveKit for iOS (REQUIRED)
  LiveKitReactNative.initialize()
  
  // ... rest of existing code ...
  
  return true
}
```

### Why This Matters
- iOS requires native module initialization before JavaScript can use WebRTC
- Without this, WebRTC tracks cannot be created
- Connection attempts will fail silently or throw native errors

---

## 2. WebRTC Permissions Not Properly Configured

### Problem
While `Info.plist` has permission descriptions, iOS requires **explicit permission requests** before creating WebRTC tracks. The current code may be attempting to create tracks before permissions are granted.

### Current State
- ✅ `NSCameraUsageDescription` present in Info.plist
- ✅ `NSMicrophoneUsageDescription` present in Info.plist
- ❌ **No explicit permission check before track creation**
- ❌ **No error handling for permission denial**

### Required Fix

**File**: `src/components/LiveKitRoomWrapper.js`

**Add permission check before publishing tracks:**
```javascript
import { Platform, PermissionsAndroid } from 'react-native';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';

const publishTracks = async (room) => {
  try {
    // Check permissions first (iOS requires explicit permission)
    if (Platform.OS === 'ios') {
      const cameraPermission = await check(PERMISSIONS.IOS.CAMERA);
      const micPermission = await check(PERMISSIONS.IOS.MICROPHONE);
      
      if (cameraPermission !== RESULTS.GRANTED && video) {
        const cameraResult = await request(PERMISSIONS.IOS.CAMERA);
        if (cameraResult !== RESULTS.GRANTED) {
          throw new Error('Camera permission denied');
        }
      }
      
      if (micPermission !== RESULTS.GRANTED && audio) {
        const micResult = await request(PERMISSIONS.IOS.MICROPHONE);
        if (micResult !== RESULTS.GRANTED) {
          throw new Error('Microphone permission denied');
        }
      }
    }
    
    // Now proceed with track creation
    if (video) {
      // ... existing video track code ...
    }
    
    if (audio) {
      // ... existing audio track code ...
    }
  } catch (err) {
    console.error('❌ Permission or track creation error:', err);
    throw err;
  }
};
```

### Why This Matters
- iOS blocks WebRTC track creation if permissions aren't explicitly granted
- Silent failures occur if permissions aren't checked
- User experience degrades without proper error messages

---

## 3. Audio Session Configuration Issues

### Problem
iOS has strict **audio session management** requirements. LiveKit needs the audio session configured correctly for both foreground and background operation. The current implementation relies on LiveKit's automatic handling, which may not be sufficient.

### Current State
- ✅ Background modes configured (`audio`, `voip`)
- ❌ **No explicit audio session configuration**
- ❌ **No handling of audio session interruptions**

### Required Fix

**Option 1: Native iOS Audio Session Configuration**

**File**: `ios/VedicMeetConsultant/AppDelegate.m` (or AppDelegate.swift)

**Add AVFoundation import:**
```objc
#import <AVFoundation/AVFoundation.h>
```

**Configure audio session in `didFinishLaunchingWithOptions`:**
```objc
- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)launchOptions
{
  // ... existing code ...
  
  // Configure audio session for LiveKit
  AVAudioSession *audioSession = [AVAudioSession sharedInstance];
  NSError *error = nil;
  
  [audioSession setCategory:AVAudioSessionCategoryPlayAndRecord
                withOptions:AVAudioSessionCategoryOptionDefaultToSpeaker | 
                           AVAudioSessionCategoryOptionAllowBluetooth |
                           AVAudioSessionCategoryOptionAllowBluetoothA2DP
                      error:&error];
  
  if (error) {
    NSLog(@"Failed to set audio session category: %@", error);
  }
  
  [audioSession setActive:YES error:&error];
  if (error) {
    NSLog(@"Failed to activate audio session: %@", error);
  }
  
  // ... rest of code ...
  
  return YES;
}
```

**Option 2: React Native Audio Session (if using react-native-audio-session)**

**File**: `src/components/LiveKitRoomWrapper.js`

```javascript
import { AudioSession } from 'react-native-audio-session'; // If available

useEffect(() => {
  if (Platform.OS === 'ios') {
    AudioSession.setCategory('PlayAndRecord', {
      defaultToSpeaker: true,
      allowBluetooth: true,
    }).catch(err => {
      console.warn('Failed to configure audio session:', err);
    });
  }
}, []);
```

### Why This Matters
- iOS audio session must be configured for WebRTC to work
- Without proper configuration, audio tracks may not capture/play
- Background audio requires specific audio session category

---

## 4. Podfile Configuration Gaps

### Problem
The Podfile may be missing specific configurations required for LiveKit's WebRTC dependencies. Some WebRTC pods require additional build settings.

### Current State
- ✅ Basic Podfile configuration present
- ✅ Permissions setup present
- ❌ **No LiveKit/WebRTC specific pod configurations**
- ❌ **Missing deployment target validation**

### Required Fix

**File**: `ios/Podfile`

**Add LiveKit-specific configurations in `post_install`:**

```ruby
post_install do |installer|
  react_native_post_install(
    installer,
    config[:reactNativePath],
    :mac_catalyst_enabled => false
  )
  
  installer.pods_project.targets.each do |target|
    target.build_configurations.each do |config|
      config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = min_ios_version_supported
      config.build_settings['ENABLE_BITCODE'] = 'NO'
      config.build_settings['SWIFT_VERSION'] = '5.0'
      config.build_settings['CLANG_ENABLE_MODULES'] = 'YES'
      config.build_settings['BUILD_LIBRARY_FOR_DISTRIBUTION'] = 'YES'
      
      # LiveKit/WebRTC specific settings
      if target.name.include?('LiveKit') || target.name.include?('WebRTC')
        config.build_settings['GCC_PREPROCESSOR_DEFINITIONS'] ||= []
        config.build_settings['GCC_PREPROCESSOR_DEFINITIONS'] << 'WEBRTC_IOS=1'
        config.build_settings['OTHER_LDFLAGS'] ||= []
        config.build_settings['OTHER_LDFLAGS'] << '-ObjC'
        
        # Ensure minimum iOS version for WebRTC
        if config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'].to_f < 13.0
          config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '13.0'
        end
      end
    end 
  end
  
  # ... rest of existing code ...
end
```

**After updating Podfile, run:**
```bash
cd ios
pod deintegrate
pod install
cd ..
```

### Why This Matters
- WebRTC requires specific compiler flags and build settings
- Incorrect deployment targets can cause runtime crashes
- Missing linker flags can prevent proper linking

---

## 5. Background Modes Implementation

### Problem
While background modes are declared in `Info.plist`, the **implementation** may not be properly handling background audio. iOS requires active audio playback/capture to maintain background execution.

### Current State
- ✅ `UIBackgroundModes` includes `audio` and `voip`
- ✅ `useCallStateManager` attempts to keep audio active
- ❌ **May not be maintaining active audio session in background**
- ❌ **No verification that background audio is actually working**

### Required Fix

**File**: `src/services/BackgroundCallHandler.js`

**Ensure audio session stays active:**

```javascript
// iOS-specific background audio handling
if (Platform.OS === 'ios') {
  // Keep audio session active
  const keepAudioSessionActive = () => {
    if (localAudioTrack) {
      const track = localAudioTrack.track || localAudioTrack;
      
      // Ensure track is enabled and published
      if (track && typeof track.setEnabled === 'function') {
        track.setEnabled(true).catch(err => {
          console.warn('[BackgroundCallHandler] Failed to keep audio active:', err);
        });
      }
      
      // Verify publication is active
      if (room?.localParticipant) {
        const audioPub = Array.from(room.localParticipant.audioTrackPublications.values())[0];
        if (audioPub && !audioPub.isSubscribed) {
          console.warn('[BackgroundCallHandler] Audio publication may not be active');
        }
      }
    }
  };
  
  // Call periodically to ensure audio stays active
  const audioKeepAliveInterval = setInterval(keepAudioSessionActive, 5000);
  
  return () => {
    clearInterval(audioKeepAliveInterval);
  };
}
```

### Why This Matters
- iOS suspends apps in background unless actively using audio
- Background audio must be actively playing/capturing
- Periodic verification ensures background mode stays active

---

## 6. registerGlobals Timing Issues

### Problem
`registerGlobals()` is called in `index.js`, but it may be called **before** native modules are fully initialized, especially on iOS where native initialization is critical.

### Current State
- ✅ `registerGlobals()` called in `index.js`
- ❌ **May be called too early**
- ❌ **No error handling if initialization fails**

### Required Fix

**File**: `index.js`

**Improve registerGlobals timing:**

```javascript
import { AppRegistry, Platform, NativeModules } from 'react-native';
import { registerGlobals } from '@livekit/react-native';

// Wait for native modules to be ready (iOS specific)
const initializeLiveKit = async () => {
  try {
    // On iOS, wait a bit for native modules to initialize
    if (Platform.OS === 'ios') {
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Verify native module is available
      if (!NativeModules.LiveKitReactNative) {
        console.warn('LiveKitReactNative native module not found - ensure AppDelegate is configured');
        return;
      }
    }
    
    // Register WebRTC globals
    registerGlobals();
    console.log('✅ LiveKit registerGlobals called successfully');
  } catch (e) {
    console.error('❌ Failed to initialize LiveKit:', e.message);
    console.error('Stack:', e.stack);
  }
};

// Call after a short delay to ensure React Native is ready
setTimeout(initializeLiveKit, 0);
```

### Why This Matters
- iOS requires native modules to be initialized before JavaScript can use them
- Calling too early can cause silent failures
- Proper error handling helps diagnose issues

---

## 7. Info.plist Missing Entries

### Problem
Some iOS-specific entries may be missing from `Info.plist` that are required for WebRTC/LiveKit to work properly, especially for background operation and network access.

### Current State
- ✅ Basic permissions present
- ✅ Background modes present
- ❌ **May be missing Local Network Usage Description**
- ❌ **May be missing NSLocalNetworkUsageDescription**

### Required Fix

**File**: `ios/VedicMeetConsultant/Info.plist` (Consultant App)  
**File**: `ios/VedicMeet/Info.plist` (User App)

**Add these entries if missing:**

```xml
<!-- Required for WebRTC local network access (iOS 14+) -->
<key>NSLocalNetworkUsageDescription</key>
<string>This app needs access to local network for video calls and real-time communication.</string>

<!-- Optional: Prevent iOS from showing local network permission prompt unnecessarily -->
<key>NSBonjourServices</key>
<array>
  <string>_livekit._tcp</string>
</array>
```

### Why This Matters
- iOS 14+ requires explicit permission for local network access
- WebRTC uses local network for peer-to-peer connections
- Missing description can cause connection failures

---

## 8. WebSocket Connection Issues

### Problem
iOS may have issues connecting to WebSocket servers (`wss://`) due to App Transport Security (ATS) settings or network configuration.

### Current State
- ✅ `NSAllowsArbitraryLoads` is `true` (allows all connections)
- ❌ **May still have issues with specific WebSocket configurations**
- ❌ **No explicit WebSocket error handling**

### Required Fix

**File**: `src/components/LiveKitRoomWrapper.js`

**Add better WebSocket error handling:**

```javascript
const handleError = useCallback((error) => {
  console.error('❌ LiveKit error:', error);
  
  // iOS-specific WebSocket errors
  if (Platform.OS === 'ios') {
    if (error?.code === 1006 || error?.message?.includes('WebSocket')) {
      console.error('iOS WebSocket connection failed - check:');
      console.error('1. Server URL is correct:', serverUrl);
      console.error('2. ATS allows WebSocket connections');
      console.error('3. Network connectivity is available');
      console.error('4. Token is valid and not expired');
      
      Alert.alert(
        'Connection Error',
        'Unable to connect to video server. Please check your internet connection and try again.',
        [{ text: 'OK' }]
      );
      return;
    }
  }
  
  // ... rest of existing error handling ...
}, [onError, serverUrl]);
```

**Verify Info.plist ATS settings:**

```xml
<key>NSAppTransportSecurity</key>
<dict>
  <key>NSAllowsArbitraryLoads</key>
  <true/>
  <!-- Explicitly allow WebSocket connections -->
  <key>NSExceptionDomains</key>
  <dict>
    <key>livekit.vedicmeet.com</key>
    <dict>
      <key>NSIncludesSubdomains</key>
      <true/>
      <key>NSTemporaryExceptionAllowsInsecureHTTPLoads</key>
      <true/>
      <key>NSTemporaryExceptionRequiresForwardSecrecy</key>
      <false/>
    </dict>
  </dict>
</dict>
```

### Why This Matters
- iOS has strict network security policies
- WebSocket connections can be blocked by ATS
- Proper error messages help diagnose connection issues

---

## Summary of Critical Issues

### Must Fix (Blocks All Functionality)
1. ❌ **Missing native iOS initialization in AppDelegate** - CRITICAL
2. ❌ **No explicit permission checks before track creation** - CRITICAL
3. ❌ **Missing audio session configuration** - CRITICAL

### Should Fix (Causes Partial Failures)
4. ⚠️ **Podfile missing WebRTC-specific configurations** - IMPORTANT
5. ⚠️ **registerGlobals timing may be incorrect** - IMPORTANT
6. ⚠️ **Missing Local Network Usage Description** - IMPORTANT

### Nice to Fix (Improves Reliability)
7. 💡 **Background audio session not actively maintained** - OPTIONAL
8. 💡 **WebSocket error handling could be better** - OPTIONAL

---

## Testing Checklist After Fixes

### iOS Testing Steps:
- [ ] App launches without crashes
- [ ] Permissions are requested when starting a call
- [ ] Camera permission granted → video track created
- [ ] Microphone permission granted → audio track created
- [ ] Can connect to LiveKit room
- [ ] Can see local video
- [ ] Can see remote video
- [ ] Audio works (can hear and be heard)
- [ ] Background audio continues
- [ ] Video resumes when returning to foreground
- [ ] No WebSocket connection errors in logs

### Debugging Commands:
```bash
# Check iOS logs
xcrun simctl spawn booted log stream --predicate 'processImagePath contains "VedicMeet"' --level debug

# Check for LiveKit errors
xcrun simctl spawn booted log stream --predicate 'eventMessage contains "LiveKit"' --level error

# Verify permissions
# Settings → Privacy → Camera/Microphone → Check app status
```

---

## Next Steps

1. **Immediate**: Add native iOS initialization to AppDelegate
2. **Immediate**: Add permission checks before track creation
3. **Immediate**: Configure audio session properly
4. **Next**: Update Podfile with WebRTC configurations
5. **Next**: Test on physical iOS device (simulator may have limitations)
6. **Finally**: Verify background audio functionality

---

**Status**: 🔴 **Critical Issues Identified - Fixes Required**

**Last Updated**: February 9, 2026
