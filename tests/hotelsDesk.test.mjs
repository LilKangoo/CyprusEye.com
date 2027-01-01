import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const ctx={};
vm.runInNewContext(readFileSync('admin/hotel-desk.js','utf8'),ctx);
const {range,nights,indexDays,runs,mount}=ctx.CEHotelDesk;
test('ranges span years and both months, including leap day',()=>{
  assert.deepEqual([...range('2026-12-30',7)],['2026-12-30','2027-01-05']);
  assert.deepEqual([...range('2027-12-31',14)],['2027-12-31','2028-01-13']);
  assert.deepEqual([...range('2028-02-26',30)],['2028-02-01','2028-02-29']);
  assert.deepEqual([...range('2027-12-29',60)],['2027-12-01','2028-01-31']);
});
test('checkout is exclusive even across DST',()=>{
  assert.deepEqual([...nights('2027-03-27','2027-03-30')],['2027-03-27','2027-03-28','2027-03-29']);
});
test('external nights belong to their exact room only, and missing cells never look vacant',()=>{
  const cells=['lower','upper'].map(room_type_id=>({room_type_id,stay_date:'2027-01-02',available_units:1}));
  const at=indexDays({cells},{lower:['2027-01-02'],upper:['2027-01-14']});
  assert.equal(at('lower','2027-01-02'),'ical');
  assert.equal(at('upper','2027-01-02'),'free');
  assert.equal(at('upper','2027-01-14'),'ical');
  assert.equal(at('lower','2027-01-14'),'unknown');
  assert.throws(()=>indexDays({cells},null));
  assert.throws(()=>indexDays({cells},{upper:'2027-01-01'}));
});
test('holds, commitments, manual closures and gaps retain their own ranges',()=>{
  const cells=[{held_units:1},{booked_units:1},{operational_closed:true},{safety_closed:true},{available_units:1}].map((c,i)=>({...c,room_type_id:'abc',stay_date:String(i)}));
  const at=indexDays({cells},{});
  assert.deepEqual(Array.from(runs(['0','1','2','3','4'],d=>at('abc',d)),r=>[r.start,r.end,r.kind]),[[0,1,'pending'],[1,2,'booked'],[2,4,'block'],[4,5,'free']]);
});
test('desk renders all languages and changes dates without a write',async()=>{
  for(const lang of ['en','pl','he']){
    let click,html='',elements={},calls=[];
    const el={isConnected:true,attachShadow:()=>({
      set innerHTML(v){html=v;},querySelector:k=>elements[k]??={setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]}},querySelectorAll:()=>[],
      addEventListener:(k,fn)=>{click=fn;}
    })};
    ctx.document={createElement:()=>el};
    ctx.getSupabase=()=>({rpc:(name,params)=>{calls.push([name,params]);
      if(name==='ce_hotel_auto_policy')return {data:{hotel_id:'test',revision:params.p_enabled===null?2:3,enabled:params.p_enabled??true,gates:true,stripe:false,rooms:['upper','lower'].map(id=>({id,ready:true}))}};
      return {data:{upper:['2027-01-02'],lower:[]}};}});
    let rendered=0;
    const state={activeTab:'desk',calendar:{anchor_date:'2027-01-01'},workspace:{property:{id:'test'},room_types:['upper','lower'].map(id=>({status:'active',id,name_i18n:id}))}};
    const Repository={getAvailabilityControl:async()=>({cells:[]}),getExternalCalendarControl:async()=>({sources:[]}),getStripePlatformReadiness:async()=>({ready:true})};
    mount({replaceChildren(){},clientWidth:1300},{state,lang,Core:{i18nText:n=>n},attr:String,esc:String,Repository,today:()=>state.calendar.anchor_date,stripePaymentsView:()=>({partners:[]}),rerender(){rendered++;}});
    await new Promise(resolve=>setImmediate(resolve));
    assert.match(html,/data-hd="quote"/);
    assert.match(elements['#grid'].innerHTML,/span:0:2027-01-02:2027-01-03/);
    assert.deepEqual(calls.map(c=>c[0]).sort(),['ce_hotel_auto_policy','ce_ical_busy_nights']);
    assert.equal(calls.find(c=>c[0]==='ce_ical_busy_nights')[1].p_to,'2027-01-14');
    const policy=calls.find(c=>c[0]==='ce_hotel_auto_policy')[1];
    assert.equal(policy.p_enabled,null);assert.equal(policy.p_revision,null);
    const flip=elements['#policy-switch'];
    assert.equal(flip['aria-checked'],'true');
    assert.match(elements['#policy-readout'].textContent,/2\/2/);
    click({target:{closest:()=>({dataset:{hd:'next'}})}});
    assert.equal(rendered,1);
    assert.equal(state.calendar.anchor_date,'2027-01-15');
    assert.equal(calls.length,2,'calendar navigation never writes');
    await Promise.all([flip.onclick(),flip.onclick()]);
    assert.equal(calls.length,3);assert.equal(calls[2][1].p_revision,2);
    assert.equal(calls[2][1].p_enabled,false);assert.equal(flip['aria-checked'],'false');
  }
});

