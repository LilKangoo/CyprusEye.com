// Run ONLY inside a disposable, network-none Docker namespace with local PostgREST.
// Real HTTP, JWT signature/role enforcement and native payment core; synthetic Stripe and schema.
import { createService, createHandler, LIVE_DB_URL, LIVE_RETURN_URL } from './runtime.mjs';
const assert=(ok,label)=>{if(!ok)throw new Error(label);};
const pass=label=>console.log(label+'=PASS');
const base='http://127.0.0.1:3000',gateway='http://127.0.0.1:8765';
const enc=new TextEncoder(), secret=Deno.env.get('STAGE12_JWT_SECRET');
assert(/^[a-f0-9]{64}$/.test(secret||''),'SYNTHETIC_SECRET_REQUIRED');
const b64=data=>btoa(String.fromCharCode(...new Uint8Array(data))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
const sign=async s=>new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(s)));
async function jwt(role,sub,expired=false){const now=Math.floor(Date.now()/1000),body=b64(enc.encode(JSON.stringify({role,...(sub?{sub}:{}),iat:expired?now-900:now-5,exp:expired?now-300:now+600})));const content=b64(enc.encode('{"alg":"HS256","typ":"JWT"}'))+'.'+body;return content+'.'+b64(await sign(content));}
const assigned='30000000-0000-4000-8000-000000000001',admin='30000000-0000-4000-8000-000000000099',outsider='30000000-0000-4000-8000-000000000002',partner='40000000-0000-4000-8000-000000000001';
const anon=await jwt('anon'),actor=await jwt('authenticated',assigned),owner=await jwt('authenticated',admin),other=await jwt('authenticated',outsider),svc=await jwt('service_role');
const expiry=await jwt('authenticated',admin,true);const segments=owner.split('.');const forged=segments[0]+'.'+segments[1]+'.'+(segments[2][0]==='A'?'B':'A')+segments[2].slice(1);
async function rpc(name,args={},token=anon){const r=await fetch(base+'/rpc/'+name,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(args),redirect:'error',signal:AbortSignal.timeout(10000)});const raw=await r.text();let data=null;try{data=raw?JSON.parse(raw):null;}catch{throw Error('NON_JSON_'+name+'_'+r.status);}return {status:r.status,data};}
async function ok(name,args={},token=anon){const r=await rpc(name,args,token);assert(r.status>=200&&r.status<300,'RPC_'+name+'_'+r.status+'_'+(r.data?.code||'NO_CODE'));return r.data;}
async function denied(name,args,token,codes=[401,403]){const r=await rpc(name,args,token);assert(codes.includes(r.status),'DENIAL_'+name+'_'+r.status+'_'+(r.data?.code||'NO_CODE'));return r;}
// Do not accept a missing function/schema cache as a successful authorization test.
let ready=false;for(let i=0;i<30;i++){try{const r=await rpc('hotel_v2_public_paid_capability_v1');if(r.status===200&&r.data?.contract_version==='hotels_v2_paid_capability_v1'){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,500));}
assert(ready,'POSTGREST_SCHEMA_NOT_READY');pass('POSTGREST_HTTP_READY');
const cancelPreview='hotel_v2_admin_preview_cancellation_v1',claim='hotel_v2_service_claim_paid_job_v2',status='hotel_v2_public_booking_status_114494';
for(const [label,t] of [['PARTNER',actor],['ANON',anon],['ADMIN',owner]]){
 const r=await rpc(claim,{},t);
 assert([401,403].includes(r.status)&&r.data?.code==='42501','QUEUE_ACL_'+label+'_'+r.status+'_'+(r.data?.code||'NO_CODE'));
 pass('QUEUE_ACL_'+label);
}
assert(await ok(claim,{},svc)===null,'SERVICE_IDLE');pass('QUEUE_SERVICE_IDLE');
pass('SIGNED_JWT_SERVICE_BOUNDARY');
// Gates are enabled only inside the disposable fixture, by the installer before this HTTP test.
const day=(n)=>new Date(Date.now()+n*86400000).toISOString().slice(0,10);
const hotel='9b6d99a0-923a-4fbc-be54-c066e856e6ca';
const request={hotel_id:hotel,arrival_date:day(60),departure_date:day(62),adults:2,child_ages:[],room_type_id:'11111111-1111-4111-8111-111111111111',selected_extra_ids:[]};
const customer={name:'Synthetic Guest',email:'guest@example.invalid',lang:'en'};
for(const t of [anon,owner,actor])await denied('hotel_v2_service_finish_paid_job_v3',{p_job:null,p_lease:null,p_ok:true,p_provider_id:'cs_live_Fixture',p_checkout_url:'https://checkout.stripe.com/opaque-fixture'},t);
pass('OPAQUE_CHECKOUT_FINISH_SERVICE_ACL');
const issue=await ok('hotel_v2_public_create_paid_quote_v1',{p_request:request});
assert(issue.quote.mode==='B'&&issue.quote.due_now===20,'B_QUOTE');
const args={p_quote_id:issue.quote_id,p_lookup_token:issue.lookup_token,p_customer:customer};
const started=await ok('hotel_v2_public_begin_paid_booking_v1',args);assert(started.status==='payment_pending','BEGIN_PENDING');
const statusArgs={p_order_id:issue.quote_id,p_lookup_token:issue.lookup_token};
assert((await ok('hotel_v2_public_begin_paid_booking_v1',args)).order_id===issue.quote_id,'BEGIN_REPLAY');
const badLookup=await rpc(status,{...statusArgs,p_lookup_token:'b'.repeat(64)},anon);assert(badLookup.status>=400&&['P0002','42501'].includes(badLookup.data?.code),'WRONG_LOOKUP_NOT_DENIED');
// In this synthetic fixture require_quote uses a simplified lookup token; do not claim production token entropy coverage.
await denied('hotel_v2_partner_accept_request_114497',{p_order_id:issue.quote_id,p_partner_id:partner},actor);
pass('PUBLIC_QUOTE_BEGIN_AND_SCOPE');
const token='synthetic_worker_'+secret, config={liveOnly:true,dbUrl:LIVE_DB_URL,dbKey:svc,workerToken:token,returnUrl:LIVE_RETURN_URL,paymentMethodConfiguration:'pmc_Synthetic'};
const actualService=createService(config,(url,opts)=>{assert(url.startsWith(LIVE_DB_URL+'/rest/v1/rpc/'),'LIVE_RPC_ORIGIN');return fetch(gateway+url.slice(LIVE_DB_URL.length),opts);});let finishArgs=null;const service={rpc:async(name,args)=>{if(name==='hotel_v2_service_finish_paid_job_v3')finishArgs={...args};return actualService.rpc(name,args);}};let session=null,intent=null,charge=null,transfer=null,createCount=0;
let expectedOrder=issue.quote_id,expectedAmount=2000,expectedPartner=0;
const setMode=mode=>ok('fixture_stage12_set_mode',{p_mode:mode},svc);
const mock={assertLive:async()=>true,verifyRecipient:async account=>account==='acct_Synthetic'&&expectedPartner>0,
 checkout:{sessions:{create:async(p,o)=>{assert(p.client_reference_id===expectedOrder&&p.line_items[0].price_data.unit_amount===expectedAmount&&(expectedPartner===0?!p.payment_intent_data.transfer_data:p.payment_intent_data.transfer_data?.destination==='acct_Synthetic'&&p.payment_intent_data.transfer_data.amount===expectedPartner),'WORKER_AMOUNT');assert(o.idempotencyKey===`hotels-114494:${expectedOrder}:checkout`,'WORKER_IDEMPOTENCY');createCount++;const id='cs_live_Stage12_'+createCount;session={id,object:'checkout.session',livemode:true,mode:'payment',currency:'eur',amount_total:expectedAmount,client_reference_id:p.client_reference_id,metadata:p.metadata,status:'open',payment_status:'unpaid',payment_intent:null,url:'https://checkout.stripe.com/opaque-test/'+createCount+'?source=fixture&encoding=%2F#test:fragment!'};return session;},retrieve:async id=>{assert(session?.id===id,'SESSION_ID');return session;},list:async()=>({data:session?[session]:[],has_more:false})}},
 paymentIntents:{retrieve:async id=>{assert(intent?.id===id,'INTENT_ID');return intent;}},charges:{retrieve:async id=>{assert(charge?.id===id,'CHARGE_ID');return charge;}},transfers:{retrieve:async id=>{assert(transfer?.id===id,'TRANSFER_ID');return transfer;}},
 // Actual HMAC verification over raw bytes, using the ephemeral fixture secret; SDK signature tests were accepted separately in Stage8.
 verifyWebhook:async(raw,sig)=>{assert(sig===b64(await sign(raw)),'FIXTURE_SIGNATURE');return JSON.parse(raw);}};
