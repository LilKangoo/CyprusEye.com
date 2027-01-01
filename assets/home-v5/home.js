(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const map = $('#current-objective');
  const sections = ['#tripsHomeSection','.cars-home-section','.home-transport-section','#hotelsHomeSection'].map($);
  if (!map || !sections.every(Boolean)) return;

  const lang = () => (document.documentElement.lang || 'pl').slice(0,2);
  const t = (pl,en,he,el) => ({pl,he,el}[lang()] || en);
  const names = () => [t('Wycieczki','Trips','טיולים','Εκδρομές'),t('Wynajem aut','Car rental','השכרת רכב','Ενοικίαση αυτοκινήτου'),t('Transfery','Transfers','הסעות','Μεταφορές'),t('Noclegi','Stays','לינה','Διαμονή')];
  const together = () => t('Zaplanuj razem','Plan together','תכנון משותף','Κοινός σχεδιασμός');
  const create = (tag, cls, txt) => {
    const el = document.createElement(tag);
    el.className = cls;
    if (txt) el.textContent = txt;
    return el;
  };
  function button(txt, cls, click) {
    const b = create('button',cls,txt);
    b.type = 'button';
    b.onclick = click;
    return b;
  }
  const hub = create('section','v5-hub');
  map.after(hub);
  const shade = create('div','v5-shade');
  shade.hidden = true;
  shade.innerHTML = '<div role="dialog" aria-labelledby="v5-title" class="v5-box"><header><h2 id="v5-title"></h2></header><div class="v5-scroll"></div></div>';
  document.body.append(shade);
  const area = $('.v5-scroll');
  const head = $('.v5-box header');
  const close = button('×','v5-close',dismiss);
  const back = button('←','v5-close',()=>show(4));
  head.prepend(back);
  head.append(close);
  let restore, opener, active, planning = false;
  const pending=create('div','wait12');
  pending.setAttribute('role','status');
  const label=create('span','');
  pending.append(label);
  const retry=button('','v5-copy',()=>show(active));
  retry.className='retry12';
  pending.append(retry);
  pending.hidden=true;
  area.before(pending);
  let delay,expiry;
  function clearLoad(){
    clearTimeout(delay);clearTimeout(expiry);observer.disconnect();
    pending.hidden=true;area.removeAttribute('aria-busy');
  }
  function ready(){
    return [()=>!!$('#tripsHomeGrid .trip-home-card'),()=>!!$('#carsFinderPickupLocation'),
      ()=>($('#transportOrigin')?.options.length||0)>1&&!!$('.home-transport-step.is-active'),
      ()=>!!$('#hotelsHomeGrid .hotel-home-card')][active]?.();
  }
  const observer=new MutationObserver(()=>{if(ready())clearLoad()});
  function loading(){
    clearLoad();
    if(active>3||ready())return;
    area.setAttribute('aria-busy','true');
    retry.hidden=true;
    label.textContent=t('Ładowanie…','Loading…','טוען…');
    observer.observe(area,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
    delay=setTimeout(()=>pending.hidden=false,90);
    expiry=setTimeout(()=>{
      area.removeAttribute('aria-busy');
      label.textContent=t('Ładowanie trwa dłużej.','Still loading.','הטעינה מתארכת.');
      retry.textContent=t('Odśwież','Reload','רענון');
      retry.hidden=false;
      retry.onclick=()=>{if(confirm(t('Odświeżenie usunie niezapisane dane i koszyk. Kontynuować?','Reloading clears unsaved data and the cart. Continue?','רענון ימחק את הסל והנתונים שלא נשמרו. להמשיך?')))location.reload()};
    },18000);
  }
  function dismiss() {
    clearLoad();
    restore?.();
    restore = null;
    shade.hidden = true;
    document.body.classList.remove('v5-open');
    opener?.focus({preventScroll:true});
    planning = false;
    active = null;
  }
  function show(i) {
    if (shade.hidden) opener = document.activeElement;
    restore?.();
    area.replaceChildren();
    active = i;
    if (i===4) planning = true;
    back.hidden = !planning || i===4;
    $('#v5-title').textContent = names()[i] || together();
    if(i===4)note.after(contact);
    const node = sections[i] || plan;
    const mark = document.createComment('home panel');
    node.before(mark);
    area.append(node);
    loading();
    restore = () => mark.replaceWith(node);
    shade.hidden = false;
    document.body.classList.add('v5-open');
    area.scrollTop = 0;
    close.focus({preventScroll:true});
    window.dispatchEvent(new Event('resize'));
    prices();
  }
  shade.onclick = e => { if (e.target===shade) dismiss(); };
  const mapSlot = document.createComment('map position');
  const full = button('⛶','v5-full',()=>{
    const expanded = map.classList.toggle('v5-expanded');
    if (expanded) {
      map.before(mapSlot);
      document.body.append(map);
    } else mapSlot.replaceWith(map);
    full.focus({preventScroll:true});
    full.textContent = expanded ? '×' : '⛶';
    full.setAttribute('aria-pressed',String(expanded));
    requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')));
  });
  const putFull = () => {
    const tools = map.querySelector('.hm-tools');
    if (!tools) return;
    tools.append(full);
    watch.disconnect();
  };
  const watch = new MutationObserver(putFull);
  watch.observe(map,{childList:true});
  putFull();
  document.addEventListener('keydown',e=>{
    if (e.key!=='Escape' || e.defaultPrevented) return;
    if (['#tripModal','#hotelModal','#carHomeModal','.hm-menu:not([hidden])'].some(s=>$(s)?.getClientRects().length)) return;
    if (!shade.hidden && shade.contains(e.target)) dismiss();
    else if (map.classList.contains('v5-expanded')) full.click();
  },true);

  // The shared contact is transient. Only an explicit click copies it to a native form.
  const plan = create('div','v5-plan');
  const contact = create('form','v5-contact');
  contact.innerHTML = '<label><span></span><input autocomplete="name" required maxlength="120" pattern=".*\\S.*"></label><label><span></span><input type="email" autocomplete="email" required maxlength="160"></label><label><span></span><input type="tel" autocomplete="tel" required placeholder="+48 …" pattern="[+][0-9 ]{7,22}"></label>';
  contact.onsubmit = e=>e.preventDefault();
  const inputs = [...contact.querySelectorAll('input')];
  const actions = create('div','v5-actions');
  const note = create('p','v5-note');
  const reset = button('','v5-link',()=>{contact.reset();sync();});
  plan.append(note,contact,reset,actions);
  const valid = () => /^\+[1-9]\d{6,14}$/.test(inputs[2].value.replace(/ /g,''));
  function sync() {
    inputs[2].setCustomValidity(valid()?'':t('Podaj numer z kierunkowym, np. +48','Include the country code, e.g. +48','הוסיפו קידומת מדינה','Προσθέστε τον διεθνή κωδικό'));
    const ready = contact.checkValidity();
    document.querySelectorAll('.v5-copy').forEach(el=>el.hidden=!ready);
  }
  contact.oninput = sync;
  function set(el,value) {
    el.value = value;
    for (const type of ['input','change']) el.dispatchEvent(new Event(type,{bubbles:true}));
  }
  function decorate() {
    for (const [i,selector] of ['#bookingForm','#localReservationForm','#transportBookingForm','#hotelBookingForm','form[data-paid-form]','form[data-request-form]'].entries()) {
      const form = $(selector);
      if (!form || form.querySelector('.v5-copy')) continue;
      const name = form.querySelector('[name=name],[name=full_name],#transportCustomerName');
      const email = form.querySelector('[name=email],#transportCustomerEmail');
      const phone = form.querySelector('[name=phone],#transportCustomerPhone');
      if (!name || !email || (!phone && i<4)) continue;
      const copy = button('', 'v5-copy', async ()=>{
        if (!contact.checkValidity()) return;
        const [n,m,tel] = inputs.map(el=>el.value.trim());
        const number = tel.replace(/ /g,'');
        copy.textContent = copyText();
        set(name,n);
        set(email,m);
        if (i>=4) { if (phone) set(phone,number); return; }
        const local = form.querySelector('#res_phone_local');
        const manual = () => {
          copy.textContent = t('Sprawdź i wpisz telefon ręcznie','Check and enter the phone manually','בדקו והזינו מספר טלפון ידנית','Ελέγξτε και εισαγάγετε το τηλέφωνο');
          (local || form.querySelector('.ce-phone-input__local') || phone).focus();
        };
        if (local) {
          const code = $('#res_phone_country_code')?.value.replace(/\D/g,'');
          if (code && number.startsWith('+'+code)) set(local,number.slice(code.length+1));
          else {
            $('#res_phone_country_button')?.focus();
            copy.textContent = t('Wybierz kierunkowy i skopiuj ponownie','Choose the calling code and copy again','בחרו קידומת והעתיקו שוב','Επιλέξτε κωδικό και αντιγράψτε ξανά');
          }
          if (phone.value.replace(/\D/g,'') !== number.slice(1)) manual();
        } else if (i===0 || i===3 || phone.__cePhoneInputController) {
          try {
            const {phoneInputUtils} = await import('/js/phone-input.js');
            const dial = [4,3,2,1].map(len=>number.slice(0,len+1))
              .find(prefix=>phoneInputUtils.findPhoneCountryByDialCode(prefix));
            if (!dial) return manual();
            const formatted = dial+' '+number.slice(dial.length);
            const setter = i===2
              ? (_, value) => phone.__cePhoneInputController.setFullNumber(value)
              : (i===0 ? window.setHomeTripPhoneFullNumber : window.setHomeHotelPhoneFullNumber);
            if (!setter) return manual();
            await setter(form,formatted);
            if (phone.value.replace(/\D/g,'') !== number.slice(1)) {
              await setter(form,'');
              manual();
            }
          } catch { manual(); }
        } else set(phone,number);
      });
      copy.textContent = copyText();
      (name.closest('.form-row') || name.closest('label') || name.parentElement).before(copy);
      sync();
    }
  }
  const copyText = ()=>t('Użyj wspólnych danych','Use shared contact','שימוש בפרטי הקשר','Χρήση κοινών στοιχείων');
  const counts = create('div','v5-counts');
  const keys = ['Adults','Children','Hours','Days'];
  const values = [2,0,1,1];
  keys.forEach((key,i)=>{
    const line = create('div','v5-step');
    const out = create('output','',String(values[i]));
    const change = delta => {
      values[i] = Math.max(i===1?0:1,values[i]+delta);
      out.textContent = values[i];
      prices();
    };
    line.append(create('span',''),button('−','',()=>change(-1)),out,button('+','',()=>change(1)));
    counts.append(line);
  });
  $('#tripsHomeTabs').before(counts);
  function prices() {
    if (typeof homeTripsDisplay==='undefined' || typeof calculateTripPrice!=='function') return;
    for (const [k,model] of [[2,'per_hour'],[3,'per_day']]) counts.children[k].hidden=!homeTripsDisplay.some(trip=>trip.pricing_model===model);
    document.querySelectorAll('#tripsHomeGrid .trip-home-card').forEach((el,i)=>{
      const trip = homeTripsDisplay[i], line = el.querySelector('h3 + p');
      if (!trip || !line) return;
      const total = calculateTripPrice(trip,...values);
      if (!(total>0)) return;
      const label = total.toLocaleString(lang(),{maximumFractionDigits:2})+' € '+t('łącznie','total','סה״כ','σύνολο');
      const city = trip.start_city === 'All Cities' ? t('Cała wyspa','All cities','כל הערים','Όλες οι πόλεις') : (trip.start_city || '');
      if (line.textContent!==city+label) line.replaceChildren(document.createTextNode(city),create('strong','v5-total',label));
    });
  }
  new MutationObserver(prices).observe($('#tripsHomeGrid'),{childList:true});
  $('#tripsHomeGrid').addEventListener('click',e=>{
    if (!e.target.closest('.trip-home-card') || e.target.closest('button')) return;
    requestAnimationFrame(()=>{
      if ($('#tripModal').hidden) return;
      keys.forEach((k,i)=>set($('#booking'+k),values[i]));
    });
  });
  function labels() {
    const title = create('div','v5-heading');
    title.append(create('h2','',t('Co chcesz zarezerwować?','What would you like to book?','מה תרצו להזמין?','Τι θέλετε να κλείσετε;')),button(together()+' ↗','v5-link',()=>show(4)));
    const cards = create('div','v5-cards');
    actions.replaceChildren();
    names().forEach((name,i)=>{
      const card = button(name,'v5-card',()=>show(i));
      card.append(create('span','','↗'));
      cards.append(card);
      actions.append(button(name+'  →','v5-go',()=>{if(contact.reportValidity()) show(i);}));
    });
    hub.replaceChildren(title,cards);
    close.ariaLabel=t('Zamknij','Close','סגירה','Κλείσιμο');
    back.ariaLabel=together();
    full.title=t('Pełny ekran','Full screen','מסך מלא','Πλήρης οθόνη');
    full.ariaLabel = full.title;
    note.textContent=t('Wpisz kontakt raz. W formularzu każdej usługi wybierz „Użyj wspólnych danych”. W koszyku możesz zarezerwować usługi razem lub osobno.','Enter your contact once. Choose “Use shared contact” in each form. Book together or separately in your cart.','הזינו פרטי קשר פעם אחת והשתמשו בהם בכל טופס. בסל אפשר להזמין יחד או בנפרד.','Συμπληρώστε τα στοιχεία σας μία φορά. Επιβεβαιώστε κάθε κράτηση χωριστά.');
    reset.textContent=t('Wyczyść wspólny kontakt','Clear shared contact','ניקוי פרטים','Εκκαθάριση στοιχείων');
    const fields = [t('Imię i nazwisko','Full name','שם מלא','Ονοματεπώνυμο'),'E-mail',t('Telefon','Phone','טלפון','Τηλέφωνο')];
    inputs.forEach((el,i)=>el.previousElementSibling.textContent=fields[i]);
    const titles = [t('Dorośli','Adults','מבוגרים','Ενήλικες'),t('Dzieci','Children','ילדים','Παιδιά'),t('Godziny','Hours','שעות','Ώρες'),t('Dni','Days','ימים','Ημέρες')];
    [...counts.children].forEach((line,i)=>{
      line.firstChild.textContent=titles[i];
      line.querySelectorAll('button').forEach(b=>b.ariaLabel=titles[i]+' '+b.textContent);
    });
    document.querySelectorAll('.v5-copy').forEach(b=>b.textContent=copyText());
    if (active!=null) $('#v5-title').textContent=names()[active] || together();
    sync();
    prices();
  }
  window.CEGroupUI={contact,inputs,sync,show,dismiss,names,decorate,t};
  labels();
  decorate();
  new MutationObserver(labels).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  const carBody = $('#carHomeModalBody');
  for (const target of [carBody,$('#hotelModal')]) {
    if(target) new MutationObserver(decorate).observe(target,{childList:true,subtree:true});
  }
  window.addEventListener('languageChanged',labels);
  window.addEventListener('pagehide',()=>{contact.reset();sync();});
})();
