import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readConfig,createService,createLiveAdapter,createHandler,runScheduledJob,dispatchDueHotelNotifications,refreshConnectedAccountReadiness,READINESS,QUEUE,LIVE_DB_URL,LIVE_ACCOUNT,LIVE_RETURN_URL} from './runtime.mjs';
import {RPC} from './core.mjs';
// Fake credentials, not even valid JWT signatures. No network in these tests.
const fakeJwt=(role='service_role',ref='daoohnbnnowmmcizgvrq',exp=4102444800)=>'e30.'+Buffer.from(JSON.stringify({role,ref,exp})).toString('base64url')+'.fixture';
const env={HOTELS_LIVE_RUNTIME:'LIVE_RELEASE_APPROVED',HOTELS_LIVE_STRIPE_KEY:'rk_live_'+'x'.repeat(24),HOTELS_LIVE_WEBHOOK_SECRET:'whsec_'+'x'.repeat(24),HOTELS_LIVE_STRIPE_ACCOUNT:LIVE_ACCOUNT,HOTELS_LIVE_WORKER_TOKEN:'x'.repeat(43),SUPABASE_URL:LIVE_DB_URL,SUPABASE_SERVICE_ROLE_KEY:fakeJwt(),HOTELS_LIVE_RETURN_URL:LIVE_RETURN_URL,HOTELS_LIVE_PAYMENT_METHOD_CONFIGURATION:'pmc_Fixture'};
const config=readConfig(env);
const route=(path,headers={},body='{}')=>new Request('https://fixture.invalid/functions/v1/hotels-v2-payment-worker-live/'+path,{method:'POST',headers,body});
const dedicatedPMC={id:'pmc_Fixture',name:'CyprusEye Hotels V2',application:null,parent:null,is_default:false,livemode:true,active:true,card:{available:true}};
function sdk(overrides={}){return {balance:{retrieve:async()=>({object:'balance',livemode:true})},accounts:{retrieve:async()=>({id:LIVE_ACCOUNT})},paymentMethodConfigurations:{retrieve:async()=>({...dedicatedPMC})},checkout:{sessions:{create:async()=>({id:'cs_live_Fixture'})}},...overrides};}
test('exact production configuration and restricted key required, no fallback',()=>{assert.equal(config.liveOnly,true);assert(Object.isFrozen(config));for(const patch of [{HOTELS_LIVE_RUNTIME:''},{HOTELS_LIVE_RUNTIME:'SANDBOX_ONLY'},{HOTELS_LIVE_STRIPE_KEY:'rk_test_'+'x'.repeat(24)},{HOTELS_LIVE_STRIPE_KEY:'sk_live_'+'x'.repeat(24)},{HOTELS_LIVE_STRIPE_ACCOUNT:'acct_Foreign'},{SUPABASE_URL:'http://127.0.0.1:54321'},{SUPABASE_URL:LIVE_DB_URL+'.evil.invalid'},{SUPABASE_SERVICE_ROLE_KEY:fakeJwt('anon')},{SUPABASE_SERVICE_ROLE_KEY:fakeJwt('service_role','foreign')},{SUPABASE_SERVICE_ROLE_KEY:fakeJwt('service_role','daoohnbnnowmmcizgvrq',1)},{HOTELS_LIVE_RETURN_URL:'https://cypruseye.com/hotel.html?slug=other'},{HOTELS_LIVE_WEBHOOK_SECRET:''},{HOTELS_LIVE_WORKER_TOKEN:'short'},{HOTELS_LIVE_PAYMENT_METHOD_CONFIGURATION:''}])assert.throws(()=>readConfig({...env,...patch}));});
test('live RPCs are scoped and exact project, no redirects and no unscoped payment RPC',async()=>{let calls=[];const service=createService(config,async(url,o)=>{calls.push([url,o]);return new Response('null');});for(const name of ['hotel_v2_service_claim_payment_job_114494','hotel_v2_service_finalize_payment_114494','hotel_v2_service_get_payment_context_114494','unknown'])await assert.rejects(service.rpc(name),/RPC_NOT_ALLOWED/);assert.equal(calls.length,0);await service.rpc(QUEUE.claim);assert.equal(calls[0][0],LIVE_DB_URL+'/rest/v1/rpc/'+QUEUE.claim);assert.equal(calls[0][1].redirect,'error');assert.equal(RPC.finalize,'hotel_v2_service_finalize_live_payment_v1');assert.throws(()=>createService({...config,dbUrl:'http://127.0.0.1:54321'}));});
test('current Supabase server-injected secret key uses apikey only; legacy JWT checks stay intact',async()=>{
 const secret='sb_secret_'+'fixture_'.repeat(5);
 const cfg=readConfig({...env,SUPABASE_SERVICE_ROLE_KEY:'unavailable',SUPABASE_SECRET_KEYS:JSON.stringify({default:secret})});
 assert.equal(cfg.dbKeyType,'secret');assert.equal(cfg.dbKey,secret);
 const calls=[];const service=createService(cfg,async(url,o)=>{calls.push([url,o]);return new Response('null');});
 await service.rpc(QUEUE.claim);assert.equal(calls[0][0],LIVE_DB_URL+'/rest/v1/rpc/'+QUEUE.claim);
 assert.equal(calls[0][1].headers.apikey,secret);assert.equal(calls[0][1].headers.Authorization,undefined);assert.equal(calls[0][1].redirect,'error');
 const legacyCalls=[];await createService(config,async(url,o)=>{legacyCalls.push(o);return new Response('null');}).rpc(QUEUE.claim);
 assert.equal(config.dbKeyType,'legacy_jwt');assert.equal(legacyCalls[0].headers.Authorization,'Bearer '+config.dbKey);
 for(const value of ['','not json','null','[]',JSON.stringify({default:'sb_publishable_'+ 'x'.repeat(24)}),JSON.stringify({other:secret}),JSON.stringify({default:'sb_secret_short'}),JSON.stringify({default:42})])assert.throws(()=>readConfig({...env,SUPABASE_SERVICE_ROLE_KEY:'unavailable',SUPABASE_SECRET_KEYS:value}),/PROJECT_SERVICE_ROLE_REQUIRED/);
 assert.throws(()=>readConfig({...env,SUPABASE_SECRET_KEYS:JSON.stringify({default:secret}),SUPABASE_URL:LIVE_DB_URL+'.foreign'}));
 assert.throws(()=>createService({...cfg,dbKeyType:'unknown'}));
 assert.throws(()=>createService({...cfg,dbKey:'sb_publishable_'+ 'x'.repeat(24)}));
});
test('test balance or wrong Stripe account blocks SDK calls before any claim',async()=>{for(const [live,id] of [[false,LIVE_ACCOUNT],[true,'acct_Wrong']]){let claims=0;const a=createLiveAdapter(sdk({balance:{retrieve:async()=>({object:'balance',livemode:live})},accounts:{retrieve:async()=>({id})}}),config);assert.equal(await a.assertLive(),false);await assert.rejects(runScheduledJob({service:{rpc:async()=>{claims++;return {data:null}}},stripe:a,config}),/LIVE_ADAPTER_REJECTED/);assert.equal(claims,0);await assert.rejects(a.checkout.sessions.create({}),/LIVE_NOT_VERIFIED/);}});
test('current payment configuration and hold rechecked at provider create; no refund writes',async()=>{let creates=0;const params={payment_method_configuration:'pmc_Fixture',expires_at:Math.floor(Date.now()/1000)+2100};for(const pmc of [{id:'pmc_Fixture',active:true,livemode:false,card:{available:true}},{id:'pmc_Other',active:true,livemode:true,card:{available:true}},{id:'pmc_Fixture',active:false,livemode:true,card:{available:true}},{id:'pmc_Fixture',active:true,livemode:true,card:{available:false}}]){const a=createLiveAdapter(sdk({paymentMethodConfigurations:{retrieve:async()=>pmc},checkout:{sessions:{create:async()=>{creates++;}}}}),config);assert.equal(await a.assertLive(),true);await assert.rejects(a.checkout.sessions.create(params,{}),/LIVE_PAYMENT_CONFIGURATION_NOT_READY/);}assert.equal(creates,0);const a=createLiveAdapter(sdk({checkout:{sessions:{create:async()=>{creates++;return {id:'cs_live_Fixture'}}}}}),config);await a.assertLive();await assert.rejects(a.checkout.sessions.create({...params,expires_at:Math.floor(Date.now()/1000)+1790},{}),/HOLD_OR_CONFIGURATION_CHANGED/);await assert.rejects(a.checkout.sessions.create({...params,payment_method_configuration:'pmc_Other'},{}),/HOLD_OR_CONFIGURATION_CHANGED/);assert.equal(creates,0);assert.equal((await a.checkout.sessions.create(params,{})).id,'cs_live_Fixture');assert.equal(creates,1);assert.equal(a.refunds.create,undefined);assert.equal(a.transfers.createReversal,undefined);});
test('worker authentication and signature gate; sandbox event cannot access DB',async()=>{let factory=0,claims=0;const h=createHandler({config,service:{rpc:async()=>{claims++;return {data:null}}},adapterFactory:()=>{factory++;return {assertLive:async()=>true,verifyWebhook:async()=>({livemode:false})}}});assert.equal((await h(route('worker',{'x-hotels-worker-token':'wrong'}))).status,401);assert.equal(factory,0);assert.equal((await h(route('webhook',{'stripe-signature':'fixture'}))).status,400);assert.equal(claims,0);assert.equal((await h(route('worker',{'x-hotels-worker-token':config.workerToken}))).status,200);assert.equal(claims,1);});
test('disabled handler never constructs an adapter',async()=>{const h=createHandler({config:{liveOnly:false},adapterFactory:()=>{throw Error('must not call')}});assert.equal((await h(route('worker'))).status,503);assert.equal((await h(route('webhook',{'stripe-signature':'fixture'}))).status,503);});

