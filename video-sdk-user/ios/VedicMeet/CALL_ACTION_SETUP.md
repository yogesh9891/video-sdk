# CallActionHandler Setup Instructions

## Problem
The current call handling only works when the app is open or in background, but not when the device is locked. This is because JavaScript execution is suspended when the app is locked.

## Solution
We've created a native iOS module (CallActionHandler) that handles call actions at the native level, which works even when the device is locked.

## Setup Steps

### 1. Add Files to Xcode Project
1. Open `VedicMeetConsultant.xcworkspace` in Xcode
2. Right-click on the `VedicMeetConsultant` folder in the project navigator
3. Select "Add Files to VedicMeetConsultant"
4. Add these two files:
   - `CallActionHandler.h`
   - `CallActionHandler.m`

### 2. Update AppDelegate
The AppDelegate.mm file has already been updated to import and initialize the CallActionHandler.

### 3. Build and Test
1. Clean the build folder (Product → Clean Build Folder)
2. Build the project
3. Test call rejection/acceptance when the device is locked

## How It Works

### Native Level (iOS)
- `CallActionHandler` uses `CXCallObserver` to monitor call state changes
- When a call is rejected or answered, it makes a native HTTP request to your API
- This works even when the device is locked because it runs at the native level

### JavaScript Level (React Native)
- The existing RNCallKeep event listeners still work for open/background states
- The native module provides a fallback for locked state

## API Endpoints
The native module calls:
- `GET /api/cons/session/call_status?type=cancel` for call rejection
- `GET /api/cons/session/call_status?type=pick` for call acceptance

## Headers
The native requests include:
- `vm-user-type: cons`
- `platform-type: ios`
- `Content-Type: application/json`

## Testing
1. Lock your device
2. Receive an incoming call
3. Accept or reject the call from the lock screen
4. Check the server logs to confirm the API call was made

## Troubleshooting
- If the API calls aren't working, check the Xcode console for native logs
- Ensure the files are properly added to the Xcode project
- Verify the API endpoint is accessible from the device 