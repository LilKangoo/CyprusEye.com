import { test, expect } from '@playwright/test';
import {readFileSync} from 'node:fs';

// Pure browser-contract tests. No live Supabase data, quotes or bookings are written.
// They DO NOT replace real DB JWT, inventory and concurrency acceptance.
const HOTEL = '9b6d99a0-923a-4fbc-be54-c066e856e6ca';
const ROOM_A = '11111111-1111-4111-8111-111111111111';
const ROOM_B = '22222222-2222-4222-8222-222222222222';
const ORDER = '33333333-3333-4333-8333-333333333333';

for (const scenario of ['assigned','awaiting-fee','denied','lost-response','declined','decline-lost-response'] as const)
test('Partner workspace inbox '+scenario+' (offline RPC)',async({page})=>{
  const dto=JSON.parse(readFileSync('tests/integration/fixtures/hotels-v2-114492-synthetic-workspace.json','utf8'));
  dto.assignment.capabilities.process_bookings=true;
  await page.clock.setFixedTime(new Date(dto.availability.from+'T12:00:00Z'));
  // Offline fixtures must never navigate to any network origin. Chromium may
  // block even intercepted .invalid/loopback navigation in hardened runners.
  await page.setContent('<!doctype html><html lang="en"><div id="partnerPortalView"></div><section id="partnerHotelWorkspaceView" hidden></section><dialog id="partnerHotelWorkspaceReview"></dialog></html>');
  await page.evaluate(({dto,scenario,order})=>{
    const w=window as any; w.__calls=[]; let pending=true;
    w.getSupabase=()=>({rpc:async(name:string,args:Record<string,string>)=>{
      w.__calls.push(name);
      if(name==='hotel_v2_partner_get_workspace_114493') return {data:structuredClone(dto)};
      if(name==='hotel_v2_public_request_capability_114497') return {data:{
        contract_version:'hotels_v2_public_request_only_capability_114497_v1',hotel_id:dto.hotel_id,can_submit:true}};
      if(name==='hotel_v2_partner_pending_requests_114497' && args.p_partner_id===dto.partner.id){
        if(scenario==='denied') return {error:{code:'42501',message:'denied'}};
        return {data:{contract_version:'hotels_v2_partner_pending_requests_114497_v1',partner_id:dto.partner.id,
          hotel_id:dto.hotel_id,requests:pending?[{order_id:order,booking_id:order,arrival_date:'2027-04-10',departure_date:'2027-04-12',
          status:'request_pending',total_price:200,currency:'EUR',customer_name:'Local Guest',customer_email:'guest@example.invalid',
          room_allocation:[{room_type_id:dto.rooms[0].id,allocated_guests:2}]}]:[]}};
      }
      if(name==='hotel_v2_partner_accept_request_114497' && args.p_order_id===order && args.p_partner_id===dto.partner.id && scenario!=='denied'){
        pending=false;
        if(scenario==='lost-response') throw new Error('network timeout');
        return {data:{mode:'A',status:scenario==='awaiting-fee'?'payment_pending':'confirmed',payment_required:scenario==='awaiting-fee',order_id:order}};
      }
      if(name==='hotel_v2_partner_decline_request_114497'&&args.p_order_id===order&&args.p_partner_id===dto.partner.id&&args.p_reason==='No availability'&&scenario.startsWith('decline')){
        pending=false;
        if(scenario==='decline-lost-response')throw new Error('network timeout');
        return {data:{mode:'A',status:'declined',payment_required:false,order_id:order}};
      }
      return {error:{code:'PGRST202',message:'optional read unavailable'}};
    }});
  },{dto,scenario,order:ORDER});
  for(const path of ['admin/hotels-v2-workspace-core.js','js/hotels-v2-partner-workspace-core.js',
    'js/hotels-v2-partner-workspace-repository.js','js/hotels-v2-workspace-help.js','js/hotels-v2-partner-workspace.js'])
    await page.addScriptTag({path});
  await page.evaluate(async d=>{await (window as any).HotelsV2PartnerWorkspace.open({
    partnerId:d.partner.id,assignment:{assignment_id:d.assignment.id,hotel_id:d.hotel_id}});},dto);
  const notice = page.locator('[data-phw-review-requests]');
  await expect(notice).toContainText(scenario==='denied' ? 'Partner request inbox is unavailable.' : 'Requests awaiting your confirmation · 1');
  await expect(page.locator('.phw-desk')).not.toContainText('guest@example.invalid');
  await expect(page.locator('.phw-desk')).not.toContainText(ORDER);
  await notice.click();
  await expect(page.locator('[data-phw-request-inbox]')).toBeFocused();
  const inbox=page.locator('[data-phw-request-inbox]');
  if(scenario==='denied'){
    await expect(inbox).toContainText('Partner request inbox is unavailable.');
    await expect(page.locator('[data-phw-request-accept]')).toHaveCount(0);
  }else{
    await expect(inbox).toContainText(ORDER); await expect(inbox).toContainText('Customer contact is private at the request stage.');
    await expect(inbox).not.toContainText('guest@example.invalid'); await expect(inbox).not.toContainText('Local Guest');
    if(scenario.startsWith('decline')){
      page.once('dialog',dialog=>dialog.accept('No availability'));
      await inbox.locator('[data-phw-request-decline]').click();
    }else{
      page.once('dialog',dialog=>dialog.accept());
      await inbox.locator('[data-phw-request-accept]').click();
    }
    await expect(inbox).toBeVisible();
    await expect(inbox).not.toContainText(ORDER);
    if(scenario==='awaiting-fee') await expect(page.locator('[data-phw-status]')).toContainText('Awaiting the guest’s verified reservation fee payment.');
    if(scenario==='lost-response') {
      await expect(page.locator('[data-phw-status]')).toContainText('Confirmation could have succeeded.');
    }
    if(scenario==='decline-lost-response') {
      await expect(page.locator('[data-phw-status]')).toContainText('The result could not be verified.');
    }
  }
  const calls:string[]=await page.evaluate(()=>(window as any).__calls);
  expect(calls.filter(n=>n==='hotel_v2_partner_get_workspace_114493')).toHaveLength(scenario==='denied'?1:2);
  expect(calls.filter(n=>n==='hotel_v2_partner_pending_requests_114497')).toHaveLength(scenario==='denied'?1:2);
  expect(calls.filter(n=>n==='hotel_v2_partner_accept_request_114497')).toHaveLength(scenario==='denied'||scenario.startsWith('decline')?0:1);
  expect(calls.filter(n=>n==='hotel_v2_partner_decline_request_114497')).toHaveLength(scenario.startsWith('decline')?1:0);
});

