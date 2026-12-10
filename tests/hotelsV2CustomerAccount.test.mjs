import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeHotelV2, safeHotelCheckout, fetchHotelV2Orders, fetchHotelCheckout, hotelFilterMatches, hotelDetailRows, hotelEscape } from '../js/hotels-v2-customer-account.js';

const bid='50000000-0000-4000-8000-000000000001', oid='60000000-0000-4000-8000-000000000001';
const row={booking_id:bid,order_id:oid,status:'request_pending',mode:'A',currency:'EUR',total_price:648,hotel_name:{pl:'Obiekt',en:'Property'},arrival_date:'2027-01-01',departure_date:'2027-01-10',num_adults:2,num_children:0,nights:9,rooms:[{name:{en:'Room'},units:1}]};
const receipt={booking_id:bid,order_id:oid,status:'payment_pending',mode:'A',payment_required:true,paid_at:null,hold_expires_at:'2099-01-01T00:00:00Z',checkout_url:'https://checkout.stripe.com/c/pay/cs_test_fixture',due_now:90,due_to_partner:558};

test('maps saved price, date, room and status; never stores checkout URL',()=>{
 const b=normalizeHotelV2(row,receipt,'en');
 assert.equal(b.price,648);assert.equal(b.rooms,'Room');assert.equal(b.status,'payment_pending');assert.equal(b.can_pay,true);
 assert.equal(b.due_now,90);assert.equal(b.due_to_partner,558);assert.equal(b.checkout_url,undefined);
 assert.ok(hotelFilterMatches(b,'pending'));assert.ok(!hotelFilterMatches(b,'confirmed'));
});
test('checkout scope, state, expiry, provider and credentials fail closed',()=>{
 assert.ok(safeHotelCheckout(receipt,bid,oid));
 for(const patch of [{booking_id:oid},{order_id:bid},{status:'confirmed'},{payment_required:false},{paid_at:'2026-01-01'},{hold_expires_at:'2000-01-01'},{checkout_url:'https://checkout.stripe.com.evil.invalid/x'},{checkout_url:'https://user@checkout.stripe.com/x'},{checkout_url:'http://checkout.stripe.com/x'},{checkout_url:'https://checkout.stripe.com//evil'}]){
  assert.equal(safeHotelCheckout({...receipt,...patch},bid,oid),null);
 }
});
test('request pending has no payable amount shown before acceptance',()=>{
 const b=normalizeHotelV2(row,{...receipt,status:'request_pending',checkout_url:null},'en');
 assert.ok(!b.can_pay);const labels=hotelDetailRows(b,'en').map(x=>x[0]);
 assert.ok(!labels.includes('Online payment amount'));assert.ok(!labels.includes('Amount payable separately to property'));
});
test('missing or foreign projection disables checkout and amount rendering',()=>{
 for(const r of [null,{...receipt,order_id:bid},{...receipt,mode:'C'}]){
  const b=normalizeHotelV2(row,r,'en');assert.equal(b.can_pay,false);assert.equal(b.due_now,null);assert.equal(b.payment_verified,false);
 }
});
test('invalid saved price and invalid status are rejected',()=>{
 for(const patch of [{total_price:null},{total_price:-1},{status:'unknown'},{booking_id:'bad'},{currency:'<script>'}]){
  assert.throws(()=>normalizeHotelV2({...row,...patch},receipt));
 }
});
test('uses two batched RPCs and never sends email or user IDs',async()=>{
 const calls=[];const client={rpc:async(name,args)=>{calls.push([name,args]);return {data:name==='customer_list_hotel_v2_orders'?[row]:[receipt],error:null};}};
 const result=await fetchHotelV2Orders(client,100,'en');assert.equal(result.orders.length,1);assert.equal(result.paymentUnavailable,false);
 assert.deepEqual(calls,[['customer_list_hotel_v2_orders',{p_limit:100}],['customer_get_hotel_v2_orders',{p_booking_ids:[bid]}]]);
 assert.ok(await fetchHotelCheckout(client,result.orders[0]));
});
test('missing list RPC rejects; status RPC error leaves no active checkout',async()=>{
 await assert.rejects(fetchHotelV2Orders({rpc:async()=>({data:null,error:{code:'PGRST202'}})},100,'en'));
 const client={rpc:async name=>name==='customer_list_hotel_v2_orders'?{data:[row]}:{error:{code:'42501'}}};
 const result=await fetchHotelV2Orders(client,100,'en');assert.equal(result.paymentUnavailable,true);assert.equal(result.orders[0].can_pay,false);
 assert.equal(await fetchHotelCheckout(client,result.orders[0]),null);
});
test('paid evidence is not paid-in-full status and history filters work',()=>{
 const b=normalizeHotelV2(row,{...receipt,status:'compensated',paid_at:'2026-01-01',checkout_url:null},'en');
 assert.ok(hotelFilterMatches(b,'completed'));assert.equal(b.can_pay,false);
 assert.ok(!JSON.stringify(hotelDetailRows(b,'en')).includes('Paid in full'));
 assert.equal(hotelEscape('<img onerror="x">'),'&lt;img onerror=&quot;x&quot;&gt;');
});
