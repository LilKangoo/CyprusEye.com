// LIVE candidate. Separate credentials; never enable with sandbox configuration.
import {RPC,executeClaimedJob,handleSignedEvent,checkoutUrl} from './core.mjs';
export const QUEUE=Object.freeze({claim:'hotel_v2_service_claim_paid_job_v2',recover:'hotel_v2_service_register_recovered_checkout_v2',defer:'hotel_v2_service_defer_paid_job_v2',context:'hotel_v2_service_paid_context_v2'});
const CONTRACT='hotels-114494', UUID=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const check=(v,code)=>{if(!v)throw Error(code);};
const sid=x=>typeof x==='string'&&/^cs_live_[A-Za-z0-9_]{1,200}$/.test(x);
const validAccount=x=>typeof x==='string'&&/^acct_[A-Za-z0-9_]+$/.test(x);
const validMoney=x=>Number.isSafeInteger(x)&&x>=0&&x<=99999999;
export const READINESS=Object.freeze({due:'hotel_v2_service_due_stripe_readiness_stage42',verify:'hotel_v2_service_verify_stripe_account_114494'});
const READINESS_PARTNER='0a321bfe-da6b-43f6-8e0b-7c68546a8b18';
const apiNames=new Set([...Object.values(QUEUE),...Object.values(READINESS),RPC.finish,RPC.finalize]);
export const LIVE_DB_URL='https://daoohnbnnowmmcizgvrq.supabase.co';
export const LIVE_ACCOUNT='acct_1Lhv00FCQcJNEjaC';
export const LIVE_RETURN_URL='https://cypruseye.com/hotel.html?slug=7-ukow';
const liveKey=k=>typeof k==='string'&&/^rk_live_[A-Za-z0-9_]{16,}$/.test(k);
function serviceRoleKey(k){
  if(typeof k!=='string'||k.length>4096||!/^[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+$/.test(k))return false;
  try{const p=JSON.parse(atob(k.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));return p.role==='service_role'&&p.ref==='daoohnbnnowmmcizgvrq'&&Number.isFinite(p.exp)&&p.exp>Date.now()/1000;}catch{return false;}
}
// The current hosted runtime injects a project-owned JSON dictionary of secret
// API keys. These are not JWTs. Accept the default only from server environment;
// the exact project URL is pinned above and each RPC enforces service_role.
// Never read database credentials from an HTTP request.
function hostedSecretKey(env){
  try{
    const keys=JSON.parse(env.SUPABASE_SECRET_KEYS||'{}');
    const key=keys&&typeof keys==='object'&&!Array.isArray(keys)&&Object.hasOwn(keys,'default')?keys.default:null;
    return typeof key==='string'&&/^sb_secret_[A-Za-z0-9_-]{16,256}$/.test(key)?key:null;
  }catch{return null;}
}
export function readConfig(env){
  check(env.HOTELS_LIVE_RUNTIME==='LIVE_RELEASE_APPROVED','LIVE_RUNTIME_DISABLED');
  check(liveKey(env.HOTELS_LIVE_STRIPE_KEY),'RESTRICTED_LIVE_KEY_REQUIRED');
  check(/^whsec_[A-Za-z0-9_]{16,}$/.test(env.HOTELS_LIVE_WEBHOOK_SECRET||''),'LIVE_WEBHOOK_REQUIRED');
  check(env.HOTELS_LIVE_STRIPE_ACCOUNT===LIVE_ACCOUNT,'LIVE_ACCOUNT_REQUIRED');
  check(/^[A-Za-z0-9_-]{43,128}$/.test(env.HOTELS_LIVE_WORKER_TOKEN||''),'WORKER_TOKEN_REQUIRED');
  check(env.SUPABASE_URL===LIVE_DB_URL,'EXACT_LIVE_PROJECT_REQUIRED');
  const hostedKey=hostedSecretKey(env);
  const legacyKey=serviceRoleKey(env.SUPABASE_SERVICE_ROLE_KEY)?env.SUPABASE_SERVICE_ROLE_KEY:null;
  const dbKey=hostedKey||legacyKey;
  check(dbKey,'PROJECT_SERVICE_ROLE_REQUIRED');
  check(env.HOTELS_LIVE_RETURN_URL===LIVE_RETURN_URL,'EXACT_PILOT_RETURN_URL_REQUIRED');
  check(/^pmc_[A-Za-z0-9_]+$/.test(env.HOTELS_LIVE_PAYMENT_METHOD_CONFIGURATION||''),'PAYMENT_CONFIGURATION_REQUIRED');
  return Object.freeze({liveOnly:true,key:env.HOTELS_LIVE_STRIPE_KEY,webhookSecret:env.HOTELS_LIVE_WEBHOOK_SECRET,account:LIVE_ACCOUNT,workerToken:env.HOTELS_LIVE_WORKER_TOKEN,dbUrl:LIVE_DB_URL,dbKey,dbKeyType:hostedKey?'secret':'legacy_jwt',returnUrl:LIVE_RETURN_URL,paymentMethodConfiguration:env.HOTELS_LIVE_PAYMENT_METHOD_CONFIGURATION});
}
export function createService(config,fetcher=fetch){
  check(config?.liveOnly===true&&config.dbUrl===LIVE_DB_URL,'EXACT_LIVE_PROJECT_REQUIRED');
  check((config.dbKeyType==='secret'&&typeof config.dbKey==='string'&&/^sb_secret_[A-Za-z0-9_-]{16,256}$/.test(config.dbKey))||(config.dbKeyType==='legacy_jwt'&&serviceRoleKey(config.dbKey)),'PROJECT_SERVICE_ROLE_REQUIRED');
  return {async rpc(name,args={}){
    check(apiNames.has(name),'RPC_NOT_ALLOWED');
    const headers={apikey:config.dbKey,'Content-Type':'application/json'};
    // Opaque secret API keys belong only in apikey, not Authorization.
    if(config.dbKeyType==='legacy_jwt')headers.Authorization='Bearer '+config.dbKey;
    const r=await fetcher(config.dbUrl+'/rest/v1/rpc/'+name,{method:'POST',redirect:'error',headers,body:JSON.stringify(args),signal:AbortSignal.timeout(8000)});
    if(!r.ok)return {error:{code:'RPC_HTTP_ERROR'}};
    const body=await r.text();return {data:body?JSON.parse(body):null};
  }};
}
// Inject the live Stripe SDK instance.
// Every HTTP execution starts with an independent live balance and account check.
export function createLiveAdapter(sdk,config,cryptoProvider){
  check(config?.liveOnly===true&&liveKey(config.key)&&config.account===LIVE_ACCOUNT,'RESTRICTED_LIVE_KEY_REQUIRED');
  let checked=false;
  const guarded=fn=>async(...args)=>{check(checked,'LIVE_NOT_VERIFIED');return fn(...args);};
  const verifyRecipient=guarded(async account=>{check(validAccount(account),'RECIPIENT_ID');const a=await sdk.v2.core.accounts.retrieve(account,{include:['configuration.recipient']});return a?.id===account&&a?.configuration?.recipient?.capabilities?.stripe_balance?.stripe_transfers?.status==='active';});
  return {
    async assertLive(){if(checked)return true;const [balance,account]=await Promise.all([sdk.balance.retrieve(),sdk.accounts.retrieve()]);checked=balance?.object==='balance'&&balance.livemode===true&&account?.id===config.account;return checked;},
    verifyWebhook:(raw,signature)=>sdk.webhooks.constructEventAsync(raw,signature,config.webhookSecret,300,cryptoProvider),
    verifyRecipient,
    inspectConnectedAccount:guarded(async account=>{
      check(validAccount(account)&&account!==config.account,'RECIPIENT_ID');
      const a=await sdk.accounts.retrieve(account);
      check(a?.id===account&&a.object==='account'&&a.deleted!==true&&typeof a.charges_enabled==='boolean'&&typeof a.payouts_enabled==='boolean','RECIPIENT_READINESS_SHAPE');
      const charges=a.charges_enabled===true&&a.payouts_enabled===true;
      const transfers=charges&&a.capabilities?.transfers==='active'&&await verifyRecipient(account);
      return {charges,transfers};
    }),
    checkout:{sessions:{create:guarded(async(p,o)=>{
      const pmc=await sdk.paymentMethodConfigurations.retrieve(config.paymentMethodConfiguration);
      check(pmc?.id===config.paymentMethodConfiguration&&pmc.active===true&&pmc.livemode===true&&pmc.card?.available===true,'LIVE_PAYMENT_CONFIGURATION_NOT_READY');
      // Require a separate platform configuration, never a Connect child or shared default.
      check(pmc.application===null&&pmc.parent===null&&pmc.is_default===false&&pmc.name==='CyprusEye Hotels V2','LIVE_PAYMENT_CONFIGURATION_NOT_DEDICATED');
      // A 15-minute inventory hold cannot safely offer delayed-settlement methods.
      const immediateMethods=new Set(['card','apple_pay','google_pay']);
      check(Object.entries(pmc).every(([name,value])=>value?.available!==true||immediateMethods.has(name)),'LIVE_PAYMENT_METHOD_OUTSIDE_PILOT');
      check(p.payment_method_configuration===config.paymentMethodConfiguration&&Number.isSafeInteger(p.expires_at)&&Date.now()<(p.expires_at-1800)*1000,'HOLD_OR_CONFIGURATION_CHANGED');
      return sdk.checkout.sessions.create(p,p.ui_mode==='elements'?{...o,apiVersion:'2026-12-16.endive'}:o);
    }),retrieve:guarded(id=>sdk.checkout.sessions.retrieve(id)),expire:guarded((id,p,o)=>sdk.checkout.sessions.expire(id,p,o)),list:guarded(p=>sdk.checkout.sessions.list(p))}},
    paymentIntents:{retrieve:guarded(id=>sdk.paymentIntents.retrieve(id))},charges:{retrieve:guarded(id=>sdk.charges.retrieve(id))},
    refunds:{list:guarded(p=>sdk.refunds.list(p))},
    transfers:{retrieve:guarded(id=>sdk.transfers.retrieve(id)),listReversals:guarded((id,p)=>sdk.transfers.listReversals(id,p))}
  };
}
async function rpc(service,name,args={}){const r=await service.rpc(name,args);check(r&&!r.error,'SERVICE_RPC_FAILED');return r.data;}
// Refresh only a due, already-authorized live account. No provider writes.
export async function refreshConnectedAccountReadiness({service,stripe,config}){
  check(config?.liveOnly===true,'LIVE_ADAPTER_REJECTED');
  const due=await rpc(service,READINESS.due);
  if(due===null)return {state:'idle'};
  check(due&&typeof due==='object'&&!Array.isArray(due)&&Object.keys(due).sort().join(',')==='account_id,partner_id,revision'
    &&due.partner_id===READINESS_PARTNER&&validAccount(due.account_id)&&due.account_id!==config.account
    &&Number.isSafeInteger(due.revision)&&due.revision>=1,'READINESS_SCOPE');
  check(await stripe.assertLive()===true,'LIVE_ADAPTER_REJECTED');
  const result=await stripe.inspectConnectedAccount(due.account_id);
  check(result&&typeof result.charges==='boolean'&&typeof result.transfers==='boolean'&&(!result.transfers||result.charges),'READINESS_RECEIPT');
  await rpc(service,READINESS.verify,{p_partner:due.partner_id,p_account:due.account_id,p_revision:due.revision,p_charges:result.charges,p_transfers:result.transfers});
  return {state:result.charges&&result.transfers?'ready':'restricted'};
}
function validJob(j){
  check(j&&UUID.test(j.job_id)&&UUID.test(j.lease_id)&&UUID.test(j.order_id)&&['checkout','expire_session','refund','reversal'].includes(j.kind)&&['A','B','C'].includes(j.mode)&&(j.mode!=='A'||j.kind!=='reversal')&&j.currency==='eur'&&validMoney(j.amount_minor)&&j.amount_minor>0&&validMoney(j.partner_amount_minor)&&j.idempotency_key===`${CONTRACT}:${j.order_id}:${j.kind}`&&Number.isInteger(j.attempts)&&j.attempts>=1&&j.attempts<=8,'INVALID_JOB');
  check(j.mode!=='C'?(j.destination_account===null&&j.partner_amount_minor===0&&(j.mode!=='A'||j.transfer_id===null)):(validAccount(j.destination_account)&&j.partner_amount_minor>0&&j.partner_amount_minor<j.amount_minor),'INVALID_SPLIT');
  check(j.session_id===null||sid(j.session_id),'INVALID_SESSION');
  check(Number.isFinite(Date.parse(j.order_created_at))&&Number.isFinite(Date.parse(j.hold_expires_at)),'INVALID_TIMES');
}
function verifiedSession(s,j){
  check(s?.object==='checkout.session'&&s.livemode===true&&sid(s.id)&&(!j.session_id||s.id===j.session_id)&&s.mode==='payment'&&s.currency==='eur'&&s.amount_total===j.amount_minor&&s.client_reference_id===j.order_id&&s.metadata?.cypruseye_contract===CONTRACT&&s.metadata.order_id===j.order_id&&['open','complete','expired'].includes(s.status),'RECOVERED_SESSION_MISMATCH');return s;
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
  check(config?.liveOnly===true&&await stripe.assertLive()===true,'LIVE_ADAPTER_REJECTED');
  const j=await rpc(service,QUEUE.claim);if(j===null)return {state:'idle'};validJob(j);
  try{
    if(j.kind==='checkout'){
      const active=()=>j.order_status==='payment_pending'&&Date.parse(j.hold_expires_at)>clock();
      if(!active()||j.attempts>1||j.session_id!==null){
        const s=await recoverSession(stripe,j);
        if(s){
          if(j.elements!==true&&active()&&s.status==='open'&&s.payment_status==='unpaid')await finish(service,j,s);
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
    // Elements returns a secret, never a URL. Register just the verified session ID.
    if(j.kind==='checkout'&&j.elements===true){
      check(await rpc(service,QUEUE.recover,{p_job:j.job_id,p_lease:j.lease_id,p_order:j.order_id,p_session:result.providerId,p_amount_minor:j.amount_minor})===true,'RECOVERY_RECEIPT_INVALID');
    }else await rpc(service,RPC.finish,{p_job:j.job_id,p_lease:j.lease_id,p_ok:true,p_provider_id:result.providerId,p_checkout_url:result.checkoutUrl});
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
export async function dispatchDueHotelNotifications(config,fetcher=fetch,clock=Date.now,timeout=ms=>AbortSignal.timeout(ms)){
  if(config?.liveOnly!==true||config.dbUrl!=="https://daoohnbnnowmmcizgvrq.supabase.co")throw Error("NOTICE_PROJECT_SCOPE");
  const headers={apikey:config.dbKey,"Content-Type":"application/json"};
  if(config.dbKeyType==="legacy_jwt")headers.Authorization="Bearer "+config.dbKey;
  const now=new Date(clock()).toISOString(),stale=new Date(clock()-600000).toISOString();
  const due=encodeURIComponent(`(and(status.in.(pending,failed),next_attempt_at.lte.${now}),and(status.eq.processing,updated_at.lt.${stale}))`);
  const query=config.dbUrl+"/rest/v1/admin_notification_jobs?select=id&category=eq.hotels&event=in.(hotel_stay_status_v1,hotel_request_decision,partner_accepted,deposit_paid)&or="+due+"&limit=1";
  const jobs=await fetcher(query,{method:"GET",headers,redirect:"error",signal:timeout(5000)});
  if(!jobs.ok)throw Error("NOTICE_QUEUE_READ");
  const rows=await jobs.json();
  if(!Array.isArray(rows)||rows.length>1)throw Error("NOTICE_QUEUE_RECEIPT");
  if(!rows.length)return "idle";
  // Read only the existing server-side worker credential; never return it or log it.
  const settings=await fetcher(config.dbUrl+"/rest/v1/shop_settings?select=admin_notify_secret&id=eq.1&limit=1",{method:"GET",headers,redirect:"error",signal:timeout(5000)});
  if(!settings.ok)throw Error("NOTICE_SECRET_READ");
  const values=await settings.json(),secret=values?.[0]?.admin_notify_secret;
  if(!Array.isArray(values)||values.length!==1||typeof secret!=="string"||!secret.trim()||secret.length>1024||/[\r\n]/.test(secret))throw Error("NOTICE_SECRET_MISSING");
  const result=await fetcher(config.dbUrl+"/functions/v1/process-admin-notifications?limit=10",{method:"POST",headers:{...headers,"x-admin-notify-worker-secret":secret.trim()},body:"{}",redirect:"error",signal:timeout(20000)});
  if(!result.ok)throw Error("NOTICE_WORKER_HTTP");
  const receipt=await result.json();
  if(receipt?.ok!==true||Number(receipt.failed||0)>0)throw Error("NOTICE_WORKER_RETRY");
  return "dispatched";
}

export function createHandler({config,service,adapterFactory,clock=Date.now,notificationDispatch=null,readinessDispatch=null}){
  return async req=>{
    const path=new URL(req.url).pathname.replace(/^\/functions\/v1\/hotels-v2-payment-worker-live(?=\/|$)/,'').replace(/^\/hotels-v2-payment-worker-live(?=\/|$)/,'');
    if(req.method!=='POST')return json(405,{ok:false,code:'METHOD'});
    if(path!=='/worker'&&path!=='/webhook')return json(404,{ok:false,code:'ROUTE'});
    if(config?.liveOnly!==true)return json(503,{ok:false,code:'DISABLED'});
    if(path==='/worker'){
      if(!equalToken(req.headers.get('x-hotels-worker-token'),config.workerToken))return json(401,{ok:false,code:'DENIED'});
      let response,stripe;
      try{stripe=adapterFactory();const r=await runScheduledJob({service,stripe,config,clock});response=json(200,{ok:true,...r});}catch(_){response=json(503,{ok:false,code:'WORKER_RETRY'});}
      // An account status failure is independent of payment and notification jobs.
      if(stripe&&readinessDispatch)try{await readinessDispatch(stripe);}catch(_){console.warn('HOTELS_STRIPE_READINESS_RETRY');}
      // The authenticated minute worker drains due hotel notices even while Stripe is idle.
      // Notification failures never replay or invalidate the payment mutation.
      if(notificationDispatch)try{await notificationDispatch();}catch(_){console.warn('HOTELS_NOTICE_DISPATCH_RETRY');}
      return response;
    }
    const signature=req.headers.get('stripe-signature');if(!signature||signature.length>4096)return json(400,{ok:false,code:'SIGNATURE'});
    let raw,stripe;
    try{raw=await rawBody(req);stripe=adapterFactory();const e=await stripe.verifyWebhook(raw,signature);check(e?.livemode===true,'NON_LIVE');}catch(_){return json(400,{ok:false,code:'SIGNATURE_OR_BODY'});}
    try{const scopedService={rpc:(name,args)=>service.rpc(name===RPC.context?QUEUE.context:name,args)};const r=await handleSignedEvent({service:scopedService,stripe,config,raw,signature,now:clock()});return json(200,{ok:true,...r});}catch(_){return json(503,{ok:false,code:'WEBHOOK_RETRY'});}
  };
}
