import {test,expect,type Route} from '@playwright/test';
import {readFile} from 'node:fs/promises';
const P='9b6d99a0-923a-4fbc-be54-c066e856e6ca',ROOM='10000000-0000-4000-8000-000000000001',RATE='10000000-0000-4000-8000-000000000002',PLAN='10000000-0000-4000-8000-000000000003',ORDER='10000000-0000-4000-8000-000000000004';
const checkout='https://checkout.stripe.com/c/pay/cs_Synthetic';
async function mount(page:any,mode='B',enabled=true,available=true,publicSurface=false){
 if(publicSurface){
  // This suite is deliberately offline: fulfill an absolute loopback origin and its local assets.
  await page.route('http://127.0.0.1:3001/**',async (route:Route)=>{
   const pathname=new URL(route.request().url()).pathname;
   if(pathname==='/__ce-hotel-receipt-fixture')return route.fulfill({contentType:'text/html',body:'<!doctype html><section id="fixture"></section>'});
   const files:Record<string,{path:string,contentType:string}>={
    '/js/hotels-v2-customer-receipt.js':{path:'js/hotels-v2-customer-receipt.js',contentType:'application/javascript'},
    '/assets/css/hotels-v2-request.css':{path:'assets/css/hotels-v2-request.css',contentType:'text/css'},
    '/assets/cyprus_logo-128.png':{path:'assets/cyprus_logo-128.png',contentType:'image/png'}
   };
   return files[pathname]?route.fulfill(files[pathname]):route.fulfill({status:404,body:''});
  });
  await page.goto('http://127.0.0.1:3001/__ce-hotel-receipt-fixture');
 }else await page.setContent('<section id="fixture"></section>');
 if(publicSurface){await page.addStyleTag({path:'assets/css/hotels-v2-request.css'});await page.addScriptTag({path:'js/hotel-booking-ui.js'});await page.evaluate(()=>{const l=document.createElement('link');l.href='/assets/css/hotels-v2-request.css?v=20261210_customer_flow';document.head.append(l);});}
 await page.addScriptTag({path:'js/hotels-v2-public-request-114497.js'});
 await page.addScriptTag({path:'js/hotels-v2-paid-booking-v1.js'});
 await page.evaluate(async ({P,ROOM,RATE,PLAN,ORDER,mode,enabled,available,checkout,publicSurface}:any)=>{
  const w=window as any,A=w.HotelsV2PublicRequest114497,api=w.HotelsV2PaidBookingV1,R=api.RPC;
  const q={contract_version:'hotels_public_booking_114494_v1',hotel_id:P,arrival_date:'2027-10-10',departure_date:'2027-10-12',adults:2,child_ages:[],allocation:[{room_type_id:ROOM,room_rate_id:RATE,rate_plan_id:PLAN,units:1,allocated_guests:2,pricing_guests:2,room_version:1,rate_version:1,stay_total:200,nightly_breakdown:[]}],mode,calendar_ready:mode!=='A',available,currency:'EUR',base_total:200,extras_total:0,extras:[],gross:200,due_now:mode==='C'?200:0,due_to_partner:mode==='C'?0:mode==='B'?200:180};
  const context={contract_version:'hotels_v2_public_request_context_114497_v1',hotel_id:P,can_submit:true,minimum_stay_nights:2,maximum_stay_nights:365,currency:'EUR',children_policy:'minimum_age',minimum_child_age:15,rooms:[{id:ROOM,code:'ground',name_i18n:{en:'Ground'},max_occupancy:4,children_policy_override:null,minimum_child_age_override:null}],allocation_rules:[{min_guest_count:1,max_guest_count:4,allocation_mode:'customer_choice'},{min_guest_count:5,max_guest_count:8,allocation_mode:'required_bundle'}],extras:[],booking_codes_version:'hotels_v2_mode_a_codes_v1',booking_gate_snapshot_version:'hotels_v2_gate_snapshot_v1',paid_enabled:enabled,auto_enabled:mode==='B'&&enabled};
  let activeQuote=q;const withCoupon=(request:any)=>request?.coupon_code?{...q,coupon_code:request.coupon_code,discount_amount:20,pre_discount_total:200,gross:180,due_to_partner:160}:q;
  w.__paidCalls=[];const receipt=(confirmed=false)=>({order_id:ORDER,mode,status:confirmed||mode==='B'?'confirmed':mode==='A'?'request_pending':'payment_pending',payment_required:mode==='C',hold_expires_at:mode!=='C'?null:new Date(Date.now()+60000).toISOString(),checkout_url:mode!=='C'||confirmed?null:checkout,quote:activeQuote});
  const client={rpc:async(name:string,args:any)=>{w.__paidCalls.push(name);if(name==='validate_referral_code_public')return {data:{ok:true,referral_code:'CANONICAL'}};if(name===R.capability)return {data:{contract_version:'hotels_v2_paid_capability_v1',hotel_id:P,enabled}};if(name===R.autoCapability)return {data:{contract_version:'hotels_stage42_auto_capability_v1',hotel_id:P,enabled:mode==='B'&&enabled}};if(name===A.RPC.context)return {data:context};if(name===R.options){activeQuote=withCoupon(args.p_request);return {data:{contract_version:'hotels_v2_paid_options_v1',quote:activeQuote,route:available?(mode==='A'?'request':mode==='B'?'auto':'paid'):null,can_submit:available}};}if(name===(mode==='A'?R.quoteA:mode==='B'?R.quoteAuto:R.quotePaid))return {data:{quote_id:ORDER,lookup_token:'a'.repeat(64),quote:withCoupon(args.p_request)}};if(name===(mode==='A'?R.beginA:mode==='B'?R.beginAuto:R.beginPaid)){w.__paidCustomer=args.p_customer;return {data:receipt()};}if(name===R.status)return {data:mode==='A'?{...receipt(),status:'payment_pending',payment_required:true,hold_expires_at:new Date(Date.now()+60000).toISOString(),checkout_url:checkout,quote:{...q,due_now:20}}:receipt(true)};throw Error('unexpected RPC '+name);}};
  w.__paidMounted=publicSurface?(await w.CE_HOTEL_BOOKING_UI.mountPublicPilotBooking({hotel:{id:P,title:'Synthetic accommodation',cover_image_url:'/assets/cyprus_logo-128.png'},target:document.querySelector('#fixture'),supabase:client,lang:'en'}))==='paid':!!await api.mount({hotelId:P,target:document.querySelector('#fixture'),client,lang:'en'});
 },{P,ROOM,RATE,PLAN,ORDER,mode,enabled,available,checkout,publicSurface});
}
async function fill(page:any){const f=page.locator('[data-paid-form]');await f.locator('[name=name]').fill('Synthetic Guest');await f.locator('[name=email]').fill('guest@example.invalid');await f.locator('[name=arrival_date]').fill('2027-10-10');await f.locator('[name=departure_date]').fill('2027-10-12');await page.locator('[data-paid-preview]').click();return f;}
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
 await f.locator('[name=email]').fill('guest@example.invalid');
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


