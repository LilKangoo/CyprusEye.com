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
      heading: 'Request a stay', notice: 'No payment now. The Hotel Partner must confirm your dates.',
      name: 'Full name', email: 'Email', arrival: 'Check-in', departure: 'Check-out',
      adults: 'Adults', children: 'Children', age: 'Child age',
      room: 'Apartment', bundle: 'Both apartments (group booking)',
      price: 'Estimated total', preview: 'Check availability and price',
      submit: 'Send request to the Hotel Partner', pending: 'Your request was received and awaits Partner confirmation.',
      confirmed: 'Your request is confirmed.', bankWaiting:'Dates accepted. Pay the deposit directly to the Hotel Partner by bank transfer.', bankExpired:'The deposit deadline expired. Contact the booking team if you already transferred funds.', bankDeposit:'Deposit',bankBalance:'Remaining on arrival',bankDeadline:'Pay by',bankHolder:'Account holder',bankName:'Bank',bankRef:'Transfer reference', unavailable: 'These dates are not currently available.',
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
      heading: 'Zapytanie o pobyt', notice: 'Teraz nie płacisz. Partner hotelu musi potwierdzić wybrane terminy.',
      name: 'Imię i nazwisko', email: 'Email', arrival: 'Przyjazd', departure: 'Wyjazd',
      adults: 'Dorośli', children: 'Dzieci', age: 'Wiek dziecka',
      room: 'Apartament', bundle: 'Oba apartamenty (rezerwacja grupowa)',
      price: 'Szacunkowa suma', preview: 'Sprawdź dostępność i cenę',
      submit: 'Wyślij zapytanie do Partnera', pending: 'Zapytanie zostało przyjęte i oczekuje na potwierdzenie Partnera.',
      confirmed: 'Twoje zapytanie zostało potwierdzone.', bankWaiting:'Termin zaakceptowany. Wpłać zaliczkę przelewem bezpośrednio do partnera hotelu.', bankExpired:'Termin płatności minął. Jeśli przelew został wysłany, skontaktuj się z zespołem rezerwacji.', bankDeposit:'Zaliczka',bankBalance:'Pozostała kwota przy przyjeździe',bankDeadline:'Zapłać do',bankHolder:'Odbiorca',bankName:'Bank',bankRef:'Tytuł przelewu', unavailable: 'Te terminy nie są obecnie dostępne.',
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
      heading: 'בקשה להזמנת שהייה', notice: 'אין תשלום בשלב הזה. שותף המלון חייב לאשר את התאריכים.',
      name: 'שם מלא', email: 'דוא״ל', arrival: 'צ׳ק-אין', departure: 'צ׳ק-אאוט',
      adults: 'מבוגרים', children: 'ילדים', age: 'גיל הילד',
      room: 'דירה', bundle: 'שתי הדירות (הזמנה לקבוצה)',
      price: 'מחיר משוער', preview: 'בדיקת זמינות ומחיר',
      submit: 'שליחת בקשה לשותף המלון', pending: 'הבקשה התקבלה וממתינה לאישור השותף.',
      confirmed: 'הבקשה אושרה.', bankWaiting:'התאריכים אושרו. יש להעביר את המקדמה ישירות לשותף המלון.', bankExpired:'מועד המקדמה חלף. אם כבר העברתם כספים, פנו לצוות ההזמנות.', bankDeposit:'מקדמה',bankBalance:'יתרה בהגעה',bankDeadline:'לתשלום עד',bankHolder:'בעל החשבון',bankName:'בנק',bankRef:'אסמכתת העברה', unavailable: 'התאריכים אינם זמינים כעת.',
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
    const selectedExtras=Array.from(form.querySelectorAll('[data-request-extra]:checked'),
      input=>input.value);
    if (selectedExtras.some(id=>!context.extras.some(extra=>extra.id===id))) {
      throw new Error('INVALID_EXTRAS');
    }
    return {
      hotel_id:PILOT,arrival_date:arrival,departure_date:departure,
      adults,child_ages:ages,room_type_id:room,selected_extra_ids:selectedExtras
    };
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
    return canonical(q);
  }


  function exactToken(value) {
    return typeof value==='string' && /^[0-9a-f]{64}$/.test(value);
  }
  function bankPaymentMessage(copy,value) {
    if(value.status!=='awaiting_payment')return null;
    const b=value.bank_payment;
    if(!b||b.recipient!=='partner'||b.currency!=='EUR'||!Number.isFinite(b.amount)||b.amount<=0||!Number.isFinite(b.remaining)||b.remaining<0
      ||!Number.isFinite(value.quote?.gross)||Math.abs(b.amount+b.remaining-value.quote.gross)>0.00001||Math.abs(b.amount-Math.round(value.quote.gross*50)/100)>0.00001
      ||!Number.isFinite(Date.parse(b.deadline))||Date.parse(b.deadline)<=Date.now()||typeof b.iban!=='string'||!/^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/.test(b.iban)
      ||typeof b.account_holder!=='string'||!b.account_holder.trim()||typeof b.bank_name!=='string'||!b.bank_name.trim())throw Error('INVALID_BANK_PAYMENT');
    return [copy.bankWaiting,copy.bankDeposit+': €'+b.amount.toFixed(2),copy.bankBalance+': €'+b.remaining.toFixed(2),copy.bankDeadline+': '+new Date(b.deadline).toLocaleString(),
      copy.bankHolder+': '+b.account_holder,copy.bankName+': '+b.bank_name,'IBAN: '+b.iban,b.bic?'BIC: '+b.bic:null,copy.bankRef+': '+value.order_id].filter(Boolean).join(' · ');
  }
  function statusMessageFor(copy,value) {
    return (value.status==='awaiting_payment'?bankPaymentMessage(copy,value):value.status==='expired'?copy.bankExpired:value.status==='cancelled'?copy.cancelled:value.status==='confirmed'?copy.confirmed:value.status==='declined'?copy.declined:copy.pending)
      +' '+copy.reference+': '+value.order_id;
  }
  function validLookupReceipt(value,id) {
    return exactUUID(id) && value?.order_id===id && value.mode==='A'
      && value.payment_required===false
      && value.quote?.hotel_id===PILOT && value.quote?.mode==='A'
      && ['request_pending','awaiting_payment','confirmed','declined','cancelled','expired'].includes(value.status);
  }
  function privateReceiptText(copy,reference,token) {
    if(!exactUUID(reference)||!exactToken(token))throw new Error('INVALID_RECEIPT');
    return ['CyprusEye.com — 7 Kamares',copy.privateHint,copy.lookupHint,
      copy.reference+': '+reference,copy.privateCode+': '+token].join('\n\n')+'\n';
  }
  function mountPriorRequestLookup(target,client,locale,copy) {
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

  async function mount({ hotelId, target, client, lang='en' }={}) {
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
    // Read existing receipts independently of the gate for new submissions.
    if (!context.can_submit) return mountPriorRequestLookup(target,client,locale,copy);
    const section=document.createElement('section');
    section.className='offer-card offer-section hotels-v2-request-only';
    section.setAttribute('data-hotel-request-only-114497','');
    section.dir=locale==='he'?'rtl':'ltr';
    section.innerHTML=`
      <h2>${safeHtml(copy.heading)}</h2><p>${safeHtml(copy.notice)}</p>
      <form data-request-form>
        <div class="offer-form">
          <label>${safeHtml(copy.name)}<input name="name" required maxlength="160" autocomplete="name"></label>
          <label>${safeHtml(copy.email)}<input name="email" type="email" required maxlength="254" autocomplete="email"></label>
          <label>${safeHtml(copy.arrival)}<input name="arrival_date" type="date" required></label>
          <label>${safeHtml(copy.departure)}<input name="departure_date" type="date" required></label>
          <label>${safeHtml(copy.adults)}<input name="adults" type="number" min="1" max="8" value="2" required></label>
          <label>${safeHtml(copy.children)}<input name="children" type="number" min="0" max="7" value="0" required></label>
          ${context.children_policy==='minimum_age' ? `<p>${safeHtml(copy.childMinimum.replace('{age}',String(context.minimum_child_age)))}</p>` : ''}
          <div data-children-ages></div>
          <label data-request-room-wrap>${safeHtml(copy.room)}
            <select name="room_type_id">${context.rooms.map(room=>`<option value="${safeHtml(room.id)}">${safeHtml(room.name_i18n?.[locale]||room.name_i18n?.en||room.code)}</option>`).join('')}</select>
          </label>
          <div data-request-extras>${context.extras.filter(x=>x.is_mandatory!==true)
            .map(x=>`<label><input type="checkbox" data-request-extra value="${safeHtml(x.id)}"> ${safeHtml(x.name_i18n?.[locale]||x.name_i18n?.en||x.code||x.id)}</label>`).join('')}</div>
          <div role="status" aria-live="polite" data-request-feedback></div>
          <button type="button" class="btn-primary" data-request-preview>${safeHtml(copy.preview)}</button>
          <button type="submit" class="btn-primary" data-request-submit disabled>${safeHtml(copy.submit)}</button>
          <button type="button" class="btn-primary" data-request-status hidden>${safeHtml(copy.checkStatus)}</button>
          <div data-private-receipt hidden>
            <p>${safeHtml(copy.privateHint)}</p>
            <button type="button" class="btn-primary" data-save-private-receipt>${safeHtml(copy.saveReceipt)}</button>
            <span role="status" aria-live="polite" data-private-receipt-feedback></span>
          </div>
        </div>
      </form>
    `;
    target.appendChild(section);
    mountPriorRequestLookup(target,client,locale,copy);
    const form=section.querySelector('[data-request-form]');
    const feedback=section.querySelector('[data-request-feedback]');
    const previewButton=section.querySelector('[data-request-preview]');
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
    let finalized=false,receiptLookup=null;
    function message(text) { feedback.textContent=String(text); }
    function validReceipt(value,id){
      return value?.order_id===id&&value.mode==='A'&&value.payment_required===false
        &&['request_pending','awaiting_payment','confirmed','declined','cancelled','expired'].includes(value.status);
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
      }catch(_){message(copy.statusUnavailable+' '+copy.reference+': '+receiptLookup.id);}
      finally{statusButton.disabled=false;}
    });
    function invalidate(){if(finalized)return;revision++;verified=null;verifiedQuote=null;submitButton.disabled=true;message('');}
    function refresh() {
      invalidate();
      const children=Math.min(7,Math.max(0,Number(form.elements.children.value)||0));
      agesWrap.replaceChildren();
      for(let i=0;i<children;i++) {
        const label=document.createElement('label');
        label.textContent=copy.age+' '+(i+1);
        const age=document.createElement('input');
        age.type='number';age.min=context.children_policy==='minimum_age'?String(context.minimum_child_age):'0';age.max='17';age.required=true;
        age.setAttribute('data-request-child-age','');
        age.addEventListener('input',invalidate);
        label.appendChild(age);agesWrap.appendChild(label);
      }
      const guests=(Number(form.elements.adults.value)||0)+children;
      const rule=context.allocation_rules.find(r=>r.min_guest_count<=guests&&r.max_guest_count>=guests);
      roomWrap.hidden=rule?.allocation_mode!=='customer_choice';
      form.elements.room_type_id.required=!roomWrap.hidden;
      if (roomWrap.hidden) message(copy.bundle);
    }
    form.addEventListener('input',e=>{
      if (e.target.name==='children' || e.target.name==='adults') refresh();
      else invalidate();
    });
    previewButton.addEventListener('click',async()=>{
      if(submitting||finalized)return;
      previewButton.disabled=true;invalidate();
      const previewRevision=revision;
      try {
        const request=prepareRequest(form,context);
        const options=await call(client,RPC.options,{p_request:request});
        if (revision!==previewRevision) return;
        if (options?.request_only!==true || options?.can_submit!==true || options?.available!==true) {
          message(copy.unavailable);return;
        }
        const {request_only,can_submit,...quote}=options;
        verifiedQuote=boundQuote(quote,request,context);
        verified=JSON.stringify(request);
        const total=quote.gross;
        message(copy.price+': '+(Number.isFinite(total)
          ? new Intl.NumberFormat(locale,{style:'currency',currency:'EUR'}).format(total)
          : '—')+' · '+copy.notice);
        submitButton.disabled=false;
      } catch(error){message(error?.message==='INVALID_GUESTS'?copy.guestError:error?.message==='INVALID_CHILD_POLICY'?copy.childPolicyError:copy.error);}
      finally{previewButton.disabled=finalized;}
    });
    form.addEventListener('submit',async(event)=>{
      event.preventDefault();
      if(submitting||finalized||!verified)return;
      let request;
      try{request=prepareRequest(form,context);}
      catch(error){invalidate();message(error?.message==='INVALID_CHILD_POLICY'?copy.childPolicyError:copy.guestError);return;}
      if(JSON.stringify(request)!==verified){invalidate();message(copy.needPreview);return;}
      submitting=true;submitButton.disabled=true;previewButton.disabled=true;
      const inputs=form.querySelectorAll('input,select');
      inputs.forEach(input=>{input.disabled=true;});
      let issued=null;
      let beginAttempted=false;
      try{
        issued=await call(client,RPC.quote,{p_request:request});
        if(!exactUUID(issued?.quote_id)||typeof issued.lookup_token!=='string'
          ||!/^[0-9a-f]{64}$/.test(issued.lookup_token)
          ||boundQuote(issued.quote,request,context)!==verifiedQuote) throw new Error('INVALID_ISSUED_QUOTE');
        const customer={
          name:String(form.elements.name.value||'').trim(),
          email:String(form.elements.email.value||'').trim(),
          lang:locale
        };
        receiptLookup={id:issued.quote_id,token:issued.lookup_token};
        beginAttempted=true;
        const status=await call(client,RPC.begin,{
          p_quote_id:issued.quote_id,
          p_lookup_token:issued.lookup_token,
          p_customer:customer
        });
        if(status?.mode!=='A'||!['request_pending','awaiting_payment','confirmed','declined','cancelled','expired'].includes(status.status)
          ||status.payment_required!==false||status.order_id!==issued.quote_id)
          throw new Error('INVALID_RECEIPT');
        finalized=true;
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
            if(status?.order_id===issued.quote_id && status?.mode==='A'
              && status.payment_required===false
              && ['request_pending','awaiting_payment','confirmed','declined','cancelled','expired'].includes(status.status)) resolved=status;
          } catch (_) { /* Preserve an uncertain result without replay. */ }
          message(resolved
            ? statusMessage(resolved)
            : copy.network+' '+copy.reference+': '+issued.quote_id);
        } else {
          // No begin mutation was attempted, so a fresh Preview is safe.
          message(error?.isNetworkAmbiguous?copy.network:copy.quoteChanged);
        }
      }finally{
        submitting=false;
        verified=null;verifiedQuote=null;
        previewButton.disabled=finalized;
        inputs.forEach(input=>{input.disabled=finalized;});
        statusButton.hidden=!finalized||!receiptLookup;
        receiptArea.hidden=!finalized||!receiptLookup;
      }
    });
    refresh();
    return section;
  }

  return Object.freeze({PILOT,RPC,COPY,language,exactUUID,exactDate,
    prepareRequest,validateContext,boundQuote,validLookupReceipt,statusMessageFor,bankPaymentMessage,privateReceiptText,mount});
});
