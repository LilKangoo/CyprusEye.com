import {test,expect} from './fixtures';
import {enableSupabaseStub,waitForSupabaseStub} from './utils/supabase';

const HOTEL='9b6d99a0-923a-4fbc-be54-c066e856e6ca';
const BOOKING='10000000-0000-4000-8000-000000000021',ORDER='10000000-0000-4000-8000-000000000022';
const USER='10000000-0000-4000-8000-000000000023';
const CHECKOUT='https://checkout.stripe.com/c/pay/cs_SyntheticAccountFlow';

test('customer dashboard opens exact V2 reference, exposes only verified payable checkout and updates to paid fee',async({page})=>{
 await enableSupabaseStub(page);
 await page.addInitScript(({HOTEL,BOOKING,ORDER,USER,CHECKOUT})=>{
   (window as any).__supabaseStub={...(window as any).__supabaseStub,onReady(stub:any){
     const email='guest@example.invalid';
     stub.setSession({id:USER,email,email_confirmed_at:'2026-01-01T00:00:00Z'});
     stub.seedTable('profiles',[{id:USER,email,name:'Synthetic Guest',username:'guest',level:1,xp:0}]);
     stub.seedTable('hotels',[{id:HOTEL,slug:'seven-arches-hotel',title:{en:'7 Kamares'},cover_image_url:'/assets/cyprus_logo-128.png'}]);
     const booking={id:BOOKING,hotel_id:HOTEL,customer_name:'Synthetic Guest',customer_email:email,arrival_date:'2027-10-10',departure_date:'2027-10-12',num_adults:2,num_children:0,nights:2,status:'pending',total_price:200,created_at:'2026-12-10T12:00:00Z'};
     const order={booking_id:BOOKING,order_id:ORDER,status:'request_pending',mode:'A',payment_required:false,paid_at:null,hold_expires_at:null,checkout_url:null,due_now:0,due_to_partner:180,room_names:[{en:'Ground Floor Apartment'}]};
     (window as any).__customerOrder=order;
     stub.setRpcHandler('customer_get_hotel_bookings',()=>({data:[booking],error:null}));
     stub.setRpcHandler('customer_get_hotel_v2_orders',({p_booking_ids}:any)=>({data:p_booking_ids.includes(BOOKING)?[(window as any).__customerOrder]:[],error:null}));
   }};
 },{HOTEL,BOOKING,ORDER,USER,CHECKOUT});
 await page.goto('/achievements.html?section=reservations&booking='+ORDER+'&lang=en');
 await waitForSupabaseStub(page);
 const card=page.locator('[data-hotel-order="'+ORDER+'"]'),modal=page.locator('#bookingDetailsModal');
 await expect(card).toBeVisible({timeout:15000});
 await expect(modal).toBeVisible();
 await expect(modal).toContainText('Ground Floor Apartment');
 await expect(modal).toContainText('Awaiting partner confirmation');
 await expect(page.locator('[data-hotel-pay]')).toHaveCount(0);
 await page.evaluate(({CHECKOUT})=>Object.assign((window as any).__customerOrder,{status:'payment_pending',payment_required:true,due_now:20,hold_expires_at:new Date(Date.now()+60000).toISOString(),checkout_url:CHECKOUT}),{CHECKOUT});
 await modal.locator('[data-hotel-status-refresh]').click();
 await expect(modal).toContainText('Awaiting payment');
 await expect(modal.locator('[data-hotel-pay]')).toBeVisible();
 // Expiry between render and click must prevent navigation/payment.
 await page.evaluate(()=>{(window as any).__customerOrder.hold_expires_at=new Date(Date.now()-1000).toISOString();});
 await modal.locator('[data-hotel-pay]').click();
 await expect(modal.locator('[data-hotel-pay]')).toHaveCount(0);
 expect(new URL(page.url()).pathname).toBe('/achievements.html');
 await page.evaluate(({CHECKOUT})=>Object.assign((window as any).__customerOrder,{hold_expires_at:new Date(Date.now()+60000).toISOString(),checkout_url:CHECKOUT}),{CHECKOUT});
 await modal.locator('[data-hotel-status-refresh]').click();
 await expect(modal.locator('[data-hotel-pay]')).toBeVisible();
 await page.route('https://checkout.stripe.com/**',r=>r.fulfill({contentType:'text/html',body:'<p>Synthetic checkout only</p>'}));
 // Verify the exact provider URL using the shared validator without creating payment.
 expect(await page.evaluate(async()=>{const m=await import('/js/hotels-v2-customer-receipt.js' as string);return m.checkoutFromOrder((window as any).__customerOrder);})).toBe(CHECKOUT);
 await page.evaluate(()=>Object.assign((window as any).__customerOrder,{status:'confirmed',paid_at:new Date().toISOString(),checkout_url:null}));
 await modal.locator('[data-hotel-status-refresh]').click();
 await expect(modal).toContainText('Booking fee paid');
 await expect(modal.locator('[data-hotel-pay]')).toHaveCount(0);
 await expect(modal.locator('[data-hotel-download]')).toBeVisible();
});