async function mountMock(page: import('@playwright/test').Page, options: {
  lang?: string;
  available?: boolean;
  beginFails?: boolean;
  childAge?: number;
  drift?: boolean;
  wrongReceipt?: boolean;
  statusAfterSubmit?: 'declined'|'confirmed'|'payment_pending'|'expired';
  gateOff?: boolean;
  foreignLookup?: boolean;
  codesEnabled?: boolean;
  couponInvalid?: boolean;
} = {}) {
  await page.setContent('<!doctype html><html><body><main id="mount"></main></body></html>');
  await page.addScriptTag({ path: 'js/hotels-v2-public-request-114497.js' });
  await page.evaluate(({ hotelId, roomA, roomB, order, params }) => {
    const win = window as typeof window & {
      __rpcCalls?: string[];
      HotelsV2PublicRequest114497?: any;
      __mountResult?: unknown;
    };
    win.__rpcCalls = [];
    const context = {
      contract_version: 'hotels_v2_public_request_context_114497_v1',
      hotel_id: hotelId, can_submit: !params.gateOff, minimum_stay_nights: 2,
      maximum_stay_nights: 365, currency: 'EUR',
      children_policy: 'minimum_age', minimum_child_age: 15,
      rooms: [
        { id: roomA, code:'ground-floor-apartment',
          name_i18n: { en:'Ground Floor Apartment',pl:'Apartament na parterze',he:'דירת קרקע' },
          max_occupancy:4 },
        { id: roomB, code:'upper-floor-apartment',
          name_i18n: { en:'Upper Floor Apartment',pl:'Apartament na piętrze',he:'דירה עליונה' },
          max_occupancy:4 }
      ],
      allocation_rules:[
        {min_guest_count:1,max_guest_count:4,allocation_mode:'customer_choice'},
        {min_guest_count:5,max_guest_count:8,allocation_mode:'required_bundle'}
      ],extras:[],...(params.codesEnabled?{booking_codes_version:'hotels_v2_mode_a_codes_v1'}:{})
    };
    const client = {
      rpc: async (name: string, args: {p_request?: {room_type_id:string|null;adults:number;child_ages:number[];arrival_date:string;departure_date:string}}) => {
        const req=args.p_request as (typeof args.p_request & {coupon_code?:string;coupon_email?:string});
        const quote=req && {contract_version:'hotels_public_booking_114494_v1',hotel_id:hotelId,mode:'A',
          available:params.available !== false,adults:req.adults,child_ages:req.child_ages,arrival_date:req.arrival_date,
          departure_date:req.departure_date,currency:'EUR',gross:req.coupon_code?197:200,due_now:0,
          ...(req.coupon_code?{coupon_code:req.coupon_code,discount_amount:3,pre_discount_total:200}:{}),
          allocation:req.room_type_id?[{room_type_id:req.room_type_id,units:1,allocated_guests:req.adults+req.child_ages.length}]
            :[{room_type_id:roomA,units:1,allocated_guests:3},{room_type_id:roomB,units:1,allocated_guests:2}]};
        win.__rpcCalls!.push(name);
        switch(name) {
          case 'hotel_v2_public_request_context_114497':
            return { data: context, error: null };
          case 'validate_referral_code_public':
            return {data:{ok:true,referral_code:'FriendCode'},error:null};
          case 'hotel_v2_public_get_request_options_114497':
            if(req?.coupon_code&&params.couponInvalid)return {data:null,error:{code:'22023',message:'hotels_v2_coupon_not_applicable'}};
            return { data: {...quote,request_only:true,can_submit:true}, error: null };
          case 'hotel_v2_public_create_request_quote_114497':
            return { data: { quote_id:order,lookup_token:'a'.repeat(64),
              quote:params.drift?{...quote,rate_revision:2}:quote }, error:null };
          case 'hotel_v2_public_begin_request_114497':
            (win as any).__customer=(args as any).p_customer;
            if (params.beginFails) return { data:null,error:{code:'PGRST_ERROR',message:'network timeout'} };
            return { data:{ order_id:params.wrongReceipt?roomB:order, mode:'A',status:'request_pending',
              payment_required:false,quote:{hotel_id:hotelId,mode:'A'} }, error:null };
          case 'hotel_v2_public_booking_status_114494':
            if ((args as any).p_lookup_token!=='a'.repeat(64)||(args as any).p_order_id!==order)
              return {data:null,error:{code:'42501',message:'lookup denied'}};
            return { data:{ order_id:order, mode:'A',status:params.statusAfterSubmit||'request_pending',
              payment_required:['payment_pending','expired'].includes(params.statusAfterSubmit||''),quote:{hotel_id:params.foreignLookup?roomB:hotelId,mode:'A',due_now:20,due_to_partner:180} }, error:null };
          default:
            return { data:null,error:{code:'PGRST202',message:'unsupported test RPC'} };
        }
      }
    };
    win.HotelsV2PublicRequest114497.mount({
      hotelId,target:document.querySelector('#mount'),client,lang:params.lang||'pl'
    }).then((result: unknown) => { win.__mountResult=result; });
  }, { hotelId:HOTEL,roomA:ROOM_A,roomB:ROOM_B,order:ORDER,params:options });
  await expect(page.locator('[data-hotel-request-only-114497]')).toHaveCount(options.gateOff?0:1);
  await expect(page.locator('[data-hotel-request-lookup-114497]')).toHaveCount(1);
}

async function enterDates(page: import('@playwright/test').Page) {
  await page.locator('[name="name"]').fill('Jan Kowalski');
  await page.locator('[name="email"]').fill('test@example.invalid');
  await page.locator('[name="phone"]').fill('+357 22 000 000');
  await page.locator('[name="arrival_date"]').fill('2027-04-10');
  await page.locator('[name="departure_date"]').fill('2027-04-12');
}

test('same-price quote drift blocks begin; inputs can be reviewed again',async({page})=>{
  await mountMock(page,{drift:true,lang:'en'}); await enterDates(page);
  await expect(page.locator('[data-request-submit]')).toBeEnabled(); await page.locator('[data-request-submit]').click();
  await expect(page.locator('[data-request-feedback]')).toContainText('changed');
  await expect(page.locator('[name="arrival_date"]')).toBeEnabled();
  expect(await page.evaluate(()=>(window as any).__rpcCalls)).not.toContain('hotel_v2_public_begin_request_114497');
});

test('mobile group request binds both rooms and reconciles a foreign receipt only by read',async({page})=>{
  await page.setViewportSize({width:375,height:812}); await mountMock(page,{wrongReceipt:true,lang:'en'});
  await enterDates(page); await page.locator('[name="adults"]').fill('5');
  await expect(page.locator('[data-request-room-wrap]')).toBeHidden();
  await expect(page.locator('[data-request-submit]')).toBeEnabled(); await page.locator('[data-request-submit]').click();
  await expect(page.locator('[data-request-feedback]')).toContainText(ORDER);
  const calls:string[]=await page.evaluate(()=>(window as any).__rpcCalls);
  expect(calls.filter(s=>s==='hotel_v2_public_begin_request_114497')).toHaveLength(1);
  expect(calls.at(-1)).toBe('hotel_v2_public_booking_status_114494');
});

test('7 Kamares A-only quote, submit, reference and duplicate-submit protection', async ({ page }) => {
  await mountMock(page);
  await enterDates(page);
  await expect(page.locator('[data-request-submit]')).toBeEnabled();
  await expect(page.locator('[data-request-feedback]')).toContainText('200');
  await page.locator('[data-request-submit]').click();
  await expect(page.locator('[data-request-feedback]')).toContainText(ORDER);
  await expect(page.locator('[data-request-submit]')).toBeDisabled();
  const names = await page.evaluate(() => (window as any).__rpcCalls as string[]);
  expect(names.filter(name=>name==='hotel_v2_public_begin_request_114497')).toHaveLength(1);
});

test('unavailable stay blocks quote issuance and begin', async ({ page }) => {
  await mountMock(page,{available:false});
  await enterDates(page);
  await expect(page.locator('[data-request-feedback]')).toContainText('Te terminy nie są obecnie dostępne');
  await expect(page.locator('[data-request-submit]')).toBeDisabled();
  const names = await page.evaluate(() => (window as any).__rpcCalls as string[]);
  expect(names).not.toContain('hotel_v2_public_create_request_quote_114497');
  expect(names).not.toContain('hotel_v2_public_begin_request_114497');
});

