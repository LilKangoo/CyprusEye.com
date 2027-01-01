import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
const ctx={URL,Date,console};ctx.globalThis=ctx;
vm.runInNewContext(readFileSync(new URL('../js/hotels-v2-paid-booking-v1.js',import.meta.url),'utf8'),ctx);
const api=ctx.HotelsV2PaidBookingV1;
const P=api.PILOT,R=api.RPC;
const ROOM='10000000-0000-4000-8000-000000000001',RATE='10000000-0000-4000-8000-000000000002',PLAN='10000000-0000-4000-8000-000000000003',ORDER='10000000-0000-4000-8000-000000000004';
const code='a'.repeat(64),context={hotel_id:P,can_submit:true,rooms:[{id:ROOM,max_occupancy:4}]};
const request={hotel_id:P,arrival_date:'2027-10-10',departure_date:'2027-10-12',adults:2,child_ages:[],room_type_id:ROOM,selected_extra_ids:[]};
const customer={name:'Synthetic Guest',email:'guest@example.invalid',phone:'+35722000000',lang:'pl'};
const plain=v=>JSON.parse(JSON.stringify(v));
function quote(mode='B',overrides={}){return {contract_version:'hotels_public_booking_114494_v1',hotel_id:P,arrival_date:request.arrival_date,departure_date:request.departure_date,adults:2,child_ages:[],allocation:[{room_type_id:ROOM,room_rate_id:RATE,rate_plan_id:PLAN,units:1,allocated_guests:2,pricing_guests:2,room_version:1,rate_version:1,stay_total:200,nightly_breakdown:[]}],mode,calendar_ready:mode!=='A',available:true,currency:'EUR',base_total:200,extras_total:0,extras:[],gross:200,due_now:mode==='A'?0:mode==='B'?20:200,due_to_partner:mode==='C'?0:180,...overrides};}
function receipt(mode,q,overrides={}){return {order_id:ORDER,mode,status:mode==='A'?'request_pending':'payment_pending',payment_required:mode!=='A',hold_expires_at:mode==='A'?null:new Date(Date.now()+60_000).toISOString(),checkout_url:null,quote:q,...overrides};}
function fixture(mode='B',patch={}){
 const calls=[];let q=quote(mode,mode==='B'?{due_now:0,due_to_partner:200}:{});const expected=mode==='A'?'request':mode==='B'?'auto':'paid';
 const client={rpc:async(name,args)=>{calls.push({name,args:plain(args)});
  if(patch.respond){const result=await patch.respond(name,args,q);if(result!==undefined)return result;}
  if(name===R.capability)return {data:{contract_version:'hotels_v2_paid_capability_v1',hotel_id:P,enabled:true}};
  if(name===R.options)return {data:{contract_version:'hotels_v2_paid_options_v1',quote:q,route:expected,can_submit:true}};
  if(name===(mode==='A'?R.quoteA:mode==='B'?R.quoteAuto:R.quotePaid))return {data:{quote_id:ORDER,lookup_token:code,quote:q}};
  if(name===(mode==='A'?R.beginA:mode==='B'?R.beginAuto:R.beginPaid)||name===R.status)return {data:receipt(mode,q,mode==='B'?{status:'confirmed',payment_required:false,hold_expires_at:null}:{})};
  throw Error('unexpected RPC '+name);
 }};
 return {calls,client,session:api.createSession(client,patch.context||context),q};
}
for(const mode of ['A','B','C'])test('server-routed '+mode+' keeps the exact quote, scope and one booking write',async()=>{
 const f=fixture(mode);assert.equal(await api.capability(f.client),true);const preview=await f.session.preview(request);assert.equal(preview.canSubmit,true);assert.equal(preview.quote.mode,mode);assert.equal(preview.quote.due_now,mode==='C'?200:0);
 const res=await f.session.submit(request,customer);assert.equal(res.uncertain,false);assert.equal(res.result.status,mode==='A'?'request_pending':mode==='B'?'confirmed':'payment_pending');assert.deepEqual(plain(f.session.privateReceipt()),{reference:ORDER,code});
 await assert.rejects(f.session.submit(request,customer),/REVIEW_REQUIRED/);
 assert.deepEqual(f.calls.map(x=>x.name),[R.capability,R.options,mode==='A'?R.quoteA:mode==='B'?R.quoteAuto:R.quotePaid,mode==='A'?R.beginA:mode==='B'?R.beginAuto:R.beginPaid]);
});
test('closed/unavailable route is read-only and cannot issue a quote',async()=>{
 const f=fixture('B',{respond:(name,args,q)=>name===R.options?{data:{contract_version:'hotels_v2_paid_options_v1',quote:{...q,available:false},route:null,can_submit:false}}:undefined});
 assert.equal((await f.session.preview(request)).canSubmit,false);await assert.rejects(f.session.submit(request,customer));assert.deepEqual(f.calls.map(x=>x.name),[R.options]);
});
test('route mismatch or locally disabled A capability cannot send a write',async()=>{
 for(const f of [fixture('B',{respond:(n,a,q)=>n===R.options?{data:{contract_version:'hotels_v2_paid_options_v1',quote:q,route:'request',can_submit:true}}:undefined}),fixture('A',{context:{...context,can_submit:false}})]){
 await assert.rejects(f.session.preview(request),/ROUTE_SCOPE/);await assert.rejects(f.session.submit(request,customer));assert.deepEqual(f.calls.map(x=>x.name),[R.options]);}
});
test('B/C wrong amounts, stale calendar and foreign/extra fields fail closed',()=>{
 for(const q of [quote('B',{due_now:21}),quote('C',{due_to_partner:1}),quote('B',{calendar_ready:false}),quote('B',{hotel_id:ORDER}),quote('B',{account_id:'acct_Forbidden'}),quote('B',{gross:200.001}),quote('B',{allocation:[{...quote('B').allocation[0],allocated_guests:3}]})])assert.throws(()=>api.validateQuote(q,request,context));
});
test('any changed issued quote stops before begin',async()=>{
 const f=fixture('B',{respond:(n,a,q)=>n===R.quoteAuto?{data:{quote_id:ORDER,lookup_token:code,quote:{...q,due_now:21,due_to_partner:179}}}:undefined});await f.session.preview(request);await assert.rejects(f.session.submit(request,customer),/QUOTE_CHANGED/);assert.deepEqual(f.calls.map(x=>x.name),[R.options,R.quoteAuto]);assert.equal(f.session.isFinalized(),false);
});
test('stale preview cannot resurrect submit',async()=>{
 let resolve;const f=fixture('C',{respond:(n,a,q)=>n===R.options?new Promise(r=>resolve=()=>r({data:{contract_version:'hotels_v2_paid_options_v1',quote:q,route:'paid',can_submit:true}})):undefined});const p=f.session.preview(request);await Promise.resolve();f.session.invalidate();resolve();await assert.rejects(p,/PREVIEW_SUPERSEDED/);await assert.rejects(f.session.submit(request,customer));
});
test('lost begin response performs exactly one read and never retries a write',async()=>{
 const f=fixture('C',{respond:(n)=>{if(n===R.beginPaid||n===R.status)throw Error('offline');}});await f.session.preview(request);const r=await f.session.submit(request,customer);assert.equal(r.uncertain,true);assert.equal(f.session.isFinalized(),true);assert.equal(f.session.privateReceipt().reference,ORDER);await assert.rejects(f.session.submit(request,customer));assert.deepEqual(f.calls.map(x=>x.name),[R.options,R.quotePaid,R.beginPaid,R.status]);
});
test('lost begin response can resolve from original status without replay',async()=>{
 const f=fixture('B',{respond:n=>{if(n===R.beginAuto)throw Error('timeout');}});await f.session.preview(request);const r=await f.session.submit(request,customer);assert.equal(r.uncertain,false);assert.equal(r.result.orderId,ORDER);assert.deepEqual(f.calls.map(x=>x.name),[R.options,R.quoteAuto,R.beginAuto,R.status]);
});
test('only live Stripe Checkout URLs and payment_pending receipts are accepted',()=>{
 const future=new Date(Date.now()+60000).toISOString(),past=new Date(Date.now()-60000).toISOString(),url='https://checkout.stripe.com/c/pay/cs_Synthetic';
 assert.equal(api.checkoutLink(url,future),url);
 const opaque='https://checkout.stripe.com/other/opaque#p:abc!';assert.equal(api.checkoutLink(opaque,future),opaque);
 for(const bad of ['https://checkout.stripe.com.evil.invalid/c/pay/cs_X','https://checkout.stripe.com@evil.invalid/c/pay/cs_X','javascript:alert(1)','https://checkout.stripe.com/'])assert.equal(api.checkoutLink(bad,future),null);
 assert.equal(api.checkoutLink(url,past),null);assert.equal(api.validateStatus(receipt('B',quote('B'),{checkout_url:url,hold_expires_at:future}),ORDER).checkoutUrl,url);
 assert.throws(()=>api.validateStatus(receipt('B',quote('B'),{checkout_url:url,hold_expires_at:past}),ORDER));assert.throws(()=>api.validateStatus(receipt('B',quote('B'),{status:'confirmed',checkout_url:url}),ORDER));
});
test('prior receipt validates exact order, mode, property and terminal states, no write',async()=>{
 const f=fixture('C',{respond:(n,a,q)=>n===R.status?{data:receipt('C',q,{status:'compensation_required'})}:undefined});assert.equal((await api.lookup(f.client,ORDER,code)).status,'compensation_required');await assert.rejects(api.lookup(f.client,ORDER,'bad'));assert.deepEqual(f.calls.map(x=>x.name),[R.status]);assert.throws(()=>api.validateStatus(receipt('B',quote('B'),{order_id:ROOM}),ORDER));
});

