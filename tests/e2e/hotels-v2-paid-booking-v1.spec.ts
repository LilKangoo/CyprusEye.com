import {test,expect} from '@playwright/test';
const P='9b6d99a0-923a-4fbc-be54-c066e856e6ca',ROOM='10000000-0000-4000-8000-000000000001',RATE='10000000-0000-4000-8000-000000000002',PLAN='10000000-0000-4000-8000-000000000003',ORDER='10000000-0000-4000-8000-000000000004';
const checkout='https://checkout.stripe.com/c/pay/cs_Synthetic';
async function mount(page:any,mode='B',enabled=true,available=true,publicSurface=false,fee=false,rooms=false,seasonal=false){
 await page.route('https://checkout.stripe.com/**',(r:any)=>r.fulfill({status:204}));
 await page.setContent('<section id="fixture"></section>');
 if(publicSurface){await page.addStyleTag({path:'assets/css/hotels-v2-request.css'});await page.addScriptTag({path:'js/hotel-booking-ui.js'});await page.evaluate(()=>{const l=document.createElement('link');l.href='/assets/css/hotels-v2-request.css?v=20270102sea';document.head.append(l);});}
 await page.addScriptTag({path:'js/hotels-v2-public-request-114497.js'});
 await page.addScriptTag({path:'js/hotels-v2-paid-booking-v1.js'});
 await page.evaluate(async ({P,ROOM,RATE,PLAN,ORDER,mode,enabled,available,checkout,publicSurface,fee,rooms,seasonal}:any)=>{
  const w=window as any,A=w.HotelsV2PublicRequest114497,api=w.HotelsV2PaidBookingV1,R=api.RPC;
  const q={contract_version:'hotels_public_booking_114494_v1',hotel_id:P,arrival_date:'2027-10-10',departure_date:'2027-10-12',adults:2,child_ages:[],allocation:[{room_type_id:ROOM,room_rate_id:RATE,rate_plan_id:PLAN,units:1,allocated_guests:2,pricing_guests:2,room_version:1,rate_version:1,stay_total:200,nightly_breakdown:[]}],mode,calendar_ready:mode!=='A',available,currency:'EUR',base_total:200,extras_total:0,extras:[],gross:200,due_now:mode==='C'?200:fee?20:0,due_to_partner:mode==='C'?0:mode==='B'&&!fee?200:180};
  const context={contract_version:'hotels_v2_public_request_context_114497_v1',hotel_id:P,can_submit:true,minimum_stay_nights:2,maximum_stay_nights:365,currency:'EUR',children_policy:'minimum_age',minimum_child_age:15,rooms:[{id:ROOM,code:'ground',name_i18n:{en:'Ground'},max_occupancy:4,children_policy_override:null,minimum_child_age_override:null}],allocation_rules:[{min_guest_count:1,max_guest_count:4,allocation_mode:'customer_choice'},{min_guest_count:5,max_guest_count:8,allocation_mode:'required_bundle'}],extras:[],booking_codes_version:'hotels_v2_mode_a_codes_v1',booking_gate_snapshot_version:'hotels_v2_gate_snapshot_v1',paid_enabled:enabled,auto_enabled:mode==='B'&&enabled};
  const other='20000000-0000-4000-8000-000000000022';
  if(rooms)context.rooms.push({...context.rooms[0],id:other,code:'upper',name_i18n:{en:'Upper'}});
  if(seasonal)Object.assign(context.rooms[0],{stay_limits:[{start:'2027-10-18',end:'2027-10-21',minimum:4}]});
  let activeQuote=q;const withCoupon=(request:any)=>request?.coupon_code?{...q,coupon_code:request.coupon_code,discount_amount:20,pre_discount_total:200,gross:180,due_to_partner:160}:q;
  w.__paidCalls=[];const receipt=(confirmed=false)=>({order_id:ORDER,mode,status:confirmed||(mode==='B'&&!fee)?'confirmed':mode==='A'?'request_pending':'payment_pending',payment_required:mode==='C'||fee,hold_expires_at:mode!=='C'&&!fee?null:new Date(Date.now()+60000).toISOString(),checkout_url:mode!=='C'||confirmed?null:checkout,quote:activeQuote});
  const client={rpc:async(name:string,args:any)=>{w.__paidCalls.push(name);
    if(name==='ce_guest_stay_info')return {data:{body:{}}};
    if(rooms&&name==='ce_hotel_room_media')return {data:{
      [ROOM]:{description:{en:'Ground terrace'},photos:['https://images.invalid/shared','https://images.invalid/ground']},
      [other]:{description:{en:'Upper balcony'},photos:['https://images.invalid/shared','https://images.invalid/upper']}
    }};
    if(name==='validate_referral_code_public')return {data:{ok:true,referral_code:'CANONICAL'}};if(name===R.capability)return {data:{contract_version:'hotels_v2_paid_capability_v1',hotel_id:P,enabled}};if(name===R.autoCapability)return {data:{contract_version:'hotels_stage42_auto_capability_v1',hotel_id:P,enabled:mode==='B'&&enabled}};if(name===A.RPC.context)return {data:context};if(rooms&&name==='ce_ical_busy_nights')return {data:{[ROOM]:['2027-10-10','2027-10-14','2027-10-16'],[other]:['2027-10-12','2027-10-15','2027-10-16']}};
    if(w.__embed&&name==='ce_begin_hotel_web_checkout')return {data:{...receipt(),web_checkout:true,session_ready:true}};
    if(w.__embed&&name===R.status)return {data:{...receipt(),status:w.__closed?'expired':'payment_pending',web_checkout:!w.__closed,session_ready:!w.__closed}};
    if(name===R.options){activeQuote=withCoupon(args.p_request);
    if(rooms){const id=args.p_request.room_type_id,ok=id===other;return {data:{contract_version:'hotels_v2_paid_options_v1',quote:{...q,available:ok,allocation:[{...q.allocation[0],room_type_id:id}]},route:ok?'paid':null,can_submit:ok}};}return {data:{contract_version:'hotels_v2_paid_options_v1',quote:activeQuote,route:available?(mode==='A'?'request':mode==='B'&&!fee?'auto':'paid'):null,can_submit:available}};}if(name===(mode==='A'?R.quoteA:mode==='B'&&!fee?R.quoteAuto:R.quotePaid))return {data:{quote_id:ORDER,lookup_token:'a'.repeat(64),quote:withCoupon(args.p_request)}};if(name===(mode==='A'?R.beginA:mode==='B'&&!fee?R.beginAuto:R.beginPaid)){w.__paidCustomer=args.p_customer;return {data:receipt()};}if(name===R.status&&fee)return {data:{...receipt(),checkout_url:checkout}};if(name===R.status)return {data:mode==='A'?{...receipt(),status:'payment_pending',payment_required:true,hold_expires_at:new Date(Date.now()+60000).toISOString(),checkout_url:checkout,quote:{...q,due_now:20}}:receipt(true)};throw Error('unexpected RPC '+name);}};
  if(w.__embed){
    Object.assign(client,{functions:{invoke:async()=>({data:{clientSecret:'cs_live_TEST_secret_test'}})}});
    w.Stripe=()=>({initCheckoutElementsSdk:()=>({
      loadActions:async()=>({type:'success',actions:{}}),
      createPaymentElement:()=>{const hooks:any={};return {
        on:(k:string,f:any)=>hooks[k]=f,mount:(host:HTMLElement)=>{host.textContent='Card entry';hooks.ready()},destroy:()=>{}
      }}
    })});
  }
  w.__paidMounted=publicSurface?(await w.CE_HOTEL_BOOKING_UI.mountPublicPilotBooking({hotel:{id:P},target:document.querySelector('#fixture'),supabase:client,lang:'en'}))==='paid':!!await api.mount({hotelId:P,target:document.querySelector('#fixture'),client,lang:'en'});
 },{P,ROOM,RATE,PLAN,ORDER,mode,enabled,available,checkout,publicSurface,fee,rooms,seasonal});
}
async function fill(page:any){const f=page.locator('[data-paid-form]');await f.locator('[name=name]').fill('Synthetic Guest');await f.locator('[name=email]').fill('guest@example.invalid');await f.locator('[name=phone]').fill('+357 22 000 000');await f.locator('[name=arrival_date]').fill('2027-10-10');await f.locator('[name=departure_date]').fill('2027-10-12');await page.locator('[data-paid-preview]').click();return f;}
for(const mode of ['A','B','C'])test('paid widget routes '+mode+' and uses exact amounts',async({page})=>{
 await mount(page,mode);await fill(page);await expect(page.locator('[data-paid-submit]')).toBeEnabled();
 if(mode!=='A'){await expect(page.locator('[data-paid-feedback]')).toContainText('Pay online now: €'+(mode==='B'?'0.00':'200.00'));await expect(page.locator('[data-paid-feedback]')).toContainText('Pay the Hotel separately: €'+(mode==='B'?'200.00':'0.00'));}
 await page.locator('[data-paid-submit]').click();await expect(page.locator('[data-paid-receipt]')).toBeVisible();await expect(page.locator('[data-paid-submit]')).toBeDisabled();
 if(mode==='A'){await expect(page.locator('[data-paid-feedback]')).toContainText('Awaiting');await expect(page.locator('[data-paid-checkout]')).toBeHidden();await page.locator('[data-paid-status]').click();await expect(page.locator('[data-paid-feedback]')).toContainText('Awaiting verified payment');await expect(page.locator('[data-paid-checkout]')).toHaveAttribute('href',checkout);}else if(mode==='B'){await expect(page.locator('[data-paid-feedback]')).toContainText('Your stay is confirmed');await expect(page.locator('[data-paid-checkout]')).toBeHidden();}else{await expect(page.locator('[data-paid-checkout]')).toHaveAttribute('href',checkout);await expect(page.locator('[data-paid-feedback]')).toContainText('Awaiting verified payment');await page.locator('[data-paid-status]').click();await expect(page.locator('[data-paid-feedback]')).toContainText('Your stay is confirmed');await expect(page.locator('[data-paid-checkout]')).toBeHidden();}
 const calls=await page.evaluate(()=>(window as any).__paidCalls);expect(calls.filter((n:string)=>n.includes('begin_'))).toEqual([mode==='A'?'hotel_v2_public_begin_request_114497':mode==='B'?'hotel_v2_public_begin_auto_booking_stage42':'hotel_v2_public_begin_paid_booking_v1']);
});
test('closed dates never enable submit or issue quote',async({page})=>{await mount(page,'B',true,false);await fill(page);await expect(page.locator('[data-paid-submit]')).toBeDisabled();expect(await page.evaluate(()=>(window as any).__paidCalls)).not.toContain('hotel_v2_public_create_paid_quote_v1');});
test('disabled paid gate preserves A fallback and paid status lookup',async({page})=>{await mount(page,'C',false);await expect(page.locator('[data-paid-form]')).toHaveCount(0);expect(await page.evaluate(()=>(window as any).__paidMounted)).toBe(false);await page.locator('[data-hotel-paid-lookup-v1] summary').click();const form=page.locator('[data-paid-lookup]');await form.locator('[name=reference]').fill(ORDER);await form.locator('[name=code]').fill('a'.repeat(64));await form.locator('button').click();await expect(page.locator('[data-paid-lookup-feedback]')).toContainText('Your stay is confirmed');expect(await page.evaluate(()=>(window as any).__paidCalls)).toEqual(['hotel_v2_public_paid_capability_v1','hotel_v2_public_auto_capability_stage42','hotel_v2_public_booking_status_114494']);});

