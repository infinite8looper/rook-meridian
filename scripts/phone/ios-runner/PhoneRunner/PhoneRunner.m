/* Native touch runner for scripts/phone/ios-safari.mjs.

   One XCUITest that never finishes on its own: it long-polls the phone server
   (scripts/phone/serve.mjs, port from the PHONE_PORT environment variable) for
   commands and plays them on Mobile Safari as real system touches, so the page
   receives trusted pointer events. Coordinates are screen points.

   Commands (JSON objects with "op"):
     ping                          -> "pong"
     frame                         -> web view and screen frames, orientation
     tap      {x,y}                -> one finger tap
     gesture  {paths:[[{x,y,t}]]}  -> any number of simultaneous fingers; each
                                      path is a list of points with times in
                                      seconds from the start of the gesture
     rotate   {orientation}        -> portrait | landscape | landscapeRight
     alert    {button?,wait?}      -> list (and optionally press) alert buttons,
                                      Safari's own and SpringBoard's
     press    {label,wait?}        -> tap a Safari button by accessibility label
     tree                          -> Safari accessibility tree (debugging)
     quit                          -> end the test

   Multi-touch uses XCTest's private event synthesis (XCPointerEventPath and
   XCSynthesizedEventRecord), the same route WebDriverAgent takes. */
#import <XCTest/XCTest.h>

@interface XCPointerEventPath : NSObject
- (instancetype)initForTouchAtPoint:(CGPoint)point offset:(NSTimeInterval)offset;
- (void)moveToPoint:(CGPoint)point atOffset:(NSTimeInterval)offset;
- (void)liftUpAtOffset:(NSTimeInterval)offset;
@end

@interface XCSynthesizedEventRecord : NSObject
- (instancetype)initWithName:(NSString *)name interfaceOrientation:(UIInterfaceOrientation)orientation;
- (void)addPointerEventPath:(XCPointerEventPath *)path;
- (BOOL)synthesizeWithError:(NSError **)error;
@end

@interface XCUIApplication (PhoneRunnerPrivate)
@property (readonly) UIInterfaceOrientation interfaceOrientation;
@end

@interface PhoneRunner : XCTestCase
@end

@implementation PhoneRunner {
  NSString *_base;
  XCUIApplication *_safari;
  XCUIApplication *_springboard;
}

- (id)request:(NSString *)path body:(id)body timeout:(NSTimeInterval)timeout {
  NSMutableURLRequest *request = [NSMutableURLRequest requestWithURL:[NSURL URLWithString:[_base stringByAppendingString:path]]];
  request.timeoutInterval = timeout;
  if (body) {
    request.HTTPMethod = @"POST";
    [request setValue:@"application/json" forHTTPHeaderField:@"content-type"];
    request.HTTPBody = [NSJSONSerialization dataWithJSONObject:body options:0 error:nil];
  }
  dispatch_semaphore_t done = dispatch_semaphore_create(0);
  __block id value = nil;
  __block NSError *failure = nil;
  [[NSURLSession.sharedSession dataTaskWithRequest:request completionHandler:^(NSData *data, NSURLResponse *response, NSError *error) {
    failure = error;
    if (data.length) value = [NSJSONSerialization JSONObjectWithData:data options:NSJSONReadingFragmentsAllowed error:nil];
    dispatch_semaphore_signal(done);
  }] resume];
  dispatch_semaphore_wait(done, dispatch_time(DISPATCH_TIME_NOW, (int64_t)((timeout + 5) * NSEC_PER_SEC)));
  if (failure) return failure;
  return value ?: NSNull.null;
}

static NSDictionary *rect(CGRect r) {
  return @{@"x": @(r.origin.x), @"y": @(r.origin.y), @"width": @(r.size.width), @"height": @(r.size.height)};
}

- (NSArray *)alertButtons:(XCUIApplication *)app {
  NSMutableArray *labels = [NSMutableArray array];
  XCUIElement *alert = app.alerts.firstMatch;
  if (!alert.exists) return labels;
  NSArray<XCUIElement *> *buttons = alert.buttons.allElementsBoundByIndex;
  for (XCUIElement *button in buttons) [labels addObject:button.label ?: @""];
  return labels;
}

