# Google Meet-like Background/Foreground Behavior Implementation

## Overview

Implemented seamless background/foreground call behavior similar to Google Meet:
- ✅ Call continues in background (audio active)
- ✅ Video pauses in background, resumes in foreground
- ✅ No disconnection when app goes to background
- ✅ Smooth transitions without reconnection
- ✅ Connection state preserved

## Key Changes

### 1. LiveKit Room Configuration (`LiveKitRoomWrapper.js`)

**Added:**
- `disconnectOnLeave: false` - Prevents disconnection when leaving
- Enhanced ICE connection settings for background operation
- Audio-first publishing (audio published before video)
- Optimized audio settings for background operation

### 2. Connection State Management (`useCallStateManager.js`)

**Background Behavior:**
- Video track is paused (disabled) but not unpublished
- Audio track stays active and enabled
- Connection state is preserved (doesn't update to disconnected)
- Room connection stays alive

**Foreground Behavior:**
- Checks if room is still connected
- If connected: Immediately resumes video (no reconnection needed)
- If disconnected: Reconnection manager handles it
- Smooth video resume with 100ms delay for better UX

### 3. State Preservation

**Key Feature:**
- When app is in background, connection state changes to "disconnected" are ignored
- Previous "connected" state is maintained
- Prevents UI from showing "disconnected" or "connecting" when returning to foreground
- Only updates state when app is in foreground

## How It Works

### Background Transition:
1. App goes to background
2. Video track is disabled (paused)
3. Audio track stays enabled
4. Connection state is preserved (not updated)
5. Room connection stays alive
6. Background audio continues

### Foreground Transition:
1. App returns to foreground
2. Checks if room is still connected
3. If connected:
   - Immediately resumes video (100ms delay for smooth transition)
   - Audio continues (already active)
   - No reconnection needed
4. If disconnected:
   - Reconnection manager handles it
   - Attempts reconnection with new token

## Configuration

### iOS Background Modes (Already Configured)
```xml
<key>UIBackgroundModes</key>
<array>
  <string>audio</string>
  <string>voip</string>
</array>
```

### Android Foreground Service (Already Configured)
- Permissions in AndroidManifest.xml
- Foreground service for ongoing calls

## Testing Checklist

### Background Operation:
- [ ] Start a call
- [ ] Put app in background
- [ ] Verify audio continues
- [ ] Verify video is paused
- [ ] Verify connection stays alive
- [ ] Check Control Center (iOS) / Notification (Android) shows audio

### Foreground Return:
- [ ] Return app to foreground
- [ ] Verify video resumes immediately
- [ ] Verify no "connecting" message
- [ ] Verify call continues smoothly
- [ ] Verify audio continues

### Edge Cases:
- [ ] Long background time (5+ minutes)
- [ ] Multiple background/foreground transitions
- [ ] Network change during background
- [ ] Low battery during call

## Logs to Monitor

Look for these log messages:
- `[useCallStateManager] App going to background - video paused, audio active, connection maintained`
- `[useCallStateManager] ✅ Room still connected (like Google Meet), resuming video`
- `[useCallStateManager] Room appears disconnected but app is in background - keeping connection state`

## Troubleshooting

### Audio Stops in Background:
1. Check iOS background modes in Info.plist
2. Verify Android foreground service is active
3. Check audio track is enabled
4. Verify permissions are granted

### Video Doesn't Resume:
1. Check if room is still connected
2. Verify video track is available
3. Check call screen is active
4. Verify track.setEnabled() is called

### Connection Lost:
1. Check network connectivity
2. Verify LiveKit server is accessible
3. Check token expiration
4. Review reconnection manager logs

## Performance Notes

- Audio continues in background (minimal battery impact)
- Video is paused in background (saves battery)
- Connection stays alive (no reconnection overhead)
- Smooth transitions (100ms delay for video resume)

## Future Enhancements

1. Picture-in-Picture (PiP) support
2. Background video preview (optional)
3. Advanced battery optimization
4. Network quality monitoring in background

---

**Status**: ✅ Implemented  
**Behavior**: Google Meet-like seamless background/foreground operation
