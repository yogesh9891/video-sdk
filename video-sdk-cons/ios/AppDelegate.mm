#import "AppDelegate.h"
#import <Firebase.h>
#import <React/RCTBundleURLProvider.h>
#import <PushKit/PushKit.h>       
#import <React/RCTBridgeModule.h>
#import "RNVoipPushNotificationManager.h"
#import "RNCallKeep.h"
#import <RNCallKeep/RNCallKeep.h>
#import "RNFBMessagingModule.h"
#import "CallActionHandler.h"

@interface AppDelegate () <PKPushRegistryDelegate>
@property (nonatomic, strong) NSString *previousUDID; // Property to store the previous UDID
@end

@implementation AppDelegate

- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)launchOptions
{
    [FIRApp configure];
    [RNCallKeep setup:@{
       @"appName": @"VedicMeetConsultant",
       @"maximumCallGroups": @3,
       @"maximumCallsPerCallGroup": @1,
       @"supportsVideo": @NO,
     }];
    self.moduleName = @"VedicMeetConsultant";
  // You can add your custom initial props in the dictionary below.
  // They will be passed down to the ViewController used by React Native.
    self.initialProps = @{};
    [RNVoipPushNotificationManager voipRegistration];
    
    // Initialize native call action handler
    [[CallActionHandler sharedInstance] setupCallObserver];
  
  // PKPushRegistry *voipRegistry = [[PKPushRegistry alloc] initWithQueue:dispatch_get_main_queue()];
  // voipRegistry.delegate = self;
  // voipRegistry.desiredPushTypes = [NSSet setWithObject:PKPushTypeVoIP];
  
  // return YES;
   return [super application:application didFinishLaunchingWithOptions:launchOptions];
}

- (void)application:(UIApplication *)application didRegisterForRemoteNotificationsWithDeviceToken:(NSData *)deviceToken {
  [FIRMessaging messaging].APNSToken = deviceToken;
}




- (NSURL *)sourceURLForBridge:(RCTBridge *)bridge
{
  return [self bundleURL];
}

- (NSURL *)bundleURL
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
  // Register VoIP push token (a property of PKPushCredentials) with server
  [RNVoipPushNotificationManager didUpdatePushCredentials:credentials forType:(NSString *)type];
}

// Handle incoming pushes
- (void)pushRegistry:(PKPushRegistry *)registry didReceiveIncomingPushWithPayload:(PKPushPayload *)payload forType:(NSString *)type {
  // Process the received push
  [RNVoipPushNotificationManager didReceiveIncomingPushWithPayload:payload forType:(NSString *)type];
}

- (void)pushRegistry:(PKPushRegistry *)registry didReceiveIncomingPushWithPayload:(PKPushPayload *)payload forType:(PKPushType)type withCompletionHandler:(void (^)(void))completion {
  NSString *uuid = [[[NSUUID UUID] UUIDString] lowercaseString];
  NSString *callerName = @"Caller Name";
  NSString *handle = @"Caller Handle";
  // BOOL videoType = NO;

[RNVoipPushNotificationManager addCompletionHandler:uuid completionHandler:completion];
  [RNVoipPushNotificationManager didReceiveIncomingPushWithPayload:payload forType:(NSString *)type];

    // Store the previous UDID before generating a new one
  

  NSDictionary *payloadDictionary = payload.dictionaryPayload;
    
    // Convert the payload dictionary to a JSON string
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
    // NSLog(@"VoIP Payload: %@", messageType);
    // NSLog(@"Current UDID: %@", uuid);
    //  NSLog(@"Previous UDID: %@", self.previousUDID);
  if ([messageType intValue] == 0) {
        // Disconnect any ongoing calls
        // [RNCallKeep endAllCalls];
        if (self.previousUDID != nil) {
            [RNCallKeep endCallWithUUID:self.previousUDID reason:CXCallEndedReasonRemoteEnded];
        }

        // [RNCallKeep endCallWithUUID:self.previousUDID reason:CXCallEndedReasonRemoteEnded];
        // Optionally log that ongoing calls were ended
        // NSLog(@"MessageType is 1. All ongoing calls have been disconnected.");
        
        // Do not report new incoming call if messageType is 0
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
    if ([messageType intValue] != 0) {
      self.previousUDID = uuid;
  [RNCallKeep reportNewIncomingCall: uuid
                             handle: handle
                         handleType: @"generic"
                           hasVideo: hasVideo
                localizedCallerName: callerName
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

