import {test} from 'node:test';
import assert from 'node:assert/strict';
import {RPC,checkoutParams,executeClaimedJob,runOne,handleSignedEvent} from './core.mjs';
const order='33333333-3333-4333-8333-333333333333',jobId='44444444-4444-4444-8444-444444444444',lease='55555555-5555-4555-8555-555555555555';
const now=Date.parse('2027-01-01T12:00:00Z'),hold=new Date(now+900000).toISOString();
const config={liveOnly:true,returnUrl:'https://cypruseye.com/hotel.html?slug=7-ukow',paymentMethodConfiguration:'pmc_Synthetic'};
const metadata={cypruseye_contract:'hotels-114494',order_id:order};
const sid='cs_live_Synthetic',pid='pi_Synthetic',tid='tr_Synthetic',cid='ch_Synthetic',acct='acct_Synthetic';
const url='https://checkout.stripe.com/c/pay/'+sid+'#fixture';
function job(kind='checkout',mode='B',overrides={}){return {job_id:jobId,lease_id:lease,order_id:order,kind,order_status:kind==='checkout'?'payment_pending':kind==='expire_session'?'expired':'compensation_required',idempotency_key:`hotels-114494:${order}:${kind}`,mode,session_id:kind==='checkout'?null:sid,payment_id:['refund','reversal'].includes(kind)?pid:null,transfer_id:kind==='reversal'?tid:kind==='refund'&&mode==='C'?tid:null,destination_account:mode==='C'?acct:null,currency:'eur',amount_minor:mode==='C'?40000:2000,partner_amount_minor:mode==='C'?36000:0,hold_expires_at:hold,...overrides};}
function provider(mode='B',overrides={}){
 const calls=[];let session={object:'checkout.session',id:sid,mode:'payment',livemode:true,client_reference_id:order,metadata,currency:'eur',amount_total:mode==='C'?40000:2000,status:'open',payment_status:'unpaid',payment_intent:null,url};
 let intent={id:pid,livemode:true,metadata,currency:'eur',amount:session.amount_total,amount_received:session.amount_total,status:'succeeded',latest_charge:cid,transfer_data:mode==='C'?{destination:acct,amount:36000}:null};
 let charge={id:cid,livemode:true,payment_intent:pid,paid:true,captured:true,amount:session.amount_total,currency:'eur',transfer:mode==='C'?tid:null};
 let transfer={id:tid,livemode:true,currency:'eur',amount:36000,amount_reversed:0,destination:acct,source_transaction:cid};
 let refunds=[],reversals=[];let event=null;
 function list(data){return {data,has_more:false};}
 const stripe={assertLive:async()=>true,verifyRecipient:async a=>{calls.push(['verifyRecipient',a]);return a===acct;},verifyWebhook:async(raw,sig)=>{calls.push(['verifyWebhook']);assert.equal(raw,'fixture');assert.equal(sig,'fixture-signature');return event;},
 checkout:{sessions:{create:async(params,options)=>{calls.push(['checkout',params,options]);return session;},retrieve:async id=>{calls.push(['session',id]);return session;},expire:async(id,params,opts)=>{calls.push(['expire',id,opts]);session={...session,status:'expired',url:null};return session;}}},
 paymentIntents:{retrieve:async id=>{calls.push(['intent',id]);return intent;}},charges:{retrieve:async id=>{calls.push(['charge',id]);return charge;}},
 refunds:{list:async args=>{calls.push(['refundList',args]);return list(refunds);},create:async(p,opts)=>{calls.push(['refund',p,opts]);let r={id:'re_Synthetic',currency:'eur',amount:p.amount,payment_intent:p.payment_intent,status:'succeeded',metadata:p.metadata};refunds.push(r);return r;}},
 transfers:{retrieve:async id=>{calls.push(['transfer',id]);return transfer;},listReversals:async(id,args)=>{calls.push(['reversalList',id,args]);return list(reversals);},createReversal:async(id,p,opts)=>{calls.push(['reversal',id,p,opts]);let r={id:'trr_Synthetic',currency:'eur',amount:p.amount,transfer:id,metadata:p.metadata};reversals.push(r);transfer.amount_reversed=p.amount;return r;}},...overrides};
 const updateSession=x=>{session={...session,...x};};const updateIntent=x=>{intent={...intent,...x};};const updateCharge=x=>{charge={...charge,...x};};const updateTransfer=x=>{transfer={...transfer,...x};};
 function paid(){updateSession({status:'complete',payment_status:'paid',payment_intent:pid,url:null});}
 function setEvent(type='checkout.session.completed',fields={}){event={id:'evt_Synthetic',livemode:true,created:Math.floor(now/1000)-1,type,data:{object:{...session}},...fields};}
 return {stripe,calls,updateSession,updateIntent,updateCharge,updateTransfer,paid,setEvent,refunds,reversals};
}
function service(j=job(),mode='B',overrides={}){let calls=[];return {calls,client:{rpc:async(name,args)=>{calls.push([name,args]);if(name===RPC.claim)return {data:j};if(name===RPC.finish)return {data:null};if(name===RPC.context)return {data:{order_id:order,session_id:sid,...overrides}};if(name===RPC.finalize)return {data:{order_id:order,mode,status:'confirmed'}};throw Error('unexpected RPC');}}};}
const invoke=(p,s=service(),sig='fixture-signature')=>handleSignedEvent({service:s.client,stripe:p.stripe,config,raw:'fixture',signature:sig,now});
const mutation=(p,kind)=>p.calls.filter(c=>c[0]===kind);