test('a calendar fee uses the paid quote and begin calls exactly once, never auto-confirms',async()=>{
 const q=quote('B');
 const f=fixture('B',{respond:n=>{
  if(n===R.options)return {data:{contract_version:'hotels_v2_paid_options_v1',quote:q,route:'paid',can_submit:true}};
  if(n===R.quotePaid)return {data:{quote_id:ORDER,lookup_token:code,quote:q}};
  if(n===R.beginPaid)return {data:receipt('B',q)};
 }});
 assert.equal((await f.session.preview(request)).route,'paid');
 const booking=await f.session.submit(request,customer);
 assert.equal(booking.result.status,'payment_pending');
 await assert.rejects(f.session.submit(request,customer));
 assert.deepEqual(f.calls.map(x=>x.name),[R.options,R.quotePaid,R.beginPaid]);
});
test('a paid fee may never go through free auto-confirmation and zero fee may never start checkout',async()=>{
 for(const [route,q] of [['auto',quote('B')],['paid',quote('B',{due_now:0,due_to_partner:200})]]){
 const f=fixture('B',{respond:n=>n===R.options?{data:{contract_version:'hotels_v2_paid_options_v1',quote:q,route,can_submit:true}}:undefined});
 await assert.rejects(f.session.preview(request),/ROUTE_SCOPE/);await assert.rejects(f.session.submit(request,customer));assert.deepEqual(f.calls.map(x=>x.name),[R.options]);
 }
 assert.equal(api.validateStatus(receipt('B',quote('B')),ORDER).status,'payment_pending');
 assert.throws(()=>api.validateStatus(receipt('B',quote('B',{due_now:0,due_to_partner:200}),{status:'confirmed',payment_required:false,checkout_url:'https://checkout.stripe.com/c/pay/cs_Synthetic'}),ORDER));
});

