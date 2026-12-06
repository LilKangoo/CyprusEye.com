// Stage 8 sandbox-only transport. No credentials, URLs or provider calls from browser input.
import {RPC,executeClaimedJob,handleSignedEvent,checkoutUrl} from './core.mjs';
export const QUEUE=Object.freeze({claim:'hotel_v2_service_claim_paid_job_v2',recover:'hotel_v2_service_register_recovered_checkout_v2',defer:'hotel_v2_service_defer_paid_job_v2',context:'hotel_v2_service_paid_context_v2'});
const CONTRACT='hotels-114494', UUID=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const check=(v,code)=>{if(!v)throw Error(code);};
const sid=x=>typeof x==='string'&&/^cs_test_[A-Za-z0-9_]{1,200}$/.test(x);
const validAccount=x=>typeof x==='string'&&/^acct_[A-Za-z0-9_]+$/.test(x);
const validMoney=x=>Number.isSafeInteger(x)&&x>=0&&x<=99999999;
const apiNames=new Set([...Object.values(QUEUE),RPC.finish,RPC.finalize]);
// No production database host accepted. The only allowed target is an explicitly
// configured local PostgREST gateway. Do not copy production data into it.
export function readConfig(env){
  check(env.HOTELS_PAYMENT_RUNTIME==='SANDBOX_ONLY','RUNTIME_DISABLED');
  check(/^(?:rk|sk)_test_[A-Za-z0-9_]{16,}$/.test(env.HOTELS_SANDBOX_STRIPE_KEY||''),'TEST_KEY_REQUIRED');
  check(/^whsec_[A-Za-z0-9_]{16,}$/.test(env.HOTELS_SANDBOX_WEBHOOK_SECRET||''),'SANDBOX_WEBHOOK_REQUIRED');
  check(validAccount(env.HOTELS_SANDBOX_STRIPE_ACCOUNT),'SANDBOX_ACCOUNT_REQUIRED');
  check(/^[A-Za-z0-9_-]{43,128}$/.test(env.HOTELS_SANDBOX_WORKER_TOKEN||''),'WORKER_TOKEN_REQUIRED');
  check(/^http:\/\/(?:127\.0\.0\.1|localhost|host\.docker\.internal):[0-9]{2,5}$/.test(env.HOTELS_SANDBOX_DB_URL||''),'LOCAL_DB_REQUIRED');
  const u=new URL(env.HOTELS_SANDBOX_DB_URL);check(Number(u.port)>0&&Number(u.port)<=65535,'LOCAL_DB_REQUIRED');
  check(typeof env.HOTELS_SANDBOX_DB_SERVICE_ROLE==='string'&&env.HOTELS_SANDBOX_DB_SERVICE_ROLE.length>=40,'LOCAL_SERVICE_ROLE_REQUIRED');
  check(/^https:\/\/cypruseye\.com\/hotel(?:\.html)?\?slug=[a-z0-9-]+$/.test(env.HOTELS_SANDBOX_RETURN_URL||''),'RETURN_URL_REQUIRED');
  check(/^pmc_[A-Za-z0-9_]+$/.test(env.HOTELS_SANDBOX_PAYMENT_METHOD_CONFIGURATION||''),'PAYMENT_CONFIGURATION_REQUIRED');
  return Object.freeze({testOnly:true,key:env.HOTELS_SANDBOX_STRIPE_KEY,webhookSecret:env.HOTELS_SANDBOX_WEBHOOK_SECRET,account:env.HOTELS_SANDBOX_STRIPE_ACCOUNT,workerToken:env.HOTELS_SANDBOX_WORKER_TOKEN,dbUrl:u.origin,dbKey:env.HOTELS_SANDBOX_DB_SERVICE_ROLE,returnUrl:env.HOTELS_SANDBOX_RETURN_URL,paymentMethodConfiguration:env.HOTELS_SANDBOX_PAYMENT_METHOD_CONFIGURATION});
}
export function createService(config,fetcher=fetch){
  check(config?.testOnly===true&&/^http:\/\/(?:127\.0\.0\.1|localhost|host\.docker\.internal):[0-9]{2,5}$/.test(config.dbUrl),'LOCAL_DB_REQUIRED');
  return {async rpc(name,args={}){
    check(apiNames.has(name),'RPC_NOT_ALLOWED');
    const r=await fetcher(config.dbUrl+'/rest/v1/rpc/'+name,{method:'POST',redirect:'error',headers:{apikey:config.dbKey,Authorization:'Bearer '+config.dbKey,'Content-Type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(8000)});
    if(!r.ok)return {error:{code:'RPC_HTTP_ERROR'}};
    const body=await r.text();return {data:body?JSON.parse(body):null};
  }};
}
// Inject a Stripe SDK instance (the actual entrypoint constructs it from the test key).
// Every HTTP execution starts with an independent test-balance + account check.
export function createSandboxAdapter(sdk,config,cryptoProvider){
  check(config?.testOnly===true&&/^(?:rk|sk)_test_[A-Za-z0-9_]{16,}$/.test(config.key),'TEST_KEY_REQUIRED');
  let checked=false;
  const guarded=fn=>async(...args)=>{check(checked,'SANDBOX_NOT_VERIFIED');return fn(...args);};
  return {
    async assertSandbox(){if(checked)return true;const [balance,account]=await Promise.all([sdk.balance.retrieve(),sdk.accounts.retrieve()]);checked=balance?.object==='balance'&&balance.livemode===false&&account?.id===config.account;return checked;},
    verifyWebhook:(raw,signature)=>sdk.webhooks.constructEventAsync(raw,signature,config.webhookSecret,300,cryptoProvider),
    verifyRecipient:guarded(async account=>{check(validAccount(account),'RECIPIENT_ID');const a=await sdk.v2.core.accounts.retrieve(account,{include:['configuration.recipient']});return a?.id===account&&a?.configuration?.recipient?.capabilities?.stripe_balance?.stripe_transfers?.status==='active';}),
    checkout:{sessions:{create:guarded((p,o)=>sdk.checkout.sessions.create(p,o)),retrieve:guarded(id=>sdk.checkout.sessions.retrieve(id)),expire:guarded((id,p,o)=>sdk.checkout.sessions.expire(id,p,o)),list:guarded(p=>sdk.checkout.sessions.list(p))}},
    paymentIntents:{retrieve:guarded(id=>sdk.paymentIntents.retrieve(id))},charges:{retrieve:guarded(id=>sdk.charges.retrieve(id))},
    refunds:{list:guarded(p=>sdk.refunds.list(p))},
    transfers:{retrieve:guarded(id=>sdk.transfers.retrieve(id)),listReversals:guarded((id,p)=>sdk.transfers.listReversals(id,p))}
  };
}
async function rpc(service,name,args={}){const r=await service.rpc(name,args);check(r&&!r.error,'SERVICE_RPC_FAILED');return r.data;}
function validJob(j){
  check(j&&UUID.test(j.job_id)&&UUID.test(j.lease_id)&&UUID.test(j.order_id)&&['checkout','expire_session','refund','reversal'].includes(j.kind)&&['B','C'].includes(j.mode)&&j.currency==='eur'&&validMoney(j.amount_minor)&&j.amount_minor>0&&validMoney(j.partner_amount_minor)&&j.idempotency_key===`${CONTRACT}:${j.order_id}:${j.kind}`&&Number.isInteger(j.attempts)&&j.attempts>=1&&j.attempts<=8,'INVALID_JOB');
  check(j.mode==='B'?(j.destination_account===null&&j.partner_amount_minor===0):(validAccount(j.destination_account)&&j.partner_amount_minor>0&&j.partner_amount_minor<j.amount_minor),'INVALID_SPLIT');
  check(j.session_id===null||sid(j.session_id),'INVALID_SESSION');
  check(Number.isFinite(Date.parse(j.order_created_at))&&Number.isFinite(Date.parse(j.hold_expires_at)),'INVALID_TIMES');
}
function verifiedSession(s,j){
  check(s?.object==='checkout.session'&&s.livemode===false&&sid(s.id)&&(!j.session_id||s.id===j.session_id)&&s.mode==='payment'&&s.currency==='eur'&&s.amount_total===j.amount_minor&&s.client_reference_id===j.order_id&&s.metadata?.cypruseye_contract===CONTRACT&&s.metadata.order_id===j.order_id&&['open','complete','expired'].includes(s.status),'RECOVERED_SESSION_MISMATCH');return s;
}
export async function recoverSession(stripe,j){
  validJob(j);check(j.kind==='checkout','RECOVERY_SCOPE');
  if(j.session_id)return verifiedSession(await stripe.checkout.sessions.retrieve(j.session_id),j);
  // Checkout can only have been created during the immutable hold window.
  // Never claim absence after a truncated listing; never create here.
  const from=Math.floor(Date.parse(j.order_created_at)/1000)-300;
  const until=Math.ceil(Date.parse(j.hold_expires_at)/1000)+300;
  check(until>from&&until-from<=3600,'RECOVERY_WINDOW');
  let cursor,match=null;const seen=new Set();
  for(let page=0;page<5;page++){
    const p=await stripe.checkout.sessions.list({created:{gte:from,lte:until},limit:100,...(cursor?{starting_after:cursor}:{})});
    check(Array.isArray(p?.data)&&p.data.length<=100&&typeof p.has_more==='boolean','RECOVERY_LIST_INVALID');
    for(const s of p.data){check(sid(s?.id)&&!seen.has(s.id),'RECOVERY_LIST_INVALID');seen.add(s.id);if(s?.client_reference_id===j.order_id||s?.metadata?.order_id===j.order_id){verifiedSession(s,j);check(match===null,'MULTIPLE_CHECKOUT_SESSIONS');match=s;}}
    if(!p.has_more)return match?verifiedSession(await stripe.checkout.sessions.retrieve(match.id),{...j,session_id:match.id}):null;
    check(p.data.length>0,'RECOVERY_LIST_INVALID');cursor=p.data.at(-1).id;
  }
  throw Error('RECOVERY_LIST_INCOMPLETE');
}
async function finish(service,j,s){
  const url=s.url;check(checkoutUrl(url),'CHECKOUT_NOT_USABLE');
  await rpc(service,RPC.finish,{p_job:j.job_id,p_lease:j.lease_id,p_ok:true,p_provider_id:s.id,p_checkout_url:url});
}
export async function runScheduledJob({service,stripe,config,clock=Date.now}){
  check(config?.testOnly===true&&await stripe.assertSandbox()===true,'SANDBOX_ADAPTER_REJECTED');
  const j=await rpc(service,QUEUE.claim);if(j===null)return {state:'idle'};validJob(j);
  try{
    if(j.kind==='checkout'){
      const active=()=>j.order_status==='payment_pending'&&Date.parse(j.hold_expires_at)>clock();
      if(!active()||j.attempts>1||j.session_id!==null){
        const s=await recoverSession(stripe,j);
        if(s){
          if(active()&&s.status==='open'&&s.payment_status==='unpaid')await finish(service,j,s);
          else check(await rpc(service,QUEUE.recover,{p_job:j.job_id,p_lease:j.lease_id,p_order:j.order_id,p_session:s.id,p_amount_minor:j.amount_minor})===true,'RECOVERY_RECEIPT_INVALID');
          return {state:'recovered',kind:j.kind};
        }
        // Negative search is not proof of no provider mutation. No create outside hold.
        check(active(),'CHECKOUT_UNRESOLVED_AFTER_EXPIRY');
      }
    }
    // Read the actual clock again immediately before the provider create, after
    // recipient capability checks. A request already in flight can still race expiry.
    const protectedStripe=j.kind==='checkout'?{...stripe,checkout:{sessions:{...stripe.checkout.sessions,create:async(...args)=>{check(Date.parse(j.hold_expires_at)>clock(),'HOLD_EXPIRED_BEFORE_CREATE');return stripe.checkout.sessions.create(...args);}}}}:stripe;
    const result=await executeClaimedJob(protectedStripe,j,config,clock());
    await rpc(service,RPC.finish,{p_job:j.job_id,p_lease:j.lease_id,p_ok:true,p_provider_id:result.providerId,p_checkout_url:result.checkoutUrl});
    return {state:'finished',kind:j.kind};
  }catch(_){
    // Do not leak provider payloads. A lost finish response may already have succeeded;
    // the defer RPC is a no-op on a completed or superseded lease.
    const deferred=await rpc(service,QUEUE.defer,{p_job:j.job_id,p_lease:j.lease_id});
    check(typeof deferred==='boolean','DEFER_RECEIPT_INVALID');return {state:deferred?'deferred':'reconcile',kind:j.kind};
  }
}
function equalToken(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length>256||b.length>256)return false;let d=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)d|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return d===0;}
async function rawBody(req,max=1048576){const len=req.headers.get('content-length');check(len===null||(/^\d+$/.test(len)&&Number(len)<=max),'BODY_TOO_LARGE');const reader=req.body?.getReader();check(reader,'BODY_REQUIRED');let total=0;const chunks=[];try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;check(total<=max,'BODY_TOO_LARGE');chunks.push(value);}}catch(e){await reader.cancel().catch(()=>{});throw e;}finally{reader.releaseLock();}const bytes=new Uint8Array(total);let n=0;for(const c of chunks){bytes.set(c,n);n+=c.length;}return new TextDecoder('utf-8',{fatal:true}).decode(bytes);}
const json=(code,value)=>new Response(JSON.stringify(value),{status:code,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
export function createHandler({config,service,adapterFactory,clock=Date.now}){
  return async req=>{
    const path=new URL(req.url).pathname.replace(/^\/functions\/v1\/hotels-v2-payment-worker(?=\/|$)/,'').replace(/^\/hotels-v2-payment-worker(?=\/|$)/,'');
    if(req.method!=='POST')return json(405,{ok:false,code:'METHOD'});
    if(path!=='/worker'&&path!=='/webhook')return json(404,{ok:false,code:'ROUTE'});
    if(config?.testOnly!==true)return json(503,{ok:false,code:'DISABLED'});
    if(path==='/worker'){
      if(!equalToken(req.headers.get('x-hotels-worker-token'),config.workerToken))return json(401,{ok:false,code:'DENIED'});
      try{const r=await runScheduledJob({service,stripe:adapterFactory(),config,clock});return json(200,{ok:true,...r});}catch(_){return json(503,{ok:false,code:'WORKER_RETRY'});}
    }
    const signature=req.headers.get('stripe-signature');if(!signature||signature.length>4096)return json(400,{ok:false,code:'SIGNATURE'});
    let raw,stripe;
    try{raw=await rawBody(req);stripe=adapterFactory();const e=await stripe.verifyWebhook(raw,signature);check(e?.livemode===false,'NON_SANDBOX');}catch(_){return json(400,{ok:false,code:'SIGNATURE_OR_BODY'});}
    try{const scopedService={rpc:(name,args)=>service.rpc(name===RPC.context?QUEUE.context:name,args)};const r=await handleSignedEvent({service:scopedService,stripe,config,raw,signature,now:clock()});return json(200,{ok:true,...r});}catch(_){return json(503,{ok:false,code:'WEBHOOK_RETRY'});}
  };
}
