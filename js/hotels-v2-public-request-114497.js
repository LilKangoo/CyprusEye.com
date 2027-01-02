(function attachHotelsV2PublicRequest114497(root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.HotelsV2PublicRequest114497 = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function createHotelsV2PublicRequest114497(root) {
  'use strict';

  const PILOT = '9b6d99a0-923a-4fbc-be54-c066e856e6ca';
  const RPC = Object.freeze({
    context: 'hotel_v2_public_request_context_114497',
    options: 'hotel_v2_public_get_request_options_114497',
    quote: 'hotel_v2_public_create_request_quote_114497',
    begin: 'hotel_v2_public_begin_request_114497',
    status: 'hotel_v2_public_booking_status_114494',
  });
  const COPY = Object.freeze({
    en: {
      heading: 'Request a stay', notice: 'No payment now. After the partner accepts your dates, pay the CyprusEye reservation fee to confirm the stay.',
      name: 'Full name', phone: 'Phone number', phoneError: 'Enter a phone number with 7 to 15 digits, including the country code.', email: 'Email', arrival: 'Check-in', departure: 'Check-out',
      adults: 'Adults', children: 'Children', age: 'Child age',
      room: 'Apartment', bundle: 'Both apartments (group booking)',
      price: 'Estimated total', preview: 'Check availability and price',
      submit: 'Send request to the Hotel Partner', pending: 'Your request was received and awaits Partner confirmation.',
      confirmed: 'Your stay is confirmed.', paymentPending: 'The partner accepted your dates. Check your email for the reservation fee payment link. Your stay is not confirmed until payment is verified.', paymentFailed: 'Payment failed. The stay is not confirmed.', paymentExpired: 'The payment deadline has passed. The stay is not confirmed.', paymentReview: 'Payment needs review. Contact the booking team; do not pay again.', paymentResolved: 'Payment resolution recorded. The stay is not confirmed.', unavailable: 'These dates are not currently available.',
      declined: 'The Hotel Partner declined your request.', cancelled: 'Your stay has been cancelled. Contact the booking team about settlement.', checkStatus: 'Check request status', statusUnavailable: 'The current status could not be verified. Check again.',
      needPreview: 'Check the price and dates first.', quoteChanged: 'Price or availability changed. Review your dates.',
      disabled: 'Request booking is currently unavailable.', network: 'The submission result is uncertain. Do not retry automatically.',
      lookupHeading: 'Check an earlier request', privateCode: 'Private access code',
      saveReceipt: 'Download private request receipt', privateHint: 'Keep this file private. The reference and code let you check your request after closing this page.',
      lookupHint: 'Enter the reference and private access code from your saved receipt. This does not create another booking.',
      receiptError: 'Could not save your receipt. Try again before closing the page.',
      reference: 'Request reference', extras: 'Optional extras', error: 'Unable to complete the request.',
      guestError: 'Choose a valid guest count and provide each child’s age.',
      childMinimum: 'Minimum child age: {age} years.', childPolicyError: 'The children’s ages do not meet the property policy.',
    },
    pl: {
      heading: 'Zapytanie o pobyt', notice: 'Teraz nie płacisz. Po akceptacji terminu przez partnera opłać opłatę rezerwacyjną CyprusEye, aby potwierdzić pobyt.',
      name: 'Imię i nazwisko', phone: 'Numer telefonu', phoneError: 'Wpisz numer telefonu z kierunkowym, od 7 do 15 cyfr.', email: 'Email', arrival: 'Przyjazd', departure: 'Wyjazd',
      adults: 'Dorośli', children: 'Dzieci', age: 'Wiek dziecka',
      room: 'Apartament', bundle: 'Oba apartamenty (rezerwacja grupowa)',
      price: 'Szacunkowa suma', preview: 'Sprawdź dostępność i cenę',
      submit: 'Wyślij zapytanie do Partnera', pending: 'Zapytanie zostało przyjęte i oczekuje na potwierdzenie Partnera.',
      confirmed: 'Twój pobyt został potwierdzony.', paymentPending: 'Partner zaakceptował termin. Sprawdź e-mail z linkiem do opłaty rezerwacyjnej. Pobyt zostanie potwierdzony po weryfikacji płatności.', paymentFailed: 'Płatność nie powiodła się. Pobyt nie jest potwierdzony.', paymentExpired: 'Termin płatności minął. Pobyt nie jest potwierdzony.', paymentReview: 'Płatność wymaga weryfikacji. Skontaktuj się z zespołem rezerwacji i nie płać ponownie.', paymentResolved: 'Rozliczenie płatności zostało zapisane. Pobyt nie jest potwierdzony.', unavailable: 'Te terminy nie są obecnie dostępne.',
      declined: 'Partner hotelu odrzucił Twoje zapytanie.', cancelled: 'Twój pobyt został anulowany. Skontaktuj się z zespołem w sprawie rozliczenia.', checkStatus: 'Sprawdź status zapytania', statusUnavailable: 'Nie udało się sprawdzić aktualnego statusu. Spróbuj ponownie.',
      needPreview: 'Najpierw sprawdź cenę i daty.', quoteChanged: 'Zmieniła się cena lub dostępność. Sprawdź daty ponownie.',
      disabled: 'Wysyłanie zapytań jest obecnie niedostępne.', network: 'Nie znamy wyniku wysłania. Nie ponawiaj automatycznie.',
      lookupHeading: 'Sprawdź wcześniejsze zapytanie', privateCode: 'Prywatny kod dostępu',
      saveReceipt: 'Pobierz prywatne potwierdzenie zapytania', privateHint: 'Zachowaj plik dla siebie. Numer i kod pozwolą sprawdzić status również po zamknięciu strony.',
      lookupHint: 'Wpisz numer i prywatny kod z zapisanego potwierdzenia. Nie utworzy to kolejnej rezerwacji.',
      receiptError: 'Nie udało się zapisać potwierdzenia. Spróbuj ponownie przed zamknięciem strony.',
      reference: 'Numer zapytania', extras: 'Dodatkowe opcje', error: 'Nie udało się wysłać zapytania.',
      guestError: 'Podaj poprawną liczbę gości i wiek każdego dziecka.',
      childMinimum: 'Minimalny wiek dziecka: {age} lat.', childPolicyError: 'Wiek dzieci nie spełnia zasad obiektu.',
    },
    he: {
      heading: 'בקשה להזמנת שהייה', notice: 'אין תשלום בשלב הזה. לאחר אישור התאריכים על ידי השותף, יש לשלם דמי הזמנה ל-CyprusEye כדי לאשר את השהייה.',
      name: 'שם מלא', phone: 'מספר טלפון', phoneError: 'יש להזין מספר טלפון עם קידומת מדינה, 7 עד 15 ספרות.', email: 'דוא״ל', arrival: 'צ׳ק-אין', departure: 'צ׳ק-אאוט',
      adults: 'מבוגרים', children: 'ילדים', age: 'גיל הילד',
      room: 'דירה', bundle: 'שתי הדירות (הזמנה לקבוצה)',
      price: 'מחיר משוער', preview: 'בדיקת זמינות ומחיר',
      submit: 'שליחת בקשה לשותף המלון', pending: 'הבקשה התקבלה וממתינה לאישור השותף.',
      confirmed: 'השהייה אושרה.', paymentPending: 'השותף אישר את התאריכים. יש לבדוק את הדוא״ל לקבלת קישור לתשלום דמי ההזמנה. השהייה תאושר לאחר אימות התשלום.', paymentFailed: 'התשלום נכשל. השהייה אינה מאושרת.', paymentExpired: 'מועד התשלום חלף. השהייה אינה מאושרת.', paymentReview: 'נדרשת בדיקת תשלום. יש לפנות לצוות ההזמנות ולא לשלם שוב.', paymentResolved: 'הסדר התשלום נרשם. השהייה אינה מאושרת.', unavailable: 'התאריכים אינם זמינים כעת.',
      declined: 'שותף המלון דחה את הבקשה שלך.', cancelled: 'השהייה בוטלה. יש לפנות לצוות ההזמנות בנוגע להסדר הכספי.', checkStatus: 'בדיקת מצב הבקשה', statusUnavailable: 'לא ניתן לאמת את המצב הנוכחי. יש לבדוק שוב.',
      needPreview: 'בדקו תחילה את התאריכים והמחיר.', quoteChanged: 'המחיר או הזמינות השתנו. בדקו שוב.',
      disabled: 'שליחת בקשות אינה זמינה כעת.', network: 'תוצאת השליחה אינה ידועה. אין לשלוח שוב באופן אוטומטי.',
      lookupHeading: 'בדיקת בקשה קודמת', privateCode: 'קוד גישה פרטי',
      saveReceipt: 'הורדת אישור בקשה פרטי', privateHint: 'יש לשמור את הקובץ באופן פרטי. המספר והקוד מאפשרים לבדוק את מצב הבקשה גם לאחר סגירת הדף.',
      lookupHint: 'יש להזין את המספר וקוד הגישה הפרטי מהאישור שנשמר. פעולה זו אינה יוצרת הזמנה נוספת.',
      receiptError: 'לא ניתן לשמור את האישור. יש לנסות שוב לפני סגירת הדף.',
      reference: 'מספר בקשה', extras: 'תוספות', error: 'לא ניתן לשלוח את הבקשה.',
      guestError: 'הזינו מספר אורחים תקין וגיל לכל ילד.',
      childMinimum: 'גיל מינימלי לילדים: {age} שנים.', childPolicyError: 'גילי הילדים אינם עומדים במדיניות הנכס.',
    }
  });

  const UX = {
    pl:{dates:'Wybierz daty pobytu',checking:'Sprawdzamy cenę i dostępność…',codes:'Mam kod promocyjny lub polecający',coupon:'Kod promocyjny',referral:'Kod polecający',emailForCoupon:'Uzupełnij e-mail, aby sprawdzić kod promocyjny.',invalidCoupon:'Kod promocyjny jest nieprawidłowy lub nie dotyczy tego pobytu.',invalidReferral:'Kod polecający jest nieprawidłowy.',discount:'Rabat',fee:'Opłata po akceptacji',partnerBalance:'Pozostała kwota u partnera',nights:'Liczba nocy',submit:'Wyślij zapytanie o rezerwację',available:'Termin dostępny do zapytania',contact:'Dane kontaktowe',status:'Sprawdź status',receipt:'Zapisz prywatne potwierdzenie'},
    en:{dates:'Select your stay dates',checking:'Checking price and availability…',codes:'I have a promo or referral code',coupon:'Promo code',referral:'Referral code',emailForCoupon:'Enter your email to check the promo code.',invalidCoupon:'This promo code is invalid or does not apply to this stay.',invalidReferral:'Invalid referral code.',discount:'Discount',fee:'Fee after acceptance',partnerBalance:'Remaining amount to partner',nights:'Nights',submit:'Send booking request',available:'Dates available to request',contact:'Contact details',status:'Check status',receipt:'Save private receipt'},
    he:{dates:'בחרו תאריכי שהייה',checking:'בודקים מחיר וזמינות…',codes:'יש לי קוד מבצע או הפניה',coupon:'קוד מבצע',referral:'קוד הפניה',emailForCoupon:'הזינו דוא״ל כדי לבדוק את קוד המבצע.',invalidCoupon:'קוד המבצע אינו תקף לשהייה זו.',invalidReferral:'קוד הפניה לא תקף.',discount:'הנחה',fee:'דמי הזמנה לאחר אישור',partnerBalance:'יתרה לתשלום לשותף',nights:'לילות',submit:'שליחת בקשת הזמנה',available:'ניתן לבקש את התאריכים',contact:'פרטי קשר',status:'בדיקת סטטוס',receipt:'שמירת אישור פרטי'}
  };
  function language(value) {
    const key = String(value || 'en').slice(0,2).toLowerCase();
    return COPY[key] ? key : 'en';
  }
  function exactUUID(value) {
    return typeof value === 'string' &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value);
  }
  function safeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({
      '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
    })[c]);
  }
  function exactDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed=new Date(value+'T12:00:00Z');
    return !Number.isNaN(parsed.valueOf()) &&
      parsed.toISOString().slice(0,10) === value;
  }
  async function call(client, name, args) {
    if (!client || typeof client.rpc !== 'function') throw new Error('No database client');
    const { data, error } = await client.rpc(name,args);
    if (error) {
      const e = new Error('Booking service rejected the request.');
      e.code = String(error.code || '');
      // Only fixed booking error classifications, never provider text or personal data.
      e.bookingIssue=/hotels_v2_(?:invalid_coupon_input|coupon_not_applicable|coupon_customer_changed|coupon_snapshot_changed|coupon_mode_unsupported)/.test(String(error.message||''))?'coupon':
        /hotels_v2_invalid_referral/.test(String(error.message||''))?'referral':null;
      e.isNetworkAmbiguous = /fetch|network|timeout|gateway|abort/i.test(
        String(error.message || '')
      );
      throw e;
    }
    return Array.isArray(data) && data.length===1 ? data[0] : data;
  }
  function validateContext(data) {
    if (!data || data.contract_version!=='hotels_v2_public_request_context_114497_v1'
      || data.hotel_id!==PILOT || !Array.isArray(data.rooms)
      || !Array.isArray(data.allocation_rules) || !Array.isArray(data.extras)
      || typeof data.can_submit !== 'boolean'
      || !Number.isInteger(data.minimum_stay_nights)
      || data.minimum_stay_nights<1 || data.minimum_stay_nights>365
      || data.maximum_stay_nights!==365 || data.currency!=='EUR'
      || !['allowed','minimum_age','not_allowed'].includes(data.children_policy)
      || (data.children_policy==='minimum_age' && (!Number.isInteger(data.minimum_child_age)
          || data.minimum_child_age<0 || data.minimum_child_age>17))
      || data.rooms.length<1 || data.rooms.length>10)
      throw new Error('Invalid request context');
    return data;
  }
  function prepareRequest(form, context) {
    const data = new FormData(form);
    const adults = Number(data.get('adults'));
    const children = Number(data.get('children'));
    if (!Number.isInteger(adults) || adults<1 || adults>8 ||
        !Number.isInteger(children) || children<0 || children>7 ||
        adults+children>8) throw new Error('INVALID_GUESTS');
    const ages = Array.from(form.querySelectorAll('[data-request-child-age]'),
      node=>String(node.value).trim()!=='' ? Number(node.value) : NaN);
    if (ages.length!==children || ages.some(a=>!Number.isInteger(a)||a<0||a>17)) {
      throw new Error('INVALID_GUESTS');
    }
    const total = adults+children;
    const rule = context.allocation_rules.find(r=>r.min_guest_count<=total
      && r.max_guest_count>=total);
    if (!rule) throw new Error('INVALID_ALLOCATION');
    const room = rule.allocation_mode==='customer_choice'
      ? String(data.get('room_type_id') || '') : null;
    if (room && !context.rooms.some(r=>r.id===room && r.max_occupancy>=total)) {
      throw new Error('INVALID_ROOM');
    }
    if (rule.allocation_mode==='customer_choice' && !exactUUID(room)) {
      throw new Error('INVALID_ROOM');
    }
    if (children>0) {
      if (context.children_policy==='not_allowed'
        || (context.children_policy==='minimum_age'
            && ages.some(age=>age<context.minimum_child_age))) {
        throw new Error('INVALID_CHILD_POLICY');
      }
      const applicableRooms=room?context.rooms.filter(r=>r.id===room):context.rooms;
      for (const selectedRoom of applicableRooms) {
        const policy=selectedRoom.children_policy_override || context.children_policy;
        const minAge=Number.isInteger(selectedRoom.minimum_child_age_override)
          ? selectedRoom.minimum_child_age_override : context.minimum_child_age;
        if (policy==='not_allowed'
          || (policy==='minimum_age' && Number.isInteger(minAge)
            && ages.some(age=>age<minAge))) throw new Error('INVALID_CHILD_POLICY');
      }
    }
    const arrival=String(data.get('arrival_date')||'');
    const departure=String(data.get('departure_date')||'');
    const nights=(Date.parse(departure+'T12:00:00Z')-Date.parse(arrival+'T12:00:00Z'))/86400000;
    if (!exactDate(arrival)||!exactDate(departure)||!Number.isInteger(nights)||nights<context.minimum_stay_nights||nights>context.maximum_stay_nights) {
      throw new Error('INVALID_DATES');
    }
    if (context.rooms.some(r=>(!room||room===r.id) && nights<(r.stay_limits?.find(v=>v.start<=arrival&&arrival<v.end)?.minimum||0))) {
      throw new Error('INVALID_DATES');
    }
    const selectedExtras=Array.from(form.querySelectorAll('[data-request-extra]:checked'),
      input=>input.value);
    if (selectedExtras.some(id=>!context.extras.some(extra=>extra.id===id))) {
      throw new Error('INVALID_EXTRAS');
    }
    const request={
      hotel_id:PILOT,arrival_date:arrival,departure_date:departure,
      adults,child_ages:ages,room_type_id:room,selected_extra_ids:selectedExtras
    };
    if(context.booking_codes_version==='hotels_v2_mode_a_codes_v1'){
      const code=String(data.get('coupon_code')||'').trim().toUpperCase();
      if(code){
        const email=String(data.get('email')||'').trim().toLowerCase();
        if(code.length>64||/[\x00-\x1f\x7f]/.test(code))throw new Error('INVALID_COUPON');
        if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)throw new Error('COUPON_EMAIL');
        request.coupon_code=code;request.coupon_email=email;
      }
    }
    return request;
  }

  // Compare the entire public server snapshot, not only its displayed total.
  function canonical(value) {
    if (Array.isArray(value)) return '['+value.map(canonical).join(',')+']';
    if (value && typeof value==='object') return '{'+Object.keys(value).sort()
      .map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
    return JSON.stringify(value);
  }
  function boundQuote(q,request,context) {
    if (!q || q.contract_version!=='hotels_public_booking_114494_v1'
      || q.hotel_id!==PILOT || q.mode!=='A' || q.available!==true || q.currency!=='EUR'
      || q.due_now!==0 || !Number.isFinite(q.gross) || q.gross<0
      || q.arrival_date!==request.arrival_date || q.departure_date!==request.departure_date
      || q.adults!==request.adults || canonical(q.child_ages)!==canonical(request.child_ages)
      || !Array.isArray(q.allocation) || q.allocation.length!==(request.room_type_id?1:2)
      || new Set(q.allocation.map(r=>r?.room_type_id)).size!==q.allocation.length
      || q.allocation.some(r=>!r || !context.rooms.some(room=>room.id===r.room_type_id)
          || (request.room_type_id && r.room_type_id!==request.room_type_id)
          || r.units!==1 || !Number.isInteger(r.allocated_guests) || r.allocated_guests<1 || r.allocated_guests>4)
      || q.allocation.reduce((n,r)=>n+r.allocated_guests,0)!==request.adults+request.child_ages.length)
      throw new Error('INVALID_QUOTE');
    if(request.coupon_code && (q.coupon_code!==request.coupon_code||!Number.isFinite(q.discount_amount)||q.discount_amount<0
      ||!Number.isFinite(q.pre_discount_total)||Math.round((q.pre_discount_total-q.discount_amount)*100)!==Math.round(q.gross*100)))
      throw new Error('INVALID_QUOTE');
    if(!request.coupon_code&&(q.coupon_code!=null||q.discount_amount!=null||q.pre_discount_total!=null))throw new Error('INVALID_QUOTE');
    return canonical(q);
  }


  function exactToken(value) {
    return typeof value==='string' && /^[0-9a-f]{64}$/.test(value);
  }
  function statusMessageFor(copy,value) {
    const key={request_pending:'pending',confirmed:'confirmed',declined:'declined',cancelled:'cancelled',payment_pending:'paymentPending',payment_failed:'paymentFailed',expired:'paymentExpired',compensation_required:'paymentReview',compensated:'paymentResolved'}[value.status];
    return (copy[key]||copy.statusUnavailable)+' '+copy.reference+': '+value.order_id;
  }
  function validLookupReceipt(value,id) {
    if(!exactUUID(id)||value?.order_id!==id||value.mode!=='A'||value.quote?.hotel_id!==PILOT||value.quote?.mode!=='A')return false;
    if(value.payment_required===false)return ['request_pending','confirmed','declined','cancelled'].includes(value.status);
    if(value.payment_required!==true||typeof value.quote.due_now!=='number'||!Number.isFinite(value.quote.due_now)||value.quote.due_now<=0||typeof value.quote.due_to_partner!=='number'||!Number.isFinite(value.quote.due_to_partner)||value.quote.due_to_partner<0)return false;
    return ['payment_pending','confirmed','payment_failed','expired','compensation_required','compensated','cancelled'].includes(value.status);
  }
  function privateReceiptText(copy,reference,token) {
    if(!exactUUID(reference)||!exactToken(token))throw new Error('INVALID_RECEIPT');
    return ['CyprusEye.com — 7 Kamares',copy.privateHint,copy.lookupHint,
      copy.reference+': '+reference,copy.privateCode+': '+token].join('\n\n')+'\n';
  }
  function mountPriorRequestLookup(target,client,locale,copy,experience=null) {
    if(experience)return null;
    const section=document.createElement('section');
    section.className='offer-card offer-section hotels-v2-request-lookup';
    section.setAttribute('data-hotel-request-lookup-114497','');
    section.dir=locale==='he'?'rtl':'ltr';
    section.innerHTML=
      '<details><summary>'+safeHtml(copy.lookupHeading)+'</summary><p>'+safeHtml(copy.lookupHint)+'</p>'
      +'<form data-prior-request-form autocomplete="off"><div class="offer-form">'
      +'<label>'+safeHtml(copy.reference)+'<input data-prior-request-reference required maxlength="36" autocomplete="off" spellcheck="false" autocapitalize="none" dir="ltr"></label>'
      +'<label>'+safeHtml(copy.privateCode)+'<input data-prior-request-code type="password" required maxlength="64" autocomplete="off" spellcheck="false" autocapitalize="none" dir="ltr"></label>'
      +'<button type="submit" class="btn-primary">'+safeHtml(copy.checkStatus)+'</button>'
      +'<div role="status" aria-live="polite" data-prior-request-feedback></div></div></form></details>';
    const form=section.querySelector('[data-prior-request-form]');
    const idField=form.querySelector('[data-prior-request-reference]');
    const codeField=form.querySelector('[data-prior-request-code]');
    const button=form.querySelector('button');
    const feedback=form.querySelector('[data-prior-request-feedback]');
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      if(button.disabled)return;
      const id=idField.value.trim();
      const token=codeField.value.trim();
      codeField.value='';
      feedback.textContent='';
      if(!exactUUID(id)||!exactToken(token)){feedback.textContent=copy.statusUnavailable;return;}
      button.disabled=true;idField.disabled=true;codeField.disabled=true;
      try{
        const result=await call(client,RPC.status,{p_order_id:id,p_lookup_token:token});
        if(!validLookupReceipt(result,id))throw new Error('INVALID_RECEIPT');
        feedback.textContent=statusMessageFor(copy,result);
      }catch(_){feedback.textContent=copy.statusUnavailable;}
      finally{button.disabled=false;idField.disabled=false;codeField.disabled=false;}
    });
    target.appendChild(section);
    return section;
  }

  async function mount({ hotelId, target, client, lang='en', experience=null }={}) {
    if (hotelId !== PILOT || !target || !client) return null;
    let context;
    try {
      context=validateContext(await call(client,RPC.context,{}));
    } catch (_error) {
      // Missing migration, unsafe catalog or inaccessible RPC = no form.
      return null;
    }
    const locale=language(lang);
    const copy=COPY[locale];
    const ux=UX[locale];
    const codesEnabled=context.booking_codes_version==='hotels_v2_mode_a_codes_v1';
    // Read existing receipts independently of the gate for new submissions.
    if (!context.can_submit) return mountPriorRequestLookup(target,client,locale,copy,experience);
    const section=document.createElement('section');
    section.className='offer-card offer-section hotels-v2-request-only';
    section.setAttribute('data-hotel-request-only-114497','');
    section.dir=locale==='he'?'rtl':'ltr';
    section.innerHTML=`
      <h2>${safeHtml(copy.heading)}</h2><p>${safeHtml(copy.notice)}</p>
      <form data-request-form>
        <div class="offer-form ce-request-fields" data-request-fields>
          <label>${safeHtml(copy.arrival)}<input name="arrival_date" type="date" required></label>
          <label>${safeHtml(copy.departure)}<input name="departure_date" type="date" required></label>
          <label>${safeHtml(copy.adults)}<input name="adults" type="number" min="1" max="8" value="2" required></label>
          <label>${safeHtml(copy.children)}<input name="children" type="number" min="0" max="7" value="0" required></label>
          ${context.children_policy==='minimum_age' ? `<p class="offer-span-full ce-request-hint">${safeHtml(copy.childMinimum.replace('{age}',String(context.minimum_child_age)))}</p>` : ''}
          <div class="offer-span-full ce-request-age-grid" data-children-ages></div>
          <label class="offer-span-full" data-request-room-wrap>${safeHtml(copy.room)}
            <select name="room_type_id">${context.rooms.map(room=>`<option value="${safeHtml(room.id)}">${safeHtml(room.name_i18n?.[locale]||room.name_i18n?.en||room.code)}</option>`).join('')}</select>
          </label>
          <div class="offer-span-full ce-request-hint" data-request-bundle hidden>${safeHtml(copy.bundle)}</div>
          <div class="offer-span-full" data-request-extras>${context.extras.filter(x=>x.is_mandatory!==true)
            .map(x=>`<label class="ce-request-extra"><input type="checkbox" data-request-extra value="${safeHtml(x.id)}"> ${safeHtml(x.name_i18n?.[locale]||x.name_i18n?.en||x.code||x.id)}</label>`).join('')}</div>
          <div class="offer-span-full ce-request-contact">${safeHtml(ux.contact)}</div>
          <label>${safeHtml(copy.name)}<input name="name" required maxlength="160" autocomplete="name"></label>
          <label>${safeHtml(copy.email)}<input name="email" type="email" required maxlength="254" autocomplete="email"></label>
          <label class="offer-span-full">${safeHtml(copy.phone)}<input name="phone" type="tel" inputmode="tel" dir="ltr" required maxlength="32" autocomplete="tel" placeholder="+357 …"></label>
          ${codesEnabled?`<details class="offer-span-full ce-request-codes" data-request-codes><summary>${safeHtml(ux.codes)}</summary>
            <div class="ce-request-code-grid"><label>${safeHtml(ux.coupon)}<input name="coupon_code" maxlength="64" autocomplete="off" spellcheck="false" autocapitalize="characters"></label>
            <label>${safeHtml(ux.referral)}<input name="referral_code" maxlength="64" autocomplete="off" spellcheck="false"></label></div>
            <p class="ce-request-hint" data-referral-feedback role="status" aria-live="polite"></p></details>`:''}
        </div>
        <div class="ce-request-summary" data-request-summary hidden>
          <p class="ce-request-hint" data-request-available></p>
          <div class="ce-request-total"><span>${safeHtml(copy.price)}</span><strong data-request-total></strong></div>
          <div class="ce-request-detail" data-request-discount hidden></div>
          <div class="ce-request-detail" data-request-fee></div>
          <div class="ce-request-detail" data-request-balance></div>
        </div>
        <div class="ce-request-feedback" role="status" aria-live="polite" data-request-feedback></div>
        <button type="submit" class="btn-primary ce-request-submit" data-request-submit disabled>${safeHtml(ux.submit)}</button>
        <div class="ce-request-recovery" data-private-receipt hidden>
          <button type="button" class="ce-request-link" data-request-status hidden>${safeHtml(ux.status)}</button>
          <button type="button" class="ce-request-link" data-save-private-receipt>${safeHtml(ux.receipt)}</button>
          <p class="ce-request-hint">${safeHtml(copy.privateHint)}</p>
          <span role="status" aria-live="polite" data-private-receipt-feedback></span>
        </div>
      </form>
    `;
    target.appendChild(section);
    mountPriorRequestLookup(target,client,locale,copy,experience);
    const form=section.querySelector('[data-request-form]');
    const feedback=section.querySelector('[data-request-feedback]');
    const fields=section.querySelector('[data-request-fields]');
    const summary=section.querySelector('[data-request-summary]');
    const totalEl=section.querySelector('[data-request-total]');
    const discountEl=section.querySelector('[data-request-discount]');
    const feeEl=section.querySelector('[data-request-fee]');
    const balanceEl=section.querySelector('[data-request-balance]');
    const referralField=form.elements.referral_code;
    const referralFeedback=section.querySelector('[data-referral-feedback]');
    let referralSource='manual';
    if(referralField){
      const stored=root.CE_REFERRAL_BOOTSTRAP?.getStoredData?.();
      if(!root.CE_STATE?.profile?.referred_by&&stored?.code&&/^[A-Za-z0-9_]{1,64}$/.test(stored.code)){
        referralField.value=stored.code;referralSource=['url','stored'].includes(stored.source)?stored.source:'stored';
        section.querySelector('[data-request-codes]').open=true;
      }
      if(root.CE_STATE?.profile?.referred_by){referralField.closest('label').hidden=true;}
    }
    let timer=null;
    const money=value=>new Intl.NumberFormat(locale,{style:'currency',currency:'EUR'}).format(value);
    const submitButton=section.querySelector('[data-request-submit]');
    const statusButton=section.querySelector('[data-request-status]');
    const receiptArea=section.querySelector('[data-private-receipt]');
    const saveReceiptButton=section.querySelector('[data-save-private-receipt]');
    const receiptFeedback=section.querySelector('[data-private-receipt-feedback]');
    const agesWrap=section.querySelector('[data-children-ages]');
    const roomWrap=section.querySelector('[data-request-room-wrap]');
    let verified=null;
    let verifiedQuote=null,revision=0;
    let submitting=false;
    let finalized=false,receiptLookup=null,verifiedReceipt=null,submissionQuote=null;
    function message(text,quoteReady=false) { feedback.textContent=String(text); if(quoteReady)feedback.dataset.quoteReady='true';else delete feedback.dataset.quoteReady; }
    function validReceipt(value,id){
      return validLookupReceipt(value,id);
    }
    function statusMessage(value){return statusMessageFor(copy,value);}
    saveReceiptButton.addEventListener('click',()=>{
      if(!finalized||!receiptLookup||submitting)return;
      let objectUrl=null;
      let link=null;
      receiptFeedback.textContent='';
      try{
        // Explicit local download only; the secret never enters URL parameters,
        // persistent web storage, a DOM attribute, analytics or a new RPC.
        const content=privateReceiptText(copy,receiptLookup.id,receiptLookup.token);
        objectUrl=root.URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));
        link=document.createElement('a');
        link.href=objectUrl;link.download='CyprusEye-7-Kamares-'+receiptLookup.id+'.txt';
        link.hidden=true;section.appendChild(link);link.click();
      }catch(_){receiptFeedback.textContent=copy.receiptError;}
      finally{
        if(link)link.remove();
        if(objectUrl)root.setTimeout(()=>root.URL.revokeObjectURL(objectUrl),1000);
      }
    });
    statusButton.addEventListener('click',async()=>{
      if(!finalized||!receiptLookup||submitting||statusButton.disabled)return;
      statusButton.disabled=true;
      try{
        const result=await call(client,RPC.status,{
          p_order_id:receiptLookup.id,p_lookup_token:receiptLookup.token
        });
        if(!validReceipt(result,receiptLookup.id))throw new Error('INVALID_RECEIPT');
        message(statusMessage(result));
        if(experience?.presentReceipt&&submissionQuote){
          verifiedReceipt=result;experience.presentReceipt({status:result.status,quote:submissionQuote},receiptLookup.id);
          statusButton.hidden=true;receiptArea.hidden=true;section.dataset.receiptReady='true';
        }
      }catch(_){message(copy.statusUnavailable+' '+copy.reference+': '+receiptLookup.id);}
      finally{statusButton.disabled=false;}
    });
    function invalidate(){
      if(finalized)return;
      revision++;verified=null;verifiedQuote=null;submitButton.disabled=true;summary.hidden=true;message('');
      if(timer!==null){root.clearTimeout(timer);timer=null;}
    }
    function refresh() {
      const children=Math.min(7,Math.max(0,Number(form.elements.children.value)||0));
      const prior=Array.from(agesWrap.querySelectorAll('input'),node=>node.value);
      agesWrap.replaceChildren();
      for(let i=0;i<children;i++) {
        const label=document.createElement('label');
        label.textContent=copy.age+' '+(i+1);
        const age=document.createElement('input');
        age.type='number';age.min=context.children_policy==='minimum_age'?String(context.minimum_child_age):'0';age.max='17';age.required=true;
        age.value=prior[i]||'';age.setAttribute('data-request-child-age','');
        label.appendChild(age);agesWrap.appendChild(label);
      }
      const guests=(Number(form.elements.adults.value)||0)+children;
      const rule=context.allocation_rules.find(r=>r.min_guest_count<=guests&&r.max_guest_count>=guests);
      roomWrap.hidden=rule?.allocation_mode!=='customer_choice';
      section.querySelector('[data-request-bundle]').hidden=!roomWrap.hidden;
      form.elements.room_type_id.required=!roomWrap.hidden;
    }
    function schedulePreview(prefix=''){
      if(submitting||finalized)return;
      invalidate();
      const seq=revision;
      let request;
      try{request=prepareRequest(form,context);}
      catch(error){
        message(error?.message==='COUPON_EMAIL'?ux.emailForCoupon:
          error?.message==='INVALID_COUPON'?ux.invalidCoupon:
          error?.message==='INVALID_CHILD_POLICY'?copy.childPolicyError:
          error?.message==='INVALID_GUESTS'?copy.guestError:ux.dates);
        return;
      }
      message(prefix||ux.checking);
      timer=root.setTimeout(()=>{timer=null;void preview(request,seq,prefix);},request.coupon_code?220:100);
    }
    async function preview(request,previewRevision,prefix){
      if(submitting||finalized||revision!==previewRevision)return;
      try {
        const options=await call(client,RPC.options,{p_request:request});
        if (revision!==previewRevision||submitting||finalized) return;
        if (options?.request_only!==true || options?.can_submit!==true || options?.available!==true) {
          message(copy.unavailable);return;
        }
        const {request_only,can_submit,...quote}=options;
        const fingerprint=boundQuote(quote,request,context);
        const nights=(Date.parse(request.departure_date+'T12:00:00Z')-Date.parse(request.arrival_date+'T12:00:00Z'))/86400000;
        const fee=10*quote.allocation.length*nights;
        if(!Number.isFinite(fee)||fee>quote.gross)throw new Error('INVALID_QUOTE');
        totalEl.textContent=money(quote.gross);
        discountEl.hidden=!request.coupon_code;
        discountEl.textContent=request.coupon_code?ux.discount+': −'+money(quote.discount_amount):'';
        feeEl.textContent=ux.fee+': '+money(fee);
        balanceEl.textContent=ux.partnerBalance+': '+money(quote.gross-fee);
        section.querySelector('[data-request-available]').textContent=ux.available+' · '+ux.nights+': '+nights;
        summary.hidden=false;
        message((prefix?prefix+' ':'')+copy.price+': '+money(quote.gross),!prefix);
        verifiedQuote=fingerprint;verified=JSON.stringify(request);submitButton.disabled=false;
      } catch(error){
        if(revision!==previewRevision||submitting||finalized)return;
        message(error?.bookingIssue==='coupon'?ux.invalidCoupon:
          error?.message==='INVALID_GUESTS'?copy.guestError:error?.message==='INVALID_CHILD_POLICY'?copy.childPolicyError:copy.error);
      }
    }
    form.addEventListener('input',e=>{
      if(submitting||finalized)return;
      if(e.target===referralField){referralSource='manual';if(referralFeedback)referralFeedback.textContent='';return;}
      if(e.target.name==='name'||e.target.name==='phone')return;
      if(e.target.name==='email'&&!String(form.elements.coupon_code?.value||'').trim())return;
      if(e.target.name==='children'||e.target.name==='adults')refresh();
      schedulePreview();
    });
    form.addEventListener('submit',async(event)=>{
      event.preventDefault();
      if(submitting||finalized||!verified)return;
      const phone=phoneValue(form.elements.phone.value);
      if(!phone){message(copy.phoneError);form.elements.phone.focus();return;}
      let request;
      try{request=prepareRequest(form,context);}
      catch(error){invalidate();message(error?.message==='INVALID_CHILD_POLICY'?copy.childPolicyError:copy.guestError);return;}
      if(JSON.stringify(request)!==verified){invalidate();message(copy.needPreview);return;}
      let refCode=String(referralField?.value||'').trim();
      if(refCode&&(!/^[A-Za-z0-9_]{1,64}$/.test(refCode)||!codesEnabled)){message(ux.invalidReferral);return;}
      if(timer!==null){root.clearTimeout(timer);timer=null;}
      submitting=true;submitButton.disabled=true;
      const inputs=form.querySelectorAll('input,select');
      inputs.forEach(input=>{input.disabled=true;});
      let issued=null;
      let beginAttempted=false;
      try{
        if(refCode){
          const validated=await call(client,'validate_referral_code_public',{p_code:refCode});
          if(validated?.ok!==true||! /^[A-Za-z0-9_]{1,64}$/.test(String(validated.referral_code||'')))throw new Error('INVALID_REFERRAL');
          refCode=validated.referral_code;
        }
        issued=await call(client,RPC.quote,{p_request:request});
        if(!exactUUID(issued?.quote_id)||typeof issued.lookup_token!=='string'
          ||!/^[0-9a-f]{64}$/.test(issued.lookup_token)
          ||boundQuote(issued.quote,request,context)!==verifiedQuote) throw new Error('INVALID_ISSUED_QUOTE');
        const customer={
          name:String(form.elements.name.value||'').trim(),phone,
          email:String(form.elements.email.value||'').trim(),
          lang:locale
        };
        if(refCode){customer.referral_code=refCode;customer.referral_source=referralSource;}
        receiptLookup={id:issued.quote_id,token:issued.lookup_token};submissionQuote=issued.quote;
        beginAttempted=true;
        const status=await call(client,RPC.begin,{
          p_quote_id:issued.quote_id,
          p_lookup_token:issued.lookup_token,
          p_customer:customer
        });
        if(!validReceipt(status,issued.quote_id))
          throw new Error('INVALID_RECEIPT');
        finalized=true;verifiedReceipt=status;
        message(statusMessage(status));
      }catch(error){
        if (beginAttempted && issued?.quote_id) {
          // Read-only lookup is safe; never retry the booking write automatically.
          finalized=true;
          let resolved=null;
          try {
            const status=await call(client,RPC.status,{
              p_order_id:issued.quote_id,
              p_lookup_token:issued.lookup_token
            });
            if(validReceipt(status,issued.quote_id)) resolved=status;
          } catch (_) { /* Preserve an uncertain result without replay. */ }
          verifiedReceipt=resolved;
          message(resolved
            ? statusMessage(resolved)
            : copy.network+' '+copy.reference+': '+issued.quote_id);
        } else {
          // No begin mutation was attempted, so a fresh Preview is safe.
          message(error?.message==='INVALID_REFERRAL'||error?.bookingIssue==='referral'?ux.invalidReferral:error?.bookingIssue==='coupon'?ux.invalidCoupon:error?.isNetworkAmbiguous?copy.network:copy.quoteChanged);
        }
      }finally{
        submitting=false;
        verified=null;verifiedQuote=null;
        inputs.forEach(input=>{input.disabled=finalized;});
        fields.hidden=finalized;submitButton.hidden=finalized;
        if(finalized){summary.hidden=true;}
        else if(!beginAttempted){const priorMessage=feedback.textContent;schedulePreview(priorMessage);}

        statusButton.hidden=!finalized||!receiptLookup;
        receiptArea.hidden=!finalized||!receiptLookup;
        if(finalized&&receiptLookup&&experience?.presentReceipt){
          experience.presentReceipt(verifiedReceipt?{status:verifiedReceipt.status,quote:submissionQuote}:null,receiptLookup.id);
          if(verifiedReceipt){statusButton.hidden=true;receiptArea.hidden=true;section.dataset.receiptReady='true';}
        }
      }
    });
    experience?.hydrate(form,context,locale);
    bindPhone(form.elements.phone,locale);
    refresh();
    schedulePreview();
    return section;
  }

  function phoneValue(raw){
    if(typeof raw!=='string'||raw.length>32)return '';
    const n=raw.trim().replace(/[\s().-]/g,'');
    return /^\+?[0-9]{7,15}$/.test(n)&&/[1-9]/.test(n)?n:'';
  }
  function bindPhone(input,locale){
    const validate=()=>input.setCustomValidity(!input.value||phoneValue(input.value)?'':COPY[locale].phoneError);
    input.addEventListener('input',validate);
    input.addEventListener('change',validate);
    validate();
  }
  return Object.freeze({PILOT,RPC,COPY,language,exactUUID,exactDate,phoneValue,bindPhone,
    prepareRequest,validateContext,boundQuote,validLookupReceipt,privateReceiptText,mount});
});
