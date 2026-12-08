import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),ts=require('typescript');
const src=fs.readFileSync('supabase/functions/partner-fulfillment-action/index.ts','utf8');
const sf=ts.createSourceFile('edge.ts',src,ts.ScriptTarget.Latest,true);
const names=['legacyHotelRequestActionAllowed','legacyHotelPaidActionAllowed'];
const f=sf.statements.filter(s=>ts.isFunctionDeclaration(s)&&names.includes(s.name?.text));
assert.equal(f.length,2);
const ctx=vm.createContext({});
vm.runInContext(ts.transpileModule(f.map(s=>s.getText(sf)).join('\n'),{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText,ctx);
const PILOT='9b6d99a0-923a-4fbc-be54-c066e856e6ca',ID='33333333-3333-4333-8333-333333333333',OTHER='44444444-4444-4444-8444-444444444444';
const actions=['accept','reject','mark_paid','send_deposit_email'];
const good=(action='accept')=>({contract_version:'hotels_v2_paid_legacy_guard_v1',fulfillment_id:ID,action,managed:false,allowed:true});
const invoke=(response,action='accept')=>ctx.legacyHotelPaidActionAllowed({rpc:async(name,args)=>{assert.equal(name,'hotel_v2_service_paid_legacy_guard_v1');assert.equal(args.p_fulfillment_id,ID);assert.equal(args.p_action,action);return response;}},'hotels',PILOT,ID,action);
test('all legacy pilot actions require the native A guard AND the paid guard before mutations',()=>{
 const a=src.indexOf('if (!(await legacyHotelRequestActionAllowed(supabase,serviceCategory,String(fulfillment.resource_id||""),fulfillmentId,action)))');
 const paid=src.indexOf('if (!(await legacyHotelPaidActionAllowed(supabase,serviceCategory,String(fulfillment.resource_id||""),fulfillmentId,action)))');
 assert.ok(a>=0&&paid>a);assert.ok(src.indexOf('hotels_114497_use_native_request_decision',a)>a&&src.indexOf('hotels_114497_use_native_request_decision',a)<paid);
 const next=src.indexOf('if (action === "send_deposit_email")',paid);assert.ok(next>paid);assert.ok(src.indexOf('hotels_paid_v1_use_payment_lifecycle',paid)<next&&src.indexOf('hotels_paid_v1_use_payment_lifecycle',paid)>paid);
});
test('unmanaged pilot booking passes each exact action only on exact receipt',async()=>{for(const action of actions)assert.equal(await invoke({data:good(action)},action),true);});
test('paid managed bookings cannot use accept, reject, mark-paid or deposit paths even on inconsistent allowed true',async()=>{for(const action of actions)for(const allowed of [true,false])assert.equal(await invoke({data:{...good(action),managed:true,allowed}},action),false);});
test('missing or malformed or cross-fulfillment response fails closed',async()=>{for(const data of [null,{...good(),fulfillment_id:OTHER},{...good(),action:'reject'},{...good(),allowed:'true'},{...good(),managed:null},{...good(),contract_version:'wrong'},{...good(),allowed:false}])assert.equal(await invoke({data}),false);assert.equal(await invoke({error:{code:'PGRST202'}}),false);assert.equal(await ctx.legacyHotelPaidActionAllowed({rpc:async()=>{throw Error('timeout');}},'hotels',PILOT,ID,'accept'),false);});
test('Cars, Trips, Transport, Shop and other hotels never call the paid guard RPC',async()=>{let calls=0;const sb={rpc:async()=>{calls++;throw Error('unexpected');}};for(const cat of ['cars','trips','transport','shop',''])for(const action of actions)assert.equal(await ctx.legacyHotelPaidActionAllowed(sb,cat,PILOT,ID,action),true);assert.equal(await ctx.legacyHotelPaidActionAllowed(sb,'hotels',OTHER,ID,'reject'),true);assert.equal(calls,0);});
test('unknown pilot action is blocked before RPC',async()=>{let calls=0;assert.equal(await ctx.legacyHotelPaidActionAllowed({rpc:async()=>{calls++;}},'hotels',PILOT,ID,'delete'),false);assert.equal(calls,0);});


test('cached hotel portal decisions route only exact managed Mode A requests through the user RPC',async()=>{
 const native=sf.statements.find(s=>ts.isFunctionDeclaration(s)&&s.name?.text==='nativeHotelRequestDecision');
 assert.ok(native);
 vm.runInContext(ts.transpileModule(native.getText(sf),{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText,ctx);
 const booking=OTHER,partner='55555555-5555-4555-8555-555555555555',order='66666666-6666-4666-8666-666666666666';
 let action='accept',managed=true,matched=true,mutations=0,ambiguous=false;
 const service={rpc:async(name,args)=>{assert.equal(name,'hotel_v2_service_legacy_request_access_114497');assert.equal(args.p_fulfillment_id,ID);return {data:{contract_version:'hotels_v2_legacy_request_access_114497_v1',fulfillment_id:ID,action,managed,allowed:false}};}};
 const user={rpc:async(name,args)=>{
  if(name==='hotel_v2_partner_pending_requests_114497')return {data:{contract_version:'hotels_v2_partner_pending_requests_114497_v1',hotel_id:PILOT,partner_id:partner,requests:matched?[{booking_id:booking,order_id:order,status:'request_pending'}]:[]}};
  assert.equal(args.p_order_id,order);assert.equal(args.p_partner_id,partner);mutations++;
  if(ambiguous)throw Error('network');
  return {data:{order_id:order,mode:'A',status:action==='accept'?'payment_pending':'declined',payment_required:action==='accept'}};
 }};
 const run=(a=action,r='Unavailable')=>ctx.nativeHotelRequestDecision(service,user,ID,booking,partner,a,r);
 assert.equal((await run()).status,'awaiting_payment');assert.equal(mutations,1);
 managed=false;assert.equal(await run(),null);managed=true;
 matched=false;assert.equal(await run(),null);matched=true;
 assert.equal(await run('mark_paid'),null);assert.equal(mutations,1);
 action='reject';assert.equal(await run('reject',''),null);assert.equal((await run()).status,'declined');assert.equal(mutations,2);
 action='accept';ambiguous=true;await assert.rejects(run());assert.equal(mutations,3);
});
