import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderStayNotice,deliverStayNotice,paidPendingNoticeDecision,renderHotelFeeTemplate,HOTEL_FEE_TEMPLATE_KEY} from '../../supabase/functions/send-admin-notification/stay-notice-v1.mjs';
const id='10000000-0000-4000-8000-000000000001',order='20000000-0000-4000-8000-000000000001',attempt='30000000-0000-4000-8000-000000000001';
const claim={state:'claimed',delivery_id:id,order_id:order,attempt_id:attempt,mode:'C',audience:'guest',decision:'confirmed',email:'guest@example.invalid',lang:'en',arrival_date:'2027-04-10',departure_date:'2027-04-12'};
for(const lang of ['en','pl','he'])test('confirmation and cancellation language '+lang,()=>{
 for(const mode of ['B','C'])for(const audience of ['guest','partner']){const mail=renderStayNotice({...claim,lang,mode,audience},id);assert.ok(mail);assert.equal(mail.to,claim.email);assert.ok(mail.text.includes(order));}
 for(const mode of ['A','B','C'])for(const audience of ['guest','partner'])assert.ok(renderStayNotice({...claim,lang,mode,audience,decision:'cancelled'},id));
});
test('no A confirmation duplicate or unsafe claim',()=>{
 for(const bad of [{mode:'A'},{delivery_id:order},{email:'guest@example.invalid,bad@example.invalid'},{email:'a@example.invalid\r\nBcc:x@example.invalid'},{arrival_date:'<script>'},{departure_date:'2027-04-09'},{lang:'xx'},{decision:'refunded'},{audience:'admin'},{attempt_id:'bad'}])assert.equal(renderStayNotice({...claim,...bad},id),null);
});
test('send once and exact attempt',async()=>{let calls=[],sends=0;const supabase={rpc:async(n,a)=>{calls.push([n,a]);return {data:n.includes('claim')?claim:true};}};const r=await deliverStayNotice({supabase,id,send:async m=>{sends++;assert.equal(m.to,claim.email);return true;}});assert.deepEqual(r,{ok:true,code:'sent'});assert.equal(sends,1);assert.deepEqual(calls[1][1],{p_delivery_id:id,p_attempt_id:attempt,p_sent:true});});
test('superseded and sent do not send',async()=>{for(const state of ['sent','superseded'])assert.deepEqual(await deliverStayNotice({supabase:{rpc:async()=>({data:{state}})},id,send:async()=>assert.fail()}),{ok:true,code:state});});
test('unavailable and uncertain do not send',async()=>{for(const state of ['review_required','recipient_unavailable'])assert.deepEqual(await deliverStayNotice({supabase:{rpc:async()=>({data:{state}})},id,send:async()=>assert.fail()}),{ok:false,code:state});});
test('SMTP uncertainty cannot cause fallback/retry in handler',async()=>{let sends=0;let state='claimed';const supabase={rpc:async(n,a)=>{if(n.includes('claim'))return {data:state==='claimed'?claim:{state}};assert.equal(a.p_sent,false);state='review_required';return {data:true};}};const run=()=>deliverStayNotice({supabase,id,send:async()=>{sends++;throw Error('uncertain');}});assert.equal((await run()).code,'review_required');assert.equal((await run()).code,'review_required');assert.equal(sends,1);});
test('malformed finish cannot report sent',async()=>{assert.equal((await deliverStayNotice({supabase:{rpc:async n=>({data:n.includes('claim')?claim:false})},id,send:async()=>true})).ok,false);});
test('paid pending guard fails closed',async()=>{for(const [data,expected] of [[true,'skip'],[false,'continue'],[null,'unavailable'],['true','unavailable']])assert.equal(await paidPendingNoticeDecision({rpc:async(n,a)=>{assert.equal(n,'hotel_v2_service_skip_paid_pending_notice_v1');assert.equal(a.p_fulfillment_id,id);return {data};}},id),expected);assert.equal(await paidPendingNoticeDecision({rpc:async()=>{throw Error()}},id),'unavailable');});

test('automatic B confirmation never asserts online payment was made',()=>{
 for(const lang of ['en','pl','he'])for(const audience of ['guest','partner']){
  const mail=renderStayNotice({...claim,lang,mode:'B',audience},id);
  assert.ok(mail);assert.doesNotMatch(mail.text,/after online payment|po płatności online|לאחר תשלום מקוון/);
 }
});


