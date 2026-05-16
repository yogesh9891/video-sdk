#import "CallActionHandler.h"
#import <React/RCTLog.h>
#import <CallKit/CallKit.h>

@interface CallActionHandler ()
@property (nonatomic, strong) NSString *authToken;
@property (nonatomic, strong) CXCallObserver *callObserver;
@end

@implementation CallActionHandler

RCT_EXPORT_MODULE();

+ (instancetype)sharedInstance {
    static CallActionHandler *sharedInstance = nil;
    static dispatch_once_t onceToken;
    dispatch_once(&onceToken, ^{
        sharedInstance = [[self alloc] init];
    });
    return sharedInstance;
}

- (instancetype)init {
    self = [super init];
    if (self) {
        [self setupCallObserver];
    }
    return self;
}

- (void)setupCallObserver {
    self.callObserver = [[CXCallObserver alloc] init];
    // Start observing calls
    [self startObservingCalls];
}

- (void)startObservingCalls {
    // Check for current calls
    if (self.callObserver.calls.count > 0) {
        for (CXCall *call in self.callObserver.calls) {
            [self handleCallStateChange:call];
        }
    }
    
    // Set up a timer to periodically check for call state changes
    [NSTimer scheduledTimerWithTimeInterval:1.0 target:self selector:@selector(checkCallStates) userInfo:nil repeats:YES];
}

- (void)checkCallStates {
    if (self.callObserver.calls.count > 0) {
        for (CXCall *call in self.callObserver.calls) {
            [self handleCallStateChange:call];
        }
    }
}

- (void)handleCallStateChange:(CXCall *)call {
    if (!call.isOutgoing && call.hasEnded) {
        // Call was rejected or ended
        NSString *callUUID = call.UUID.UUIDString;
        [self notifyServerCallRejected:callUUID];
    } else if (!call.isOutgoing && call.isOnHold == NO && call.hasEnded == NO) {
        // Call was answered
        NSString *callUUID = call.UUID.UUIDString;
        [self notifyServerCallAnswered:callUUID];
    }
}

- (void)notifyServerCallRejected:(NSString *)callUUID {
    NSLog(@"Native: Call rejected with UUID: %@", callUUID);
    
    // Create URL request
    NSURL *url = [NSURL URLWithString:@"https://dfa7658b3e08.ngrok-free.app/api/cons/session/call_status"];
    NSMutableURLRequest *request = [NSMutableURLRequest requestWithURL:url];
    request.HTTPMethod = @"GET";
    [request setValue:@"application/json" forHTTPHeaderField:@"Content-Type"];
    [request setValue:@"cons" forHTTPHeaderField:@"vm-user-type"];
    [request setValue:@"ios" forHTTPHeaderField:@"platform-type"];
    
    // Add auth token if available
    if (self.authToken) {
        [request setValue:self.authToken forHTTPHeaderField:@"vm-user-auth"];
    }
    
    // Create query parameters
    NSString *queryString = [NSString stringWithFormat:@"?type=cancel"];
    NSURL *urlWithParams = [NSURL URLWithString:[url.absoluteString stringByAppendingString:queryString]];
    request.URL = urlWithParams;
        
    // Create and start the task
    NSURLSession *session = [NSURLSession sharedSession];
    NSURLSessionDataTask *task = [session dataTaskWithRequest:request completionHandler:^(NSData *data, NSURLResponse *response, NSError *error) {
        if (error) {
            NSLog(@"Native: Error notifying server about call rejection: %@", error);
        } else {
            NSHTTPURLResponse *httpResponse = (NSHTTPURLResponse *)response;
            if (httpResponse.statusCode == 200) {
                NSLog(@"Native: Server notified successfully about call rejection");
            } else {
                NSLog(@"Native: Failed to notify server, status code: %ld", (long)httpResponse.statusCode);
            }
        }
    }];
    [task resume];
}

- (void)notifyServerCallAnswered:(NSString *)callUUID {
    NSLog(@"Native: Call answered with UUID: %@", callUUID);
    
    // Create URL request
    NSURL *url = [NSURL URLWithString:@"https://dfa7658b3e08.ngrok-free.app/api/cons/session/call_status"];
    NSMutableURLRequest *request = [NSMutableURLRequest requestWithURL:url];
    request.HTTPMethod = @"GET";
    [request setValue:@"application/json" forHTTPHeaderField:@"Content-Type"];
    [request setValue:@"cons" forHTTPHeaderField:@"vm-user-type"];
    [request setValue:@"ios" forHTTPHeaderField:@"platform-type"];
    
    // Add auth token if available
    if (self.authToken) {
        [request setValue:self.authToken forHTTPHeaderField:@"vm-user-auth"];
    }
    
    // Create query parameters
    NSString *queryString = [NSString stringWithFormat:@"?type=pick"];
    NSURL *urlWithParams = [NSURL URLWithString:[url.absoluteString stringByAppendingString:queryString]];
    request.URL = urlWithParams;
        
    // Create and start the task
    NSURLSession *session = [NSURLSession sharedSession];
    NSURLSessionDataTask *task = [session dataTaskWithRequest:request completionHandler:^(NSData *data, NSURLResponse *response, NSError *error) {
        if (error) {
            NSLog(@"Native: Error notifying server about call answer: %@", error);
        } else {
            NSHTTPURLResponse *httpResponse = (NSHTTPURLResponse *)response;
            if (httpResponse.statusCode == 200) {
                NSLog(@"Native: Server notified successfully about call answer");
            } else {
                NSLog(@"Native: Failed to notify server, status code: %ld", (long)httpResponse.statusCode);
            }
        }
    }];
    [task resume];
}

// React Native methods
RCT_EXPORT_METHOD(setupNativeCallHandling) {
    dispatch_async(dispatch_get_main_queue(), ^{
        [[CallActionHandler sharedInstance] setupCallObserver];
    });
}

RCT_EXPORT_METHOD(setAuthToken:(NSString *)token) {
    [[CallActionHandler sharedInstance] setAuthToken:token];
}

@end 