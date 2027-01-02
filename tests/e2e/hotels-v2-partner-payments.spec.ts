import {test, expect, type Page} from '@playwright/test';
import {readFileSync} from 'node:fs';

// Run the real partner workspace against synthetic, intercepted responses only.
async function open(page: Page, lang='en', variant='default') {
  const dto=JSON.parse(readFileSync('tests/integration/fixtures/hotels-v2-114492-synthetic-workspace.json','utf8'));
  dto.stripe_connection.onboarding_authorized=dto.stripe_connection.can_connect=variant!=='readonly';
  await page.clock.setFixedTime(new Date(dto.availability.from+'T12:00:00Z'));
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.pathname==='/partner-pay-test')return route.fulfill({contentType:'text/html',body:
      '<!doctype html><html lang="'+lang+'"><meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0"><div id="partnerPortalView"></div><section id="partnerHotelWorkspaceView" class="partner-hotel-workspace" hidden></section><dialog id="partnerHotelWorkspaceReview" class="partner-hotel-workspace-review"></dialog></body></html>'});
    if(url.pathname==='/assets/cyprus_logo-128.png')return route.fulfill({path:'assets/cyprus_logo-128.png'});
    if(url.pathname==='/assets/stripe-wordmark.svg')return route.fulfill({path:'assets/stripe-wordmark.svg'});
    if(url.host==='connect.stripe.com')return route.fulfill({contentType:'text/html',body:'Offline OAuth destination'});
    return route.abort();
  });
  await page.goto('https://cypruseye.com/partner-pay-test?lang='+lang+(variant==='default'?'':'#payments'));
  for(const path of ['admin/admin.css','partners/hotels-v2-workspace.css'])await page.addStyleTag({path});
  await page.evaluate(({dto,variant})=>{
    const w=window as any;w.calls=[];
    const row=(i:number)=>({kind:i===0?'C':'B',reference:'HOTEL-0000'+String(i).padStart(4,'0'),date:'2027-01-02',
      arrival:'2027-03-01',departure:'2027-03-04',rooms:[dto.rooms[i%2].id],
      state:i<2?'paid':i===2?'pending':i===3?'review':'closed',gross:i===0?300:200,paid:i===0?300:20,fee:i===0?30:20,net:i===0?270:180});
    w.getSupabase=()=>({rpc:async(name:string,args:any)=>{
      if(name==='hotel_v2_partner_get_workspace_114493')return {data:structuredClone(dto)};
      if(name!=='ce_partner_payment_history')return {error:{code:'PGRST202',message:'optional read unavailable'}};
      w.calls.push(args);
      const rows=Array.from({length:variant==='pages'?21:5},(_,i)=>row(i))
        .filter(x=>(!args.p_room||x.rooms.includes(args.p_room))&&(args.p_state==='all'||x.state===args.p_state)&&(!args.p_month||args.p_month==='2027-01-01'));
      const paid=rows.filter(x=>x.state==='paid');
      const sum=(key:'gross'|'paid'|'fee'|'net',kind?:string)=>paid.reduce((n,x)=>n+(!kind||x.kind===kind?x[key]:0),0);
      return {data:{version:1,partner:dto.partner.id,hotel:variant==='mismatch'?'other':dto.hotel_id,assignment:dto.assignment.id,
        currency:'EUR',mode:'per_allocated_room_per_night',rate:10,page:args.p_page,count:rows.length,paid_count:paid.length,
        ready_until:'2040-01-01T00:00:00Z',summary:{gross:sum('gross'),fee:sum('fee'),net:sum('net'),paid:sum('paid'),
          stripe:sum('net','C'),property:sum('net','B'),legacy:0},items:rows.slice(args.p_page*20,args.p_page*20+20)}};
    },functions:{invoke:async(name:string,{body}:any)=>{
      w.calls.push(body);
      if(name!=='hotels-stripe-connect'||variant==='denied')return {error:true};
      if(body.action==='owner_begin'){
        const url=new URL('/oauth/authorize',variant==='bad-url'?'https://other.invalid':'https://connect.stripe.com');
        url.search=new URLSearchParams({response_type:'code',client_id:'ca_Synthetic',state:'a'.repeat(64),scope:'read_write',
          redirect_uri:'https://cypruseye.com/partners/stripe-connect-return.html'}).toString();
        return {data:{contract_version:'hotels_partner_stripe_connect_begin_v1',authorization_url:url.href}};
      }
      return {data:{contract_version:'hotels_partner_stripe_connect_v1',checked_at:variant==='linked'?'2027-01-02T10:00:00Z':null,
        status:variant==='linked'?'CONNECTED':'NOT_CONNECTED'}};
    }}});
  },{dto,variant});
  for(const path of ['admin/hotels-v2-workspace-core.js','js/hotels-v2-partner-workspace-core.js',
    'js/hotels-v2-partner-workspace-repository.js','js/hotels-v2-workspace-help.js','js/hotel-partner-payments.js','js/hotels-v2-partner-workspace.js'])
    await page.addScriptTag({path});
  await page.evaluate(async d=>{await (window as any).HotelsV2PartnerWorkspace.open({
    partnerId:d.partner.id,assignment:{assignment_id:d.assignment.id,hotel_id:d.hotel_id}});},dto);
  if(variant==='default'){
    if(await page.locator('[data-phw-more]').isVisible())await page.locator('[data-phw-more]').tap();
    const nav=page.locator('[data-phw-section="payments"]:visible').first();
    if(page.viewportSize()!.width<600)await nav.tap();else await nav.click();
  }
  await expect(page.locator('.ce-pay')).toBeVisible();
  return dto;
}
for(const [width,lang] of [[320,'pl'],[390,'en'],[414,'he'],[1440,'en']] as const)test.describe('Payments '+width,()=>{
  test.use({viewport:{width,height:width>600?960:844},hasTouch:width<600,isMobile:width<600});
  test('navigation, balances, details, filters and Stripe',async({page})=>{
    const errors:string[]=[];page.on('pageerror',err=>errors.push(err.message));
    const dto=await open(page,lang);
    const metrics=page.locator('.ce-pay-metrics dd');
    await expect(metrics).toHaveText([/500/,/320/,/50/,/450/]);
    await expect(page.locator('.ce-pay-item')).toHaveCount(5);
    await expect(page.locator('[data-pay-begin]')).toBeVisible();
    if(process.env.PAY_QA)await page.screenshot({path:'/tmp/pay'+width+'.png',fullPage:true});
    const detail=page.locator('.ce-pay-item summary').first();
    if(width<600)await detail.tap();else await detail.click();
    await expect(page.locator('.ce-pay-item[open] .ce-pay-detail')).toContainText('270');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
    expect(await detail.evaluate(el=>getComputedStyle(el,'::before').display)).toBe('none');
    if(width<600)await page.locator('.ce-pay-filter-panel summary').tap();
    await page.locator('[data-pay-room]').selectOption(dto.rooms[1].id);
    await expect(metrics.last()).toContainText('180');
    await page.locator('[data-pay-state]').selectOption('pending');
    await expect(metrics.last()).not.toContainText('180');
    await page.locator('[data-pay-month]').fill('2027-02');
    await expect(page.locator('.ce-pay-empty')).toBeVisible();
    await page.locator('[data-pay-reset]').click();
    await expect(metrics.last()).toContainText('450');
    await page.locator('[data-pay-sync]').click();
    expect(await page.evaluate(()=>(window as any).calls.filter((c:any)=>c.action).map((c:any)=>c.action))).toEqual(['owner_status','owner_refresh']);
    expect(errors).toEqual([]);
    await page.locator('[data-pay-begin]').click();
    await expect(page).toHaveURL(/^https:\/\/connect\.stripe\.com\/oauth\/authorize\?/);
  });
});
for(const variant of ['readonly','linked','mismatch','denied','bad-url','pages'])test('Payments return · '+variant,async({page})=>{
  await open(page,'en',variant);
  if(variant==='mismatch'){
    await expect(page.locator('[data-pay-content] [role=alert]')).toBeVisible();
    await expect(page.locator('.ce-pay-item')).toHaveCount(0);return;
  }
  await expect(page.locator('.ce-pay-metrics dd').last()).toContainText('450');
  if(variant==='pages'){
    await page.locator('[data-pay-page="1"]').click();
    await expect(page.locator('.ce-pay-item')).toHaveCount(1);
    await expect(page.locator('.ce-pay-metrics dd').last()).toContainText('450');return;
  }
  if(variant==='bad-url')await page.locator('[data-pay-begin]').click();
  if(variant==='bad-url'||variant==='denied')await expect(page.locator('[data-pay-check]')).toBeVisible();
  if(variant==='linked')await expect(page.locator('[data-pay-info]')).toContainText('Full online payment is available');
  if(variant==='readonly')expect(await page.evaluate(()=>(window as any).calls.some((c:any)=>c.action))).toBe(false);
  await expect(page.locator('[data-pay-begin]')).toHaveCount(0);
});