test('pilot blocks additional available payment methods before creating a session',async()=>{let writes=0;const a=createLiveAdapter(sdk({paymentMethodConfigurations:{retrieve:async()=>({...dedicatedPMC,sepa_debit:{available:true}})},checkout:{sessions:{create:async()=>{writes++;}}}}),config);await a.assertLive();await assert.rejects(a.checkout.sessions.create({payment_method_configuration:'pmc_Fixture',expires_at:Math.floor(Date.now()/1000)+2100},{}),/LIVE_PAYMENT_METHOD_OUTSIDE_PILOT/);assert.equal(writes,0);});


test('reject Connect child, shared default, unrelated and incomplete payment configurations before provider mutation',async()=>{
  let creates=0;
  const params={payment_method_configuration:'pmc_Fixture',expires_at:Math.floor(Date.now()/1000)+2100};
  const variants=[{application:'ca_Fixture'},{parent:'pmc_Parent'},{is_default:true},{name:'Billing Payments'},{name:'Default'},{application:undefined},{parent:undefined},{is_default:undefined},{name:undefined}];
  for(const patch of variants){
    const a=createLiveAdapter(sdk({paymentMethodConfigurations:{retrieve:async()=>({...dedicatedPMC,...patch})},checkout:{sessions:{create:async()=>{creates++;}}}}),config);
    assert.equal(await a.assertLive(),true);
    await assert.rejects(a.checkout.sessions.create(params,{}),/LIVE_PAYMENT_CONFIGURATION_NOT_DEDICATED/);
  }
  assert.equal(creates,0);
  const a=createLiveAdapter(sdk({paymentMethodConfigurations:{retrieve:async()=>({...dedicatedPMC,apple_pay:{available:true},google_pay:{available:true}})},checkout:{sessions:{create:async()=>{creates++;return {id:'cs_live_Fixture'};}}}}),config);
  assert.equal(await a.assertLive(),true);
  assert.equal((await a.checkout.sessions.create(params,{})).id,'cs_live_Fixture');
  assert.equal(creates,1);
});

