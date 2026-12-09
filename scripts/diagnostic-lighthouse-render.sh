#!/usr/bin/env bash
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == true ]]
[[ "$#" == 1 && ( "$1" == mobile || "$1" == desktop ) ]]
profile="$1"
mkdir -p .render-evidence
node server.js > .render-evidence/server.log 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
ready=false
for attempt in $(seq 1 60); do
  if curl --silent --fail --max-time 2 http://127.0.0.1:3001/index.html >/dev/null; then ready=true; break; fi
  kill -0 "$server"
  sleep 1
done
[[ "$ready" == true ]]
node --input-type=module - "$profile" <<'NODE'
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
const profile=process.argv[2];
const mobile=profile==='mobile';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
try {
  for (const pageName of ['index','packing']) {
    const context=await browser.newContext({
      viewport:mobile?{width:412,height:823}:{width:1350,height:940},
      deviceScaleFactor:mobile?1.75:1,
      isMobile:mobile,
      hasTouch:mobile,
      userAgent:mobile?'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Mobile Safari/537.36':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
    });
    try {
      const page=await context.newPage();
      await page.addInitScript(()=>{
        const describe=node=>{
          if (!node || node.nodeType!==1) return null;
          const path=[];
          for (let el=node;el&&path.length<5;el=el.parentElement) {
            path.unshift(el.localName+(el.id?'#'+el.id:'')+Array.from(el.classList||[]).slice(0,3).map(c=>'.'+c).join(''));
            if(el.id)break;
          }
          return path.join(' > ');
        };
        const rect=r=>r?{x:r.x,y:r.y,width:r.width,height:r.height}:null;
        const data={shifts:[],lcp:[],supported:PerformanceObserver.supportedEntryTypes};
        Object.defineProperty(window,'__ceRenderEvidence',{value:data});
        if(data.supported.includes('layout-shift'))new PerformanceObserver(list=>{
          for(const e of list.getEntries())if(!e.hadRecentInput)data.shifts.push({
            time:e.startTime,value:e.value,sources:e.sources.map(s=>({selector:describe(s.node),previous:rect(s.previousRect),current:rect(s.currentRect)}))
          });
        }).observe({type:'layout-shift',buffered:true});
        if(data.supported.includes('largest-contentful-paint'))new PerformanceObserver(list=>{
          for(const e of list.getEntries())data.lcp.push({time:e.startTime,renderTime:e.renderTime,loadTime:e.loadTime,size:e.size,selector:describe(e.element),url:e.url||null});
        }).observe({type:'largest-contentful-paint',buffered:true});
      });
      const response=await page.goto('http://127.0.0.1:3001/'+pageName+'.html',{waitUntil:'load',timeout:30000});
      if(!response?.ok())throw Error('Unexpected HTTP status for '+pageName);
      await page.waitForTimeout(3000);
      const data=await page.evaluate(()=>window.__ceRenderEvidence);
      if(!data?.supported?.includes('layout-shift')||!data?.supported?.includes('largest-contentful-paint'))throw Error('Browser observers unavailable');
      const report={profile,page:pageName,browser:browser.version(),throttling:'unthrottled observed timings, not Lighthouse simulated scores',...data};
      writeFileSync('.render-evidence/'+pageName+'-observer.json',JSON.stringify(report,null,2));
      console.log(JSON.stringify(report));
    }finally{await context.close();}
  }
}finally{await browser.close();}
NODE
# Keep the raw trace independently of the Lighthouse audit parser.
flags=()
if [[ "$profile" == desktop ]]; then flags+=(--preset=desktop); fi
for page in index packing; do
  node node_modules/lighthouse/cli/index.js "http://127.0.0.1:3001/$page.html" "${flags[@]}" --chrome-flags="--headless --no-sandbox" --output=json --output-path=".render-evidence/$page.json" --save-assets --quiet
done
