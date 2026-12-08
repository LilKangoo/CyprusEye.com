import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderStayNotice,deliverStayNotice,paidPendingNoticeDecision} from '../../supabase/functions/send-admin-notification/stay-notice-v1.mjs';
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
 for(const lang of ['en','pl','he']){const mail=renderStayNotice({...feeClaim,lang},id);assert.ok(mail);assert.equal(mail.to,claim.email);assert.ok(mail.text.includes(feeClaim.checkout_url));assert.ok(mail.html.includes('#x&amp;y'));}
});
test('Mode A checkout rejects expired or unsafe claims',()=>{
 for(const bad of [{audience:'partner'},{mode:'C'},{payment_amount_minor:0},{payment_amount_minor:20.5},{payment_expires_at:'invalid'},{payment_expires_at:new Date(Date.now()-1000).toISOString()},{checkout_url:'https://checkout.stripe.com.evil.invalid/c/pay/x'},{checkout_url:'https://checkout.stripe.com/c/../pay/x'},{checkout_url:'https://checkout.stripe.com/c/pay/%ZZ'},{checkout_url:'https://checkout.stripe.com/c/pay/x"'}])assert.equal(renderStayNotice({...feeClaim,...bad},id),null);
});
test('Mode A paid confirmation requires explicit trusted marker',()=>{
 for(const lang of ['en','pl','he'])for(const audience of ['guest','partner']){const paid={...claim,lang,audience,mode:'A',mode_a_fee_confirmed:true};assert.ok(renderStayNotice(paid,id));assert.equal(renderStayNotice({...paid,mode_a_fee_confirmed:false},id),null);}
});
