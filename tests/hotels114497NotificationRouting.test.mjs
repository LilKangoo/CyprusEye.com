import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import fs from 'node:fs';
import ts from 'typescript';

// Execute only the checked-in address/subject selectors. No Deno entrypoint,
// transport, credentials or database client is loaded into this context.
const path='supabase/functions/send-admin-notification/index.ts';
const src=ts.createSourceFile(path,fs.readFileSync(path,'utf8'),ts.ScriptTarget.Latest,true);
const names=['resolveCustomerRecipients','getPartnerNotificationEmails','getField','parseRecipients','valueToString','buildCustomerReceivedSubject'];
const declarations=src.statements.filter(s=>ts.isFunctionDeclaration(s)&&names.includes(s.name?.text));
assert.equal(declarations.length,names.length);
const ctx=vm.createContext({});
vm.runInContext(ts.transpileModule(declarations.map(s=>s.getText(src)).join('\n'),{
  compilerOptions:{target:ts.ScriptTarget.ES2020}
}).outputText,ctx);

test('hotel receipt selector takes only the test customer; receipt is not a confirmation of stay',()=>{
  const record={customer_email:'  Guest@Example.Invalid ',email:'wrong@example.invalid',hotel_name:'Fixture'};
  assert.deepEqual([...ctx.resolveCustomerRecipients('hotels',record)],['guest@example.invalid']);
  assert.deepEqual([...ctx.resolveCustomerRecipients('hotels',{email:'wrong@example.invalid'})],[]);
  assert.equal(ctx.buildCustomerReceivedSubject({category:'hotels',recordId:'test-ref',record}),
    '[HOTELS] We received your request — Fixture — #test-ref');
});

test('partner notification selector uses the exact partner id and the preferred test mailbox',async()=>{
  const calls=[];
  const sb={from(table){calls.push(table);return {select(cols){calls.push(cols);return {
    eq(key,v){calls.push([key,v]);return {async maybeSingle(){return {data:{
      notification_email:'desk@example.invalid',email:'unused@example.invalid'}};}};}
  };}};}};
  assert.deepEqual([...(await ctx.getPartnerNotificationEmails(sb,'test-partner'))],['desk@example.invalid']);
  assert.deepEqual(calls,['partners','notification_email, email',['id','test-partner']]);
});


// The exact decision sender orchestration runs against fake RPC and fake transport.
// Never load the Edge entrypoint or contact a mail service.
const decisionDeclarations=src.statements.filter(s=>ts.isFunctionDeclaration(s)&&
  ['renderHotelRequestDecision','deliverHotelRequestDecision'].includes(s.name?.text));
assert.equal(decisionDeclarations.length,2);
const dc=vm.createContext({});
vm.runInContext(ts.transpileModule(decisionDeclarations.map(s=>s.getText(src)).join('\n'),{
  compilerOptions:{target:ts.ScriptTarget.ES2020}
}).outputText,dc);
const ORDER='33333333-3333-4333-8333-333333333333';
const ATTEMPT='44444444-4444-4444-8444-444444444444';
const claim={state:'claimed',order_id:ORDER,attempt_id:ATTEMPT,decision:'declined',email:'guest@example.invalid',
 lang:'pl',arrival_date:'2027-04-10',departure_date:'2027-04-12'};

test('decision mail uses canonical single guest, exact reference and localized outcome',()=>{
 const mail=dc.renderHotelRequestDecision(claim,ORDER);
 assert.equal(mail.to,'guest@example.invalid');
 assert.match(mail.subject,/odrzucone/);
 assert.match(mail.text,new RegExp(ORDER));
 assert.match(mail.text,/Nie pobrano płatności online/);
 assert.match(dc.renderHotelRequestDecision({...claim,decision:'confirmed',lang:'he'},ORDER).html,/dir="rtl"/);
 for(const change of [{email:'guest@example.invalid,other@example.invalid'},{email:'guest@example.invalid\nBcc: other@example.invalid'},
   {order_id:ATTEMPT},{decision:'payment_pending'},{arrival_date:'<script>'},{lang:'xx'},{attempt_id:null}])
   assert.equal(dc.renderHotelRequestDecision({...claim,...change},ORDER),null);
});

test('one claim results in one send and finish; sent replay is a no-op',async()=>{
 let state='queued',sends=0,finishes=0;
 const sb={rpc:async(name,args)=>{
   if(name.includes('_claim_')){
     assert.equal(args.p_order_id,ORDER);
     if(state==='sent')return {data:{state:'sent'}};
     if(state!=='queued')return {data:{state:'review_required'}};
     state='sending';return {data:claim};
   }
   assert.equal(args.p_attempt_id,ATTEMPT);assert.equal(args.p_sent,true);
   finishes++;state='sent';return {data:true};
 }};
 const send=async mail=>{sends++;assert.equal(mail.to,claim.email);return true;};
 assert.equal((await dc.deliverHotelRequestDecision({supabase:sb,orderId:ORDER,send})).code,'sent');
 assert.equal((await dc.deliverHotelRequestDecision({supabase:sb,orderId:ORDER,send})).code,'already_sent');
 assert.equal(sends,1);assert.equal(finishes,1);
});

test('ambiguous delivery cannot trigger a second send or a success response',async()=>{
 let claimed=false,sends=0,finishArgs;
 const sb={rpc:async(name,args)=>{
   if(name.includes('_claim_')){if(claimed)return {data:{state:'review_required'}};claimed=true;return {data:claim};}
   finishArgs=args;return {data:true};
 }};
 const send=async()=>{sends++;throw Error('timeout after possible delivery');};
 assert.equal((await dc.deliverHotelRequestDecision({supabase:sb,orderId:ORDER,send})).ok,false);
 assert.equal(finishArgs.p_sent,false);
 assert.equal((await dc.deliverHotelRequestDecision({supabase:sb,orderId:ORDER,send})).code,'review_required');
 assert.equal(sends,1);
});

test('failed or inconsistent claim never invokes transport',async()=>{
 let sends=0;
 for(const response of [{error:{code:'42501'}},{data:{...claim,email:'bad,second@example.invalid'}},{data:{...claim,order_id:ATTEMPT}}]){
  const result=await dc.deliverHotelRequestDecision({supabase:{rpc:async()=>response},orderId:ORDER,send:async()=>{sends++;return true;}});
  assert.equal(result.ok,false);
 }
 assert.equal(sends,0);
});