test('Advanced and deep links always use the local desk and all eleven sets of controls',async()=>{
  const keys=['overview','rooms','pricing','calendar','booking_setup','bookings','payments','content','partner','distribution','activity'];
  const source=readFileSync('admin/hotels-v2-workspace.js','utf8');
  assert.doesNotMatch(source,/advanced \? 'overview'|state\.deskSheet/);
  const tabs=source.split('const WORKSPACE_TABS = Object.freeze([')[1].split(']);')[0];
  assert.deepEqual([...tabs.matchAll(/\['([^']+)',/g)].map(m=>m[1]).sort(),keys.slice().sort());
  assert.match(source,/controls\.slot = 'hotel-controls'/);
  for (const width of [390,1440]) {
    const state={activeTab:'desk',calendar:{anchor_date:'2027-01-01',deskSyncAt:Date.now(),external_calendar:{hotel_id:'test',sources:[]}},workspace:{property:{id:'test',city:'Paphos',photos:[]},room_types:['Upper','Ground'].map(id=>({status:'active',id,name_i18n:id,gallery:[]}))}};
    let dialog,click,markup,fields={},jump=null,fetches=0;
    const host={isConnected:true,attachShadow:()=>({
      set innerHTML(v){markup=v;},querySelector:k=>fields[k]??={focus(){}},querySelectorAll:()=>[],
      addEventListener:(k,fn)=>{click=fn;}
    })};
    ctx.document={createElement:()=>host};
    ctx.getSupabase=()=>({rpc:async()=>({data:{Upper:[],Ground:[]}})});
    const api={state,title:'7 Kamares',lang:'en',attr:String,esc:String,today:()=>state.calendar.anchor_date,
      Core:{i18nText:n=>n,normalizeGallery:()=>[]},
      Repository:{getAvailabilityControl:async()=>({cells:[]}),getExternalCalendarControl:async()=>{fetches++;return {sources:[]}},getStripePlatformReadiness:async()=>({ready:true})},
      stripePaymentsView:()=>({partners:[]}),openModal:d=>{dialog=d;},closeModal(){},section:key=>{jump=key;},
      tiers:()=>[],rerender:()=>{jump='desk';}};
    const show=()=>mount({replaceChildren(){},clientWidth:width},api);
    const press=hd=>click({target:{closest:()=>({dataset:{hd}})}});
    show();await new Promise(r=>setImmediate(r));
    assert.equal(fetches,0,'reuse the just-verified iCal snapshot');
    assert.equal(state.calendar.deskView,width===390?7:14);
    for(const k of ['pricing','rooms','bookings','sync','payments','booking_setup','activity','partner','content','advanced']){
      dialog=null;press(k);assert.equal(dialog.className,'cehd-popup',k);assert.doesNotMatch(dialog.body,/undefined|NaN|section:advanced/);
    }
    const actions=[...dialog.body.matchAll(/data-hd="section:([^"]+)"/g)].map(m=>m[1]);
    assert.deepEqual(actions.slice().sort(),keys.slice().sort());
    for(const key of actions){
      press('section:'+key);assert.equal(jump,key);
      state.activeTab=key;show();
      assert.match(markup,/slot name="hotel-controls"/);
      assert.match(markup,/class="rail"/);
      assert.doesNotMatch(markup,/id="grid"|data-hotel-workspace-tab/);
      fields['#dh-jump'].onchange({target:{value:'partner'}});assert.equal(jump,'partner');
      press('desk');assert.equal(jump,'desk');
    }
    assert.equal(fetches,0);
  }
});

test('7 Kamares binds both price and stay previews to the loaded property architecture, always read-only',()=>{
  const coreCtx={};vm.runInNewContext(readFileSync('admin/hotels-v2-workspace-core.js','utf8'),coreCtx);
  const c=coreCtx.HotelsV2WorkspaceCore;
  const hotel_id=c.SEVEN_ARCHES_PROPERTY_ID, arrival_date='2027-02-01', departure_date='2027-02-04', adults=2, child_ages=[];
  const request={hotel_id,arrival_date,departure_date,adults,child_ages,availability_snapshot_token:'1'.repeat(64),contract_version:'hotels_v2_admin_d_stay_preview_request_v1'};
  const price={hotel_id,adults,child_ages,check_in:arrival_date,check_out:departure_date,rate_plan_id:null,allocation_rule_id:null,selected_room_type_id:null,snapshot_token:'2'.repeat(64),contract_version:'hotels_v2_admin_c_pricing_preview_v1'};
  const {rate_plan_id,allocation_rule_id,selected_room_type_id,...shared}=price;
  const pricing={...shared,requestable:false,public_change:false,legacy_authoritative:false,ok:false,
    nights:3,guest_count:2,currency:'EUR',blocking_reasons:[{code:'allocation_rule_required',entity:'allocation_rule',entity_id:null,stay_date:null,detail:null}],
    products:[],allocation:[],nightly_breakdown:[],customer_total:null,
    pricing_precedence:['exact_date_price','seasonal_range_rule','weekday_rule','pricing_schedule_tier','independent_occupancy_tier','room_rate_base_nightly_rate','property_default']};
  const response={hotel_id,pricing,public_change:false,ok:false,requestable:false,contract_version:'hotels_v2_admin_d_available_stay_preview_v1',configuration_fingerprint:'3'.repeat(64),
    availability:{rooms:[],available_for_stay:false,requested_units:0,snapshot_token:request.availability_snapshot_token},blocking_reasons:['public_activation_off','pricing_configuration_blocked']};
  for(const [fn,src,req] of [[c.validatePricingPreview,pricing,price],[c.validateAvailabilityStayPreview,response,request]]){
    assert.throws(()=>fn(src,req));
    assert.equal(fn(src,req,true).ok,false);
    for(const key of ['public_change','requestable','legacy_authoritative']){
      pricing[key]=true;
      assert.throws(()=>fn(src,req,true),key);
      if(key==='legacy_authoritative')assert.equal(fn(src,req).ok,false);
      pricing[key]=false;
    }
  }
});
