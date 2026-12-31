// Dispatch key events to the document in our private offscreen test window only.
#import <Cocoa/Cocoa.h>
#import <WebKit/WebKitLegacy.h>
static void pump(double seconds) {
    NSDate *end=[NSDate dateWithTimeIntervalSinceNow:seconds];
    while([end timeIntervalSinceNow]>0)
        [[NSRunLoop currentRunLoop] runMode:NSDefaultRunLoopMode beforeDate:[NSDate dateWithTimeIntervalSinceNow:.01]];
}
static NSString *js(WebView *v,NSString *s){return [v stringByEvaluatingJavaScriptFromString:s];}
static void press(WebView *v,NSString *text,unsigned short code,NSEventModifierFlags modifiers){
    for(NSNumber *kind in @[@(NSEventTypeKeyDown),@(NSEventTypeKeyUp)]){
        NSEvent *e=[NSEvent keyEventWithType:kind.unsignedIntegerValue location:NSZeroPoint
          modifierFlags:modifiers timestamp:NSProcessInfo.processInfo.systemUptime
          windowNumber:v.window.windowNumber context:nil characters:text charactersIgnoringModifiers:text
          isARepeat:NO keyCode:code];
        NSView *page=v.mainFrame.frameView.documentView;
        if(e.type==NSEventTypeKeyDown)[page keyDown:e];
        else [page keyUp:e];
    }
    pump(.04);
}
static NSString *position(WebView *v){
  return js(v,@"(e=>e.dataset.act||(e.dataset.sort!=null?'rank'+e.dataset.sort:e.dataset.side!=null?'side'+e.dataset.side:''))(document.activeElement)");
}
static BOOL choose(WebView *v, NSString *target){
    for(int turn=0;turn<40;turn++){
      if([position(v) isEqualToString:target]){
        if(![js(v,@"String(document.activeElement.matches('button:enabled') && document.activeElement.getBoundingClientRect().height>=43)") isEqualToString:@"true"])return NO;
        press(v,@" ",49,0);
        return YES;
      }
      press(v,@"\t",48,NSEventModifierFlagOption);
    }
    return NO;
}
int main(int argc,const char **argv){
  if(argc!=2)return 2;
  int width=atoi(argv[1]);
  if(width!=320&&width!=390&&width!=1024)return 2;
  @autoreleasepool {
    NSString *name=@"dist/Four moments.html";
    NSString *html=[NSString stringWithContentsOfFile:name encoding:NSUTF8StringEncoding error:NULL];
    if(![html containsString:@"connect-src 'none'"]||![html containsString:@"id=\"startFour\""])return 1;
    [NSApplication sharedApplication];
    [NSApp setActivationPolicy:NSApplicationActivationPolicyProhibited];
    NSRect bounds=NSMakeRect(0,0,width,840);
    WebView *view=[[WebView alloc] initWithFrame:bounds frameName:nil groupName:nil];
    WebPreferences *settings=[[WebPreferences alloc] initWithIdentifier:nil];
    settings.autosaves=NO; settings.privateBrowsingEnabled=YES;
    settings.javaScriptEnabled=YES;settings.javaScriptCanOpenWindowsAutomatically=NO;
    view.preferences=settings;
    NSWindow *host=[[NSWindow alloc] initWithContentRect:bounds styleMask:NSWindowStyleMaskBorderless backing:NSBackingStoreBuffered defer:YES];
    host.releasedWhenClosed=NO;
    [host setContentView:view];
    [view.mainFrame loadHTMLString:html baseURL:[NSURL fileURLWithPath:[NSFileManager.defaultManager.currentDirectoryPath stringByAppendingPathComponent:name]]];
    for(int i=0;i<140;i++){pump(.05);if([js(view,@"String(!!document.querySelector('[data-act=fourDemo]'))") isEqualToString:@"true"])break;}
    [host makeFirstResponder:view.mainFrame.frameView.documentView];
    js(view,@"window.inputs={tab:0,space:0,clicks:0,untrusted:0};"
             "document.addEventListener('keydown',e=>{if(!e.isTrusted)inputs.untrusted++;if(e.key==='Tab')inputs.tab++;if(e.key===' ')inputs.space++},true);"
             "document.addEventListener('click',e=>{if(e.target.closest('button'))inputs.clicks++},true)");
    NSArray *path=@[@"fourDemo",@"rank0",@"rank1",@"rank2",@"rank3",@"fourOrdered",
                    @"fourQuiz",@"side2",@"fourAgain",@"fourAlone",@"side0",@"fourNote"];
    for(NSString *target in path){
      if(!choose(view,target)){
        fprintf(stderr,"Could not reach %s in %d px. Focus was %s.\n",target.UTF8String,width,position(view).UTF8String);
        return 3;
      }
    }
    NSString *outcome=js(view,@"JSON.stringify({...inputs,notes:document.querySelector('.fourPreview')?.innerText.includes('Maker absent')??false,order:document.querySelector('.fourPreview')?.innerText.includes('Pair C and A')??false})");
    if(!outcome.length)return 4;
    printf("%s\n",outcome.UTF8String);
    [view close];[host close];
  }
  return 0;
}