test('ambiguous request result uses read-only status and never replays begin', async ({ page }) => {
  await mountMock(page,{beginFails:true});
  await enterDates(page);
  await expect(page.locator('[data-request-submit]')).toBeEnabled();
  await page.locator('[data-request-submit]').click();
  await expect(page.locator('[data-request-feedback]')).toContainText(ORDER);
  const names = await page.evaluate(() => (window as any).__rpcCalls as string[]);
  expect(names.filter(name=>name==='hotel_v2_public_begin_request_114497')).toHaveLength(1);
  expect(names.filter(name=>name==='hotel_v2_public_booking_status_114494')).toHaveLength(1);
});

test('Hebrew view is RTL and child minimum age follows server policy', async ({ page }) => {
  await mountMock(page,{lang:'he'});
  await expect(page.locator('[data-hotel-request-only-114497]')).toHaveAttribute('dir','rtl');
  await expect(page.locator('[data-request-form]')).toContainText('15');
  await page.locator('[name="children"]').fill('1');
  await expect(page.locator('[data-request-child-age]')).toHaveAttribute('min','15');
  await page.locator('[data-request-child-age]').fill('14');
  await enterDates(page);
  await expect(page.locator('[data-request-feedback]')).toContainText('גילי הילדים אינם עומדים');
  await expect(page.locator('[data-request-submit]')).toBeDisabled();
});

test('guest refreshes current request status without replay or exposed lookup token',async({page})=>{
  await mountMock(page,{lang:'pl',statusAfterSubmit:'declined'});
  await enterDates(page);
  await expect(page.locator('[data-request-submit]')).toBeEnabled();
  await page.locator('[data-request-submit]').click();
  await expect(page.locator('[data-request-status]')).toBeVisible();
  await page.locator('[data-request-status]').click();
  await expect(page.locator('[data-request-feedback]')).toContainText('odrzucił');
  await expect(page.locator('[data-request-submit]')).toBeDisabled();
  const calls:string[]=await page.evaluate(()=>(window as any).__rpcCalls);
  expect(calls.filter(n=>n==='hotel_v2_public_begin_request_114497')).toHaveLength(1);
  expect(calls.filter(n=>n==='hotel_v2_public_booking_status_114494')).toHaveLength(1);
  expect(await page.locator('[data-request-feedback]').innerText()).not.toContain('a'.repeat(64));
});

test('guest downloads private receipt and recovers status after reopening with submission gate off',async({page})=>{
  await mountMock(page,{lang:'pl'});
  await enterDates(page);
  await expect(page.locator('[data-request-submit]')).toBeEnabled();
  await page.locator('[data-request-submit]').click();
  const receipt=page.locator('[data-save-private-receipt]');
  await expect(receipt).toBeVisible();
  const dlPromise=page.waitForEvent('download');
  await receipt.click();
  const dl=await dlPromise;
  const path=await dl.path();
  if(!path)throw Error('private receipt unavailable');
  const content=readFileSync(path,'utf8');
  expect(content).toContain(ORDER);
  expect(content).toContain('a'.repeat(64));
  expect(content).not.toContain('test@example.invalid');
  expect(await page.locator('body').innerText()).not.toContain('a'.repeat(64));
  await mountMock(page,{gateOff:true,statusAfterSubmit:'confirmed',lang:'pl'});
  await page.locator('[data-hotel-request-lookup-114497] summary').click();
  await page.locator('[data-prior-request-reference]').fill(ORDER);
  await page.locator('[data-prior-request-code]').fill('a'.repeat(64));
  await page.locator('[data-prior-request-form] button').click();
  await expect(page.locator('[data-prior-request-feedback]')).toContainText('potwierdzony');
  await expect(page.locator('[data-prior-request-code]')).toHaveValue('');
  const calls:string[]=await page.evaluate(()=>(window as any).__rpcCalls);
  expect(calls).toEqual(['hotel_v2_public_request_context_114497','hotel_v2_public_booking_status_114494']);
});

test('prior request lookup rejects foreign property and invalid private code without a write',async({page})=>{
  await mountMock(page,{gateOff:true,foreignLookup:true,lang:'en'});
  await page.locator('[data-hotel-request-lookup-114497] summary').click();
  await page.locator('[data-prior-request-reference]').fill(ORDER);
  await page.locator('[data-prior-request-code]').fill('b'.repeat(64));
  await page.locator('[data-prior-request-form] button').click();
  await expect(page.locator('[data-prior-request-feedback]')).toContainText('could not be verified');
  await page.locator('[data-prior-request-code]').fill('a'.repeat(64));
  await page.locator('[data-prior-request-form] button').click();
  await expect(page.locator('[data-prior-request-feedback]')).toContainText('could not be verified');
  await expect(page.locator('[data-prior-request-code]')).toHaveValue('');
  expect(await page.evaluate(()=>(window as any).__rpcCalls)).toEqual([
    'hotel_v2_public_request_context_114497','hotel_v2_public_booking_status_114494','hotel_v2_public_booking_status_114494'
  ]);
});


