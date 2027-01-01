import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {QUEUE,runScheduledJob} from '../supabase/functions/hotels-v2-payment-worker-live/runtime.mjs';
const id='10000000-0000-4000-8000-000000000001',sid='cs_live_Example';
const code=readFileSync(new URL('../supabase/functions/hotels-stay-checkout/index.ts',import.meta.url),'utf8');
const env={SUPABASE_URL:'https://daoohnbnnowmmcizgvrq.supabase.co',SUPABASE_ANON_KEY:'sb_publishable_stub',SUPABASE_SERVICE_ROLE_KEY:'sb_secret_stub',HOTELS_LIVE_STRIPE_KEY:'rk_live_stub'};
const session={object:'checkout.session',metadata:{cypruseye_contract:'hotels-114494',order_id:id},client_reference_id:id,id:sid,mode:'payment',livemode:true,amount_total:2000,currency:'eur',status:'open',payment_status:'unpaid',ui_mode:'elements',client_secret:sid+'_secret_mock'};
for(const mode of ['B','C']){
 test('Web checkout '+mode+' registers only the identifier',async()=>{
   const job={kind:'checkout',order_status:'payment_pending',order_id:id,job_id:id,lease_id:id,mode,currency:'eur',payment_id:null,transfer_id:null,session_id:null,attempts:1,amount_minor:2000,order_created_at:new Date().toISOString(),hold_expires_at:new Date(Date.now()+895000).toISOString(),destination_account:mode==='B'?null:'acct_example',partner_amount_minor:mode==='B'?0:1800,idempotency_key:'hotels-114494:'+id+':checkout',elements:true,web_email:'example@example.invalid'};
   const calls=[];
   const res=await runScheduledJob({service:{rpc:async(k,p)=>{calls.push(k);if(k===QUEUE.claim)return {data:job};
    assert.equal(k,QUEUE.recover);assert.equal(p.p_session,sid);assert.ok(!JSON.stringify(p).includes('secret'));return {data:true}}},
    stripe:{assertLive:async()=>true,verifyRecipient:async()=>true,checkout:{sessions:{create:async p=>{
     assert.equal(p.ui_mode,'elements');assert.equal(p.customer_email,job.web_email);assert.equal(p.success_url,undefined);assert.equal(p.cancel_url,undefined);
     assert.equal(p.payment_intent_data.transfer_data?.amount||0,job.partner_amount_minor);return session}}}},
    config:{liveOnly:true,returnUrl:'https://cypruseye.com/hotel.html?slug=7-ukow',paymentMethodConfiguration:'pmc_test'}});
   assert.deepEqual(calls,[QUEUE.claim,QUEUE.recover]);assert.equal(res.state,'finished');
 });
}
for(const variant of ['open','cancel','admin','missing','amount','paid','late','actor','proof','origin','foreign','admin-open']){
 test('Checkout endpoint: '+variant,async()=>{
  let handler;const calls=[];const admin=['admin','actor','admin-open'].includes(variant);
  const api=async(url,o)=>{
    calls.push(url.split('/').pop());const response=data=>Response.json(data);
    if(url.endsWith('ce_hotel_checkout_target')){
     assert.equal(o.headers.get('apikey'),env.SUPABASE_ANON_KEY);
     if(variant==='missing')return new Response('',{status:403});
     return response({order_id:id,session:sid,actor:admin&&variant!=='actor'?id:null,amount:2000,embedded:!admin});
    }
    if(url.endsWith(sid))return response({...session,...(variant==='paid'?{payment_status:'paid'}:variant==='amount'?{amount_total:1}:variant==='foreign'?{client_reference_id:'other'}:{})});
    if(url.endsWith('/expire'))return response({...session,status:variant==='late'?'complete':'expired'});
    if(url.endsWith('ce_close_unpaid_stay')){
      assert.equal(o.headers.get('apikey'),env.SUPABASE_SERVICE_ROLE_KEY);
      assert.equal(JSON.parse(o.body).p_admin,admin?id:null);return response(true);
    }
    throw Error('unexpected network');
  };
  Function('Deno','fetch',ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText)({env:{get:k=>env[k]},serve:fn=>handler=fn},api);
  const action=['open','admin-open'].includes(variant)?'open':'cancel';
  const req=new Request('https://example.invalid',{method:'POST',headers:{origin:variant==='origin'?'https://other.invalid':'https://cypruseye.com',authorization:'Bearer test','content-type':'application/json'},body:JSON.stringify({order_id:id,token:admin?null:variant==='proof'?'x':'a'.repeat(64),action})});
  const result=await handler(req);
  assert.equal(result.ok,['open','cancel','admin'].includes(variant));
  assert.equal(calls.includes('ce_close_unpaid_stay'),['cancel','admin'].includes(variant));
  assert.equal(calls.includes('expire'),['cancel','admin','late'].includes(variant));
  assert.equal((await result.text()).includes('secret_mock'),variant==='open');
 });
}