test('Stage42 A scheduled checkout uses trusted fee and exact lease without partner transfer',async()=>{
 const order='33333333-3333-4333-8333-333333333333',job='44444444-4444-4444-8444-444444444444',lease='55555555-5555-4555-8555-555555555555';
 const now=Date.parse('2027-01-01T12:00:00Z'),sid='cs_live_Fixture',url='https://checkout.stripe.com/c/pay/'+sid+'#fixture';
 const row={job_id:job,lease_id:lease,order_id:order,kind:'checkout',order_status:'payment_pending',idempotency_key:'hotels-114494:'+order+':checkout',mode:'A',session_id:null,payment_id:null,transfer_id:null,destination_account:null,currency:'eur',amount_minor:4000,partner_amount_minor:0,order_created_at:new Date(now).toISOString(),hold_expires_at:new Date(now+86400000).toISOString(),attempts:1};
 let creates=0,recipientChecks=0,calls=[];
 const stripe={assertLive:async()=>true,verifyRecipient:async()=>{recipientChecks++;return false;},checkout:{sessions:{create:async(p,o)=>{
  creates++;assert.equal(p.expires_at,Math.floor((now+86400000)/1000));assert.equal(p.line_items[0].price_data.unit_amount,4000);assert.equal(p.payment_intent_data.transfer_data,undefined);assert.equal(o.idempotencyKey,row.idempotency_key);
  return {object:'checkout.session',id:sid,mode:'payment',livemode:true,client_reference_id:order,metadata:{cypruseye_contract:'hotels-114494',order_id:order},currency:'eur',amount_total:4000,status:'open',payment_status:'unpaid',url};
 }}}};
 const service={rpc:async(name,args)=>{calls.push([name,args]);if(name===QUEUE.claim)return {data:row};if(name===RPC.finish)return {data:null};throw Error('unexpected RPC');}};
 assert.deepEqual(await runScheduledJob({service,stripe,config,clock:()=>now}),{state:'finished',kind:'checkout'});
 assert.equal(creates,1);assert.equal(recipientChecks,0);
 assert.deepEqual(calls[1],[RPC.finish,{p_job:job,p_lease:lease,p_ok:true,p_provider_id:sid,p_checkout_url:url}]);
 for(const patch of [{destination_account:'acct_Foreign'},{partner_amount_minor:1},{transfer_id:'tr_Foreign'},{kind:'reversal',idempotency_key:'hotels-114494:'+order+':reversal'}]){
  await assert.rejects(runScheduledJob({service:{rpc:async()=>({data:{...row,...patch}})},stripe,config,clock:()=>now}));
 }
 assert.equal(creates,1);assert.equal(recipientChecks,0);
});