// Partner operations: actual UI and repository, offline synthetic read envelopes.
for (const lang of ['en','pl','he'] as const) test('Partner loaded date windows and scope '+lang,async({page})=>{
  const dto=JSON.parse(readFileSync('tests/integration/fixtures/hotels-v2-114492-synthetic-workspace.json','utf8'));
  dto.assignment.capabilities.process_bookings=true;
  const add=(date:string,n:number)=>{const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
  const base=dto.availability.from as string;
  await page.clock.setFixedTime(new Date(base+'T12:00:00Z'));
  await page.setContent(`<!doctype html><html lang="${lang}"><div id="partnerPortalView"></div><section id="partnerHotelWorkspaceView" hidden></section><dialog id="partnerHotelWorkspaceReview"></dialog></html>`);
  await page.evaluate(({dto,lang})=>{
    const w=window as any;w.__windows=[];w.__months=[];w.__mutations=[];w.getCurrentLanguage=()=>lang;
    function shift(date:string,n:number){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
    w.getSupabase=()=>({rpc:async(name:string,args:any)=>{
      if(name==='ce_partner_stay_desk' && args.p_op==='month'){
        if(args.p_partner!==dto.partner.id||args.p_hotel!==dto.hotel_id||args.p_access!==dto.assignment.access_snapshot_token)
          return {error:{code:'42501'}};
        const a=structuredClone(dto.availability);
        const first=args.p_data.start, end=new Date(first+'T12:00:00Z');
        end.setUTCMonth(end.getUTCMonth()+1,0);
        const delta=Math.round((Date.parse(first)-Date.parse(a.from))/86400000);
        a.from=first;a.to=end.toISOString().slice(0,10);
        w.__months.push(first);
        for(const row of [...a.cells,...a.product_cells]) row.stay_date=shift(row.stay_date,delta);
        a.cells=a.cells.filter((row:any)=>row.stay_date<=a.to);
        a.product_cells=a.product_cells.filter((row:any)=>row.stay_date<=a.to);
        for(const row of a.unmapped_booking_blockers){row.arrival_date=shift(row.arrival_date,delta);row.departure_date=shift(row.departure_date,delta);}
        return {data:{month:a,external:Object.fromEntries(dto.rooms.map((r:any)=>[r.id,[]])),manual:[]}};
      }
      if(name==='hotel_v2_partner_get_workspace_114493'){
        w.__windows.push([args.p_from,args.p_to]);
        const copy=structuredClone(dto);const a=copy.availability;
        const delta=Math.round((Date.parse(args.p_from)-Date.parse(a.from))/86400000);
        a.from=shift(a.from,delta);a.to=shift(a.to,delta);
        for(const row of [...a.cells,...a.product_cells]) row.stay_date=shift(row.stay_date,delta);
        for(const row of a.unmapped_booking_blockers){row.arrival_date=shift(row.arrival_date,delta);row.departure_date=shift(row.departure_date,delta);}
        return {data:copy};
      }
      if(name==='hotel_v2_partner_pending_requests_114497') return {data:{contract_version:'hotels_v2_partner_pending_requests_114497_v1',partner_id:dto.partner.id,hotel_id:dto.hotel_id,requests:[]}};
      if(/apply|accept|decline|submit|create_quote|begin_booking/.test(name))w.__mutations.push(name);
      return {error:{code:'PGRST202',message:'optional read unavailable'}};
    }});
  },{dto,lang});
  for(const path of ['admin/hotels-v2-workspace-core.js','js/hotels-v2-partner-workspace-core.js','js/hotels-v2-partner-workspace-repository.js','js/hotels-v2-workspace-help.js','js/hotels-v2-partner-workspace.js']) await page.addScriptTag({path});
  await page.evaluate(async d=>{await (window as any).HotelsV2PartnerWorkspace.open({partnerId:d.partner.id,assignment:{assignment_id:d.assignment.id,hotel_id:d.hotel_id}});},dto);
  await page.locator('[data-phw-section="bookings"]').first().click();
  // render() builds both panels, hiding the inactive one. Scope every locator.
  const bookings=page.locator('[data-phw-panel="bookings"]');
  const calendar=page.locator('[data-phw-panel="calendar_availability"]');
  await expect(bookings).toBeVisible();
  await expect(bookings.locator('[data-phw-bookings-scope]')).toBeVisible();
  const dates=bookings.locator('[data-phw-loaded-dates]');
  await expect(dates).toHaveCount(1);
  await expect(dates).toHaveText(base+' – '+add(base,30));
  await bookings.locator('[data-phw-window="next"]').click();
  await expect(dates).toHaveText(add(base,31)+' – '+add(base,61));
  await bookings.locator('[data-phw-window="today"]').click();
  await expect(dates).toHaveText(base+' – '+add(base,30));
  await bookings.locator('[data-phw-window="previous"]').click();
  await expect(dates).toHaveText(add(base,-31)+' – '+add(base,-1));
  const calls=await page.evaluate(()=>(window as any).__windows);
  expect(calls).toEqual([[base,add(base,30)],[add(base,31),add(base,61)],[base,add(base,30)],[add(base,-31),add(base,-1)]]);
  await page.locator('[data-phw-section="calendar_availability"]').first().click();
  await expect(calendar).toBeVisible();
  await expect(bookings).toBeHidden();
  // Bookings page by 31 days. Availability has its own independent full-month RPC.
  const month=base.slice(0,7);
  const previous=add(month+'-01',-1).slice(0,7);
  const grid=calendar.locator('[data-phw-calendar-grid]:visible');
  await expect(grid).toHaveCount(2);
  for (const room of dto.rooms) {
    const row=calendar.locator(`[data-room-id="${room.id}"][data-phw-calendar-grid]`);
    await expect(row).toHaveAttribute('data-month',month);
    await expect(row.locator('[data-ce-night]')).toHaveCount(new Date(Date.UTC(+base.slice(0,4),+base.slice(5,7),0)).getUTCDate());
  }
  await calendar.locator('[data-ce-shift="-1"]').click();
  await expect(grid).toHaveCount(2);
  for (const room of dto.rooms) {
    const row=calendar.locator(`[data-room-id="${room.id}"][data-phw-calendar-grid]`);
    await expect(row).toHaveAttribute('data-month',previous);
    await expect(row.locator('[data-ce-night]')).toHaveCount(+add(month+'-01',-1).slice(8));
  }
  expect(await page.evaluate(()=>(window as any).__months)).toEqual([month+'-01',previous+'-01']);
  await expect(calendar.locator('.phw-availability-editor')).toBeHidden();
  expect(await page.evaluate(()=>(window as any).__mutations)).toEqual([]);
});


// Test the production entry point with the real repository and synthetic RPC responses.
for (const gate of ['enabled','disabled','unknown','invalid','unavailable','failed','foreign','unassigned'] as const) test('Partner request-only status and inbox '+gate,async({page})=>{
  const dto=JSON.parse(readFileSync('tests/integration/fixtures/hotels-v2-114492-synthetic-workspace.json','utf8'));
  dto.assignment.capabilities.process_bookings=gate!=='unassigned';
  dto.sections.bookings.visible=dto.sections.bookings.available=dto.assignment.capabilities.process_bookings;
  await page.clock.setFixedTime(new Date(dto.availability.from+'T12:00:00Z'));
  await page.setContent('<!doctype html><html lang="en"><div id="partnerPortalView"></div><section id="partnerHotelWorkspaceView" hidden></section><dialog id="partnerHotelWorkspaceReview"></dialog></html>');
  await page.evaluate(({dto,gate})=>{
    const w=window as any;w.__statusCalls=[];w.__requestGate=gate;w.getCurrentLanguage=()=> 'en';
    w.getSupabase=()=>({rpc:async(name:string,args:any)=>{
      w.__statusCalls.push({name,args});
      if(name==='hotel_v2_partner_get_workspace_114493')return {data:structuredClone(dto)};
      if(name==='hotel_v2_public_request_capability_114497'){
        const response=w.__requestGate;
        if(response==='unavailable')return {error:{code:'PGRST202',message:'not installed'}};
        if(response==='failed')throw new Error('network timeout');
        if(response==='unknown')return {data:null};
        return {data:{contract_version:'hotels_v2_public_request_only_capability_114497_v1',hotel_id:response==='foreign'?'11111111-1111-4111-8111-111111111111':dto.hotel_id,can_submit:response==='invalid'?'true':response!=='disabled'}};
      }
      if(name==='hotel_v2_partner_pending_requests_114497')return {data:{contract_version:'hotels_v2_partner_pending_requests_114497_v1',partner_id:dto.partner.id,hotel_id:dto.hotel_id,requests:[]}};
      return {error:{code:'PGRST202',message:'optional read unavailable'}};
    }});
  },{dto,gate});
  for(const path of ['admin/hotels-v2-workspace-core.js','js/hotels-v2-partner-workspace-core.js','js/hotels-v2-partner-workspace-repository.js','js/hotels-v2-workspace-help.js','js/hotels-v2-partner-workspace.js']) await page.addScriptTag({path});
  await page.evaluate(async d=>{await (window as any).HotelsV2PartnerWorkspace.open({partnerId:d.partner.id,assignment:{assignment_id:d.assignment.id,hotel_id:d.hotel_id}});},dto);
  const status=page.locator('[data-phw-public-status] .phw-status-cell').last();
  const inbox=page.locator('[data-phw-request-inbox]');
  const enabled=gate==='enabled'||gate==='unassigned';
  const statusText=enabled?'Accepting requests':gate==='disabled'?'Requests disabled':'Not verified';
  await expect(status).toContainText('Request-only booking (A)');
  await expect(status).toContainText(statusText);
  await expect(status).toHaveAttribute('data-tone',enabled?'success':'muted');
  if(gate==='unassigned'){
    await expect(inbox).toHaveCount(0);
    await expect(page.locator('.phw-stays,[data-phw-review-requests],.phw-desk [data-phw-section="bookings"]')).toHaveCount(0);
  }
  else {
    await page.locator('[data-phw-section="bookings"]').first().click();
    await expect(inbox).toContainText(enabled?'No matching bookings':statusText);
  }

  const calls=()=>page.evaluate(()=>(window as any).__statusCalls as {name:string,args:unknown}[]);
  const capabilityRpc='hotel_v2_public_request_capability_114497';
  const inboxRpc='hotel_v2_partner_pending_requests_114497';
  expect((await calls()).filter(c=>c.name===capabilityRpc||c.name===inboxRpc)).toEqual([
    {name:capabilityRpc,args:{}},
    ...(gate==='enabled'?[{name:inboxRpc,args:{p_partner_id:dto.partner.id}}]:[]),
  ]);

  const next=enabled?'disabled':'enabled';
  await page.evaluate(value=>{(window as any).__requestGate=value;},next);
  await page.locator('[data-phw-refresh]').first().click();
  if(gate==='unassigned'){
    await expect(inbox).toHaveCount(0);
    await expect(page.locator('.phw-stays,[data-phw-review-requests],.phw-desk [data-phw-section="bookings"]')).toHaveCount(0);
  }
  else {
    await expect(inbox).toContainText(next==='enabled'?'No matching bookings':'Requests disabled');
    await page.locator('[data-phw-section="overview"]').first().click();
  }
  await expect(status).toContainText(next==='enabled'?'Accepting requests':'Requests disabled');
  await expect(status).toHaveAttribute('data-tone',next==='enabled'?'success':'muted');
  const refreshed=await calls();
  expect(refreshed.filter(c=>c.name===capabilityRpc)).toHaveLength(2);
  expect(refreshed.filter(c=>c.name===inboxRpc)).toEqual(gate==='unassigned'?[]:[{name:inboxRpc,args:{p_partner_id:dto.partner.id}}]);
  expect(refreshed.filter(c=>/apply|accept_request|decline_request|submit|create_quote|begin_booking/.test(c.name))).toEqual([]);
});


test('Partner can edit property before secondary reads finish and keeps unsaved fields', async ({page})=>{
  const dto=JSON.parse(readFileSync('tests/integration/fixtures/hotels-v2-114492-synthetic-workspace.json','utf8'));
  await page.clock.setFixedTime(new Date(dto.availability.from+'T12:00:00Z'));
  await page.setContent('<!doctype html><html lang="en"><div id="partnerPortalView"></div><section id="partnerHotelWorkspaceView" hidden></section><dialog id="partnerHotelWorkspaceReview"></dialog></html>');
  await page.evaluate(dto=>{
    const w=window as any;
    const delayed=new Promise<void>(resolve=>{w.__completeSecondary=resolve;});
    w.__secondary=[];
    w.getSupabase=()=>({rpc:async(name:string)=>{
      if(name==='hotel_v2_partner_get_workspace_114493')return {data:structuredClone(dto)};
      if(name!=='ce_hotel_approval'){
        w.__secondary.push(name);
        await delayed;
      }
      if(name==='hotel_v2_public_request_capability_114497')return {data:{
        contract_version:'hotels_v2_public_request_only_capability_114497_v1',hotel_id:dto.hotel_id,can_submit:false}};
      return {error:{code:'PGRST202',message:'optional read unavailable'}};
    }});
  },dto);
  for(const path of ['admin/hotels-v2-workspace-core.js','js/hotels-v2-partner-workspace-core.js','js/hotels-v2-partner-workspace-repository.js','js/hotels-v2-workspace-help.js','js/hotels-v2-partner-workspace.js']) await page.addScriptTag({path});
  await page.evaluate(d=>{
    const w=window as any;
    w.__opening=w.HotelsV2PartnerWorkspace.open({partnerId:d.partner.id,assignment:{assignment_id:d.assignment.id,hotel_id:d.hotel_id}});
  },dto);
  await expect(page.locator('[data-phw-panel="overview"]')).toBeVisible();
  expect(await page.evaluate(()=>(window as any).__secondary)).toEqual(expect.arrayContaining([
    'hotel_v2_public_request_capability_114497','hotel_v2_partner_get_external_calendar_control_114493'
  ]));
  await page.locator('[data-phw-section="property_content"]').first().click();
  const city=page.locator('[data-phw-property-content] input[name="city"]');
  await city.fill('Local edit');
  await page.evaluate(async()=>{const w=window as any;w.__completeSecondary();await w.__opening;});
  await expect(city).toHaveValue('Local edit');
  await expect(city).toBeFocused();
  await expect(page.locator('[data-phw-public-status]')).toContainText('Requests disabled');
});

for (const delayedRead of ['capability','inbox'] as const) test('Partner workspace switch discards a stale '+delayedRead,async({page})=>{
  const raw=readFileSync('tests/integration/fixtures/hotels-v2-114492-synthetic-workspace.json','utf8');
  const first=JSON.parse(raw);
  const second=JSON.parse(raw.replaceAll(first.hotel_id,ROOM_A).replaceAll(first.assignment.id,ROOM_B));
  second.contract_version='hotels_v2_h3_2b_partner_workspace_v1';
  second.legacy_authoritative=true;
  second.property.architecture_version='legacy';
  delete second.architecture_successor;
  delete second.capability_lifecycle;
  delete second.stripe_connection;
  second.feature_flags.hotel_rooms_v2_enabled=false;
  second.feature_flags.hotel_stripe_connect_enabled=false;
  second.assignment.capabilities.manage_prices=false;
  second.assignment.capabilities.manage_availability=false;
  second.sections.rates_pricing.visible=second.sections.rates_pricing.available=false;
  second.sections.calendar_availability.visible=second.sections.calendar_availability.available=false;
  second.pricing=null;
  second.availability=null;
  await page.clock.setFixedTime(new Date(first.availability.from+'T12:00:00Z'));
  await page.setContent('<!doctype html><html lang="en"><div id="partnerPortalView"></div><section id="partnerHotelWorkspaceView" hidden></section><dialog id="partnerHotelWorkspaceReview"></dialog></html>');
  await page.evaluate(({first,second,delayedRead,order})=>{
    const w=window as any;
    w.__inboxPartners=[];
    let pilotLoads=0;
    const delayed=new Promise<void>(resolve=>{w.__releaseOldRead=resolve;});
    w.getSupabase=()=>({rpc:async(name:string,args:Record<string,string>)=>{
      if(name==='hotel_v2_partner_get_workspace_114493'&&args.p_hotel_id===first.hotel_id){
        pilotLoads++;
        return {data:structuredClone(first)};
      }
      if(name==='hotel_v2_partner_get_workspace'&&args.p_hotel_id===second.hotel_id)return {data:structuredClone(second)};
      if(name==='hotel_v2_public_request_capability_114497'){
        const enabled=pilotLoads===1;
        if(enabled&&delayedRead==='capability'){
          w.__oldReadStarted=true;
          await delayed;
        }
        return {data:{contract_version:'hotels_v2_public_request_only_capability_114497_v1',hotel_id:first.hotel_id,can_submit:enabled}};
      }
      if(name==='hotel_v2_partner_pending_requests_114497'){
        w.__inboxPartners.push(args.p_partner_id);
        if(args.p_partner_id===first.partner.id&&delayedRead==='inbox'){
          w.__oldReadStarted=true;
          await delayed;
        }
        return {data:{contract_version:'hotels_v2_partner_pending_requests_114497_v1',partner_id:args.p_partner_id,hotel_id:first.hotel_id,
          requests:[{order_id:order,booking_id:order,arrival_date:'2027-04-10',departure_date:'2027-04-12',status:'request_pending',
            total_price:200,currency:'EUR',customer_name:'Old Guest',customer_email:'old@example.invalid',
            room_allocation:[{room_type_id:first.rooms[0].id,allocated_guests:2}]}]}};
      }
      return {error:{code:'PGRST202',message:'optional read unavailable'}};
    }});
    w.__openWorkspace=(dto:any)=>w.HotelsV2PartnerWorkspace.open({partnerId:dto.partner.id,
      assignment:{assignment_id:dto.assignment.id,hotel_id:dto.hotel_id}});
  },{first,second,delayedRead,order:ORDER});
  for(const path of ['admin/hotels-v2-workspace-core.js','js/hotels-v2-partner-workspace-core.js','js/hotels-v2-partner-workspace-repository.js','js/hotels-v2-workspace-help.js','js/hotels-v2-partner-workspace.js']) await page.addScriptTag({path});
  await page.evaluate(dto=>{const w=window as any;w.__oldLoad=w.__openWorkspace(dto);},first);
  await expect.poll(()=>page.evaluate(()=>(window as any).__oldReadStarted)).toBe(true);
  await page.evaluate(async dto=>{await (window as any).__openWorkspace(dto);},second);
  await page.locator('[data-phw-section="bookings"]').first().click();
  await page.evaluate(async()=>{const w=window as any;w.__releaseOldRead();await w.__oldLoad;});
  const inbox=page.locator('[data-phw-request-inbox]');
  await expect(page.locator('[data-phw-panel="bookings"]')).toBeVisible();
  await expect(inbox).toHaveCount(0);
  await page.evaluate(async dto=>{await (window as any).__openWorkspace(dto);},first);
  await page.locator('[data-phw-section="bookings"]').first().click();
  await expect(inbox).toBeVisible();
  await expect(inbox).toContainText('Requests disabled');
  await expect(inbox.locator('[data-phw-request-order], [data-phw-request-accept], [data-phw-request-decline]')).toHaveCount(0);
  expect(await page.evaluate(()=>(window as any).__inboxPartners)).toEqual(delayedRead==='inbox'?[first.partner.id]:[]);
});

// Read-only existing SQL bridge, independent of availability allocation; synthetic RPCs only.
for(const mode of ['ok','denied','foreign'] as const) test('Assigned booking history '+mode,async({page})=>{
  const dto=JSON.parse(readFileSync('tests/integration/fixtures/hotels-v2-114492-synthetic-workspace.json','utf8'));
  dto.assignment.capabilities.process_bookings=true;dto.sections.bookings.visible=true;dto.sections.bookings.available=true;
  await page.clock.setFixedTime(new Date(dto.availability.from+'T12:00:00Z'));
  await page.setContent('<!doctype html><html lang="en"><div id="partnerPortalView"></div><section id="partnerHotelWorkspaceView" hidden></section><dialog id="partnerHotelWorkspaceReview"></dialog></html>');
  await page.evaluate(({dto,mode})=>{
    const w=window as any;w.__historyCalls=[];w.getCurrentLanguage=()=> 'en';
    const row={fulfillment_id:'40000000-0000-4000-8000-000000000011',booking_id:'40000000-0000-4000-8000-000000000012',hotel_id:dto.hotel_id,arrival_date:'2026-02-01',departure_date:'2026-02-03',nights:2,num_adults:2,num_children:0,total_price:200,base_price:180,final_price:200,extras_price:20,selected_extras:[],room_type_id:null,room_type_name:{en:'Historic room'},rate_plan_id:null,rate_plan_name:{},cancellation_policy_type:null,room_inventory_units:null,status:'cancelled',currency:'EUR'};
    w.getSupabase=()=>({rpc:async(name:string,args:any)=>{
      w.__historyCalls.push({name,args});
      if(name==='hotel_v2_partner_get_workspace_114493')return {data:structuredClone(dto)};
      if(name==='hotel_v2_public_request_capability_114497')return {data:{
        contract_version:'hotels_v2_public_request_only_capability_114497_v1',hotel_id:dto.hotel_id,can_submit:false}};
      if(name==='partner_get_hotel_booking_operational_context'){
        if(mode==='denied')return {error:{code:'42501',message:'denied'}};
        if(mode==='foreign')return {data:[{...row,hotel_id:'11111111-1111-4111-8111-111111111111'}]};
        return {data:[row,{...row,booking_id:'40000000-0000-4000-8000-000000000013',arrival_date:'2026-08-01',departure_date:'2026-08-03',status:'completed',room_type_name:{}}]};
      }
      if(name==='hotel_v2_partner_pending_requests_114497')return {data:{contract_version:'hotels_v2_partner_pending_requests_114497_v1',partner_id:dto.partner.id,hotel_id:dto.hotel_id,requests:[]}};
      return {error:{code:'PGRST202',message:'optional read unavailable'}};
    }});
  },{dto,mode});
  for(const path of ['admin/hotels-v2-workspace-core.js','js/hotels-v2-partner-workspace-core.js','js/hotels-v2-partner-workspace-repository.js','js/hotels-v2-workspace-help.js','js/hotels-v2-partner-workspace.js'])await page.addScriptTag({path});
  await page.evaluate(async d=>{await (window as any).HotelsV2PartnerWorkspace.open({partnerId:d.partner.id,assignment:{assignment_id:d.assignment.id,hotel_id:d.hotel_id}});},dto);
  await page.locator('[data-phw-section="bookings"]').first().click();
  const history=page.locator('[data-phw-booking-history]');
  await expect(history).toHaveCount(1);
  await expect(page.locator('[data-phw-existing-flow="bookings"]')).toBeVisible();
  expect(await page.evaluate(()=> (window as any).__historyCalls.filter((x:any)=>x.name==='partner_get_hotel_booking_operational_context').length)).toBe(0);
  await history.locator('summary').click();
  await history.locator('[name="from"]').fill('2026-01-01');await history.locator('[name="to"]').fill('2026-12-31');
  await history.locator('[data-phw-history-form] button').click();
  if(mode==='ok'){
    await expect(history.locator('[data-phw-history-row]')).toHaveCount(2);
    await expect(history).toContainText('Historic room');
    await expect(history).toContainText('2026-02-01');
    await history.locator('[data-phw-history-filter]').selectOption('cancelled');
    await expect(history.locator('[data-phw-history-row]:visible')).toHaveCount(1);
    await history.locator('[data-phw-history-search]').fill('not-found');
    await expect(history.locator('[data-phw-history-no-matches]')).toBeVisible();
    await history.locator('[data-phw-history-search]').fill('2026-02-01');
    await expect(history.locator('[data-phw-history-row]:visible')).toHaveCount(1);
  }else{
    await expect(history.locator('[data-phw-history-feedback]')).toContainText('unavailable');
    await expect(history.locator('[data-phw-history-row]')).toHaveCount(0);
  }
  const calls=await page.evaluate(()=> (window as any).__historyCalls);
  const reads=calls.filter((x:any)=>x.name==='partner_get_hotel_booking_operational_context');
  expect(reads).toHaveLength(1);
  expect(reads[0].args).toEqual({p_partner_id:dto.partner.id,p_booking_ids:null,p_hotel_ids:[dto.hotel_id],p_start_date:'2026-01-01',p_end_date:'2026-12-31',p_limit:1000});
  expect(calls.filter((x:any)=>x.name==='hotel_v2_partner_pending_requests_114497')).toEqual([]);
  await page.locator('[data-phw-section="payments"]').first().click();
  const payments=page.locator('[data-phw-panel="payments"]');
  await expect(payments.locator('.phw-payment-policy')).toBeVisible();
  await expect(payments.locator('[data-booking-id], [data-phw-stripe-connection]')).toHaveCount(0);
  expect(calls.filter((x:any)=>/apply|accept_request|decline_request|submit|create_quote|begin_booking/.test(x.name))).toEqual([]);
});

for(const status of ['payment_pending','expired'] as const) test('Guest private lookup shows fee state '+status,async({page})=>{
  await mountMock(page,{gateOff:true,statusAfterSubmit:status,lang:'pl'});
  await page.locator('[data-hotel-request-lookup-114497] summary').click();
  await page.locator('[data-prior-request-reference]').fill(ORDER);
  await page.locator('[data-prior-request-code]').fill('a'.repeat(64));
  await page.locator('[data-prior-request-form] button').click();
  await expect(page.locator('[data-prior-request-feedback]')).toContainText(status==='payment_pending'?'Partner zaakceptował termin':'Termin płatności minął');
  await expect(page.locator('[data-prior-request-feedback]')).not.toContainText('Twój pobyt został potwierdzony');
  const calls:string[]=await page.evaluate(()=>(window as any).__rpcCalls);
  expect(calls).toEqual(['hotel_v2_public_request_context_114497','hotel_v2_public_booking_status_114494']);
});

test('dates automatically produce a price before contact details, one submission control',async({page})=>{
  await mountMock(page);
  await page.locator('[name="arrival_date"]').fill('2027-04-10');
  await page.locator('[name="departure_date"]').fill('2027-04-12');
  await expect(page.locator('[data-request-total]')).toContainText('200');
  await expect(page.locator('[data-request-fee]')).toContainText('20');
  await expect(page.locator('[data-request-preview]')).toHaveCount(0);
  await expect(page.locator('[data-request-status]')).toBeHidden();
  await expect(page.locator('[data-save-private-receipt]')).toBeHidden();
  await expect(page.locator('[data-request-form] button:visible')).toHaveCount(1);
});
test('codes are capability gated, server coupon preview and canonical referral are bound',async({page})=>{
  await mountMock(page,{codesEnabled:true});
  await enterDates(page);
  await expect(page.locator('[data-request-total]')).toContainText('200');
  await page.locator('[data-request-codes] summary').click();
  await page.locator('[name="coupon_code"]').fill('promo');
  await page.locator('[name="referral_code"]').fill('friendcode');
  await expect(page.locator('[data-request-total]')).toContainText('197');
  await expect(page.locator('[data-request-discount]')).toContainText('3');
  await expect(page.locator('[data-request-fee]')).toContainText('20');
  await expect(page.locator('[data-request-submit]')).toBeEnabled();
  await page.locator('[data-request-submit]').click();
  await expect(page.locator('[data-request-feedback]')).toContainText(ORDER);
  expect(await page.evaluate(()=>(window as any).__customer)).toMatchObject({phone:'+35722000000',referral_code:'FriendCode',referral_source:'manual'});
  await expect(page.locator('[data-request-fields]')).toBeHidden();
});
test('invalid promo blocks begin rather than silently dropping discount',async({page})=>{
  await mountMock(page,{codesEnabled:true,couponInvalid:true});
  await enterDates(page);
  await page.locator('[data-request-codes] summary').click();
  await page.locator('[name="coupon_code"]').fill('bad');
  await expect(page.locator('[data-request-feedback]')).toContainText('Kod promocyjny jest nieprawidłowy');
  await expect(page.locator('[data-request-submit]')).toBeDisabled();
  expect(await page.evaluate(()=>(window as any).__rpcCalls)).not.toContain('hotel_v2_public_begin_request_114497');
});

test.describe('One property workspace and shared stay calendar',()=>{
  test.use({hasTouch:true});
  for (const [width,lang] of [[320,'pl'],[390,'en'],[414,'he'],[1440,'en']] as const) {
    test(`Stay desk · ${width}px ${lang}`,async({page},testInfo)=>{
      const dto=JSON.parse(readFileSync('tests/integration/fixtures/hotels-v2-114492-synthetic-workspace.json','utf8'));
      await page.setViewportSize({width,height:844});
      await page.clock.setFixedTime(new Date(dto.availability.from+'T09:00Z'));
      await page.setContent(`<!doctype html><html lang="${lang}"><style>body{margin:0}*{box-sizing:border-box}</style><body class="partners-page"><div id="partnerPortalView"></div><section class="partner-hotel-workspace" id="partnerHotelWorkspaceView" hidden></section><dialog id="partnerHotelWorkspaceReview"></dialog></body></html>`);
      await page.addStyleTag({path:'partners/hotels-v2-workspace.css'});
      await page.evaluate(({dto,lang})=>{
        const w=window as any;w.getCurrentLanguage=()=>lang;w.__writes=[];w.__stays=[];w.__actions=[];
        const a=dto.assignment;
        const upper=dto.rooms[0].id,lower=dto.rooms[1].id;
        w.getSupabase=()=>({rpc:async(name:string,args:any)=>{
          if(name==='hotel_v2_partner_get_workspace_114493')return {data:structuredClone(dto)};
          if(name==='ce_hotel_approval')return {data:{hotel_id:dto.hotel_id,partner_id:dto.partner.id,assignment_id:a.id,permission_version:a.permission_version,approval_required:false,revision:'11111111-1111-4111-8111-111111111111'}};
          if(name==='ce_partner_reservations'){
            if(args.p_access!==a.access_snapshot_token)return {error:{code:'42501'}};
            const {detail,action,stamp}=args.p_data;
            if(args.p_op==='week')return {data:{hotel:dto.hotel_id,stays:[]}};
            const previous=w.__stays[0]||{};
            const entry={...previous,...detail,total:detail.total??240,version:'v2',id:'manual-qa',active:action!=='cancel'};
            const reply={hotel:dto.hotel_id,stamp:'verified',immediate:!!args.p_revision,summary:entry,action,target:entry.id};
            if(args.p_op==='review')return {data:reply};
            if(args.p_op==='save'&&stamp===reply.stamp){
              w.__stays=[entry];w.__actions.push(action);return {data:{...reply,ticket:'saved'}};
            }
          }
          if(name==='ce_partner_stay_desk'){
            if(args.p_access!==a.access_snapshot_token)return {error:{code:'42501'}};
            if(args.p_op==='rules')return {data:{body:{house:{en:'Quiet hours'}},minimum:2,rates:[{type:'non_refundable',name:{en:'Standard'}}],revision:null}};
            if(args.p_op==='month'){
              const m=structuredClone(dto.availability), delta=(Date.parse(args.p_data.start)-Date.parse(m.from))/86400000;
              const shift=(s:string)=>new Date(Date.parse(s)+delta*86400000).toISOString().slice(0,10);
              m.from=args.p_data.start;m.to='2026-09-30';
              for(const key of ['cells','product_cells']){
                for(const row of m[key])row.stay_date=shift(row.stay_date);
                m[key]=m[key].filter((r:any)=>r.stay_date<=m.to);
              }
              for(const b of m.unmapped_booking_blockers){b.arrival_date=shift(b.arrival_date);b.departure_date=shift(b.departure_date);}
              return {data:{month:m,reservations:{hotel:dto.hotel_id,stays:structuredClone(w.__stays),online:[],pending:[]},external:{[upper]:[],[lower]:['2026-09-23']},manual:[[upper,'2026-09-24']]}};
            }
            if(args.p_op==='save')w.__writes.push(args);
            return {data:{kind:args.p_data.kind,hotel:dto.hotel_id,immediate:!!args.p_revision,stamp:'review-1',id:'saved'}};
          }
          return {error:{code:'PGRST202'}};
        }});
      },{dto,lang});
      for(const path of ['admin/hotels-v2-workspace-core.js','js/hotels-v2-partner-workspace-core.js','js/hotels-v2-partner-workspace-repository.js','js/hotels-v2-workspace-help.js','js/hotels-v2-partner-workspace.js']) await page.addScriptTag({path});
      await page.evaluate(async d=>{await (window as any).HotelsV2PartnerWorkspace.open({partnerId:d.partner.id,assignment:{assignment_id:d.assignment.id,hotel_id:d.hotel_id}});},dto);
      const nav=(id:string)=>page.locator(`[data-phw-section="${id}"]:visible`).first();
      const noOverflow=async()=>expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
      await nav('calendar_availability').tap();
      await expect(page.locator('[data-phw-calendar-grid]:visible')).toHaveCount(2);
      await expect(page.locator('[data-kind=ical][data-ce-night]')).toBeDisabled();
      await noOverflow();
      const photo=async(name:string)=>page.screenshot({path:testInfo.outputPath(name+'.png')});
      await photo('calendar');
      const bottom = await page.locator('[data-phw-calendar-grid]').last().evaluate(r=>r.getBoundingClientRect().bottom);
      const visibleHeight = await page.evaluate(()=>document.querySelector('.phw-mobile-nav')?.getBoundingClientRect().top || innerHeight);
      expect(bottom).toBeLessThanOrEqual(visibleHeight);
      const first=page.locator('[data-stay-action=block][data-ce-night="2026-09-23"]');
      await first.tap();
      const box=page.locator('dialog.ce-stay-dialog[open]');
      await expect(box).toBeVisible();
      await box.locator('[name=end]').fill('2026-09-25');
      await box.locator('[type=submit]').tap();
      await expect(box.locator('[data-summary]')).toContainText('2026-09-25');
      await photo('review');
      await box.locator('[data-dismiss]').tap();
      expect(await page.evaluate(()=>(window as any).__writes)).toEqual([]);
      await page.locator('[data-stay-action=release]').tap();
      await box.locator('[type=submit]').tap();
      await expect(box.locator('[data-summary]')).toContainText('2026-09-25');
      await box.locator('[type=submit]').tap();
      await expect(box).toHaveCount(0);
      await expect(page.locator('[data-phw-calendar-grid]:visible')).toHaveCount(2);
      await page.locator('[data-stay-action=block][data-ce-night="2026-09-23"]').tap();
      await box.locator('[data-res-new]').tap();
      const dlg=page.locator('dialog.ce-res-dialog[open]');
      const submit=dlg.locator('[type=submit]');
      await expect(dlg.locator('[name=room]')).toHaveValue(dto.rooms[0].id);
      await expect(dlg.locator('[name=start]')).toHaveValue('2026-09-23');
      await expect(dlg.locator('[name=end]')).toHaveValue('2026-09-25');
      await dlg.locator('[name=name]').fill('Guest QA');
      await photo('manual');
      await noOverflow();
      expect(await dlg.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
      await submit.tap();
      await expect(dlg.locator('.ce-res-recap')).toContainText('240');
      expect(await page.evaluate(()=>(window as any).__actions)).toEqual([]);
      await dlg.locator('[data-res-back]').tap();
      await expect(dlg.locator('[name=name]')).toHaveValue('Guest QA');
      await submit.tap();await submit.tap();
      const linked=page.locator('[data-ce-night][data-res-id]');
      await expect(linked).toHaveCount(2);
      await linked.first().tap();
      await dlg.locator('[data-res-op=edit]').tap();
      await dlg.locator('[name=room]').selectOption(dto.rooms[1].id);
      await dlg.locator('[name=start]').fill('2026-09-26');
      await dlg.locator('[name=end]').fill('2026-09-29');
      await dlg.locator('[name=total]').fill('359.75');
      await submit.tap();await submit.tap();
      await expect(linked).toHaveCount(3);
      await expect(linked.first()).toHaveAttribute('data-ce-room',dto.rooms[1].id);
      if(!await nav('bookings').count())await page.locator('[data-phw-more]:visible').tap();
      await nav('bookings').tap();
      const stay=page.locator('.ce-res-card').first();
      await expect(stay).toContainText('Guest QA');
      await noOverflow();await photo('bookings');
      await linked.first().tap();
      await dlg.locator('[data-res-op=cancel]').tap();
      await dlg.locator('[name=reason]').fill('QA cancellation');
      await submit.tap();await photo('cancel');await submit.tap();
      await expect(page.locator('[data-res-list] details')).toHaveCount(1);
      await expect(linked).toHaveCount(0);
      expect(await page.evaluate(()=>(window as any).__actions)).toEqual(['add','edit','cancel']);
      await page.locator('[data-res-new][data-ce-night]').first().tap();
      await expect(dlg).toBeVisible();
      await dlg.locator('[data-dismiss]').tap();
      await nav('property_content').tap();
      const city=page.locator('input[name=city]');
      await city.fill('Local edit');
      await page.locator('[data-phw-property-tab=rooms]').tap();
      await expect(page.locator('.phw-room-card:visible')).toHaveCount(2);
      await noOverflow();
      await page.locator('[data-phw-room-edit=content]').first().tap();
      await expect(page.locator('[data-phw-room-form=content]')).toBeVisible();
      await page.locator('[data-phw-property-tab=policies]').tap();
      await page.locator('[data-notes-lang=pl]').tap();
      await page.locator('textarea[name=cancellation_pl]').fill('Napisz przed przyjazdem.');
      await noOverflow();
      await photo('policies');
      await page.locator('[data-stay-notes] [type=submit]').tap();
      await expect(box.locator('[data-summary]')).toContainText('Napisz przed przyjazdem.');
      await box.locator('[type=submit]').tap();
      await expect(box).toHaveCount(0);
      await page.locator('[data-phw-property-tab=content]').tap();
      await expect(city).toHaveValue('Local edit');
      const writes=await page.evaluate(()=>(window as any).__writes);
      expect(writes).toHaveLength(2);
      expect(writes[0].p_revision).toBeTruthy();
      expect(writes[0].p_data).toMatchObject({kind:'release',detail:{room:dto.rooms[0].id,start:'2026-09-24',end:'2026-09-25'},stamp:'review-1'});
      expect(writes[1].p_data).toMatchObject({kind:'notes',detail:{house:{en:'Quiet hours'},cancellation:{pl:'Napisz przed przyjazdem.'}}});
    });
  }
});

