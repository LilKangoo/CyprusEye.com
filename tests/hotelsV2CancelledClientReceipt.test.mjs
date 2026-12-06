import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const ctx=vm.createContext({URL,Date});
for(const p of ['js/hotels-v2-public-request-114497.js','js/hotels-v2-paid-booking-v1.js'])vm.runInContext(readFileSync(p,'utf8'),ctx);
const paid=ctx.HotelsV2PaidBookingV1,request=ctx.HotelsV2PublicRequest114497;
const order='10000000-0000-4000-8000-000000000001',room='10000000-0000-4000-8000-000000000002',rate='10000000-0000-4000-8000-000000000003',plan='10000000-0000-4000-8000-000000000004';
const quote=mode=>({contract_version:'hotels_public_booking_114494_v1',hotel_id:paid.PILOT,arrival_date:'2027-07-10',departure_date:'2027-07-12',adults:2,child_ages:[],allocation:[{room_type_id:room,room_rate_id:rate,rate_plan_id:plan,units:1,allocated_guests:2,pricing_guests:2,room_version:1,rate_version:1,stay_total:200,nightly_breakdown:[]}],mode,calendar_ready:mode!=='A',available:true,currency:'EUR',base_total:200,extras_total:0,extras:[],gross:200,due_now:mode==='A'?0:mode==='B'?20:200,due_to_partner:mode==='C'?0:180});
for(const mode of ['A','B','C'])test('cancelled '+mode+' status is terminal and does not expose checkout',()=>{
 const v={order_id:order,mode,status:'cancelled',payment_required:mode!=='A',hold_expires_at:null,checkout_url:null,quote:quote(mode)};
 const r=paid.validateStatus(v,order);assert.equal(r.status,'cancelled');assert.equal(r.checkoutUrl,null);assert.throws(()=>paid.validateStatus({...v,checkout_url:'https://checkout.stripe.com/c/pay/cs_test_fake'},order));
 if(mode==='A'){assert.equal(request.validLookupReceipt(v,order),true);assert.equal(request.validLookupReceipt({...v,mode:'B'},order),false);}
});
test('cancelled copy is present for every supported language',()=>{for(const l of ['en','pl','he'])assert.equal(typeof request.COPY[l].cancelled,'string');});