test('mixed A keeps the existing referral input and submits its canonical code',async({page})=>{
 await mount(page,'A');await fill(page);await page.locator('[data-paid-codes] summary').click();await page.locator('[name=referral_code]').fill('SAVE');
 await page.locator('[data-paid-preview]').click();await expect(page.locator('[data-paid-submit]')).toBeEnabled();await page.locator('[data-paid-submit]').click();
 await expect(page.locator('[data-paid-receipt]')).toBeVisible();
 expect(await page.evaluate(()=>(window as any).__paidCustomer)).toMatchObject({referral_code:'CANONICAL',referral_source:'manual'});
});
test('automatic B does not silently discard a referral code',async({page})=>{
 await mount(page,'B');await fill(page);await page.locator('[data-paid-codes] summary').click();await page.locator('[name=referral_code]').fill('SAVE');
 await page.locator('[data-paid-preview]').click();await expect(page.locator('[data-paid-feedback]')).toContainText('does not support codes');await expect(page.locator('[data-paid-submit]')).toBeDisabled();
 await page.locator('[name=referral_code]').fill('');await page.locator('[data-paid-preview]').click();await expect(page.locator('[data-paid-submit]')).toBeEnabled();
});

test('combined A checks price automatically and ignores contact-only edits',async({page})=>{
 await mount(page,'A');
 const f=page.locator('[data-paid-form]');
 await f.locator('[name=arrival_date]').fill('2027-10-10');
 await f.locator('[name=departure_date]').fill('2027-10-12');
 await expect(page.locator('[data-paid-submit]')).toBeEnabled();
 await expect(page.locator('[data-paid-feedback]')).toContainText('Booking fee after acceptance: €20.00');
 const count=await page.evaluate(()=>(window as any).__paidCalls.filter((n:string)=>n==='hotel_v2_public_paid_options_v1').length);
 expect(count).toBe(1);
 await f.locator('[name=name]').fill('Synthetic Guest');
 await f.locator('[name=email]').fill('guest@example.invalid');await f.locator('[name=phone]').fill('+357 22 000 000');
 await expect(page.locator('[data-paid-submit]')).toBeEnabled();
 expect(await page.evaluate(()=>(window as any).__paidCalls.filter((n:string)=>n==='hotel_v2_public_paid_options_v1').length)).toBe(count);
 await f.locator('[name=departure_date]').fill('2027-10-13');
 await expect(page.locator('[data-paid-submit]')).toBeDisabled();
});
test('combined form retains entered child ages when guest counts change',async({page})=>{
 await mount(page,'A');const f=page.locator('[data-paid-form]');
 await f.locator('[name=children]').fill('1');await f.locator('[data-request-child-age]').fill('16');
 await f.locator('[name=adults]').fill('3');
 await expect(f.locator('[data-request-child-age]')).toHaveValue('16');
 await f.locator('[name=children]').fill('2');
 await expect(f.locator('[data-request-child-age]').first()).toHaveValue('16');
 await expect(f.locator('[data-request-child-age]').last()).toHaveValue('');
});


