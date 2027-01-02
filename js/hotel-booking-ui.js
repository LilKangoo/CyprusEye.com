(function attachHotelBookingUi(globalScope) {
  'use strict';

  function getPricingApi() {
    return globalScope.CE_HOTEL_PRICING || null;
  }

  function isPublicDisplayOnly(hotel) {
    // Independent of optional scripts and stale cached architecture values.
    return String(hotel?.id || '') === '9b6d99a0-923a-4fbc-be54-c066e856e6ca';
  }


  // The editable draft is synchronous and contains no invented prices, room IDs
  // or availability. Only the validated server response activates a booking.
  const bookingContexts = new WeakMap();
  function getPublicBookingContext(supabase) {
    const prior=bookingContexts.get(supabase);
    if(prior && (prior.pending || Date.now()-prior.completedAt<15000))return prior.promise;
    const record={pending:true,completedAt:0,promise:null};
    record.promise=Promise.resolve().then(()=>supabase.rpc('hotel_v2_public_request_context_114497',{}))
      .catch(()=>({data:null,error:{code:'CONTEXT_UNAVAILABLE'}}))
      .then(result=>{
        record.pending=false;record.completedAt=Date.now();
        if(result?.error||!result?.data) {
          if(bookingContexts.get(supabase)===record)bookingContexts.delete(supabase);
        }
        return result;
      });
    bookingContexts.set(supabase,record);
    return record.promise;
  }
  function prefetchPublicBooking(hotel,supabase) {
    if(!isPublicDisplayOnly(hotel)||!supabase?.rpc)return;
    void ensureModalAssets().catch(()=>{});
    void getPublicBookingContext(supabase);
  }
  const modernCopy={
    en:{title:'Plan your stay',intro:'Select your dates and guests to see the verified price automatically.',arrival:'Check-in',departure:'Check-out',adults:'Adults',children:'Children',name:'Full name',email:'Email',room:'Apartment',roomLoading:'Loading apartments…',codes:'Discounts & referrals',promo:'Promo code',referral:'Referral code',optional:'Optional',total:'Stay total',waiting:'Checking booking options…',submit:'Send stay request',calendar:'Choose date',prev:'Previous month',next:'Next month',close:'Close calendar',add:'Increase',minus:'Decrease',account:'Find your bookings in your account using the same email address.'},
    pl:{title:'Zaplanuj swój pobyt',intro:'Wybierz daty i liczbę gości, a system automatycznie sprawdzi cenę.',arrival:'Przyjazd',departure:'Wyjazd',adults:'Dorośli',children:'Dzieci',name:'Imię i nazwisko',email:'E-mail',room:'Apartament',roomLoading:'Ładowanie apartamentów…',codes:'Rabaty i polecenia',promo:'Kod promocyjny',referral:'Kod polecający',optional:'Opcjonalnie',total:'Cena pobytu',waiting:'Sprawdzamy opcje rezerwacji…',submit:'Wyślij zapytanie o pobyt',calendar:'Wybierz datę',prev:'Poprzedni miesiąc',next:'Następny miesiąc',close:'Zamknij kalendarz',add:'Zwiększ',minus:'Zmniejsz',account:'Swoje rezerwacje znajdziesz na koncie z tym samym adresem e-mail.'},
    he:{title:'תכנון השהייה',intro:'בחרו תאריכים ואורחים והמחיר המאומת יתעדכן אוטומטית.',arrival:'כניסה',departure:'יציאה',adults:'מבוגרים',children:'ילדים',name:'שם מלא',email:'דוא״ל',room:'דירה',roomLoading:'טוענים דירות…',codes:'הנחות והפניות',promo:'קוד מבצע',referral:'קוד הפניה',optional:'אופציונלי',total:'מחיר כולל',waiting:'בודקים אפשרויות הזמנה…',submit:'שליחת בקשת שהייה',calendar:'בחירת תאריך',prev:'החודש הקודם',next:'החודש הבא',close:'סגירת לוח השנה',add:'הגדלה',minus:'הקטנה',account:'ההזמנות מופיעות בחשבון עם אותה כתובת דוא״ל.'}
  };
  function addDays(iso,days) {
    const d=new Date(iso+'T12:00:00Z');
    d.setUTCDate(d.getUTCDate()+days);
    return d.toISOString().slice(0,10);
  }
  function enhanceModernBookingForm(form,context,locale,calendarClient) {
    if(form.dataset.modernBooking==='true')return;
    form.dataset.modernBooking='true';
    const copy=modernCopy[locale]||modernCopy.en, today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Nicosia',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    const arrival=form.elements.arrival_date, departure=form.elements.departure_date;
    const minNights=context?.minimum_stay_nights||1,maxNights=context?.maximum_stay_nights||365;
    function syncDates(changed) {
      arrival.min=today;
      departure.min=addDays(arrival.value||today,minNights);
      departure.max=addDays(arrival.value||today,maxNights);
      if(changed===arrival && departure.value && (departure.value<departure.min||departure.value>departure.max))departure.value='';
    }
    syncDates();
    const check=context?.hotel_id==='9b6d99a0-923a-4fbc-be54-c066e856e6ca' && calendarClient?.rpc;
    const select=form.elements.room_type_id;
    const notices={
      pl:['Zielona kropka oznacza, że dostępna jest część apartamentów. Czerwone daty są niedostępne dla tego pobytu.','Dostępny apartament','Brak apartamentu na cały pobyt. Zmień daty.'],
      en:['A green dot means some apartments are available. Red dates are unavailable for this stay.','Available apartment','No apartment is free for the entire stay. Choose different dates.'],
      he:['נקודה ירוקה מציינת זמינות חלקית. תאריכים אדומים אינם זמינים לשהייה זו.','דירה זמינה','אין דירה פנויה לכל השהייה. בחרו תאריכים אחרים.']
    }[locale];
    let calendar=null;
    const availability=make('small','ce-busy-hint');
    if(check&&select){
      availability.hidden=true;
      availability.setAttribute('role','status');
      select.after(availability);
    }
    // A single unit must cover every night. For a required bundle both units must be free.
    const minimumFor=(r,start)=>Math.max(minNights,r.stay_limits?.find(v=>v.start<=start&&start<v.end)?.minimum||0);
    const stayHint=make('small','ce-busy-hint');
    stayHint.hidden=true;
    stayHint.setAttribute('role','status');
    if(check&&select)departure.closest('label')?.after(stayHint);
    function matchingRooms(start,end,earliest=false){
      if(!calendar||!start||!end||end<=start||start<today||end>addDays(today,731))return null;
      const guests=Number(form.elements.adults.value)+Number(form.elements.children.value);
      const rule=context.allocation_rules.find(r=>r.min_guest_count<=guests&&r.max_guest_count>=guests);
      if(!rule)return null;
      const choice=rule.allocation_mode==='customer_choice';
      const eligible=context.rooms.filter(r=>!choice||r.max_occupancy>=guests);
      const together=Math.max(minNights,...eligible.map(r=>minimumFor(r,start)));
      const free=eligible.filter(r=>{
        const required=addDays(start,choice?minimumFor(r,start):together);
        const until=earliest?required:end;
        return until>=required && until<=addDays(today,731) && !calendar[r.id].some(d=>d>=start&&d<until);
      });
      return {choice,free,ok:choice?free.length>0:free.length===eligible.length,partial:choice&&free.length>0&&free.length<eligible.length};
    }
    function syncRoom(changed){
      if(!check||!select)return;
      const start=arrival.value;
      const minimum=start&&addDays(start,minNights);
      stayHint.hidden=true;
      if(start && context.rooms.some(r=>minimumFor(r,start)>minNights)){
        const guests=Number(form.elements.adults.value)+Number(form.elements.children.value);
        const choice=context.allocation_rules.find(r=>r.min_guest_count<=guests&&r.max_guest_count>=guests)?.allocation_mode==='customer_choice';
        const limits=context.rooms.map(r=>minimumFor(r,start));
        const count=choice?Math.min(...limits):Math.max(...limits);
        departure.min=addDays(start,count);
        const copy=({en:'Minimum nights',pl:'Minimalna liczba nocy',he:'מינימום לילות'})[locale]||'Minimum nights';
        stayHint.textContent=copy+' · '+(choice?context.rooms.map((r,i)=>(r.name_i18n?.[locale]||r.name_i18n?.en||r.code)+' '+limits[i]).join(' · '):count);
        stayHint.hidden=false;
      }else departure.min=addDays(start||today,minNights);
      let result=matchingRooms(start,departure.value||minimum,!departure.value);
      if(changed===arrival&&departure.value&&result&&!result.ok&&matchingRooms(start,minimum,true)?.ok){
        departure.value='';
        result=matchingRooms(start,minimum,true);
      }
      availability.hidden=true;
      for(const opt of select.options)opt.disabled=false;
      if(!result?.choice)return;
      if(!result.ok){
        availability.hidden=false;
        availability.textContent=notices[2];
        return;
      }
      const ids=result.free.map(r=>r.id);
      if(!ids.includes(select.value))select.value=ids[0];
      for(const opt of select.options)opt.disabled=!ids.includes(opt.value);
      if(result.partial){
        availability.textContent=notices[1]+' · '+select.selectedOptions[0].textContent;
        availability.hidden=false;
      }
    }
    if(arrival.value)syncRoom(null);
    form.addEventListener('input',e=>{
      if(e.target===arrival||e.target===departure)syncDates(e.target);
      if(['arrival_date','departure_date','adults','children'].includes(e.target.name))syncRoom(e.target);
    },true);
    function make(tag,cls,value) {
      const n=document.createElement(tag);if(cls)n.className=cls;if(value!=null)n.textContent=value;return n;
    }
    function button(cls,value,label) {
      const b=make('button',cls,value);b.type='button';b.setAttribute('aria-label',label);return b;
    }
    for(const input of [arrival,departure]) {
      const label=input.closest('label');if(!label)continue;
      label.classList.add('ce-v2-date-label');
      const wrap=make('span','ce-v2-date-field');
      input.before(wrap);wrap.append(input);
      const trigger=button('ce-v2-calendar-trigger','',copy.calendar+': '+(input===arrival?copy.arrival:copy.departure));
      trigger.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="15" rx="3"/><path d="M7.5 3.5v4M16.5 3.5v4M3.5 10h17M8 14h2m4 0h2m-8 3h2"/></svg>';
      trigger.setAttribute('aria-haspopup','dialog');wrap.append(trigger);
      if(context?.hotel_id==='9b6d99a0-923a-4fbc-be54-c066e856e6ca' && calendarClient?.rpc && typeof HTMLDialogElement!=='undefined' && HTMLDialogElement.prototype.showModal){
        input.addEventListener('click',event=>{event.preventDefault();if(!form.querySelector('.ce-v2-calendar[open]'))trigger.click();});
      }
      trigger.addEventListener('click',()=>{
        if(input.disabled)return;
        syncDates();
        const dialog=make('dialog','ce-v2-calendar');dialog.dir=locale==='he'?'rtl':'ltr';
        if(typeof dialog.showModal!=='function'){try{input.showPicker();}catch(_){input.focus();}return;}
        const heading=input===arrival?copy.arrival:copy.departure;
        dialog.setAttribute('aria-label',copy.calendar+': '+heading);
        const top=make('header','ce-v2-calendar-top'),title=make('strong','',heading),close=button('ce-v2-calendar-close','×',copy.close);
        top.append(title,close);close.onclick=()=>dialog.close();
        const nav=make('div','ce-v2-calendar-nav'),prev=button('',locale==='he'?'›':'‹',copy.prev),next=button('',locale==='he'?'‹':'›',copy.next),monthLabel=make('strong');
        nav.append(prev,monthLabel,next);
        const week=make('div','ce-v2-calendar-week'),days=make('div','ce-v2-calendar-days');
        for(let i=0;i<7;i++)week.append(make('span','',new Intl.DateTimeFormat(locale,{weekday:'short',timeZone:'UTC'}).format(new Date(Date.UTC(2026,0,5+i,12)))));
        const lower=input.min||today,upper=input.max||'9999-12-31';
        const note=make('small','ce-busy-hint');
        note.setAttribute('role','status');
        const msgs=({pl:['Sprawdzam dostępność…','Zajęte noce zaznaczono na czerwono.','Nie udało się pobrać terminów. Sprawdź wycenę pobytu.','Zajęte','Data wyjazdu nie może obejmować zajętej nocy.'],
          he:['בודק זמינות…','לילות תפוסים מסומנים באדום','לא ניתן לטעון זמינות. בדקו את הצעת המחיר.','תפוס','לא ניתן לכלול לילה תפוס'],
          en:['Checking availability…','Busy nights are marked in red.','Dates unavailable. Check your stay quote.','Busy','Check-out cannot include a busy night.']})[locale]||['…','Busy nights in red','Check your stay quote','Busy','Stay includes a busy night'];
        let pending=!!check;
        if(check)note.textContent=msgs[0];
        let month=new Date((input.value&&input.value>=lower?input.value:lower)+'T12:00:00Z');
        month.setUTCDate(1);
        function draw() {
          monthLabel.textContent=new Intl.DateTimeFormat(locale,{month:'long',year:'numeric',timeZone:'UTC'}).format(month);
          const y=month.getUTCFullYear(),m=month.getUTCMonth();
          prev.disabled=new Date(Date.UTC(y,m,0,12)).toISOString().slice(0,10)<lower;
          next.disabled=new Date(Date.UTC(y,m+1,1,12)).toISOString().slice(0,10)>upper;
          days.replaceChildren();
          for(let i=0;i<(month.getUTCDay()+6)%7;i++)days.append(make('span'));
          const count=new Date(Date.UTC(y,m+1,0,12)).getUTCDate();
          for(let day=1;day<=count;day++){
            const date=new Date(Date.UTC(y,m,day,12)),iso=date.toISOString().slice(0,10);
            const cell=button('ce-v2-calendar-day',String(day),new Intl.DateTimeFormat(locale,{dateStyle:'full',timeZone:'UTC'}).format(date));
            const match=pending?null:input===arrival?matchingRooms(iso,addDays(iso,minNights),true):matchingRooms(arrival.value,iso);
            const busy=match&&!match.ok;
            if(match?.partial&&iso>=lower&&iso<=upper){
              cell.dataset.partial='true';
              cell.style.cssText='position:relative;background:#dcf7ee;color:#075b50';
              const dot=make('span');
              dot.style.cssText='position:absolute;width:5px;height:5px;bottom:2px;left:calc(50% - 2.5px);border-radius:50%;background:#008364';
              cell.append(dot);
              const names=match.free.map(r=>r.name_i18n?.[locale]||r.name_i18n?.en||'').filter(Boolean);
              cell.setAttribute('aria-description',notices[1]+' · '+names.join(', '));
            }
            cell.disabled=pending||iso<lower||iso>upper||busy;
            if(busy && iso>=lower && iso<=upper){
              cell.dataset.busy='true';
              cell.style.cssText='background:#ffe0e4!important;color:#90223a!important;text-decoration:line-through;opacity:1!important;cursor:not-allowed';
              cell.setAttribute('aria-label',cell.getAttribute('aria-label')+' · '+msgs[input===arrival?3:4]);
            }
            cell.setAttribute('aria-pressed',String(iso===input.value));
            if(arrival.value&&departure.value&&iso>arrival.value&&iso<departure.value)cell.dataset.inStay='true';
            if(iso===today)cell.dataset.today='true';
            cell.onclick=()=>{if(cell.disabled)return;input.value=iso;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));dialog.close();};
            days.append(cell);
          }
        }
        prev.onclick=()=>{month.setUTCMonth(month.getUTCMonth()-1);draw();};
        next.onclick=()=>{month.setUTCMonth(month.getUTCMonth()+1);draw();};
        dialog.append(top,nav,week,days);form.append(dialog);
        dialog.addEventListener('close',()=>{dialog.remove();if(trigger.isConnected)trigger.focus({preventScroll:true});},{once:true});
        draw();dialog.showModal();
        if(check){
          dialog.append(note);
          (async()=>{
            try{
              const {data,error}=await calendarClient.rpc('ce_ical_busy_nights',{p_hotel:context.hotel_id,p_from:today,p_to:addDays(today,730)});
              if(!dialog.open)return;
              if(error||!context.rooms.length||context.rooms.some(r=>!Array.isArray(data?.[r.id])))throw Error();
              calendar=data;
              note.textContent=notices[0]+(input===departure&&!stayHint.hidden?' '+stayHint.textContent:'');
            }catch{if(dialog.open){calendar=null;note.textContent=msgs[2];}}
            finally{pending=false;if(dialog.open)draw();}
          })();
        }
      });
    }
    for(const name of ['adults','children']){
      const input=form.elements[name],label=input?.closest('label');if(!label)continue;
      const wrap=make('span','ce-v2-stepper'),minus=button('','−',copy.minus+' '+(name==='adults'?copy.adults:copy.children)),plus=button('','+',copy.add+' '+(name==='adults'?copy.adults:copy.children));
      input.before(wrap);wrap.append(minus,input,plus);
      function step(direction){if(input.disabled)return;const value=Math.max(Number(input.min),Math.min(Number(input.max),Number(input.value||input.min)+direction));if(String(value)===input.value)return;input.value=String(value);input.dispatchEvent(new Event('input',{bubbles:true}));}
      minus.onclick=()=>step(-1);plus.onclick=()=>step(1);
    }
  }
  const accountReceiptCopy={
    en:{heading:'Booking received',uncertain:'Booking result not yet verified',reference:'Booking reference',guests:'Guests',total:'Total stay price',stay:'Stay dates',room:'Accommodation',manage:'My Orders & Bookings',signIn:'Sign in',register:'Create account',hint:'Use the email address from your booking. Account creation is not required to make a booking.',pending:'The property is reviewing your request.',pay:'Use the payment link below.',confirmed:'Your stay is confirmed.',other:'See the current booking status below.',unverified:'Do not submit another booking. Sign in with the booking email to check whether it was saved.'},
    pl:{heading:'Rezerwacja przyjęta',uncertain:'Wynik rezerwacji nie został jeszcze zweryfikowany',reference:'Numer rezerwacji',guests:'Goście',total:'Całkowita cena pobytu',stay:'Termin pobytu',room:'Zakwaterowanie',manage:'Moje zamówienia i rezerwacje',signIn:'Zaloguj się',register:'Utwórz konto',hint:'Użyj adresu e-mail podanego podczas rezerwacji. Konto nie jest wymagane do złożenia zamówienia.',pending:'Obiekt rozpatruje Twoje zapytanie.',pay:'Skorzystaj z poniższego linku do płatności.',confirmed:'Twój pobyt został potwierdzony.',other:'Aktualny status rezerwacji znajduje się poniżej.',unverified:'Nie składaj kolejnej rezerwacji. Zaloguj się adresem e-mail rezerwacji, aby sprawdzić, czy została zapisana.'},
    he:{heading:'ההזמנה התקבלה',uncertain:'תוצאת ההזמנה טרם אומתה',reference:'מספר הזמנה',guests:'אורחים',total:'מחיר כולל לשהייה',stay:'תאריכי השהייה',room:'מקום האירוח',manage:'ההזמנות שלי',signIn:'התחברות',register:'יצירת חשבון',hint:'השתמשו בכתובת הדוא״ל של ההזמנה. אין צורך בחשבון כדי לבצע הזמנה.',pending:'מקום האירוח בודק את הבקשה.',pay:'השתמשו בקישור לתשלום למטה.',confirmed:'השהייה אושרה.',other:'מצב ההזמנה מוצג למטה.',unverified:'אל תבצעו הזמנה נוספת. התחברו עם כתובת הדוא״ל של ההזמנה כדי לבדוק אם נשמרה.'}
  };
  const customerOrdersPath='/achievements.html?section=reservations';
  function openBookingAccount(tab) {
    // Only the fixed local route is retained; no order token or email in URL/storage.
    globalScope.CE_AUTH?.setReturnTo?.(customerOrdersPath);
    const modal=document.getElementById('auth-modal');
    for(const id of ['form-login','form-register']){
      const form=document.getElementById(id);
      if(!form)continue;
      const previous=form.getAttribute('data-auth-redirect');
      form.dataset.authRedirect=customerOrdersPath;
      modal?.addEventListener('auth:closed',()=>{if(previous===null)delete form.dataset.authRedirect;else form.dataset.authRedirect=previous;},{once:true});
    }
    if(typeof globalScope.openAuthModal==='function'){globalScope.openAuthModal(tab);return;}
    const controller=globalScope.__authModalController;
    if(controller?.open){controller.open(tab);return;}
    document.querySelector('[data-open-auth][data-auth-target="'+tab+'"]')?.click();
  }
  function renderAccountReceipt(widget,hotel,context,locale,result,reference) {
    if(!widget?.isConnected)return;
    const copy=accountReceiptCopy[locale]||accountReceiptCopy.en;
    let card=widget.querySelector('[data-hotel-v2-account-receipt]');
    if(!card){card=document.createElement('section');card.className='ce-v2-account-receipt';card.dataset.hotelV2AccountReceipt='';widget.insertBefore(card,widget.querySelector('form')||null);}
    card.dir=locale==='he'?'rtl':'ltr';
    const wasOpen=!!card.querySelector('details[open]');
    card.replaceChildren();
    function node(tag,text,cls){const n=document.createElement(tag);if(cls)n.className=cls;n.textContent=text;return n;}
    const q=result?.quote;
    const status=result?.status;
    const pendingOnline=status==='payment_pending'&&q&&q.mode!=='A';
    let content=card;
    if(pendingOnline){
      const amount=new Intl.NumberFormat(locale,{style:'currency',currency:q.currency}).format(q.due_now);
      const ready=!!result.checkoutUrl||result.ready;
      const label=({en:['Preparing secure payment','Continue to Stripe'],pl:['Przygotowujemy płatność','Przejdź do Stripe'],he:['מכינים תשלום מאובטח','המשך לתשלום ב־Stripe']})[locale];
      card.append(node('h3',(result.ready?({pl:'Bezpieczna płatność',en:'Secure payment',he:'תשלום מאובטח'})[locale]:label[ready?1:0])+' · '+amount));
      if(!ready){
        const bar=document.createElement('progress');bar.setAttribute('aria-label',label[0]);card.append(bar);
      }
      const pendingText={
        en:['Your stay is confirmed after payment.','Balance at the property'],
        pl:['Pobyt potwierdzimy po otrzymaniu wpłaty.','Do zapłaty w obiekcie'],
        he:['ההזמנה תאושר לאחר קבלת התשלום.','יתרה לתשלום במקום האירוח']
      }[locale];
      const balance=q.due_to_partner>0?' '+pendingText[1]+' · '+new Intl.NumberFormat(locale,{style:'currency',currency:q.currency}).format(q.due_to_partner):'';
      card.append(node('p',pendingText[0]+balance,'ce-v2-account-receipt-status'));
      content=document.createElement('details');
      content.open=wasOpen;
      content.append(node('summary',({en:'Booking details',pl:'Szczegóły rezerwacji',he:'פרטי ההזמנה'})[locale]));
      card.append(content);
    }else{
      const closed=q&&['expired','cancelled','payment_failed'].includes(status);
      const closedText={
        pl:['Rezerwacja nie została potwierdzona','Ta próba rezerwacji została zakończona. Aby zarezerwować pobyt, sprawdź ponownie dostępne terminy.'],
        en:['Booking not confirmed','This booking attempt has ended. Check availability again to book your stay.'],
        he:['ההזמנה לא אושרה','ניסיון ההזמנה הסתיים. בדקו שוב את הזמינות כדי להזמין שהייה.']
      }[locale];
      card.append(node('h3',closed?closedText[0]:q?copy.heading:copy.uncertain));
      const statusLine=status==='request_pending'?copy.pending:status==='payment_pending'?copy.hint:status==='confirmed'?copy.confirmed:q?copy.other:copy.unverified;
      card.append(node('p',closed?closedText[1]:statusLine,'ce-v2-account-receipt-status'));
    }
    const title=hotel?.title_i18n||hotel?.title||hotel?.name;
    if(title)content.append(node('strong',typeof title==='object'?(title[locale]||title.en||title.pl||''):title));
    const rows=[];
    if(reference)rows.push([copy.reference,reference]);
    if(q){
      rows.push([copy.stay,q.arrival_date+' – '+q.departure_date],[copy.guests,String(q.adults+q.child_ages.length)]);
      const rooms=q.allocation.map(a=>{const room=context?.rooms?.find(r=>r.id===a.room_type_id);return room?.name_i18n?.[locale]||room?.name_i18n?.en||room?.name_i18n?.pl||'';}).filter(Boolean);
      if(rooms.length)rows.push([copy.room,rooms.join(', ')]);
      const money=n=>new Intl.NumberFormat(locale,{style:'currency',currency:q.currency}).format(n);
      rows.push([copy.total,money(q.gross)]);
    }
    const grid=document.createElement('dl');grid.className='ce-v2-account-receipt-grid';
    for(const [label,value] of rows){const row=document.createElement('div');row.append(node('dt',label),node('dd',value));grid.append(row);}
    content.append(grid,node('p',copy.hint,'ce-v2-account-note'));
    const actions=document.createElement('div');actions.className='ce-v2-account-receipt-actions';
    const manage=node('a',copy.manage,'btn-primary');manage.href=customerOrdersPath;
    manage.addEventListener('click',e=>{if(!globalScope.CE_STATE?.session?.user){e.preventDefault();openBookingAccount('login');}});
    actions.append(manage);
    const signIn=node('button',copy.signIn,'ce-request-link');signIn.type='button';signIn.onclick=()=>openBookingAccount('login');
    const register=node('button',copy.register,'ce-request-link');register.type='button';register.onclick=()=>openBookingAccount('register');
    if(!globalScope.CE_STATE?.session?.user)actions.append(signIn,register);
    content.append(actions);
  }

  const stayCopy={
    en:{property:'Property photos',photos:'View photos',close:'Close gallery',previous:'Previous photo',next:'Next photo',
      error:'Photo unavailable',preview:'Browsing photos does not change your apartment.',code:'Promo or referral code',more:'Read more',less:'Show less',all:'All amenities'},
    pl:{property:'Zdjęcia obiektu',photos:'Zobacz zdjęcia',close:'Zamknij galerię',previous:'Poprzednie zdjęcie',next:'Następne zdjęcie',
      error:'Zdjęcie niedostępne',preview:'Przeglądanie zdjęć nie zmienia wyboru apartamentu.',code:'Kod promocyjny lub polecający',more:'Czytaj dalej',less:'Zwiń',all:'Wszystkie udogodnienia'},
    he:{property:'תמונות מקום האירוח',photos:'צפייה בתמונות',close:'סגירת הגלריה',previous:'התמונה הקודמת',next:'התמונה הבאה',
      error:'התמונה לא זמינה',preview:'צפייה בתמונות אינה משנה את בחירת הדירה.',code:'קוד מבצע או קוד הפניה',more:'המשך קריאה',less:'הצגה מצומצמת',all:'כל המתקנים'}
  };
  function stayNode(tag,cls,text){
    const el=document.createElement(tag);el.className=cls;
    if(tag==='button')el.type='button';
    if(text!=null)el.textContent=text;
    return el;
  }

  // A native top-layer dialog stays above the hotel modal, even on mobile.
  // Switching albums is preview-only. Nothing in the viewer edits the quote.
  function showStayAlbum(trigger,albums,start,locale){
    const copy=stayCopy[locale],rtl=locale==='he',create=stayNode;
    const viewer=create('dialog','ce-stay-viewer');
    viewer.dir=rtl?'rtl':'ltr';viewer.setAttribute('aria-label',copy.photos);
    const top=create('div','ce-stay-viewer-top'),close=create('button','ce-stay-x','×');
    const title=create('strong',''),counter=create('span','ce-stay-count');
    counter.dir='ltr';counter.setAttribute('aria-live','polite');
    close.setAttribute('aria-label',copy.close);close.autofocus=true;
    top.append(title,counter,close);
    const tabs=create('div','ce-stay-albums'),stage=create('div','ce-stay-stage');
    const image=create('img',''),error=create('span','',copy.error);
    const prev=create('button','ce-stay-prev',rtl?'›':'‹'),next=create('button','ce-stay-next',rtl?'‹':'›');
    prev.setAttribute('aria-label',copy.previous);next.setAttribute('aria-label',copy.next);
    stage.append(image,error,prev,next);
    const film=create('div','ce-stay-film');
    let index=0,album;
    function move(to){
      const size=album.urls.length;
      index=(size+to)%size;
      error.hidden=true;image.hidden=false;
      image.alt=album.name+' · '+(index+1);image.src=album.urls[index];
      counter.textContent=(index+1)+' / '+size;
      [...film.children].forEach((thumb,i)=>thumb.setAttribute('aria-pressed',String(i===index)));
      film.children[index].scrollIntoView({block:'nearest',inline:'nearest'});
    }
    function select(item){
      album=item;title.textContent=item.name;
      [...tabs.children].forEach((tab,i)=>tab.setAttribute('aria-pressed',String(albums[i]===item)));
      prev.hidden=next.hidden=film.hidden=item.urls.length===1;
      film.replaceChildren();
      item.urls.forEach((url,i)=>{
        const thumb=create('button',''),small=create('img','');
        small.alt='';small.loading='lazy';small.src=url;
        thumb.setAttribute('aria-label',item.name+' · '+(i+1));thumb.append(small);
        thumb.onclick=()=>move(i);film.append(thumb);
      });
      move(0);
    }
    image.onerror=()=>{image.hidden=true;error.hidden=false;};
    albums.forEach(item=>{
      const tab=create('button','',item.name);
      tab.onclick=()=>select(item);tabs.append(tab);
    });
    const note=create('p','',copy.preview);
    tabs.hidden=note.hidden=albums.length<2;
    viewer.append(top,tabs,stage,film,note);
    const dismiss=()=>viewer.close();
    close.onclick=dismiss;
    viewer.onclick=e=>{if(e.target===viewer)dismiss();};
    prev.onclick=()=>move(index-1);next.onclick=()=>move(index+1);
    viewer.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','Escape'].includes(e.key))return;
      e.stopPropagation();e.preventDefault();
      if(e.key==='Escape')dismiss();else move(index+((e.key==='ArrowRight')!==rtl?1:-1));
    });
    let x,y;
    stage.addEventListener('touchstart',e=>{
      x=e.touches.length===1?e.touches[0].clientX:null;y=e.touches[0].clientY;
    },{passive:true});
    stage.addEventListener('touchend',e=>{
      if(x===null||e.touches.length)return;
      const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;
      if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.5)move(index+((dx<0)!==rtl?1:-1));
      x=null;
    },{passive:true});
    viewer.addEventListener('close',()=>{
      viewer.remove();if(trigger.isConnected)trigger.focus({preventScroll:true});
    },{once:true});
    document.body.append(viewer);
    viewer.showModal();select(start);
    tabs.children[albums.indexOf(start)]?.scrollIntoView({block:'nearest',inline:'nearest'});
  }

  function setupStayMedia(form,context,client,locale){
    const picker=form.elements.room_type_id;
    const label=picker?.closest('label');
    if(!label||!client?.rpc||!isPublicDisplayOnly({id:context?.hotel_id}))return;
    const copy=stayCopy[locale],modal=form.closest('#hotelModal');
    const strip=modal?modal.querySelector('#modalHotelThumbs'):document.querySelector('.offer-gallery-panel #gallery');
    const urls=items=>dedupeUrls(Array.isArray(items)?items:[]).filter(url=>{
      try{const u=new URL(url,location.href);return u.protocol==='https:'||u.origin===location.origin;}catch{return false;}
    });
    const property={name:copy.property,urls:urls([...(strip?.querySelectorAll('[data-src]')||[])].map(img=>img.dataset.src))};
    const albums=property.urls.length?[property]:[];
    const launch=(button,album)=>{
      button.setAttribute('aria-haspopup','dialog');
      button.onclick=()=>showStayAlbum(button,albums,album,locale);
    };
    strip?.querySelector('.ce-stay-all')?.remove();
    if(strip&&property.urls.length){
      const all=stayNode('button','ce-stay-all',copy.property+' ('+property.urls.length+')');
      launch(all,property);strip.prepend(all);
    }
    // Load only after hydration. The photos endpoint never gates a booking.
    async function readMedia(){
      const {data,error}=await client.rpc('ce_hotel_room_media',{p_hotel:context.hotel_id});
      if(!form.isConnected||error||!data)return;
      const rooms=context.rooms.map(r=>({
        id:r.id,name:r.name_i18n?.[locale]||r.name_i18n?.en||r.code,
        description:data[r.id]?.description?.[locale]||data[r.id]?.description?.en||'',
        urls:urls(data[r.id]?.photos)
      }));
      for(const room of rooms){
        // Respect the saved order even when apartments share a photo.
        if(room.urls.length)albums.push(room);
      }
      const holder=stayNode('div','ce-stay-rooms offer-span-full');
      label.after(holder);
      let current;
      function sync(){
        const total=Number(form.elements.adults.value)+Number(form.elements.children.value);
        const rule=context.allocation_rules.find(r=>r.min_guest_count<=total&&r.max_guest_count>=total);
        const key=rule?.allocation_mode==='customer_choice'?picker.value:rule?'bundle':'';
        if(current===key)return;
        current=key;holder.replaceChildren();
        for(const room of rooms){
          if((key!=='bundle'&&key!==room.id)||(!room.description&&!room.urls.length))continue;
          const row=stayNode('div','ce-stay-room'),text=stayNode('div','ce-stay-caption');
          if(key==='bundle')text.append(stayNode('strong','',room.name));
          if(room.description)text.append(stayNode('span','',room.description));
          if(room.urls.length){
            const button=stayNode('button','ce-stay-previews'),link=stayNode('span','',copy.photos+' ('+room.urls.length+')');
            button.setAttribute('aria-label',room.name+' · '+link.textContent);
            for(const url of room.urls.slice(0,2)){
              const img=stayNode('img','');img.alt='';img.loading='lazy';img.src=url;
              img.onerror=()=>img.remove();button.append(img);
            }
            button.append(link);launch(button,room);row.append(button);
          }
          row.append(text);holder.append(row);
        }
        holder.hidden=!holder.childElementCount;
      }
      sync();
      for(const type of ['input','change'])form.addEventListener(type,sync);
    }
    void readMedia().catch(()=>{}); // The property gallery still works if the media service is offline.
  }

  function setupStayControls(form,locale,expanded){
    const codes=form.querySelector('details.ce-request-codes');
    if(codes){
      codes.classList.add('ce-v2-code-panel');
      codes.open=expanded;
      const summary=codes.querySelector('summary'),badge=stayNode('bdi','ce-stay-code-value');
      summary.replaceChildren(stayNode('span','',form.elements.referral_code?.closest('label')?.hidden?modernCopy[locale].promo:stayCopy[locale].code),badge);
      const sync=()=>{
        badge.textContent=['coupon_code','referral_code'].map(key=>form.elements[key]?.value.trim()).filter(Boolean).join(' · ');
        badge.hidden=!badge.textContent;
      };
      codes.addEventListener('input',sync);sync();
    }
    const submit=form.querySelector('button[type=submit]');
    if(submit){
      const actions=stayNode('div','ce-stay-actions offer-span-full');
      const cart=form.querySelector('.g9-add');
      submit.before(actions);actions.append(submit);
      if(cart)actions.append(cart);
    }
  }

  function stayDisclosure(target,more,less){
    const button=stayNode('button','ce-stay-expand');
    const toggle=open=>{
      target.classList.toggle('ce-stay-compact',!open);
      button.setAttribute('aria-expanded',String(open));
      button.textContent=open?less:more;
    };
    button.setAttribute('aria-controls',target.id);
    button.onclick=()=>toggle(target.classList.contains('ce-stay-compact'));
    toggle(false);target.after(button);
  }

  function createBookingExperience(target,lang,hotel) {
    const locale=normalizeBookingLanguage(lang),copy=modernCopy[locale]||modernCopy.en;
    const draft=document.createElement('section');draft.className='ce-hotel-booking-modern ce-v2-booking-draft';draft.dataset.hotelV2BookingDraft='';draft.dir=locale==='he'?'rtl':'ltr';
    // Copy comes only from the fixed dictionary above. All room and price data
    // are intentionally omitted until the server returns a verified context.
    draft.innerHTML='<h2>'+copy.title+'</h2><p>'+copy.intro+'</p><form data-v2-draft-form><div class="offer-form ce-request-fields">'+
      '<label>'+copy.arrival+'<input name="arrival_date" type="date"></label><label>'+copy.departure+'<input name="departure_date" type="date"></label>'+
      '<label>'+copy.adults+'<input name="adults" type="number" min="1" max="8" value="2"></label><label>'+copy.children+'<input name="children" type="number" min="0" max="7" value="0"></label>'+
      '<label class="offer-span-full">'+copy.room+'<select disabled><option>'+copy.roomLoading+'</option></select></label>'+
      '<label>'+copy.name+'<input name="name" autocomplete="name" maxlength="160"></label><label>'+copy.email+'<input name="email" type="email" autocomplete="email" maxlength="254"></label>'+
      '<label class="offer-span-full">'+({en:'Phone number',pl:'Numer telefonu',he:'מספר טלפון'})[locale]+'<input name="phone" type="tel" inputmode="tel" dir="ltr" required maxlength="32" autocomplete="tel" placeholder="+357 …"></label>'+
      '<details class="offer-span-full ce-request-codes"><summary>'+copy.codes+'</summary><div class="ce-request-code-grid"><label>'+copy.promo+'<input name="coupon_code" maxlength="64" autocomplete="off"></label><label>'+copy.referral+'<input name="referral_code" maxlength="64" autocomplete="off"></label></div></details>'+
      '<div class="offer-span-full ce-v2-quote"><div class="ce-v2-price"><span>'+copy.total+'</span><strong>—</strong></div><p role="status">'+copy.waiting+'</p></div>'+
      '<button class="ce-v2-primary offer-span-full" type="submit" disabled>'+copy.submit+'</button></div></form>';
    target.appendChild(draft);
    const form=draft.querySelector('form'), touched=new Set();
    form.addEventListener('submit',e=>e.preventDefault());
    form.addEventListener('input',e=>{if(e.target.name)touched.add(e.target.name);});
    enhanceModernBookingForm(form,null,locale);
    setupStayControls(form,locale,false);
    let receiptWidget=null, receiptContext=null;
    return {
      presentReceipt(result,reference){renderAccountReceipt(receiptWidget,hotel,receiptContext,locale,result,reference);},
      hydrate(real,context,lang) {
        const active=document.activeElement,focused=active&&form.contains(active)?active.name:null;
        const widget=real.closest('[data-hotel-paid-booking-v1],[data-hotel-request-only-114497]');
        receiptWidget=widget;receiptContext=context;
        widget?.classList.add('ce-hotel-booking-modern');
        for(const name of ['arrival_date','departure_date','adults','children','name','email','phone','coupon_code','referral_code']){
          const from=form.elements[name],to=real.elements[name];if(!from||!to||to.closest('label')?.hidden)continue;
          if(name==='referral_code'&&!touched.has(name))continue;
          to.value=from.value;
        }
        setupStayControls(real,locale,!!form.querySelector('details[open]'));
        if(widget){const h=widget.querySelector('h2');if(h)h.textContent=copy.title;const intro=h?.nextElementSibling;if(intro?.tagName==='P')intro.textContent=copy.intro;}
        enhanceModernBookingForm(real,context,lang,this.calendarClient);
        // A missing gallery or unavailable photos must never interrupt hydration.
        try{setupStayMedia(real,context,this.calendarClient,locale);}catch{ /* independent of checkout */ }
        const description=real.closest('#hotelModal')?.querySelector('#modalHotelDescription');
        if(description?.textContent.length>450&&!description.nextElementSibling?.classList.contains('ce-stay-expand')&&!description.querySelector('a,button,input')){
          stayDisclosure(description,stayCopy[locale].more,stayCopy[locale].less);
        }
        const account=makeAccountNote(copy.account);real.append(account);
        draft.querySelector('dialog[open]')?.close();
        draft.remove();
        if(touched.has('referral_code')&&real.elements.referral_code)real.elements.referral_code.dispatchEvent(new Event('input',{bubbles:true}));
        if(focused)real.elements[focused]?.focus({preventScroll:true});
      },
      remove(){draft.querySelector('dialog[open]')?.close();draft.remove();},
      setFailure(message){const status=draft.querySelector('[role="status"]');if(status)status.textContent=message;}
    };
  }
  function makeAccountNote(value){const p=document.createElement('p');p.className='ce-v2-account-note';p.textContent=value;return p;}

  // All three public entry points use this server-gated V2 mount. No legacy
  // quote, client price, or raw hotel_bookings insert can authorize the pilot.
  // Supplemental, approved notes never control pricing, eligibility or payment.
  async function guestStayNotes(client,hotelId,section,locale) {
    try {
      const {data,error}=await client.rpc('ce_guest_stay_info',{p_hotel:hotelId});
      const form=section.querySelector('[data-request-form],[data-paid-form]');
      if(error || !data?.body || !section.isConnected || !form)return;
      const t=(en,pl,he)=>locale==='pl'?pl:locale==='he'?he:en;
      const labels={
        arrival:t('Check-in and keys','Zameldowanie i klucze','כניסה ומפתחות'),
        departure:t('Check-out','Wymeldowanie','עזיבה'),
        cancellation:t('Cancellation and changes','Anulowanie i zmiany','ביטולים ושינויים'),
        children:t('Children and extra beds','Dzieci i dodatkowe łóżka','ילדים ומיטות נוספות'),
        house:t('House rules','Zasady obiektu','כללי הבית'),
        included:t('What’s included','W cenie pobytu','מה כלול')
      };
      const box=document.createElement('details');box.dataset.guestStayNotes='';
      box.style.cssText='padding:12px 14px;border:1px solid #d5e5e2;border-radius:14px;margin:12px 0;overflow-wrap:anywhere';
      const title=document.createElement('summary');
      title.textContent=t('Stay policies','Zasady pobytu','מדיניות אירוח');
      title.style.cssText='cursor:pointer;color:#006e65;font-weight:700';
      box.append(title);
      for(const [key,label] of Object.entries(labels)){
        const translations=data.body[key];
        const value=translations?.[locale]||translations?.en||translations?.pl||translations?.he;
        if(!value)continue;
        const item=document.createElement('p'),heading=document.createElement('strong'),copy=document.createElement('span');
        heading.textContent=label;
        copy.dir='auto';copy.style.whiteSpace='pre-line';copy.textContent=value;
        item.append(heading,document.createElement('br'),copy);
        box.append(item);
      }
      for(const rate of data.rates||[]){
        if(rate.type!=='non_refundable')continue;
        const line=document.createElement('strong');
        line.textContent=(rate.name?.[locale]||rate.name?.en||'')+' · '+t('Non-refundable rate','Taryfa bezzwrotna','תעריף ללא החזר');
        box.append(line);
      }
      if(box.children.length>1)form.before(box);
    } catch { /* The underlying quote and terms remain available independently. */ }
  }

  async function mountPublicPilotBooking({ hotel, target, supabase, lang, isCurrent = () => true }) {
    if (!isPublicDisplayOnly(hotel) || !target || !supabase?.rpc) return 'unavailable';
    const experience=target.__ceBookingExperience || createBookingExperience(target,lang,hotel);
    target.__ceBookingExperience=experience;
    experience.calendarClient=supabase;
    const contextPromise=getPublicBookingContext(supabase);
    try { await ensureModalAssets(); }
    catch (_) { experience.setFailure(modalCopy(lang).unavailable);return 'unavailable'; }
    if(!isCurrent()){experience.remove();return 'unavailable';}
    const A = globalScope.HotelsV2PublicRequest114497;
    const P = globalScope.HotelsV2PaidBookingV1;
    if(!A||!P){experience.setFailure(modalCopy(lang).unavailable);return 'unavailable';}
    const contextName=A.RPC.context;
    let booting = true;
    const gateContracts = {
      hotel_v2_public_paid_capability_v1: ['paid_enabled','hotels_v2_paid_capability_v1'],
      hotel_v2_public_auto_capability_stage42: ['auto_enabled','hotels_stage42_auto_capability_v1'],
    };
    const client = { functions:supabase.functions, rpc(name,args) {
      if (!booting) return supabase.rpc(name,args);
      if (name === contextName) return contextPromise;
      const gate = Object.hasOwn(gateContracts,name) ? gateContracts[name] : null;
      if (!gate) return supabase.rpc(name,args);
      return contextPromise.then(result => {
        if (result?.error) return result;
        let context;
        try { context = A.validateContext(result?.data); }
        catch (_) { return {data:null,error:{code:'CONTEXT_UNAVAILABLE'}}; }
        if (context.booking_gate_snapshot_version !== 'hotels_v2_gate_snapshot_v1') return supabase.rpc(name,args);
        if (typeof context.paid_enabled !== 'boolean' || typeof context.auto_enabled !== 'boolean')
          return {data:null,error:{code:'INVALID_GATE_SNAPSHOT'}};
        return {data:{contract_version:gate[1],hotel_id:context.hotel_id,enabled:context[gate[0]]},error:null};
      });
    }};
    try {
      const result = await contextPromise;
      if(!isCurrent()){experience.remove();return 'unavailable';}
      if(result?.error){bookingContexts.delete(supabase);experience.setFailure(modalCopy(lang).unavailable);return 'unavailable';}
      const context = A.validateContext(result?.data);
      const options = {hotelId:hotel.id,target,client,lang,experience};
      const paidWidget = await P.mount(options);
      if (!isCurrent()) return 'unavailable';
      const requestWidget = paidWidget || await A.mount(options);
      if (!isCurrent()) return 'unavailable';
      target.querySelectorAll('[data-hotel-paid-lookup-v1],[data-hotel-request-lookup-114497]').forEach(node=>node.remove());
      if(requestWidget)void guestStayNotes(supabase,hotel.id,requestWidget,normalizeBookingLanguage(lang));
      if (paidWidget?.querySelector('[data-paid-form]')) return 'paid';
      if (requestWidget?.matches('[data-hotel-request-only-114497]')) return 'request';
      const state=context.can_submit===false&&!paidWidget?'disabled':'unavailable';
      if(state==='unavailable')bookingContexts.delete(supabase);
      experience.setFailure(modalCopy(lang)[state]);return state;
    } catch (_) { bookingContexts.delete(supabase);experience.setFailure(modalCopy(lang).unavailable);return 'unavailable'; }
    finally { booting = false; }
  }

  const modalTargets = new WeakMap();
  let modalAssets;
  function resetPublicModalBooking(form) {
    if (!form) return;
    const modal=form.closest('#hotelModal');
    modal?.querySelector('#modalHotelThumbs .ce-stay-all')?.remove();
    modal?.querySelector('#modalHotelDescription')?.classList.remove('ce-stay-compact');
    modal?.querySelector('#modalHotelDescription + .ce-stay-expand')?.remove();
    modalTargets.get(form)?.target.__ceBookingExperience?.remove();
    modalTargets.get(form)?.target.remove();
    modalTargets.delete(form);
    form.parentElement?.querySelector('[data-seven-arches-public-display]')?.remove();
  }
  function modalCopy(lang) {
    return ({
      pl:{loading:'Sprawdzamy możliwość rezerwacji…',disabled:'Rezerwacja online nie jest włączona.',unavailable:'Nie udało się sprawdzić rezerwacji. Spróbuj ponownie.',retry:'Spróbuj ponownie'},
      en:{loading:'Checking booking availability…',disabled:'Online booking is not enabled.',unavailable:'Could not verify booking. Please try again.',retry:'Try again'},
      he:{loading:'בודקים אפשרות להזמנה…',disabled:'הזמנה מקוונת אינה מופעלת.',unavailable:'לא ניתן לבדוק הזמנה. נסו שוב.',retry:'נסו שוב'},
    })[normalizeBookingLanguage(lang)];
  }
  // Protect legacy forms by exact property identity even if a cached row is stale.
  function guardLegacyBooking(hotel, form) {
    if (!form) return isPublicDisplayOnly(hotel);
    if (!isPublicDisplayOnly(hotel)) {
      if (form.dataset.publicDisplayOnly === 'true') {
        resetPublicModalBooking(form);
        delete form.dataset.publicDisplayOnly;
        form.hidden = false;
        form.querySelectorAll('[type="submit"]').forEach(button => { button.disabled = false; });
      }
      return false;
    }
    form.dataset.publicDisplayOnly = 'true';
    form.hidden = true;
    form.querySelectorAll('[type="submit"]').forEach(button => { button.disabled = true; });
    if (!modalTargets.has(form)) {
      resetPublicModalBooking(form);
      const target = document.createElement('section');
      target.dataset.hotelV2ModalBooking = '';
      target.dataset.bookingState = 'loading';
      const notice = document.createElement('p');
      notice.setAttribute('role','status');
      notice.textContent = modalCopy(getLanguage()).loading;
      target.append(notice);
      form.before(target);
      target.__ceBookingExperience=createBookingExperience(target,getLanguage());
      notice.hidden=true;
      modalTargets.set(form,{target,notice,pending:null});
    }
    return true;
  }
  function ensureModalAssets() {
    if (!modalAssets) {
      modalAssets = Promise.all([
        globalScope.HotelsV2PublicRequest114497 || import('/js/hotels-v2-public-request-114497.js?v=20270102rooms&rev=20270102rates'),
        globalScope.HotelsV2PaidBookingV1 || import('/js/hotels-v2-paid-booking-v1.js?v=20270102status'),
        document.querySelector('link[href*="hotels-v2-request.css?v=20270102sea"]') || new Promise((resolve,reject) => {
          const link=document.createElement('link');
          link.rel='stylesheet';
          link.href='/assets/css/hotels-v2-request.css?v=20270102sea';
          link.onload=resolve;
          link.onerror=()=>{link.remove();reject(new Error('Booking stylesheet unavailable'));};
          document.head.append(link);
        }),
      ]).catch(error=>{modalAssets=null;throw error;});
    }
    return modalAssets;
  }
  async function mountPublicModalBooking(hotel,form,suppliedClient) {
    if (!guardLegacyBooking(hotel,form) || !form) return false;
    const record=modalTargets.get(form);
    if(record.pending) return record.pending;
    const {target,notice}=record;
    const lang=normalizeBookingLanguage(getLanguage()), copy=modalCopy(lang);
    const isCurrent=()=>modalTargets.get(form)===record && target.isConnected;
    record.pending=(async()=>{
      let state='unavailable';
      try {
        // Render editable fields synchronously even while the client module loads.
        const supabase=suppliedClient || (await import('/js/supabaseClient.js')).supabase;
        if(!isCurrent()) return true;
        state=await mountPublicPilotBooking({hotel,target,supabase,lang,isCurrent});
      } catch (_) { /* Keep legacy submission closed on every failure. */ }
      if(!isCurrent()) return true;
      target.dataset.bookingState=state;
      notice.hidden=state==='paid'||state==='request'||!!target.querySelector('[data-hotel-v2-booking-draft]');
      if(!notice.hidden) notice.textContent=state==='disabled'?copy.disabled:copy.unavailable;
      if(state==='unavailable')target.__ceBookingExperience?.setFailure(copy.unavailable);
      if(state==='unavailable'){
        const retry=document.createElement('button');
        retry.type='button';
        retry.textContent=copy.retry;
        retry.addEventListener('click',()=>{
          if(!isCurrent()) return;
          record.pending=null;
          retry.remove();
          target.dataset.bookingState='loading';
          target.__ceBookingExperience?.setFailure(modalCopy(lang).loading);
          void mountPublicModalBooking(hotel,form,suppliedClient);
        },{once:true});
        target.append(retry);
      }
      return true;
    })();
    return record.pending;
  }

  function isFormElement(value) {
    if (!value || typeof value !== 'object') return false;
    if (typeof globalScope.HTMLFormElement === 'function') {
      return value instanceof globalScope.HTMLFormElement;
    }
    return typeof value.querySelector === 'function' && value.elements && typeof value.elements === 'object';
  }

  function getLanguage() {
    let queryLang = '';
    try {
      queryLang = String(new URLSearchParams(globalScope.location?.search || '').get('lang') || '').trim().toLowerCase();
    } catch (_) {}
    const lang = String(
      queryLang
      || globalScope.getCurrentLanguage?.()
      || globalScope.appI18n?.language
      || globalScope.document?.documentElement?.lang
      || 'pl'
    ).trim().toLowerCase();
    return lang || 'pl';
  }

  function normalizeBookingLanguage(value) {
    const raw = String(value || '').trim().toLowerCase();
    if (raw.startsWith('he')) return 'he';
    return raw.startsWith('en') ? 'en' : 'pl';
  }

  function pickUiLabel(language, labels) {
    const raw = String(language || getLanguage()).trim().toLowerCase();
    const pack = labels && typeof labels === 'object' ? labels : {};
    if (raw.startsWith('he')) return pack.he || pack.en || pack.pl || '';
    if (raw.startsWith('pl')) return pack.pl || pack.en || pack.he || '';
    return pack.en || pack.pl || pack.he || '';
  }

  function isMissingHotelAmenityHeColumn(error) {
    const code = String(error?.code || '').trim();
    const message = String(error?.message || error?.details || error?.hint || '').toLowerCase();
    return code === '42703'
      || code === 'PGRST204'
      || (message.includes('name_he') && (
        message.includes('does not exist')
        || message.includes('could not find')
        || message.includes('schema cache')
      ));
  }

  function formatMoney(value, currency) {
    const amount = Number(value || 0);
    const code = String(currency || 'EUR').trim().toUpperCase() || 'EUR';
    if (!Number.isFinite(amount)) return `0.00 ${code}`;
    return `${amount.toFixed(2)} ${code}`;
  }

  function escapeAttribute(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const HOTEL_LEAFLET_CSS_URL = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
  const HOTEL_LEAFLET_JS_URL = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
  let hotelLeafletLoadPromise = null;
  let hotelLocationMapCounter = 0;
  const hotelLocationMapState = new WeakMap();
  let hotelAmenitiesCatalog = {};
  let hotelAmenitiesLoadPromise = null;
  const HOTEL_AMENITY_FALLBACK_LABELS = {
    accessibility: { pl: 'Dostępność dla niepełnosprawnych', en: 'Wheelchair accessible' },
    air_conditioning: { pl: 'Klimatyzacja', en: 'Air conditioning' },
    airport_shuttle: { pl: 'Transfer lotniskowy', en: 'Airport shuttle' },
    babysitting: { pl: 'Opieka nad dziećmi', en: 'Babysitting' },
    balcony: { pl: 'Balkon', en: 'Balcony' },
    bar: { pl: 'Bar', en: 'Bar' },
    bbq: { pl: 'Grill', en: 'BBQ facilities' },
    beach_access: { pl: 'Dostęp do plaży', en: 'Beach access' },
    beachfront: { pl: 'Przy plaży', en: 'Beachfront' },
    breakfast: { pl: 'Śniadanie w cenie', en: 'Breakfast included' },
    buffet: { pl: 'Śniadanie bufet', en: 'Breakfast buffet' },
    car_rental: { pl: 'Wynajem aut', en: 'Car rental' },
    coffee_maker: { pl: 'Ekspres do kawy', en: 'Coffee maker' },
    coffee_shop: { pl: 'Kawiarnia', en: 'Coffee shop' },
    concierge: { pl: 'Concierge', en: 'Concierge' },
    daily_housekeeping: { pl: 'Codzienne sprzątanie', en: 'Daily housekeeping' },
    electric_bike: { pl: 'Rower elektryczny', en: 'Electric bike' },
    elevator: { pl: 'Winda', en: 'Elevator' },
    family_rooms: { pl: 'Pokoje rodzinne', en: 'Family rooms' },
    garden: { pl: 'Ogród', en: 'Garden' },
    gym: { pl: 'Siłownia', en: 'Fitness center' },
    hairdryer: { pl: 'Suszarka', en: 'Hairdryer' },
    hot_tub: { pl: 'Jacuzzi', en: 'Hot tub / Jacuzzi' },
    iron: { pl: 'Żelazko', en: 'Iron' },
    kids_club: { pl: 'Klub dziecięcy', en: 'Kids club' },
    kitchen: { pl: 'Kuchnia / Aneks', en: 'Kitchen / Kitchenette' },
    laundry: { pl: 'Pralnia', en: 'Laundry service' },
    luggage_storage: { pl: 'Przechowalnia bagażu', en: 'Luggage storage' },
    massage: { pl: 'Masaż', en: 'Massage' },
    minibar: { pl: 'Minibar', en: 'Mini-bar' },
    mountain_view: { pl: 'Widok na góry', en: 'Mountain view' },
    non_smoking: { pl: 'Dla niepalących', en: 'Non-smoking rooms' },
    parking: { pl: 'Darmowy parking', en: 'Free parking' },
    pets_allowed: { pl: 'Zwierzęta dozwolone', en: 'Pets allowed' },
    playground: { pl: 'Plac zabaw', en: 'Playground' },
    pool: { pl: 'Basen', en: 'Swimming pool' },
    private_bathroom: { pl: 'Prywatna łazienka', en: 'Private bathroom' },
    reception_24h: { pl: 'Recepcja 24h', en: '24h reception' },
    restaurant: { pl: 'Restauracja', en: 'Restaurant' },
    room_service: { pl: 'Obsługa pokoju', en: 'Room service' },
    safe: { pl: 'Sejf', en: 'In-room safe' },
    sauna: { pl: 'Sauna', en: 'Sauna' },
    sea_view: { pl: 'Widok na morze', en: 'Sea view' },
    spa: { pl: 'Spa', en: 'Spa' },
    tennis: { pl: 'Kort tenisowy', en: 'Tennis court' },
    terrace: { pl: 'Taras', en: 'Terrace' },
    tv: { pl: 'Telewizor', en: 'Flat-screen TV' },
    wifi: { pl: 'Darmowe WiFi', en: 'Free WiFi' },
  };

  function dedupeUrls(list) {
    const out = [];
    const seen = new Set();
    (Array.isArray(list) ? list : []).forEach((entry) => {
      const url = String(entry || '').trim();
      if (!url || seen.has(url)) return;
      seen.add(url);
      out.push(url);
    });
    return out;
  }

  function getRoomGalleryUrls(roomType) {
    if (!roomType || typeof roomType !== 'object') return [];
    return dedupeUrls([
      roomType.cover_image_url,
      ...(Array.isArray(roomType.gallery_photos) ? roomType.gallery_photos : []),
      ...(Array.isArray(roomType.photos) ? roomType.photos : []),
    ]);
  }

  function localizeText(value, language) {
    const api = getPricingApi();
    if (api?.getLocalizedTextMapValue) {
      return api.getLocalizedTextMapValue(value, language || getLanguage(), 'en');
    }
    if (typeof value === 'string') return value;
    if (value && typeof value === 'object') {
      return value[language] || value.en || value.pl || Object.values(value)[0] || '';
    }
    return '';
  }

  function humanizeAmenityCode(code) {
    return String(code || '')
      .trim()
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/\b\w/g, (match) => match.toUpperCase());
  }

  async function ensureAmenitiesCatalog() {
    if (hotelAmenitiesCatalog && Object.keys(hotelAmenitiesCatalog).length) {
      return hotelAmenitiesCatalog;
    }
    if (hotelAmenitiesLoadPromise) {
      return hotelAmenitiesLoadPromise;
    }

    hotelAmenitiesLoadPromise = (async () => {
      try {
        const module = await import('/js/supabaseClient.js');
        const supabase = module?.supabase;
        if (!supabase) {
          return hotelAmenitiesCatalog;
        }
        let { data, error } = await supabase
          .from('hotel_amenities')
          .select('code, icon, name_en, name_pl, name_he, is_popular')
          .eq('is_active', true);

        if (error && isMissingHotelAmenityHeColumn(error)) {
          ({ data, error } = await supabase
            .from('hotel_amenities')
            .select('code, icon, name_en, name_pl, is_popular')
            .eq('is_active', true));
        }
        if (error) throw error;

        hotelAmenitiesCatalog = {};
        (Array.isArray(data) ? data : []).forEach((item) => {
          const code = String(item?.code || '').trim();
          if (!code) return;
          hotelAmenitiesCatalog[code] = item;
        });
      } catch (error) {
        console.warn('Failed to load hotel amenities catalog:', error);
      } finally {
        hotelAmenitiesLoadPromise = null;
      }
      return hotelAmenitiesCatalog;
    })();

    return hotelAmenitiesLoadPromise;
  }

  function getAmenityViewModel(code, language, catalog) {
    const normalizedCode = String(code || '').trim();
    if (!normalizedCode) return null;
    const item = catalog && typeof catalog === 'object'
      ? catalog[normalizedCode]
      : null;
    const fallbackLabel = HOTEL_AMENITY_FALLBACK_LABELS[normalizedCode] || null;
    const icon = String(item?.icon || '•').trim() || '•';
    const normalizedLanguage = normalizeBookingLanguage(language);
    const name = String(
      normalizedLanguage === 'he'
        ? (item?.name_he || item?.name_en || fallbackLabel?.en || item?.name_pl || fallbackLabel?.pl || humanizeAmenityCode(normalizedCode))
        : normalizedLanguage === 'en'
        ? (item?.name_en || fallbackLabel?.en || item?.name_pl || fallbackLabel?.pl || humanizeAmenityCode(normalizedCode))
        : (item?.name_pl || fallbackLabel?.pl || item?.name_en || fallbackLabel?.en || humanizeAmenityCode(normalizedCode))
    ).trim();
    return {
      code: normalizedCode,
      icon,
      name: name || humanizeAmenityCode(normalizedCode),
      isPopular: Boolean(item?.is_popular),
    };
  }

  function renderAmenitiesChips(container, hotel, options) {
    const target = container instanceof Element ? container : null;
    if (!target) return false;

    const language = String(options?.language || getLanguage()).toLowerCase();
    const limit = Number(options?.limit);
    const preserveOrder = options?.preserveOrder !== false;
    target.classList.remove('ce-stay-compact');
    if(target.nextElementSibling?.classList.contains('ce-stay-expand'))target.nextElementSibling.remove();
    const catalog = options?.catalog && typeof options.catalog === 'object'
      ? options.catalog
      : hotelAmenitiesCatalog;
    const amenities = Array.from(new Set(
      (Array.isArray(hotel?.amenities) ? hotel.amenities : [])
        .map((code) => String(code || '').trim())
        .filter(Boolean)
    ));

    if (!amenities.length) {
      target.hidden = true;
      target.innerHTML = '';
      return false;
    }

    let items = amenities
      .map((code) => getAmenityViewModel(code, language, catalog))
      .filter(Boolean);

    if (!preserveOrder) {
      items = items.slice().sort((a, b) => {
        if (a.isPopular !== b.isPopular) return a.isPopular ? -1 : 1;
        return a.name.localeCompare(b.name, language);
      });
    }

    if (Number.isFinite(limit) && limit > 0) {
      items = items.slice(0, limit);
    }

    if (!items.length) {
      target.hidden = true;
      target.innerHTML = '';
      return false;
    }

    target.hidden = false;
    if (!target.classList.contains('hotel-amenities-chips')) {
      target.classList.add('hotel-amenities-chips');
    }
    target.innerHTML = items.map((item) => `
      <span class="amenity-chip" data-amenity-code="${escapeAttribute(item.code)}">
        <span aria-hidden="true">${escapeHtml(item.icon)}</span>
        <span>${escapeHtml(item.name)}</span>
      </span>
    `).join('');
    if(items.length>6&&['hotelAmenitiesChips','hotelPageAmenitiesSummary'].includes(target.id)&&isPublicDisplayOnly(hotel)){
      const copy=stayCopy[normalizeBookingLanguage(language)];
      stayDisclosure(target,copy.all+' ('+items.length+')',copy.less);
    }
    return true;
  }

  function getChargeTypeLabel(chargeType, language) {
    const lang = String(language || getLanguage()).toLowerCase();
    const map = {
      per_stay: lang.startsWith('he') ? 'לשהייה' : lang.startsWith('en') ? 'per stay' : 'za pobyt',
      per_night: lang.startsWith('he') ? 'ללילה' : lang.startsWith('en') ? 'per night' : 'za noc',
      per_person_per_stay: lang.startsWith('he') ? 'לאדם / לשהייה' : lang.startsWith('en') ? 'per person / stay' : 'za osobę / pobyt',
      per_person_per_night: lang.startsWith('he') ? 'לאדם / ללילה' : lang.startsWith('en') ? 'per person / night' : 'za osobę / noc',
    };
    return map[String(chargeType || 'per_stay').trim()] || map.per_stay;
  }

  function getBookingSettings(hotel) {
    const api = getPricingApi();
    return api?.normalizeHotelBookingSettings
      ? api.normalizeHotelBookingSettings(hotel && hotel.booking_settings)
      : {
        check_in_from: '',
        check_out_until: '',
        cancellation_policy: {},
        stay_info: {},
      };
  }

  function getPricingExtras(hotel) {
    const api = getPricingApi();
    return api?.normalizeHotelPricingExtras
      ? api.normalizeHotelPricingExtras(hotel && hotel.pricing_extras)
      : { currency: 'EUR', items: [] };
  }

  function getLocation(hotel) {
    const api = getPricingApi();
    return api?.normalizeHotelLocation
      ? api.normalizeHotelLocation(hotel)
      : {
        address_line: '',
        district: '',
        postal_code: '',
        city: String(hotel?.city || '').trim(),
        country: 'Cyprus',
        latitude: null,
        longitude: null,
        google_maps_url: '',
        google_place_id: '',
        summary: String(hotel?.city || '').trim(),
      };
  }

  function buildHotelMapsHref(location) {
    const direct = String(location?.google_maps_url || '').trim();
    if (direct) return direct;
    const latitude = Number(location?.latitude);
    const longitude = Number(location?.longitude);
    if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
      return `https://www.google.com/maps?q=${encodeURIComponent(`${latitude},${longitude}`)}`;
    }
    const summary = String(location?.summary || '').trim();
    if (summary) {
      return `https://www.google.com/maps?q=${encodeURIComponent(summary)}`;
    }
    return '';
  }

  function buildHotelAddressSummary(location) {
    const parts = [
      location?.address_line,
      location?.district,
      location?.postal_code,
      location?.city,
      location?.country,
    ].map((value) => String(value || '').trim()).filter(Boolean);
    if (parts.length) {
      return parts.join(', ');
    }
    return String(location?.summary || '').trim();
  }

  function ensureHotelLeafletStylesheet() {
    const doc = globalScope.document;
    if (!doc) return;
    if (doc.querySelector(`link[data-ce-hotel-leaflet-css="1"]`) || doc.querySelector(`link[href*="leaflet@1.9.4/dist/leaflet.css"]`)) {
      return;
    }
    const link = doc.createElement('link');
    link.rel = 'stylesheet';
    link.href = HOTEL_LEAFLET_CSS_URL;
    link.crossOrigin = '';
    link.setAttribute('data-ce-hotel-leaflet-css', '1');
    doc.head?.appendChild(link);
  }

  function loadLeafletLibrary() {
    if (globalScope.L && typeof globalScope.L.map === 'function') {
      return Promise.resolve(globalScope.L);
    }
    if (hotelLeafletLoadPromise) {
      return hotelLeafletLoadPromise;
    }

    const doc = globalScope.document;
    if (!doc) {
      return Promise.reject(new Error('Document unavailable'));
    }

    ensureHotelLeafletStylesheet();

    hotelLeafletLoadPromise = new Promise((resolve, reject) => {
      if (globalScope.L && typeof globalScope.L.map === 'function') {
        resolve(globalScope.L);
        return;
      }

      const onReady = () => {
        if (globalScope.L && typeof globalScope.L.map === 'function') {
          resolve(globalScope.L);
          return true;
        }
        return false;
      };
      if (onReady()) return;

      const existingScript = doc.querySelector('script[data-ce-hotel-leaflet-js="1"], script[src*="leaflet@1.9.4/dist/leaflet.js"]');
      if (existingScript) {
        existingScript.addEventListener('load', () => {
          if (!onReady()) reject(new Error('Leaflet failed to initialize'));
        }, { once: true });
        existingScript.addEventListener('error', () => reject(new Error('Leaflet failed to load')), { once: true });
        return;
      }

      const script = doc.createElement('script');
      script.src = HOTEL_LEAFLET_JS_URL;
      script.crossOrigin = '';
      script.defer = true;
      script.setAttribute('data-ce-hotel-leaflet-js', '1');
      script.addEventListener('load', () => {
        if (!onReady()) reject(new Error('Leaflet failed to initialize'));
      }, { once: true });
      script.addEventListener('error', () => reject(new Error('Leaflet failed to load')), { once: true });
      doc.head?.appendChild(script);
    }).catch((error) => {
      hotelLeafletLoadPromise = null;
      throw error;
    });

    return hotelLeafletLoadPromise;
  }

  function destroyLocationSummaryMap(container) {
    const target = container instanceof Element ? container : null;
    if (!target) return;
    const existing = hotelLocationMapState.get(target);
    if (existing?.map && typeof existing.map.remove === 'function') {
      try {
        existing.map.remove();
      } catch (_) {}
    }
    hotelLocationMapState.delete(target);
  }

  function scheduleLocationSummaryMapResize(map) {
    if (!map || typeof map.invalidateSize !== 'function') return;
    [0, 120, 320, 640].forEach((delay) => {
      globalScope.setTimeout(() => {
        try {
          map.invalidateSize(false);
        } catch (_) {}
      }, delay);
    });
  }

  function createLocationSummaryMap(target, hotel, location, signature, mapDomId) {
    const latitude = Number(location?.latitude);
    const longitude = Number(location?.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;

    loadLeafletLibrary()
      .then((L) => {
        const state = hotelLocationMapState.get(target);
        if (!state || state.signature !== signature) return;
        const mapNode = target.querySelector(`[data-hotel-location-map-id="${mapDomId}"]`);
        if (!(mapNode instanceof Element)) return;
        if (state.map) {
          scheduleLocationSummaryMapResize(state.map);
          return;
        }

        const map = L.map(mapNode, {
          zoomControl: false,
          attributionControl: false,
          scrollWheelZoom: false,
          dragging: true,
          doubleClickZoom: true,
          boxZoom: false,
          keyboard: false,
          tap: true,
        }).setView([latitude, longitude], 15);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap contributors',
          maxZoom: 19,
        }).addTo(map);

        const markerIcon = L.divIcon({
          className: 'ce-hotel-location-pin',
          html: '<span class="ce-hotel-location-pin__emoji" aria-hidden="true">🏨</span>',
          iconSize: [28, 28],
          iconAnchor: [14, 14],
          popupAnchor: [0, -14],
        });

        const marker = L.marker([latitude, longitude], { icon: markerIcon }).addTo(map);
        const title = localizeText(hotel?.title, getLanguage()) || hotel?.slug || 'Hotel';
        const address = buildHotelAddressSummary(location);
        marker.bindTooltip(
          `${escapeHtml(title)}${address ? `<br><span>${escapeHtml(address)}</span>` : ''}`,
          { direction: 'top', offset: [0, -10], opacity: 0.92 }
        );

        hotelLocationMapState.set(target, {
          signature,
          map,
          mapDomId,
        });
        scheduleLocationSummaryMapResize(map);
      })
      .catch((error) => {
        console.warn('Hotel location map failed to load:', error);
      });
  }

  function getSelectedExtraIds(form, inputName) {
    if (!isFormElement(form)) return [];
    const name = String(inputName || 'hotel_extra_ids').trim() || 'hotel_extra_ids';
    return Array.from(form.querySelectorAll(`input[name="${name}"]:checked`))
      .map((input) => String(input.value || '').trim())
      .filter(Boolean);
  }

  function getSelectedRoomTypeId(form, inputName) {
    if (!isFormElement(form)) return '';
    const name = String(inputName || 'hotel_room_type_id').trim() || 'hotel_room_type_id';
    const field = form.querySelector(`[name="${name}"]`);
    return String(field?.value || '').trim();
  }

  function getSelectedRatePlanId(form, inputName) {
    if (!isFormElement(form)) return '';
    const name = String(inputName || 'hotel_rate_plan_id').trim() || 'hotel_rate_plan_id';
    const field = form.querySelector(`[name="${name}"]`);
    return String(field?.value || '').trim();
  }

  function getRoomSelection(hotel, options) {
    const api = getPricingApi();
    const safeOptions = options && typeof options === 'object' ? options : {};
    const form = isFormElement(safeOptions.form) ? safeOptions.form : null;
    const roomInputName = String(safeOptions.roomInputName || 'hotel_room_type_id').trim() || 'hotel_room_type_id';
    const ratePlanInputName = String(safeOptions.ratePlanInputName || 'hotel_rate_plan_id').trim() || 'hotel_rate_plan_id';
    const selectedRoomTypeId = String(
      safeOptions.selectedRoomTypeId != null
        ? safeOptions.selectedRoomTypeId
        : getSelectedRoomTypeId(form, roomInputName)
    ).trim();
    const selectedRatePlanId = String(
      safeOptions.selectedRatePlanId != null
        ? safeOptions.selectedRatePlanId
        : getSelectedRatePlanId(form, ratePlanInputName)
    ).trim();

    if (api?.resolveHotelRoomSelection) {
      return api.resolveHotelRoomSelection(hotel, { selectedRoomTypeId, selectedRatePlanId });
    }

    return {
      roomTypes: [],
      roomType: null,
      ratePlans: [],
      ratePlan: null,
      pricingSource: hotel,
      selectedRoomTypeId: '',
      selectedRatePlanId: '',
    };
  }

  function getRoomCapacity(hotel, options) {
    const roomAwareCapacity = globalScope.HotelsV2SevenArchesPublicPricing?.getGuestCapacity?.(hotel);
    if (Number.isInteger(roomAwareCapacity) && roomAwareCapacity > 0) return roomAwareCapacity;
    const api = getPricingApi();
    const selection = getRoomSelection(hotel, options);
    if (api?.getHotelRoomCapacity) {
      return api.getHotelRoomCapacity(hotel, {
        selectedRoomTypeId: selection.selectedRoomTypeId,
        selectedRatePlanId: selection.selectedRatePlanId,
      });
    }
    const max = Number(hotel?.max_persons || 0);
    return Number.isFinite(max) && max > 0 ? max : null;
  }

  function getDefaultNonRefundableText(language) {
    return pickUiLabel(language, {
      pl: 'Bezzwrotna, jeśli do potwierdzenia rezerwacji będzie wymagana przedpłata lub depozyt.',
      en: 'Non-refundable if a deposit or prepayment is required to confirm this booking.',
      he: 'ללא החזר אם נדרשת מקדמה או תשלום מראש לאישור ההזמנה.',
    });
  }

  function getSelectionSummary(hotel, options) {
    const language = options?.language || getLanguage();
    const selection = getRoomSelection(hotel, options);
    const settings = getBookingSettings(hotel);
    const roomTypeName = selection.roomType ? localizeText(selection.roomType.name, language) : '';
    const roomSummary = selection.roomType ? localizeText(selection.roomType.summary, language) : '';
    const ratePlanName = selection.ratePlan ? localizeText(selection.ratePlan.name, language) : '';
    const ratePlanSummary = selection.ratePlan ? localizeText(selection.ratePlan.summary, language) : '';
    const depositNote = selection.ratePlan ? localizeText(selection.ratePlan.deposit_note, language) : '';
    const ratePlanCancellationText = selection.ratePlan ? localizeText(selection.ratePlan.cancellation_policy, language) : '';
    const cancellationText = selection.ratePlan?.non_refundable_before_deposit
      ? (ratePlanCancellationText || getDefaultNonRefundableText(language))
      : (ratePlanCancellationText || localizeText(settings.cancellation_policy, language));
    const roomGalleryUrls = getRoomGalleryUrls(selection.roomType);
    return {
      selection,
      roomTypeName,
      roomSummary,
      ratePlanName,
      ratePlanSummary,
      depositNote,
      cancellationText,
      roomGalleryUrls,
      roomInventoryUnits: selection.roomType?.inventory_units || null,
    };
  }

  function syncGuestCapacityInputs(form, hotel, options) {
    if (!isFormElement(form)) return null;
    const maxPersons = getRoomCapacity(hotel, { ...options, form });
    const adultsField = form.querySelector('[name="adults"]');
    const childrenField = form.querySelector('[name="children"]');
    if (maxPersons) {
      adultsField?.setAttribute('max', String(maxPersons));
      childrenField?.setAttribute('max', String(Math.max(0, maxPersons - 1)));
    } else {
      adultsField?.removeAttribute('max');
      childrenField?.removeAttribute('max');
    }
    return maxPersons;
  }

  function calculateQuoteFromForm(hotel, form, options) {
    const fd = isFormElement(form) ? new FormData(form) : null;
    const roomInputName = String(options?.roomInputName || 'hotel_room_type_id').trim() || 'hotel_room_type_id';
    const ratePlanInputName = String(options?.ratePlanInputName || 'hotel_rate_plan_id').trim() || 'hotel_rate_plan_id';
    const ctx = {
      arrivalDate: fd ? String(fd.get('arrival_date') || '') : String(options?.arrivalDate || ''),
      departureDate: fd ? String(fd.get('departure_date') || '') : String(options?.departureDate || ''),
      adults: fd ? Number(fd.get('adults') || 1) : Number(options?.adults || 1),
      children: fd ? Number(fd.get('children') || 0) : Number(options?.children || 0),
      nights: Number(options?.nights || 1),
      selectedExtraIds: fd ? getSelectedExtraIds(form, options?.inputName) : (options?.selectedExtraIds || []),
      selectedRoomTypeId: fd ? getSelectedRoomTypeId(form, roomInputName) : String(options?.selectedRoomTypeId || '').trim(),
      selectedRatePlanId: fd ? getSelectedRatePlanId(form, ratePlanInputName) : String(options?.selectedRatePlanId || '').trim(),
    };
    const api = getPricingApi();
    if (!api?.calculateHotelQuote) {
      return {
        roomPricing: api?.calculateHotelPrice
          ? api.calculateHotelPrice(hotel, ctx.adults + ctx.children, ctx.nights, ctx)
          : { total: 0 },
        roomTotal: 0,
        extrasTotal: 0,
        mandatoryFeesTotal: 0,
        optionalExtrasTotal: 0,
        total: 0,
        baseTotal: 0,
        selectedExtraIds: ctx.selectedExtraIds,
        appliedExtras: [],
      };
    }
    return api.calculateHotelQuote(hotel, {
      arrivalDate: ctx.arrivalDate,
      departureDate: ctx.departureDate,
      adults: ctx.adults,
      children: ctx.children,
      persons: ctx.adults + ctx.children,
      nights: ctx.nights,
      selectedExtraIds: ctx.selectedExtraIds,
      selectedRoomTypeId: ctx.selectedRoomTypeId,
      selectedRatePlanId: ctx.selectedRatePlanId,
    });
  }

  function renderLocationSummary(container, hotel, options) {
    const target = container instanceof Element ? container : null;
    if (!target) return false;
    const language = options?.language || getLanguage();
    const location = getLocation(hotel);
    const hasCoords = Number.isFinite(location.latitude) && Number.isFinite(location.longitude);
    const mapsUrl = buildHotelMapsHref(location);
    const addressSummary = buildHotelAddressSummary(location);
    if (!addressSummary && !mapsUrl && !hasCoords) {
      destroyLocationSummaryMap(target);
      target.hidden = true;
      target.innerHTML = '';
      return false;
    }

    const title = pickUiLabel(language, { pl: 'Lokalizacja', en: 'Location', he: 'מיקום' });
    const addressLabel = pickUiLabel(language, { pl: 'Adres', en: 'Address', he: 'כתובת' });
    const mapLabel = 'Google Maps';
    const mapFallback = pickUiLabel(language, {
      pl: 'Podgląd mapy pojawi się po uzupełnieniu współrzędnych hotelu.',
      en: 'Map preview appears after the hotel coordinates are added.',
      he: 'תצוגת המפה תופיע לאחר הוספת קואורדינטות המלון.',
    });
    const signature = [
      String(hotel?.id || hotel?.slug || ''),
      language,
      addressSummary,
      String(location.latitude ?? ''),
      String(location.longitude ?? ''),
      mapsUrl,
    ].join('|');

    const existing = hotelLocationMapState.get(target);
    if (existing?.signature === signature && target.innerHTML.trim()) {
      target.hidden = false;
      if (existing.map) {
        scheduleLocationSummaryMapResize(existing.map);
      }
      return true;
    }

    destroyLocationSummaryMap(target);
    const mapDomId = hasCoords ? `ce-hotel-location-map-${++hotelLocationMapCounter}` : '';

    target.hidden = false;
    target.innerHTML = `
      <div class="hotel-location-card">
        <div class="hotel-location-card__copy">
          <strong class="hotel-location-card__eyebrow">${escapeHtml(title)}</strong>
          ${addressSummary ? `
            <div class="hotel-location-card__address-block">
              <span class="hotel-location-card__address-label">${escapeHtml(addressLabel)}</span>
              <span class="hotel-location-card__address-value">${escapeHtml(addressSummary)}</span>
            </div>
          ` : ''}
        </div>
        <div class="hotel-location-card__map-shell">
          ${hasCoords ? `
            <div
              class="hotel-location-card__map"
              id="${mapDomId}"
              data-hotel-location-map
              data-hotel-location-map-id="${mapDomId}"
              aria-label="${escapeAttribute(addressSummary || title)}"
            ></div>
          ` : `
            <div class="hotel-location-card__map hotel-location-card__map--placeholder">
              <span>${escapeHtml(mapFallback)}</span>
            </div>
          `}
          ${mapsUrl ? `
            <a
              class="hotel-location-card__map-cta"
              href="${escapeAttribute(mapsUrl)}"
              target="_blank"
              rel="noopener"
            >
              ${escapeHtml(mapLabel)} ↗
            </a>
          ` : ''}
        </div>
      </div>
    `;
    hotelLocationMapState.set(target, { signature, map: null, mapDomId });
    if (hasCoords) {
      createLocationSummaryMap(target, hotel, location, signature, mapDomId);
    }
    return true;
  }

  function refreshLocationSummaryMap(container) {
    const target = container instanceof Element ? container : null;
    if (!target) return false;
    const state = hotelLocationMapState.get(target);
    if (state?.map) {
      scheduleLocationSummaryMapResize(state.map);
      return true;
    }
    return false;
  }

  function renderRoomTypeOptions(container, hotel, options) {
    const target = container instanceof Element ? container : null;
    if (!target) return false;
    const language = options?.language || getLanguage();
    const form = isFormElement(options?.form) ? options.form : target.closest('form');
    const roomInputName = String(options?.roomInputName || 'hotel_room_type_id').trim() || 'hotel_room_type_id';
    const ratePlanInputName = String(options?.ratePlanInputName || 'hotel_rate_plan_id').trim() || 'hotel_rate_plan_id';
    const api = getPricingApi();
    const summary = getSelectionSummary(hotel, {
      ...options,
      form,
      roomInputName,
      ratePlanInputName,
      language,
    });
    const roomTypes = Array.isArray(summary.selection.roomTypes) ? summary.selection.roomTypes : [];
    const roomType = summary.selection.roomType || null;
    const ratePlans = Array.isArray(summary.selection.ratePlans) ? summary.selection.ratePlans : [];
    const ratePlan = summary.selection.ratePlan || null;
    const roomAwareBridge = typeof window !== 'undefined' ? window.HotelsV2SevenArchesPublicPricing : null;
    const exactRoomRequired = Boolean(roomAwareBridge?.isSevenArches?.(hotel));
    const explicitRoomTypeId = String(
      options?.selectedRoomTypeId != null
        ? options.selectedRoomTypeId
        : getSelectedRoomTypeId(form, roomInputName),
    ).trim();
    if (!roomTypes.length || !roomType) {
      target.hidden = true;
      target.innerHTML = '';
      return false;
    }

    const title = pickUiLabel(language, { pl: 'Pokój i plan cenowy', en: 'Room & rate plan', he: 'חדר ותוכנית מחיר' });
    const roomLabel = pickUiLabel(language, { pl: 'Typ pokoju', en: 'Room type', he: 'סוג חדר' });
    const planLabel = pickUiLabel(language, { pl: 'Plan cenowy', en: 'Rate plan', he: 'תוכנית מחיר' });
    const guestsLabel = pickUiLabel(language, { pl: 'Do', en: 'Up to', he: 'עד' });
    const guestsSuffix = pickUiLabel(language, { pl: 'osób', en: 'guests', he: 'אורחים' });
    const roomSummaryLabel = pickUiLabel(language, { pl: 'Szczegóły pokoju', en: 'Room details', he: 'פרטי החדר' });
    const planSummaryLabel = pickUiLabel(language, { pl: 'Szczegóły planu', en: 'Plan details', he: 'פרטי התוכנית' });
    const pricePreviewLabel = pickUiLabel(language, { pl: 'Plan od', en: 'Selected plan from', he: 'התוכנית החל מ-' });
    const galleryLabel = pickUiLabel(language, { pl: 'Galeria pokoju', en: 'Room gallery', he: 'גלריית החדר' });
    const previewPrice = api?.getHotelMinPricePerNight
      ? api.getHotelMinPricePerNight(hotel, {
        preferredPersons: Math.min(Number(roomType.max_persons || 2) || 2, 2),
        selectedRoomTypeId: roomType.id,
        selectedRatePlanId: ratePlan?.id || '',
      })
      : null;
    const roomGalleryUrls = Array.isArray(summary.roomGalleryUrls) ? summary.roomGalleryUrls : [];
    const initialGalleryImage = roomGalleryUrls[0] || '';

    target.hidden = false;
    target.innerHTML = `
      <div style="display:grid; gap:12px; margin:0 0 16px; padding:14px 16px; border:1px solid rgba(148,163,184,.24); border-radius:14px; background:rgba(248,250,252,.95);">
        <strong style="font-size:12px; letter-spacing:.04em; text-transform:uppercase; color:#475569;">${title}</strong>
        <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:12px;">
          <label style="display:grid; gap:6px; font-size:13px; color:#334155;">
            <span>${roomLabel}</span>
            <select name="${roomInputName}" style="padding:12px; border-radius:12px; border:1px solid rgba(148,163,184,.35); background:#fff; color:#0f172a;">
              ${exactRoomRequired ? `<option value="" ${explicitRoomTypeId ? '' : 'selected'}>${pickUiLabel(language, { pl: 'Wybierz dokładny apartament', en: 'Choose an exact apartment', he: 'בחרו דירה מדויקת' })}</option>` : ''}
              ${roomTypes.map((entry) => {
                const label = localizeText(entry.name, language) || entry.id;
                const cap = entry.max_persons ? ` · ${guestsLabel} ${entry.max_persons} ${guestsSuffix}` : '';
                return `<option value="${entry.id}" ${entry.id === (exactRoomRequired ? explicitRoomTypeId : roomType.id) ? 'selected' : ''}>${label}${cap}</option>`;
              }).join('')}
            </select>
          </label>
          ${ratePlans.length ? `
          <label style="display:grid; gap:6px; font-size:13px; color:#334155;">
            <span>${planLabel}</span>
            <select name="${ratePlanInputName}" style="padding:12px; border-radius:12px; border:1px solid rgba(148,163,184,.35); background:#fff; color:#0f172a;">
              ${ratePlans.map((entry) => {
                const label = localizeText(entry.name, language) || entry.id;
                return `<option value="${entry.id}" ${entry.id === ratePlan?.id ? 'selected' : ''}>${label}</option>`;
              }).join('')}
            </select>
          </label>
          ` : ''}
        </div>
        <div style="display:grid; gap:8px;">
          ${summary.roomTypeName ? `
          <div style="display:grid; gap:4px;">
            <strong style="font-size:12px; color:#475569;">${roomSummaryLabel}</strong>
            <span style="font-size:14px; color:#0f172a;">${summary.roomTypeName}${roomType.max_persons ? ` · ${guestsLabel} ${roomType.max_persons} ${guestsSuffix}` : ''}</span>
            ${summary.roomSummary ? `<span style="font-size:13px; color:#475569;">${summary.roomSummary}</span>` : ''}
          </div>
          ` : ''}
          ${summary.ratePlanName ? `
          <div style="display:grid; gap:4px;">
            <strong style="font-size:12px; color:#475569;">${planSummaryLabel}</strong>
            <span style="font-size:14px; color:#0f172a;">${summary.ratePlanName}</span>
            ${summary.ratePlanSummary ? `<span style="font-size:13px; color:#475569;">${summary.ratePlanSummary}</span>` : ''}
            ${summary.selection.ratePlan?.non_refundable_before_deposit ? `<span style="display:inline-flex; width:max-content; padding:6px 10px; border-radius:999px; background:#fee2e2; color:#991b1b; font-size:12px; font-weight:700;">${pickUiLabel(language, { pl: 'Bezzwrotna przed wpłatą / depozytem', en: 'Non-refundable before deposit', he: 'ללא החזר לפני מקדמה' })}</span>` : ''}
            ${summary.depositNote ? `<span style="font-size:12px; color:#64748b;">${summary.depositNote}</span>` : ''}
          </div>
          ` : ''}
          ${Number.isFinite(previewPrice) ? `<span style="font-size:13px; color:#0f172a; font-weight:600;">${pricePreviewLabel}: ${formatMoney(previewPrice, 'EUR')}</span>` : ''}
          ${roomGalleryUrls.length ? `
          <div style="display:grid; gap:10px; margin-top:6px;">
            <strong style="font-size:12px; color:#475569;">${galleryLabel}</strong>
            <img
              src="${escapeAttribute(initialGalleryImage)}"
              alt="${escapeAttribute(summary.roomTypeName || galleryLabel)}"
              data-room-gallery-main
              style="width:100%; max-width:420px; aspect-ratio:16/10; object-fit:cover; border-radius:14px; border:1px solid rgba(148,163,184,.24); background:#fff;"
            />
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              ${roomGalleryUrls.map((url, index) => `
                <button
                  type="button"
                  data-room-gallery-thumb
                  data-room-gallery-src="${escapeAttribute(url)}"
                  style="padding:0; border:${index === 0 ? '2px solid #2563eb' : '1px solid rgba(148,163,184,.28)'}; background:#fff; border-radius:10px; overflow:hidden; cursor:pointer;"
                >
                  <img
                    src="${escapeAttribute(url)}"
                    alt="${escapeAttribute(`${summary.roomTypeName || galleryLabel} ${index + 1}`)}"
                    style="width:72px; height:72px; object-fit:cover; display:block;"
                  />
                </button>
              `).join('')}
            </div>
          </div>
          ` : ''}
        </div>
      </div>
    `;

    const roomSelect = target.querySelector(`select[name="${roomInputName}"]`);
    const ratePlanSelect = target.querySelector(`select[name="${ratePlanInputName}"]`);
    const galleryMain = target.querySelector('[data-room-gallery-main]');
    const galleryThumbs = Array.from(target.querySelectorAll('[data-room-gallery-thumb]'));

    galleryThumbs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const src = String(btn.getAttribute('data-room-gallery-src') || '').trim();
        if (!src || !(galleryMain instanceof HTMLImageElement)) return;
        galleryMain.src = src;
        galleryThumbs.forEach((thumb) => {
          thumb.style.border = thumb === btn
            ? '2px solid #2563eb'
            : '1px solid rgba(148,163,184,.28)';
        });
      });
    });

    roomSelect?.addEventListener('change', () => {
      renderRoomTypeOptions(target, hotel, {
        ...options,
        form,
        roomInputName,
        ratePlanInputName,
        selectedRoomTypeId: roomSelect.value,
        selectedRatePlanId: '',
      });
      syncGuestCapacityInputs(form, hotel, {
        roomInputName,
        ratePlanInputName,
        selectedRoomTypeId: roomSelect.value,
      });
      if (typeof options?.onChange === 'function') {
        options.onChange();
      }
    });
    ratePlanSelect?.addEventListener('change', () => {
      syncGuestCapacityInputs(form, hotel, {
        roomInputName,
        ratePlanInputName,
        selectedRoomTypeId: roomSelect?.value || roomType.id,
        selectedRatePlanId: ratePlanSelect.value,
      });
      if (typeof options?.onChange === 'function') {
        options.onChange();
      }
    });

    syncGuestCapacityInputs(form, hotel, {
      roomInputName,
      ratePlanInputName,
      selectedRoomTypeId: roomType.id,
      selectedRatePlanId: ratePlan?.id || '',
    });
    return true;
  }

  function renderPolicySummary(container, hotel, options) {
    const target = container instanceof Element ? container : null;
    if (!target) return false;
    const language = options?.language || getLanguage();
    const settings = getBookingSettings(hotel);
    const selection = getSelectionSummary(hotel, options);
    const rows = [];
    if (settings.check_in_from) {
      rows.push({
        label: pickUiLabel(language, { pl: 'Check-in od', en: 'Check-in from', he: 'צ׳ק-אין החל מ-' }),
        value: settings.check_in_from,
      });
    }
    if (settings.check_out_until) {
      rows.push({
        label: pickUiLabel(language, { pl: 'Check-out do', en: 'Check-out until', he: 'צ׳ק-אאוט עד' }),
        value: settings.check_out_until,
      });
    }
    if (selection.cancellationText) {
      rows.push({
        label: pickUiLabel(language, { pl: 'Anulacja', en: 'Cancellation', he: 'ביטול' }),
        value: selection.cancellationText,
      });
    }
    if (selection.depositNote) {
      rows.push({
        label: pickUiLabel(language, { pl: 'Zasada przedpłaty', en: 'Deposit rule', he: 'כלל מקדמה' }),
        value: selection.depositNote,
      });
    }
    const stayInfoText = localizeText(settings.stay_info, language);
    if (stayInfoText) {
      rows.push({
        label: pickUiLabel(language, { pl: 'Informacje o pobycie', en: 'Stay info', he: 'מידע על השהייה' }),
        value: stayInfoText,
      });
    }
    if (!rows.length) {
      target.hidden = true;
      target.innerHTML = '';
      return false;
    }
    target.hidden = false;
    target.innerHTML = `
      <div style="display:grid; gap:10px; padding:14px 16px; border:1px solid rgba(148,163,184,.24); border-radius:14px; background:rgba(241,245,249,.75); margin:0 0 16px;">
        ${rows.map((row) => `
          <div style="display:grid; gap:4px;">
            <strong style="font-size:12px; letter-spacing:.04em; text-transform:uppercase; color:#475569;">${row.label}</strong>
            <span style="font-size:14px; color:#0f172a;">${row.value}</span>
          </div>
        `).join('')}
      </div>
    `;
    return true;
  }

  function renderExtraOptions(container, hotel, options) {
    const target = container instanceof Element ? container : null;
    if (!target) return false;
    const language = options?.language || getLanguage();
    const inputName = String(options?.inputName || 'hotel_extra_ids').trim() || 'hotel_extra_ids';
    const selected = new Set(Array.isArray(options?.selectedExtraIds) ? options.selectedExtraIds : []);
    const extras = getPricingExtras(hotel);
    const mandatory = extras.items.filter((item) => item.is_mandatory);
    const optional = extras.items.filter((item) => !item.is_mandatory);
    if (!mandatory.length && !optional.length) {
      target.hidden = true;
      target.innerHTML = '';
      return false;
    }

    const titleIncluded = pickUiLabel(language, { pl: 'Wliczone do wyceny', en: 'Included in quote', he: 'כלול בהצעת המחיר' });
    const titleOptional = pickUiLabel(language, { pl: 'Dodatki opcjonalne', en: 'Optional extras', he: 'תוספות אופציונליות' });

    target.hidden = false;
    target.innerHTML = `
      <div style="display:grid; gap:12px; margin:0 0 16px;">
        ${mandatory.length ? `
        <div style="display:grid; gap:8px; padding:14px 16px; border:1px solid rgba(148,163,184,.24); border-radius:14px; background:rgba(248,250,252,.95);">
          <strong style="font-size:12px; letter-spacing:.04em; text-transform:uppercase; color:#475569;">${titleIncluded}</strong>
          ${mandatory.map((item) => `
            <div style="display:flex; justify-content:space-between; gap:12px; font-size:14px; color:#0f172a;">
              <span>${localizeText(item.label, language)} <span style="color:#64748b;">(${getChargeTypeLabel(item.charge_type, language)})</span></span>
              <strong>${formatMoney(item.amount, extras.currency)}</strong>
            </div>
          `).join('')}
        </div>
        ` : ''}
        ${optional.length ? `
        <div style="display:grid; gap:8px; padding:14px 16px; border:1px solid rgba(148,163,184,.24); border-radius:14px; background:rgba(248,250,252,.95);">
          <strong style="font-size:12px; letter-spacing:.04em; text-transform:uppercase; color:#475569;">${titleOptional}</strong>
          ${optional.map((item) => `
            <label style="display:grid; grid-template-columns:auto 1fr auto; gap:10px; align-items:start; font-size:14px; color:#0f172a;">
              <input type="checkbox" name="${inputName}" value="${item.id}" ${selected.has(item.id) ? 'checked' : ''} />
              <span>${localizeText(item.label, language)} <span style="color:#64748b;">(${getChargeTypeLabel(item.charge_type, language)})</span></span>
              <strong>${formatMoney(item.amount, extras.currency)}</strong>
            </label>
          `).join('')}
        </div>
        ` : ''}
      </div>
    `;

    if (typeof options?.onChange === 'function') {
      target.querySelectorAll(`input[name="${inputName}"]`).forEach((input) => {
        input.addEventListener('change', options.onChange);
      });
    }
    return true;
  }

  function buildBookingSnapshot(hotel, quote, options) {
    const api = getPricingApi();
    const language = options?.language || getLanguage();
    const bookingLanguage = normalizeBookingLanguage(language);
    const settings = getBookingSettings(hotel);
    const roomInputName = String(options?.roomInputName || 'hotel_room_type_id').trim() || 'hotel_room_type_id';
    const ratePlanInputName = String(options?.ratePlanInputName || 'hotel_rate_plan_id').trim() || 'hotel_rate_plan_id';
    const selection = getRoomSelection(hotel, {
      ...options,
      selectedRoomTypeId: quote?.roomPricing?.selectedRoomTypeId || options?.selectedRoomTypeId,
      selectedRatePlanId: quote?.roomPricing?.selectedRatePlanId || options?.selectedRatePlanId,
      roomInputName,
      ratePlanInputName,
    });
    const selectionSummary = getSelectionSummary(hotel, {
      ...options,
      selectedRoomTypeId: selection.selectedRoomTypeId,
      selectedRatePlanId: selection.selectedRatePlanId,
      roomInputName,
      ratePlanInputName,
      language,
    });
    const location = getLocation(hotel);
    const pricingBreakdown = api?.buildHotelBookingBreakdown
      ? api.buildHotelBookingBreakdown(hotel, quote, options)
      : {};
    return {
      lang: bookingLanguage,
      room_type_id: selection.roomType?.id || null,
      room_type_name: selection.roomType?.name || null,
      rate_plan_id: selection.ratePlan?.id || null,
      rate_plan_name: selection.ratePlan?.name || null,
      cancellation_policy_type: selection.ratePlan?.cancellation_policy_type || null,
      extras_price: Number(quote?.extrasTotal || 0),
      selected_extras: Array.isArray(quote?.selectedExtraIds) ? quote.selectedExtraIds.slice() : [],
      pricing_breakdown: pricingBreakdown,
      booking_details: {
        check_in_from: settings.check_in_from || null,
        check_out_until: settings.check_out_until || null,
        cancellation_policy: settings.cancellation_policy || {},
        cancellation_policy_text: selectionSummary.cancellationText || localizeText(settings.cancellation_policy, language) || null,
        cancellation_policy_type: selection.ratePlan?.cancellation_policy_type || null,
        stay_info: settings.stay_info || {},
        stay_info_text: localizeText(settings.stay_info, language) || null,
        booking_language: bookingLanguage,
        room_type_id: selection.roomType?.id || null,
        room_type_name: selection.roomType?.name || null,
        room_type_summary: selection.roomType?.summary || {},
        room_max_persons: selection.roomType?.max_persons || null,
        room_inventory_units: selection.roomType?.inventory_units || null,
        room_cover_image_url: selection.roomType?.cover_image_url || null,
        room_gallery_photos: getRoomGalleryUrls(selection.roomType),
        rate_plan_id: selection.ratePlan?.id || null,
        rate_plan_name: selection.ratePlan?.name || null,
        rate_plan_summary: selection.ratePlan?.summary || {},
        rate_plan_price_adjustment_type: selection.ratePlan?.price_adjustment_type || null,
        rate_plan_price_adjustment_value: selection.ratePlan?.price_adjustment_value ?? null,
        non_refundable_before_deposit: Boolean(selection.ratePlan?.non_refundable_before_deposit),
        deposit_note: selection.ratePlan?.deposit_note || {},
        deposit_note_text: selectionSummary.depositNote || null,
        hotel_location: location,
        hotel_maps_url: location.google_maps_url || null,
      },
    };
  }

  globalScope.CE_HOTEL_BOOKING_UI = {
    isPublicDisplayOnly,
    guardLegacyBooking,
    mountPublicModalBooking,
    mountPublicPilotBooking,
    prefetchPublicBooking,
    resetPublicModalBooking,
    // Safe compatibility for any previously cached controller.
    renderPublicDisplayOnly: guardLegacyBooking,
    loadPublicDisplayOnly: mountPublicModalBooking,
    getLanguage,
    formatMoney,
    localizeText,
    ensureAmenitiesCatalog,
    renderAmenitiesChips,
    getChargeTypeLabel,
    getBookingSettings,
    getPricingExtras,
    getLocation,
    getRoomSelection,
    getRoomCapacity,
    getSelectedExtraIds,
    getSelectedRoomTypeId,
    getSelectedRatePlanId,
    syncGuestCapacityInputs,
    calculateQuoteFromForm,
    renderLocationSummary,
    refreshLocationSummaryMap,
    renderRoomTypeOptions,
    renderPolicySummary,
    renderExtraOptions,
    buildBookingSnapshot,
  };
})(typeof window !== 'undefined' ? window : globalThis);
