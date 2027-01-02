// Real repository implementation; synthetic data and mocked read RPCs only.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const sources=['admin/hotels-v2-workspace-core.js','js/hotels-v2-partner-workspace-core.js','js/hotels-v2-partner-workspace-repository.js'];
const fixture=()=>JSON.parse(readFileSync('tests/integration/fixtures/hotels-v2-114492-synthetic-workspace.json','utf8'));
function make(rpc){const ctx={TextEncoder,window:{getSupabase:()=>({rpc})}};for(const f of sources)vm.runInNewContext(readFileSync(f,'utf8'),ctx);return ctx.HotelsV2PartnerWorkspaceRepository;}
function deferred(){let resolve;const promise=new Promise(r=>{resolve=r;});return {promise,resolve};}
const order='33333333-3333-4333-8333-333333333333';
function inbox(w){return {data:{contract_version:'hotels_v2_partner_pending_requests_114497_v1',hotel_id:w.hotel_id,partner_id:w.partner.id,requests:[{order_id:order,booking_id:order,arrival_date:'2027-04-10',departure_date:'2027-04-12',status:'request_pending',total_price:200,currency:'EUR',room_allocation:[{room_type_id:w.rooms[0].id,allocated_guests:2}]}]}};}
const args=w=>[w.partner.id,w.hotel_id,w.availability.from,w.availability.to];
test('new workspace read invalidates pending acceptance and old response cannot resurrect capabilities',async()=>{
 const w=fixture();w.assignment.capabilities.process_bookings=true;const denied=structuredClone(w);denied.assignment.capabilities.process_bookings=false;denied.sections.bookings.visible=false;denied.sections.bookings.available=false;
 const slow=deferred();let count=0;let inboxCalls=0;let writes=0;
 const repo=make(async(name)=>{if(name.endsWith('get_workspace_114493')){count++;if(count===2)return slow.promise;return {data:count===1?w:denied};}if(name.endsWith('pending_requests_114497')){inboxCalls++;return inbox(w);}writes++;throw Error('unexpected write');});
 await repo.getWorkspace(...args(w));await repo.listPendingRequests114497(w.partner.id,w.hotel_id);
 const old=repo.getWorkspace(...args(w));const rejection=assert.rejects(old,/superseded/);
 await assert.rejects(repo.acceptRequest114497(w.partner.id,w.hotel_id,order));
 // The current valid response is the same scoped DTO, but its process_bookings grant was revoked.
 await repo.getWorkspace(...args(w));slow.resolve({data:w});await rejection;
 await assert.rejects(repo.listPendingRequests114497(w.partner.id,w.hotel_id));assert.equal(inboxCalls,1);assert.equal(writes,0);
});
test('closing or switching the workspace invalidates outstanding reads and request cache',async()=>{
 const w=fixture();w.assignment.capabilities.process_bookings=true;const slow=deferred();let count=0;
 const repo=make(async(name)=>{assert.match(name,/get_workspace_114493$/);return ++count===1?slow.promise:{data:w};});
 const old=repo.getWorkspace(...args(w));const rejection=assert.rejects(old,/superseded/);
 repo.resetWorkspaceSession();slow.resolve({data:w});await rejection;
 await assert.rejects(repo.listPendingRequests114497(w.partner.id,w.hotel_id));
});

test('parallel workspace and approval reads accept only the same current assignment and permission version',async()=>{
  const w=fixture();
  const mode={partner_id:w.partner.id,hotel_id:w.hotel_id,assignment_id:w.assignment.id,
    permission_version:w.assignment.permission_version,approval_required:false,revision:order};
  for (const [result,expected] of [
    [{data:mode},order], [{data:{...mode,assignment_id:order}},null],
    [{data:{...mode,permission_version:-1}},null], [{data:{...mode,approval_required:true}},null],
    [{error:{message:'unavailable'}},null], [{data:{...mode,revision:'invalid'}},null],
  ]) {
    const pending=deferred(),calls=[];
    const repo=make(async name=>{
      calls.push(name);
      return name==='ce_hotel_approval'?result:pending.promise;
    });
    const read=repo.getWorkspaceAndApproval(...args(w));
    assert.deepEqual(calls,['hotel_v2_partner_get_workspace_114493','ce_hotel_approval']);
    pending.resolve({data:w});
    assert.equal((await read).revision,expected);
  }
});
test('a late approval response cannot restore a workspace closed while loading',async()=>{
  const w=fixture(),pending=deferred();
  const repo=make(async name=>name==='ce_hotel_approval'?pending.promise:{data:w});
  const read=repo.getWorkspaceAndApproval(...args(w));
  await new Promise(resolve=>setImmediate(resolve));
  repo.resetWorkspaceSession();
  pending.resolve({data:null});
  await assert.rejects(read,/superseded/);
});