test('public combined form uses one automatic action, collapsible independent codes and no old lookup',async({page})=>{
 await mount(page,'A',true,true,true);
 const f=page.locator('[data-paid-form]');
 await expect(f).toHaveAttribute('data-modern-booking','true');
 await expect(page.locator('[data-paid-preview],[data-paid-lookup],[data-hotel-paid-lookup-v1]')).toHaveCount(0);
 await expect(f.locator('button[type=submit]')).toHaveCount(1);
 await expect(f.locator('[name=coupon_code]')).toBeHidden();
 await f.locator('[data-paid-codes] summary').click();
 await expect(f.locator('[name=coupon_code]')).toBeVisible();
 await expect(f.locator('[name=referral_code]')).toBeVisible();
 await f.locator('[name=name]').fill('Synthetic Guest');
 await f.locator('[name=email]').fill('guest@example.invalid');await f.locator('[name=phone]').fill('+357 22 000 000');
 await f.locator('[name=arrival_date]').fill('2027-10-10');
 await f.locator('[name=departure_date]').fill('2027-10-12');
 await expect(f.locator('[data-paid-total]')).toContainText('200.00');
 await f.locator('[name=coupon_code]').fill('PROMO');
 await expect(f.locator('[data-paid-total]')).toContainText('180.00');
 await f.locator('[name=referral_code]').fill('SAVE');
 await expect(f.locator('[data-paid-submit]')).toBeEnabled();
 await f.locator('[data-paid-submit]').click();
 await expect(page.locator('[data-paid-receipt]')).toBeVisible();
 expect(await page.evaluate(()=>(window as any).__paidCustomer)).toMatchObject({email:'guest@example.invalid',referral_code:'CANONICAL',referral_source:'manual'});
 expect((await page.evaluate(()=>(window as any).__paidCalls)).filter((name:string)=>name.includes('begin_'))).toEqual(['hotel_v2_public_begin_request_114497']);
});

