#import <React/RCTBridgeModule.h>
#import <CallKit/CallKit.h>

@interface CallActionHandler : NSObject <RCTBridgeModule, CXCallObserverDelegate>

+ (instancetype)sharedInstance;
- (void)setupCallObserver;
- (void)notifyServerCallRejected:(NSString *)callUUID;
- (void)notifyServerCallAnswered:(NSString *)callUUID;
- (void)setAuthToken:(NSString *)token;

@end 