test('B uses exactly the fee, stable idempotency payload and no partner transfer',()=>{let p=checkoutParams(job(),config,now);assert.equal(p.line_items[0].price_data.unit_amount,2000);assert.equal(p.payment_intent_data.transfer_data,undefined);assert.equal(p.expires_at,Date.parse(hold)/1000+1800);assert.deepEqual(p,checkoutParams(job(),config,now+60000));assert.equal(p.allow_promotion_codes,false);assert.equal(p.adaptive_pricing.enabled,false);assert.equal(p.payment_method_types,undefined);assert.equal(p.metadata.order_id,order);});
test('C uses exact partner net and leaves no client-controlled amount or application fee',()=>{let p=checkoutParams(job('checkout','C'),config,now);assert.equal(p.line_items[0].price_data.unit_amount,40000);assert.deepEqual(p.payment_intent_data.transfer_data,{destination:acct,amount:36000});assert.equal(p.payment_intent_data.application_fee_amount,undefined);});
test('invalid job and expired hold fail before provider calls',async()=>{let p=provider();for(let j of [job('checkout','B',{amount_minor:20.1}),job('checkout','B',{idempotency_key:'forged'}),job('checkout','B',{destination_account:acct}),job('checkout','B',{hold_expires_at:new Date(now-1).toISOString()}),job('checkout','B',{order_status:'confirmed'}),job('checkout','B',{mode:'D'})])await assert.rejects(executeClaimedJob(p.stripe,j,config,now));assert.equal(p.calls.length,0);});
test('sandbox client rejected before claiming jobs',async()=>{const p=provider('B',{assertLive:async()=>false});const s=service();await assert.rejects(runOne({service:s.client,stripe:p.stripe,config,now}),/LIVE_ADAPTER_REJECTED/);assert.equal(s.calls.length,0);});
test('checkout completed job uses exact lease and provider id',async()=>{const p=provider();const s=service();assert.deepEqual(await runOne({service:s.client,stripe:p.stripe,config,now}),{state:'finished',kind:'checkout'});assert.deepEqual(s.calls[1],[RPC.finish,{p_job:jobId,p_lease:lease,p_ok:true,p_provider_id:sid,p_checkout_url:url}]);assert.equal(mutation(p,'checkout')[0][2].idempotencyKey,job().idempotency_key);});
test('idle queue does not contact payment endpoints',async()=>{const p=provider(),s=service(null);assert.deepEqual(await runOne({service:s.client,stripe:p.stripe,config,now}),{state:'idle'});assert.equal(p.calls.length,0);});
test('C readiness rechecked before checkout, unavailable recipient blocks create',async()=>{const p=provider('C',{verifyRecipient:async()=>false});await assert.rejects(executeClaimedJob(p.stripe,job('checkout','C'),config,now),/RECIPIENT_NOT_READY/);assert.equal(p.calls.length,0);});
test('existing session is retrieved rather than creating another',async()=>{const p=provider();let j=job('checkout','B',{session_id:sid});assert.equal((await executeClaimedJob(p.stripe,j,config,now)).providerId,sid);assert.deepEqual(p.calls,[['session',sid]]);});
test('malformed provider URL or foreign session or sandbox object never finishes',async()=>{for(const v of [{url:'https://evil.invalid/c/pay/'+sid},{amount_total:1},{metadata:{order_id:'foreign'}},{livemode:false},{client_reference_id:'foreign'}]){const p=provider(),s=service();p.updateSession(v);await assert.rejects(runOne({service:s.client,stripe:p.stripe,config,now}));assert.equal(s.calls.length,1);}});
test('uncertain provider result leaves the lease unresolved; no second create',async()=>{const p=provider(),s=service();let calls=0;p.stripe.checkout.sessions.create=async()=>{calls++;throw Error('timeout');};await assert.rejects(runOne({service:s.client,stripe:p.stripe,config,now}),/timeout/);assert.equal(calls,1);assert.equal(s.calls.length,1);});
test('expiry closes existing session; replay does not repeat expire',async()=>{const p=provider(),j=job('expire_session');assert.equal((await executeClaimedJob(p.stripe,j,config,now)).providerId,sid);await executeClaimedJob(p.stripe,j,config,now);assert.equal(mutation(p,'expire').length,1);});
test('expiry race without registered session cannot invent a provider id',async()=>{const p=provider();await assert.rejects(executeClaimedJob(p.stripe,job('expire_session','B',{session_id:null}),config,now),/EXPIRY_SESSION_UNRESOLVED/);assert.equal(p.calls.length,0);});
test('completed checkout is not expired again',async()=>{const p=provider();p.paid();assert.equal((await executeClaimedJob(p.stripe,job('expire_session'),config,now)).providerId,sid);assert.equal(mutation(p,'expire').length,0);});
test('manual full refund is observed only after Stripe settlement; no automatic refund or reversal',async()=>{const p=provider('C');p.paid();const j=job('refund','C');await assert.rejects(executeClaimedJob(p.stripe,j,config,now),/MANUAL_STRIPE_REVIEW_REQUIRED/);p.refunds.push({id:'re_Manual',currency:'eur',amount:40000,payment_intent:pid,status:'succeeded',metadata:{}});assert.equal((await executeClaimedJob(p.stripe,j,config,now)).providerId,'re_Manual');assert.equal((await executeClaimedJob(p.stripe,j,config,now)).providerId,'re_Manual');assert.equal(mutation(p,'refund').length,0);assert.equal(mutation(p,'reversal').length,0);});
test('pending or unrelated refund cannot be marked finished or duplicated',async()=>{for(const r of [{id:'re_Synthetic',currency:'eur',amount:2000,payment_intent:pid,status:'pending',metadata:{...metadata,job_kind:'refund'}},{id:'re_Manual',currency:'eur',amount:100,payment_intent:pid,status:'succeeded',metadata:{}}]){const p=provider(),s=service(job('refund'));p.paid();p.refunds.push(r);await assert.rejects(runOne({service:s.client,stripe:p.stripe,config,now}));assert.equal(mutation(p,'refund').length,0);assert.equal(s.calls.length,1);}});
test('incomplete refund list and unverified payment block compensation',async()=>{const p=provider();p.paid();p.stripe.refunds.list=async()=>({data:[],has_more:true});await assert.rejects(executeClaimedJob(p.stripe,job('refund'),config,now),/PROVIDER_LIST_INCOMPLETE/);assert.equal(mutation(p,'refund').length,0);p.updateIntent({amount_received:1});await assert.rejects(executeClaimedJob(p.stripe,job('refund'),config,now),/PAYMENT_MISMATCH/);});
test('manual reversal is observed only with exact original charge, destination and amount',async()=>{const p=provider('C');p.paid();const j=job('reversal','C');await assert.rejects(executeClaimedJob(p.stripe,j,config,now),/MANUAL_STRIPE_REVIEW_REQUIRED/);p.reversals.push({id:'trr_Manual',currency:'eur',amount:36000,transfer:tid,metadata:{}});p.updateTransfer({amount_reversed:36000});assert.equal((await executeClaimedJob(p.stripe,j,config,now)).providerId,'trr_Manual');assert.equal((await executeClaimedJob(p.stripe,j,config,now)).providerId,'trr_Manual');assert.equal(mutation(p,'reversal').length,0);});
test('wrong transfer destination or existing manual reversal blocks new reversal',async()=>{for(const v of [{destination:'acct_Other'},{amount_reversed:1}]){const p=provider('C');p.paid();p.updateTransfer(v);await assert.rejects(executeClaimedJob(p.stripe,job('reversal','C'),config,now));assert.equal(mutation(p,'reversal').length,0);}});
test('invalid webhook signature never reaches service database',async()=>{const p=provider(),s=service();p.stripe.verifyWebhook=async()=>{throw Error('invalid signature');};await assert.rejects(invoke(p,s),/invalid signature/);assert.equal(s.calls.length,0);});
test('unrelated event and unpaid completed event do not confirm stays',async()=>{const p=provider(),s=service();p.updateSession({status:'complete',payment_status:'unpaid',payment_intent:pid});p.setEvent();assert.deepEqual(await invoke(p,s),{state:'waiting'});p.setEvent('customer.created');assert.deepEqual(await invoke(p,s),{state:'ignored'});assert.equal(s.calls.length,0);});
test('verified B webhook sends exact original SQL contract and stable timestamp on replay',async()=>{const p=provider(),s=service();p.paid();p.setEvent();assert.deepEqual(await invoke(p,s),{state:'finalized',status:'confirmed'});await invoke(p,s);let ev=s.calls.filter(c=>c[0]===RPC.finalize);assert.equal(ev.length,2);assert.deepEqual(ev[0],ev[1]);assert.deepEqual(ev[0][1].p_verified_event,{event_id:'evt_Synthetic',order_id:order,session_id:sid,payment_id:pid,status:'succeeded',amount:2000,currency:'eur',account_id:null,partner_amount:0,transfer_id:null,paid_at:new Date(now-1000).toISOString()});});
test('verified C webhook reads actual transfer, not browser amounts',async()=>{const p=provider('C'),s=service(null,'C');p.paid();p.setEvent('checkout.session.async_payment_succeeded');await invoke(p,s);const e=s.calls.find(c=>c[0]===RPC.finalize)[1].p_verified_event;assert.equal(e.amount,40000);assert.equal(e.partner_amount,36000);assert.equal(e.account_id,acct);assert.equal(e.transfer_id,tid);});
test('sandbox, foreign or mismatched session and transfer events are rejected',async()=>{for(const variant of ['sandbox','account','session','transfer','charge']){const p=provider('C'),s=service(null,'C',variant==='session'?{session_id:'cs_live_Other'}:{});p.paid();p.setEvent('checkout.session.completed',variant==='sandbox'?{livemode:false}:variant==='account'?{account:acct}:{});if(variant==='transfer')p.updateTransfer({amount:1});if(variant==='charge')p.updateCharge({paid:false});await assert.rejects(invoke(p,s));assert.equal(s.calls.filter(c=>c[0]===RPC.finalize).length,0);}});
test('verified async failure does not masquerade as payment success',async()=>{const p=provider(),s=service();p.updateSession({status:'complete',payment_status:'unpaid',payment_intent:pid});p.updateIntent({status:'requires_payment_method',amount_received:0});p.setEvent('checkout.session.async_payment_failed');await invoke(p,s);const e=s.calls.find(c=>c[0]===RPC.finalize)[1].p_verified_event;assert.equal(e.status,'failed');assert.equal(e.paid_at,null);assert.equal(e.transfer_id,null);});
test('old failure delivered after success is superseded, not finalized again',async()=>{const p=provider(),s=service();p.updateSession({status:'complete',payment_status:'unpaid',payment_intent:pid});p.setEvent('checkout.session.async_payment_failed');p.paid();assert.deepEqual(await invoke(p,s),{state:'superseded'});assert.equal(s.calls.filter(c=>c[0]===RPC.finalize).length,0);});

