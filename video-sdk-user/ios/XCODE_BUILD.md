# Building the iOS app

## Use Xcode 15 to build for device

This project **must be built with Xcode 15.x** when building for a physical device or for archive.

With **Xcode 16**, the linker fails with:

- `undefined symbol: __swift_FORCE_LOAD_$_swiftCompatibility50/51/56`
- `Could not find or use auto-linked library 'swiftCompatibility56'`

Apple removed the Swift compatibility libraries from the Xcode 16 SDK. Our current pods (Firebase, Lottie, LiveKit, etc.) still depend on them, so the build only succeeds with Xcode 15.

### Steps

1. **Install Xcode 15.4** (or 15.3) from [Apple Developer Downloads](https://developer.apple.com/download/all/) and install it as e.g. `/Applications/Xcode_15.4.app`.

2. **Switch the active developer directory to Xcode 15:**
   ```bash
   sudo xcode-select -s /Applications/Xcode_15.4.app
   ```

3. **Reinstall pods and open the workspace in Xcode 15:**
   ```bash
   cd ios
   pod install
   open VedicMeet.xcworkspace
   ```

4. In Xcode, select your device and build (⌘B).

To use Xcode 16 again for other projects, run:

```bash
sudo xcode-select -s /Applications/Xcode.app
```

---

*The "Check Xcode 15 required" build phase in this project will fail the build with a clear message if you try to build with Xcode 16+.*