- (id)run:(NSDictionary *)command error:(NSString **)error {
  NSString *op = command[@"op"];
  if ([op isEqualToString:@"ping"]) return @"pong";
  if ([op isEqualToString:@"frame"]) {
    XCUIElement *web = _safari.webViews.firstMatch;
    XCUIElement *window = _safari.windows.firstMatch;
    return @{@"web": web.exists ? rect(web.frame) : NSNull.null,
             @"window": window.exists ? rect(window.frame) : NSNull.null,
             @"deviceOrientation": @(XCUIDevice.sharedDevice.orientation),
             @"interfaceOrientation": @(_safari.interfaceOrientation),
             @"state": @(_safari.state)};
  }
  if ([op isEqualToString:@"tap"] || [op isEqualToString:@"gesture"]) {
    NSArray *paths = command[@"paths"];
    if ([op isEqualToString:@"tap"])
      paths = @[@[@{@"x": command[@"x"], @"y": command[@"y"], @"t": @0}, @{@"x": command[@"x"], @"y": command[@"y"], @"t": @0.07}]];
    UIInterfaceOrientation orientation = _safari.interfaceOrientation;
    CGSize screen = _safari.windows.firstMatch.frame.size;
    // Synthesized touches are placed in the device's portrait frame whatever
    // the interface orientation (measured on iOS 26.5), so turn the points.
    CGPoint (^place)(NSDictionary *) = ^CGPoint(NSDictionary *point) {
      CGFloat x = [point[@"x"] doubleValue], y = [point[@"y"] doubleValue];
      if (orientation == UIInterfaceOrientationLandscapeRight) return CGPointMake(screen.height - y, x);
      if (orientation == UIInterfaceOrientationLandscapeLeft) return CGPointMake(y, screen.width - x);
      if (orientation == UIInterfaceOrientationPortraitUpsideDown) return CGPointMake(screen.width - x, screen.height - y);
      return CGPointMake(x, y);
    };
    XCSynthesizedEventRecord *record = [[XCSynthesizedEventRecord alloc] initWithName:@"phone gesture"
                                                                 interfaceOrientation:orientation];
    for (NSArray *points in paths) {
      if (points.count < 2) { *error = @"a touch path needs a start and an end point"; return nil; }
      NSDictionary *last = points.lastObject;
      CGPoint at = place(points.firstObject);
      XCPointerEventPath *path = [[XCPointerEventPath alloc] initForTouchAtPoint:at offset:[points.firstObject[@"t"] doubleValue]];
      for (NSUInteger i = 1; i < points.count; i++) {
        // A finger that stays put needs no move: the lift time holds it.
        CGPoint next = place(points[i]);
        if (CGPointEqualToPoint(next, at)) continue;
        [path moveToPoint:next atOffset:[points[i][@"t"] doubleValue]];
        at = next;
      }
      [path liftUpAtOffset:[last[@"t"] doubleValue]];
      [record addPointerEventPath:path];
    }
    NSError *failure = nil;
    if (![record synthesizeWithError:&failure]) { *error = failure.description ?: @"event synthesis failed"; return nil; }
    return @YES;
  }
  if ([op isEqualToString:@"rotate"]) {
    NSString *to = command[@"orientation"];
    UIDeviceOrientation orientation = [to isEqualToString:@"portrait"] ? UIDeviceOrientationPortrait
        : [to isEqualToString:@"landscapeRight"] ? UIDeviceOrientationLandscapeRight : UIDeviceOrientationLandscapeLeft;
    XCUIDevice.sharedDevice.orientation = orientation;
    return @(XCUIDevice.sharedDevice.orientation);
  }
  if ([op isEqualToString:@"alert"]) {
    NSTimeInterval wait = [command[@"wait"] doubleValue];
    NSString *button = command[@"button"];
    NSDate *until = [NSDate dateWithTimeIntervalSinceNow:wait];
    for (;;) {
      for (XCUIApplication *app in @[_safari, _springboard]) {
        NSArray *labels = [self alertButtons:app];
        if (!labels.count) continue;
        XCUIElement *alert = app.alerts.firstMatch;
        NSMutableArray *texts = [NSMutableArray array];
        for (XCUIElement *text in alert.staticTexts.allElementsBoundByIndex) [texts addObject:text.label ?: @""];
        BOOL pressed = NO;
        if (button.length && alert.buttons[button].exists) { [alert.buttons[button] tap]; pressed = YES; }
        return @{@"app": app == _safari ? @"safari" : @"springboard", @"buttons": labels, @"text": texts, @"pressed": @(pressed)};
      }
      if ([until timeIntervalSinceNow] <= 0) return NSNull.null;
      [NSThread sleepForTimeInterval:0.2];
    }
  }
  if ([op isEqualToString:@"press"]) {
    XCUIElement *button = _safari.buttons[command[@"label"]].firstMatch;
    if (![button waitForExistenceWithTimeout:[command[@"wait"] doubleValue]]) return @NO;
    [button tap];
    return @YES;
  }
  if ([op isEqualToString:@"tree"]) return _safari.debugDescription;
  *error = [NSString stringWithFormat:@"unknown runner op %@", op];
  return nil;
}

- (void)testServeTouches {
  self.continueAfterFailure = YES;
  NSString *port = NSProcessInfo.processInfo.environment[@"PHONE_PORT"] ?: @"8471";
  _base = [NSString stringWithFormat:@"http://localhost:%@/__phone/", port];
  _safari = [[XCUIApplication alloc] initWithBundleIdentifier:@"com.apple.mobilesafari"];
  _springboard = [[XCUIApplication alloc] initWithBundleIdentifier:@"com.apple.springboard"];
  int failures = 0;
  for (;;) {
    id job = [self request:@"runner/poll" body:nil timeout:30];
    if ([job isKindOfClass:NSError.class]) {
      // The server went away: give it a minute, then end the test.
      if (++failures > 60) return;
      [NSThread sleepForTimeInterval:1];
      continue;
    }
    failures = 0;
    if (![job isKindOfClass:NSDictionary.class]) continue;
    NSDictionary *command = job[@"command"];
    if ([command[@"op"] isEqualToString:@"quit"]) {
      [self request:@"runner/result" body:@{@"id": job[@"id"], @"ok": @YES, @"value": @"bye"} timeout:5];
      return;
    }
    NSString *error = nil;
    id value = nil;
    @try {
      value = [self run:command error:&error];
    } @catch (NSException *exception) {
      error = [NSString stringWithFormat:@"%@: %@", exception.name, exception.reason];
    }
    NSDictionary *reply = error ? @{@"id": job[@"id"], @"ok": @NO, @"error": error}
                                : @{@"id": job[@"id"], @"ok": @YES, @"value": value ?: NSNull.null};
    [self request:@"runner/result" body:reply timeout:5];
  }
}

@end