const feeClaim={...claim,mode:'A',decision:'payment_required',payment_amount_minor:2000,payment_expires_at:new Date(Date.now()+600000).toISOString(),checkout_url:'https://checkout.stripe.com/c/pay/cs_live_example#x&y'};
test('Mode A guest fee link and deadline in three languages',()=>{
 for(const lang of ['en','pl','he']){const mail=renderStayNotice({...feeClaim,lang},id);assert.ok(mail);assert.equal(mail.to,claim.email);assert.ok(mail.text.includes('https://cypruseye.com/achievements.html?section=reservations'));assert.ok(!mail.text.includes(feeClaim.checkout_url));assert.ok(mail.html.includes('https://cypruseye.com/achievements.html?section=reservations'));assert.ok(!mail.html.includes('checkout.stripe.com'));}
});
test('Mode A checkout rejects expired or unsafe claims',()=>{
 for(const bad of [{audience:'partner'},{mode:'C'},{payment_amount_minor:0},{payment_amount_minor:20.5},{payment_expires_at:'invalid'},{payment_expires_at:new Date(Date.now()-1000).toISOString()},{checkout_url:'https://checkout.stripe.com.evil.invalid/c/pay/x'},{checkout_url:'https://checkout.stripe.com/c/../pay/x'},{checkout_url:'https://checkout.stripe.com/c/pay/%ZZ'},{checkout_url:'https://checkout.stripe.com/c/pay/x"'}])assert.equal(renderStayNotice({...feeClaim,...bad},id),null);
});
test('Mode A paid confirmation requires explicit trusted marker',()=>{
 for(const lang of ['en','pl','he'])for(const audience of ['guest','partner']){const paid={...claim,lang,audience,mode:'A',mode_a_fee_confirmed:true};assert.ok(renderStayNotice(paid,id));assert.equal(renderStayNotice({...paid,mode_a_fee_confirmed:false},id),null);}
});

