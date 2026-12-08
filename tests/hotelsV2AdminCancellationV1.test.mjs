import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const repository=readFileSync('admin/hotels-v2-workspace-repository.js','utf8');
const ui=readFileSync('admin/hotels-v2-workspace.js','utf8');
const take=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i);return s.slice(i,j);};
const repoFunctions=take(repository,'  function validateCancellationV1(', '  // Read only: the existing server function');
const uiFunctions=take(ui,'  function cancellationCopyV1(', '  // Admin-only, read-only reconciliation inbox.');
const ctx=vm.createContext({});vm.runInContext(repoFunctions+'\n'+uiFunctions,ctx);
const pilot='9b6d99a0-923a-4fbc-be54-c066e856e6ca';
const order='10000000-0000-4000-8000-000000000001',booking='10000000-0000-4000-8000-000000000002',foreign='10000000-0000-4000-8000-000000000003';
const pin='a'.repeat(64),plain=v=>JSON.parse(JSON.stringify(v));
const row={contract_version:'hotel_cancel_v1',hotel_id:pilot,order_id:order,booking_id:booking,mode:'C',status:'confirmed',arrival_date:'2027-07-10',departure_date:'2027-07-12',gross:400,original_online_due:400,currency:'EUR',can_cancel:true,fingerprint:pin,blockers:[],allocations:2,room_nights:4,finance_status:'review_required',contact_status:'review_required'};
const receipt={...row,status:'cancelled',can_cancel:false,fingerprint:null,reason:'customer_request',cancelled_at:'2026-12-05T05:30:00Z'};
test('review validates reference, property, mode and financial state, discards private data',()=>{
 for(const id of [order,booking])assert.equal(ctx.validateCancellationV1({...row,customer_email:'guest@example.invalid'},id).customer_email,undefined);
 for(const change of [{hotel_id:foreign},{mode:'D'},{status:'pending'},{gross:1.123},{original_online_due:401},{finance_status:'refunded'},{contact_status:'sent'},{arrival_date:'2027-02-31'},{can_cancel:true,blockers:['gate_off']},{fingerprint:null},{room_nights:0},{allocations:0},{status:'payment_pending'}])assert.throws(()=>ctx.validateCancellationV1({...row,...change},order));
 assert.throws(()=>ctx.validateCancellationV1(row,foreign));
});
test('paid Mode A cancellation preserves the actual platform reservation fee',()=>{
 const fee={...row,mode:'A',original_online_due:20};
 assert.equal(ctx.validateCancellationV1(fee,order).original_online_due,20);
 assert.equal(ctx.validateCancellationV1({...receipt,mode:'A',original_online_due:20},order).original_online_due,20);
 assert.equal(ctx.validateCancellationV1({...fee,original_online_due:0},order).original_online_due,0);
 assert.throws(()=>ctx.validateCancellationV1({...fee,original_online_due:401},order));
});
test('disabled and blocked reviews remain read-only; cancelled receipt does not imply refund',()=>{
 assert.equal(ctx.validateCancellationV1({...row,can_cancel:false,blockers:['gate_off']},order).can_cancel,false);
 assert.equal(ctx.validateCancellationV1(receipt,order).status,'cancelled');
 for(const c of [{can_cancel:true},{reason:'other'},{fingerprint:pin},{cancelled_at:'invalid'},{finance_status:'refunded'}])assert.throws(()=>ctx.validateCancellationV1({...receipt,...c},order));
});
test('preview makes only the exact authorized read RPC',async()=>{
 let calls=0;ctx.runRpc=async(n,a)=>{calls++;assert.equal(n,'hotel_v2_admin_preview_cancellation_v1');assert.deepEqual(plain(a),{p_reference:booking});return row;};
 assert.equal((await ctx.previewCancellationV1(booking)).order_id,order);await assert.rejects(()=>ctx.previewCancellationV1('invalid'));assert.equal(calls,1);
});
test('apply sends the reviewed order and exact hash once, never monetary parameters',async()=>{
 let calls=0;ctx.runRpc=async(n,a)=>{calls++;assert.equal(n,'hotel_v2_admin_cancel_confirmed_v1');assert.deepEqual(plain(a),{p_order_id:order,p_fingerprint:pin,p_reason:'customer_request',p_reviewed:true});return receipt;};
 const review=ctx.validateCancellationV1(row,order);assert.equal((await ctx.cancelConfirmedV1(review,'customer_request',true)).status,'cancelled');
 for(const [r,reason,yes] of [[review,'customer_request',false],[{...review,can_cancel:false},'customer_request',true],[review,'refund',true]])await assert.rejects(()=>ctx.cancelConfirmedV1(r,reason,yes));assert.equal(calls,1);
});
test('wrong receipt identity, amount, dates, reason or release count rejects without replay',async()=>{
 const review=ctx.validateCancellationV1(row,order);let calls=0;
 for(const change of [{booking_id:foreign},{gross:401},{departure_date:'2027-07-13'},{reason:'property_request'},{room_nights:3}]){ctx.runRpc=async()=>{calls++;return {...receipt,...change};};await assert.rejects(()=>ctx.cancelConfirmedV1(review,'customer_request',true));}assert.equal(calls,5);
});
test('all three languages have full labels and explicitly separate refunds',()=>{
 const keys=Object.keys(ctx.cancellationCopyV1('en'));for(const lang of ['pl','he'])assert.deepEqual(Object.keys(ctx.cancellationCopyV1(lang)),keys);
 ctx.pricingUiLanguage=()=> 'en';ctx.escapeHtml=String;assert.match(ctx.cancellationCardV1(),/not the payment/);ctx.pricingUiLanguage=()=> 'he';assert.match(ctx.cancellationCardV1(),/dir="rtl"/);
});
function fixture(){
 const nodes=Object.fromEntries(['ref','preview','feedback','summary','controls','reason','reviewed','apply'].map(k=>[k,{hidden:false,disabled:false,checked:false,value:'',textContent:'',handlers:{},addEventListener(e,fn){this.handlers[e]=fn;}}]));
 nodes.ref.value=order;nodes.reason.value='customer_request';nodes.apply.disabled=true;
 const card={isConnected:true,querySelector(s){return nodes[s.slice('[data-cancel-v1-'.length,-1)];}};
 ctx.state={activeTab:'bookings',workspace:{property:{id:pilot}}};ctx.pricingUiLanguage=()=> 'en';ctx.escapeHtml=String;ctx.root={confirm:()=>true};
 const direct={dataset:{reviewBookingCancellation:booking},handlers:{},addEventListener(e,fn){this.handlers[e]=fn;}};
 ctx.Core={normalizeUuid:v=>typeof v==='string'&&/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v)?v:null};
 ctx.state.presentation={bookings:[{booking_id:booking,reference:order,status:'confirmed'}]};
 nodes.preview.focus=()=>{};nodes.preview.click=()=>{nodes.preview.pending=nodes.preview.handlers.click();};
 const panel={insertAdjacentHTML(){},querySelector:()=>card,querySelectorAll:s=>{assert.equal(s,'[data-review-booking-cancellation]');return [direct];}};return {nodes,card,panel,direct};
}
test('Admin must review, choose reason, acknowledge and confirm; one mutation',async()=>{
 const {nodes,panel}=fixture();let calls=0;ctx.Repository={previewCancellationV1:async()=>ctx.validateCancellationV1(row,order),cancelConfirmedV1:async()=>{calls++;return ctx.validateCancellationV1(receipt,order);}};
 ctx.bindCancellationV1(panel);await nodes.apply.handlers.click();assert.equal(calls,0);await nodes.preview.handlers.click();assert.equal(nodes.apply.disabled,true);nodes.reviewed.checked=true;nodes.reviewed.handlers.change();assert.equal(nodes.apply.disabled,false);
 nodes.reason.handlers.change();assert.equal(nodes.apply.disabled,true);nodes.reviewed.checked=true;nodes.reviewed.handlers.change();ctx.root.confirm=()=>false;await nodes.apply.handlers.click();assert.equal(calls,0);ctx.root.confirm=()=>true;
 await nodes.apply.handlers.click();assert.equal(calls,1);assert.equal(nodes.controls.hidden,true);assert.match(nodes.feedback.textContent,/refund must be handled manually in Stripe/);await nodes.apply.handlers.click();assert.equal(calls,1);
});
test('uncertain mutation clears action and requires a fresh read, never automatically retries',async()=>{
 const {nodes,panel}=fixture();let calls=0;ctx.Repository={previewCancellationV1:async()=>ctx.validateCancellationV1(row,order),cancelConfirmedV1:async()=>{calls++;throw Error('timeout');}};
 ctx.bindCancellationV1(panel);await nodes.preview.handlers.click();nodes.reviewed.checked=true;nodes.reviewed.handlers.change();await nodes.apply.handlers.click();assert.equal(calls,1);assert.match(nodes.feedback.textContent,/Do not retry automatically/);await nodes.apply.handlers.click();assert.equal(calls,1);assert.equal(nodes.apply.disabled,true);
});
test('superseded property cannot receive an old review; changing input invalidates review',async()=>{
 const {nodes,card,panel}=fixture();let resolve;ctx.Repository={previewCancellationV1:()=>new Promise(r=>resolve=r)};ctx.bindCancellationV1(panel);const wait=nodes.preview.handlers.click();card.isConnected=false;resolve(ctx.validateCancellationV1(row,order));await wait;assert.equal(nodes.summary.textContent,'');assert.equal(nodes.apply.disabled,true);
 const second=fixture();ctx.Repository.previewCancellationV1=async()=>ctx.validateCancellationV1(row,order);ctx.bindCancellationV1(second.panel);await second.nodes.preview.handlers.click();second.nodes.reviewed.checked=true;second.nodes.reviewed.handlers.change();second.nodes.ref.value=booking;second.nodes.ref.handlers.input();assert.equal(second.nodes.apply.disabled,true);
});

