// LIVE candidate, explicit activation only. Derived from accepted Stage14 core.
// Financial settlement remains manual in Stripe. No refund or reversal writes.
export const RPC=Object.freeze({claim:'hotel_v2_service_claim_paid_job_v2',finish:'hotel_v2_service_finish_paid_job_v3',context:'hotel_v2_service_paid_context_v2',finalize:'hotel_v2_service_finalize_live_payment_v1'});
const CONTRACT='hotels-114494';
const UUID=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const id=(s,p)=>typeof s==='string'&&new RegExp('^'+p+'[A-Za-z0-9_]{1,200}$').test(s);
const uuid=s=>typeof s==='string'&&UUID.test(s);
const money=s=>Number.isSafeInteger(s)&&s>=0&&s<=99999999;
const check=(v,code)=>{if(!v)throw new Error(code);};
const ref=v=>typeof v==='string'?v:v?.id;
const meta=order=>({cypruseye_contract:CONTRACT,order_id:order});
const owns=(v,order)=>v?.metadata?.cypruseye_contract===CONTRACT&&v.metadata.order_id===order;
const nullableId=(v,p)=>v===null||id(v,p);
const kindSet=['checkout','expire_session','refund','reversal'];
// Stripe returns an opaque hosted URL; session identity is checked separately in checkSession.
export function checkoutUrl(url){
  if(typeof url!=='string'||url.length>4096||!/^https:\/\/checkout\.stripe\.com\/[A-Za-z0-9][A-Za-z0-9._~!$&'()*+,;=:@%/?#-]*$/.test(url)||/[^\x21-\x7e]/.test(url)||/%(?![0-9a-f]{2})/i.test(url)||/(\/|%2f)([.]|%2e){1,2}(\/|%2f|$)/i.test(url.split(/[?#]/,1)[0]))return false;
  try{const u=new URL(url);return u.origin==='https://checkout.stripe.com'&&!u.username&&!u.password&&!u.port&&u.pathname.length>1&&!u.pathname.startsWith('//');}catch{return false;}
}
function jobShape(j){
  check(j&&uuid(j.job_id)&&uuid(j.lease_id)&&uuid(j.order_id)&&kindSet.includes(j.kind)&&['A','B','C'].includes(j.mode)&&(j.mode!=='A'||j.kind!=='reversal')&&j.currency==='eur'&&money(j.amount_minor)&&j.amount_minor>0&&money(j.partner_amount_minor)&&j.idempotency_key===`${CONTRACT}:${j.order_id}:${j.kind}`,'INVALID_JOB');
  check(nullableId(j.session_id,'cs_live_')&&nullableId(j.payment_id,'pi_')&&nullableId(j.transfer_id,'tr_'),'INVALID_PROVIDER_ID');
  check(j.mode!=='C'?(j.destination_account===null&&j.partner_amount_minor===0&&j.transfer_id===null):(id(j.destination_account,'acct_')&&j.partner_amount_minor>0&&j.partner_amount_minor<j.amount_minor),'INVALID_SPLIT');
  check(typeof j.hold_expires_at==='string'&&Number.isFinite(Date.parse(j.hold_expires_at)),'INVALID_HOLD');
  return j;
}
function liveObject(o){check(o&&o.livemode===true,'NON_LIVE_PROVIDER_OBJECT');return o;}
function checkSession(s,j){
  liveObject(s);check(id(s.id,'cs_live_')&&(!j.session_id||s.id===j.session_id)&&s.object==='checkout.session'&&s.mode==='payment'&&s.currency==='eur'&&s.amount_total===j.amount_minor&&s.client_reference_id===j.order_id&&owns(s,j.order_id),'SESSION_MISMATCH');return s;
}
function checkIntent(p,j){
  liveObject(p);check(id(p.id,'pi_')&&p.id===j.payment_id&&owns(p,j.order_id)&&p.currency==='eur'&&p.amount===j.amount_minor&&p.amount_received===j.amount_minor&&p.status==='succeeded','PAYMENT_MISMATCH');
  check(j.mode!=='C'?!p.transfer_data:(ref(p.transfer_data?.destination)===j.destination_account&&p.transfer_data?.amount===j.partner_amount_minor),'PAYMENT_SPLIT_MISMATCH');return p;
}
// Mode A's trusted order_created_at is the hold creation time, not the original request time.
// A 24-hour Mode A hold uses its exact deadline (Stripe permits 30 min to 24 h).
// Old short holds retain their original idempotent payload; B/C stay unchanged.
// expire_session and verified settlement remain authoritative at the inventory deadline.
export function checkoutParams(j,config,now=Date.now()){
  jobShape(j);check(j.kind==='checkout'&&j.order_status==='payment_pending'&&j.payment_id===null,'CHECKOUT_NOT_PENDING');
  const end=Date.parse(j.hold_expires_at);
  const created=Date.parse(j.order_created_at);
  const longA=j.mode==='A'&&Number.isFinite(created)&&end-created===24*60*60*1000;
  check(end>now&&end<=now+(longA?24*60:16)*60*1000,'HOLD_EXPIRED_OR_INVALID');
  // A new 24h checkout is never recreated with a different expiry near the deadline.
  // Recovery of an existing provider session is handled by the runtime before this step.
  const providerExpiry=Math.floor(end/1000)+(longA?0:1800);
  check(!longA||providerExpiry*1000>now+1800*1000,'HOLD_EXPIRED_OR_INVALID');
  check(config?.liveOnly===true&&typeof config.returnUrl==='string'&&config.returnUrl==='https://cypruseye.com/hotel.html?slug=7-ukow'&&/^pmc_[A-Za-z0-9_]+$/.test(config.paymentMethodConfiguration||''),'LIVE_CONFIGURATION_REQUIRED');
  const metadata=meta(j.order_id);
  return {mode:'payment',client_reference_id:j.order_id,metadata,
    ...(j.elements===true?{ui_mode:'elements',return_url:config.returnUrl,customer_email:j.web_email}:
      {success_url:config.returnUrl,cancel_url:config.returnUrl}),
    integration_identifier:'cypruseye-hotels-live-sdspchli',adaptive_pricing:{enabled:false},allow_promotion_codes:false,
    payment_method_configuration:config.paymentMethodConfiguration,expires_at:providerExpiry,
    line_items:[{quantity:1,price_data:{currency:'eur',unit_amount:j.amount_minor,product_data:{name:j.mode!=='C'?'CyprusEye hotel booking fee':'CyprusEye hotel stay'}}}],
    payment_intent_data:{metadata,...(j.mode==='C'?{transfer_data:{destination:j.destination_account,amount:j.partner_amount_minor}}:{})}};
}
// Require the caller to verify its live credential before any job is claimed.
// A separately installed HTTP runtime will own that responsibility; this module has no network bootstrap.
function configCheck(config){check(config?.liveOnly===true,'LIVE_ONLY');}
async function requireLiveClient(stripe,config){
  configCheck(config);check(typeof stripe?.assertLive==='function','LIVE_ADAPTER_REQUIRED');
  check(await stripe.assertLive()===true,'LIVE_ADAPTER_REJECTED');
}
function providerResult(providerId,checkoutUrlValue=null){return {providerId,checkoutUrl:checkoutUrlValue};}
function completeList(result){check(result&&Array.isArray(result.data)&&result.has_more===false,'PROVIDER_LIST_INCOMPLETE');return result.data;}
function singleManualResult(rows){
  // Multiple/partial operations cannot be represented by the native one-job receipt.
  // Only an independently verified, exact, completed manual operation can finish it.
  check(rows.length===1,'MANUAL_STRIPE_REVIEW_REQUIRED');return rows[0];
}
async function loadPaid(stripe,j){
  check(j.order_status==='compensation_required'&&id(j.payment_id,'pi_')&&id(j.session_id,'cs_live_'),'COMPENSATION_NOT_AUTHORIZED');
  const s=checkSession(await stripe.checkout.sessions.retrieve(j.session_id),j);
  check(s.payment_status==='paid'&&ref(s.payment_intent)===j.payment_id,'SESSION_NOT_PAID');
  return checkIntent(await stripe.paymentIntents.retrieve(j.payment_id),j);
}
export async function executeClaimedJob(stripe,j,config,now=Date.now()){
  jobShape(j);await requireLiveClient(stripe,config);
  const options={idempotencyKey:j.idempotency_key};
  if(j.kind==='checkout'){
    const params=checkoutParams(j,config,now);
    // Provider readiness is an independent server check, not a browser assertion.
    if(j.mode==='C')check(typeof stripe.verifyRecipient==='function'&&await stripe.verifyRecipient(j.destination_account)===true,'RECIPIENT_NOT_READY');
    const s=checkSession(j.session_id?await stripe.checkout.sessions.retrieve(j.session_id):await stripe.checkout.sessions.create(params,options),j);
    check(s.status==='open'&&s.payment_status==='unpaid'&&(j.elements===true ? s.ui_mode==='elements' && !s.url : checkoutUrl(s.url)),'CHECKOUT_NOT_USABLE');
    return providerResult(s.id,s.url);
  }
  if(j.kind==='expire_session'){
    check(['expired','payment_failed','compensation_required','compensated','confirmed'].includes(j.order_status),'EXPIRY_NOT_AUTHORIZED');
    // A race may enqueue expiry before session registration. Do not invent a provider id.
    check(id(j.session_id,'cs_live_'),'EXPIRY_SESSION_UNRESOLVED');
    let s=checkSession(await stripe.checkout.sessions.retrieve(j.session_id),j);
    if(s.status==='open')s=checkSession(await stripe.checkout.sessions.expire(s.id,{},options),j);
    check(s.status==='expired'||s.status==='complete','EXPIRY_UNRESOLVED');
    // Complete means the provider cannot take another payment; webhook reconciliation still owns settlement.
    return providerResult(s.id);
  }
  const p=await loadPaid(stripe,j);
  if(j.kind==='refund'){
    const rows=completeList(await stripe.refunds.list({payment_intent:p.id,limit:100}));
    const r=singleManualResult(rows); // Read only: refund is initiated by staff in Stripe.
    // Refund objects do not include livemode; the paid parent was verified in this live account.
    check(r&&id(r.id,'re_')&&ref(r.payment_intent)===p.id&&r.amount===j.amount_minor&&r.currency==='eur','REFUND_MISMATCH');
    check(r.status==='succeeded','REFUND_NOT_SETTLED');return providerResult(r.id);
  }
  check(j.kind==='reversal'&&j.mode==='C'&&id(j.transfer_id,'tr_'),'REVERSAL_NOT_AUTHORIZED');
  const charge=liveObject(await stripe.charges.retrieve(ref(p.latest_charge)));
  check(id(charge.id,'ch_')&&charge.id===ref(p.latest_charge)&&ref(charge.payment_intent)===p.id&&ref(charge.transfer)===j.transfer_id,'CHARGE_TRANSFER_MISMATCH');
  const t=liveObject(await stripe.transfers.retrieve(j.transfer_id));
  check(t.id===j.transfer_id&&t.amount===j.partner_amount_minor&&t.currency==='eur'&&ref(t.destination)===j.destination_account&&ref(t.source_transaction)===charge.id,'TRANSFER_MISMATCH');
  const rows=completeList(await stripe.transfers.listReversals(t.id,{limit:100}));const r=singleManualResult(rows);
  check(t.amount_reversed===j.partner_amount_minor,'MANUAL_STRIPE_REVIEW_REQUIRED');
  // Reversal objects do not include livemode; verify against the live parent Transfer.
  check(id(r.id,'trr_')&&ref(r.transfer)===t.id&&r.amount===j.partner_amount_minor&&r.currency==='eur','REVERSAL_MISMATCH');
  return providerResult(r.id);
}
async function rpc(client,name,args={}){const r=await client.rpc(name,args);check(r&&!r.error,'SERVICE_RPC_FAILED');return r.data;}
export async function runOne({service,stripe,config,now=Date.now()}){
  await requireLiveClient(stripe,config);
  const j=await rpc(service,RPC.claim);
  if(j===null)return {state:'idle'};
  const result=await executeClaimedJob(stripe,j,config,now);
  // Never finish a pending/unknown provider result. On uncertainty the lease is left for reconciliation.
  await rpc(service,RPC.finish,{p_job:j.job_id,p_lease:j.lease_id,p_ok:true,p_provider_id:result.providerId,p_checkout_url:result.checkoutUrl});
  return {state:'finished',kind:j.kind};
}
// Raw payload + provider SDK verification must happen before any service call.
// Only Checkout events from our platform/live account are in scope. No generic event or browser endpoint.
export async function handleSignedEvent({service,stripe,config,raw,signature,now=Date.now()}){
  await requireLiveClient(stripe,config);
  check(typeof raw==='string'&&raw.length>0&&raw.length<=1048576&&typeof signature==='string'&&signature.length>0&&typeof stripe.verifyWebhook==='function','INVALID_WEBHOOK');
  const e=await stripe.verifyWebhook(raw,signature);liveObject(e);
  check(!e.account&&id(e.id,'evt_')&&Number.isSafeInteger(e.created)&&e.created>0&&e.created*1000<=now,'WEBHOOK_SCOPE');
  if(!['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.async_payment_failed'].includes(e.type))return {state:'ignored'};
  const original=e.data?.object;
  if(original?.metadata?.cypruseye_contract!==CONTRACT)return {state:'ignored'};
  const order=original.metadata.order_id;check(uuid(order)&&id(original.id,'cs_live_')&&original.object==='checkout.session'&&original.client_reference_id===order&&original.livemode===true,'EVENT_SESSION_MISMATCH');
  const failed=e.type==='checkout.session.async_payment_failed';
  if(!failed&&original.payment_status!=='paid'){
    check(e.type==='checkout.session.completed'&&original.payment_status==='unpaid','EVENT_PAYMENT_STATUS');return {state:'waiting'};
  }
  check(!failed||original.payment_status==='unpaid','EVENT_PAYMENT_STATUS');
  const ctx=await rpc(service,RPC.context,{p_order:order});check(ctx?.order_id===order&&ctx.session_id===original.id,'SESSION_NOT_REGISTERED');
  // New A orders must be explicitly identified by the trusted service context.
  // Old deployed B/C context has no mode key; keep its established receipt scope.
  check(ctx.mode===undefined||['A','B','C'].includes(ctx.mode),'INVALID_PAYMENT_CONTEXT_MODE');
  const s=liveObject(await stripe.checkout.sessions.retrieve(original.id));
  check(s.id===original.id&&s.object==='checkout.session'&&s.mode==='payment'&&s.status==='complete'&&owns(s,order)&&s.client_reference_id===order&&s.currency==='eur'&&money(s.amount_total)&&s.amount_total>0&&id(ref(s.payment_intent),'pi_'),'VERIFIED_SESSION_MISMATCH');
  const p=liveObject(await stripe.paymentIntents.retrieve(ref(s.payment_intent)));
  check(p.id===ref(s.payment_intent)&&owns(p,order)&&p.currency==='eur'&&p.amount===s.amount_total,'VERIFIED_PAYMENT_MISMATCH');
  let account=null,partner=0,transfer=null;
  if(p.transfer_data){account=ref(p.transfer_data.destination);partner=p.transfer_data.amount;check(id(account,'acct_')&&money(partner)&&partner>0&&partner<p.amount,'VERIFIED_SPLIT_MISMATCH');}
  if(ctx.mode==='A')check(!p.transfer_data,'MODE_A_UNEXPECTED_SPLIT');
  if(failed){
    // An older failure delivered after a later success is not a new successful event.
    if(s.payment_status==='paid'&&p.status==='succeeded')return {state:'superseded'};
    check(s.payment_status==='unpaid'&&['requires_payment_method','canceled'].includes(p.status)&&p.amount_received===0,'FAILED_PAYMENT_UNVERIFIED');
  }else{
    check(s.payment_status==='paid'&&p.status==='succeeded'&&p.amount_received===s.amount_total&&id(ref(p.latest_charge),'ch_'),'PAYMENT_NOT_SETTLED');
    const c=liveObject(await stripe.charges.retrieve(ref(p.latest_charge)));
    check(c.id===ref(p.latest_charge)&&ref(c.payment_intent)===p.id&&c.paid===true&&c.captured===true&&c.amount===p.amount&&c.currency==='eur','VERIFIED_CHARGE_MISMATCH');
    if(account){
      check(id(ref(c.transfer),'tr_'),'TRANSFER_MISSING');const t=liveObject(await stripe.transfers.retrieve(ref(c.transfer)));
      check(t.id===ref(c.transfer)&&t.currency==='eur'&&t.amount===partner&&ref(t.destination)===account&&ref(t.source_transaction)===c.id,'VERIFIED_TRANSFER_MISMATCH');transfer=t.id;
    }else check(!c.transfer,'UNEXPECTED_TRANSFER');
  }
  // SQL pins all amounts, identities and event hash to the immutable order quote.
  // Event timestamp is stable across delivery retries; no client or return-page success assertion.
  const verified={event_id:e.id,order_id:order,session_id:s.id,payment_id:p.id,status:failed?'failed':'succeeded',amount:s.amount_total,currency:'eur',account_id:account,partner_amount:partner,transfer_id:transfer,paid_at:failed?null:new Date(e.created*1000).toISOString()};
  const result=await rpc(service,RPC.finalize,{p_verified_event:verified});
  check(result?.order_id===order&&(ctx.mode===undefined?['B','C'].includes(result.mode):result.mode===ctx.mode)&&['payment_pending','confirmed','payment_failed','expired','compensation_required','compensated','cancelled'].includes(result.status),'FINALIZE_RECEIPT_MISMATCH');
  return {state:'finalized',status:result.status};
}
