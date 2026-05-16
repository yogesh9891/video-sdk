#import "AppDelegate.h"
#import <FBSDKCoreKit/FBSDKCoreKit.h>
#import <React/RCTBundleURLProvider.h>
#import <Firebase.h>
#import <AuthenticationServices/AuthenticationServices.h>
#import <SafariServices/SafariServices.h>
#import <FBSDKCoreKit/FBSDKCoreKit-Swift.h>
#import <React/RCTLinkingManager.h>
#import <PushKit/PushKit.h>
#import <React/RCTBridgeModule.h>
#import "RNVoipPushNotificationManager.h"
#import "RNCallKeep.h"
#import <RNCallKeep/RNCallKeep.h>
#import "RNFBMessagingModule.h"
#import "CallActionHandler.h"
@interface AppDelegate () <PKPushRegistryDelegate>
@property (nonatomic, strong) NSString *previousUDID;
@end

@implementation AppDelegate

- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)launchOptions
{
    [[FBSDKApplicationDelegate sharedInstance] application:application
                       didFinishLaunchingWithOptions:launchOptions];
  [FIRApp configure];
  
  // Setup CallKeep for VoIP functionality
  [RNCallKeep setup:@{
     @"appName": @"VedicMeet",
     @"maximumCallGroups": @3,
     @"maximumCallsPerCallGroup": @1,
     @"supportsVideo": @YES,
     @"includesCallsInRecents": @YES,
   }];
  
  self.moduleName = @"VedicMeet";
  // You can add your custom initial props in the dictionary below.
  // They will be passed down to the ViewController used by React Native.
  self.initialProps = @{};
  
  // Initialize VoIP push notifications
  [RNVoipPushNotificationManager voipRegistration];
  
   // Initialize native call action handler
    [[CallActionHandler sharedInstance] setupCallObserver];
  // Setup VoIP push registry
  PKPushRegistry *voipRegistry = [[PKPushRegistry alloc] initWithQueue:dispatch_get_main_queue()];
  voipRegistry.delegate = self;
  voipRegistry.desiredPushTypes = [NSSet setWithObject:PKPushTypeVoIP];

  return [super application:application didFinishLaunchingWithOptions:launchOptions];
}

- (void)application:(UIApplication *)application didRegisterForRemoteNotificationsWithDeviceToken:(NSData *)deviceToken {
  [FIRMessaging messaging].APNSToken = deviceToken;
}

- (BOOL)application:(UIApplication *)app
            openURL:(NSURL *)url
            options:(NSDictionary<UIApplicationOpenURLOptionsKey,id> *)options
{
  if ([[FBSDKApplicationDelegate sharedInstance] application:app openURL:url options:options]) {
    return YES;
  }
  
  return NO;
  
}

- (NSURL *)sourceURLForBridge:(RCTBridge *)bridge
{
  return [self getBundleURL];
}

- (NSURL *)getBundleURL
{
#if DEBUG
  return [[RCTBundleURLProvider sharedSettings] jsBundleURLForBundleRoot:@"index"];
#else
  return [[NSBundle mainBundle] URLForResource:@"main" withExtension:@"jsbundle"];
#endif
}

- (BOOL)application:(UIApplication *)application continueUserActivity:(NSUserActivity *)userActivity restorationHandler:(void(^)(NSArray<id<UIUserActivityRestoring>> * __nullable restorableObjects))restorationHandler {
  return [RNCallKeep application:application continueUserActivity:userActivity restorationHandler:restorationHandler];
}

#pragma mark - PushKit

// Handle updated push credentials
- (void)pushRegistry:(PKPushRegistry *)registry didUpdatePushCredentials:(PKPushCredentials *)credentials forType:(NSString *)type {
  [RNVoipPushNotificationManager didUpdatePushCredentials:credentials forType:(NSString *)type];
}

// Handle incoming pushes
- (void)pushRegistry:(PKPushRegistry *)registry didReceiveIncomingPushWithPayload:(PKPushPayload *)payload forType:(NSString *)type {
  [RNVoipPushNotificationManager didReceiveIncomingPushWithPayload:payload forType:(NSString *)type];
}

- (void)pushRegistry:(PKPushRegistry *)registry didReceiveIncomingPushWithPayload:(PKPushPayload *)payload forType:(PKPushType)type withCompletionHandler:(void (^)(void))completion {
  NSString *uuid = [[[NSUUID UUID] UUIDString] lowercaseString];
  NSString *callerName = @"Caller Name";
  NSString *handle = @"Caller Handle";

  [RNVoipPushNotificationManager addCompletionHandler:uuid completionHandler:completion];
  [RNVoipPushNotificationManager didReceiveIncomingPushWithPayload:payload forType:(NSString *)type];

  NSDictionary *payloadDictionary = payload.dictionaryPayload;
  
  // Convert the payload dictionary to a JSON string for logging
  NSError *error;
  NSData *jsonData = [NSJSONSerialization dataWithJSONObject:payloadDictionary options:NSJSONWritingPrettyPrinted error:&error];
  
  if (!jsonData) {
      NSLog(@"Failed to serialize payload dictionary: %@", error);
  } else {
      NSString *jsonString = [[NSString alloc] initWithData:jsonData encoding:NSUTF8StringEncoding];
      NSLog(@"VoIP Payload: %@", jsonString);
  }
  
  NSNumber *messageType = payloadDictionary[@"aps"][@"alert"][@"messageType"];
  callerName = payloadDictionary[@"aps"][@"alert"][@"senderId"][@"name"];

  if ([messageType intValue] == 0) {
      // Disconnect any ongoing calls
      if (self.previousUDID != nil) {
          [RNCallKeep endCallWithUUID:self.previousUDID reason:CXCallEndedReasonRemoteEnded];
      }
      completion();
      return;
  }

  // Check if app is in foreground/active state
  UIApplicationState appState = [[UIApplication sharedApplication] applicationState];
  BOOL isAppActive = (appState == UIApplicationStateActive);
  
  // If app is open/active, don't show VoIP notification
  if (isAppActive) {
      NSLog(@"App is active, skipping VoIP notification display");
      completion();
      return;
  }

  BOOL hasVideo = YES;  // Default value

  // Set hasVideo to NO if messageType is 1 or 6
  if ([messageType intValue] == 1 || [messageType intValue] == 6) {
      hasVideo = NO;
  }

  // Add custom message to the caller name for iOS VoIP call screen
  NSString *customCallerName = [NSString stringWithFormat:@"%@ - Unlock and open app to connect", callerName];

  if ([messageType intValue] != 0) {
      self.previousUDID = uuid;
      [RNCallKeep reportNewIncomingCall: uuid
                                 handle: handle
                             handleType: @"generic"
                               hasVideo: hasVideo
                    localizedCallerName: customCallerName
                        supportsHolding: YES
                           supportsDTMF: YES
                       supportsGrouping: YES
                     supportsUngrouping: YES
                            fromPushKit: YES
                                payload: nil
                  withCompletionHandler: completion];
  }
  completion();
}

@end