test('cancelled stay UI directs refunds to Stripe and contains no refund amount input or refund action',()=>{for(const lang of ['en','pl','he']){assert.match(ctx.cancellationCopyV1(lang).success,/Stripe/);ctx.pricingUiLanguage=()=>lang;ctx.escapeHtml=String;assert.doesNotMatch(ctx.cancellationCardV1(),/data-[a-z-]*(?:refund|followup|settlement)/i);}});

test('booking card opens exact cancellation preview, never applies without confirmation',async()=>{
 const {nodes,panel,direct}=fixture();let reads=0,writes=0;
 ctx.Repository={previewCancellationV1:async id=>{reads++;assert.equal(id,booking);return ctx.validateCancellationV1(row,booking);},cancelConfirmedV1:async()=>{writes++;throw Error('must not apply');}};
 ctx.bindCancellationV1(panel);direct.handlers.click();await nodes.preview.pending;
 assert.equal(nodes.ref.value,booking);assert.equal(reads,1);assert.equal(writes,0);assert.equal(nodes.apply.disabled,true);
 ctx.state.presentation.bookings[0].reference=booking;direct.handlers.click();assert.equal(reads,1);
 ctx.state.presentation.bookings[0].reference=order;ctx.state.presentation.bookings[0].status='cancelled';direct.handlers.click();assert.equal(reads,1);
});
