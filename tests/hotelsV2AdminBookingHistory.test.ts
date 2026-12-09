import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const HOTEL = '9b6d99a0-923a-4fbc-be54-c066e856e6ca';
const BOOKING = '11111111-1111-4111-8111-111111111111';
function payload() {
  return {
    contract_version:'hotels_v2_workspace_bookings_payments_presentation_v1', scope:'admin', hotel_id:HOTEL,
    generated_at:'2026-12-08T23:42:12.000Z',
    capabilities:{bookings_visible:true,payments_visible:true,full_booking_management:true,full_payment_management:true},
    summary:{total_bookings:1,upcoming_bookings:0,current_recent_bookings:0},
    bookings:[{booking_id:BOOKING,reference:BOOKING,status:'confirmed',arrival_date:'2026-01-01',departure_date:'2026-01-03',guest_count:2,allocation:[],customer_total:200,currency:'EUR',payment:{state:'recorded_online_payment',paid:30,remaining:null,cypruseye_commission:null,partner_net:null,currency:'EUR'}}],
  };
}
function load(data: unknown, error: unknown = null) {
  const calls: unknown[]=[];
  const ctx: any={console,URL,TextEncoder,Date,getSupabase:()=>({rpc:async(name:string,args:unknown)=>{calls.push({name,args});return {data,error};}})};
  ctx.window=ctx;ctx.globalThis=ctx;
  for(const file of ['admin/hotels-v2-workspace-core.js','js/hotels-v2-workspace-help.js','admin/hotels-v2-workspace-repository.js']) vm.runInNewContext(fs.readFileSync(path.join(process.cwd(),file),'utf8'),ctx);
  return {repo:ctx.HotelsV2WorkspaceRepository,calls};
}
describe('published Admin Hotel booking history',()=>{
  test('reads historical bookings and recorded payments from a single scoped RPC, never fabricates remaining balance',async()=>{
    const {repo,calls}=load(payload());
    const result=await repo.getBookingsPaymentsPresentation(HOTEL,{publishedRoomsV2:true,limit:100});
    expect(calls).toEqual([{name:'hotel_v2_admin_get_bookings_payments_v1',args:{p_hotel_id:HOTEL,p_limit:100}}]);
    expect(result.summary.total_bookings).toBe(1);
    expect(result.bookings[0].payment.paid).toBe(30);
    expect(result.bookings[0].payment.remaining).toBeNull();
    expect(result.capabilities.payments_visible).toBe(true);
  });
  test('rejects wrong Hotel and failed server read without exposing internal errors',async()=>{
    const wrong={...payload(),hotel_id:BOOKING};
    await expect(load(wrong).repo.getBookingsPaymentsPresentation(HOTEL,{publishedRoomsV2:true})).rejects.toThrow('history could not be verified');
    await expect(load(null,{code:'42501',message:'private detail'}).repo.getBookingsPaymentsPresentation(HOTEL,{publishedRoomsV2:true})).rejects.toThrow('history could not be verified');
  });
  test('keeps the existing non-published presentation fail closed',async()=>{
    const {repo,calls}=load(null);
    const result=await repo.getBookingsPaymentsPresentation(HOTEL,{publishedRoomsV2:false});
    expect(calls).toEqual([]);
    expect(result.capabilities.payments_visible).toBe(false);
  });
});