test('hotel notices use the existing server-side worker only when a scoped job is due',async()=>{
 const calls=[];let due=false;let failed=false;
 const fetcher=async(url,options)=>{
  calls.push({url,options});
  return new Response(JSON.stringify(url.includes('admin_notification_jobs')?(due?[{id:'fixture'}]:[]):url.includes('shop_settings')?[{admin_notify_secret:'fixture-notice-secret'}]:{ok:!failed,failed:0}));
 };
 assert.equal(await dispatchDueHotelNotifications(config,fetcher,()=>Date.parse('2027-01-01T12:00Z')),'idle');
 assert.equal(calls.length,1);calls.length=0;due=true;
 assert.equal(await dispatchDueHotelNotifications(config,fetcher,()=>Date.parse('2027-01-01T12:00Z')),'dispatched');
 assert.equal(calls.length,3);
 assert.ok(calls[0].url.includes('category=eq.hotels'));
 assert.equal(calls[2].options.headers['x-admin-notify-worker-secret'],'fixture-notice-secret');
 assert.ok(calls.every(c=>c.options.redirect==='error'&&!c.url.includes('fixture-notice-secret')));
 failed=true;await assert.rejects(dispatchDueHotelNotifications(config,fetcher),/NOTICE_WORKER_RETRY/);
 await assert.rejects(dispatchDueHotelNotifications({...config,dbUrl:'https://wrong.invalid'},fetcher),/NOTICE_PROJECT_SCOPE/);
});
test('only authenticated scheduled worker dispatches notices; mail errors never invalidate payment receipt',async()=>{
 let dispatches=0;
 const h=createHandler({config,service:{rpc:async()=>({data:null})},adapterFactory:()=>({assertLive:async()=>true,verifyWebhook:async()=>({livemode:false})}),notificationDispatch:async()=>{dispatches++;throw Error('fixture');}});
 assert.equal((await h(route('worker',{'x-hotels-worker-token':'wrong'}))).status,401);
 assert.equal((await h(route('webhook',{'stripe-signature':'fixture'}))).status,400);
 assert.equal(dispatches,0);
 assert.equal((await h(route('worker',{'x-hotels-worker-token':config.workerToken}))).status,200);
 assert.equal(dispatches,1);
});