test('native A acceptance changes only online due, preserves the pinned request and validates terminal states',async()=>{
 const q=quote('A'),pinned=api.validateQuote(q,request,context),fee={...q,due_now:20};
 const url='https://checkout.stripe.com/c/pay/cs_Synthetic',future=new Date(Date.now()+60000).toISOString();
 const accepted=receipt('A',fee,{status:'payment_pending',payment_required:true,checkout_url:url,hold_expires_at:future});
 assert.equal(api.validateStatus(accepted,ORDER,pinned).checkoutUrl,url);
 for(const status of ['confirmed','payment_failed','expired','compensation_required','compensated','cancelled']){
  assert.equal(api.validateStatus({...accepted,status,checkout_url:null},ORDER,pinned).status,status);
 }
 for(const bad of [{...accepted,status:'request_pending'},{...accepted,quote:{...fee,due_now:19,due_to_partner:181}},{...accepted,quote:{...fee,gross:201,due_to_partner:181}},{...accepted,quote:{...fee,arrival_date:'2027-10-09'}},{...accepted,status:'confirmed'}])assert.throws(()=>api.validateStatus(bad,ORDER,pinned));
 const f=fixture('A',{respond:n=>n===R.status?{data:accepted}:undefined});
 await f.session.preview(request);await f.session.submit(request,customer);
 assert.equal((await f.session.status()).status,'payment_pending');
 assert.equal(f.calls.filter(c=>c.name===R.beginA).length,1);
});
test('existing coupon-backed Mode A receipts remain readable in mixed booking lookup',()=>{
 const q=quote('A',{coupon_code:'SAVE',pre_discount_total:200,discount_amount:30,gross:170,due_to_partner:150});
 const accepted=receipt('A',{...q,due_now:20},{status:'confirmed',payment_required:true});
 assert.equal(api.validateStatus(accepted,ORDER).quote.gross,170);
 for(const bad of [{...accepted,quote:{...accepted.quote,discount_amount:31}},{...accepted,quote:{...accepted.quote,coupon_code:null}},{...accepted,quote:{...accepted.quote,unknown:true}}])assert.throws(()=>api.validateStatus(bad,ORDER));
});

