# LiveKit Call Continuity: Background, Foreground & Active Screen Management

**Complete Guide for Maintaining LiveKit Calls Across All App States**

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [Architecture Approach](#architecture-approach)
3. [Implementation Strategy](#implementation-strategy)
4. [Technical Requirements](#technical-requirements)
5. [Platform-Specific Considerations](#platform-specific-considerations)
6. [Implementation Phases](#implementation-phases)
7. [Code Structure](#code-structure)
8. [Testing Strategy](#testing-strategy)
9. [Troubleshooting](#troubleshooting)

---

## Overview

### Problem Statement

LiveKit calls need to continue functioning seamlessly when the app transitions between:
- **Background State**: App is minimized but call should continue
- **Foreground State**: App is active but call screen may not be visible
- **Call Screen Active**: Call screen is currently displayed and active

### Goals

1. ✅ Maintain audio/video connection during app state transitions
2. ✅ Preserve call quality and connection stability
3. ✅ Handle reconnection automatically if connection drops
4. ✅ Optimize resource usage (battery, CPU, network) in background
5. ✅ Provide smooth user experience when returning to call screen
6. ✅ Support both iOS and Android platforms

### Current State Analysis

- ✅ LiveKit is integrated using `@livekit/react-native`
- ✅ App state tracking exists in `index.js` using `AppState`
- ✅ Video call component exists at `src/components/uniques/session-containers/video.js`
- ✅ LiveKit hooks are implemented (`useLiveKit`, `useLiveKitQuality`)
- ⚠️ **Missing**: App state-aware call management
- ⚠️ **Missing**: Background audio/video handling
- ⚠️ **Missing**: Reconnection logic for state transitions

---

## Architecture Approach

### Core Principles

1. **State-Aware Connection Management**
   - Monitor app state changes (background/foreground)
   - Adjust LiveKit room behavior based on state
   - Maintain connection but optimize resource usage

2. **Layered Architecture**
   ```
   ┌─────────────────────────────────────┐
   │   UI Layer (Call Screen Component)   │
   ├─────────────────────────────────────┤
   │   Call State Manager (Hook)          │
   ├─────────────────────────────────────┤
   │   App State Monitor (Service)       │
   ├─────────────────────────────────────┤
   │   LiveKit Room Manager (Service)     │
   ├─────────────────────────────────────┤
   │   Platform Services (iOS/Android)   │
   └─────────────────────────────────────┘
   ```

3. **Event-Driven Design**
   - App state changes trigger call state updates
   - Room events trigger UI updates
   - Network changes trigger quality adjustments

### State Machine

```
┌─────────────┐
│  No Call    │
└──────┬──────┘
       │
       │ Start Call
       ▼
┌─────────────────┐
│  Call Active    │◄────────┐
│  (Foreground)   │         │
└──────┬──────────┘         │
       │                     │
       │ App Background      │ App Foreground
       ▼                     │
┌─────────────────┐          │
│  Call Active    │──────────┘
│  (Background)    │
└──────┬──────────┘
       │
       │ End Call
       ▼
┌─────────────┐
│  No Call    │
└─────────────┘
```

---

## Implementation Strategy

### Phase 1: App State Monitoring Service

**Purpose**: Centralized service to track and notify about app state changes

**Key Features**:
- Monitor `AppState` changes
- Provide callbacks for state transitions
- Track call screen visibility
- Handle platform-specific state events

**Implementation**:
```javascript
// src/services/AppStateMonitor.js
- Track current app state
- Emit events on state changes
- Provide subscription mechanism
- Handle iOS/Android differences
```

### Phase 2: Call State Manager Hook

**Purpose**: React hook to manage call state based on app state

**Key Features**:
- Subscribe to app state changes
- Manage LiveKit room lifecycle
- Handle track enable/disable based on state
- Optimize resource usage

**Implementation**:
```javascript
// src/hooks/useCallStateManager.js
- Monitor app state
- Control video/audio tracks
- Handle reconnection
- Manage call screen visibility
```

### Phase 3: Background Audio/Video Handler

**Purpose**: Platform-specific handlers for background operation

**Key Features**:
- iOS: Background audio session configuration
- Android: Foreground service for ongoing calls
- Keep audio active in background
- Pause video rendering when not visible

**Implementation**:
```javascript
// src/services/BackgroundCallHandler.js
- Configure background audio (iOS)
- Start foreground service (Android)
- Handle platform permissions
- Manage system notifications
```

### Phase 4: Reconnection Manager

**Purpose**: Automatic reconnection when app returns to foreground

**Key Features**:
- Detect connection loss during state transitions
- Automatic reconnection attempts
- Preserve call metadata
- Handle token refresh if needed

**Implementation**:
```javascript
// src/services/CallReconnectionManager.js
- Monitor connection state
- Attempt reconnection on foreground
- Retry logic with exponential backoff
- Token refresh handling
```

### Phase 5: Resource Optimization

**Purpose**: Optimize CPU, battery, and network usage

**Key Features**:
- Reduce video quality in background
- Disable video rendering when not visible
- Maintain audio only when appropriate
- Adaptive quality based on state

**Implementation**:
```javascript
// src/utils/CallResourceOptimizer.js
- Adjust video quality by state
- Manage track publishing
- Optimize network usage
- Battery-aware adjustments
```

---

## Technical Requirements

### Dependencies

**New Packages Required**:
```json
{
  "@react-native-community/background-fetch": "^4.0.0",
  "@react-native-async-storage/async-storage": "^1.19.0",
  "react-native-background-job": "^1.1.0" // Android only
}
```

**Existing Packages Used**:
- `@livekit/react-native` - Already installed
- `react-native` - AppState API
- `react-native-permissions` - Already installed

### Platform Permissions

**iOS** (`ios/Info.plist`):
```xml
<key>UIBackgroundModes</key>
<array>
  <string>audio</string>
  <string>voip</string>
</array>
```

**Android** (`android/app/src/main/AndroidManifest.xml`):
```xml
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
<uses-permission android:name="android.permission.WAKE_LOCK" />
<uses-permission android:name="android.permission.USE_FULL_SCREEN_INTENT" />
```

### Native Module Requirements

**iOS**:
- Background audio session configuration
- VoIP push notification support (if needed)

**Android**:
- Foreground service for ongoing calls
- Wake lock management
- Notification channel for call status

---

## Platform-Specific Considerations

### iOS

**Background Audio**:
- Configure `AVAudioSession` for background audio
- Set category to `.playAndRecord` with `.mixWithOthers` option
- Handle interruptions (phone calls, alarms)

**Video Handling**:
- Automatically pause video rendering in background
- Resume when app returns to foreground
- Handle screen lock/unlock events

**Challenges**:
- iOS aggressively suspends background apps
- Need proper background modes configuration
- System may terminate app after extended background time

**Solutions**:
- Use background audio mode
- Implement proper session management
- Handle app termination gracefully

### Android

**Foreground Service**:
- Create foreground service for ongoing calls
- Display persistent notification
- Prevent system from killing the app

**Video Handling**:
- Similar to iOS - pause rendering in background
- Use `onPause`/`onResume` lifecycle methods
- Handle picture-in-picture if supported

**Challenges**:
- Battery optimization may kill background services
- Different Android versions have different behaviors
- Doze mode can affect network connectivity

**Solutions**:
- Use foreground service with high priority
- Request battery optimization exemption
- Handle network state changes

---

## Implementation Phases

### Phase 1: Foundation (2-3 hours)

**Tasks**:
1. Create `AppStateMonitor` service
2. Create `useCallStateManager` hook
3. Update `video.js` to use new hook
4. Test basic state transitions

**Deliverables**:
- ✅ App state monitoring working
- ✅ Call state manager hook functional
- ✅ Basic state transitions handled

### Phase 2: Background Support (4-6 hours)

**Tasks**:
1. Implement `BackgroundCallHandler` service
2. Configure iOS background audio
3. Implement Android foreground service
4. Test background audio/video

**Deliverables**:
- ✅ Background audio working (iOS)
- ✅ Foreground service working (Android)
- ✅ Video paused in background
- ✅ Audio continues in background

### Phase 3: Reconnection Logic (3-4 hours)

**Tasks**:
1. Implement `CallReconnectionManager`
2. Add reconnection retry logic
3. Handle token refresh
4. Test reconnection scenarios

**Deliverables**:
- ✅ Automatic reconnection on foreground
- ✅ Retry logic with backoff
- ✅ Token refresh handling
- ✅ Connection state recovery

### Phase 4: Resource Optimization (2-3 hours)

**Tasks**:
1. Implement `CallResourceOptimizer`
2. Add quality adjustments by state
3. Optimize track publishing
4. Test battery/CPU usage

**Deliverables**:
- ✅ Quality adjustments working
- ✅ Resource usage optimized
- ✅ Battery drain minimized
- ✅ Network usage optimized

### Phase 5: Integration & Testing (4-6 hours)

**Tasks**:
1. Integrate all components
2. End-to-end testing
3. Edge case handling
4. Performance optimization
5. Documentation

**Deliverables**:
- ✅ All components integrated
- ✅ Comprehensive testing complete
- ✅ Edge cases handled
- ✅ Performance optimized
- ✅ Documentation updated

**Total Estimated Time**: 15-22 hours (2-3 days)

---

## Code Structure

### New Files to Create

```
src/
├── services/
│   ├── AppStateMonitor.js          # App state monitoring service
│   ├── BackgroundCallHandler.js     # Background call handling
│   ├── CallReconnectionManager.js  # Reconnection logic
│   └── CallResourceOptimizer.js    # Resource optimization
│
├── hooks/
│   └── useCallStateManager.js      # Call state management hook
│
├── utils/
│   └── callStateConstants.js       # State constants and types
│
└── components/
    └── uniques/
        └── session-containers/
            └── CallStateIndicator.js  # UI indicator for call state
```

### Modified Files

```
src/
├── components/
│   └── uniques/
│       └── session-containers/
│           └── video.js            # Integrate call state manager
│
├── hooks/
│   └── useLiveKit.js               # Add state-aware connection
│
└── index.js                        # Initialize app state monitor
```

### Native Code Changes

**iOS** (`ios/`):
- `Info.plist` - Background modes
- `AppDelegate.m` - Background audio session (if needed)

**Android** (`android/`):
- `AndroidManifest.xml` - Permissions and services
- `MainActivity.java` - Lifecycle handling (if needed)

---

## Detailed Implementation Plan

### 1. AppStateMonitor Service

**File**: `src/services/AppStateMonitor.js`

**Responsibilities**:
- Track current app state
- Emit events on state changes
- Provide subscription API
- Handle call screen visibility

**Key Methods**:
```javascript
- subscribe(callback) - Subscribe to state changes
- unsubscribe(callback) - Unsubscribe
- getCurrentState() - Get current app state
- isCallScreenActive() - Check if call screen is visible
- setCallScreenActive(active) - Set call screen visibility
```

**Events Emitted**:
- `appStateChanged` - When app state changes
- `callScreenVisibilityChanged` - When call screen visibility changes

### 2. useCallStateManager Hook

**File**: `src/hooks/useCallStateManager.js`

**Responsibilities**:
- Manage call state based on app state
- Control LiveKit room behavior
- Handle track enable/disable
- Optimize resource usage

**Key Features**:
- Subscribe to app state changes
- Control video/audio tracks based on state
- Handle reconnection on foreground
- Manage call screen visibility

**State Management**:
```javascript
{
  appState: 'active' | 'background' | 'inactive',
  callScreenActive: boolean,
  isConnected: boolean,
  shouldPublishVideo: boolean,
  shouldPublishAudio: boolean,
  connectionQuality: ConnectionQuality
}
```

### 3. BackgroundCallHandler Service

**File**: `src/services/BackgroundCallHandler.js`

**Responsibilities**:
- Configure background audio (iOS)
- Start foreground service (Android)
- Handle platform-specific requirements
- Manage system notifications

**Platform-Specific**:
- **iOS**: Configure AVAudioSession
- **Android**: Start foreground service with notification

### 4. CallReconnectionManager Service

**File**: `src/services/CallReconnectionManager.js`

**Responsibilities**:
- Monitor connection state
- Attempt reconnection on foreground
- Retry with exponential backoff
- Handle token refresh

**Reconnection Strategy**:
1. Detect connection loss
2. Wait for app to return to foreground
3. Attempt reconnection
4. Retry with backoff (1s, 2s, 4s, 8s)
5. Refresh token if needed
6. Restore call state

### 5. CallResourceOptimizer Utility

**File**: `src/utils/CallResourceOptimizer.js`

**Responsibilities**:
- Adjust video quality based on state
- Manage track publishing
- Optimize network usage
- Battery-aware adjustments

**Optimization Rules**:
- **Background**: Audio only, no video
- **Foreground (not call screen)**: Low quality video
- **Call screen active**: Full quality video
- **Poor connection**: Reduce quality further

---

## State Transition Handling

### Background → Foreground

**Actions**:
1. Detect app returning to foreground
2. Check connection state
3. Reconnect if disconnected
4. Resume video tracks if call screen active
5. Restore call UI state
6. Update quality settings

**Timeline**:
```
App Background → [User returns] → App Foreground → [Check Connection] → [Reconnect if needed] → [Resume Tracks] → [Update UI]
```

### Foreground → Background

**Actions**:
1. Detect app going to background
2. Pause video tracks (keep audio)
3. Optimize resource usage
4. Update call state
5. Show system notification (if needed)

**Timeline**:
```
App Foreground → [App Background] → [Pause Video] → [Keep Audio] → [Optimize Resources] → [Update State]
```

### Call Screen Active → Inactive

**Actions**:
1. Detect call screen unmounting
2. Keep connection active
3. Reduce video quality (if not in background)
4. Maintain audio
5. Update state

**Timeline**:
```
Call Screen Active → [Screen Unmounts] → [Keep Connection] → [Reduce Quality] → [Maintain Audio]
```

### Call Screen Inactive → Active

**Actions**:
1. Detect call screen mounting
2. Restore video quality
3. Resume video tracks
4. Update UI state
5. Check connection quality

**Timeline**:
```
Call Screen Inactive → [Screen Mounts] → [Restore Quality] → [Resume Video] → [Update UI]
```

---

## Testing Strategy

### Unit Tests

**Test Cases**:
1. App state monitoring
2. State transition handling
3. Reconnection logic
4. Resource optimization
5. Track enable/disable

### Integration Tests

**Test Scenarios**:
1. **Background Audio Test**
   - Start call
   - Put app in background
   - Verify audio continues
   - Return to foreground
   - Verify call still active

2. **Reconnection Test**
   - Start call
   - Put app in background
   - Simulate connection loss
   - Return to foreground
   - Verify automatic reconnection

3. **Screen Transition Test**
   - Start call
   - Navigate away from call screen
   - Verify call continues
   - Return to call screen
   - Verify UI restored

4. **Resource Optimization Test**
   - Start video call
   - Put app in background
   - Verify video paused
   - Verify audio continues
   - Check battery/CPU usage

### Manual Testing Checklist

**iOS**:
- [ ] Background audio continues
- [ ] Video pauses in background
- [ ] Reconnection on foreground
- [ ] Screen lock/unlock handling
- [ ] Phone call interruption
- [ ] Battery optimization

**Android**:
- [ ] Foreground service works
- [ ] Notification displays correctly
- [ ] Background audio continues
- [ ] Video pauses in background
- [ ] Reconnection on foreground
- [ ] Battery optimization exemption

**Cross-Platform**:
- [ ] State transitions smooth
- [ ] No audio/video glitches
- [ ] Connection stability
- [ ] Resource usage acceptable
- [ ] User experience smooth

---

## Troubleshooting

### Common Issues

#### Issue 1: Audio Stops in Background

**Symptoms**: Audio cuts out when app goes to background

**Solutions**:
- Verify iOS background modes configured
- Check Android foreground service started
- Verify audio session configuration (iOS)
- Check permissions granted

#### Issue 2: Video Doesn't Resume

**Symptoms**: Video doesn't resume when returning to foreground

**Solutions**:
- Check track enable/disable logic
- Verify reconnection completed
- Check UI state updates
- Verify track attachment

#### Issue 3: Connection Drops

**Symptoms**: Connection lost during state transitions

**Solutions**:
- Verify reconnection logic
- Check token validity
- Verify network state
- Check LiveKit server connectivity

#### Issue 4: High Battery Drain

**Symptoms**: Battery drains quickly during calls

**Solutions**:
- Verify video paused in background
- Check quality optimization
- Verify unnecessary track publishing stopped
- Check network usage

#### Issue 5: Reconnection Fails

**Symptoms**: Call doesn't reconnect on foreground

**Solutions**:
- Verify reconnection manager active
- Check token refresh logic
- Verify room state
- Check error handling

---

## Performance Considerations

### Battery Optimization

**Strategies**:
- Pause video in background
- Reduce quality when not visible
- Optimize network usage
- Minimize CPU usage

### Network Optimization

**Strategies**:
- Adaptive quality based on state
- Reduce bitrate in background
- Optimize track publishing
- Handle network changes

### Memory Management

**Strategies**:
- Clean up unused tracks
- Release resources on unmount
- Optimize state management
- Handle memory warnings

---

## Security Considerations

### Token Management

- Tokens expire after set time
- Refresh tokens on reconnection
- Secure token storage
- Handle token invalidation

### Connection Security

- Verify server URL
- Validate tokens
- Handle connection errors securely
- Log security events

---

## Future Enhancements

### Potential Improvements

1. **Picture-in-Picture (PiP)**
   - iOS and Android PiP support
   - Mini video window during navigation

2. **Call Recording**
   - Background recording support
   - State-aware recording

3. **Advanced Reconnection**
   - Predictive reconnection
   - Network quality-based retry

4. **Analytics**
   - State transition tracking
   - Performance metrics
   - Error tracking

---

## Conclusion

This approach provides a comprehensive solution for maintaining LiveKit calls across all app states. The layered architecture ensures:

- ✅ **Reliability**: Automatic reconnection and state recovery
- ✅ **Performance**: Resource optimization and battery efficiency
- ✅ **User Experience**: Seamless transitions and smooth operation
- ✅ **Maintainability**: Clear separation of concerns and modular design

**Next Steps**:
1. Review and approve this approach
2. Begin Phase 1 implementation
3. Iterate based on testing results
4. Deploy to production

---

**Document Version**: 1.0.0  
**Last Updated**: [Current Date]  
**Status**: Ready for Implementation