for(const mode of ['A','B','C'])test('public guest submission keeps account optional and shows verified receipt '+mode,async({page})=>{
 await mount(page,mode,true,true,true);
 const f=page.locator('[data-paid-form]');
 await f.locator('[name=name]').fill('Synthetic Guest');
 await f.locator('[name=email]').fill('guest@example.invalid');await f.locator('[name=phone]').fill('+357 22 000 000');
 await f.locator('[name=arrival_date]').fill('2027-10-10');
 await f.locator('[name=departure_date]').fill('2027-10-12');
 await expect(f.locator('[data-paid-submit]')).toBeEnabled();
 const navigate=mode==='C'?page.waitForRequest(checkout):null;
 await f.locator('[data-paid-submit]').click();
 if(navigate)expect((await navigate).isNavigationRequest()).toBe(true);
 const receipt=page.locator('[data-hotel-v2-account-receipt]');
 await expect(receipt).toBeVisible();
 if(mode==='C')await receipt.locator('summary').click();
 await expect(receipt).toContainText(ORDER);
 await expect(receipt).toContainText('200.00');
 await expect(receipt).toContainText('Ground');
 await expect(receipt.getByRole('link',{name:'My Orders & Bookings'})).toHaveAttribute('href','/achievements.html?section=reservations');
 await expect(receipt.getByRole('button',{name:'Create account'})).toBeVisible();
 await expect(page.locator('[data-paid-download]')).toBeHidden();
 await expect(page.locator('[data-paid-lookup]')).toHaveCount(0);
 if(mode==='C'){await expect(page.locator('[data-paid-checkout]')).toHaveAttribute('href',checkout);await expect(page.locator('[data-paid-status]')).toBeVisible();}
 else{await expect(page.locator('[data-paid-checkout]')).toBeHidden();await expect(page.locator('[data-paid-status]')).toBeHidden();}
 const calls=await page.evaluate(()=>(window as any).__paidCalls);
 expect(calls.filter((n:string)=>n.includes('begin_'))).toHaveLength(1);
});

