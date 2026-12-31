// Local, transient WebKit test view for the trusted project bundle.
// Does not use browser sessions or open a window. No network navigation.
#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>
#import <WebKit/WebKitLegacy.h>
#include <stdio.h>
static void spin(double s) {
    NSDate *end=[NSDate dateWithTimeIntervalSinceNow:s];
    while(end.timeIntervalSinceNow>0)
        [[NSRunLoop currentRunLoop] runMode:NSDefaultRunLoopMode beforeDate:[NSDate dateWithTimeIntervalSinceNow:.01]];
}
static NSString *js(WebView *view, NSString *s){
    return [view stringByEvaluatingJavaScriptFromString:s];
}
static void shot(WebView *view,int width,NSString *label){
    spin(.08);
    for(int n=0;n<95;n++){
      if([js(view,@"String([...document.images].every(i=>i.complete&&i.naturalWidth>0)&&document.fonts.status==='loaded')") isEqualToString:@"true"])break;
      spin(.04);
    }
    NSView *content=view.mainFrame.frameView.documentView;
    if(!content)exit(5);
    NSSize size=content.frame.size;
    NSString *facts=[label isEqualToString:@"card"]?@"{}":js(view,@"window.layoutFacts()");
    printf("LAYOUT %s %s\n",label.UTF8String,facts.UTF8String);
    fflush(stdout);
    if(size.height<300||size.width<200)exit(6);
    NSString *only=NSProcessInfo.processInfo.environment[@"SHOTS"];
    if (only && ![[only componentsSeparatedByString:@","] containsObject:label] && ![label isEqualToString:@"failed"])return;
    NSRect frame=content.bounds;
    // A fixed dialog covers the viewport. A full-page capture would expose
    // unrelated content beyond its backdrop that the person cannot see.
    if([js(view,@"String(!!document.querySelector('dialog[open]'))") isEqualToString:@"true"]){
      frame=NSIntersectionRect(content.visibleRect,frame);
      size=frame.size;
      if(size.width<200||size.height<300)exit(6);
    }
    BOOL coverOnly=[label isEqualToString:@"home"] && NSProcessInfo.processInfo.environment[@"COVER_ONLY"]!=nil;
    if(coverOnly){
      CGFloat edge=ceil([js(view,@"String(document.querySelector('.cover').getBoundingClientRect().bottom+scrollY+18)") doubleValue]);
      if(edge<300||edge>size.height)return;
      frame.size.height=edge;size.height=edge;
    }
    NSBitmapImageRep *bitmap=[content bitmapImageRepForCachingDisplayInRect:frame];
    if(!bitmap)exit(7);
    [content cacheDisplayInRect:frame toBitmapImageRep:bitmap];
    if([label isEqualToString:@"home"]){
      NSString *box=js(view,@"JSON.stringify((()=>{const b=document.querySelector('.cover img').getBoundingClientRect();return [b.left+scrollX,b.top+scrollY,b.width,b.height]})())");
      NSArray *b=[NSJSONSerialization JSONObjectWithData:[box dataUsingEncoding:NSUTF8StringEncoding] options:0 error:NULL];
      int colorful=0,total=0;
      for(int i=1;i<32;i++)for(int j=1;j<32;j++){
        int x=([b[0] doubleValue]+i*[b[2] doubleValue]/32)*bitmap.pixelsWide/size.width;
        int y=([b[1] doubleValue]+j*[b[3] doubleValue]/32)*bitmap.pixelsHigh/size.height;
        NSColor *sample=[[bitmap colorAtX:x y:y] colorUsingColorSpace:NSColorSpace.sRGBColorSpace];
        if(sample&&fabs(sample.redComponent-sample.blueComponent)>.22)colorful++;
        total++;
      }
      printf("COVER %d %d %d\n",width,colorful,total);
      fflush(stdout);
    }
    NSData *png=[bitmap representationUsingType:NSBitmapImageFileTypePNG properties:@{}];
    NSString *out=[NSString stringWithFormat:@"work/ui/%@-%d.png",coverOnly?@"cover":label,width];
    if(![png writeToFile:out atomically:YES])exit(8);
}
int main(int argc,const char **argv){
  int errors=0;
  @autoreleasepool {
    if(argc<2)return 1;
    BOOL runtime=NSProcessInfo.processInfo.environment[@"RUNTIME"]!=nil;
    BOOL card=NSProcessInfo.processInfo.environment[@"CARD"]!=nil;
    NSString *path=card?@"dist/Corn kitchen card.html":runtime?@"BY FEEL.html":@"dist/BY FEEL.html";
    NSString *starter=NSProcessInfo.processInfo.environment[@"STARTER"];
    if(starter){
      NSArray *pages=@[@"BY FEEL",@"Your moment",@"One pour",@"One fold",@"Four moments",@"Two kitchens",@"Folding the corn",
        @"Just right",@"One spoon",@"Two passes",@"Two rhythms",@"Mira’s dip",@"Toast",@"Corn kitchen card"];
      if(![pages containsObject:starter]||runtime||card!=[starter isEqualToString:@"Corn kitchen card"])return 14;
      path=[NSString stringWithFormat:@"dist/%@.html",starter];
    }
    NSString *html=[NSString stringWithContentsOfFile:path encoding:NSUTF8StringEncoding error:NULL];
    // Personal lesson pages use HTML-escaped attribute quotes. Read the
    // same restrictive meta tag in both representations. Load original bytes.
    NSRange head=[html rangeOfString:@"<meta http-equiv=\"Content-Security-Policy\" content=\""];
    if(head.location==NSNotFound)return 3;
    NSUInteger offset=NSMaxRange(head);
    NSRange end=[html rangeOfString:@"\"" options:0 range:NSMakeRange(offset,html.length-offset)];
    if(end.location==NSNotFound)return 3;
    NSString *policy=[[html substringWithRange:NSMakeRange(offset,end.location-offset)] stringByReplacingOccurrencesOfString:@"&#39;" withString:@"'"];
    if(![policy containsString:@"default-src 'none'"]||![policy containsString:@"connect-src 'none'"]||
       ![policy containsString:card?@"script-src 'none'":@"'sha256-"])return 3;
    [NSApplication sharedApplication];
    [NSApp setActivationPolicy:NSApplicationActivationPolicyProhibited];
    for(int i=1;i<argc;i++){
      @autoreleasepool {
        int width=atoi(argv[i]);
        if(width<300||width>1900)return 4;
        NSRect area=NSMakeRect(0,0,width,900);
        WebView *view=[[WebView alloc] initWithFrame:area frameName:nil groupName:nil];
        WebPreferences *settings=[[WebPreferences alloc] initWithIdentifier:nil];
        settings.autosaves=NO;
        settings.javaScriptEnabled=!card;
        settings.javaScriptCanOpenWindowsAutomatically=NO;
        settings.loadsImagesAutomatically=YES;
        settings.plugInsEnabled=NO;
        settings.privateBrowsingEnabled=YES;
        view.preferences=settings;
        NSString *sample=NSProcessInfo.processInfo.environment[@"SAMPLE"];
        NSDictionary *allowed=@{@"mp4":@"work/mix.mp4",@"frames":@"examples/mix.byfeelclip",
          @"pour":@"work/pour.mp4",@"phone":@"work/phone-compatible.mov"};
        NSWindow *host=nil;
        if(sample){
          if(!allowed[sample])return 8;
          host=[[NSWindow alloc] initWithContentRect:area styleMask:NSWindowStyleMaskBorderless backing:NSBackingStoreBuffered defer:YES];
          host.releasedWhenClosed=NO;
          [host setContentView:view];
        }
        [[view mainFrame] loadHTMLString:html baseURL:[NSURL fileURLWithPath:[NSFileManager.defaultManager.currentDirectoryPath stringByAppendingPathComponent:path]]];
        spin(.5);
        if(card){
          for(int n=0;n<200&&view.isLoading;n++)spin(.05);
          spin(.3);
          DOMDocument *doc=view.mainFrame.DOMDocument;
          unsigned images=[doc getElementsByTagName:@"img"].length;
          unsigned scripts=[doc getElementsByTagName:@"script"].length;
          if(images!=14||scripts||[doc getElementsByTagName:@"h1"].length!=1)return 13;
          printf("CARD %d %d images %d scripts\n",width,images,scripts);
          shot(view,width,@"card");
          [view close];
          continue;
        }
        for(int n=0;n<160;n++){
          if([js(view,@"String(document.readyState==='complete'&&document.querySelector('h1')!==null&&document.fonts.status==='loaded'&&[...document.images].every(i=>i.complete&&i.naturalWidth>0))") isEqualToString:@"true"])break;
          spin(.06);
        }
        NSString *tests=[NSString stringWithContentsOfFile:@"tests/screens.js" encoding:NSUTF8StringEncoding error:NULL];
        js(view,tests);
        if(NSProcessInfo.processInfo.environment[@"BOARD_PHOTOS"]){
          NSDictionary *pictures=@{@"left02":@"work/boards/left02.jpg",@"right04":@"work/boards/right04.jpg",
            @"cover":@"app/assets/spoon.jpg"};
          js(view,@"window.photoExamples={}");
          for(NSString *k in pictures){
            NSData *item=[NSData dataWithContentsOfFile:pictures[k]];
            if(!item.length||item.length>2000000)return 22;
            js(view,[NSString stringWithFormat:@"window.photoExamples.%@='%@'",k,[item base64EncodedStringWithOptions:0]]);
          }
          NSData *boardData=[NSData dataWithContentsOfFile:@"reports/board-points.json"];
          NSArray *points=[NSJSONSerialization JSONObjectWithData:boardData options:0 error:NULL][@"right04"];
          if(points.count!=54)return 23;
          NSString *coords=[[NSString alloc] initWithData:[NSJSONSerialization dataWithJSONObject:points options:0 error:NULL] encoding:NSUTF8StringEncoding];
          js(view,[NSString stringWithFormat:@"window.testPoints=%@",coords]);
        }
        if(sample){
          NSData *bytes=[NSData dataWithContentsOfFile:allowed[sample]];
          if(!bytes.length||bytes.length>9000000)return 8;
          NSString *ext=[allowed[sample] pathExtension];
          if(NSProcessInfo.processInfo.environment[@"FORCE"])js(view,@"window.forceCompatibility=true");
          js(view,[NSString stringWithFormat:@"window.uploadBytes='%@';window.formatForTest='%@';window.signalTest=%@",[bytes base64EncodedStringWithOptions:0],ext,([sample isEqualToString:@"signal"]||[sample isEqualToString:@"pour"])?@"true":@"false"]);
        }
        NSString *suite=NSProcessInfo.processInfo.environment[@"SCREENS"] ?: @"home,glass,line,secondglass,blindline,matched,story,mylesson,demo,measureglass,savedglass,rehearsal,without,clearglass,falseguess,offtarget,keepdifference,learnexception,leaveexception,lesson,share,privacy,compare,yogurt,spoonmeasure,calibration,recall,reflect,swirl,correction,noguide,capture,memory,interview,save,edit,erase,video,media,decision,pictures,kept,point,before,middle,after,end,pair,crop,preview,replay,finish,resend,clean,spoon,choosecall,tellcalls,tryrecord,firstcall,firstlook,passphone,secondcall,secondlook,bothcalls,checkcalls,keepcalls,sendcalls,removechoices,clearcalls,askvideo,fastcrop,faststrip,fastask,oneturn,fastkeep,fastlesson,fasttest,fastclean,rhythms,tryrhythm,switchrhythm,checkrhythm,blindrhythm,buildways,firstpath,secondpath,paired,pairfile,clearpair,rounds,samecook,helped,samplesigns,dipprobe,unaided,firstmeasure,nextcook,latercheck,roundresult,logging,crossed,noscore,wipe,assigned,revealchoice,lockprobe,protect,makelock,importlock,passwrong,passright,readable,lockclear,momentdemo,readytest,readnow,windowsetup,windowask,ingap,checkearly,earlyanswer,contradict,certainly,keepwindow,reopenwindow,erasewindow,closervideo,closercrop,closerstrip,closerask,midpoint,quarter,onehit,insidereview,insidekeep,insideprint,insideclean,returnstart,returnmake,rechoose,returnpass,returnjudge,returnreview,returnmore,returnfirst,returnsecond,returnpair,returnopen,replyfile,replydigits,replyrepeat,replyincorrect,replycorrect,replyanother,replyboth,replydone,twins,backbeat,passanswer,mirrored,mirrortest,mirrorback,myvideo,ownmark,owncheck,markoptions,ownresult,passclose,twinvideo,pairbegin,pairdots,betweenframes,pairearly,pairreturn,pairlater,pairproof,pairkept,pairredact,pairclear,freshstart,freshdots,freshearlier,freshother,freshcheck,freshblind,freshrevise,freshresult,freshexception,freshclear,boardstart,boardview,boardside,edgevideo,edgeopen,edgetap,edgelead,edgeother,edgekeep,edgeshare,edgeattempt,edgemark,edgecheck,edgefeedback,edgedone,foldbegin,folddrawing,foldmargin,foldblank,foldchoice,foldreveal,foldrepeat,foldproportion,foldspecial,folddone,linefilm,linemark,linecheck,linedeep,linerule,linekept,lineshare,linepractice,lineedit,linewithout,linedone,foldtest,foldcap,foldready,foldone,foldtwo,foldthree,foldfour,foldchange,foldretry,foldcopy,foldfinish,fourcompare,fourdemo,fourorder,fourfirst,fourquiz,fourtrap,fouragain,foursolo,fournotes,fourhands,fourmaker,fourhand,fourtied,fourchoose,fourprivate,fourdecision,fourchanged,fourbackup,fourrecord,fourpictures,fourexport,fourimport,fourreader,fourdone,cupsstart,cupsmaker,cupsorder,cupspair,cupshidden,cupsreveal,fourend,lastvideo,lastshort,lastcancel,lastindex,lastchoose,lastdetail,lastat,cameraconsent,camerarun,camerabuffer,camerapick,camerause,cameraopen,cameracrop,cameraimage,cameradiscard,cupsguide,cupsaccept,cupslesson,cupsadapt,cupssecond,cupsmemory,cupsswitch,cupsclear";
        for (NSString *label in [suite componentsSeparatedByString:@","]){
          if([label rangeOfCharacterFromSet:[[NSCharacterSet lowercaseLetterCharacterSet] invertedSet]].location!=NSNotFound)return 10;
          NSString *result=js(view,[NSString stringWithFormat:@"window.checkScreen('%@')",label]);
          printf("TEST %d %s\n",width,result.UTF8String);
          fflush(stdout);
          if(![result containsString:@"\"pass\":true"]){shot(view,width,@"failed");errors++;break;}
          if([@[@"lineupload",@"linesave",@"linezoom",@"pairphotos"] containsObject:label]){
            for(int n=0;n<160;n++){
              if([js(view,@"String(!!document.querySelector('#sheetFrame,dialog [name=depth],dialog .error:not([hidden])'))") isEqualToString:@"true"])break;
              spin(.05);
            }
          }
          if([label isEqualToString:@"lastvideo"]||[label isEqualToString:@"linefilm"]||[label isEqualToString:@"twinvideo"]||[label isEqualToString:@"edgevideo"]||[label isEqualToString:@"video"]||[label isEqualToString:@"askvideo"]||[label isEqualToString:@"closervideo"]||[label isEqualToString:@"pictures"]||[label isEqualToString:@"upload"]){
            NSString *prior=nil;
            for(int n=0;n<(runtime?27000:140);n++){
              if(runtime&&n%12==0){
                NSString *phase=js(view,@"document.querySelector('#reading, #loadingLabel')?.textContent");
                if(![phase isEqualToString:prior]){printf("READER %s\n",phase.UTF8String);fflush(stdout);prior=phase;}
              }
              if([js(view,@"String(!!document.querySelector('[data-act=mark], [data-act=finish], #mediaError:not([hidden]), #describe .error:not([hidden]), #reading ~ .error:not([hidden])'))") isEqualToString:@"true"])break;
              spin(.1);
            }
          }
          if([@[@"myvideo",@"owncheck",@"pairdots",@"pairearly",@"freshstart",@"freshdots",@"freshearlier",@"phonedots",@"edgetap",@"edgelead",@"edgeattempt",@"edgemark"] containsObject:label]){
            NSString *watch=([label isEqualToString:@"myvideo"]||[label isEqualToString:@"freshstart"]||[label isEqualToString:@"edgeattempt"])?@"!!document.querySelector('#passFrame')":
              ([label isEqualToString:@"pairearly"]||[label isEqualToString:@"freshearlier"]||[label isEqualToString:@"edgelead"])?@"!!document.querySelector('#landingTime, [data-act=byHand]')":@"!!document.querySelector('#leadTime')";
            for(int n=0;n<180;n++){
              if([js(view,[NSString stringWithFormat:@"String(%@||!!document.querySelector('dialog .error:not([hidden])'))",watch]) isEqualToString:@"true"])break;
              spin(.05);
            }
          }
          if([@[@"makelock",@"importlock",@"passwrong",@"passright"] containsObject:label]){
            NSString *watch=[label isEqualToString:@"makelock"]?@"!!window.lockOut":
              [label isEqualToString:@"importlock"]?@"!!document.querySelector('#readLock')":
              [label isEqualToString:@"passwrong"]?@"!!document.querySelector('#readLock .error:not([hidden])')":
              @"!document.querySelector('#readLock')";
            for(int t=0;t<1600;t++){
              if([js(view,[NSString stringWithFormat:@"String(%@)",watch]) isEqualToString:@"true"])break;
              spin(.05);
            }
          }
          if([label isEqualToString:@"cameraopen"]||[label isEqualToString:@"clipfour"]){
            for(int n=0;n<160;n++){
              if([js(view,@"String(!!document.querySelector('dialog [data-act=make]:not([disabled])'))") isEqualToString:@"true"])break;
              spin(.05);
            }
          }
          if([label isEqualToString:@"cameracrop"]||[label isEqualToString:@"crop"]||[label isEqualToString:@"faststrip"]||[label isEqualToString:@"closerstrip"]){
            for(int n=0;n<80;n++){
              if([js(view,@"String((document.querySelectorAll('.stripGrid img').length===12&&[...document.querySelectorAll('.stripGrid img')].every(el=>el.complete))||!!document.querySelector('dialog .error:not([hidden])'))") isEqualToString:@"true"])break;
              spin(.05);
            }
          }
          if([@[@"returnmake",@"rechoose",@"returnopen",@"replyfile",@"replyrepeat",@"replyincorrect",@"replycorrect",@"replyanother",@"guidefirst"] containsObject:label]){
            NSString *watch=[label isEqualToString:@"returnmake"]?@"window.qText?.length===1":
              [label isEqualToString:@"rechoose"]?@"window.qText?.length===2":
              [label isEqualToString:@"returnopen"]||[label isEqualToString:@"replyrepeat"]?@"!!document.querySelector('[data-act=beginReturn]')":
              [label isEqualToString:@"replyfile"]?@"!!document.querySelector('#answerNumber')":
              [label isEqualToString:@"replyincorrect"]?@"!!document.querySelector('main .error:not([hidden])')":
              @"!document.querySelector('#readReply')";
            for(int t=0;t<140;t++){
              if([js(view,[NSString stringWithFormat:@"String(%@)",watch]) isEqualToString:@"true"])break;
              spin(.05);
            }
          }
          if([label isEqualToString:@"midpoint"]||[label isEqualToString:@"quarter"]){
            for(int n=0;n<130;n++){
              if([js(view,@"String(!document.querySelector('#waitingForFrame'))") isEqualToString:@"true"])break;
              spin(.05);
            }
          }
          if([@[@"lastindex",@"cameraconsent",@"camerarun"] containsObject:label]){
            NSString *watch=[label isEqualToString:@"cameraconsent"]?
              @"String(window.cameraTest?.pics.every(i=>i.complete&&i.naturalWidth))":
              [label isEqualToString:@"camerarun"]?@"String(!!window.cameraTest?.run)":
              @"String(document.querySelectorAll('dialog [data-last]').length===6||!!document.querySelector('dialog .error:not([hidden])'))";
            for(int n=0;n<350;n++){
              if([js(view,watch) isEqualToString:@"true"])break;
              spin(.05);
            }
          }
          if([label isEqualToString:@"fournotes"]||[label isEqualToString:@"fourexport"]){
            for(int n=0;n<150;n++){
              if([js(view,@"String(window.fourFiles?.length===1)") isEqualToString:@"true"])break;
              spin(.04);
            }
          }
          if([label isEqualToString:@"fourrecord"]||[label isEqualToString:@"fourallow"]||[label isEqualToString:@"fourimport"]){
            NSString *waitFor=![label isEqualToString:@"fourimport"]?
              @"String(document.getElementById('fourProposed')?.innerText.includes('suggested'))":
              @"String(!!document.querySelector('main [name=mySign]'))";
            for(int n=0;n<140;n++){
              if([js(view,waitFor) isEqualToString:@"true"])break;
              spin(.04);
            }
          }
          shot(view,width,label);
        }
        [view close];[host close];
      }
    }
  }
  return errors?11:0;
}
