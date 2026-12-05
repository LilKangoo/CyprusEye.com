// Actual runtime helpers and repository, with no external requests.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const src=readFileSync('js/hotels-v2-partner-workspace.js','utf8');
const start=src.indexOf('// BEGIN LOCAL_OPERATIONAL_IMPORT_STATUS');
const end=src.indexOf('// END LOCAL_OPERATIONAL_IMPORT_STATUS');
assert.ok(start>=0&&end>start);
const calendar=vm.runInNewContext(src.slice(start,end)+'\ncalendarOperationalStatus;');
const health={status:'healthy',last_success_at:'2026-12-05T00:00:00Z',last_failure_at:null,consecutive_failures:0};
const source={is_enabled:true,review_status:'reviewed',secret_configured:true,health};
const control=(sources,ready=true,enabled=true)=>({sources,hotel_external_sync_enabled:enabled,provider_capability:{stage:'provider_types_active',worker_scheduler_ready:ready}});
const key=(value,enabled=true)=>calendar(value,enabled).key;
test('enabling a source without a successful import never claims import success',()=>{
  assert.equal(key(control([{...source,health:{...health,status:'never_synced',last_success_at:null}}])),'syncPending');
  assert.equal(key(control([{...source,health:{...health,last_success_at:null}}])),'syncWarning');
});
test('healthy imports require worker readiness, reviewed source and exact successful outcome',()=>{
  assert.equal(key(control([source])),'syncImported');
  assert.equal(calendar(control([source]),true).tone,'success');
  assert.equal(key(control([source],false)),'syncWarning');
  assert.equal(key(control([{...source,review_status:'requires_review'}])),'syncWarning');
  assert.equal(key(control([{...source,secret_configured:false}])),'syncWarning');
  assert.equal(key(control([{...source,health:{...health,status:'degraded',consecutive_failures:1}}])),'syncWarning');
  assert.equal(key(control([{...source,health:{...health,last_failure_at:'2026-12-05T01:00:00Z'}}])),'syncWarning');
});
test('mixed source health and disabled or missing controls do not show a green import status',()=>{
  assert.equal(key(control([source,{...source,health:{...health,status:'never_synced',last_success_at:null}}])),'syncPending');
  assert.equal(key(control([source,{...source,health:{...health,status:'degraded'}}])),'syncWarning');
  assert.equal(key(control([{...source,is_enabled:false}])),'syncConfigured');
  assert.equal(key(control([])),'notConfigured');
  assert.equal(key(control([source]),false),'syncOff');
  assert.equal(key(control([source],true,false)),'syncOff');
  assert.equal(key(null),'statusUnavailable');
});
const HOTEL='9b6d99a0-923a-4fbc-be54-c066e856e6ca';
const OTHER='11111111-1111-4111-8111-111111111111';
const response={contract_version:'hotels_v2_public_request_only_capability_114497_v1',hotel_id:HOTEL,can_submit:true};
function repository(rpc){
  const ctx={TextEncoder,window:{getSupabase:()=>({rpc})}};
  for(const name of ['admin/hotels-v2-workspace-core.js','js/hotels-v2-partner-workspace-core.js','js/hotels-v2-partner-workspace-repository.js'])vm.runInNewContext(readFileSync(name,'utf8'),ctx);
  return ctx.HotelsV2PartnerWorkspaceRepository;
}
test('pilot status uses only the exact existing public read contract, not global flags',async()=>{
  const calls=[];let can=true;
  const repo=repository(async(name,args)=>{calls.push(name);assert.equal(Object.keys(args).length,0);return {data:{...response,can_submit:can}};});
  assert.equal(await repo.getRequestOnlyCapability114497(HOTEL),true);
  can=false;assert.equal(await repo.getRequestOnlyCapability114497(HOTEL),false);
  assert.equal(await repo.getRequestOnlyCapability114497(OTHER),null);
  assert.deepEqual(calls,['hotel_v2_public_request_capability_114497','hotel_v2_public_request_capability_114497']);
});
test('malformed, wrong-property and failed pilot status reads never assert readiness',async()=>{
  for(const data of [{...response,can_submit:'true'},{...response,hotel_id:OTHER},{...response,contract_version:'wrong'},{...response,unexpected:true},null]){
    await assert.rejects(repository(async()=>({data})).getRequestOnlyCapability114497(HOTEL));
  }
  await assert.rejects(repository(async()=>({error:{code:'PGRST202',message:'missing'}})).getRequestOnlyCapability114497(HOTEL));
});
