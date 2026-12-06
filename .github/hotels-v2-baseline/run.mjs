import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
const root=process.cwd();
const expected=JSON.parse(fs.readFileSync('.github/hotels-v2-baseline/candidate-failures.json','utf8'));
const shard=process.argv[2];
if(!/^[1-4]\/4$/.test(shard)||expected.failures.length!==137)throw Error('invalid baseline inputs');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'hotels-baseline-'));
const cli=path.join(root,'node_modules','.bin','playwright');
const files=[...new Set(expected.failures.map(x=>x.file))].sort();
function reportRun(args,name){
  const output=path.join(tmp,name+'.json');
  const r=spawnSync(cli,['test',...args],{env:{...process.env,PLAYWRIGHT_JSON_OUTPUT_NAME:output},stdio:'inherit'});
  if(r.error)throw r.error;
  if(!fs.existsSync(output))throw Error('missing Playwright report '+name+' exit='+r.status);
  return {code:r.status,report:JSON.parse(fs.readFileSync(output,'utf8'))};
}
function inventory(report){
  const result=[];
  function walk(suite,parents){
    for(const spec of suite.specs||[]){
      const file=path.relative(root,path.resolve(report.config.rootDir,spec.file)).split(path.sep).join('/');
      const title=[...parents,spec.title].join(' › ').trim();
      for(const test of spec.tests||[])if(test.projectName==='chromium')result.push({file,title,line:spec.line,column:spec.column,test});
    }
    for(const child of suite.suites||[])walk(child,[...parents,child.title]);
  }
  for(const suite of report.suites||[])walk(suite,[]);
  return result;
}
const key=x=>x.file+'\0'+x.title;
const listing=reportRun(['--list','--reporter=json','--project=chromium',...files],'list');
if(listing.code!==0||listing.report.errors?.length)throw Error('baseline collection error');
const available=inventory(listing.report);
const byKey=new Map();
for(const x of available){const k=key(x);if(!byKey.has(k))byKey.set(k,[]);byKey.get(k).push(x);}
const selectors=new Set(),matches=new Set();
for(const f of expected.failures){
  const cases=byKey.get(key(f))||[];
  if(cases.length!==1){
    console.log('BASELINE_UNMATCHED='+JSON.stringify({file:f.file,title:f.title,matches:cases.length}));
    continue;
  }
  matches.add(key(f));selectors.add(cases[0].file+':'+cases[0].line);
}
console.log('BASELINE_MATCHED='+matches.size+'/137');
if(!selectors.size)throw Error('no exact tests matched');
const run=reportRun(['--project=chromium','--retries=0','--workers=2','--trace=off','--shard='+shard,'--reporter=list,json','--output='+path.join(tmp,'results'),...selectors],'result');
const observed=inventory(run.report);
const seen=new Set();
for(const x of observed){
  if(!matches.has(key(x)))continue;
  if(seen.has(key(x)))throw Error('duplicate result '+x.title);
  seen.add(key(x));
  const results=x.test.results||[];
  const error=results.flatMap(y=>y.errors||[]).map(e=>String(e.message||e.snippet||'').replace(/\x1b\[[0-9;]*m/g,'').split('\n').filter(Boolean).slice(0,4).join(' ').slice(0,500));
  console.log('BASELINE_RESULT='+JSON.stringify({file:x.file,title:x.title,outcome:x.test.status,attempts:results.map(y=>y.status),error}));
}
console.log('BASELINE_SHARD_SUMMARY='+JSON.stringify({shard,matched:matches.size,observed:seen.size,stats:run.report.stats,globalErrors:run.report.errors?.length||0,exit:run.code}));
process.exitCode=run.code===0&&matches.size===137?0:1;