test('mixed Mode A preserves coupon, canonical referral and source without changing the amount',async()=>{
 const q=quote('A',{coupon_code:'SAVE',pre_discount_total:200,discount_amount:30,gross:170,due_to_partner:150});
 const req={...request,coupon_code:'SAVE',coupon_email:customer.email};
 const f=fixture('A',{context:{...context,booking_codes_version:'hotels_v2_mode_a_codes_v1'},respond:(n)=>{
  if(n===R.options)return {data:{contract_version:'hotels_v2_paid_options_v1',quote:q,route:'request',can_submit:true}};
  if(n==='validate_referral_code_public')return {data:{ok:true,referral_code:'CANONICAL'}};
  if(n===R.quoteA)return {data:{quote_id:ORDER,lookup_token:code,quote:q}};
  if(n===R.beginA)return {data:receipt('A',q)};
 }});
 assert.equal((await f.session.preview(req)).quote.gross,170);
 const c={...customer,referral_code:'manual_code',referral_source:'manual'};
 await assert.rejects(f.session.submit(req,{...c,email:'other@example.invalid'}),/COUPON_SCOPE/);
 const result=await f.session.submit(req,c);
 assert.equal(result.result.quote.gross,170);
 assert.deepEqual(f.calls.map(x=>x.name),[R.options,'validate_referral_code_public',R.quoteA,R.beginA]);
 assert.deepEqual(f.calls.at(-1).args.p_customer,{...customer,referral_code:'CANONICAL',referral_source:'manual'});
});
test('referral not supported in B/C or disabled codes never creates a quote',async()=>{
 for(const mode of ['B','C','A']){
  const f=fixture(mode,{context:{...context,booking_codes_version:mode==='A'?undefined:'hotels_v2_mode_a_codes_v1'}});
  await f.session.preview(request);
  await assert.rejects(f.session.submit(request,{...customer,referral_code:'SAVE',referral_source:'url'}),/INVALID_REFERRAL/);
  assert.deepEqual(f.calls.map(x=>x.name),[R.options]);
 }
});
test('invalid referral preflight cannot issue or begin a booking',async()=>{
 const f=fixture('A',{context:{...context,booking_codes_version:'hotels_v2_mode_a_codes_v1'},respond:n=>n==='validate_referral_code_public'?{data:{ok:false}}:undefined});
 await f.session.preview(request);
 await assert.rejects(f.session.submit(request,{...customer,referral_code:'SAVE',referral_source:'stored'}),/INVALID_REFERRAL/);
 assert.deepEqual(f.calls.map(x=>x.name),[R.options,'validate_referral_code_public']);
 assert.equal(f.session.isFinalized(),false);
});

test('phone is normalized for the booking only, without modifying quotes, lookup or referral codes',async()=>{
 const contact={};contact.globalThis=contact;
 vm.runInNewContext(readFileSync(new URL('../js/hotels-v2-public-request-114497.js',import.meta.url),'utf8'),contact);
 const A=contact.HotelsV2PublicRequest114497;
 assert.equal(A.phoneValue(' +357 (22) 000-000 '),customer.phone);
 assert.equal(A.phoneValue('22 000 000'),'22000000');
 for(const s of ['','000000000','123456','++12345678','1234567890123456','357 abc 00000000',null])assert.equal(A.phoneValue(s),'');
 for(const mode of ['A','B','C']){
  const f=fixture(mode);await f.session.preview(request);
  for(const phone of ['','+abcd','12','1234567890123456',undefined])await assert.rejects(f.session.submit(request,{...customer,phone}),/INVALID_PHONE/);
  assert.equal(f.calls.length,1);
  await f.session.submit(request,customer);
  assert.deepEqual(f.calls.at(-1).args.p_customer,customer);
  await f.session.status();
  assert.equal(f.calls.filter(c=>JSON.stringify(c.args).includes(customer.phone)).length,1);
 }
});