test('public combined form uses one automatic action, inline independent codes and no old lookup',async({page})=>{
 await mount(page,'A',true,true,true);
 const f=page.locator('[data-paid-form]');
 await expect(f).toHaveAttribute('data-modern-booking','true');
 await expect(page.locator('[data-paid-preview],[data-paid-lookup],[data-hotel-paid-lookup-v1]')).toHaveCount(0);
 await expect(f.locator('button[type=submit]')).toHaveCount(1);
 await expect(f.locator('[name=coupon_code]')).toBeVisible();
 await expect(f.locator('[name=referral_code]')).toBeVisible();
 await f.locator('[name=name]').fill('Synthetic Guest');
 await f.locator('[name=email]').fill('guest@example.invalid');
 await f.locator('[name=arrival_date]').fill('2027-10-10');
 await f.locator('[name=departure_date]').fill('2027-10-12');
 await expect(f.locator('[data-paid-total]')).toContainText('200.00');
 await f.locator('[name=coupon_code]').fill('PROMO');
 await expect(f.locator('[data-paid-total]')).toContainText('180.00');
 await f.locator('[name=referral_code]').fill('SAVE');
 await expect(f.locator('[data-paid-submit]')).toBeEnabled();
 await f.locator('[data-paid-submit]').click();
 await expect(page.locator('[data-paid-receipt]')).toBeVisible();
 await expect(page.locator('[data-v2-receipt-summary]')).toContainText('Synthetic Guest');
 await expect(page.locator('[data-v2-receipt-summary]')).toContainText('180.00');
 await expect(page.locator('[data-paid-download]')).toHaveText('Download PDF');
 const downloaded=page.waitForEvent('download');await page.locator('[data-paid-download]').click();const file=await downloaded;expect(file.suggestedFilename()).toBe('CyprusEye-'+ORDER+'.pdf');
 const filePath=await file.path();expect(filePath).toBeTruthy();const bytes=await readFile(filePath!);expect(bytes.subarray(0,8).toString()).toBe('%PDF-1.4');expect(bytes.length).toBeGreaterThan(10000);
 await page.locator('[data-paid-status]').click();await expect(page.locator('.ce-v2-track-dialog[open]')).toBeVisible();await expect(page.locator('.ce-v2-track-dialog')).toContainText('same email');
 expect(await page.evaluate(()=>(window as any).__paidCustomer)).toMatchObject({email:'guest@example.invalid',referral_code:'CANONICAL',referral_source:'manual'});
 expect((await page.evaluate(()=>(window as any).__paidCalls)).filter((name:string)=>name.includes('begin_'))).toEqual(['hotel_v2_public_begin_request_114497']);
});