test('readiness refresh is scoped, idle without connected account and never writes to Stripe',async()=>{
 const partner='0a321bfe-da6b-43f6-8e0b-7c68546a8b18',account='acct_FixtureConnected';
 let due=null,liveCalls=0,reads=0,calls=[];
 const service={rpc:async(n,args)=>{calls.push([n,args]);return {data:n===READINESS.due?due:null};}};
 const stripe={assertLive:async()=>{liveCalls++;return true;},inspectConnectedAccount:async id=>{assert.equal(id,account);reads++;return {charges:true,transfers:true};}};
 assert.equal((await refreshConnectedAccountReadiness({service,stripe,config})).state,'idle');
 assert.equal(reads,0);assert.equal(liveCalls,0);assert.deepEqual(calls.map(x=>x[0]),[READINESS.due]);calls=[];
 due={partner_id:partner,account_id:account,revision:7};
 assert.equal((await refreshConnectedAccountReadiness({service,stripe,config})).state,'ready');
 assert.deepEqual(calls,[[READINESS.due,{}],[READINESS.verify,{p_partner:partner,p_account:account,p_revision:7,p_charges:true,p_transfers:true}]]);
 assert.equal(reads,1);
 for(const wrong of [{...due,partner_id:'ffffffff-ffff-4fff-8fff-ffffffffffff'},{...due,account_id:LIVE_ACCOUNT},{...due,revision:'7'},{...due,extra:true}]){
  due=wrong;calls=[];await assert.rejects(refreshConnectedAccountReadiness({service,stripe,config}),/READINESS_SCOPE/);assert.deepEqual(calls.map(x=>x[0]),[READINESS.due]);
 }
 assert.equal(reads,1);
});
test('account verification checks the live account identity and transfer capability',async()=>{
 const account='acct_FixtureConnected';
 let v2Calls=0;
 const a=createLiveAdapter(sdk({accounts:{retrieve:async id=>id?{id,object:'account',charges_enabled:true,payouts_enabled:true,capabilities:{transfers:'active'}}:{id:LIVE_ACCOUNT}},v2:{core:{accounts:{retrieve:async id=>{v2Calls++;return {id,configuration:{recipient:{capabilities:{stripe_balance:{stripe_transfers:{status:'active'}}}}}};}}}}}),config);
 await assert.rejects(a.inspectConnectedAccount(account),/LIVE_NOT_VERIFIED/);
 assert.equal(await a.assertLive(),true);
 assert.deepEqual(await a.inspectConnectedAccount(account),{charges:true,transfers:true});assert.equal(v2Calls,1);
 const inactive=createLiveAdapter(sdk({accounts:{retrieve:async id=>id?{id,object:'account',charges_enabled:false,payouts_enabled:true,capabilities:{transfers:'active'}}:{id:LIVE_ACCOUNT}}}),config);
 await inactive.assertLive();assert.deepEqual(await inactive.inspectConnectedAccount(account),{charges:false,transfers:false});
 await assert.rejects(a.inspectConnectedAccount(LIVE_ACCOUNT),/RECIPIENT_ID/);
});
test('scheduled account status failure never replays or invalidates an independent payment job',async()=>{
 let claims=0,refreshes=0;
 const service={rpc:async n=>{assert.equal(n,QUEUE.claim);claims++;return {data:null};}};
 const h=createHandler({config,service,adapterFactory:()=>({assertLive:async()=>true}),readinessDispatch:async()=>{refreshes++;throw Error('fixture');}});
 assert.equal((await h(route('worker',{'x-hotels-worker-token':'wrong'}))).status,401);assert.equal(refreshes,0);
 assert.equal((await h(route('worker',{'x-hotels-worker-token':config.workerToken}))).status,200);
 assert.equal(claims,1);assert.equal(refreshes,1);
});
