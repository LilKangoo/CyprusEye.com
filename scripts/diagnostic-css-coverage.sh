#!/usr/bin/env bash
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == true ]]
mkdir -p .css-evidence
node server.js > .css-evidence/server.log 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
ready=false
for attempt in $(seq 1 60); do
  if curl --silent --fail --max-time 2 http://127.0.0.1:3001/index.html >/dev/null; then ready=true; break; fi
  kill -0 "$server"
  sleep 1
done
[[ "$ready" == true ]]
node --input-type=module <<'NODE'
import {chromium} from 'playwright';
import {writeFileSync} from 'node:fs';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
const viewports=[{width:320,height:700},{width:412,height:823},{width:768,height:1024},{width:1024,height:768},{width:1350,height:940},{width:1920,height:1080}];
try {
  for(const name of ['index','packing']){
    const ranges=new Map();
    const sheetName=name==='index'?'home-startup.css':'packing-startup.css';
    const observations=[];
    for(const viewport of viewports){
      for(const lang of ['en','pl']){
        const context=await browser.newContext({viewport,deviceScaleFactor:1,isMobile:viewport.width<600,hasTouch:viewport.width<600});
        try {
          const page=await context.newPage();
          const cdp=await context.newCDPSession(page);
          const sheets=new Map();
          cdp.on('CSS.styleSheetAdded',({header})=>sheets.set(header.styleSheetId,header.sourceURL));
          await cdp.send('DOM.enable');
          await cdp.send('CSS.enable');
          await cdp.send('CSS.startRuleUsageTracking');
          const suffix=name==='index'&&lang==='en'?'':'?lang='+lang;
          const response=await page.goto('http://127.0.0.1:3001/'+name+'.html'+suffix,{waitUntil:'load',timeout:30000});
          if(!response?.ok()) throw Error('HTTP '+name);
          await page.waitForTimeout(1000);
          const {ruleUsage}=await cdp.send('CSS.stopRuleUsageTracking');
          const matching=ruleUsage.filter(x=>x.used&&sheets.get(x.styleSheetId)?.includes('/assets/css/'+sheetName));
          for(const row of matching)ranges.set(row.startOffset+':'+row.endOffset,[row.startOffset,row.endOffset]);
          observations.push({viewport,lang,matched:matching.length});
        }finally{await context.close();}
      }
    }
    const report={name,sheetName,observations,ranges:[...ranges.values()].sort((a,b)=>a[0]-b[0])};
    writeFileSync('.css-evidence/'+name+'.json',JSON.stringify(report,null,2));
    console.log(JSON.stringify({name,observations,unique:report.ranges.length}));
    if(!report.ranges.length)throw Error('Missing stylesheet coverage: '+name);
  }
}finally{await browser.close();}
NODE
