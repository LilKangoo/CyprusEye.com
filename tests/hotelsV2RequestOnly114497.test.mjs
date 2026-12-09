import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const HOTEL='9b6d99a0-923a-4fbc-be54-c066e856e6ca';
const sql=readFileSync('supabase/migrations/20260811449700_hotels_v2_public_request_only_partner_accept.sql','utf8');
const clientSrc=readFileSync('js/hotels-v2-public-request-114497.js','utf8');
const page=readFileSync('hotel.html','utf8');
const partner=readFileSync('js/hotels-v2-partner-workspace.js','utf8');
const repository=readFileSync('js/hotels-v2-partner-workspace-repository.js','utf8');

test('a valid scoped pending row may be accepted once; a failed refresh revokes cached actions',async()=>{
  const workspace=JSON.parse(readFileSync('tests/integration/fixtures/hotels-v2-114492-synthetic-workspace.json','utf8'));
  workspace.assignment.capabilities.process_bookings=true;
  const id='33333333-3333-4333-8333-333333333333', partner=workspace.partner.id;
  const row={order_id:id,booking_id:id,status:'request_pending',arrival_date:'2028-02-29',
    departure_date:'2028-03-03',room_allocation:[{room_type_id:workspace.rooms[0].id,allocated_guests:2}],total_price:100,currency:'EUR',customer_name:'Synthetic Guest',customer_email:'synthetic@example.invalid',customer_phone:'123456789',lookup_token:'must-not-retain'};
  let deny=false, accepts=0, paidMode=false;
  const rpc=async name=>{
    if(name.endsWith('get_workspace_114493')) return {data:workspace};
    if(name.endsWith('pending_requests_114497')) return deny?{error:{code:'42501',message:'denied'}}:
      {data:{contract_version:'hotels_v2_partner_pending_requests_114497_v1',hotel_id:HOTEL,partner_id:partner,requests:[{...row}]}};
    assert.equal(name,'hotel_v2_partner_accept_request_114497'); accepts++;
    return {data:{order_id:id,mode:'A',status:paidMode?'payment_pending':'confirmed',payment_required:paidMode}};
  };
  const ctx={TextEncoder,window:{getSupabase:()=>({rpc})}};
  for(const src of [readFileSync('admin/hotels-v2-workspace-core.js','utf8'),readFileSync('js/hotels-v2-partner-workspace-core.js','utf8'),repository]) vm.runInNewContext(src,ctx);
  const repo=ctx.HotelsV2PartnerWorkspaceRepository;
  await repo.getWorkspace(partner,HOTEL,workspace.availability.from,workspace.availability.to);
  const safe=(await repo.listPendingRequests114497(partner,HOTEL))[0];
  assert.equal(safe.order_id,id);
  assert.deepEqual(Object.keys(safe).sort(),['arrival_date','booking_id','currency','departure_date','order_id','room_allocation','status','total_price']);
  assert.doesNotMatch(JSON.stringify(safe),/synthetic@example.invalid|Synthetic Guest|123456789|must-not-retain/);
  assert.equal((await repo.acceptRequest114497(partner,HOTEL,id)).order_id,id);
  await assert.rejects(repo.acceptRequest114497(partner,HOTEL,id));
  await repo.listPendingRequests114497(partner,HOTEL);
  deny=true; await assert.rejects(repo.listPendingRequests114497(partner,HOTEL));
  await assert.rejects(repo.acceptRequest114497(partner,HOTEL,id));
  deny=false; row.arrival_date='2027-02-29'; await assert.rejects(repo.listPendingRequests114497(partner,HOTEL));
  assert.equal(accepts,1);
  row.arrival_date='2028-02-29';paidMode=true;
  await repo.listPendingRequests114497(partner,HOTEL);
  assert.equal((await repo.acceptRequest114497(partner,HOTEL,id)).status,'payment_pending');
  await assert.rejects(repo.acceptRequest114497(partner,HOTEL,id));
  assert.equal(accepts,2);
});