// Stage 12: a verified, replayed payment for a cancelled stay is acknowledged,
// never promoted back to confirmed and never interpreted as an invalid receipt.
test('verified payment webhook acknowledges cancelled terminal receipt',async()=>{
 const p=provider(),s=service();p.paid();p.setEvent();const original=s.client.rpc;
 s.client.rpc=async(name,args)=>name===RPC.finalize?{data:{order_id:order,mode:'B',status:'cancelled'}}:original(name,args);
 assert.deepEqual(await invoke(p,s),{state:'finalized',status:'cancelled'});
 assert.deepEqual(await invoke(p,s),{state:'finalized',status:'cancelled'});
});
test('cancelled response still requires matching order and paid mode',async()=>{
 const p=provider(),s=service();p.paid();p.setEvent();const original=s.client.rpc;
 for(const row of [{order_id:lease,mode:'B',status:'cancelled'},{order_id:order,mode:'A',status:'cancelled'}]){
  s.client.rpc=async(name,args)=>name===RPC.finalize?{data:row}:original(name,args);
  await assert.rejects(invoke(p,s),/FINALIZE_RECEIPT_MISMATCH/);
 }
});

test('multiple manual refunds or a different payment cannot finish native compensation',async()=>{const p=provider();p.paid();const r={id:'re_Manual',currency:'eur',amount:2000,payment_intent:pid,status:'succeeded',metadata:{}};p.refunds.push(r,{...r,id:'re_Other'});await assert.rejects(executeClaimedJob(p.stripe,job('refund'),config,now),/MANUAL_STRIPE_REVIEW_REQUIRED/);p.refunds.splice(0,2,{...r,payment_intent:'pi_Other'});await assert.rejects(executeClaimedJob(p.stripe,job('refund'),config,now),/REFUND_MISMATCH/);assert.equal(mutation(p,'refund').length,0);});

