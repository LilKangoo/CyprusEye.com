// Local contract test: both new functions coexist in the same actual repository.
// RPC responses are synthetic. No network, credentials, calendar URL or payment.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const HOTEL='9b6d99a0-923a-4fbc-be54-c066e856e6ca';
const ORDER='33333333-3333-4333-8333-333333333333';
const sources=['admin/hotels-v2-workspace-core.js','js/hotels-v2-partner-workspace-core.js','js/hotels-v2-partner-workspace-repository.js'];
for(const calendarEnabled of [false,true]){
  test(`calendar capability ${calendarEnabled} and request inbox use separate contracts`,async()=>{
    const w=JSON.parse(readFileSync('tests/integration/fixtures/hotels-v2-114492-synthetic-workspace.json','utf8'));
    w.assignment.capabilities.process_bookings=true;
    const partner=w.partner.id;
    const row={order_id:ORDER,booking_id:ORDER,status:'request_pending',arrival_date:'2028-02-29',departure_date:'2028-03-03',room_allocation:[{room_type_id:w.rooms[0].id,allocated_guests:2}],total_price:100,currency:'EUR'};
    const calls=[];
    let accepts=0;
    const rpc=async(name,args)=>{
      calls.push(name);
      if(name.endsWith('get_workspace_114493'))return {data:w};
      if(name==='hotel_v2_partner_external_calendar_direct_capability_114496'){
        assert.equal(args.p_partner_id,partner);assert.equal(args.p_hotel_id,HOTEL);
        return {data:{contract_version:'hotels_v2_calendar_direct_capability_114496_v1',partner_id:partner,hotel_id:HOTEL,can_apply:calendarEnabled}};
      }
      if(name==='hotel_v2_partner_pending_requests_114497'){
        assert.equal(args.p_partner_id,partner);
        return {data:{contract_version:'hotels_v2_partner_pending_requests_114497_v1',hotel_id:HOTEL,partner_id:partner,requests:[{...row}]}};
      }
      assert.equal(name,'hotel_v2_partner_accept_request_114497');
      assert.equal(args.p_partner_id,partner);assert.equal(args.p_order_id,ORDER);accepts++;
      return {data:{order_id:ORDER,mode:'A',status:'confirmed',payment_required:false}};
    };
    const ctx={TextEncoder,window:{getSupabase:()=>({rpc})}};
    for(const src of sources)vm.runInNewContext(readFileSync(src,'utf8'),ctx);
    const repo=ctx.HotelsV2PartnerWorkspaceRepository;
    await repo.getWorkspace(partner,HOTEL,w.availability.from,w.availability.to);
    assert.equal(await repo.getExternalCalendarDirectCapability114496(partner,HOTEL),calendarEnabled);
    assert.equal((await repo.listPendingRequests114497(partner,HOTEL))[0].order_id,ORDER);
    assert.equal((await repo.acceptRequest114497(partner,HOTEL,ORDER)).status,'confirmed');
    await assert.rejects(repo.acceptRequest114497(partner,HOTEL,ORDER));
    assert.equal(accepts,1);
    assert.equal(calls.filter(n=>n.includes('external_calendar_direct_capability')).length,1);
    assert.equal(calls.filter(n=>n.includes('apply_external_calendar_direct')).length,0);
    assert.equal(calls.filter(n=>/stripe|payment|begin_booking/.test(n)).length,0);
  });
}
