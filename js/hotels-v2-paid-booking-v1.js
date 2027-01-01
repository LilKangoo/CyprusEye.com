(function attachHotelsV2PaidBooking(root,factory){
  const api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.HotelsV2PaidBookingV1=api;
})(typeof globalThis!=='undefined'?globalThis:window,function createHotelsV2PaidBooking(root){
  'use strict';
  const PILOT='9b6d99a0-923a-4fbc-be54-c066e856e6ca';
  const RPC=Object.freeze({capability:'hotel_v2_public_paid_capability_v1',options:'hotel_v2_public_paid_options_v1',
    quoteA:'hotel_v2_public_create_request_quote_114497',beginA:'hotel_v2_public_begin_request_114497',
    quotePaid:'hotel_v2_public_create_paid_quote_v1',beginPaid:'hotel_v2_public_begin_paid_booking_v1',
    quoteAuto:'hotel_v2_public_create_auto_quote_stage42',beginAuto:'hotel_v2_public_begin_auto_booking_stage42',
    autoCapability:'hotel_v2_public_auto_capability_stage42',status:'hotel_v2_public_booking_status_114494'});
  const UUID=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
  const TOKEN=/^[a-f0-9]{64}$/;
  const isUuid=v=>typeof v==='string'&&UUID.test(v);
  const isToken=v=>typeof v==='string'&&TOKEN.test(v);
  const exactKeys=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===keys.split(',').sort().join(',');
  function canonical(v){
    if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';
    if(v&&typeof v==='object')return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
    return JSON.stringify(v);
  }
  function minor(v){
    if(typeof v!=='number'||!Number.isFinite(v)||v<0)throw Error('INVALID_MONEY');
    const result=Math.round(v*100);
    if(!Number.isSafeInteger(result)||Math.abs(v*100-result)>1e-6)throw Error('INVALID_MONEY');
    return result;
  }
  function date(v){
    if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
    const d=new Date(v+'T12:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v;
  }
  function validateQuote(q,request=null,context=null){
    // These are the exact public_quote(quote_core(...)) fields of 114494. No account or commission identifiers in the browser.
    const fields='contract_version,hotel_id,arrival_date,departure_date,adults,child_ages,allocation,mode,calendar_ready,available,currency,base_total,extras_total,extras,gross,due_now,due_to_partner';
    const couponFields=['coupon_code','discount_amount','pre_discount_total'];
    const hasCoupon=q&&couponFields.some(k=>Object.prototype.hasOwnProperty.call(q,k));
    if(!exactKeys(q,fields+(hasCoupon?','+couponFields.join(','):''))
      ||q.contract_version!=='hotels_public_booking_114494_v1'||q.hotel_id!==PILOT||!['A','B','C'].includes(q.mode)||q.currency!=='EUR'
      ||typeof q.available!=='boolean'||q.calendar_ready!==(q.mode!=='A')||!date(q.arrival_date)||!date(q.departure_date)||q.departure_date<=q.arrival_date
      ||!Number.isInteger(q.adults)||q.adults<1||q.adults>8||!Array.isArray(q.child_ages)||q.child_ages.some(a=>!Number.isInteger(a)||a<0||a>17)
      ||q.adults+q.child_ages.length>8||!Array.isArray(q.allocation)||q.allocation.length!==((q.adults+q.child_ages.length)>4?2:1)||!Array.isArray(q.extras))throw Error('INVALID_QUOTE');
    const gross=minor(q.gross),now=minor(q.due_now),later=minor(q.due_to_partner);
    const subtotal=minor(q.base_total)+minor(q.extras_total);
    if(hasCoupon&&(q.mode!=='A'||typeof q.coupon_code!=='string'||!q.coupon_code.trim()||q.coupon_code.length>64
      ||minor(q.pre_discount_total)!==subtotal||subtotal-minor(q.discount_amount)!==gross))throw Error('INVALID_COUPON_QUOTE');
    if(request&&(hasCoupon!==(typeof request.coupon_code==='string'&&request.coupon_code.length>0)
      ||(hasCoupon&&q.coupon_code!==request.coupon_code)))throw Error('COUPON_SCOPE');
    if((!hasCoupon&&subtotal!==gross)||later>gross||now>gross
      ||(q.mode==='A'&&now!==0)||(q.mode==='B'&&(now+later!==gross))||(q.mode==='C'&&(now<=0||now!==gross||later!==0)))throw Error('INVALID_PAYMENT_SPLIT');
    const ids=new Set();let guests=0,base=0;
    for(const a of q.allocation){
      if(!exactKeys(a,'room_type_id,room_rate_id,rate_plan_id,units,allocated_guests,pricing_guests,room_version,rate_version,stay_total,nightly_breakdown')
        ||!isUuid(a.room_type_id)||!isUuid(a.room_rate_id)||!isUuid(a.rate_plan_id)||ids.has(a.room_type_id)||a.units!==1
        ||!Number.isInteger(a.allocated_guests)||a.allocated_guests<1||a.allocated_guests>4
        ||!Number.isInteger(a.pricing_guests)||a.pricing_guests<1||a.pricing_guests>8
        ||!Number.isSafeInteger(a.room_version)||a.room_version<1||!Number.isSafeInteger(a.rate_version)||a.rate_version<1||!Array.isArray(a.nightly_breakdown))throw Error('INVALID_ALLOCATION');
      if(context&&!context.rooms.some(r=>r.id===a.room_type_id&&r.max_occupancy>=a.allocated_guests))throw Error('FOREIGN_ROOM');
      ids.add(a.room_type_id);guests+=a.allocated_guests;base+=minor(a.stay_total);
    }
    if(guests!==q.adults+q.child_ages.length||base!==minor(q.base_total))throw Error('INVALID_ALLOCATION_TOTAL');
    if(request&&(request.hotel_id!==PILOT||q.arrival_date!==request.arrival_date||q.departure_date!==request.departure_date||q.adults!==request.adults
      ||canonical(q.child_ages)!==canonical(request.child_ages)||q.allocation.length!==(request.room_type_id?1:2)
      ||(request.room_type_id&&!ids.has(request.room_type_id))))throw Error('QUOTE_SCOPE');
    return canonical(q);
  }
  // Preserve the exact provider URL; do not reconstruct it from the session ID.
  function checkoutUrl(url){
    if(typeof url!=='string'||url.length>4096||!/^https:\/\/checkout\.stripe\.com\/[A-Za-z0-9][A-Za-z0-9._~!$&'()*+,;=:@%/?#-]*$/.test(url)||/[^\x21-\x7e]/.test(url)||/%(?![0-9a-f]{2})/i.test(url)||/(\/|%2f)([.]|%2e){1,2}(\/|%2f|$)/i.test(url.split(/[?#]/,1)[0]))return false;
    try{const u=new URL(url);return u.origin==='https://checkout.stripe.com'&&!u.username&&!u.password&&!u.port&&u.pathname.length>1&&!u.pathname.startsWith('//');}catch{return false;}
  }
  function checkoutLink(url,holdExpiresAt,now=Date.now()){
    if(!checkoutUrl(url)||typeof holdExpiresAt!=='string'||!Number.isFinite(Date.parse(holdExpiresAt))||Date.parse(holdExpiresAt)<=now)return null;
    return url;
  }
  function validateStatus(v,id,pinned=null){
    if(!isUuid(id)||!v||v.order_id!==id||!['A','B','C'].includes(v.mode)||typeof v.payment_required!=='boolean'||v.quote?.mode!==v.mode)throw Error('INVALID_RECEIPT');
    // A starts as a request with zero online due. After acceptance the server
    // projects the existing immutable fee; only due_now changes in the receipt.
    const feeA=v.mode==='A'&&v.payment_required;
    if(v.payment_required!==(feeA||v.mode==='C'||(v.mode==='B'&&v.quote?.due_now>0)))throw Error('INVALID_RECEIPT');
    if(feeA){
      const due=minor(v.quote.due_now),gross=minor(v.quote.gross),later=minor(v.quote.due_to_partner);
      if(due<=0||due+later!==gross)throw Error('INVALID_REQUEST_FEE');
      const nights=(Date.parse(v.quote.departure_date+'T12:00:00Z')-Date.parse(v.quote.arrival_date+'T12:00:00Z'))/86400000;
      if(!Number.isInteger(nights)||nights<1||!Array.isArray(v.quote.allocation)||due!==1000*v.quote.allocation.length*nights)throw Error('INVALID_REQUEST_FEE');
    }
    const fingerprint=validateQuote(feeA?{...v.quote,due_now:0}:v.quote);
    if(pinned!==null&&pinned!==fingerprint)throw Error('RECEIPT_QUOTE_CHANGED');
    const states=v.mode==='A'&&!feeA?['request_pending','confirmed','declined','cancelled']:v.mode==='B'&&v.quote.due_now===0?['confirmed','cancelled']:['payment_pending','confirmed','payment_failed','expired','compensation_required','compensated','cancelled'];
    if(!states.includes(v.status))throw Error('INVALID_STATUS');
    if(v.checkout_url!=null&&(!v.payment_required||v.status!=='payment_pending'))throw Error('UNEXPECTED_CHECKOUT');
    if(v.checkout_url!=null&&!checkoutLink(v.checkout_url,v.hold_expires_at))throw Error('INVALID_CHECKOUT');
    return {orderId:id,mode:v.mode,status:v.status,quote:v.quote,checkoutUrl:v.checkout_url==null?null:checkoutLink(v.checkout_url,v.hold_expires_at),holdExpiresAt:v.hold_expires_at??null,
      ...(v.web_checkout===true&&v.status==='payment_pending'&&v.mode!=='A'?{web:true,ready:v.session_ready===true}:{})};
  }
  async function call(client,name,args){
    if(!client||typeof client.rpc!=='function')throw Error('NO_CLIENT');
    const {data,error}=await client.rpc(name,args);
    if(error){
      const e=Error('BOOKING_RPC_REJECTED');
      const message=String(error.message||'');
      e.bookingIssue=/hotels_v2_(?:invalid_coupon_input|coupon_not_applicable|coupon_customer_changed|coupon_snapshot_changed|coupon_mode_unsupported)/.test(message)?'coupon':/hotels_v2_invalid_referral/.test(message)?'referral':null;
      throw e;
    }
    return Array.isArray(data)&&data.length===1?data[0]:data;
  }
  async function capability(client){
    const d=await call(client,RPC.capability,{});
    if(!exactKeys(d,'contract_version,hotel_id,enabled')||d.contract_version!=='hotels_v2_paid_capability_v1'||d.hotel_id!==PILOT||typeof d.enabled!=='boolean')throw Error('INVALID_CAPABILITY');
    return d.enabled;
  }
  async function autoCapability(client){
    const d=await call(client,RPC.autoCapability,{});
    if(!exactKeys(d,'contract_version,hotel_id,enabled')||d.contract_version!=='hotels_stage42_auto_capability_v1'||d.hotel_id!==PILOT||typeof d.enabled!=='boolean')throw Error('INVALID_AUTO_CAPABILITY');
    return d.enabled;
  }
  function validCustomer(c,mode,codesEnabled){
    const hasReferral=c&&Object.prototype.hasOwnProperty.call(c,'referral_code');
    if(!c||typeof c.phone!=='string'||!/^\+?[0-9]{7,15}$/.test(c.phone)||!/[1-9]/.test(c.phone))throw Error('INVALID_PHONE');
    if(!exactKeys(c,'name,email,phone,lang'+(hasReferral?',referral_code,referral_source':''))||typeof c.name!=='string'||!c.name.trim()||c.name.length>160||typeof c.email!=='string'||c.email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)||!['pl','en','he'].includes(c.lang))throw Error('INVALID_CUSTOMER');
    const customer={name:c.name.trim(),email:c.email.trim(),phone:c.phone,lang:c.lang};
    if(hasReferral){
      if(mode!=='A'||!codesEnabled||typeof c.referral_code!=='string'||!/^[A-Za-z0-9_]{1,64}$/.test(c.referral_code)||!['manual','url','stored'].includes(c.referral_source))throw Error('INVALID_REFERRAL');
      customer.referral_code=c.referral_code;customer.referral_source=c.referral_source;
    }
    return customer;
  }
  let stripePromise;
  function loadStripe(){
    if(root.Stripe)return Promise.resolve();
    if(!stripePromise)stripePromise=new Promise((resolve,reject)=>{
      const s=document.createElement('script');
      const fail=()=>{s.remove();stripePromise=null;reject(Error('STRIPE_UNAVAILABLE'));};
      s.src='https://js.stripe.com/endive/stripe.js';s.async=true;
      s.onload=()=>root.Stripe?resolve():fail();s.onerror=fail;
      document.head.append(s);
    });
    return stripePromise;
  }
  function createSession(client,context){
    if(context?.hotel_id!==PILOT||!Array.isArray(context.rooms))throw Error('INVALID_CONTEXT');
    let generation=0,verified=null,busy=false,finalized=false,receipt=null;
    function invalidate(){if(!finalized&&!busy){generation++;verified=null;}}
    async function preview(request){
      if(finalized||busy)throw Error('BOOKING_SESSION_LOCKED');
      invalidate();const current=generation;const requestKey=canonical(request);
      if(request?.hotel_id!==PILOT)throw Error('REQUEST_SCOPE');
      const d=await call(client,RPC.options,{p_request:request});
      if(current!==generation||finalized||busy)throw Error('PREVIEW_SUPERSEDED');
      if(!exactKeys(d,'contract_version,quote,route,can_submit')||d.contract_version!=='hotels_v2_paid_options_v1'||typeof d.can_submit!=='boolean'||![null,'request','paid','auto'].includes(d.route))throw Error('INVALID_OPTIONS');
      const fingerprint=validateQuote(d.quote,request,context);
      const expected=d.quote.mode==='A'?'request':d.quote.mode==='B'&&d.quote.due_now===0?'auto':'paid';
      if(d.can_submit!==(d.route!==null)||(d.can_submit&&(!d.quote.available||d.route!==expected||(expected==='paid'&&d.quote.due_now<=0)||(expected==='request'&&context.can_submit!==true))))throw Error('ROUTE_SCOPE');
      if(d.can_submit)verified={requestKey,fingerprint,route:d.route,mode:d.quote.mode};
      return {canSubmit:d.can_submit,quote:d.quote,route:d.route};
    }
    async function status(){
      if(!receipt)throw Error('NO_RECEIPT');
      return validateStatus(await call(client,RPC.status,{p_order_id:receipt.id,p_lookup_token:receipt.token}),receipt.id,receipt.fingerprint);
    }
    async function submit(request,customer){
      if(busy||finalized||!verified||verified.requestKey!==canonical(request))throw Error('REVIEW_REQUIRED');
      const plan=verified;
      const c=validCustomer(customer,plan.mode,context.booking_codes_version==='hotels_v2_mode_a_codes_v1');
      if(request.coupon_code&&(plan.mode!=='A'||String(c.email).toLowerCase()!==request.coupon_email))throw Error('COUPON_SCOPE');
      verified=null;busy=true;let attempted=false;
      try{
        if(c.referral_code){
          const validated=await call(client,'validate_referral_code_public',{p_code:c.referral_code});
          if(validated?.ok!==true||typeof validated.referral_code!=='string'||!/^[A-Za-z0-9_]{1,64}$/.test(validated.referral_code))throw Error('INVALID_REFERRAL');
          c.referral_code=validated.referral_code;
        }
        const issued=await call(client,plan.route==='request'?RPC.quoteA:plan.route==='auto'?RPC.quoteAuto:RPC.quotePaid,{p_request:request});
        if(!isUuid(issued?.quote_id)||!isToken(issued?.lookup_token)||validateQuote(issued.quote,request,context)!==plan.fingerprint)throw Error('QUOTE_CHANGED');
        receipt={id:issued.quote_id,token:issued.lookup_token,fingerprint:plan.fingerprint};
        const web=plan.route==='paid'&&typeof client.functions?.invoke==='function';
        if(web)void loadStripe().catch(()=>{});
        attempted=true;finalized=true;
        const value=await call(client,plan.route==='request'?RPC.beginA:plan.route==='auto'?RPC.beginAuto:web?'ce_begin_hotel_web_checkout':RPC.beginPaid,{p_quote_id:receipt.id,p_lookup_token:receipt.token,p_customer:c});
        return {result:validateStatus(value,receipt.id,plan.fingerprint),uncertain:false};
      }catch(error){
        if(!attempted)throw error;
        // On any ambiguous write result, do only the original read RPC. Never issue or begin again.
        try{return {result:await status(),uncertain:false};}catch(_){return {result:null,uncertain:true};}
      }finally{busy=false;}
    }
    function privateReceipt(){
      if(!finalized||!receipt)throw Error('NO_RECEIPT');
      return {reference:receipt.id,code:receipt.token};
    }
    return Object.freeze({preview,submit,status,invalidate,privateReceipt,isFinalized:()=>finalized});
  }
  async function lookup(client,id,token){
    if(!isUuid(id)||!isToken(token))throw Error('INVALID_LOOKUP');
    return validateStatus(await call(client,RPC.status,{p_order_id:id,p_lookup_token:token}),id);
  }
  const UI=Object.freeze({
    en:{title:'Check availability and book',intro:'The Hotel’s current calendar and payment configuration determine the booking method.',total:'Stay total',now:'Pay online now',later:'Pay the Hotel separately',request:'Send stay request',pay:'Create booking and proceed to payment',unavailable:'These dates cannot be booked now.',changed:'The quote changed or could not be verified. Check availability again.',processing:'Creating the booking…',request_pending:'Request received. Awaiting the Partner’s decision.',confirmed:'Your stay is confirmed.',declined:'The Partner declined the request.',cancelled:'Your stay has been cancelled. Contact the booking team about settlement.',payment_pending:'Awaiting verified payment. Do not start another booking.',payment_failed:'Payment failed. The reservation is not confirmed.',expired:'The payment session has ended. The stay is not confirmed.',compensation_required:'Payment was received but the stay could not be confirmed. Refund processing is pending.',compensated:'The payment compensation is complete. The stay is not confirmed.',uncertain:'The result is uncertain. Save your private receipt and check status; do not start a duplicate booking.',link:'Open secure Stripe Checkout',waiting:'Preparing the payment link. Check status if it does not appear.',lookup:'Check a previous booking',receipt:'Download private booking receipt',hint:'Save the private reference and code before leaving this page. Never share them publicly.'},
    pl:{title:'Sprawdź dostępność i zarezerwuj',intro:'Aktualny kalendarz i konfiguracja płatności obiektu decydują o sposobie rezerwacji.',total:'Całkowita cena pobytu',now:'Płatność online teraz',later:'Do zapłaty bezpośrednio u partnera',request:'Wyślij zapytanie o pobyt',pay:'Utwórz rezerwację i przejdź do płatności',unavailable:'Tego terminu nie można teraz zarezerwować.',changed:'Cena lub dostępność uległa zmianie albo nie udało się ich potwierdzić. Sprawdź ponownie.',processing:'Tworzenie rezerwacji…',request_pending:'Zapytanie przyjęte. Oczekuje na decyzję partnera.',confirmed:'Twój pobyt został potwierdzony.',declined:'Partner odrzucił zapytanie.',cancelled:'Twój pobyt został anulowany. Skontaktuj się z zespołem w sprawie rozliczenia.',payment_pending:'Oczekiwanie na zweryfikowaną płatność. Nie twórz drugiej rezerwacji.',payment_failed:'Płatność nie powiodła się. Pobyt nie jest potwierdzony.',expired:'Sesja płatności zakończyła się. Pobyt nie jest potwierdzony.',compensation_required:'Otrzymano płatność, ale nie udało się potwierdzić pobytu. Zwrot jest w trakcie obsługi.',compensated:'Obsługa zwrotu została zakończona. Pobyt nie jest potwierdzony.',uncertain:'Wynik jest niepewny. Zapisz prywatne potwierdzenie i sprawdź status, nie twórz drugiej rezerwacji.',link:'Otwórz bezpieczną płatność Stripe',waiting:'Przygotowywanie linku do płatności. Sprawdź status, jeśli link się nie pojawi.',lookup:'Sprawdź wcześniejszą rezerwację',receipt:'Pobierz prywatne potwierdzenie rezerwacji',hint:'Zapisz prywatny numer i kod przed opuszczeniem strony. Nie udostępniaj ich publicznie.'},
    he:{title:'בדיקת זמינות והזמנה',intro:'לוח השנה והגדרות התשלום של המלון קובעים את אופן ההזמנה.',total:'מחיר כולל לשהייה',now:'תשלום מקוון כעת',later:'תשלום ישירות למלון',request:'שליחת בקשת שהייה',pay:'יצירת הזמנה ומעבר לתשלום',unavailable:'לא ניתן להזמין תאריכים אלו כעת.',changed:'לא ניתן לאמת את המחיר או הזמינות. יש לבדוק שוב.',processing:'יצירת הזמנה…',request_pending:'הבקשה התקבלה וממתינה להחלטת השותף.',confirmed:'השהייה אושרה.',declined:'השותף דחה את הבקשה.',cancelled:'השהייה בוטלה. יש לפנות לצוות ההזמנות בנוגע להסדר הכספי.',payment_pending:'ממתינים לאימות התשלום. אין ליצור הזמנה נוספת.',payment_failed:'התשלום נכשל. השהייה לא אושרה.',expired:'חלון התשלום נסגר. השהייה לא אושרה.',compensation_required:'התשלום התקבל אך השהייה לא אושרה. ההחזר בטיפול.',compensated:'הטיפול בהחזר הושלם. השהייה לא אושרה.',uncertain:'תוצאת ההזמנה אינה ידועה. שמרו את האישור הפרטי ובדקו מצב; אין להזמין שוב.',link:'פתיחת תשלום מאובטח ב-Stripe',waiting:'קישור התשלום בהכנה. יש לבדוק מצב אם הקישור אינו מופיע.',lookup:'בדיקת הזמנה קודמת',receipt:'הורדת אישור הזמנה פרטי',hint:'שמרו את המספר והקוד הפרטיים לפני עזיבת הדף. אין לפרסם אותם.'},
  });
  const escapeHtml=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  function mountDisabledLookup(target,client,locale,base,copy){
    const h=escapeHtml,section=document.createElement('section');section.className='offer-card offer-section';section.dir=locale==='he'?'rtl':'ltr';
    section.setAttribute('data-hotel-paid-lookup-v1','');
    const title={en:'Check a previous paid booking',pl:'Sprawdź wcześniejszą płatną rezerwację',he:'בדיקת הזמנה קודמת ששולמה'}[locale];
    section.innerHTML=`<details><summary>${h(title)}</summary><form data-paid-lookup autocomplete="off"><div class="offer-form"><label>${h(base.reference)}<input name="reference" required maxlength="36" autocomplete="off"></label><label>${h(base.privateCode)}<input name="code" type="password" required maxlength="64" autocomplete="off"></label><button class="btn-primary" type="submit">${h(base.checkStatus)}</button><p role="status" data-paid-lookup-feedback></p><a class="btn-primary" data-paid-lookup-checkout target="_blank" rel="noopener noreferrer" hidden>${h(copy.link)}</a></div></form></details>`;
    const f=section.querySelector('form'),b=f.querySelector('button'),note=section.querySelector('[data-paid-lookup-feedback]'),link=section.querySelector('a');
    f.addEventListener('submit',async e=>{e.preventDefault();if(b.disabled)return;b.disabled=true;const id=f.elements.reference.value.trim(),token=f.elements.code.value.trim();f.elements.code.value='';note.textContent='';link.hidden=true;link.removeAttribute('href');link.onclick=null;
      try{const r=await lookup(client,id,token);if(r.mode==='A')throw Error('USE_REQUEST_LOOKUP');note.textContent=copy[r.status]+' '+base.reference+': '+r.orderId;const url=checkoutLink(r.checkoutUrl,r.holdExpiresAt);if(url){link.href=url;link.hidden=false;link.onclick=event=>{if(!checkoutLink(url,r.holdExpiresAt)){event.preventDefault();link.hidden=true;link.removeAttribute('href');}};}}
      catch(_){note.textContent=base.statusUnavailable;}finally{b.disabled=false;}});
    target.appendChild(section);
  }
  async function mount({hotelId,target,client,lang='en',experience=null}={}){
    const A=root.HotelsV2PublicRequest114497;
    if(hotelId!==PILOT||!target||!client||!A)return null;
    const locale=A.language(lang),copy=UI[locale],base=A.COPY[locale],h=escapeHtml;
    // Gate OFF stops new writes, not access to earlier paid bookings.
    try{const [paid,auto]=await Promise.all([capability(client),autoCapability(client).catch(()=>false)]);if(!paid&&!auto){if(!experience)mountDisabledLookup(target,client,locale,base,copy);return null;}}catch(_){return null;}
    const section=document.createElement('section');section.className='offer-card offer-section';section.setAttribute('data-hotel-paid-booking-v1','');section.dir=locale==='he'?'rtl':'ltr';
    section.innerHTML='<h2>'+h(copy.title)+'</h2><p>'+h(copy.intro)+'</p><p data-paid-load role="status">'+h(copy.processing)+'</p>';target.appendChild(section);
    let context;
    try{context=A.validateContext(await call(client,A.RPC.context,{}));}catch(_){section.querySelector('[data-paid-load]').textContent=copy.unavailable;return section;}
    const session=createSession(client,context);
    const codesEnabled=context.booking_codes_version==='hotels_v2_mode_a_codes_v1';
    const codesCopy={
      en:{heading:'I have a promo or referral code',coupon:'Promo code',referral:'Referral code',notice:'Codes currently apply only to bookings requiring partner acceptance.',unsupported:'This automatic booking does not support codes. Remove the code and check availability again.',invalidCoupon:'This promo code is invalid or does not apply to this stay.',invalidReferral:'Invalid referral code.',discount:'Discount'},
      pl:{heading:'Mam kod promocyjny lub polecający',coupon:'Kod promocyjny',referral:'Kod polecający',notice:'Kody dotyczą obecnie tylko rezerwacji wymagających akceptacji partnera.',unsupported:'Ta automatyczna rezerwacja nie obsługuje kodów. Usuń kod i ponownie sprawdź dostępność.',invalidCoupon:'Kod promocyjny jest nieprawidłowy lub nie dotyczy tego pobytu.',invalidReferral:'Kod polecający jest nieprawidłowy.',discount:'Rabat'},
      he:{heading:'יש לי קוד מבצע או הפניה',coupon:'קוד מבצע',referral:'קוד הפניה',notice:'קודים זמינים כעת רק להזמנות הדורשות אישור השותף.',unsupported:'הזמנה אוטומטית זו אינה תומכת בקודים. הסירו את הקוד ובדקו זמינות שוב.',invalidCoupon:'קוד המבצע אינו תקף לשהייה זו.',invalidReferral:'קוד הפניה לא תקף.',discount:'הנחה'}
    }[locale];
    function errorText(error){
      return error?.bookingIssue==='coupon'||['INVALID_COUPON','COUPON_EMAIL','COUPON_SCOPE','INVALID_COUPON_QUOTE'].includes(error?.message)?codesCopy.invalidCoupon:
        error?.bookingIssue==='referral'||error?.message==='INVALID_REFERRAL'?codesCopy.invalidReferral:copy.changed;
    }
    const money=v=>new Intl.NumberFormat(locale,{style:'currency',currency:'EUR'}).format(v);
    section.innerHTML=`<h2>${h(copy.title)}</h2><p>${h(copy.intro)}</p>
      <form data-paid-form><div class="offer-form">
        <label>${h(base.arrival)}<input name="arrival_date" type="date" required></label>
        <label>${h(base.departure)}<input name="departure_date" type="date" required></label>
        <label>${h(base.adults)}<input name="adults" type="number" min="1" max="8" value="2" required></label>
        <label>${h(base.children)}<input name="children" type="number" min="0" max="7" value="0" required></label>
        ${context.children_policy==='minimum_age'?'<p>'+h(base.childMinimum.replace('{age}',String(context.minimum_child_age)))+'</p>':''}
        <div class="offer-span-full ce-request-age-grid" data-paid-ages></div><label class="offer-span-full" data-paid-room>${h(base.room)}<select name="room_type_id">${context.rooms.map(r=>`<option value="${h(r.id)}">${h(r.name_i18n?.[locale]||r.name_i18n?.en||r.code)}</option>`).join('')}</select></label>
        <div class="offer-span-full" data-paid-extras>${context.extras.filter(x=>x.is_mandatory!==true).map(x=>`<label><input type="checkbox" data-request-extra value="${h(x.id)}"> ${h(x.name_i18n?.[locale]||x.name_i18n?.en||x.code||x.id)}</label>`).join('')}</div>
        <label>${h(base.name)}<input name="name" required maxlength="160" autocomplete="name"></label>
        <label>${h(base.email)}<input name="email" type="email" required maxlength="254" autocomplete="email"></label>
        <label class="offer-span-full">${h(base.phone)}<input name="phone" type="tel" inputmode="tel" dir="ltr" required maxlength="32" autocomplete="tel" placeholder="+357 …"></label>
        ${codesEnabled?`<details class="offer-span-full ce-request-codes" data-paid-codes><summary>${h(codesCopy.heading)}</summary><p>${h(codesCopy.notice)}</p><div class="ce-request-code-grid"><label>${h(codesCopy.coupon)}<input name="coupon_code" maxlength="64" autocomplete="off" spellcheck="false" autocapitalize="characters"></label><label>${h(codesCopy.referral)}<input name="referral_code" maxlength="64" autocomplete="off" spellcheck="false"></label></div></details>`:''}
        <div class="offer-span-full ce-v2-quote"><div class="ce-v2-price" ${experience?'':'hidden'}><span>${h(copy.total)}</span><strong data-paid-total>—</strong></div><div role="status" aria-live="polite" data-paid-feedback></div></div>
        ${experience?'':`<button type="button" class="btn-primary" data-paid-preview>${h(base.preview)}</button>`}
        <button type="submit" class="btn-primary ce-v2-primary offer-span-full" data-paid-submit disabled>${h(copy.request)}</button>
      </div></form>
      <div data-paid-receipt hidden><p>${h(copy.hint)}</p><button type="button" class="btn-primary" data-paid-download>${h(copy.receipt)}</button>
      <button type="button" class="btn-primary" data-paid-status>${h(base.checkStatus)}</button>
      <a class="btn-primary" data-paid-checkout hidden target="_self" rel="noopener noreferrer">${h(copy.link)}</a><p role="status" data-paid-receipt-feedback></p></div>
      ${experience?'':`      <details><summary>${h(copy.lookup)}</summary><form data-paid-lookup autocomplete="off"><div class="offer-form"><label>${h(base.reference)}<input name="reference" required maxlength="36" autocomplete="off"></label><label>${h(base.privateCode)}<input name="code" type="password" required maxlength="64" autocomplete="off"></label><button class="btn-primary" type="submit">${h(base.checkStatus)}</button><p role="status" data-paid-lookup-feedback></p><a class="btn-primary" data-paid-lookup-checkout target="_blank" rel="noopener noreferrer" hidden>${h(copy.link)}</a></div></form></details>`}`;
    const form=section.querySelector('[data-paid-form]'),feedback=section.querySelector('[data-paid-feedback]'),preview=section.querySelector('[data-paid-preview]'),submit=section.querySelector('[data-paid-submit]');
    const ages=section.querySelector('[data-paid-ages]'),room=section.querySelector('[data-paid-room]'),area=section.querySelector('[data-paid-receipt]'),checkout=section.querySelector('[data-paid-checkout]'),statusButton=section.querySelector('[data-paid-status]');
    let revision=0,submitting=false,checking=false,timer=null,polls=0,previewTimer=null,activePreview=null;
    const referralField=form.elements.referral_code;
    let referralSource='manual';
    if(referralField){
      const stored=root.CE_REFERRAL_BOOTSTRAP?.getStoredData?.();
      if(!root.CE_STATE?.profile?.referred_by&&stored?.code&&/^[A-Za-z0-9_]{1,64}$/.test(stored.code)){
        referralField.value=stored.code;referralSource=['url','stored'].includes(stored.source)?stored.source:'stored';
        section.querySelector('[data-paid-codes]').open=true;
      }
      if(root.CE_STATE?.profile?.referred_by)referralField.closest('label').hidden=true;
    }
    function customerFromForm(){
      const customer={name:form.elements.name.value.trim(),email:form.elements.email.value.trim(),phone:A.phoneValue(form.elements.phone.value),lang:locale};
      const referral=String(referralField?.value||'').trim();
      if(referral){customer.referral_code=referral;customer.referral_source=referralSource;}
      return customer;
    }
    const totalDisplay=section.querySelector('[data-paid-total]');
    function invalidate(){revision++;session.invalidate();submit.disabled=true;feedback.textContent='';totalDisplay.textContent='—';if(previewTimer!==null){root.clearTimeout(previewTimer);previewTimer=null;}}
    function guestFields(){
      const count=Math.min(7,Math.max(0,Number(form.elements.children.value)||0));const prior=Array.from(ages.querySelectorAll('input'),node=>node.value);ages.replaceChildren();
      for(let i=0;i<count;i++){const label=document.createElement('label'),input=document.createElement('input');label.textContent=base.age+' '+(i+1);input.type='number';input.min=context.children_policy==='minimum_age'?String(context.minimum_child_age):'0';input.max='17';input.required=true;input.value=prior[i]||'';input.setAttribute('data-request-child-age','');label.appendChild(input);ages.appendChild(label);}
      const total=(Number(form.elements.adults.value)||0)+count,rule=context.allocation_rules.find(r=>r.min_guest_count<=total&&r.max_guest_count>=total);room.hidden=rule?.allocation_mode!=='customer_choice';form.elements.room_type_id.required=!room.hidden;if(room.hidden)feedback.textContent=base.bundle;
    }
    let inCart=false,opened=false,lastResult=null;
    const notice=section.querySelector('[data-paid-receipt-feedback]');
    const slow={
      pl:'Płatność jeszcze nie jest gotowa. Sprawdź status tej rezerwacji. Nie składaj drugiej.',
      en:'Payment is not ready yet. Check this booking’s status. Do not book again.',
      he:'התשלום עדיין לא מוכן. בדקו את מצב ההזמנה הזו. אין ליצור הזמנה נוספת.'
    }[locale];
    function forward(result){
      if(opened||inCart||!session.isFinalized()||result.status!=='payment_pending'||
        !['B','C'].includes(result.mode)||result.orderId!==session.privateReceipt().reference||
        !result.quote.calendar_ready||!result.quote.available||!(result.quote.due_now>0))return;
      const link=checkoutLink(result.checkoutUrl,result.holdExpiresAt);
      if(!link||!section.isConnected||section.closest('[hidden],[aria-hidden="true"],.g9-park')||
        !section.getClientRects().length||root.getComputedStyle(section).visibility==='hidden'||document.visibilityState==='hidden')return;
      // Use this tab, including on iOS. The verified anchor stays usable on back/blocked navigation.
      opened=true;
      try{root.location.assign(link);}catch(_){checkout.focus();}
    }
    function showLink(link,result){
      link.hidden=true;link.removeAttribute('href');link.onclick=null;
      if(result?.checkoutUrl){const verified=checkoutLink(result.checkoutUrl,result.holdExpiresAt);if(verified){link.href=verified;link.hidden=false;link.onclick=e=>{if(!checkoutLink(verified,result.holdExpiresAt)){e.preventDefault();link.hidden=true;link.removeAttribute('href');}};}}
    }
    function describe(result){return copy[result.status]+' '+base.reference+': '+result.orderId+(result.status==='payment_pending'&&!result.checkoutUrl?' '+copy.waiting:'');}
    let webPanel=null,settling=false,releaseTimer=null;
    const words=(pl,en,he)=>({pl,en,he})[locale];
    const verifyPayment=words('Sprawdzamy wpłatę. Nie płać ponownie.','Verifying your payment. Do not pay again.','התשלום בבדיקה. אין לשלם שוב.');
    function clearPanel(){
      root.clearTimeout(releaseTimer);
      webPanel?.dispose?.();
      webPanel?.remove();
      webPanel=null;
    }
    function openWebPayment(r){
      if(inCart||webPanel||!section.isConnected||!session.isFinalized())return;
      const {reference,code}=session.privateReceipt();
      if(reference!==r.orderId||!r.quote.calendar_ready||!r.quote.available||!(r.quote.due_now>0))return;
      const panel=document.createElement('div');
      webPanel=panel;panel.className='ce-stay-pay';
      const add=(tag,text,cls)=>{
        const el=document.createElement(tag);el.className=cls;el.textContent=text;
        if(tag==='button')el.type='button';
        panel.append(el);return el;
      };
      add('small',words('Termin pozostaje dostępny do potwierdzenia wpłaty.','Dates remain available until payment is verified.','התאריכים נשארים זמינים עד לאימות התשלום.'),'ce-stay-note');
      const host=add('div','','ce-stay-fields');
      const msg=add('div','','ce-stay-msg');msg.setAttribute('role','status');
      const pay=add('button',words('Zapłać','Pay','תשלום')+' · '+money(r.quote.due_now),'btn-primary ce-stay-submit');
      const retry=add('button',words('Wczytaj płatność ponownie','Reload payment form','טעינה מחדש'),'btn-primary');
      const cancel=add('button',words('Anuluj płatność','Cancel payment','ביטול התשלום'),'ce-stay-cancel');
      let locked=false,complete=false,field=null,attempt=0,waiting=null;
      const alive=()=>webPanel===panel&&panel.isConnected;
      const lock=(v)=>{locked=v;pay.disabled=v||!complete;cancel.disabled=v;retry.disabled=v;};
      let statusTimer=null,watching=false;
      // The admin may close Checkout while this tab is open. Never remount an
      // active Stripe field on a read, nor race a confirm/cancel operation.
      async function checkClosed(){
        if(!alive()){panel.dispose();return;}
        if(locked||watching||checking||document.hidden)return;
        watching=true;
        const serial=attempt;
        try{
          const next=await session.status();
          if(alive()&&serial===attempt&&!locked&&!checking&&next.status!=='payment_pending'){
            displayResult(next);
          }
        }catch{/* A failed background read is not proof of cancellation. */}
        finally{watching=false;}
      }
      panel.dispose=()=>{
        attempt++;root.clearTimeout(waiting);root.clearInterval(statusTimer);
        root.removeEventListener('focus',checkClosed);
        document.removeEventListener('visibilitychange',checkClosed);
        try{field?.destroy();}catch{}
        field=null;
      };
      const invoke=async action=>{
        const {data,error}=await client.functions.invoke('hotels-stay-checkout',{body:{action,order_id:reference,token:code}});
        if(error||!data)throw Error('CHECKOUT_UNAVAILABLE');
        return data;
      };
      const settle=()=>{
        if(!alive())return;
        settling=true;clearPanel();notice.textContent=verifyPayment;statusButton.hidden=false;
        polls=0;schedule(lastResult);
      };
      cancel.onclick=async()=>{
        if(locked||!alive())return;
        lock(true);
        try{
          if((await invoke('cancel')).closed!==true)throw Error();
          if(!alive())return;
          clearPanel();settling=true;statusButton.hidden=false;await refreshStatus();
        }catch{
          if(alive()){lock(false);msg.textContent=words('Nie potwierdzono anulowania. Sprawdź status.','Cancellation not verified. Check the status.','הביטול לא אומת. בדקו את המצב.');statusButton.hidden=false;}
        }
      };
      async function render(){
        panel.dispose();const serial=attempt;
        root.addEventListener('focus',checkClosed);
        document.addEventListener('visibilitychange',checkClosed);
        statusTimer=root.setInterval(checkClosed,30000);
        const current=()=>alive()&&serial===attempt;
        complete=false;lock(false);retry.hidden=true;pay.hidden=true;
        msg.textContent=words('Wczytujemy bezpieczny formularz…','Loading secure payment…','טוענים טופס תשלום מאובטח…');
        const fail=()=>{
          if(!current())return;
          panel.dispose();host.replaceChildren();pay.hidden=true;retry.hidden=false;lock(false);
          msg.textContent=words('Nie udało się otworzyć płatności. Spróbuj ponownie w tym oknie.','Payment could not load. Retry in this window.','לא ניתן לטעון את התשלום. נסו שוב בחלון הזה.');
          statusButton.hidden=false;
        };
        waiting=root.setTimeout(fail,20000);
        try{
          const [,data]=await Promise.all([loadStripe(),invoke('open')]);
          if(!current())return;
          if(!/^cs_live_[a-zA-Z0-9_]+_secret_/.test(data.clientSecret))throw Error();
          const sdk=root.Stripe('pk_live_51Lhv00FCQcJNEjaCNoL9xfwXK39NPMDd6j7U4Dbn1FD1YxKPar8ychQaOxvucuibwVRrdSdIE5OSAO1knHOUmdOY00EHlah8nV',{locale}).initCheckoutElementsSdk({
            clientSecret:Promise.resolve(data.clientSecret),
            elementsOptions:{appearance:{variables:{colorPrimary:'#00786c',borderRadius:'12px',fontSizeBase:'16px'}}}
          });
          const loaded=await sdk.loadActions();
          if(!current())return;
          if(loaded.type!=='success')throw Error();
          field=sdk.createPaymentElement({layout:'tabs'});
          field.on('loaderror',fail);
          field.on('ready',()=>{if(current()){root.clearTimeout(waiting);msg.textContent='';pay.hidden=false;}});
          field.on('change',e=>{if(current()){complete=e.complete;pay.disabled=locked||!complete;}});
          field.mount(host);
          pay.onclick=async()=>{
            if(!current()||locked||!complete)return;
            lock(true);statusButton.hidden=true;
            msg.textContent=words('Sprawdzamy termin…','Checking availability…','בודקים זמינות…');
            let gate;
            try{gate=await call(client,'ce_start_hotel_payment',{p_order:reference,p_token:code});}catch{}
            if(!current())return;
            if(gate!=='ready'){
              msg.textContent=gate==='busy'?words('Ktoś właśnie płaci za ten termin. Spróbuj za chwilę.','Another guest is paying for these dates. Try again shortly.','לקוח אחר משלם עבור התאריכים. נסו שוב בעוד רגע.'):
                gate==='changed'?words('Termin lub cena uległy zmianie. Anuluj tę płatność i wybierz daty ponownie.','Availability or price changed. Cancel this payment and reselect dates.','הזמינות או המחיר השתנו. בטלו ובחרו שוב תאריכים.'):
                words('Nie można potwierdzić terminu. Sprawdź status.','Could not verify these dates. Check the status.','לא ניתן לאמת את התאריכים. בדקו את המצב.');
              lock(false);statusButton.hidden=false;return;
            }
            msg.textContent=verifyPayment;
            try{
              const response=await loaded.actions.confirm({redirect:'if_required'});
              if(!current())return;
              if(response?.type==='error'||response?.error){
                msg.textContent=response.error?.message||words('Sprawdź dane płatności.','Check your payment details.','בדקו את פרטי התשלום.');
                lock(false);statusButton.hidden=false;return;
              }
            }catch{/* Unknown result: reconcile only, never re-submit. */}
            settle();
          };
        }catch{fail();}
      }
      retry.onclick=render;area.prepend(panel);
      releaseTimer=root.setTimeout(()=>{
        if(!alive()||locked)return;
        clearPanel();settling=true;statusButton.hidden=false;
        notice.textContent=words('Minął czas na płatność. Sprawdź status w rezerwacjach.','The payment window has ended. Check your bookings.','זמן התשלום עבר. בדקו את ההזמנות שלכם.');
      },Math.max(0,Date.parse(r.holdExpiresAt)-Date.now()));
      void render();
      panel.scrollIntoView?.({block:'nearest'});
    }
    function displayResult(result){
      lastResult=result;
      const online=result.mode!=='A'&&result.status==='payment_pending';
      section.dataset.webPayment=String(online&&!!result.web);
      if(!online)clearPanel();
      showLink(checkout,result);feedback.textContent=describe(result);
      area.hidden=false;
      if(online&&result.checkoutUrl)checkout.textContent=copy.link+' · '+money(result.quote.due_now);
      if(experience?.presentReceipt){
        experience.presentReceipt(result,result.orderId);
        section.dataset.receiptReady='true';
        section.querySelector('[data-paid-download]').hidden=true;
        area.querySelector('p').hidden=true;
        section.querySelector('[data-paid-receipt-feedback]').textContent=({en:'Manage your booking from your account.',pl:'Zarządzaj rezerwacją na swoim koncie.',he:'נהלו את ההזמנה בחשבון שלכם.'})[locale];
        statusButton.hidden=!(result.mode!=='A'&&result.status==='payment_pending');
        if(result.mode==='A')showLink(checkout,null);
        form.hidden=true;
        const intro=section.querySelector('h2 + p');
        if(intro)intro.hidden=true;
        if(online){
          notice.textContent='';
          statusButton.hidden=!result.checkoutUrl&&polls<5;
          if(!polls&&!inCart)section.scrollIntoView?.({block:'nearest'});
        }
      }
      if(online&&result.ready){
        statusButton.hidden=!settling;
        notice.textContent=settling?verifyPayment:'';
        if(!settling)openWebPayment(result);
      }
      if(online&&result.checkoutUrl){
        area.prepend(checkout);
        forward(result);
      }
    }
    function schedule(result){
      if(timer!==null){root.clearTimeout(timer);timer=null;}
      if(!section.isConnected||result?.status!=='payment_pending'||result.mode==='A'||result.checkoutUrl||(result.ready&&!settling))return;
      if(polls>=38||Date.parse(result.holdExpiresAt)<=Date.now()){
        notice.textContent=settling?verifyPayment:slow;
        section.querySelector('[data-hotel-v2-account-receipt] progress')?.remove();
        statusButton.hidden=false;
        return;
      }
      const delay=polls<5?900:polls<15?2000:4500;
      timer=root.setTimeout(()=>{timer=null;polls++;void refreshStatus(false);},delay);
    }
    async function refreshStatus(manual=true){
      if(checking||submitting||!session.isFinalized()||!section.isConnected)return;
      if(manual&&!section.closest('.g9-park'))inCart=false;
      checking=true;statusButton.disabled=true;if(manual)polls=0;
      try{const r=await session.status();displayResult(r);schedule(r);}catch(_){
        showLink(checkout,null);notice.textContent=copy.uncertain;statusButton.hidden=false;
        schedule(lastResult);
      }
      finally{checking=false;statusButton.disabled=false;}
    }
    const previewCopy={
      en:{dates:'Select your stay dates',checking:'Checking price and availability…',couponEmail:'Enter your email to check the promo code.'},
      pl:{dates:'Wybierz daty pobytu',checking:'Sprawdzamy cenę i dostępność…',couponEmail:'Uzupełnij e-mail, aby sprawdzić kod promocyjny.'},
      he:{dates:'בחרו תאריכי שהייה',checking:'בודקים מחיר וזמינות…',couponEmail:'הזינו דוא״ל כדי לבדוק את קוד המבצע.'}
    }[locale];
    function queuePreview(immediate=false){
      if(submitting||session.isFinalized()||!section.isConnected)return;
      // A click during the same in-flight preview does not create another RPC.
      if(immediate&&activePreview===revision)return;
      invalidate();const gen=revision;
      let request;
      try{request=A.prepareRequest(form,context);}catch(error){
        feedback.textContent=error?.message==='COUPON_EMAIL'?previewCopy.couponEmail:
          error?.message==='INVALID_GUESTS'?base.guestError:error?.message==='INVALID_CHILD_POLICY'?base.childPolicyError:
          error?.message==='INVALID_COUPON'?codesCopy.invalidCoupon:previewCopy.dates;return;
      }
      feedback.textContent=previewCopy.checking;
      if(immediate){void runPreview(request,gen);return;}
      previewTimer=root.setTimeout(()=>{previewTimer=null;void runPreview(request,gen);},request.coupon_code?220:100);
    }
    form.addEventListener('input',e=>{
      if(submitting||session.isFinalized())return;
      if(e.target===referralField)referralSource='manual';
      if(e.target.name==='name'||e.target.name==='phone'||(e.target.name==='email'&&!String(form.elements.coupon_code?.value||'').trim()))return;
      if(['adults','children'].includes(e.target.name))guestFields();
      queuePreview();
    });
    preview?.addEventListener('click',()=>queuePreview(true));
    async function runPreview(request,gen){
      if(submitting||session.isFinalized()||gen!==revision||!section.isConnected)return;
      activePreview=gen;
      try{const r=await session.preview(request);if(gen!==revision||submitting||session.isFinalized())return;
        if(!r.canSubmit&&!r.quote.available&&request.room_type_id){
          feedback.textContent=copy.unavailable;
          const total=request.adults+request.child_ages.length;
          // The quote service is authoritative for typed dates, stale calendars and booking rules.
          for(const candidate of context.rooms){
            if(candidate.id===request.room_type_id||candidate.max_occupancy<total)continue;
            const alternative=await createSession(client,context).preview({...request,room_type_id:candidate.id}).catch(()=>null);
            if(gen!==revision||submitting||session.isFinalized()||!section.isConnected)return;
            if(!alternative?.canSubmit)continue;
            const offer=document.createElement('button');
            offer.type='button';offer.className='btn-secondary';
            offer.textContent=({pl:'Wybierz dostępny apartament',en:'Choose available apartment',he:'בחירת דירה זמינה'})[locale]+' · '+
              (candidate.name_i18n?.[locale]||candidate.name_i18n?.en||candidate.code)+' · '+money(alternative.quote.gross);
            offer.onclick=()=>{
              if(gen!==revision||submitting||session.isFinalized())return;
              const picker=form.elements.room_type_id;
              for(const opt of picker.options)opt.disabled=false;
              picker.value=candidate.id;
              const info=picker.parentElement.querySelector('.ce-busy-hint');
              if(info)info.hidden=true;
              picker.dispatchEvent(new Event('input',{bubbles:true}));
              picker.focus();
            };
            feedback.append(document.createElement('br'),offer);
          }
          return;
        }
        const feeLabel={en:'Booking fee after acceptance',pl:'Opłata rezerwacyjna po akceptacji',he:'דמי הזמנה לאחר אישור'}[locale];
        totalDisplay.textContent=money(r.quote.gross);
        feedback.textContent=copy.total+': '+money(r.quote.gross)+(r.quote.mode==='A'?' · '+base.notice+' · '+feeLabel+': '+money(r.quote.gross-r.quote.due_to_partner)+' · '+copy.later+': '+money(r.quote.due_to_partner):' · '+copy.now+': '+money(r.quote.due_now)+' · '+copy.later+': '+money(r.quote.due_to_partner));
        if(r.quote.coupon_code)feedback.textContent+=' · '+codesCopy.discount+': −'+money(r.quote.discount_amount);
        if(!r.canSubmit){feedback.textContent+=' · '+copy.unavailable;return;}
        if(r.route!=='request'&&String(referralField?.value||'').trim()){feedback.textContent+=' · '+codesCopy.unsupported;return;}
        submit.textContent=r.route==='request'?copy.request:r.route==='auto'?({en:'Book stay',pl:'Zarezerwuj pobyt',he:'הזמנת שהייה'}[locale]):
          (r.quote.mode==='B'?{en:'Pay booking fee',pl:'Wpłać opłatę rezerwacyjną',he:'תשלום דמי הזמנה'}:{en:'Pay in full',pl:'Zapłać całość',he:'תשלום מלא'})[locale]+' · '+money(r.quote.due_now);
        submit.disabled=false;
      }catch(error){if(gen===revision&&!submitting&&!session.isFinalized())feedback.textContent=errorText(error);}finally{if(activePreview===gen)activePreview=null;}
    }
    form.addEventListener('submit',async e=>{
      e.preventDefault();if(submitting||session.isFinalized()||submit.disabled)return;
      let request;try{request=A.prepareRequest(form,context);}catch(_){invalidate();feedback.textContent=copy.changed;return;}
      if(!A.phoneValue(form.elements.phone.value)){feedback.textContent=base.phoneError;form.elements.phone.focus();return;}
      inCart=!!section.closest('.g9-park');
      submitting=true;submit.disabled=true;if(preview)preview.disabled=true;const inputs=[...form.querySelectorAll('input,select')];inputs.forEach(n=>n.disabled=true);feedback.textContent=copy.processing;
      const buttonText=submit.textContent;submit.textContent=copy.processing;
      try{const out=await session.submit(request,customerFromForm());if(out.uncertain){feedback.textContent=copy.uncertain;showLink(checkout,null);experience?.presentReceipt?.(null,session.privateReceipt().reference);}else{displayResult(out.result);schedule(out.result);}}
      catch(error){feedback.textContent=errorText(error);}
      finally{submitting=false;const done=session.isFinalized();area.hidden=!done;inputs.forEach(n=>n.disabled=done);if(preview)preview.disabled=done;
        if(!done)submit.textContent=buttonText;
        if(!done&&experience){const reason=feedback.textContent;queuePreview();if(reason)feedback.textContent=reason;}
      }
    });
    statusButton.addEventListener('click',()=>void refreshStatus());
    // Multi-service carts release checkout only after every submission is recorded.
    form.addEventListener('ce:hotel-cart-complete',()=>{
      if(!inCart||!session.isFinalized()||!section.isConnected||!lastResult)return;
      inCart=false;
      if(lastResult.web)displayResult(lastResult);
      if(lastResult.checkoutUrl)forward(lastResult);
    });
    section.querySelector('[data-paid-download]').addEventListener('click',()=>{
      let url=null,a=null;const note=section.querySelector('[data-paid-receipt-feedback]');note.textContent='';
      try{const r=session.privateReceipt();url=root.URL.createObjectURL(new Blob(['CyprusEye — 7 Kamares\n'+copy.hint+'\n'+base.reference+': '+r.reference+'\n'+base.privateCode+': '+r.code+'\n'],{type:'text/plain;charset=utf-8'}));a=document.createElement('a');a.href=url;a.download='CyprusEye-'+r.reference+'.txt';a.hidden=true;section.appendChild(a);a.click();}
      catch(_){note.textContent=base.receiptError;}finally{a?.remove();if(url)root.setTimeout(()=>root.URL.revokeObjectURL(url),1000);}
    });
    const prior=section.querySelector('[data-paid-lookup]'),priorFeedback=section.querySelector('[data-paid-lookup-feedback]'),priorLink=section.querySelector('[data-paid-lookup-checkout]'),priorButton=prior?.querySelector('button');
    prior?.addEventListener('submit',async e=>{e.preventDefault();if(priorButton.disabled)return;priorButton.disabled=true;const id=prior.elements.reference.value.trim(),token=prior.elements.code.value.trim();prior.elements.code.value='';showLink(priorLink,null);priorFeedback.textContent='';try{const r=await lookup(client,id,token);priorFeedback.textContent=describe(r);showLink(priorLink,r);}catch(_){priorFeedback.textContent=base.statusUnavailable;}finally{priorButton.disabled=false;}});
    experience?.hydrate(form,context,locale);
    A.bindPhone(form.elements.phone,locale);
    guestFields();queuePreview();return section;
  }
  return Object.freeze({PILOT,RPC,canonical,validateQuote,validateStatus,checkoutLink,capability,createSession,lookup,mount});
});