test('direct account receipt downloads an A4 PDF in PL, EN and HE',async({page})=>{
 const fs=await import('node:fs/promises');
 const origin='https://receipt.example.invalid';
 const files:Record<string,string>={'/js/hotels-v2-customer-account.js':'js/hotels-v2-customer-account.js','/js/hotels-v2-customer-pdf.js':'js/hotels-v2-customer-pdf.js','/assets/cyprus_logo-128.png':'assets/cyprus_logo-128.png'};
 await page.route(origin+'/**',async route=>{
  const pathname=new URL(route.request().url()).pathname;
  if(pathname==='/'){await route.fulfill({contentType:'text/html',body:'<!doctype html><html><body></body></html>'});return;}
  if(files[pathname]){await route.fulfill({contentType:pathname.endsWith('.png')?'image/png':'text/javascript',body:await fs.readFile(files[pathname])});return;}
  await route.abort();
 });
 await page.goto(origin+'/');
 for(const lang of ['pl','en','he']){
  const result=await page.evaluate(async({lang,ORDER})=>{
   const moduleUrl='/js/hotels-v2-customer-pdf.js';
   const pdf=await import(moduleUrl);
   const booking={hotel_v2:true,payment_verified:true,order_id:ORDER,status:'request_pending',title:'Synthetic property / מלון לדוגמה',date:'2027-01-01',departure_date:'2027-01-10',nights:9,people:2,rooms:'Apartament / דירה',customer_name:'Łukasz / אורח',customer_email:'guest@example.invalid',price:648,currency:'EUR',base_total:650,extras_total:20,discount_amount:22,coupon_code:'TEST',due_now:null,due_to_partner:null};
   const blob=await pdf.makeHotelBookingPdf(booking,lang);
   const data=new Uint8Array(await blob.arrayBuffer());const str=new TextDecoder('latin1').decode(data);
   const link=document.createElement('a');link.textContent='download';link.href=URL.createObjectURL(blob);link.download='CyprusEye-'+lang+'.pdf';document.body.append(link);
   return {type:blob.type,size:blob.size,header:str.slice(0,8),pageCount:Number(str.match(/\/Count (\d+)/)?.[1]),xref:str.slice(Number(str.match(/startxref\n(\d+)/)?.[1]),Number(str.match(/startxref\n(\d+)/)?.[1])+4)};
  },{lang,ORDER});
  expect(result.type).toBe('application/pdf');expect(result.size).toBeGreaterThan(10000);expect(result.header).toBe('%PDF-1.4');expect(result.pageCount).toBeGreaterThan(0);expect(result.xref).toBe('xref');
  const pending=page.waitForEvent('download');await page.getByText('download',{exact:true}).click();
  const download=await pending;expect(download.suggestedFilename()).toBe('CyprusEye-'+lang+'.pdf');
  await page.evaluate(()=>{const a=document.querySelector('a');if(a){URL.revokeObjectURL(a.href);a.remove();}});
 }
});

