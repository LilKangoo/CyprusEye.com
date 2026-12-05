// Explicitly invoked in a dedicated Stripe sandbox. Synthetic orders, real test Checkout/API only.
import Stripe from 'npm:stripe@23.2.0';
import {createSandboxAdapter} from './runtime.mjs';
import {executeClaimedJob,handleSignedEvent,RPC,checkoutUrl} from './core.mjs';
const assert=(ok:unknown,code:string)=>{if(!ok)throw Error(code);};
async function main(){
 const q=JSON.parse(await new Response(Deno.stdin.readable).text());
 assert(/^(rk|sk)_test_[A-Za-z0-9_]{16,}$/.test(q.key),'TEST_KEY_REQUIRED');
 assert(/^acct_[A-Za-z0-9_]+$/.test(q.account)&&q.account!=='acct_1Lhv00FCQcJNEjaC','SEPARATE_SANDBOX_ACCOUNT_REQUIRED');
 assert(/^pmc_[A-Za-z0-9_]+$/.test(q.pmc),'PAYMENT_CONFIGURATION_REQUIRED');
 assert(['B','C'].includes(q.mode),'MODE_REQUIRED');
 assert(q.mode==='B'?q.recipient===null:/^acct_[A-Za-z0-9_]+$/.test(q.recipient)&&q.recipient!==q.account,'RECIPIENT_REQUIRED');
 const sdk=new Stripe(q.key,{apiVersion:'2026-11-18.endive',httpClient:Stripe.createFetchHttpClient(),maxNetworkRetries:0,timeout:10000});
 const secret='whsec_'+crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-','');
 const config={testOnly:true,key:q.key,account:q.account,webhookSecret:secret,returnUrl:'https://cypruseye.com/hotel.html?slug=stage14-sandbox',paymentMethodConfiguration:q.pmc};
 const a=createSandboxAdapter(sdk,config,Stripe.createSubtleCryptoProvider());
 assert(await a.assertSandbox(),'SANDBOX_ACCOUNT_OR_MODE_MISMATCH');
 assert(typeof a.refunds.create==='undefined'&&typeof a.transfers.createReversal==='undefined','REFUND_WRITE_FORBIDDEN');
 console.log('REAL_SANDBOX_ACCOUNT_VERIFIED=PASS');
 const pmc=await sdk.paymentMethodConfigurations.retrieve(q.pmc);
 assert(pmc.id===q.pmc&&pmc.active===true&&pmc.livemode===false&&pmc.card?.available===true,'SANDBOX_CARD_CONFIGURATION_NOT_ACTIVE');
 console.log('REAL_SANDBOX_PAYMENT_CONFIGURATION=PASS');
 if(q.mode==='C'){assert(await a.verifyRecipient(q.recipient),'RECIPIENT_CAPABILITY_NOT_ACTIVE');console.log('REAL_SANDBOX_RECIPIENT_CAPABILITY=PASS');}
 if(q.action==='preflight')return;
 if(q.action==='resume'){
  const now=Math.floor(Date.now()/1000),amount=q.mode==='B'?2000:40000;let after:string|undefined,complete=false;
  const matches:any[]=[];
  for(let page=0;page<5;page++){
   const list=await sdk.checkout.sessions.list({created:{gte:now-86400},limit:100,...(after?{starting_after:after}:{})});
   assert(Array.isArray(list.data),'SESSION_LIST_INVALID');
   for(const v of list.data){if(v.livemode===false&&/^cs_test_[A-Za-z0-9_]+$/.test(v.id)&&v.object==='checkout.session'&&v.mode==='payment'&&v.currency==='eur'&&v.amount_total===amount&&v.metadata?.cypruseye_contract==='hotels-114494'&&v.metadata?.order_id===v.client_reference_id&&/^[0-9a-f-]{36}$/.test(v.client_reference_id||'')&&v.success_url===config.returnUrl&&v.cancel_url===config.returnUrl)matches.push(v);}
   if(!list.has_more){complete=true;break;}assert(list.data.length>0,'SESSION_LIST_INCOMPLETE');after=list.data.at(-1)?.id;
  }
  assert(complete,'SESSION_LIST_INCOMPLETE');
  // Resume only B automatically: C destination must be reverified and may differ between tests.
  if(q.mode==='B'&&matches.length){
   matches.sort((a,b)=>b.created-a.created);assert(matches.length===1||matches[0].created!==matches[1].created,'LATEST_SESSION_AMBIGUOUS');
   const v=await a.checkout.sessions.retrieve(matches[0].id);assert(v.id===matches[0].id&&v.livemode===false&&v.client_reference_id===matches[0].client_reference_id&&v.metadata?.order_id===v.client_reference_id&&v.metadata?.cypruseye_contract==='hotels-114494'&&v.amount_total===amount&&v.currency==='eur'&&v.success_url===config.returnUrl&&v.cancel_url===config.returnUrl&&Number.isInteger(v.expires_at)&&Number.isInteger(v.created),'RESUME_SESSION_SCOPE');
   const hold=(v.expires_at-1800)*1000;
   if(v.status==='complete'&&v.payment_status==='paid'){console.log('EXISTING_PAID_SANDBOX_SESSION=PASS');console.log('RESULT_JSON='+JSON.stringify({order:v.client_reference_id,session:v.id,started:v.created*1000,hold,paid:true}));return;}
   if(v.status==='open'&&v.payment_status==='unpaid'&&hold>Date.now()+60000){assert(checkoutUrl(v.url),'CHECKOUT_ORIGIN_REJECTED');console.log('EXISTING_CHECKOUT_REUSED=PASS');console.log('RESULT_JSON='+JSON.stringify({order:v.client_reference_id,session:v.id,started:v.created*1000,hold,paid:false,checkoutUrl:v.url}));return;}
   // Do not display expired URL or create a replacement automatically.
   console.log('PREVIOUS_SYNTHETIC_HOLD_NOT_USABLE=PASS');
  }
  console.log('RESULT_JSON=null');return;
 }
 assert(/^([0-9a-f]{8}-){1}[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(q.order),'ORDER_ID_REQUIRED');
 const amount=q.mode==='B'?2000:40000, partner=q.mode==='C'?36000:0;
 if(q.action==='create'){
  const j={job_id:crypto.randomUUID(),lease_id:crypto.randomUUID(),order_id:q.order,kind:'checkout',order_status:'payment_pending',idempotency_key:`hotels-114494:${q.order}:checkout`,mode:q.mode,session_id:null,payment_id:null,transfer_id:null,destination_account:q.recipient,currency:'eur',amount_minor:amount,partner_amount_minor:partner,hold_expires_at:new Date(q.hold).toISOString()};
  const created=await executeClaimedJob(a,j,config);
  console.log('REAL_SANDBOX_CHECKOUT_CREATED=PASS');console.log('RESULT_JSON='+JSON.stringify(created));return;
 }
 assert(q.action==='verify'&&/^cs_test_[A-Za-z0-9_]+$/.test(q.session),'TEST_SESSION_REQUIRED');
 const session=await a.checkout.sessions.retrieve(q.session);
 assert(session.id===q.session&&session.livemode===false&&session.client_reference_id===q.order&&session.amount_total===amount&&session.currency==='eur'&&session.payment_status==='paid','CHECKOUT_NOT_PAID_OR_MISMATCH');
 let event:any=null,after:string|undefined;
 for(let page=0;page<5;page++){
  const list=await sdk.events.list({type:'checkout.session.completed',created:{gte:Math.floor(q.started/1000)-60},limit:100,...(after?{starting_after:after}:{})});
  event=list.data.find((e:any)=>e.livemode===false&&!e.account&&e.data.object.id===q.session&&e.data.object.payment_status==='paid');
  if(event||!list.has_more)break;
  assert(list.data.length>0,'EVENT_LIST_INCOMPLETE');after=list.data.at(-1)?.id;
 }
 assert(event,'REAL_PAID_EVENT_NOT_FOUND');
 // Actual provider event retrieved over HTTPS. Local signature tests SDK handling, NOT Stripe delivery.
 const raw=JSON.stringify(event);const signature=await sdk.webhooks.generateTestHeaderStringAsync({payload:raw,secret,cryptoProvider:Stripe.createSubtleCryptoProvider()});
 let finalized=0;
 const service={rpc:async(name:string,args:any)=>{
  if(name===RPC.context){assert(args.p_order===q.order,'ORDER_CONTEXT');return {data:{order_id:q.order,session_id:q.session}};}
  assert(name===RPC.finalize,'RPC_NOT_ALLOWED');const v=args.p_verified_event;
  assert(v.order_id===q.order&&v.session_id===q.session&&v.event_id===event.id&&v.status==='succeeded'&&v.amount===amount&&v.partner_amount===partner&&v.account_id===q.recipient&&(q.mode==='B'?v.transfer_id===null:/^tr_/.test(v.transfer_id)),'REAL_PROVIDER_EVENT_BINDING');finalized++;return {data:{order_id:q.order,mode:q.mode,status:'confirmed'}};
 }};
 const result=await handleSignedEvent({service,stripe:a,config,raw,signature});
 assert(result.status==='confirmed'&&finalized===1,'PROVIDER_VERIFICATION_FAILED');
 console.log('REAL_CHECKOUT_EVENT_PROVIDER_BINDING=PASS mode='+q.mode);
 console.log('LOCAL_SDK_SIGNATURE_AND_EVENT_VALIDATION=PASS');
 console.log('REAL_STRIPE_WEBHOOK_DELIVERY=NOT_TESTED');
 console.log('DATABASE_FINALIZATION=MOCK_ONLY');
}
try{await main();}catch(e){const x=e as any;const safe=(v:unknown)=>typeof v==='string'&&/^[A-Za-z0-9_]{1,120}$/.test(v)?v:'UNCLASSIFIED';console.error('SANDBOX_BLOCKER='+safe(x?.code||x?.message)+' TYPE='+safe(x?.type||x?.name));Deno.exit(1);}