test('test-mode session IDs never enter live job or event',async()=>{const p=provider(),s=service();await assert.rejects(executeClaimedJob(p.stripe,job('checkout','B',{session_id:'cs_test_Wrong'}),config,now));assert.equal(p.calls.length,0);p.paid();p.updateSession({id:'cs_test_Wrong'});p.setEvent();await assert.rejects(invoke(p,s));assert.equal(s.calls.length,0);});

test('Stage42 A uses only the native server fee and no partner transfer or recipient check',async()=>{
 const p=provider('A'),j=job('checkout','A');
 for(const amount of [2000,4000]){
  const params=checkoutParams({...j,amount_minor:amount},config,now);
  assert.equal(params.line_items[0].price_data.unit_amount,amount);
  assert.equal(params.line_items[0].price_data.product_data.name,'CyprusEye hotel booking fee');
  assert.equal(params.payment_intent_data.transfer_data,undefined);
 }
 const s=service(j,'A',{mode:'A'});
 assert.deepEqual(await runOne({service:s.client,stripe:p.stripe,config,now}),{state:'finished',kind:'checkout'});
 assert.equal(mutation(p,'verifyRecipient').length,0);
 assert.equal(mutation(p,'checkout').length,1);
 assert.equal(s.calls[1][1].p_checkout_url,url);
});
test('Stage42 A rejects recipient, split, transfer, reversal and expired hold',async()=>{
 const p=provider('A');
 for(const j of [job('checkout','A',{destination_account:acct}),job('checkout','A',{partner_amount_minor:1}),job('checkout','A',{transfer_id:tid}),job('reversal','A',{transfer_id:null}),job('checkout','A',{hold_expires_at:new Date(now-1).toISOString()})]){
  await assert.rejects(executeClaimedJob(p.stripe,j,config,now));
 }
 assert.equal(p.calls.length,0);
});
test('Stage42 A signed success and replay require explicit matching server context',async()=>{
 const p=provider('A'),s=service(null,'A',{mode:'A'});p.paid();p.setEvent();
 assert.deepEqual(await invoke(p,s),{state:'finalized',status:'confirmed'});
 assert.deepEqual(await invoke(p,s),{state:'finalized',status:'confirmed'});
 const ev=s.calls.filter(c=>c[0]===RPC.finalize);
 assert.equal(ev.length,2);assert.deepEqual(ev[0],ev[1]);
 assert.equal(ev[0][1].p_verified_event.amount,2000);
 assert.equal(ev[0][1].p_verified_event.account_id,null);
 assert.equal(ev[0][1].p_verified_event.partner_amount,0);
 assert.equal(ev[0][1].p_verified_event.transfer_id,null);
 assert.equal(mutation(p,'transfer').length,0);
 await assert.rejects(invoke(p,service(null,'A')),/FINALIZE_RECEIPT_MISMATCH/);
 await assert.rejects(invoke(p,service(null,'B',{mode:'A'})),/FINALIZE_RECEIPT_MISMATCH/);
});
test('Stage42 A signed event with unexpected Stripe split never reaches finalization',async()=>{
 const p=provider('A'),s=service(null,'A',{mode:'A'});p.paid();p.updateIntent({transfer_data:{destination:acct,amount:100}});p.setEvent();
 await assert.rejects(invoke(p,s),/MODE_A_UNEXPECTED_SPLIT/);
 assert.equal(s.calls.filter(c=>c[0]===RPC.finalize).length,0);
});
test('Stage42 A signed failed payment is not recorded as successful',async()=>{
 const p=provider('A'),s=service(null,'A',{mode:'A'});
 p.updateSession({status:'complete',payment_status:'unpaid',payment_intent:pid});
 p.updateIntent({status:'requires_payment_method',amount_received:0});
 p.setEvent('checkout.session.async_payment_failed');
 await invoke(p,s);
 const ev=s.calls.find(c=>c[0]===RPC.finalize)[1].p_verified_event;
 assert.equal(ev.status,'failed');assert.equal(ev.paid_at,null);
});
test('Stage42 A manual compensation still requires an exact completed refund in Stripe',async()=>{
 const p=provider('A');p.paid();const j=job('refund','A');
 await assert.rejects(executeClaimedJob(p.stripe,j,config,now),/MANUAL_STRIPE_REVIEW_REQUIRED/);
 p.refunds.push({id:'re_Manual',currency:'eur',amount:2000,payment_intent:pid,status:'succeeded'});
 assert.equal((await executeClaimedJob(p.stripe,j,config,now)).providerId,'re_Manual');
 assert.equal(mutation(p,'refund').length,0);assert.equal(mutation(p,'reversal').length,0);
});

test('24h Mode A uses stable exact deadline, not the short-hold Stripe offset',()=>{
 const created=new Date(now).toISOString(),deadline=new Date(now+86400000).toISOString();
 const j=job('checkout','A',{order_created_at:created,hold_expires_at:deadline});
 const p=checkoutParams(j,config,now);
 assert.equal(p.expires_at,Date.parse(deadline)/1000);
 assert.deepEqual(checkoutParams(j,config,now+60000),p);
 assert.equal(p.payment_intent_data.transfer_data,undefined);
 assert.throws(()=>checkoutParams(j,config,now+86400000-1799000),/HOLD_EXPIRED_OR_INVALID/);
 assert.throws(()=>checkoutParams({...j,hold_expires_at:new Date(now+86401000).toISOString()},config,now),/HOLD_EXPIRED_OR_INVALID/);
 assert.throws(()=>checkoutParams(job('checkout','C',{order_created_at:created,hold_expires_at:deadline}),config,now),/HOLD_EXPIRED_OR_INVALID/);
 assert.equal(checkoutParams(job('checkout','A',{order_created_at:created,hold_expires_at:new Date(now+900000).toISOString()}),config,now).expires_at,Math.floor((now+900000)/1000)+1800);
});