test('native hotel order popup remains visible outside hidden admin views and preserves verified status',async({page})=>{
 const fs=await import('node:fs/promises');
 const adminHtml=await fs.readFile('admin/dashboard.html','utf8');
 const start=adminHtml.indexOf('<!-- Hotel Booking Details Modal -->');
 const end=adminHtml.indexOf('<!-- Global Transport Pair Pricing Draft',start);
 expect(start).toBeGreaterThan(adminHtml.indexOf('</main>'));
 expect(end).toBeGreaterThan(start);
 await page.setContent('<style>'+await fs.readFile('admin/admin.css','utf8')+'\n'+await fs.readFile('admin/hotels-v2-order-modal.css','utf8')+'</style><section id="viewDashboard" class="admin-view active">Dashboard</section>'+adminHtml.slice(start,end));
 await page.addScriptTag({content:await fs.readFile('admin/hotels-v2-order-modal.js','utf8')});
 const bid='50000000-0000-4000-8000-000000000001',oid='60000000-0000-4000-8000-000000000001',hid='9b6d99a0-923a-4fbc-be54-c066e856e6ca';
 await page.evaluate(async({bid,oid,hid})=>{
  const w=window as any;w.HotelsV2WorkspaceRepository={getBookingsPaymentsPresentation:async()=>({bookings:[{booking_id:bid,reference:oid,status:'pending',arrival_date:'2027-01-01',departure_date:'2027-01-10',guest_count:2,allocation:[],customer_total:648,currency:'EUR',payment:{state:'pending',paid:null,remaining:null,cypruseye_commission:90,partner_net:558,currency:'EUR'}}]})};
  const client={rpc:async(name:string,args:any)=>{
   if(name==='hotel_v2_admin_order_controls_v1')return {data:{booking_id:bid,order_id:oid,status:'payment_pending',mode:'A',fee_due:90,due_to_partner:558,original_notice_state:'sent',can_remind:true,archived:false,can_archive:false},error:null};
   if(name==='hotel_v2_admin_queue_payment_reminder_v1'){w.reminderCalls=(w.reminderCalls||0)+1;return {data:{booking_id:bid,reminder_id:args.p_request_id,state:'queued'},error:null};}
   return {data:[{booking_id:bid,status:'payment_pending',mode:'A',payment_deadline:'2099-01-01T00:00:00Z'}],error:null};
  }};
  w.crypto.randomUUID=()=> '10000000-0000-4000-8000-000000000001';
  await w.HotelV2OrderModal.open({booking:{id:bid,hotel_id:hid,customer_name:'Synthetic guest',customer_email:'guest@example.invalid',room_type_name:{en:'Ground Floor Apartment'},updated_at:'2026-12-10T00:00:00Z'},property:{id:hid,architecture_version:'rooms_v2',name_i18n:{en:'Synthetic Hotel'}},client,refresh:async()=>{}});
 },{bid,oid,hid});
 const modal=page.locator('#hotelBookingDetailsModal');
 await expect(modal).toBeVisible();await expect(modal).toContainText('Awaiting payment');await expect(modal).toContainText('€648.00');
 await expect(modal.getByRole('button',{name:'Save customer details'})).toBeVisible();await expect(modal.getByRole('button',{name:'Copy payment reminder'})).toBeVisible();
 await expect(modal).not.toContainText('Mark paid manually');await expect(modal).not.toContainText('checkout.stripe.com');
 await expect(modal).toContainText('€90.00');await expect(modal).toContainText('€558.00');
 page.once('dialog',d=>d.accept());
 await modal.getByRole('button',{name:'Send payment reminder'}).click();
 await expect(modal).toContainText('Payment reminder queued.');
 expect(await page.evaluate(()=> (window as any).reminderCalls)).toBe(1);
 await page.keyboard.press('Escape');await expect(modal).toBeHidden();
});


test('customer hotel receipt has responsive summary, finance and pill actions',async({page})=>{
 const fs=await import('node:fs/promises');
 const html=await fs.readFile('achievements.html','utf8');
 const start=html.indexOf('<!-- Booking Details Modal -->'),end=html.indexOf('<!-- SOS Modal -->',start);
 expect(start).toBeGreaterThan(0);expect(end).toBeGreaterThan(start);
 const dashboard=await fs.readFile('js/dashboard.js','utf8');
 const a=dashboard.indexOf('function renderHotelV2Details('),b=dashboard.indexOf('// --- Modal Event Listeners ---',a);
 expect(a).toBeGreaterThan(0);expect(b).toBeGreaterThan(a);
 const helpers=(await fs.readFile('js/hotels-v2-customer-account.js','utf8')).replace(/^export /gm,'');
 await page.setContent('<style>'+await fs.readFile('assets/css/dashboard.css','utf8')+'</style>'+html.slice(start,end));
 await page.addScriptTag({content:helpers+'\n'+dashboard.slice(a,b)+'\nwindow.__renderHotelV2=renderHotelV2Details;'});
 for(const width of [1280,390]){
  await page.setViewportSize({width,height:800});
  await page.evaluate(({ORDER})=>{
   const modal=document.getElementById('bookingDetailsModal')!;
   modal.classList.add('hotel-v2-customer-modal');
   (window as any).__renderHotelV2({hotel_v2:true,payment_verified:true,can_pay:true,order_id:ORDER,status:'payment_pending',title:'Synthetic hotel',date:'2027-01-01',departure_date:'2027-01-10',nights:9,people:2,rooms:'Ground Floor Apartment',customer_name:'Synthetic guest',customer_email:'guest@example.invalid',price:648,currency:'EUR',base_total:648,extras_total:0,discount_amount:0,due_now:90,due_to_partner:558},document.getElementById('bookingDetailBody'),modal,'en');
  },{ORDER});
  const modal=page.locator('#bookingDetailsModal');await expect(modal).toBeVisible();
  await expect(modal.locator('.hotel-v2-tile')).toHaveCount(4);
  await expect(modal.locator('.hotel-v2-finance')).toContainText('€648.00');
  await expect(modal.locator('.hotel-v2-finance')).toContainText('€558.00');
  const pay=modal.locator('.hotel-v2-pill--primary');await expect(pay).toContainText('€90.00');
  expect(await pay.evaluate(n=>getComputedStyle(n).borderRadius)).toBe('999px');
  expect(await modal.locator('.dashboard-modal').evaluate(n=>n.getBoundingClientRect().width)).toBeLessThanOrEqual(width);
  expect(await modal.locator('.hotel-v2-summary').evaluate(n=>getComputedStyle(n).gridTemplateColumns.split(' ').length)).toBe(width<600?2:4);
 }
});