function testSyntax(path) {
  const p=spawnSync(process.execPath,['--check',path],{encoding:'utf8'});
  assert.equal(p.status,0,p.stderr);
}
test('all staged JavaScript files parse',()=>{
  testSyntax('js/hotels-v2-public-request-114497.js');
  testSyntax('js/hotels-v2-partner-workspace.js');
  testSyntax('js/hotels-v2-partner-workspace-repository.js');
});
test('request-only migration is transactional and OFF by default',()=>{
  assert.match(sql,/\bBEGIN;/);
  assert.match(sql,/\bCOMMIT;\s*$/);
  assert.match(sql,/request_mode_enabled boolean NOT NULL DEFAULT false/);
  assert.match(sql,/INSERT INTO hotels_public_booking_114497_private\.request_mode_gate/);
  assert.match(sql,/hotels_public_booking_114494_private\.public_booking_state\(\) IS DISTINCT FROM false/);
  assert.match(sql,/hotels_114497_global_booking_must_remain_off/);
  assert.match(sql,/public_booking_state\(\) IS FALSE/);
  assert.match(sql,/hotels_post_114493_private\.catalog_epoch_is_exact_114493\(\)/);
  assert.doesNotMatch(sql,/UPDATE\s+public\.site_settings/i);
  assert.doesNotMatch(sql,/UPDATE\s+hotels_post_114489_private/i);
});
test('server rejects non-A booking and payment modes at every write step',()=>{
  for(const name of ['hotel_v2_public_create_request_quote_114497','hotel_v2_public_begin_request_114497','hotel_v2_partner_accept_request_114497']){
    assert.ok(sql.includes('CREATE FUNCTION public.'+name));
  }
  assert.match(sql,/v_candidate:=hotels_public_booking_114494_private\.quote_core\(p_request\)/);
  assert.match(sql,/v_candidate->>'mode' IS DISTINCT FROM 'A'/);
  assert.match(sql,/v_candidate->'available' IS DISTINCT FROM 'true'::jsonb/);
  assert.match(sql,/v_quote#>>'\{quote,mode\}' IS DISTINCT FROM 'A'/);
  assert.match(sql,/v_quote\.authority->>'mode' IS DISTINCT FROM 'A'/);
  assert.match(sql,/v_quote\.authority->'available' IS DISTINCT FROM 'true'::jsonb/);
  assert.match(sql,/v_result->'payment_required' IS DISTINCT FROM 'false'::jsonb/);
  assert.match(sql,/v_result->>'status' NOT IN \('request_pending','confirmed','declined'\)/);
  assert.match(sql,/hotels_public_booking_114494_private\.begin_core\(/);
  assert.match(sql,/hotels_public_booking_114494_private\.confirm_core\(/);
});
test('Partner inbox is scoped by exact assignment and process_bookings; no token returned',()=>{
  assert.match(sql,/public\.hotel_v2_h3_2a_require_partner_membership/);
  assert.match(sql,/p\.has_mutation_capability AND p\.process_bookings/g);
  assert.match(sql,/o\.mode='A' AND o\.status='request_pending'/);
  assert.match(sql,/q\.authority->>'partner_id'=p_partner_id::text/);
  assert.doesNotMatch(sql,/['"]lookup_token['"]/);
  assert.match(sql,/TO authenticated;/);
  assert.match(sql,/ENABLE ROW LEVEL SECURITY/);
});
test('new public pilot UI does not reuse legacy raw hotel_bookings.insert',()=>{
  assert.match(page,/\/js\/hotels-v2-public-request-114497\.js/);
  const sharedUi=readFileSync('js/hotel-booking-ui.js','utf8');
  assert.match(page,/hotelPageBookingUi\.mountPublicPilotBooking\(/);
  assert.match(sharedUi,/const A = globalScope\.HotelsV2PublicRequest114497/);
  assert.match(sharedUi,/paidWidget \|\| await A\.mount\(options\)/);
  assert.match(page,/const pilot = isHotelPageDisplayOnly\(\)/);
  assert.match(page,/if \(pilot\) \{\s*await pilotMount;\s*return;/);
  assert.match(page,/async function submitBooking\(e\)\{\s*e\.preventDefault\(\);\s*if \(renderHotelPageDisplayOnly\(\)\) return;/);
  assert.match(clientSrc,/const PILOT =/);
  assert.match(clientSrc,/hotel_v2_public_request_context_114497/);
  assert.doesNotMatch(clientSrc,/hotel_bookings/);
  assert.match(clientSrc,/q\.mode!=='A'/);
  assert.match(clientSrc,/validReceipt\(status,issued\.quote_id\)/);
});
test('Partner inbox is explicitly frontend gated and uses one-shot accept',()=>{
  assert.match(partner,/state\.partnerRequestInboxReady === true/);
  assert.match(partner,/state\.partnerRequestInboxReady = true/);
  assert.match(partner,/state\.partnerRequestInboxReady = false/);
  assert.doesNotMatch(partner,/CYPRUSEYE_HOTELS_V2_REQUEST_ONLY_114497_ENABLED/);
  assert.match(partner,/Repository\.listPendingRequests114497/);
  assert.match(partner,/Repository\.acceptRequest114497/);
  assert.match(repository,/const currentRequestOnlyOrders = new Map\(\)/);
  assert.match(repository,/allowed\.delete\(order\)/);
  assert.match(repository,/value\.mode!=='A'/);
  assert.match(repository,/\['payment_pending','confirmed'\]\.includes\(value\.status\)/);
  assert.match(repository,/value\.checkout_url!=null/);
});
test('Public request contract respects child ages and 1-4 choice / 5-8 bundle',()=>{
  const exported={exports:{}};
  class FakeFormData {
    constructor(form){this.form=form;}
    get(key){return this.form.data[key];}
  }
  const sandbox={module:exported,FormData:FakeFormData};
  vm.runInNewContext(clientSrc,sandbox);
  const api=exported.exports;
  const context={
    contract_version:'hotels_v2_public_request_context_114497_v1',
    hotel_id:HOTEL,can_submit:false,minimum_stay_nights:2,maximum_stay_nights:365,currency:'EUR',
    children_policy:'minimum_age',minimum_child_age:15,
    rooms:[{id:'11111111-1111-4111-8111-111111111111',max_occupancy:4},
           {id:'22222222-2222-4222-8222-222222222222',max_occupancy:4}],
    allocation_rules:[
      {min_guest_count:1,max_guest_count:4,allocation_mode:'customer_choice'},
      {min_guest_count:5,max_guest_count:8,allocation_mode:'required_bundle'},
    ],extras:[],
  };
  assert.equal(api.validateContext(context).hotel_id,HOTEL);
  function make(adults,ages){
    return {
      data:{adults:String(adults),children:String(ages.length),
        room_type_id:context.rooms[0].id,arrival_date:'2027-03-10',departure_date:'2027-03-12'},
      querySelectorAll(sel){
        if(sel==='[data-request-child-age]')return ages.map(value=>({value:String(value)}));
        return [];
      }
    };
  }
  const single=api.prepareRequest(make(2,[15]),context);
  assert.equal(single.room_type_id,context.rooms[0].id);
  assert.equal(single.child_ages[0],15);
  const bundle=api.prepareRequest(make(4,[15]),context);
  assert.equal(bundle.room_type_id,null);
  assert.throws(()=>api.prepareRequest(make(2,[14]),context),/INVALID_CHILD_POLICY/);
  assert.throws(()=>api.prepareRequest(make(2,[18]),context),/INVALID_GUESTS/);
  assert.throws(()=>api.prepareRequest(make(8,[1]),context),/INVALID_GUESTS/);
  assert.equal(api.COPY.pl.heading,'Zapytanie o pobyt');
  assert.throws(()=>api.prepareRequest({...make(2,[]),
    data:{...make(2,[]).data,departure_date:'2027-03-11'}},context),/INVALID_DATES/);
  assert.equal(api.prepareRequest({...make(2,[]),
    data:{...make(2,[]).data,departure_date:'2027-03-24'}},context).room_type_id,context.rooms[0].id);
  assert.ok(api.COPY.he.pending);
  assert.match(api.COPY.pl.childMinimum,/Minimalny wiek dziecka/);
  assert.ok(api.COPY.en.childPolicyError);
});


test('request UI pins authoritative quotes and never silently replays an ambiguous begin',()=>{
  const ctx={}; vm.runInNewContext(clientSrc,ctx);
  const bind=ctx.HotelsV2PublicRequest114497.boundQuote, room='10000000-0000-4000-8000-000000000001';
  const req={room_type_id:room,adults:2,child_ages:[],arrival_date:'2027-03-10',departure_date:'2027-03-12'};
  const q={hotel_id:HOTEL,contract_version:'hotels_public_booking_114494_v1',mode:'A',available:true,
    arrival_date:req.arrival_date,departure_date:req.departure_date,adults:2,child_ages:[],gross:123,due_now:0,currency:'EUR',
    allocation:[{room_type_id:room,allocated_guests:2,units:1,rate_version:1}]};
  const context={rooms:[{id:room}]};
  const snapshot=bind(q,req,context);
  for(const change of [{gross:null},{gross:'123'},{due_now:null},{due_now:'0'},{hotel_id:room},{mode:'B'},
    {available:false},{child_ages:[15]},{departure_date:req.arrival_date},{allocation:[]}])
    assert.throws(()=>bind({...q,...change},req,context));
  assert.notEqual(bind({...q,allocation:[{...q.allocation[0],rate_version:2}]},req,context),snapshot);
  assert.equal(bind(Object.fromEntries(Object.entries(q).reverse()),req,context),snapshot);
  assert.match(clientSrc,/beginAttempted=true/);
  assert.match(clientSrc,/finalized=true/);
  assert.match(clientSrc,/RPC\.status/);
  assert.match(clientSrc,/p_order_id:issued\.quote_id/);
  assert.match(clientSrc,/fields\.hidden=finalized/);
  assert.match(clientSrc,/schedulePreview\(\)/);
  assert.doesNotMatch(clientSrc,/data-request-preview/);
  assert.match(clientSrc,/if\(submitting\|\|finalized\|\|!verified\)return/);
  assert.doesNotMatch(clientSrc,/retry.*RPC\.begin/);
});
test('display-only view stays protected while server-gated A-only form can appear',()=>{
  assert.match(page,/form\.hidden = true/);
  const sharedUi=readFileSync('js/hotel-booking-ui.js','utf8');
  assert.match(sharedUi,/data-hotel-request-only-114497/);
  assert.match(page,/data-booking-state="loading"/);
  assert.match(page,/form\.querySelectorAll\('\[type="submit"\]'\)\.forEach\(button => \{ button\.disabled = true; \}\)/);
  assert.match(page,/form\.parentElement\.querySelector\('\[data-seven-arches-public-display\]'\)\?\.remove\(\)/);
  assert.match(page,/pilotBookingState === 'disabled'/);
  assert.match(page,/Termin potwierdza partner\. Teraz nie płacisz\./);
  assert.match(page,/השותף מאשר תאריכים\. אין תשלום כעת\./);
  assert.doesNotMatch(page,/await hotelPageBookingUi\?\.loadPublicDisplayOnly/);
  assert.match(sharedUi,/if \(name === contextName\) return contextPromise/);
  assert.match(sharedUi,/if \(!booting\) return supabase\.rpc\(name,args\)/);
  assert.match(sharedUi,/booking_gate_snapshot_version !== 'hotels_v2_gate_snapshot_v1'/);
  assert.match(sharedUi,/finally \{ booting = false; \}/);
});

test('live 7 Kamares child policy is server-derived, never invented',()=>{
  assert.match(sql,/'children_policy',v_hotel\.children_policy/);
  assert.match(sql,/'minimum_child_age',v_hotel\.minimum_child_age/);
  assert.match(clientSrc,/context\.minimum_child_age/);
  assert.match(clientSrc,/INVALID_CHILD_POLICY/);
  assert.doesNotMatch(clientSrc,/minimum_child_age\s*:\s*15/);
});


test('new quote path follows the real backend A-only and available-date constraints',()=>{
  assert.match(sql,/v_quote#>'\{quote,available\}' IS DISTINCT FROM 'true'::jsonb/);
  assert.match(sql,/v_quote->'available'='true'::jsonb/);
  assert.match(sql,/hotels_public_booking_114494_private\.public_booking_state\(\) IS FALSE/);
  assert.match(clientSrc,/options\?\.available!==true/);
  assert.match(clientSrc,/q\.due_now!==0/);
});


test('Partner review shows real room allocation and handles ambiguous confirmation without replay',()=>{
  assert.match(partner,/room_allocation/);
  assert.match(partner,/entry\.room_type_id/);
  assert.match(partner,/entry\.allocated_guests/);
  assert.match(partner,/state\.pendingPartnerRequests\.find\(item=>item\.order_id===orderId\)/);
  assert.match(partner,/root\.confirm\(summary\)/);
  assert.match(partner,/text\(attempted\?'partnerAcceptanceUncertain':'partnerRequestInboxUnavailable'\)/);
  assert.match(partner,/if \(attempted\)/);
  const acceptStart=partner.indexOf("if (button.matches('[data-phw-request-accept]'))");
  const acceptEnd=partner.indexOf("if (button.matches('[data-phw-more]'))",acceptStart);
  assert.ok(acceptStart>=0 && acceptEnd>acceptStart,'expected complete acceptance handler');
  const acceptHandler=partner.slice(acceptStart,acceptEnd);
  const recoveryStart=acceptHandler.indexOf('// An ambiguous server response');
  assert.ok(recoveryStart>=0,'expected ambiguous-response recovery');
  const recovery=acceptHandler.slice(recoveryStart);
  assert.match(recovery,/const refreshing = load\(\);\s*const refreshGeneration = state.generation;\s*try \{ await refreshing; \} catch \(_\) \{\}\s*if \(refreshGeneration !== state.generation\) return;/);
  assert.equal((recovery.match(/\bload\(\)/g)||[]).length,1,'one read refresh only');
  assert.equal((acceptHandler.match(/Repository\.acceptRequest114497\(/g)||[]).length,1,'one acceptance call site only');
  assert.doesNotMatch(recovery,/Repository\.(?:acceptRequest114497|declineRequest114497)\(/);
  assert.match(partner,/Repository\.acceptRequest114497\(/);
  assert.doesNotMatch(partner,/no action was taken/);
});

test('Partner request inbox suppresses stale customer rows on workspace switches',()=>{
  assert.match(partner,/const requests=await Repository\.listPendingRequests114497\(/);
  const gate=(partner.match(/if \(generation!==state\.generation \|\| state\.workspace!==workspace\) return;/g)||[]);
  assert.equal(gate.length,2,'must guard both success and error callbacks');
  assert.match(partner,/state\.pendingPartnerRequests=requests/);
});

test('native decline is scoped to new type A requests and cannot release confirmed inventory or change payment policy',()=>{
 assert.match(sql,/CREATE FUNCTION public\.hotel_v2_partner_decline_request_114497/);
 assert.match(sql,/JOIN hotels_public_booking_114497_private\.request_orders s ON s\.order_id=o\.id/);
 assert.match(sql,/FOR UPDATE OF o/);
 assert.match(sql,/v_order\.status IS DISTINCT FROM 'request_pending'/);
 assert.match(sql,/v_order\.paid_at IS NOT NULL/);
 assert.match(sql,/SET status='declined'/);
 assert.match(sql,/UPDATE public\.hotel_bookings SET status='cancelled'/);
 assert.match(sql,/WHERE id=v_f\.id/);
 assert.match(sql,/CREATE FUNCTION public\.hotel_v2_service_legacy_request_access_114497/);
 assert.doesNotMatch(sql,/CREATE TRIGGER[\s\S]{0,200}ON public\.partner_service_fulfillments/);
 assert.match(sql,/hotels_114497_acceptance_fulfillment_conflict/);
 assert.match(sql,/mode='A' AND status='declined'/);
});

test('private receipt is local-only; recovery validates property, mode and order',()=>{
 const ctx={};vm.runInNewContext(clientSrc,ctx);
 const api=ctx.HotelsV2PublicRequest114497;
 const id='33333333-3333-4333-8333-333333333333',token='a'.repeat(64);
 const receipt=api.privateReceiptText(api.COPY.pl,id,token);
 assert.match(receipt,new RegExp(id));
 assert.match(receipt,new RegExp(token));
 assert.throws(()=>api.privateReceiptText(api.COPY.pl,id,'wrong'));
 const good={order_id:id,mode:'A',status:'confirmed',payment_required:false,quote:{hotel_id:HOTEL,mode:'A'}};
 assert.equal(api.validLookupReceipt(good,id),true);
 assert.equal(api.validLookupReceipt({...good,quote:{hotel_id:id,mode:'A'}},id),false);
 assert.equal(api.validLookupReceipt({...good,mode:'B'},id),false);
 assert.equal(api.validLookupReceipt({...good,payment_required:true},id),false);
 const paid={...good,payment_required:true,quote:{...good.quote,due_now:20,due_to_partner:80}};
 for(const status of ['payment_pending','confirmed','payment_failed','expired','compensation_required','compensated','cancelled'])assert.equal(api.validLookupReceipt({...paid,status},id),true);
 assert.equal(api.validLookupReceipt({...paid,status:'request_pending'},id),false);
 assert.equal(api.validLookupReceipt({...paid,quote:{...paid.quote,due_now:0}},id),false);
 assert.equal(api.validLookupReceipt({...paid,quote:{...paid.quote,due_to_partner:-1}},id),false);
 assert.equal(api.validLookupReceipt({...good,status:'payment_pending'},id),false);
 assert.notEqual(api.COPY.pl.paymentPending,api.COPY.pl.confirmed);
 const lookup=clientSrc.slice(clientSrc.indexOf('function mountPriorRequestLookup'),clientSrc.indexOf('async function mount('));
 assert.match(lookup,/RPC\.status/);
 assert.match(lookup,/codeField\.value=''/);
 assert.doesNotMatch(lookup,/RPC\.begin|RPC\.quote/);
 assert.doesNotMatch(clientSrc,/localStorage|sessionStorage|document\.cookie/);
 assert.match(clientSrc,/if \(!context.can_submit\) return mountPriorRequestLookup\(target,client,locale,copy,experience\)/);
  assert.match(clientSrc,/if\(experience\)return null;/);
});
test('native release runner is syntactically valid and requires an explicit isolated authentic baseline',()=>{
 const file='scripts/rehearse-hotels-v2-114497-native-release.sh';
 const parsed=spawnSync('bash',['-n',file],{encoding:'utf8'});
 assert.equal(parsed.status,0,parsed.stderr);
 const text=readFileSync(file,'utf8');
 for(const guard of ['APPROVED_LOCAL_TEST_ONLY','synthetic-actors-only','BEGIN TRANSACTION READ ONLY',
  'CREATE DATABASE hotels114497_rehearsal TEMPLATE hotels114497_baseline',
  'catalog_epoch_is_exact_114493','require_safety','DROP DATABASE hotels114497_rehearsal',
  'SIGNED_JWT_POSTGREST_AND_MAIL_TRANSPORT=NOT_TESTED']) assert.ok(text.includes(guard),guard);
});


test('Reservations route scoped Mode A decisions through native workspace, never legacy fallback', async()=>{
  const source=readFileSync('js/partners.js','utf8');
  const begin=source.indexOf('  const pendingNativeHotelDecisions = new Set();');
  const end=source.indexOf('  async function dispatchTripDateOptionsToCustomer(',begin);
  assert.ok(begin>=0&&end>begin);
  const partnerId='11111111-1111-4111-8111-111111111111';
  const bookingId='22222222-2222-4222-8222-222222222222';
  const orderId='33333333-3333-4333-8333-333333333333';
  const calls=[];
  const row={id:'f',__source:'service',resource_type:'hotels',resource_id:HOTEL,partner_id:partnerId,
    booking_id:bookingId,status:'pending_acceptance',details:{booking_details:{contract:'114494',mode:'A'}}};
  let mismatch=false,fail=false;
  const repo={
    getWorkspace:async(p,h)=>{assert.equal(p,partnerId);assert.equal(h,HOTEL);calls.push('workspace');},
    listPendingRequests114497:async()=>{calls.push('inbox');return mismatch?[]:[{booking_id:bookingId,order_id:orderId}];},
    acceptRequest114497:async(p,h,id)=>{assert.equal(p,partnerId);assert.equal(h,HOTEL);assert.equal(id,orderId);calls.push('accept');if(fail)throw Error('uncertain');return {status:'payment_pending'};},
    declineRequest114497:async(p,h,id,reason)=>{assert.equal(p,partnerId);assert.equal(h,HOTEL);assert.equal(id,orderId);assert.equal(reason,'Not available');calls.push('reject');return {status:'declined'};}
  };
  const ctx={state:{selectedPartnerId:partnerId,fulfillments:[row]},window:{HotelsV2PartnerWorkspaceRepository:repo},
    callFulfillmentAction:async()=>{calls.push('legacy');return {ok:true};},
    refreshFulfillments:async()=>{calls.push('refresh');}};
  vm.runInNewContext(source.slice(begin,end)+'\nthis.route=callServiceFulfillmentAction;',ctx);
  const res=await ctx.route('f','accept');
  assert.equal(res.data.status,'awaiting_payment');
  assert.deepEqual(calls.splice(0),['workspace','inbox','accept']);
  await ctx.route('f','reject','Not available');
  assert.deepEqual(calls.splice(0),['workspace','inbox','reject']);
  await assert.rejects(ctx.route('f','reject',''));
  assert.equal(calls.length,0);
  mismatch=true;
  await assert.rejects(ctx.route('f','accept'));
  assert.deepEqual(calls.splice(0),['workspace','inbox','refresh']);
  mismatch=false;fail=true;
  await assert.rejects(ctx.route('f','accept'));
  assert.deepEqual(calls.splice(0),['workspace','inbox','accept','refresh']);
  row.resource_type='cars';
  await ctx.route('f','accept');
  assert.deepEqual(calls,['legacy']);
  testSyntax('js/partners.js');
});

test('native reservation UI displays pending progress before RPC and blocks duplicate or opposite decisions until refresh',async()=>{
 const src=readFileSync('js/partners.js','utf8');
 const start=src.indexOf('  const hotelDecisionUi = new Map();');
 const end=src.indexOf('  function isNativeModeAHotelRequest(',start);
 assert.ok(start>=0&&end>start);
 let resolveDecision, resolveRefresh, calls=0, refreshes=0;
 const row={id:'fixture',status:'pending_acceptance',contact_revealed_at:null};
 const views=[];
 const ctx={state:{selectedPartnerId:'partner',fulfillments:[row]},showToast:()=>{},
   callServiceFulfillmentAction:()=>{calls++;return new Promise(resolve=>{resolveDecision=resolve;});},
   refreshFulfillments:()=>{refreshes++;return new Promise(resolve=>{resolveRefresh=resolve;});},
   refreshOrdersPanelViews:()=>{views.push(ctx.progress());}};
 vm.runInNewContext(src.slice(start,end)+'\nthis.run=runNativeHotelDecisionUi;this.progress=()=>hotelDecisionUi.has("fixture")?hotelDecisionProgressHtml(hotelDecisionUi.get("fixture")):"";',ctx);
 const pending=ctx.run(row,'accept','');
 assert.match(views[0],/Accepting…/);
 assert.match(views[0],/aria-busy="true"/);
 await ctx.run(row,'accept','');await ctx.run(row,'reject','Unavailable');
 assert.equal(calls,1);
 resolveDecision({ok:true,data:{status:'awaiting_payment'}});
 await Promise.resolve();await Promise.resolve();
 assert.equal(row.status,'awaiting_payment');assert.equal(row.contact_revealed_at,null);
 assert.equal(refreshes,1);assert.match(ctx.progress(),/Accepting/);
 resolveRefresh();await pending;
 assert.equal(ctx.progress(),'');assert.equal(views.at(-1),'');
 assert.match(src,/isNativeModeAHotelRequest\(fulfillment\) && fulfillment.status === 'awaiting_payment'/);
});

test('paid hotel calendar reads exact assigned payment evidence without treating confirmed unpaid bookings as paid',async()=>{
 const src=readFileSync('js/partners.js','utf8');
 const start=src.indexOf('  async function loadPartnerHotelPaidStatus(');
 const end=src.indexOf('  async function enrichReferralAttributedOrders(',start);
 assert.ok(start>=0&&end>start);
 let rows=[{booking_id:'a',paid:true},{booking_id:'b',paid:false}],calls=0;
 const ctx={normalizePartnerHotelContextIds:values=>Array.from(new Set(values)),withRateLimitRetry:fn=>fn(),
 state:{sb:{rpc:async(name,args)=>{calls++;assert.equal(name,'partner_get_hotel_payment_status_stage42');assert.equal(args.p_partner_id,'p');assert.equal(JSON.stringify(args.p_booking_ids),'["a","b"]');return {data:rows,error:null};}}}};
 vm.runInNewContext(src.slice(start,end)+'\nthis.read=loadPartnerHotelPaidStatus;',ctx);
 assert.deepEqual(Array.from(await ctx.read('p',['a','b'])),['a']);
 for(const bad of [[{booking_id:'foreign',paid:true}],[{booking_id:'a',paid:true},{booking_id:'a',paid:true}],[{booking_id:'a',paid:'true'}],null]){
  rows=bad;assert.equal((await ctx.read('p',['a','b'])).size,0);
 }
 assert.equal((await ctx.read('', ['a','b'])).size,0);assert.equal(calls,5);
 assert.match(src,/paid\.has\(row\.id\) \? 'paid' : null/);
});
