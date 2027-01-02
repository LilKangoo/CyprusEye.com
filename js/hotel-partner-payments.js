// Only mount in the assigned Hotels workspace. No payment data in browser storage.
(function (root) {
  'use strict';
  function mount(panel,ctx) {
    const { workspace:w, language:lang, html:h, formatMoney:format, roomName, commissionRule, icon }=ctx;
    const t=(en,pl,he)=>lang==='pl'?pl:lang==='he'?he:en;
    const money=n=>'<bdi>'+h(format(n,'EUR'))+'</bdi>';
    const day=value=>!value?'—':h(new Intl.DateTimeFormat(lang==='en'?'en-GB':lang,{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(value+'T12:00Z')));
    const ui={
      history:t('Payment history','Historia płatności','היסטוריית תשלומים'),
      gross:t('Stay value','Wartość pobytów','שווי השהיות'),
      paid:t('Paid online','Wpłacono online','שולם אונליין'),
      fee:t('CyprusEye commission','Prowizja CyprusEye','עמלת CyprusEye'),
      net:t('Your share','Twoja część','החלק שלך'),
      property:t('Payable at property','Do zapłaty na miejscu','לתשלום במקום'),
      stripe:t('Sent to Stripe','Przekazano na Stripe','הועבר ל־Stripe'),
      legacy:t('For older stays we show the recorded CyprusEye deposit separately from current commission rules.','Starsze rezerwacje pokazują zapisaną zaliczkę CyprusEye. Obecna stawka prowizji ich nie dotyczy.','בהזמנות ישנות מוצגת המקדמה שנרשמה במקום חישוב לפי העמלה הנוכחית.'),
      filter:t('Filters','Filtry','מסננים'),
      combined:t('Commission & older deposits','Prowizje i starsze zaliczki','עמלות ומקדמות קודמות'),
      pricing:t('Current rate','Obecna stawka','תעריף נוכחי'),
      check:t('Checking connection…','Sprawdzam połączenie…','בודקים את החיבור…'),
      sync:t('Refresh status','Odśwież status','רענון מצב'),
      retry:t('Try again','Spróbuj ponownie','ניסיון נוסף'),
      connect:t('Connect Stripe','Połącz Stripe','חיבור Stripe'),
      open:t('Stripe Dashboard','Panel Stripe','לוח הבקרה של Stripe'),
      connected:t('Connected','Połączono','מחובר'),
      notConnected:t('Not connected','Niepołączone','לא מחובר'),
      help:t('Only the authorized business owner can connect Stripe.','Stripe może połączyć uprawniony właściciel firmy.','רק בעל העסק המורשה יכול לחבר את Stripe.'),
      intro:t('Use your business account or create one on Stripe. One connection covers all your properties.','Wybierz konto swojej firmy lub załóż je w Stripe. Jedno połączenie obejmuje wszystkie Twoje obiekty.','בחרו חשבון עסקי קיים או צרו חשבון ב־Stripe. החיבור משותף לכל הנכסים שלכם.'),
      active:t('Full online payment is available for eligible dates.','Pełna płatność online jest dostępna dla kwalifikujących się terminów.','תשלום מלא אונליין זמין לתאריכים מתאימים.'),
      verify:t('Full online payments are not verified yet. Check your Stripe requirements.','Pełne płatności online nie zostały jeszcze potwierdzone. Sprawdź wymagania w Stripe.','תשלומים מלאים עדיין לא אומתו. בדקו דרישות ב־Stripe.'),
      failed:t('Could not verify Stripe. Check your connection or contact CyprusEye.','Nie udało się sprawdzić Stripe. Sprawdź połączenie lub zgłoś to CyprusEye.','לא ניתן לאמת את Stripe. בדקו את החיבור או פנו ל־CyprusEye.'),
      disabled:t('Stripe setup is disabled. Contact CyprusEye.','Podłączenie Stripe jest wyłączone. Skontaktuj się z CyprusEye.','חיבור Stripe אינו פעיל. פנו ל־CyprusEye.'),
      attention:t('Action required','Wymaga działania','נדרשת פעולה'),
      refresh:t('Refresh','Odśwież','רענון'),
      period:t('Activity month','Miesiąc operacji','חודש פעילות'),
      status:t('Status','Status','מצב'),
      apartment:t('Apartment','Apartament','דירה'),
      all:t('All apartments','Wszystkie apartamenty','כל הדירות'),
      clear:t('Reset filters','Wyczyść filtry','איפוס מסננים'),
      unidentified:t('Apartment not recorded','Brak przypisanego apartamentu','דירה לא צוינה'),
      empty:t('No payments match these filters.','Brak płatności dla wybranych filtrów.','אין תשלומים שתואמים למסננים.'),
      initial:t('No online payments yet. Manual stays do not generate online payments.','Nie ma jeszcze płatności online. Ręczne rezerwacje nie generują wpłat online.','אין עדיין תשלומים אונליין. הזמנות ידניות אינן יוצרות תשלומים אונליין.'),
      unavailable:t('Payment history could not be verified.','Nie udało się zweryfikować historii płatności.','לא ניתן לאמת את היסטוריית התשלומים.'),
      confirmed:t('Confirmed payments','Potwierdzone wpłaty','תשלומים מאומתים'),
      offline:t('Payments made at the property are not tracked here.','System nie śledzi wpłat pobranych na miejscu.','תשלומים שנגבו במקום אינם מתועדים כאן.'),
      payout:t('Stripe transfers are not bank payouts.','Przekazanie do Stripe nie oznacza wypłaty na konto bankowe.','העברה ל־Stripe אינה הפקדה בבנק.'),
      old:t('Recorded deposit','Zarejestrowana zaliczka','מקדמה רשומה'),
      details:t('Stay','Pobyt','שהייה'),
      prev:t('Previous','Wstecz','הקודם'),next:t('Next','Dalej','הבא'),
      review:t('Payment requires review. Excluded from totals.','Płatność wymaga sprawdzenia. Pominięta w podsumowaniu.','התשלום דורש בדיקה ולא נכלל בסיכום.'),
      notCounted:t('No confirmed payment. Excluded from totals.','Brak potwierdzonej wpłaty. Pominięto w podsumowaniu.','אין תשלום מאומת. לא נכלל בסיכום.')
    };
    const states={all:t('All statuses','Wszystkie statusy','כל המצבים'),paid:t('Paid','Opłacone','שולם'),
      pending:t('Pending','Oczekujące','בהמתנה'),closed:t('Closed without payment','Zamknięte bez wpłaty','נסגר ללא תשלום'),
      review:t('Needs review','Do sprawdzenia','לבדיקה')};
    const scope={partner_id:w.partner.id,hotel_id:w.hotel_id};
    const cap=w.assignment.capabilities, conn=w.stripe_connection;
    const owner=w.partner.role==='owner' && cap.initiate_stripe_onboarding===true && conn?.onboarding_authorized===true;
    const client=()=>typeof root.getSupabase==='function'?root.getSupabase():root.sb||root.__SB__;
    const live=()=>panel.isConnected && ctx.current();
    const host=panel.querySelector('[data-pay-body]');
    host.innerHTML=`
      <article class="ce-pay-connect" data-pay-connect>
        <img src="/assets/stripe-wordmark.svg" alt="Stripe" width="70" height="32">
        <div aria-live="polite" data-pay-info></div><div class="ce-pay-actions" data-pay-actions></div>
      </article>
      <section class="ce-pay-report">
        <header><h3>${ui.history}</h3><button type="button" data-pay-reload>${icon('refresh')}${ui.refresh}</button></header>
        <details class="ce-pay-filter-panel" ${matchMedia('(max-width:680px)').matches?'':'open'}>
          <summary>${ui.filter} <span data-pay-count></span></summary>
          <div class="ce-pay-filters">
          <label>${ui.apartment}<select data-pay-room><option value="">${ui.all}</option>${w.rooms.map(r=>`<option value="${h(r.id)}">${h(roomName(r.id))}</option>`).join('')}</select></label>
          <label>${ui.status}<select data-pay-state>${Object.entries(states).map(([v,s])=>`<option value="${v}">${s}</option>`).join('')}</select></label>
          <label>${ui.period}<input type="month" data-pay-month placeholder="YYYY-MM" pattern="[0-9]{4}-[0-9]{2}"></label>
          <button type="button" data-pay-reset>${ui.clear}</button>
          </div>
        </details>
        <div data-pay-content></div>
      </section>`;
    const el=key=>host.querySelector('[data-pay-'+key+']');
    const info=el('info'),actions=el('actions'),content=el('content');
    let readyUntil=0, seq=0, page=0, busy=false, verified=null;
    const stripeStates=['NOT_CONNECTED','CONNECTED','RESTRICTED','ACTION_REQUIRED','ONBOARDING_INCOMPLETE','DISABLED'];
    function paintStripe(status){
      const linked=status==='CONNECTED', attention=['RESTRICTED','ACTION_REQUIRED','ONBOARDING_INCOMPLETE'].includes(status);
      const full=linked && readyUntil>Date.now();
      const title=linked?ui.connected:attention?ui.attention:status==='NOT_CONNECTED'?ui.notConnected:status==='checking'?ui.check:'Stripe Connect';
      let note=linked?(full?ui.active:ui.verify):attention?ui.verify:status==='checking'?'':status==='error'?ui.failed:
        status==='DISABLED'?ui.disabled:owner?ui.intro:ui.help;
      if(!owner && (linked || attention))note+=' '+ui.help;
      info.innerHTML=`<strong data-tone="${linked?'good':attention||status==='error'?'warn':''}">${title}</strong>${note?`<p>${note}</p>`:''}`;
      actions.innerHTML='';
      if(!owner || status==='checking' || status==='DISABLED')return;
      if(status==='error'){
        actions.innerHTML=`<button type="button" data-pay-check>${ui.retry}</button>`;
        return;
      }
      if(status==='NOT_CONNECTED' || status==='ONBOARDING_INCOMPLETE'){
        actions.innerHTML=`<button type="button" class="ce-pay-main" data-pay-begin>${status==='NOT_CONNECTED'?ui.connect:t('Continue setup','Dokończ konfigurację','המשך הגדרה')} <span aria-hidden="true">↗</span></button>`;
      }else{
        actions.innerHTML=`<a class="ce-pay-main" href="https://dashboard.stripe.com/" target="_blank" rel="noopener noreferrer">${ui.open} ↗</a>`;
      }
      actions.insertAdjacentHTML('beforeend',`<button type="button" data-pay-sync>${ui.sync}</button>`);
    }
    function target(data){
      if(data?.contract_version!=='hotels_partner_stripe_connect_begin_v1' || typeof data.authorization_url!=='string'||Object.keys(data).sort().join()!=='authorization_url,contract_version')throw Error();
      const url=new URL(data.authorization_url),q=url.searchParams;
      if(url.origin!=='https://connect.stripe.com'||url.pathname!=='/oauth/authorize'||url.hash||url.username||url.password||
        [...q.keys()].sort().join()!=='client_id,redirect_uri,response_type,scope,state'||
        q.get('redirect_uri')!=='https://cypruseye.com/partners/stripe-connect-return.html'||
        q.get('scope')!=='read_write'||q.get('response_type')!=='code'||!/^ca_[a-zA-Z0-9]+$/.test(q.get('client_id'))||
        !/^[0-9a-f]{64}$/.test(q.get('state')))throw Error();
      return url.href;
    }
    async function check(action='owner_status'){
      if(!live()||busy)return;
      if(!owner || !conn.platform_enabled || !['READY','STALE'].includes(conn.attestation_status)){
        paintStripe(!owner?conn?.account_status:!conn.platform_enabled?'DISABLED':'error');
        if(owner)actions.innerHTML='';
        return;
      }
      if(location.origin==='https://www.cypruseye.com'){
        info.innerHTML='<strong>Stripe Connect</strong><p>'+ui.intro+'</p>';
        actions.innerHTML=`<a class="ce-pay-main" href="https://cypruseye.com/partners/?lang=${lang}#payments">${t('Open secure portal','Przejdź do portalu','פתיחת הפורטל')} ↗</a>`;
        return;
      }
      const begin=action==='owner_begin';
      if(begin && !['NOT_CONNECTED','ONBOARDING_INCOMPLETE'].includes(verified))return;
      verified=null;busy=true;paintStripe('checking');
      try{
        const body={action,...scope,...(begin?{request_id:crypto.randomUUID()}:{})};
        const {data,error}=await client().functions.invoke('hotels-stripe-connect',{body});
        if(!live())return;
        if(error)throw Error();
        if(begin){
          const href=target(data);
          try{sessionStorage.setItem('ce-connect-language',lang);}catch{}
          location.assign(href);return;
        }
        if(data?.contract_version!=='hotels_partner_stripe_connect_v1' || !stripeStates.includes(data.status) ||
          Object.keys(data).sort().join()!=='checked_at,contract_version,status' ||
          (data.checked_at===null ? !['NOT_CONNECTED','DISABLED'].includes(data.status) : !Number.isFinite(Date.parse(data.checked_at))))throw Error();
        verified=data.status;
        if(action==='owner_refresh')readyUntil=0;
        paintStripe(verified);
        if(action==='owner_refresh'||(action==='owner_status' && host.dataset.checked))void load();
        host.dataset.checked='yes';
      }catch{ if(live())paintStripe('error'); }
      finally{busy=false;}
    }
    function validate(d,num){
      const cents=v=>{if(typeof v!=='number'||v<0||!Number.isSafeInteger(Math.round(v*100))||Math.abs(v*100-Math.round(v*100))>0.00001)throw Error();return Math.round(v*100);};
      if(d?.version!==1||d.partner!==w.partner.id||d.hotel!==w.hotel_id||d.assignment!==w.assignment.id||
        d.currency!=='EUR'||d.page!==num||!Number.isSafeInteger(d.count)||d.count<0||
        !Number.isSafeInteger(d.paid_count)||d.paid_count<0||d.paid_count>d.count||
        !['percent_booking_total','per_allocated_room_per_night'].includes(d.mode)||!Number.isFinite(d.rate)||
        !Array.isArray(d.items)||d.items.length!==Math.min(20,Math.max(0,d.count-num*20)))throw Error();
      const s=d.summary;
      if(!Number.isInteger(s.legacy)||s.legacy<0||s.legacy>d.paid_count)throw Error();
      if(cents(s.gross)!==cents(s.fee)+cents(s.net)||cents(s.net)!==cents(s.property)+cents(s.stripe)||
        cents(s.paid)!==cents(s.fee)+cents(s.stripe))throw Error();
      d.items.forEach(row=>{
        if(!['paid','pending','closed','review'].includes(row.state)||!['A','B','C','legacy'].includes(row.kind)||
          !Array.isArray(row.rooms)||typeof row.reference!=='string')throw Error();
        if(row.state==='paid' && (cents(row.gross)!==cents(row.fee)+cents(row.net)||
          cents(row.paid)!==cents(row.kind==='C'?row.gross:row.fee)))throw Error();
      });
    }
    const metric=(label,value,accent=false)=>`<div${accent?' class="ce-pay-highlight"':''}><dt>${label}</dt><dd>${value}</dd></div>`;
    function item(row){
      const settled=row.state==='paid',transfer=row.kind==='C';
      const names=row.rooms.map(id=>w.rooms.some(r=>r.id===id)?roomName(id):ui.unidentified).join(' · ')||ui.unidentified;
      const label=settled?(transfer?t('Paid in full','Opłacono w całości','שולם במלואו'):row.kind==='legacy'?ui.old:t('Fee paid','Opłacono prowizję','העמלה שולמה')):states[row.state];
      return `<details class="ce-pay-item"><summary>
        <span class="ce-pay-stay"><strong dir="auto">${h(names)}</strong><small><bdi>${h(row.reference)}</bdi> · ${day(row.date)}</small></span>
        <span class="ce-pay-pill" data-state="${row.state}">${label}</span>
        <span class="ce-pay-amount">${settled?money(row.paid):'—'}</span><span class="ce-pay-chevron" aria-hidden="true">⌄</span>
      </summary>
      <div class="ce-pay-detail">
        <p>${ui.details} · <bdi>${day(row.arrival)} – ${day(row.departure)}</bdi></p>
        <dl>${metric(ui.gross,row.gross==null?'—':money(row.gross))}${settled?metric(ui.paid,money(row.paid))+metric(row.kind==='legacy'?ui.old:ui.fee,money(row.fee))+metric(transfer?ui.stripe:ui.property,money(row.net),true):''}</dl>
        <p>${settled?transfer?ui.payout:ui.offline:row.state==='review'?ui.review:ui.notCounted}</p>
      </div></details>`;
    }
    function report(d,filtered){
      const s=d.summary;
      const charge=s.legacy?(s.legacy===d.paid_count?ui.old:ui.combined):ui.fee;
      const rate=h(commissionRule({commission_mode:d.mode,amount:d.rate,currency:d.currency}));
      return `<div class="ce-pay-head"><strong>${ui.confirmed} · ${d.paid_count}</strong><span class="phw-payment-policy">${ui.pricing} · ${rate}</span></div>
        <dl class="ce-pay-metrics">${metric(ui.gross,money(s.gross))}${metric(ui.paid,money(s.paid))}${metric(charge,money(s.fee))}${metric(ui.net,money(s.net),true)}</dl>
        <div class="ce-pay-split"><span>${ui.stripe} <strong>${money(s.stripe)}</strong></span><span>${ui.property} <strong>${money(s.property)}</strong></span></div>
        <p class="ce-pay-explain">${s.legacy?ui.legacy+' ':''}${ui.offline} ${s.stripe?ui.payout:''}</p>
        ${d.count?`<div class="ce-pay-columns"><span>${ui.apartment} · ${t('Reference & date','Numer i data','מספר ותאריך')}</span><span>${ui.status}</span><span>${ui.paid}</span></div>${d.items.map(item).join('')}`:`<p class="ce-pay-empty">${filtered?ui.empty:ui.initial}</p>`}
        ${d.count>20?`<footer><button type="button" data-pay-page="-1" ${page===0?'disabled':''}>${ui.prev}</button><bdi>${page+1} / ${Math.ceil(d.count/20)}</bdi><button type="button" data-pay-page="1" ${(page+1)*20>=d.count?'disabled':''}>${ui.next}</button></footer>`:''}`;
    }
    async function load(){
      const token=++seq,num=page;
      if(!live()||!cap.view_payment_status){content.textContent=ui.unavailable;return;}
      const room=el('room').value,status=el('state').value,month=el('month').value;
      const count=[room,month,status!=='all'].filter(Boolean).length;
      el('count').textContent=count?' · '+count:'';
      if(month&&!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)){content.textContent=t('Use YYYY-MM','Wpisz RRRR-MM','הזינו YYYY-MM');return;}
      content.innerHTML='<p role="status">'+t('Loading payments…','Pobieram płatności…','טוען תשלומים…')+'</p>';
      try{
        const {data,error}=await client().rpc('ce_partner_payment_history',{p_partner:w.partner.id,p_hotel:w.hotel_id,
          p_state:status,p_room:room||null,p_month:month?month+'-01':null,p_page:num});
        if(!live()||token!==seq)return;
        if(error)throw Error();
        validate(data,num);
        if(num && !data.items.length){page=0;return load();}
        readyUntil=Date.parse(data.ready_until)||0;
        content.innerHTML=report(data,room||month||status!=='all');
      }catch{
        if(!live()||token!==seq)return;
        readyUntil=0;
        content.innerHTML=`<p role="alert">${ui.unavailable} <button type="button" data-pay-reload>${ui.retry}</button></p>`;
      }
      if(verified==='CONNECTED')paintStripe(verified);
    }
    host.addEventListener('change',event=>{
      if(!event.target.matches('select,input'))return;
      page=0;void load();
    });
    host.addEventListener('click',event=>{
      const b=event.target.closest('button');
      if(!b||b.disabled)return;
      if(b.matches('[data-pay-begin]'))return void check('owner_begin');
      if(b.matches('[data-pay-sync]'))return void check(verified==='CONNECTED'?'owner_status':'owner_refresh');
      if(b.matches('[data-pay-check]'))return void check();
      if(b.matches('[data-pay-reset]')){el('room').value='';el('state').value='all';el('month').value='';page=0;}
      else if(b.matches('[data-pay-page]')){page+=Number(b.dataset.payPage);el('reload').focus();}
      else if(!b.matches('[data-pay-reload]'))return;
      void load();
    });
    void load();void check();
  }
  root.CEPartnerPayments=Object.freeze({mount});
})(window);