test('mobile calendar fee waits for verified status, reuses the order and opens Stripe once',async({page})=>{
 await page.setViewportSize({width:390,height:805});
 await mount(page,'B',true,true,true,true);
 const f=page.locator('[data-paid-form]');
 await f.locator('[name=name]').fill('Synthetic Guest');
 await f.locator('[name=email]').fill('guest@example.invalid');
 await f.locator('[name=arrival_date]').fill('2027-10-10');
 await f.locator('[name=departure_date]').fill('2027-10-12');
 const phone=f.locator('[name=phone]');
 const submit=f.locator('[data-paid-submit]');
 await expect(submit).toContainText('€20.00');
 await expect(submit).toBeEnabled();
 for(const value of ['','0000','12345abc']){
   await phone.fill(value);
   await expect(phone).toHaveJSProperty('required',true);
   await submit.click();
   expect(await page.evaluate(()=>(window as any).__paidCustomer)).toBeUndefined();
 }
 await phone.fill('+357 (22) 000-000');
 let forwards=0;
 page.on('request',req=>{if(req.url()===checkout&&req.isNavigationRequest())forwards++});
 await submit.dblclick();
 await expect(page.locator('[data-hotel-v2-account-receipt]')).toContainText('€180.00');
 await expect.poll(()=>forwards).toBe(1);
 await expect(page.locator('[data-paid-checkout]')).toHaveAttribute('href',checkout);
 await expect(page.locator('[data-paid-submit]')).toBeHidden();
 const calls=await page.evaluate(()=>(window as any).__paidCalls);
 expect(calls.filter((n:string)=>n.includes('begin_'))).toEqual(['hotel_v2_public_begin_paid_booking_v1']);
 expect(calls).toContain('hotel_v2_public_booking_status_114494');
 expect(await page.evaluate(()=>(window as any).__paidCustomer.phone)).toBe('+35722000000');
});
test('calendar matches a single apartment for the full stay and requires both for a group',async({page})=>{
 await page.clock.setFixedTime(new Date('2027-10-09T22:10:00Z'));
 await mount(page,'B',true,true,true,true,true);
 const date=page.locator('.ce-v2-calendar-trigger'),day=(d:number)=>page.locator('.ce-v2-calendar-day').filter({hasText:new RegExp('^'+d+'$')});
 await date.first().click();
 await expect(day(9)).toBeDisabled();
 await expect(day(10)).toHaveAttribute('data-partial','true');
 await expect(day(14)).toBeDisabled();
 await expect(day(16)).toBeDisabled();
 await day(10).click();
 const room=page.locator('[name=room_type_id]');
 await expect(room.locator(':checked')).toHaveText('Upper');
 await expect(page.locator('.ce-stay-room')).toContainText('Upper balcony');
 await date.last().click();
 await expect(day(13)).toBeDisabled();
 await day(12).click();
 await expect(page.locator('[data-paid-submit]')).toBeEnabled();
 await page.locator('[name=adults]').fill('5');
 await date.first().click();
 await expect(day(10)).toBeDisabled();
 await expect(day(18)).toBeEnabled();
});
test('guest album follows the room without editing it while browsing other photos',async({page})=>{
 await page.setViewportSize({width:360,height:720});
 await page.route('https://images.invalid/**',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="80" height="60"></svg>'}));
 await mount(page,'B',true,true,true,true,true);
 const preview=page.locator('.ce-stay-previews'),room=page.locator('[name=room_type_id]');
 await expect(preview.locator('img').first()).toHaveAttribute('src','https://images.invalid/shared');
 await preview.click();
 const overlay=page.locator('dialog.ce-stay-viewer');
 await expect(overlay).toBeVisible();
 await overlay.locator('.ce-stay-next').click();
 await expect(overlay.locator('.ce-stay-count')).toHaveText('2 / 2');
 await expect(overlay.locator('.ce-stay-stage img')).toHaveAttribute('src','https://images.invalid/ground');
 await overlay.locator('.ce-stay-albums button').last().click();
 await expect(overlay.locator('.ce-stay-stage img')).toHaveAttribute('src','https://images.invalid/shared');
 await overlay.locator('.ce-stay-next').click();
 await expect(overlay.locator('.ce-stay-stage img')).toHaveAttribute('src','https://images.invalid/upper');
 await page.keyboard.press('Escape');
 await expect(overlay).toHaveCount(0);
 await expect(room).toHaveValue(ROOM);
 await room.selectOption({index:1});
 await expect(preview.locator('img').first()).toHaveAttribute('src','https://images.invalid/shared');
 await page.locator('[name=adults]').fill('5');
 await expect(preview).toHaveCount(2);
 expect(await page.evaluate(()=>(window as any).__paidCalls.some((x:string)=>x.includes('begin_')))).toBe(false);
});
test('referral from a link survives the collapsed promo panel and keeps its source',async({page})=>{
 await page.evaluate(()=>{(window as any).CE_REFERRAL_BOOTSTRAP={getStoredData:()=>({source:'url',code:'Friend99'})};});
 await mount(page,'A',true,true,true);
 const f=page.locator('[data-paid-form]');
 await expect(f.locator('[name=referral_code]')).toBeHidden();
 await expect(f.locator('summary')).toContainText('Friend99');
 await f.locator('summary').click();
 await expect(f.locator('[name=referral_code]')).toHaveValue('Friend99');
 await f.locator('summary').click();
 for(const [name,value] of Object.entries({name:'Test Guest',phone:'+35722000000',email:'guest@example.invalid',arrival_date:'2027-10-10',departure_date:'2027-10-12'})){
   await f.locator('[name='+name+']').fill(value);
 }
 await f.locator('[data-paid-submit]').click();
 await expect(page.locator('[data-paid-receipt]')).toBeVisible();
 expect(await page.evaluate(()=>(window as any).__paidCustomer)).toMatchObject({referral_source:'url',referral_code:'CANONICAL'});
});
test('typed unavailable dates offer another bookable unit with a fresh quote',async({page})=>{
 await mount(page,'B',true,true,true,true,true);
 await page.locator('[name=arrival_date]').fill('2027-10-10');
 await page.locator('[name=departure_date]').fill('2027-10-12');
 await page.getByRole('button',{name:/Choose available apartment.*Upper/}).click();
 await expect(page.locator('[data-paid-submit]')).toBeEnabled();
 await expect(page.locator('[name=room_type_id] :checked')).toHaveText('Upper');
 await expect(page.locator('.ce-stay-room')).toContainText('Upper balcony');
});
test('returning to guest tab after admin cancellation removes the old payment controls, without resubmitting',async({page})=>{
 await page.evaluate(()=>{(window as any).__embed=true});
 await mount(page,'B',true,true,true,true);
 const f=page.locator('[data-paid-form]');
 for(const [key,value] of Object.entries({name:'Test Guest',phone:'+12025550180',email:'guest@example.invalid',arrival_date:'2027-10-10',departure_date:'2027-10-12'})){
  await f.locator('[name='+key+']').fill(value);
 }
 await f.locator('[data-paid-submit]').click();
 await expect(page.getByText('Card entry')).toBeVisible();
 await page.evaluate(()=>{(window as any).__closed=true;window.dispatchEvent(new Event('focus'))});
 await expect(page.getByText('Booking not confirmed',{exact:true})).toBeVisible();
 await expect(page.locator('.ce-stay-pay')).toHaveCount(0);
 const calls=await page.evaluate(()=>(window as any).__paidCalls.filter((x:string)=>x.startsWith('ce_')));
 expect(calls).toEqual(['ce_hotel_room_media','ce_guest_stay_info','ce_begin_hotel_web_checkout']);
});

test('guest minimum follows the arrival date, selected room and combined stay',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.clock.setFixedTime(new Date('2027-10-09T22:10:00Z'));
 await mount(page,'B',true,true,true,true,true,true);
 const dates=page.locator('.ce-v2-calendar-trigger'),day=(d:number)=>page.locator('.ce-v2-calendar-day').filter({hasText:new RegExp('^'+d+'$')});
 await dates.first().click();
 await day(18).click();
 await expect(page.getByText('Minimum nights · Ground 4 · Upper 2')).toBeVisible();
 await dates.last().click();
 await expect(day(20)).toHaveAttribute('data-partial','true');
 await day(20).click();
 await expect(page.locator('[name=room_type_id] :checked')).toHaveText('Upper');
 await page.locator('[name=adults]').fill('5');
 await expect(page.locator('[name=departure_date]')).toHaveAttribute('min','2027-10-22');
 await dates.last().click();
 await expect(day(21)).toBeDisabled();
 await expect(day(22)).toBeEnabled();
 await day(22).click();
 await dates.first().click();
 await day(21).click();
 await expect(page.locator('[name=departure_date]')).toHaveAttribute('min','2027-10-23');
});