const editableFeeContent={"pl":{"subject":"Dokończ rezerwację w {{hotel_name}}","heading":"Partner zaakceptował Twoje zapytanie","intro":"Twój termin jest dostępny. Dokończ rezerwację, opłacając opłatę rezerwacyjną CyprusEye bezpiecznie przez Stripe.","cta":"Opłać rezerwację"},"en":{"subject":"Complete your booking at {{hotel_name}}","heading":"Your request has been accepted","intro":"Your requested dates are available. Complete your booking by securely paying the CyprusEye reservation fee through Stripe.","cta":"Pay reservation fee"},"he":{"subject":"השלמת ההזמנה ב-{{hotel_name}}","heading":"בקשת ההזמנה שלך אושרה","intro":"התאריכים שביקשת זמינים. יש להשלים את ההזמנה באמצעות תשלום מאובטח של דמי ההזמנה של CyprusEye דרך Stripe.","cta":"תשלום דמי הזמנה"}};
test('editable reservation fee notice preserves canonical amount, deadline, recipient and verified account CTA in all three languages',()=>{
 for(const lang of ['pl','en','he']){
  const content={...editableFeeContent,[lang]:{...editableFeeContent[lang],heading:'Edited {{hotel_name}}',intro:'Edited body',cta:'Edited CTA'}};
  const mail=renderHotelFeeTemplate({...feeClaim,lang},id,content);
  assert.ok(mail);assert.equal(mail.to,feeClaim.email);assert.match(mail.html,/CyprusEye/);
  assert.match(mail.html,/Edited 7 Kamares/);assert.match(mail.html,/Edited body/);assert.match(mail.html,/Edited CTA/);
  assert.ok(mail.html.includes(feeClaim.order_id));assert.ok(mail.html.includes(feeClaim.arrival_date));
  assert.ok(mail.html.includes('https://cypruseye.com/achievements.html?section=reservations'));assert.ok(!mail.html.includes('checkout.stripe.com'));assert.ok(mail.text.includes('https://cypruseye.com/achievements.html?section=reservations'));assert.ok(!mail.text.includes(feeClaim.checkout_url));
  assert.ok(mail.text.includes('20'));assert.ok(mail.html.includes(lang==='he'?'dir="rtl"':'dir="ltr"'));
 }
});
test('custom body cannot remove the canonical fee, expiry, reference or account CTA',()=>{
 const mail=renderHotelFeeTemplate(feeClaim,id,{en:{...editableFeeContent.en,html:'<p>Custom {{stay_dates}}</p>'}});
 assert.ok(mail);assert.match(mail.html,/Custom 2027-04-10/);assert.match(mail.html,/Payment deadline/);
 assert.ok(mail.html.includes('href="https://cypruseye.com/achievements.html?section=reservations"'));
 assert.ok(mail.html.includes(order));
 for(const bad of [{checkout_url:'https://evil.invalid'},{payment_expires_at:new Date(Date.now()-1000).toISOString()},{audience:'partner'},{mode:'C'}])assert.equal(renderHotelFeeTemplate({...feeClaim,...bad},id,editableFeeContent),null);
 assert.equal(renderHotelFeeTemplate(feeClaim,id,{en:{...editableFeeContent.en,subject:'bad\nBcc: other@example.invalid'}}),null);
 assert.equal(renderHotelFeeTemplate(feeClaim,id,{en:{...editableFeeContent.en,intro:'{{unknown}}'}}),null);
});
test('live published fee template is used once; disabled or broken catalog safely falls back',async()=>{
 const vid='40000000-0000-4000-8000-000000000001';
 for(const mode of ['published','disabled','draft','unavailable']){
  let sent,finishes=0,queries=[];
  const supabase={rpc:async(n,a)=>{if(n.includes('claim'))return {data:feeClaim};finishes++;assert.equal(a.p_sent,true);return {data:true};},from(table){
   queries.push(table);if(mode==='unavailable')throw Error('offline');
   const chain={select(){return chain;},eq(){return chain;},async maybeSingle(){return {data:table==='email_template_catalog'?{key:HOTEL_FEE_TEMPLATE_KEY,active_version_id:vid,production_enabled:mode!=='disabled'}:{id:vid,template_key:HOTEL_FEE_TEMPLATE_KEY,status:mode==='draft'?'draft':'published',content:{en:{...editableFeeContent.en,heading:'Edited heading'}}}};}};return chain;
  }};
  const result=await deliverStayNotice({supabase,id,send:async m=>{assert.equal(sent,undefined);sent=m;return true;}});
  assert.equal(result.code,'sent');assert.equal(finishes,1);assert.equal(sent.to,feeClaim.email);assert.ok(sent.text.includes('https://cypruseye.com/achievements.html?section=reservations'));assert.ok(!sent.text.includes(feeClaim.checkout_url));
  if(mode==='published')assert.match(sent.html,/Edited heading/);else assert.doesNotMatch(sent.html,/Edited heading/);
 }
});
test('confirmed or invalid notices never read the editable fee catalog',async()=>{
 for(const fixture of [claim,{...feeClaim,checkout_url:'https://evil.invalid'}]){
  let reads=0,sends=0;
  const supabase={rpc:async n=>({data:n.includes('claim')?fixture:true}),from(){reads++;throw Error('unexpected catalog read');}};
  await deliverStayNotice({supabase,id,send:async()=>{sends++;return true;}});
  assert.equal(reads,0);assert.equal(sends,fixture===claim?1:0);
 }
});


test('combined worker handles a queued reminder exactly once without exposing Stripe URL',async()=>{
 const calls=[];let sent=0;
 const supabase={rpc:async(n,args)=>{calls.push([n,args]);return {data:n.includes('claim')?feeClaim:true};},from(){throw Error('catalog unavailable');}};
 const r=await deliverStayNotice({supabase,id,combined:true,send:async m=>{sent++;assert.equal(m.to,feeClaim.email);assert.ok(m.text.includes('https://cypruseye.com/achievements.html?section=reservations'));assert.ok(!m.html.includes(feeClaim.checkout_url));return true;}});
 assert.deepEqual(r,{ok:true,code:'sent'});assert.equal(sent,1);
 assert.deepEqual(calls,[['hotel_v2_service_claim_stay_or_reminder_v2',{p_delivery_id:id}],['hotel_v2_service_finish_stay_or_reminder_v2',{p_delivery_id:id,p_attempt_id:attempt,p_sent:true}]]);
});
test('combined worker fails closed without falling back to original claim or sending',async()=>{
 let calls=0,sent=0;
 const r=await deliverStayNotice({supabase:{rpc:async n=>{calls++;assert.equal(n,'hotel_v2_service_claim_stay_or_reminder_v2');return {error:{message:'unavailable'}};}},id,combined:true,send:async()=>{sent++;return true;}});
 assert.equal(r.ok,false);assert.equal(calls,1);assert.equal(sent,0);
});