const handler=createHandler({config,service,adapterFactory:()=>mock});
const ctrl=new AbortController();const server=Deno.serve({hostname:'127.0.0.1',port:8765,signal:ctrl.signal,onListen:()=>{}},async req=>{const path=new URL(req.url).pathname;if(/^\/rest\/v1\/rpc\/[a-z0-9_]+$/.test(path)&&req.method==='POST')return await fetch(base+path.slice(8),{method:'POST',headers:{Authorization:req.headers.get('authorization')||'','Content-Type':'application/json'},body:await req.text(),redirect:'error'});return handler(req);});
async function call(path,headers,body='{}'){const r=await fetch(gateway+'/hotels-v2-payment-worker-live/'+path,{method:'POST',headers,body,redirect:'error',signal:AbortSignal.timeout(20000)});return {status:r.status,data:await r.json()};}
try{
 assert((await call('worker',{'x-hotels-worker-token':'wrong'})).status===401&&createCount===0,'WORKER_AUTH');
 assert((await call('webhook',{'stripe-signature':'wrong'},'{}')).status===400,'WEBHOOK_AUTH');
 const tick=await call('worker',{'x-hotels-worker-token':token},'{"amount_minor":1}');assert(tick.status===200&&tick.data.state==='finished'&&createCount===1,'WORKER_FINISH_'+tick.status+'_'+tick.data.state);
 const checkout=await ok(status,statusArgs);assert(checkout.status==='payment_pending'&&checkout.checkout_url===session.url,'CHECKOUT_REGISTERED');
 pass('OPAQUE_PROVIDER_URL_ROUNDTRIP_NATIVE_SQL');
 assert(finishArgs?.p_checkout_url===session.url,'FINISH_CAPTURE');
 await ok('hotel_v2_service_finish_paid_job_v3',finishArgs,svc);
 for(const a of [{...finishArgs,p_checkout_url:'https://checkout.stripe.com.evil/a'},{...finishArgs,p_checkout_url:'https://checkout.stripe.com/a/../'},{...finishArgs,p_lease:crypto.randomUUID()},{...finishArgs,p_checkout_url:'https://checkout.stripe.com/another-session'}]){const r=await rpc('hotel_v2_service_finish_paid_job_v3',a,svc);assert(r.status>=400&&r.data?.code==='P0001','FINISH_V3_UNSAFE_OR_STALE_ACCEPTED');}
 assert((await ok(status,statusArgs)).checkout_url===session.url,'FAILED_WRITE_MUTATED_URL');pass('OPAQUE_URL_SQL_REPLAY_AND_REJECTION');
 const wrongMode=await rpc('hotel_v2_service_finish_paid_job_v3',{...finishArgs,p_provider_id:'cs_test_Wrong'},svc);assert(wrongMode.status>=400,'SQL_TEST_SESSION_ACCEPTED');
 const wrongRecovery=await rpc('hotel_v2_service_register_recovered_checkout_v2',{p_job:finishArgs.p_job,p_lease:finishArgs.p_lease,p_order:expectedOrder,p_session:'cs_test_Wrong',p_amount_minor:expectedAmount},svc);assert(wrongRecovery.status>=400,'SQL_TEST_RECOVERY_ACCEPTED');
 pass('LIVE_SQL_TEST_SESSION_REJECTED');
 assert((await call('worker',{'x-hotels-worker-token':token})).data.state==='idle'&&createCount===1,'NO_DUPLICATE_CHECKOUT');pass('WORKER_HTTP_NATIVE_QUEUE_CHECKOUT');
 session={...session,status:'complete',payment_status:'paid',payment_intent:'pi_Stage12',url:null};intent={id:'pi_Stage12',livemode:true,metadata:session.metadata,currency:'eur',amount:2000,amount_received:2000,status:'succeeded',latest_charge:'ch_Stage12',transfer_data:null};charge={id:'ch_Stage12',livemode:true,payment_intent:intent.id,paid:true,captured:true,amount:2000,currency:'eur',transfer:null};
 const event={id:'evt_Stage12',livemode:true,created:Math.floor(Date.now()/1000),type:'checkout.session.completed',data:{object:session}};const raw=JSON.stringify(event);const signature=b64(await sign(raw));
 assert((await call('webhook',{'stripe-signature':signature},raw+' ')).status===400,'TAMPERED_BODY');assert((await ok(status,statusArgs)).status==='payment_pending','BAD_SIGNATURE_MUTATION');
 const sandboxRaw=JSON.stringify({...event,livemode:false});assert((await call('webhook',{'stripe-signature':b64(await sign(sandboxRaw))},sandboxRaw)).status===400,'LIVE_TEST_WEBHOOK_ACCEPTED');
 for(const t of [anon,owner,actor])await denied('hotel_v2_service_finalize_live_payment_v1',{p_verified_event:{session_id:session.id,order_id:expectedOrder}},t);
 const badEvent=await rpc('hotel_v2_service_finalize_live_payment_v1',{p_verified_event:{session_id:'cs_test_Wrong',order_id:expectedOrder}},svc);assert(badEvent.status>=400,'LIVE_SQL_FINALIZE_TEST_SESSION_ACCEPTED');
 pass('LIVE_WEBHOOK_AND_FINALIZE_MODE_ACL');
 const webhook=await call('webhook',{'stripe-signature':signature},raw);assert(webhook.status===200&&webhook.data.status==='confirmed','WEBHOOK_FINALIZE_'+webhook.status+'_'+webhook.data.code);assert((await ok(status,statusArgs)).status==='confirmed','CUSTOMER_CONFIRMED');
 assert((await call('webhook',{'stripe-signature':signature},raw)).data.status==='confirmed','WEBHOOK_REPLAY');pass('SIGNED_WEBHOOK_TO_NATIVE_PAYMENT_AND_REPLAY');
 const adminArgs={p_reference:issue.quote_id};
 const preview=await ok(cancelPreview,adminArgs,owner);pass('JWT_VALID_ADMIN');
 for(const [label,t] of [['JWT_FORGED_REJECTED',forged],['JWT_EXPIRED_REJECTED',expiry]]){
  const r=await rpc(cancelPreview,adminArgs,t);assert(r.status===401&&r.data?.code==='PGRST301',label+'_'+r.status+'_'+(r.data?.code||'NO_CODE'));pass(label);
 }
 for(const [label,t] of [['ANON',anon],['OUTSIDER',other],['PARTNER',actor],['SERVICE',svc]]){
  const r=await rpc(cancelPreview,adminArgs,t);assert([401,403].includes(r.status)&&r.data?.code==='42501','ADMIN_ACL_'+label+'_'+r.status+'_'+(r.data?.code||'NO_CODE'));pass('ADMIN_ACL_'+label);
 }
 pass('SIGNED_JWT_ROLE_AND_ADMIN_BOUNDARY');assert(preview.can_cancel===true&&preview.room_nights===2,'CANCEL_PREVIEW_'+(preview.blockers||[]).join('_'));
 const cancelArgs={p_order_id:issue.quote_id,p_fingerprint:preview.fingerprint,p_reason:'customer_request',p_reviewed:true};await denied('hotel_v2_admin_cancel_confirmed_v1',cancelArgs,other);const cancelled=await ok('hotel_v2_admin_cancel_confirmed_v1',cancelArgs,owner);assert(cancelled.status==='cancelled','CANCEL');
 assert((await ok(status,statusArgs)).status==='cancelled','CUSTOMER_CANCELLED');const replay=await call('webhook',{'stripe-signature':signature},raw);assert(replay.status===200&&replay.data.status==='cancelled','CANCELLED_WEBHOOK_REPLAY');
 const second=JSON.stringify({...event,id:'evt_Stage12Replay'});const later=await call('webhook',{'stripe-signature':b64(await sign(second))},second);assert(later.status===200&&later.data.status==='cancelled','CANCELLED_NEW_EVENT');pass('ADMIN_CANCEL_AND_WEBHOOK_REPLAY');
 await ok('hotel_v2_service_finish_paid_job_v3',finishArgs,svc);assert((await ok(status,statusArgs)).checkout_url===null,'CANCELLED_REPLAY_REOPENED_URL');pass('CANCELLED_CHECKOUT_REPLAY_DOES_NOT_REOPEN');
 assert((await ok(status,statusArgs)).status==='cancelled','CANCELLED_FINAL');
 pass('CANCELLATION_WITHOUT_REFUND_CONTROL');
 pass('SIGNED_HTTP_B_CANCELLATION_END_TO_END');
 // C: 5 guests, two rooms, exact destination split. No actual provider transaction.
 await denied('fixture_stage12_set_mode',{p_mode:'C'},owner);await setMode('C');
 const groupRequest={...request,arrival_date:day(70),departure_date:day(72),adults:5,room_type_id:null};
 const c=await ok('hotel_v2_public_create_paid_quote_v1',{p_request:groupRequest});assert(c.quote.mode==='C'&&c.quote.due_now===400&&c.quote.allocation.length===2,'C_QUOTE');
 expectedOrder=c.quote_id;expectedAmount=40000;expectedPartner=36000;session=null;
 assert((await ok('hotel_v2_public_begin_paid_booking_v1',{p_quote_id:c.quote_id,p_lookup_token:c.lookup_token,p_customer:customer})).status==='payment_pending','C_BEGIN');
 assert((await call('worker',{'x-hotels-worker-token':token})).data.state==='finished'&&createCount===2,'C_CHECKOUT');
 session={...session,status:'complete',payment_status:'paid',payment_intent:'pi_Stage12C',url:null};intent={id:'pi_Stage12C',livemode:true,metadata:session.metadata,currency:'eur',amount:40000,amount_received:40000,status:'succeeded',latest_charge:'ch_Stage12C',transfer_data:{destination:'acct_Synthetic',amount:36000}};charge={id:'ch_Stage12C',livemode:true,payment_intent:intent.id,paid:true,captured:true,amount:40000,currency:'eur',transfer:'tr_Stage12C'};transfer={id:'tr_Stage12C',livemode:true,currency:'eur',amount:36000,destination:'acct_Synthetic',source_transaction:charge.id};
 const rawC=JSON.stringify({id:'evt_Stage12C',livemode:true,created:Math.floor(Date.now()/1000),type:'checkout.session.completed',data:{object:session}});const paidC=await call('webhook',{'stripe-signature':b64(await sign(rawC))},rawC);assert(paidC.status===200&&paidC.data.status==='confirmed','C_FINALIZE');
 const cPreview=await ok(cancelPreview,{p_reference:c.quote_id},owner);assert(cPreview.can_cancel===true&&cPreview.room_nights===4,'C_ROOM_NIGHTS');
 pass('SIGNED_HTTP_C_GROUP_AND_DESTINATION_SPLIT');
 // A: no usable calendar -> partner request, signed membership, actual claim/finish RPC with a synthetic sink.
 await setMode('A');const aRequest={...request,arrival_date:day(80),departure_date:day(82)};
 const a=await ok('hotel_v2_public_create_request_quote_114497',{p_request:aRequest});assert(a.quote.mode==='A'&&a.quote.due_now===0,'A_QUOTE');
 const aReceipt=await ok('hotel_v2_public_begin_request_114497',{p_quote_id:a.quote_id,p_lookup_token:a.lookup_token,p_customer:customer});assert(aReceipt.status==='request_pending','A_BEGIN');
 const accept={p_order_id:a.quote_id,p_partner_id:partner};await denied('hotel_v2_partner_accept_request_114497',accept,other);assert((await ok('hotel_v2_partner_accept_request_114497',accept,actor)).status==='confirmed','A_ACCEPT');
 const claimMail='hotel_v2_service_claim_request_decision_114497';await denied(claimMail,{p_order_id:a.quote_id},actor);await ok('fixture_stage12_mark_mail',{p_order_id:a.quote_id},svc);
 const mail=await ok(claimMail,{p_order_id:a.quote_id},svc);assert(mail.state==='claimed'&&mail.email===customer.email&&mail.decision==='confirmed','A_MAIL_CLAIM');
 const sink=[{recipient:mail.email,order:mail.order_id}];assert(sink.length===1&&sink[0].order===a.quote_id,'A_MAIL_SINK');
 assert(await ok('hotel_v2_service_finish_request_decision_114497',{p_order_id:a.quote_id,p_attempt_id:mail.attempt_id,p_sent:true},svc)===true,'A_MAIL_FINISH');
 assert((await ok(claimMail,{p_order_id:a.quote_id},svc)).state==='sent','A_MAIL_REPLAY');
 assert((await call('worker',{'x-hotels-worker-token':token})).data.state==='idle'&&createCount===2,'A_NO_PAYMENT');
 pass('SIGNED_HTTP_A_PARTNER_AND_SYNTHETIC_MAIL_SINK');
 pass('STAGE12_SIGNED_HTTP_FULL_FIXTURE');
}finally{ctrl.abort();await server.finished;}
