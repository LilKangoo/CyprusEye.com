// Customer-only Hotels V2 UI contract. Never persist checkout URLs or private lookup tokens.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STATUS=new Set(['request_pending','payment_pending','confirmed','declined','cancelled','expired','payment_failed','compensation_required','compensated']);
const COPY={
 en:{request_pending:'Awaiting property confirmation',payment_pending:'Awaiting payment',confirmed:'Confirmed',declined:'Declined',cancelled:'Cancelled',expired:'Expired',payment_failed:'Payment failed',compensation_required:'Settlement pending',compensated:'Settlement completed',reference:'Booking reference',arrival:'Check-in',departure:'Check-out',rooms:'Accommodation',online:'Online payment amount',partner:'Amount payable separately to property',recorded:'Online payment recorded',notRecorded:'No online payment recorded',pay:'Pay now',unavailable:'Could not verify current hotel bookings. Please refresh or sign in again.',paymentUnavailable:'A valid checkout is not available. Refresh your booking.',refresh:'Refresh hotel bookings',print:'Download PDF',email:'Booking email',base:'Accommodation subtotal',extras:'Extras',discount:'Discount',coupon:'Promo code',account:'Manage booking',document:'Booking summary',guest:'Guest',total:'Total stay price',guests:'Guests',nights:'Nights',unknown:'Status unavailable',signIn:'Sign in or create an account using the email from your booking to manage it.'},
 pl:{request_pending:'Oczekuje na potwierdzenie obiektu',payment_pending:'Oczekuje na płatność',confirmed:'Potwierdzona',declined:'Odrzucona',cancelled:'Anulowana',expired:'Wygasła',payment_failed:'Płatność nieudana',compensation_required:'Rozliczenie w toku',compensated:'Rozliczenie zakończone',reference:'Numer rezerwacji',arrival:'Przyjazd',departure:'Wyjazd',rooms:'Zakwaterowanie',online:'Kwota płatności online',partner:'Kwota płatna osobno w obiekcie',recorded:'Zarejestrowano płatność online',notRecorded:'Brak zarejestrowanej płatności online',pay:'Zapłać teraz',unavailable:'Nie udało się zweryfikować zamówień hotelowych. Odśwież stronę lub zaloguj się ponownie.',paymentUnavailable:'Nie ma ważnego linku płatności. Odśwież rezerwację.',refresh:'Odśwież rezerwacje',print:'Pobierz PDF',email:'E-mail rezerwacji',base:'Cena zakwaterowania',extras:'Dodatki',discount:'Rabat',coupon:'Kod promocyjny',account:'Zarządzaj rezerwacją',document:'Podsumowanie rezerwacji',guest:'Gość',total:'Całkowita cena pobytu',guests:'Goście',nights:'Noce',unknown:'Status niedostępny',signIn:'Zaloguj się lub utwórz konto z adresem e-mail podanym w rezerwacji, aby nią zarządzać.'},
 he:{request_pending:'ממתין לאישור מקום האירוח',payment_pending:'ממתין לתשלום',confirmed:'מאושר',declined:'נדחה',cancelled:'בוטל',expired:'פג תוקף',payment_failed:'התשלום נכשל',compensation_required:'הסדר כספי בטיפול',compensated:'ההסדר הושלם',reference:'מספר הזמנה',arrival:'כניסה',departure:'יציאה',rooms:'מקום אירוח',online:'סכום לתשלום מקוון',partner:'סכום לתשלום בנפרד למקום האירוח',recorded:'נרשם תשלום מקוון',notRecorded:'לא נרשם תשלום מקוון',pay:'שלמו עכשיו',unavailable:'לא ניתן לאמת הזמנות. רעננו או התחברו מחדש.',paymentUnavailable:'אין קישור תשלום תקף. רעננו את ההזמנה.',refresh:'רענון הזמנות',print:'הורדת PDF',email:'דוא״ל להזמנה',base:'מחיר אירוח',extras:'תוספות',discount:'הנחה',coupon:'קוד הטבה',account:'ניהול הזמנה',document:'סיכום הזמנה',guest:'אורח',total:'מחיר כולל לשהייה',guests:'אורחים',nights:'לילות',unknown:'המצב אינו זמין',signIn:'התחברו או צרו חשבון עם כתובת הדוא״ל של ההזמנה כדי לנהל אותה.'}
};
export function hotelAccountCopy(lang){return COPY[lang]||COPY.en;}
export function hotelEscape(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);}
export function hotelLabel(value,lang){
 if(typeof value==='string'){try{return hotelLabel(JSON.parse(value),lang);}catch{return value;}}
 return value&&typeof value==='object'?String(value[lang]||value.en||value.pl||value.he||''):'';
}
function amount(v){return (typeof v==='number'||typeof v==='string'&&v.trim()!=='')&&Number.isFinite(Number(v))&&Number(v)>=0?Number(v):null;}
export function hotelMoney(v,currency='EUR',lang='en'){
 const n=amount(v); if(n===null||!/^[A-Z]{3}$/.test(currency))return '—';
 return new Intl.NumberFormat(lang,{style:'currency',currency}).format(n);
}
function exactProviderCheckoutUrl(url){
    if(typeof url!=='string'||url.length>4096||!/^https:\/\/checkout\.stripe\.com\/[A-Za-z0-9][A-Za-z0-9._~!$&'()*+,;=:@%/?#-]*$/.test(url)||/[^\x21-\x7e]/.test(url)||/%(?![0-9a-f]{2})/i.test(url)||/(\/|%2f)([.]|%2e){1,2}(\/|%2f|$)/i.test(url.split(/[?#]/,1)[0]))return false;
    try{const u=new URL(url);return u.origin==='https://checkout.stripe.com'&&!u.username&&!u.password&&!u.port&&u.pathname.length>1&&!u.pathname.startsWith('//');}catch{return false;}
  }
export function safeHotelCheckout(receipt,bookingId,orderId,now=Date.now()){
 if(!receipt||receipt.booking_id!==bookingId||receipt.order_id!==orderId||receipt.status!=='payment_pending'||receipt.payment_required!==true||receipt.paid_at!=null||!(Date.parse(receipt.hold_expires_at)>now)||typeof receipt.checkout_url!=='string')return null;
 return exactProviderCheckoutUrl(receipt.checkout_url)?receipt.checkout_url:null;
}
export function normalizeHotelV2(row,receipt,lang='en'){
 if(!row||!UUID.test(String(row.booking_id||''))||!UUID.test(String(row.order_id||''))||!STATUS.has(row.status)||!['A','B','C'].includes(row.mode)||amount(row.total_price)===null||!/^[A-Z]{3}$/.test(row.currency||''))throw Error('INVALID_HOTEL_ORDER');
 const verified=receipt&&receipt.booking_id===row.booking_id&&receipt.order_id===row.order_id&&receipt.mode===row.mode&&STATUS.has(receipt.status)?receipt:null;
 const rooms=Array.isArray(row.rooms)?row.rooms.map(x=>[hotelLabel(x?.name,lang),Number(x?.units)>1?' × '+Number(x.units):''].join('')).filter(Boolean):[];
 return {type:'hotel',hotel_v2:true,id:row.booking_id,order_id:row.order_id,title:hotelLabel(row.hotel_name,lang)||row.hotel_slug||'Hotel',
 date:row.arrival_date,departure_date:row.departure_date,created_at:row.created_at,status:verified?.status||row.status,
 price:amount(row.total_price),base_total:amount(row.base_total),extras_total:amount(row.extras_total),discount_amount:amount(row.discount_amount),coupon_code:typeof row.coupon_code==='string'?row.coupon_code:null,currency:row.currency,people:Number(row.num_adults||0)+Number(row.num_children||0),nights:row.nights,
 rooms:rooms.length?rooms.join(', '):hotelLabel(row.room_type_name,lang),customer_name:row.customer_name,customer_email:row.customer_email,
 payment_verified:Boolean(verified),paid_at:verified?.paid_at??row.payment_recorded_at??null,
 due_now:verified?amount(verified.due_now):null,due_to_partner:verified?amount(verified.due_to_partner):null,
 can_pay:Boolean(safeHotelCheckout(verified,row.booking_id,row.order_id))};
}
export async function fetchHotelV2Orders(client,limit,lang){
 const result=await client.rpc('customer_list_hotel_v2_orders',{p_limit:limit});
 if(result.error||!Array.isArray(result.data))throw Error('HOTEL_LIST_UNAVAILABLE');
 const rows=result.data, receipts=new Map();
 let paymentUnavailable=false;
 if(rows.length){
  try{
   const status=await client.rpc('customer_get_hotel_v2_orders',{p_booking_ids:rows.map(r=>r.booking_id)});
   if(status.error||!Array.isArray(status.data))throw Error('HOTEL_STATUS_UNAVAILABLE');
   for(const r of status.data)receipts.set(r.booking_id,r);
   paymentUnavailable=rows.some(r=>{const x=receipts.get(r.booking_id);return !x||x.order_id!==r.order_id||x.mode!==r.mode||!STATUS.has(x.status);});
  }catch{paymentUnavailable=true;}
 }
 return {orders:rows.map(r=>normalizeHotelV2(r,receipts.get(r.booking_id),lang)),paymentUnavailable};
}
export async function fetchHotelCheckout(client,booking){
 const r=await client.rpc('customer_get_hotel_v2_orders',{p_booking_ids:[booking.id]});
 if(r.error||!Array.isArray(r.data)||r.data.length!==1)return null;
 return safeHotelCheckout(r.data[0],booking.id,booking.order_id);
}
export function hotelFilterMatches(booking,filter){
 if(filter==='all')return true;
 if(!booking.hotel_v2)return booking.status===filter;
 if(filter==='pending')return ['request_pending','payment_pending','compensation_required'].includes(booking.status);
 if(filter==='completed')return ['declined','cancelled','expired','payment_failed','compensated'].includes(booking.status);
 return booking.status===filter;
}
export function hotelStatusLabel(booking,lang){return hotelAccountCopy(lang)[booking.status]||hotelAccountCopy(lang).unknown;}
export function hotelDetailRows(b,lang){
 const c=hotelAccountCopy(lang),rows=[[c.reference,b.order_id],[c.arrival,b.date],[c.departure,b.departure_date],[c.rooms,b.rooms],[c.guest,b.customer_name],[c.email,b.customer_email],[c.guests,b.people],[c.nights,b.nights]];
 const base=amount(b.base_total),extras=amount(b.extras_total),discount=amount(b.discount_amount);
 if(base!==null&&extras!==null&&Math.round((base+extras-(discount??0))*100)===Math.round(b.price*100)){
  rows.push([c.base,hotelMoney(base,b.currency,lang)],[c.extras,hotelMoney(extras,b.currency,lang)]);
  if(discount!==null&&discount>0)rows.push([c.discount,'−'+hotelMoney(discount,b.currency,lang)]);
  if(b.coupon_code)rows.push([c.coupon,b.coupon_code]);
 }
 rows.push([c.total,hotelMoney(b.price,b.currency,lang)]);
 if(b.payment_verified){
  const activeSettlement=['payment_pending','confirmed','compensation_required','compensated','cancelled'].includes(b.status);
  if(activeSettlement&&b.due_now!==null)rows.push([c.online,hotelMoney(b.due_now,b.currency,lang)]);
  if(['payment_pending','confirmed'].includes(b.status)&&b.due_to_partner!==null)rows.push([c.partner,hotelMoney(b.due_to_partner,b.currency,lang)]);
  rows.push(['',b.paid_at?c.recorded:c.notRecorded]);
 }else rows.push(['',c.unknown]);
 return rows;
}
