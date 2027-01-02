/* CyprusEye Hotels. The desk is a projection of the validated admin contracts.
   Dates in the availability control are inclusive. Check-out is exclusive. */
(function attachDesk(root) {
  'use strict';
  const date = d => new Date(d + 'T00:00:00Z');
  const iso = d => d.toISOString().slice(0, 10);
  const add = (d,n) => iso(new Date(+date(d) + 86400000 * n));
  const month = (d,n=0) => {
    const m = date(d.slice(0,7) + '-01');
    m.setUTCMonth(m.getUTCMonth() + n);
    return iso(m);
  };
  function range(anchor,mode) {
    return mode <= 14 ? [anchor,add(anchor,mode-1)] : [month(anchor),add(month(anchor,mode===60?2:1),-1)];
  }
  function nights(a,b) {
    const result=[];
    for (let d=a;d<b;d=add(d,1)) result.push(d);
    return result;
  }
  function status(cell,external) {
    if (external) return 'ical';
    if (!cell) return 'unknown';
    if (cell.booked_units>0) return 'booked';
    if (cell.held_units>0) return 'pending';
    if (cell.safety_closed || cell.operational_closed || cell.available_units===0 || cell.blocked_unit_count>0) return 'block';
    return cell.available_units>0 ? 'free' : 'unknown';
  }
  function indexDays(control,busy) {
    if (!busy || Array.isArray(busy) || typeof busy!=='object') throw Error('Missing iCal data');
    const external=new Map();
    for (const [id,days] of Object.entries(busy)) {
      if (!Array.isArray(days)||days.some(d=>typeof d!=='string'||!/^\d{4}-\d\d-\d\d$/.test(d))) throw Error('Invalid iCal range');
      external.set(id,new Set(days));
    }
    const cells=new Map(control.cells.map(c=>[c.room_type_id+'@'+c.stay_date,c]));
    return (id,d)=>status(cells.get(id+'@'+d),external.get(id)?.has(d));
  }
  function runs(days,lookup) {
    const result=[];
    days.forEach((day,i)=>{
      const kind=lookup(day),last=result[result.length-1];
      if (last && last.kind===kind) last.end=i+1;
      else result.push({kind,start:i,end:i+1});
    });
    return result;
  }
  const ICONS=/* Lucide 0.468.0
ISC License

Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2022.

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
*/
  {
  "CalendarDays": "<svg aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" viewBox=\"0 0 24 24\"><path d=\"M8 2v4\"/><path d=\"M16 2v4\"/><rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\"/><path d=\"M3 10h18\"/><path d=\"M8 14h.01\"/><path d=\"M12 14h.01\"/><path d=\"M16 14h.01\"/><path d=\"M8 18h.01\"/><path d=\"M12 18h.01\"/><path d=\"M16 18h.01\"/></svg>",
  "BookOpen": "<svg aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" viewBox=\"0 0 24 24\"><path d=\"M12 7v14\"/><path d=\"M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z\"/></svg>",
  "Tags": "<svg aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" viewBox=\"0 0 24 24\"><path d=\"m15 5 6.3 6.3a2.4 2.4 0 0 1 0 3.4L17 19\"/><path d=\"M9.586 5.586A2 2 0 0 0 8.172 5H3a1 1 0 0 0-1 1v5.172a2 2 0 0 0 .586 1.414L8.29 18.29a2.426 2.426 0 0 0 3.42 0l3.58-3.58a2.426 2.426 0 0 0 0-3.42z\"/><circle cx=\"6.5\" cy=\"9.5\" r=\".5\" fill=\"currentColor\"/></svg>",
  "BedDouble": "<svg aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" viewBox=\"0 0 24 24\"><path d=\"M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8\"/><path d=\"M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4\"/><path d=\"M12 4v6\"/><path d=\"M2 18h20\"/></svg>",
  "Images": "<svg aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" viewBox=\"0 0 24 24\"><path d=\"M18 22H4a2 2 0 0 1-2-2V6\"/><path d=\"m22 13-1.296-1.296a2.41 2.41 0 0 0-3.408 0L11 18\"/><circle cx=\"12\" cy=\"8\" r=\"2\"/><rect width=\"16\" height=\"16\" x=\"6\" y=\"2\" rx=\"2\"/></svg>",
  "RefreshCw": "<svg aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" viewBox=\"0 0 24 24\"><path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\"/><path d=\"M21 3v5h-5\"/><path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\"/><path d=\"M8 16H3v5\"/></svg>",
  "CreditCard": "<svg aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" viewBox=\"0 0 24 24\"><rect width=\"20\" height=\"14\" x=\"2\" y=\"5\" rx=\"2\"/><line x1=\"2\" x2=\"22\" y1=\"10\" y2=\"10\"/></svg>",
  "SlidersHorizontal": "<svg aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" viewBox=\"0 0 24 24\"><line x1=\"21\" x2=\"14\" y1=\"4\" y2=\"4\"/><line x1=\"10\" x2=\"3\" y1=\"4\" y2=\"4\"/><line x1=\"21\" x2=\"12\" y1=\"12\" y2=\"12\"/><line x1=\"8\" x2=\"3\" y1=\"12\" y2=\"12\"/><line x1=\"21\" x2=\"16\" y1=\"20\" y2=\"20\"/><line x1=\"12\" x2=\"3\" y1=\"20\" y2=\"20\"/><line x1=\"14\" x2=\"14\" y1=\"2\" y2=\"6\"/><line x1=\"8\" x2=\"8\" y1=\"10\" y2=\"14\"/><line x1=\"16\" x2=\"16\" y1=\"18\" y2=\"22\"/></svg>",
  "Users": "<svg aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" viewBox=\"0 0 24 24\"><path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><path d=\"M22 21v-2a4 4 0 0 0-3-3.87\"/><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"/></svg>",
  "History": "<svg aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" viewBox=\"0 0 24 24\"><path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\"/><path d=\"M3 3v5h5\"/><path d=\"M12 7v5l4 2\"/></svg>",
  "CircleHelp": "<svg aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3\"/><path d=\"M12 17h.01\"/></svg>",
  "Settings2": "<svg aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" viewBox=\"0 0 24 24\"><path d=\"M20 7h-9\"/><path d=\"M14 17H5\"/><circle cx=\"17\" cy=\"17\" r=\"3\"/><circle cx=\"7\" cy=\"7\" r=\"3\"/></svg>",
  "ArrowLeft": "<svg aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" viewBox=\"0 0 24 24\"><path d=\"m12 19-7-7 7-7\"/><path d=\"M19 12H5\"/></svg>",
  "ChevronDown": "<svg aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" viewBox=\"0 0 24 24\"><path d=\"m6 9 6 6 6-6\"/></svg>",
  "Calculator": "<svg aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" viewBox=\"0 0 24 24\"><rect width=\"16\" height=\"20\" x=\"4\" y=\"2\" rx=\"2\"/><line x1=\"8\" x2=\"16\" y1=\"6\" y2=\"6\"/><line x1=\"16\" x2=\"16\" y1=\"14\" y2=\"18\"/><path d=\"M16 10h.01\"/><path d=\"M12 10h.01\"/><path d=\"M8 10h.01\"/><path d=\"M12 14h.01\"/><path d=\"M8 14h.01\"/><path d=\"M12 18h.01\"/><path d=\"M8 18h.01\"/></svg>",
  "LockKeyhole": "<svg aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"16\" r=\"1\"/><rect x=\"3\" y=\"10\" width=\"18\" height=\"12\" rx=\"2\"/><path d=\"M7 10V7a5 5 0 0 1 10 0v3\"/></svg>",
  "ChevronLeft": "<svg aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" viewBox=\"0 0 24 24\"><path d=\"m15 18-6-6 6-6\"/></svg>",
  "ChevronRight": "<svg aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" viewBox=\"0 0 24 24\"><path d=\"m9 18 6-6-6-6\"/></svg>"
};
  const icon=k=>ICONS[k]||'';
  const btn=(key,text,cl='btn',i='',attr='')=>`<button type="button" class="${cl}" data-hd="${key}" ${attr}>${icon(i)}${text}</button>`;
  const ib=(key,label,i,cl='ico')=>btn(key,'',cl,i,`title="${label}" aria-label="${label}"`);
  function mount(container,api) {
    const {state,Repository,Core,lang,esc,attr,openModal,closeModal}=api;
    const cal=state.calendar, workspace=state.workspace, property=workspace.property, id=property.id;
    const t=(pl,en,he)=>lang==='pl'?pl:lang==='he'?he:en;
    const fmt=(d,options={day:'numeric',month:'short'})=>date(d).toLocaleDateString(lang,{timeZone:'UTC',...options});
    const stamp=d=>d?new Date(d).toLocaleString(lang,{timeZone:property.timezone||'Europe/Nicosia',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'—';
    const name=r=>esc(Core.i18nText(r.name_i18n,lang)||r.code);
    const photo=r=>{
      const url=r?.gallery?.find(u=>typeof u==='string' && /^(https:\/\/|\/[^/])/.test(u));
      return url?`<img src="${attr(url)}" alt="" referrerpolicy="no-referrer">`:icon('BedDouble');
    };
    const labels={
      desk:t('Kalendarz','Calendar','לוח שנה'),bookings:t('Rezerwacje','Bookings','הזמנות'),
      rooms:t('Apartamenty','Apartments','דירות'),pricing:t('Cennik','Rates','מחירים'),
      content:t('Obiekt i zdjęcia','Property & photos','נכס ותמונות'),
      sync:t('Kalendarze iCal','iCal calendars','יומני iCal'),payments:t('Płatności','Payments','תשלומים'),
      booking_setup:t('Zasady pobytu','Stay policies','מדיניות אירוח'),
      partner:t('Partnerzy','Partners','שותפים'),activity:t('Historia zmian','Activity','היסטוריה'),
      help:t('Jak to działa?','How it works','איך זה עובד'),advanced:t('Zaawansowane','Advanced','מתקדם'),
      booked:t('Rezerwacja','Booked','הזמנה'),pending:t('Wstępna blokada','Held','שמירה זמנית'),
      block:t('Blokada','Closed','חסום'),free:t('Wolne','Open','פנוי'),unknown:t('Sprawdź','Check','בדיקה'),
      lock:t('Zablokuj termin','Block dates','חסימת תאריכים'),quote:t('Sprawdź pobyt','Check stay','בדיקת שהייה'),
      calendar:t('Edytuj dostępność','Edit availability','עריכת זמינות'),distribution:t('Zarządzaj synchronizacją','Manage sync','ניהול סנכרון'),
      settings:t('Ustawienia','Settings','הגדרות'),loading:t('Wczytywanie…','Loading…','בטעינה…'),
      back:t('Lista obiektów','All properties','כל הנכסים'),refresh:t('Odśwież','Refresh','רענון'),
      empty:t('Brak nadchodzących pobytów w ostatnio pobranych rezerwacjach CyprusEye.','No upcoming stays in the latest CyprusEye bookings.','אין שהיות קרובות בהזמנות האחרונות.'),
      bad:t('Brak aktualnych danych. Spróbuj ponownie.','Current data unavailable. Try again.','הנתונים אינם זמינים. נסו שוב.'),
      automatic:t('Automatyczne rezerwacje','Automatic bookings','הזמנות אוטומטיות'),
      title:t('Kalendarz pobytów','Stay calendar','לוח שהיות'),
      close:t('Zamknij','Close','סגירה')
    };
    const rooms=workspace.room_types.filter(r=>r.status==='active').sort((a,b)=>a.sort_order-b.sort_order);
    const bookings=state.presentation?.capabilities?.bookings_visible ? state.presentation.bookings : null;
    const upcoming=(bookings||[]).filter(b=>b.departure_date>api.today()&&!/cancel|reject|expired|declin|failed/i.test(b.status))
      .sort((a,b)=>a.arrival_date.localeCompare(b.arrival_date));
    const host=document.createElement('div');
    host.className='cehd-host';
    container.replaceChildren(host);
    const dom=host.attachShadow({mode:'open'});
    const alive=()=>host.isConnected && state.workspace===workspace && state.calendar===cal && state.activeTab===(detail?.[0]||'desk');
    const get=s=>dom.querySelector(s);
    const nav=(k,i)=>btn(k,labels[k],'nav'+(k==='desk'&&!detail||k==='advanced'&&detail?' active':''),i);
    const link=(k,s=labels[k],i)=>btn(k,s,'link',i);
    const view=cal.deskView || (container.clientWidth<780?7:14);
    cal.deskView=view;
    const [from,to]=range(cal.anchor_date,view);
    const dates=nights(from,add(to,1));
    const heading=d=>fmt(d,{month:'long',year:'numeric'});
    const period=month(from)===month(to)?heading(from):fmt(from)+' – '+fmt(to,{day:'numeric',month:'short',year:'numeric'});
    const paymentsEnabled=id==='9b6d99a0-923a-4fbc-be54-c066e856e6ca';
    const unpaidTitle=t('Nieopłacone rezerwacje','Unpaid bookings','הזמנות שלא שולמו');
    const infoTitle=t('Najbliższe rezerwacje','Upcoming bookings','הזמנות קרובות');
    const settings=t('Integracje','Integrations','חיבורים');
    const views=[[7,t('7 dni','7 days','7 ימים')],[14,t('14 dni','14 days','14 ימים')],[30,t('Miesiąc','Month','חודש')],[60,t('2 miesiące','2 months','חודשיים')]];
    const incoming=upcoming.slice(0,4).map((b,i)=>{
      const title=esc(b.reference||b.booking_id);
      const allocation=(b.allocation||[]).map(a=>esc(Core.i18nText(a.room_name_i18n,lang))).filter(Boolean).join(', ');
      return btn('reservation:'+i,`<span class="row"><span class="avatar green">${icon('BookOpen')}</span><span class="clip" title="${title}">${title.slice(0,12)}</span></span>
        <span>${fmt(b.arrival_date)} – ${fmt(b.departure_date)}<small>${t('Goście','Guests','אורחים')} · ${esc(b.guest_count??'—')}</small></span>
        <span class="aptcol">${allocation||'—'}</span><span class="pill ${b.status==='confirmed'?'green':'gold'}">${b.status==='confirmed'?t('Potwierdzona','Confirmed','אושרה'):esc(b.status)}</span>${icon('ChevronRight')}`,'booking');
    }).join('');
    const tools=[
      ['overview','Settings2',t('Dane obiektu','Property details','פרטי הנכס'),t('Adres, opis i publikacja','Address, descriptions and publishing','כתובת, תיאור ופרסום')],
      ['rooms','BedDouble',labels.rooms,t('Wyposażenie i pojemność','Units, amenities and capacity','יחידות וקיבולת')],
      ['pricing','Tags',labels.pricing,t('Stawki, sezony i wyjątki','Rates, seasons and exceptions','תעריפים ועונות')],
      ['calendar','CalendarDays',labels.calendar,t('Dostępność, blokady i limity','Inventory, blocks and limits','מלאי, חסימות והגבלות')],
      ['booking_setup','SlidersHorizontal',labels.booking_setup,t('Długość pobytu i zasady rezerwacji','Stay length and booking rules','משך השהייה וכללים')],
      ['bookings','BookOpen',labels.bookings,t('Historia i anulowanie','History and cancellations','היסטוריה וביטולים')],
      ['payments','CreditCard',labels.payments,t('Stripe i rozliczenia','Stripe and payment history','Stripe והיסטוריית תשלומים')],
      ['content','Images',labels.content,t('Galerie i okładka','Galleries and cover photo','גלריות ותמונת נושא')],
      ['partner','Users',labels.partner,t('Firmy i uprawnienia','Companies and permissions','עסקים והרשאות')],
      ['distribution','RefreshCw',labels.sync,t('Źródła, eksport i synchronizacja','Sources, export and sync','מקורות, ייצוא וסנכרון')],
      ['activity','History',labels.activity,t('Dziennik operacji','Audit log','יומן פעולות')]
    ];
    const detail=tools.find(([k])=>k===state.activeTab);
    const detailHeading=detail?`<section class="dh-work" aria-label="${labels.advanced}">
      <div class="dh-toolbar">${btn('desk',labels.title,'btn','ArrowLeft')}
      <label>${labels.advanced}<select id="dh-jump">${tools.map(([k,,title])=>`<option value="${k}" ${k===detail[0]?'selected':''}>${title}</option>`).join('')}</select></label></div>
      <div class="dh-topic"><span>${icon(detail[1])}</span><div><h1 tabindex="-1">${detail[2]}</h1><p>${detail[3]}</p></div></div>
      <slot name="hotel-controls"></slot>
    </section>`:'';
    dom.innerHTML=`<link rel="stylesheet" href="/admin/hotel-desk.css?v=20270101d">
    <div class="frame" dir="${lang==='he'?'rtl':'ltr'}"><nav class="rail" aria-label="Hotels">
      <div class="navtitle">${t('Noclegi','Hotels','אירוח')}</div>${nav('desk','CalendarDays')+nav('bookings','BookOpen')+nav('pricing','Tags')+nav('rooms','BedDouble')+nav('content','Images')}
      <div class="navtitle">${labels.settings}</div>${nav('sync','RefreshCw')+nav('payments','CreditCard')+nav('booking_setup','SlidersHorizontal')+nav('partner','Users')+nav('activity','History')}
      <div class="sbottom">${nav('help','CircleHelp')}<div class="spacer"></div>${nav('advanced','Settings2')}</div></nav>
      <main><div id="head"><div class="row">${ib('back',labels.back,'ArrowLeft')+btn('back',photo({gallery:property.photos})+`<span><b>${esc(api.title)}</b><small>${esc(property.city||'')} · Cyprus</small></span>`+icon('ChevronDown'),'property')}</div>
      <div class="row">${ib('refresh',labels.refresh,'RefreshCw')+ib('advanced',labels.advanced,'Settings2')}</div></div>
      <section class="dh-policy" aria-label="${labels.automatic}"><div><b>${labels.automatic}</b><small id="policy-readout" role="status">${labels.loading}</small></div>
        <button type="button" class="dh-switch" role="switch" aria-label="${labels.automatic}" aria-describedby="policy-readout" disabled id="policy-switch">…</button>
      </section>
      <button type="button" class="btn" hidden style="display:none" id="ce-partner-stays" data-hd="booking_setup"></button>
      <button type="button" class="btn" hidden style="display:none" id="ce-partner-reservations" data-hd="bookings"></button>
      <button type="button" class="btn" hidden style="display:none" id="ce-partner-rates" data-hd="pricing"></button>
      ${detailHeading||`<div class="deskbody">
        <div class="intro between"><div><h1>${labels.title}</h1><div class="sub row">${icon('RefreshCw')}<span id="last" aria-live="polite">${labels.loading}</span></div></div>
          <div class="actions hero-actions">${btn('quote',labels.quote,'btn','Calculator','disabled')+btn('lock',labels.lock,'btn primary','LockKeyhole','disabled')}</div></div>
        <section class="card calendar"><div class="toolbar between">
          <div class="row"><div class="row arrows">${ib('prev',t('Poprzedni okres','Previous period','הקודם'),'ChevronLeft')+ib('next',t('Następny okres','Next period','הבא'),'ChevronRight')}</div>
          ${btn('jump',esc(period)+icon('ChevronDown'),'period')+btn('today',t('Dziś','Today','היום'),'btn tiny')}</div>
          <div class="seg">${views.map(([n,s])=>btn('view:'+n,s,view===n?'on':'','',`aria-pressed="${view===n}"`)).join('')}</div>
        </div><div id="grid" aria-busy="true"><div class="empty sub">${labels.loading}</div></div>
        <div class="legend"></div></section>
        <div class="lower"><section class="card"><div class="cardtop between"><h2>${infoTitle}</h2>${link('bookings',t('Wszystkie','All','הכל')+icon('ChevronRight'))}</div>
          ${paymentsEnabled?link('unpaid',unpaidTitle,'CreditCard'):''}
          ${incoming?`<div class="minihead"><span>${t('Numer','Reference','מספר')}</span><span>${t('Termin','Dates','תאריכים')}</span><span class="aptcol">${t('Apartament','Apartment','דירה')}</span><span>${t('Status','Status','מצב')}</span></div>`+incoming:`<p class="empty sub">${bookings?labels.empty:labels.bad}</p>`}
        </section><section class="card connections"><div class="cardtop between"><h2>${settings}</h2>${ib('help',labels.help,'CircleHelp','quiet')}</div>
        ${btn('sync',`<span class="brandbox bookingcom">B.</span><span>Booking.com<small id="feeds">${labels.loading}</small></span>`+icon('ChevronRight'),'setting')}
        ${btn('stripe',`<span class="brandbox stripe">s</span><span>Stripe Connect<small id="stripe">${labels.loading}</small></span>`+icon('ChevronRight'),'setting')}
        ${link('stripe',t('Konfiguracja Stripe','Stripe setup','הגדרות Stripe'),'CreditCard')}</section></div>
      </div>`}</main></div>`;
    let lookup, sources=[], paymentHtml='',loaded=false, synced=false;

    const sourceOK=s=>s.is_enabled && s.secret_configured && s.review_status==='reviewed' &&
      s.health?.last_success_at && !s.health.last_error_code && s.health.status!=='degraded';
    const feeds=r=>sources.filter(s=>s.room_type_id===r.id&&s.source_type==='booking_com');
    function showSync() {
      const connected=rooms.filter(r=>feeds(r).some(sourceOK)).length;
      const enabled=sources.filter(s=>s.is_enabled);
      labels.ical=enabled.length && enabled.every(s=>s.source_type==='booking_com')?'Booking.com':'iCal';
      get('#feeds').textContent=synced?`${connected}/${rooms.length} · ${labels.sync}`:labels.bad;
      const dates=enabled.map(s=>s.health?.last_success_at).filter(Boolean).sort();
      get('#last').textContent=!synced || !enabled.length || !enabled.every(sourceOK)
        ? t('Sprawdź połączenia iCal','Check iCal connections','בדיקת חיבורי iCal')
        : t('Ostatnia synchronizacja iCal','Last iCal sync','סנכרון iCal אחרון')+' · '+stamp(dates[0]);
      get('.legend').innerHTML=['booked','pending','ical','block'].map(v=>`<span class="key"><i class="swatch ${v}"></i>${labels[v]}</span>`).join('')+link('calendar',labels.calendar,'SlidersHorizontal');
    }
    const dayButton=(d,r,body,cl,extra='')=>{
      const title=fmt(d,{dateStyle:'long'})+(r==null?'':' · '+name(rooms[r])+' · '+labels[lookup(rooms[r].id,d)]);
      return btn('day:'+d+':'+(r??''),body,cl,'',`title="${title}" aria-label="${title}" ${extra}`);
    };
    const dow=d=>fmt(d,{weekday:'short'}).replace(/\.$/,'');
    function timeline(){
      const cl=d=>d===api.today()?'today':[0,6].includes(date(d).getUTCDay())?'wk':'';
      return `<div class="scroll"><div class="week w${view}" style="--n:${view}"><div class="track top">
      <div class="unit">${t('Apartament','Apartment','דירה')}</div><div class="dates">${dates.map(d=>dayButton(d,null,`${dow(d)}<b>${date(d).getUTCDate()}</b>`,'day '+cl(d))).join('')}</div></div>
      ${rooms.map((r,j)=>{
        const roomTitle=photo(r)+`<span><b>${name(r)}</b>${r.max_occupancy?`<small>${icon('Users')} ${t('do','up to','עד')} ${esc(r.max_occupancy)}</small>`:''}</span>`;
        const bars=runs(dates,d=>lookup(r.id,d)).map(({kind,start,end})=>{
          if(kind==='free')return dates.slice(start,end).map((d,i)=>dayButton(d,j,'','cell '+cl(d),`style="grid-column:${start+i+1}"`)).join('');
          const a=dates[start],b=add(dates[end-1],1);
          const title=`${name(r)} · ${fmt(a)} → ${fmt(b)} · ${labels[kind]}`;
          return btn('span:'+j+':'+a+':'+b,`<span>${end-start===1?(kind==='ical'?'iCal':'•'):labels[kind]}</span>`,'event '+kind,'',
            `style="grid-column:${start+1}/${end+1}" aria-label="${title}" title="${title}"`);
        }).join('');
        return `<div class="track">${btn('rooms',roomTitle,'unit')}<div class="timeline">${dates.map((d,i)=>`<i aria-hidden="true" class="under ${cl(d)}" style="grid-column:${i+1}"></i>`).join('')}${bars}</div></div>`;
      }).join('')}</div></div>`;
    }
    function monthGrid(m) {
      const offset=(date(m).getUTCDay()+6)%7;
      const days=nights(m,month(m,1));
      return `<div class="month">${Array.from({length:7},(_,i)=>`<div class="weekday">${dow(add(m,i-offset))}</div>`).join('')}
        ${days.map((d,i)=>`<div class="square" ${i?'':`style="grid-column-start:${offset+1}"`}>
        ${dayButton(d,null,date(d).getUTCDate(),d===api.today()?'now':'')}
        ${rooms.map((r,j)=>{
          const kind=lookup(r.id,d);
          return dayButton(d,j,`<b>${j+1}</b><span class="clip">${labels[kind]}</span>`,kind);
        }).join('')}</div>`).join('')}</div>`;
    }
    async function readRange(a,b){
      const db=await root.getSupabase();
      const [control,res,manual]=await Promise.all([
        Repository.getAvailabilityControl(id,a,b),
        db.rpc('ce_ical_busy_nights',{p_hotel:id,p_partner:null,p_scope:'external',p_from:a,p_to:b}),
        paymentsEnabled?readManual(a,b).catch(()=>null):null
      ]);
      if (res.error||!rooms.length||rooms.some(r=>!Array.isArray(res.data?.[r.id]))) throw Error('Incomplete room coverage');
      const at=indexDays(control,res.data);
      return {control,manual,at:(room,d)=>manual?.stays.some(s=>s.active&&s.room===room&&s.start<=d&&s.end>d)?'booked':at(room,d)};
    }
    async function load(){
      function readSync(){
        if(cal.external_calendar?.hotel_id===id&&!cal.external_calendar_error&&Date.now()-cal.deskSyncAt<60000)
          return Promise.resolve(cal.external_calendar);
        if(!cal.deskSyncPromise){
          cal.deskSyncPromise=Repository.getExternalCalendarControl(id).catch(error=>{
            if(error?.code==='57014'&&alive())return Repository.getExternalCalendarControl(id);
            throw error;
          }).finally(()=>{cal.deskSyncPromise=null;});
        }
        return cal.deskSyncPromise;
      }
      const cached=cal.external_calendar;
      const [sync,result]=await Promise.allSettled([readSync(),readRange(from,to)]);
      if(!alive())return;
      if(sync.status==='fulfilled'&&sync.value!==cached)cal.deskSyncAt=Date.now();
      for(const b of dom.querySelectorAll('[data-hd="sync"]'))b.disabled=false;
      synced=sync.status==='fulfilled';
      cal.external_calendar=synced?sync.value:null;
      cal.external_calendar_error=synced?null:sync.reason;
      sources=cal.external_calendar?.sources||[];
      showSync();
      if(result.status==='rejected'){
        get('#grid').innerHTML=`<div class="empty" role="alert">${labels.bad} ${link('refresh')}</div>`;
      } else {
        cal.data=result.value.control;
        cal.ceManual=result.value.manual;
        reservationBadge(cal.ceManual?.pending.length||0);
        lookup=result.value.at;
        get('#grid').innerHTML=view<=14?timeline():
          `<div class="roomkey">${rooms.map((r,i)=>`<span>${i+1} · ${name(r)}</span>`).join('')}</div>`+
          (view===30?monthGrid(from):`<div class="double">${[from,month(from,1)].map(m=>`<div><h3>${heading(m)}</h3>${monthGrid(m)}</div>`).join('')}</div>`);
        loaded=true;
        for(const b of dom.querySelectorAll('.hero-actions button'))b.disabled=false;
      }
      get('#grid').setAttribute('aria-busy','false');
    }
    const stripeView=api.stripePaymentsView();
    async function stripe(){
      const [proof,...partners]=await Promise.allSettled([Repository.getStripePlatformReadiness(),...stripeView.partners.map(p=>Repository.getPartnerStripeAuthorization(p.partner_id))]);
      if (!alive())return;
      const config=proof.value?.ready?t('Zweryfikowana','Verified','מאומת'):t('Sprawdź konfigurację','Check configuration','בדיקת תצורה');
      const notConnected=t('Konto niepołączone','Not connected','לא מחובר');
      const accounts=partners.map((p,i)=>{
        const a=p.value;
        const account=!a?labels.bad:({
          NOT_CONNECTED:notConnected,CONNECTED:t('Połączono','Connected','מחובר'),
          RESTRICTED:t('Ograniczenia','Restricted','מוגבל'),ACTION_REQUIRED:t('Wymaga działania','Action required','נדרשת פעולה'),
          ONBOARDING_INCOMPLETE:t('Dokończ rejestrację','Finish setup','השלמת רישום'),DISABLED:t('Wyłączone','Disabled','כבוי')
        })[a.account_status]||'—';
        const access=a?.enabled&&a?.platform_enabled!==false?t('Partner może połączyć firmę','Partner may connect their company','השותף רשאי לחבר את העסק'):t('Sprawdź uprawnienia partnera','Check partner access','בדיקת הרשאות השותף');
        return {account,html:row(esc(stripeView.partners[i].partner?.name||api.partnerName(stripeView.partners[i])||labels.partner),access,chip(account,a?.account_status==='CONNECTED'))};
      });
      const platform=stripeView.lifecycle?.feature_flags?.hotel_stripe_connect_enabled;
      const flag=platform==null?'—':platform?t('Włączone','Enabled','פעיל'):t('Wyłączone','Disabled','כבוי');
      paymentHtml=`<article>${row('Stripe Connect',config,chip(flag,platform===true))}${accounts.map(a=>a.html).join('')||hint(labels.bad)}</article>`+
        hint(t('Partner wybiera „Połącz ze Stripe” w swoim panelu i potwierdza dane firmy w Stripe. Sprawdzenie konfiguracji nie pobiera pieniędzy.','The company owner selects Connect with Stripe in the partner portal and approves the connection in Stripe. Verifying setup does not charge anyone.','השותף בוחר חיבור ל־Stripe בפורטל שלו ומאשר את חיבור החברה ב־Stripe. בדיקת התצורה אינה מחייבת בתשלום.'));
      if(get('#stripe'))get('#stripe').textContent=accounts.length===1?accounts[0].account:config;
    }
    function popup(title,body,actions=[],ready) {
      openModal({title,className:'cehd-popup',body:`<div class="cehd-box" dir="${lang==='he'?'rtl':'ltr'}">${body}</div>`,
        footer:actions.map(([key,text],i)=>btn(key,text||labels[key],i?'btn-secondary':'btn-primary')).join(''),
        onReady(el){
          el.querySelectorAll('[data-hd]').forEach(b=>b.onclick=()=>{closeModal();handle(b.dataset.hd);});
          ready?.(el);
        }});
    }
    function showFeed(){
      if(!synced)return popup(labels.sync,hint(labels.bad),[['refresh'],['section:distribution',labels.distribution]]);
      const manual=cal.external_calendar?.provider_capability?.manual_sync_available;
      popup(labels.sync,rooms.map((r,j)=>`<article><div class="dh-room">${roomImage(r)}<strong>${name(r)}</strong>
          ${chip(feeds(r).some(sourceOK)?t('Aktywny','Connected','מחובר'):labels.unknown,feeds(r).some(sourceOK))}</div>
        ${feeds(r).map(s=>row('Booking.com → CyprusEye',lastImport+' · '+esc(stamp(s.health?.last_success_at))+
          '<br>'+t('Wpisy w kalendarzu','Calendar entries','רשומות ביומן')+' · '+esc(s.health?.last_active_event_count??'—'),
          manual&&s.is_enabled?action('runSync:'+attr(s.id),t('Synchronizuj','Sync now','סנכרון')):'')).join('')||
          hint(t('Brak źródła Booking.com','No Booking.com feed','אין יומן Booking.com'))}
        <button type="button" class="btn-secondary" data-export-room="${j}">${t('Pokaż link iCal dla Booking.com','Show iCal link for Booking.com','הצגת קישור ל־Booking.com')}</button></article>`).join(''),
        [['section:distribution',labels.distribution],['refresh']],el=>{
          el.querySelectorAll('[data-export-room]').forEach(b=>b.onclick=()=>{
            const box=document.createElement('div'), room=rooms[+b.dataset.exportRoom];
            box.dataset.ceExport=room.id;box.dataset.provider='booking_com';
            const card=b.parentNode;b.replaceWith(box);
            if(root.CEHotelIcal)root.CEHotelIcal.bind(card,id,null,lang);else box.textContent=labels.bad;
          });
        });
    }
    function showDays(a,b,j){
      const selected=j==null?rooms:[rooms[j]];
      const inside=(bookings||[]).filter(row=>row.arrival_date<b && row.departure_date>a && !/cancel|reject|expired|declin/i.test(row.status) &&
        (j==null || row.allocation?.some(x=>x.room_type_id===rooms[j].id)));
      popup(fmt(a)+' → '+fmt(b),selected.map(r=>`<article><b>${name(r)}</b><p>${labels[lookup(r.id,a)]} · ${t('Liczba nocy','Nights','לילות')} ${nights(a,b).length}</p></article>`).join('')+
        `<p>${t('Pokazany zakres obejmuje kolejne noce o tym samym statusie w bieżącym widoku. Dzień wyjazdu nie jest zajęty przez ten pobyt.','The range shows consecutive nights with the same status in this view. The departure date is excluded.','הטווח מציג לילות רצופים עם אותו מצב, ללא יום העזיבה.')}</p>`+
        (cal.ceManual?.stays||[]).filter(s=>s.active&&s.start<b&&s.end>a&&selected.some(r=>r.id===s.room)).map(manualCard).join('')+
        inside.map(r=>api.card(r,false)).join(''),
        [...(selected.some(r=>lookup(r.id,a)==='free')?[['quote:'+a+':'+b+':'+(j??''),labels.quote],['lock:'+a+':'+b+':'+(j??''),labels.lock]]:[]),
          ...[selected.some(r=>lookup(r.id,a)==='ical')?['sync']:['calendar']]],api.bindCancel);
    }

    function stay(action,a,b,j) {
      if(!loaded)return;
      const lock=action==='lock';
      const first=a||[cal.anchor_date,api.today()].sort()[1];
      const last=b||add(first,lock?1:2);
      const review=t('Sprawdź blokadę','Review block','בדיקת חסימה');
      const footer=`<button type="submit" class="btn-primary" form="cehd-dates">${lock?review:labels.quote}</button>`;
      openModal({title:labels[action],className:'cehd-popup',footer,
        body:`<form id="cehd-dates" class="cehd-box">
          <label>${t('Apartament','Apartment','דירה')}<select name="room_type_id" required>${rooms.map((r,i)=>`<option value="${attr(r.id)}" ${i===j?'selected':''}>${name(r)}</option>`).join('')}</select></label>
          <div class="cehd-cols"><label>${t('Przyjazd','Arrival','הגעה')}<input type="date" name="arrival_date" value="${first}" min="${api.today()}" required></label>
          <label>${t('Wyjazd','Departure','עזיבה')}<input type="date" name="departure_date" value="${last}" min="${add(first,1)}" required></label></div>
          ${lock?`<label>${t('Powód blokady','Reason for block','סיבה')}<input name="reason" minlength="3" maxlength="500" required></label>`:
          `<div class="cehd-cols"><label>${t('Dorośli','Adults','מבוגרים')}<input name="adults" type="number" min="1" value="2" required></label>
          <label>${t('Wiek dzieci po przecinku','Child ages, comma separated','גילי הילדים מופרדים בפסיק')}<input name="child_ages" placeholder="4, 8" pattern="[0-9]{1,2}(, *[0-9]{1,2})*"></label></div>`}
          <p>${lock?t('Blokada obejmie noce do dnia wyjazdu. Zapis wymaga potwierdzenia po sprawdzeniu.','The departure day stays open. Confirm after review to save the block.','יום העזיבה אינו כלול. אשרו לאחר הבדיקה כדי לשמור.'):t('Sprawdzenie nie tworzy rezerwacji i nie pobiera opłaty.','Checking does not create a booking or take a payment.','הבדיקה אינה יוצרת הזמנה או חיוב.')}</p>
          <div role="alert"></div><div role="status" data-quote-result hidden></div></form>`,
        onReady(el){
          const form=el.querySelector('form'),submit=el.querySelector('button[type="submit"]');
          const start=form.elements.arrival_date,end=form.elements.departure_date;
          const report=form.querySelector('[data-quote-result]'),msg=form.querySelector('[role=alert]');
          const select=form.elements.room_type_id;
          const rules=(state.pricingControl?.allocation_rules||state.h3Configuration?.allocation_rules||[])
            .filter(rule=>rule.is_active&&rule.review_status==='reviewed');
          const ageList=()=>form.elements.child_ages.value.trim().split(',').filter(Boolean).map(Number);
          const guestRule=()=>{
            const guests=Number(form.elements.adults.value)+ageList().length;
            const matches=rules.filter(r=>guests>=r.min_guest_count&&guests<=r.max_guest_count);
            return matches.length===1?matches[0]:null;
          };
          const combined=t('Oba apartamenty','Both apartments','שתי הדירות');
          form.oninput=()=>{
            report.hidden=true;report.textContent='';msg.textContent='';
            if(lock)return;
            const bundle=guestRule()?.allocation_mode==='required_bundle'||(!rules.length&&Number(form.elements.adults.value)+ageList().length>4);
            if(bundle&&!select.disabled){
              select.dataset.lastRoom=select.value;
              select.add(new Option(combined,'',false,true));select.disabled=true;
            }else if(!bundle&&select.disabled){
              select.remove(select.options.length-1);select.disabled=false;select.value=select.dataset.lastRoom;
            }
          };
          start.onchange=()=>{if(start.value){end.min=add(start.value,1);if(end.value<=start.value)end.value=add(start.value,lock?1:2);}};
          form.onsubmit=async ev=>{
            ev.preventDefault();
            if(submit.disabled)return;
            const fd=new FormData(form),room=fd.get('room_type_id'),s=start.value,e=end.value;
            report.hidden=true;
            const together=!lock&&select.disabled;
            if(!lock&&e<add(s,2)){msg.textContent=t('Minimalny pobyt to 2 noce.','The minimum stay is 2 nights.','מינימום שני לילות.');return;}
            if(!lock&&(ageList().some(age=>!Number.isInteger(age)||age<0||age>Core.CHILD_AGE_MAX)||
                Number(fd.get('adults'))+ageList().length>8||(rules.length&&!guestRule()))){
              msg.textContent=t('Sprawdź liczbę osób i wiek dzieci (0–17 lat).','Check the guest count and child ages (0–17).','בדקו את מספר האורחים וגילי הילדים (0–17).');return;
            }
            if((!together&&!rooms.some(r=>r.id===room))||s<api.today()||e<=s||e>add(s,lock?62:61)||(lock&&fd.get('reason').trim().length<3)){
              msg.textContent=t('Sprawdź daty i pola formularza. Wybierz krótszy zakres.','Check the fields and dates. Select a shorter range.','בדקו את השדות ובחרו טווח קצר יותר.');return;
            }
            submit.disabled=true;
            msg.textContent=labels.loading;
            try {
              const {at,control}=await readRange(s,add(e,-1));
              if(!alive()||!el.isConnected)return;
              if([...new FormData(form)].some(([k,v])=>v!==fd.get(k))){msg.textContent=labels.refresh;return;}
              const days=nights(s,e),chosen=rooms.filter(r=>together||r.id===room);
              for(const r of chosen){
                const conflict=days.find(d=>at(r.id,d)!=='free');
                if(conflict){
                  msg.textContent=(Core.i18nText(r.name_i18n,lang)||r.code)+' · '+fmt(conflict,{dateStyle:'long'})+' · '+labels[at(r.id,conflict)];return;
                }
              }
              if(lock){
                msg.textContent='';
                const intents=days.map(stay_date=>({entity:'daily_inventory',action:'upsert',id:null,
                  payload:{room_type_id:room,stay_date,reason:fd.get('reason').trim(),closed:true,closed_mode:'set'}}));
                await api.previewDraft(intents,review,{control,restoreViewport:true,deskOwner:el});
              }else{
                // Use the guest preview. Never create a quote, hold or checkout here.
                const customer=root.HotelsV2PaidBookingV1;
                const request={hotel_id:id,room_type_id:room||null,arrival_date:s,departure_date:e,
                  adults:Number(fd.get('adults')),child_ages:ageList(),selected_extra_ids:[]};
                const db=await root.getSupabase();
                const {data:context,error}=await db.rpc('hotel_v2_public_request_context_114497',{});
                if(error||context?.hotel_id!==id)throw Error('Unavailable');
                const minimum=Math.max(context.minimum_stay_nights||2,...context.rooms.filter(r=>together||r.id===room)
                  .map(r=>r.stay_limits?.find(a=>a.start<=s&&s<a.end)?.minimum||2));
                if(days.length<minimum){msg.textContent=t('Minimalna liczba nocy','Minimum nights','מינימום לילות')+' · '+minimum;return;}
                const session=customer.createSession(db,context);
                const {canSubmit,quote:q}=await session.preview(request);
                if(!el.isConnected||!alive())return;
                const latest=new FormData(form);
                if([...latest].some(([k,v])=>v!==fd.get(k))||[...fd].some(([k,v])=>v!==latest.get(k))){msg.textContent=labels.refresh;return;}
                if(!q.available||!canSubmit){msg.textContent=t('Brak dostępnej oferty. Sprawdź daty, dostępność i ceny.','No offer available. Check dates, availability and rates.','אין הצעה זמינה. בדקו תאריכים, זמינות ומחירים.');return;}
                if(q.allocation.length!==chosen.length||chosen.some(r=>!q.allocation.some(a=>a.room_type_id===r.id)))throw Error('Room mismatch');
                const money=n=>esc(new Intl.NumberFormat(lang,{style:'currency',currency:q.currency}).format(n));
                const total=t('Łącznie','Total','סך הכול');
                const dates=fmt(s)+' – '+fmt(e)+' · '+t('Liczba nocy','Nights','לילות')+' '+days.length+' · '+t('Goście','Guests','אורחים')+' '+(q.adults+q.child_ages.length);
                const how=q.mode==='A'?t('Po akceptacji partnera','After partner approval','לאחר אישור השותף'):
                  q.mode==='C'?t('Pełna płatność online','Full payment online','תשלום מלא באינטרנט'):
                  t('Opłata rezerwacyjna online','Booking fee online','דמי הזמנה באינטרנט');
                const split=q.mode==='C'?'':money(q.mode==='A'?q.gross-q.due_to_partner:q.due_now)+' · '+
                  t('U partnera','At the property','במקום האירוח')+' '+money(q.due_to_partner);
                msg.textContent='';
                report.innerHTML='<article>'+row(chosen.map(name).join(' + '),esc(dates),chip(t('Dostępny termin','Available','זמין')))+row(total,how+' '+split,'<strong>'+money(q.gross)+'</strong>')+'</article>';
                report.hidden=false;
                report.scrollIntoView({block:'nearest'});
              }
            }catch{if(el.isConnected)msg.textContent=labels.bad;}
            finally{submit.disabled=false;}
          };
        }});
    }
    function go(anchor=cal.anchor_date,mode=view) {
      cal.anchor_date=anchor;cal.deskView=mode;api.rerender();
    }
    function jump(){
      popup(labels.desk,`<form id="cehd-month"><label>${t('Wybierz miesiąc','Select month','בחירת חודש')}<input type="month" min="1900-01" max="2200-12" value="${from.slice(0,7)}" required></label>
      <button class="btn-primary" type="submit">${t('Pokaż','Show','הצגה')}</button></form>`,[],el=>{
        const f=el.querySelector('form');
        f.onsubmit=e=>{e.preventDefault();const m=f.querySelector('input').value;if(/^\d{4}-(0[1-9]|1[0-2])$/.test(m)){closeModal();go(m+'-01',view<=14?30:view);}};
      });
    }

    const detailsLabel=t('Więcej ustawień','More settings','הגדרות נוספות');
    const edit=t('Edytuj','Edit','עריכה');
    const lastImport=t('Ostatni import','Last import','ייבוא אחרון');
    const verifyLabel=t('Sprawdź konfigurację Stripe','Verify Stripe setup','בדיקת הגדרות Stripe');
    const action=(key,label,primary=false)=>btn(key,label,primary?'btn-primary':'btn-secondary');
    const row=(title,body,tail='')=>`<div class="dh-row"><div><strong>${title}</strong><small>${body}</small></div>${tail}</div>`;
    const hint=s=>`<div class="dh-hint">${s}</div>`;
    const chip=(s,ok=true)=>`<span class="dh-chip ${ok?'':'dh-attention'}">${s}</span>`;
    const more=k=>['section:'+k,detailsLabel];
    const roomImage=r=>`<div class="dh-photo">${photo(r)}</div>`;
    const roomList=()=>rooms.map((r,j)=>`<article class="dh-room">${roomImage(r)}<div><b>${name(r)}</b>
      <small>${r.effective_max_occupancy?t('Goście','Guests','אורחים')+' · '+esc(r.effective_max_occupancy)+' · ':''}${t('Zdjęcia','Photos','תמונות')} · ${r.gallery?.length||0}</small></div>
      <div class="cea-room-actions">${action('album:'+j,t('Zdjęcia','Photos','תמונות'),true)}${action('editRoom:'+j,edit)}</div></article>`).join('');
    const stampDate=d=>fmt(d,{day:'numeric',month:'short',year:'numeric'});
    const statusName=s=>({
      confirmed:t('Potwierdzona','Confirmed','אושרה'),cancelled:t('Anulowana','Cancelled','בוטלה'),
      expired:t('Wygasła','Expired','פג תוקף'),pending:t('Oczekująca','Pending','בהמתנה'),
      request_pending:t('Czeka na partnera','Awaiting partner','ממתינה לשותף'),
      payment_pending:t('Czeka na wpłatę','Awaiting payment','ממתינה לתשלום'),
      rejected:t('Odrzucona','Declined','נדחתה')
    })[s]||esc(String(s||'—').replaceAll('_',' '));
    const shortRoom=b=>(b.allocation||[]).map(r=>esc(Core.i18nText(r.room_name_i18n,lang))).filter(Boolean).join(' · ');
    async function refreshAfterPayment(button){
      if(state.workspace!==workspace)return;
      try{
        const next=await Repository.getBookingsPaymentsPresentation(id,{publishedRoomsV2:true,limit:state.historyLimit||100});
        if(state.workspace!==workspace)return;
        state.presentation=next;state.presentationError=null;
      }catch(error){
        if(state.workspace!==workspace)return;
        state.presentation=null;state.presentationError=error;
      }
      if(button.isConnected&&alive()){closeModal();handle('refresh');}
    }
    const removeStay=t('Usuń z panelu','Remove from admin','הסרה מהניהול');
    function removeDialog(order,back){
      const notice=t('Ta nieopłacona rezerwacja zniknie ze wszystkich list w panelu, również z archiwum. Nie można jej przywrócić z panelu. Zapis techniczny płatności pozostanie zachowany.',
        'This unpaid booking will disappear from all admin lists, including the archive. You cannot restore it from the dashboard. The payment audit trail is retained.',
        'ההזמנה שלא שולמה תוסר מכל רשימות הניהול, כולל הארכיון. לא ניתן לשחזר אותה מהלוח. תיעוד התשלום יישמר.');
      popup(removeStay+' · '+esc(order.id.slice(0,8)),hint(notice)+
        `<article><strong>${esc(api.title)}</strong><p>${stampDate(order.arrival_date)} → ${stampDate(order.departure_date)}</p>
          <small dir="ltr">${esc(order.booking_id)}</small></article>
          <button type="button" class="btn-primary" style="background:#ac283a;color:white" data-confirm-remove>${t('Usuń na stałe z panelu','Permanently remove from admin','הסרה לצמיתות מהניהול')}</button>
          <p role="status" data-remove-feedback></p>`,[[back,t('Wróć','Back','חזרה')]],el=>{
        const yes=el.querySelector('[data-confirm-remove]'),message=el.querySelector('[data-remove-feedback]');
        yes.onclick=async()=>{
          if(yes.disabled||!alive())return;
          yes.disabled=true;message.textContent=labels.loading;
          try{
            const db=await root.getSupabase();
            const {data,error}=await db.rpc('ce_admin_remove_unpaid_stay',{p_booking_id:order.booking_id,p_order_id:order.id});
            if(error||data!==true)throw Error();
            await refreshAfterPayment(yes);
          }catch{
            message.textContent=t('Nie potwierdzono usunięcia. Odśwież listę i sprawdź status.','Removal not confirmed. Refresh the list and check the status.','ההסרה לא אושרה. רעננו ובדקו את המצב.');
          }
        };
      });
    }
    function unpaidList(){
      const states={
        open:t('Oczekuje na wpłatę','Awaiting payment','ממתינה לתשלום'),
        held:t('Czasowa blokada','Temporary hold','חסימה זמנית'),
        processing:t('Płatność w toku','Payment in progress','תשלום בתהליך'),
        closed:t('Anulowana','Cancelled','בוטלה'),
        expired:t('Wygasła','Expired','פג התוקף'),
        payment_failed:t('Nieudana płatność','Payment failed','התשלום נכשל')
      };
      const abandon=t('Anuluj płatność','Cancel payment','ביטול התשלום');
      const explain=t('Otwarte płatności i ostatnie próby z 7 dni. Anulowanie zamyka płatność w Stripe i zwalnia ewentualną blokadę. Historia zostaje zachowana.',
        'Open payments and recent attempts from the last 7 days. Cancelling closes Stripe checkout and releases any temporary hold. History is kept.',
        'תשלומים פתוחים וניסיונות מהשבוע האחרון. ביטול סוגר את התשלום ומשחרר חסימה זמנית. ההיסטוריה נשמרת.');
      popup(unpaidTitle,hint(explain)+'<div data-payments aria-live="polite">'+labels.loading+'</div>',
        [['unpaid',labels.refresh],['bookings',labels.bookings]],async el=>{
          const node=el.querySelector('[data-payments]');
          try{
            const db=await root.getSupabase();
            const {data,error}=await db.rpc('ce_hotel_payment_list',{p_hotel:id});
            if(error||!Array.isArray(data))throw Error();
            if(!alive()||!node.isConnected)return;
            node.innerHTML=data.map((o,i)=>{
              const active=['open','processing','held'].includes(o.state);
              const apt=rooms.filter(r=>o.rooms.includes(r.id)).map(name).join(' · ');
              const due=new Intl.NumberFormat(lang,{style:'currency',currency:'EUR'}).format(o.due_now);
              return `<article>${row(apt||'7 Kamares',stampDate(o.arrival_date)+' → '+stampDate(o.departure_date),chip(states[o.state]||labels.unknown,!active))}
                <small dir="ltr">${esc(o.id.slice(0,8))} · ${esc(o.booking_id.slice(0,8))} · ${esc(due)}</small>
                ${active?`<p>${t('Płatność do','Pay by','לתשלום עד')} ${esc(stamp(o.expires_at))} · Europe/Nicosia</p>
                  ${o.ready?`<button type="button" class="btn-secondary" data-release="${i}">${abandon}</button>`:hint(t('Tworzenie płatności. Odśwież listę.','Creating checkout. Refresh the list.','הכנת תשלום. רעננו את הרשימה.'))}`:o.removable===true?`<p><button type="button" class="btn-secondary" style="color:#ac283a" data-remove-stay="${i}">${removeStay}</button></p>`:''}</article>`;
            }).join('')||hint(t('Brak nieopłaconych rezerwacji.','No unpaid bookings.','אין הזמנות שלא שולמו.'));
            node.querySelectorAll('[data-remove-stay]').forEach(button=>{
              button.onclick=()=>removeDialog(data[Number(button.dataset.removeStay)],'unpaid');
            });
            node.querySelectorAll('[data-release]').forEach(button=>{
              const order=data[Number(button.dataset.release)];
              button.onclick=()=>{
                const title=abandon+' · '+esc(order.id.slice(0,8));
                popup(title,hint(t('Zamknąć tę próbę płatności? Gość nie będzie mógł już jej opłacić.','Close this payment? The guest will no longer be able to pay for this attempt.','לבטל את התשלום? לא ניתן יהיה לשלם עבור הזמנה זו.'))+
                  `<article>${stampDate(order.arrival_date)} → ${stampDate(order.departure_date)}</article><button type="button" class="btn-primary" data-confirm-close>${abandon}</button><p role="status" data-close-feedback></p>`,
                  [['unpaid',t('Wróć','Back','חזרה')]],dialog=>{
                    const yes=dialog.querySelector('[data-confirm-close]');
                    const msg=dialog.querySelector('[data-close-feedback]');
                    yes.onclick=async()=>{
                      if(yes.disabled)return;
                      yes.disabled=true;msg.textContent=labels.loading;
                      try{
                        const res=await db.functions.invoke('hotels-stay-checkout',{body:{action:'cancel',order_id:order.id,token:null}});
                        if(res.error||res.data?.closed!==true)throw Error();
                        await refreshAfterPayment(yes);
                      }catch{
                        msg.textContent=t('Nie potwierdzono anulowania. Wróć do listy i sprawdź status.','Cancellation not confirmed. Go back and check the status.','הביטול לא אומת. חזרו ובדקו את מצב התשלום.');
                      }
                    };
                  });
              };
            });
          }catch{node.textContent=labels.bad;}
        });
    }
    async function readManual(a,b,ticket=null,accept=null){
      const db=await root.getSupabase();
      const {data,error}=await db.rpc('ce_review_reservations',{p_hotel:id,p_start:a,p_end:b,p_ticket:ticket,p_accept:accept});
      if(error||data?.hotel!==id||!Array.isArray(data.stays)||!Array.isArray(data.pending))throw Error(error?.message||'Unavailable');
      return data;
    }
    function reservationBadge(count){
      const badge=dom.querySelector('#ce-partner-reservations');
      if(!badge||!alive())return;
      badge.hidden=!count;badge.style.display=count?'inline-flex':'none';
      badge.textContent=count?labels.bookings+' · '+count:'';
    }
    function stayLine(s){
      const units=(s.rooms||[s.room]).map(key=>rooms.find(r=>r.id===key)).filter(Boolean).map(name).join(' + ');
      return `<p>${units} · <bdi>${esc(s.start)} → ${esc(s.end)}</bdi> · ${t('Goście','Guests','אורחים')} ${esc(String(s.guests))}
        ${s.total!=null?' · '+esc(new Intl.NumberFormat(lang,{style:'currency',currency:'EUR'}).format(s.total)):''}</p>`;
    }
    function manualCard(s){
      return `<article><strong dir="auto">${esc(s.name)}</strong> · ${t('Rezerwacja ręczna','Manual booking','הזמנה ידנית')}${stayLine(s)}</article>`;
    }
    function reservationInbox(el){
      const box=el.querySelector('[data-reservation-review]');
      if(!box||!paymentsEnabled)return;
      const current=()=>alive()&&state.modal===el&&box.isConnected;
      let busy=false;
      const titles={
        add:t('Nowa rezerwacja','New booking','הזמנה חדשה'),edit:t('Zmiana pobytu','Change stay','שינוי שהייה'),
        cancel:t('Anulowanie','Cancellation','ביטול'),web_edit:t('Prośba o zmianę','Change request','בקשת שינוי'),
        web_cancel:t('Prośba o anulowanie','Cancellation request','בקשת ביטול')
      };
      async function display(ticket=null,accept=null){
        if(!current()||busy)return;
        busy=true;
        if(ticket)api.setModalSaving(el,true);
        box.textContent=labels.loading;
        try{
          const data=await readManual(api.today(),add(api.today(),365),ticket,accept);
          if(!current())return;
          reservationBadge(data.pending.length);
          if(ticket){closeModal({force:true});handle('refresh');return;}
          const rows=data.stays.filter(s=>s.active);
          box.innerHTML=data.pending.map((q,i)=>`<article>
            <strong>${esc(q.partner)} · ${titles[q.action]}</strong><p dir="auto">${esc(q.name||'')} · #${esc(q.target)}</p>
            ${q.previous?`<small>${t('Poprzednio','Previously','בעבר')}</small>${stayLine(q.previous)}<small>${t('Po zmianie','Proposed','מוצע')}</small>`:''}
            ${stayLine(q)}
            ${[q.contact,q.email,q.notes,q.reason].filter(Boolean).map(v=>`<p dir="auto">${esc(v)}</p>`).join('')}
            ${q.online?hint(t('Najpierw obsłuż rezerwację w historii CyprusEye. Tutaj oznaczysz tylko zakończenie obsługi.','Manage this booking in CyprusEye history first. This only closes the request.','קודם טפלו בהזמנה בהיסטוריה. כאן רק סוגרים את הבקשה.')):''}
            <button type="button" class="btn-primary" data-approve="${i}">${q.online?t('Obsłużono','Mark handled','טופל'):t('Zatwierdź','Approve','אישור')}</button>
            <button type="button" class="btn-secondary" data-decline="${i}">${t('Odrzuć','Decline','דחייה')}</button></article>`).join('')+
            (rows.length?`<details><summary>${t('Pobyty ręczne w ciągu roku','Manual stays in the next year','הזמנות ידניות בשנה הקרובה')} · ${rows.length}</summary>${rows.map(manualCard).join('')}</details>`:'');
          box.querySelectorAll('button').forEach(button=>button.onclick=()=>{
            const yes=button.hasAttribute('data-approve');
            const q=data.pending[Number(button.dataset.approve??button.dataset.decline)];
            if(q&&root.confirm([button.textContent,titles[q.action],q.name||q.target,q.start+' → '+q.end].join(' · ')+'?'))
              void display(q.ticket,yes);
          });
        }catch(error){
          if(current())box.textContent=String(error.message).includes('use_existing_cancellation_first')?
            t('Najpierw anuluj w historii rezerwacji.','Cancel in booking history first.','בטלו בהיסטוריית ההזמנות תחילה.'):
            t('Sprawdź dostępność i odśwież przed kolejną próbą.','Check availability and refresh before retrying.','בדקו זמינות ורעננו לפני ניסיון חוזר.');
        }finally{busy=false;if(ticket&&current())api.setModalSaving(el,false);}
      }
      void display();
    }

    function bookingList(){
      const find=t('Szukaj po numerze, dacie lub apartamencie','Search by reference, date or apartment','חיפוש לפי מספר, תאריך או דירה');
      popup(labels.bookings,`<div data-reservation-review></div><input type="search" data-find aria-label="${find}" placeholder="${find}">
        <div class="dh-seg"><button type="button" aria-pressed="true" data-filter="up">${infoTitle}</button>
        <button type="button" aria-pressed="false" data-filter="all">${t('Ostatnie','Latest','אחרונות')} (${bookings?.length||0})</button></div><div data-rows></div>`,
        [...(paymentsEnabled?[['unpaid',unpaidTitle]]:[]),['section:bookings',t('Pełna historia i anulowanie','History & cancellations','היסטוריה וביטולים')]],el=>{
          reservationInbox(el);
          const input=el.querySelector('[data-find]'),list=el.querySelector('[data-rows]');
          let choice=upcoming;
          function draw(){
            const term=input.value.trim().toLowerCase();
            const rows=choice.filter(b=>[b.reference,b.arrival_date,b.departure_date,shortRoom(b),stampDate(b.arrival_date),statusName(b.status)].join(' ').toLowerCase().includes(term));
            list.innerHTML=rows.map((b,i)=>`<button type="button" data-stay="${i}" class="dh-book"><span><b>${stampDate(b.arrival_date)} → ${stampDate(b.departure_date)}</b><small>${shortRoom(b)||esc((b.reference||'').slice(0,12))}</small></span>${chip(statusName(b.status),b.status==='confirmed')} ${icon('ChevronRight')}</button>`).join('')||
              hint(bookings?term?t('Brak wyników','No matches','אין תוצאות'):labels.empty:labels.bad);
            list.querySelectorAll('[data-stay]').forEach(b=>b.onclick=()=>reservation(rows[+b.dataset.stay]));
          }
          el.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{
            choice=b.dataset.filter==='all'?bookings||[]:upcoming;
            el.querySelectorAll('[data-filter]').forEach(k=>k.setAttribute('aria-pressed',String(k===b)));draw();
          });
          input.oninput=draw;draw();
        });
    }
    function reservation(b){
      popup(labels.bookings,
        `<article>${chip(statusName(b.status),b.status==='confirmed')}<h3>${shortRoom(b)||esc(api.title)}</h3>${row(t('Przyjazd','Arrival','הגעה'),stampDate(b.arrival_date))}${row(t('Wyjazd','Departure','עזיבה'),stampDate(b.departure_date))}
        ${row(t('Goście','Guests','אורחים'),esc(b.guest_count??'—'))}</article>
        <details><summary>${t('Numer, rozliczenie i szczegóły','Reference, amounts and details','מספר, סכומים ופרטים')}</summary>${api.card(b,false)}</details>`,
        [['bookings',labels.bookings]],async el=>{
          api.bindCancel(el);
          if(!paymentsEnabled||!['cancelled','rejected'].includes(b.status)||!b.booking_id||!b.reference||b.booking_id===b.reference)return;
          try{
            const db=await root.getSupabase();
            const {data,error}=await db.rpc('ce_admin_can_remove_stay',{p_order_id:b.reference});
            if(error||data!==true||!alive()||!el.isConnected)return;
            const remove=document.createElement('button');
            remove.type='button';remove.className='btn-secondary';remove.style.color='#ac283a';remove.textContent=removeStay;
            remove.onclick=()=>removeDialog({...b,id:b.reference},'bookings');
            el.querySelector('.cehd-box').append(remove);
          }catch{/* No deletion action unless the server verifies this order. */}
        });
    }
    function rateInbox(overlay){
      const box=overlay.querySelector('[data-rate-review]');
      const current=()=>alive() && state.modal===overlay && box?.isConnected;
      let busy=false;
      async function display(ticket=null,accept=null){
        if(!current()||busy)return;
        busy=true;
        if(ticket)api.setModalSaving(overlay,true);
        box.textContent=labels.loading;
        try{
          const data=await getRateInbox(ticket,accept);
          if(!current())return;
          rateBadge(data.pending.length);
          const title=t('Sezony i wyjątki','Seasons and exceptions','עונות וחריגים');
          const line=d=>{
            const unit=rooms.find(r=>r.id===d.room);
            return `<article><strong>${esc(unit?name(unit):d.room)} · ${esc(d.label||t('Wybrane daty','Specific dates','תאריכים נבחרים'))}</strong>
            <p><bdi>${esc(fmt(d.start))} – ${esc(fmt(add(d.end,-1)))}</bdi> · ${d.amount!=null?esc(new Intl.NumberFormat(lang,{style:'currency',currency:'EUR'}).format(d.amount)):t('Cena z cennika','Inherited price','מחיר קיים')}
            · ${t('Min. nocy','Min. nights','מינ׳ לילות')} ${esc(String(d.minimum??'–'))}</p></article>`;
          };
          box.innerHTML=(data.rules.length||data.pending.length)?`<h3>${title}</h3>
            ${hint(t('Zakres obejmuje pierwszą i ostatnią noc. Cena stała dotyczy wszystkich gości i długości pobytu. Wybrane daty mają pierwszeństwo. Minimum dotyczy dnia przyjazdu.','Dates include the last night. Fixed rates cover all occupancies and stay lengths. Specific dates take priority. Minimum applies at arrival.','כולל הלילה האחרון. מחיר קבוע לכל הרכב ומשך שהייה. תאריכים נבחרים קודמים לעונה. המינימום חל בהגעה.'))}
            ${data.pending.map((q,i)=>`<article><strong>${esc(q.partner)} · ${q.detail.remove?t('Usunięcie','Removal','מחיקה'):q.detail.id?t('Zmiana','Update','שינוי'):t('Nowa reguła','New rule','כלל חדש')}</strong>
              ${line(q.detail)}<button type="button" class="btn-primary" data-yes="${i}">${t('Zatwierdź','Approve','אישור')}</button>
              <button type="button" class="btn-secondary" data-no="${i}">${t('Odrzuć','Decline','דחייה')}</button></article>`).join('')}
            ${data.rules.map(line).join('')}<h3>${t('Ceny bazowe','Base rates','תעריפי בסיס')}</h3>`:'';
          box.querySelectorAll('button').forEach(button=>button.onclick=()=>{
            const yes=button.dataset.yes!=null;
            const q=data.pending[Number(button.dataset.yes??button.dataset.no)];
            if(q)display(q.id,yes);
          });
        }catch{
          if(current())box.textContent=t('Nie udało się potwierdzić zmian cen. Odśwież panel.','Could not verify rate changes. Refresh the panel.','לא ניתן לאמת שינויים במחיר. רעננו את העמוד.');
        }finally{busy=false;if(ticket&&current())api.setModalSaving(overlay,false);}
      }
      void display();
    }
    async function getRateInbox(ticket=null,accept=null){
      const db=await root.getSupabase();
      const {data,error}=await db.rpc('ce_review_rate_calendar',{p_hotel:id,p_ticket:ticket,p_accept:accept});
      if(error||data?.hotel!==id||!Array.isArray(data.pending)||!Array.isArray(data.rules))throw Error('Rate calendar unavailable');
      return data;
    }
    function rateBadge(count){
      const badge=dom.querySelector('#ce-partner-rates');
      if(!badge||!alive())return;
      badge.hidden=!count;badge.style.display=count?'inline-flex':'none';
      badge.textContent=count?labels.pricing+' · '+count:'';
    }
    function rates(){
      const rows=api.tiers();
      const canEdit=rows.length===54 && state.reviewedPricingControl && !state.reviewedPricingError &&
        !state.reviewedPricingLoading && !state.pricingControlLoading && !state.pricingControlError;
      const guest=t('Liczba gości','Guests','אורחים');
      const guests=[...new Set(rows.map(r=>r.guest_count))].sort((a,b)=>a-b);
      popup(labels.pricing,rows.length?
        `<section data-rate-review></section><label>${guest}<select data-guests>${guests.map(g=>`<option value="${g}" ${g===2?'selected':''}>${g}</option>`).join('')}</select></label>
        <div data-rates></div>${hint(t('Ceny bazowe za noc dla wybranej liczby gości. Aby poznać cenę na konkretne daty, wybierz „Sprawdź pobyt”.','Base rates per night for this party size. Use Check stay for specific dates.','מחירי בסיס ללילה לפי אורחים. לבדיקת תאריכים בחרו בדיקת שהייה.'))}`:hint(labels.bad),
        [...(canEdit?[['editRates',t('Zmień ceny','Edit rates','עדכון מחירים')]]:[]),...(loaded?[['quote',labels.quote]]:[]),more('pricing')],el=>{
          rateInbox(el);
          const input=el.querySelector('[data-guests]');if(!input)return;
          input.onchange=()=>{
            const guests=+input.value;
            el.querySelector('[data-rates]').innerHTML=rooms.map(room=>{
              const list=rows.filter(r=>r.guest_count===guests&&r.room_type_id===room.id);
              return `<article><div class="dh-room">${roomImage(room)}<b>${name(room)}</b></div>${list.map((r,i)=>{
                const next=list[i+1]?.minimum_nights;
                const band=next===undefined?r.minimum_nights+'+':next===r.minimum_nights+1?r.minimum_nights:r.minimum_nights+'–'+(next-1);
                const price=new Intl.NumberFormat(lang,{style:'currency',currency:r.currency}).format(r.before_price);
                return row(t('Liczba nocy','Nights','לילות')+' · '+band,'',`<strong>${esc(price)}</strong>`);
              }).join('')||'—'}</article>`;
            }).join('');
          };input.onchange();
        });
    }
    function finances(){
      const render=async el=>{
        const area=el.querySelector('[data-proof]'),verify=el.querySelector('[data-verify]');
        const update=()=>{area.innerHTML=paymentHtml||labels.bad;};
        if(!paymentHtml)await paymentQuery;
        update();
        verify.disabled=false;
        verify.onclick=async()=>{
          if(verify.disabled)return;
          verify.disabled=true;const result=el.querySelector('[role=status]');result.textContent=labels.loading;
          try{
            const checked=await Repository.verifyStripePlatformConfiguration();
            if(!alive()||!el.isConnected)return;
            state.capabilityLifecycle=checked.lifecycle;
            await stripe();update();
            result.textContent=t('Konfiguracja serwera jest gotowa.','The platform setup is ready.','הגדרות השרת מוכנות.');
          }catch{result.textContent=t('Weryfikacja nie powiodła się. Zamknij okno i odśwież dane.','Verification failed. Close this window and refresh the data.','הבדיקה נכשלה. סגרו ורעננו.');}
        };
      };
      popup('Stripe Connect',`<div data-proof>${labels.loading}</div>
        <div class="dh-line"><button type="button" class="btn-primary" data-verify disabled>${verifyLabel}</button><span role="status"></span></div>`,
        [['section:partner',t('Dostęp partnera','Partner access','הרשאות שותף')],['section:payments',t('Rozliczenia','Payment history','תשלומים')]],render);
    }
    const stayLabels = {
      arrival:t('Zameldowanie','Check-in','כניסה'), departure:t('Wymeldowanie','Check-out','עזיבה'),
      children:t('Dzieci','Children','ילדים'), cancellation:t('Anulowanie','Cancellation','ביטולים'),
      house:t('Zasady obiektu','House rules','כללי הבית'), included:t('W cenie','Included','כלול'),
      block:labels.lock, release:t('Odblokuj termin','Unblock dates','פתיחת תאריכים')
    };
    function guestNotes(body) {
      return Object.entries(body || {}).map(([key,languages])=>Object.entries(languages).map(([locale,value])=>
        `<p style="white-space:pre-wrap;overflow-wrap:anywhere"><strong>${esc(stayLabels[key])} · ${esc(locale.toUpperCase())}</strong><br><span dir="auto">${esc(value)}</span></p>`
      ).join('')).join('');
    }
    const stayInbox = async (ticket=null,accept=null)=>{
      const db=await root.getSupabase();
      const {data,error}=await db.rpc('ce_review_stay_desk',{p_hotel:id,p_ticket:ticket,p_accept:accept});
      if(error || data?.hotel!==id || !Array.isArray(data.pending))throw Error('Stay review not verified');
      return data;
    };
    function showPendingCount(count) {
      const badge=dom.querySelector('#ce-partner-stays');
      if(!badge || !alive())return;
      badge.hidden=!count;
      badge.style.display=count?'inline-flex':'none';
      badge.textContent=count? t('Zmiany partnerów','Partner changes','שינויי שותפים')+' · '+count:'';
    }
    function stayReview(overlay) {
      const area=overlay.querySelector('[data-stay-review]');
      const current=()=>alive() && state.modal===overlay && area?.isConnected;
      let busy=false;
      async function display(ticket=null,accept=null){
        if(!current() || busy)return;
        busy=true;
        if(ticket)api.setModalSaving(overlay,true);
        area.textContent=labels.loading;
        try{
          const data=await stayInbox(ticket,accept);
          if(!current())return;
          showPendingCount(data.pending.length);
          const live=guestNotes(data.rules?.body);
          area.innerHTML=`<h3>${t('Informacje dla gości','Guest information','מידע לאורחים')}</h3>
            ${live ? `<details><summary>${t('Opublikowane','Published','פורסם')}</summary>${live}</details>` : ''}
            ${data.pending.map((q,i)=>{
              const d=q.detail;
              return `<article><strong>${esc(q.partner)} · ${q.kind==='notes'?labels.booking_setup:esc(stayLabels[q.kind])}</strong>
                ${q.kind==='notes' ? hint(t('Po akceptacji te teksty zastąpią obecne informacje dla gości.','Approval replaces all current guest notes with the texts below.','אישור יחליף את כל המידע הקיים.'))+(guestNotes(d)||esc(t('Usuń wszystkie teksty','Remove all notes','מחיקת כל ההערות'))) :
                  `<p>${esc(Core.i18nText(q.room,lang))}<br><bdi>${esc(d.start)} → ${esc(d.end)}</bdi> · ${t('bez nocy wyjazdu','checkout night excluded','ללא ליל עזיבה')}<br>${esc(d.reason)}</p>`}
                <button class="btn-primary" data-approve="${i}">${t('Zatwierdź','Approve','אישור')}</button>
                <button class="btn-secondary" data-decline="${i}">${t('Odrzuć','Decline','דחייה')}</button></article>`;
            }).join('') || hint(t('Brak zmian do akceptacji.','No pending changes.','אין שינויים לאישור.'))}`;
          area.querySelectorAll('button').forEach(button=>button.onclick=()=>{
            const entry=data.pending[Number(button.dataset.approve??button.dataset.decline)];
            if(entry && current() && !busy && root.confirm(button.textContent+' · '+entry.partner+'?'))void display(entry.id,button.hasAttribute('data-approve'));
          });
          if(ticket && accept && loaded)await load().catch(()=>{if(alive())get('#grid').textContent=labels.bad;});
        }catch{if(current())area.textContent=labels.bad;}
        finally {busy=false;if(ticket && current())api.setModalSaving(overlay,false);}
      }
      void display();
    }

    function approvalEditor(overlay) {
      const area=overlay.querySelector('[data-ce-approval]');
      const label=t('Akceptacja administratora','Admin approval','אישור מנהל');
      const current=()=>alive()&&state.modal===overlay&&area.isConnected;
      let busy=false;
      async function update(previous=null){
        if(busy||!current())return;
        busy=true;
        area.setAttribute('aria-busy','true');
        area.textContent=labels.loading;
        if(previous)api.setModalSaving(overlay,true);
        try{
          const db=await root.getSupabase();
          if(!current())return;
          const params={p_hotel:id};
          if(previous)Object.assign(params,{p_partner:previous.partner_id,p_version:previous.permission_version,
            p_revision:previous.revision,p_required:!previous.approval_required});
          const {data:v,error}=await db.rpc('ce_hotel_approval',params);
          if(!current())return;
          if(error||v?.hotel_id!==id||!v.partner_id||!v.assignment_id||!v.name||
              !Number.isSafeInteger(v.permission_version)||typeof v.approval_required!=='boolean'||
              (!v.approval_required&&!v.revision)||
              (previous&&(v.partner_id!==previous.partner_id||v.assignment_id!==previous.assignment_id||
               v.approval_required!==params.p_required||!v.revision||v.revision===previous.revision)))throw Error('approval');
          const on=v.approval_required;
          const status=on?t('Włączona','On','פעיל'):t('Wyłączona','Off','כבוי');
          const help=on?t('Zmiany wymagające akceptacji trafiają do administratora.','Changes that require approval go to the admin for review.','שינויים הדורשים אישור מועברים למנהל לבדיקה.'):
            t('Partner publikuje zmiany w ramach swoich uprawnień bez czekania na akceptację.','The partner can publish permitted changes without waiting for approval.','השותף יכול לפרסם שינויים במסגרת ההרשאות שלו ללא המתנה לאישור.');
          area.innerHTML=row(label,esc(v.name),`<button type="button" class="btn-secondary" role="switch" aria-label="${label}" aria-checked="${on}" aria-describedby="ce-approval-help">${status}</button>`)+
            `<p id="ce-approval-help">${help}</p><small>${t('Dotyczy tylko tego obiektu. Wcześniejsze zgłoszenia nadal wymagają decyzji.','Applies to this property only. Existing requests still need a decision.','חל רק על נכס זה. בקשות קודמות עדיין ממתינות להחלטה.')}</small><div data-confirm-approval></div>`;
          const button=area.querySelector('[role=switch]');
          const confirm=area.querySelector('[data-confirm-approval]');
          button.onclick=()=>{
            if(!on)return update(v);
            button.disabled=true;
            confirm.innerHTML=`<p>${t('Zezwolić na publikację wszystkich dozwolonych zmian, w tym zdjęć i cen, bez akceptacji?','Allow all permitted changes, including photos and prices, to go live without admin approval?','לאפשר לכל השינויים המורשים, כולל תמונות ומחירים, להתפרסם ללא אישור מנהל?')}</p>
              <div class="dh-line"><button type="button" class="btn-secondary">${t('Anuluj','Cancel','ביטול')}</button>
              <button type="button" class="btn-primary" data-allow-direct>${t('Zezwól na publikację','Allow direct publishing','אישור פרסום ישיר')}</button></div>`;
            confirm.querySelector('button').onclick=()=>{confirm.replaceChildren();button.disabled=false;button.focus();};
            confirm.querySelector('[data-allow-direct]').onclick=()=>update(v);
            confirm.querySelector('button').focus();
          };
          if(previous)button.focus();
        }catch{
          if(!current())return;
          area.innerHTML=`<p role="alert">${t('Nie udało się potwierdzić ustawienia. Sprawdź aktualny stan.','Could not verify the setting. Check the current status.','לא ניתן לאמת את ההגדרה. בדקו את המצב הנוכחי.')}</p><button type="button" class="btn-secondary">${labels.refresh}</button>`;
          area.querySelector('button').onclick=()=>update();
        }finally{
          busy=false;area.removeAttribute('aria-busy');
          if(previous&&current())api.setModalSaving(overlay,false);
        }
      }
      void update();
    }
    function pane(key) {
      switch(key){
        case 'rooms':popup(labels.rooms,roomList(),[['addRoom',t('Dodaj apartament','Add apartment','הוספת דירה')],more('rooms')]);break;
        case 'content':{
          const gallery=Core.normalizeGallery(property.photos).filter(s=>/^(https:\/\/|\/[^/])/.test(s));
          popup(labels.content,`${state.roomPhotoProposals?.length||state.partnerPropertyProposals?.proposals?.length?action('section:overview',t('Rozpatrz zmiany partnera','Review partner changes','בדיקת שינויים')):''}<article><h3>${esc(api.title)}</h3><small>${esc(property.city)} · ${gallery.length} ${t('zdjęć','photos','תמונות')}</small>
          <div class="dh-pics">${gallery.map(url=>`<img loading="lazy" src="${attr(url)}" alt="">`).join('')}</div>
          ${action('media',t('Zdjęcia obiektu','Property photos','תמונות הנכס'),true)}</article>${roomList()}`,[['section:overview',t('Dane i opisy obiektu','Property details & descriptions','פרטי הנכס')]]);break;
        }
        case 'pricing':rates();break;
        case 'partner':{
          const team=stripeView.partners;
          popup(labels.partner,`<article data-ce-approval aria-live="polite"></article><article>${row(t('Właściciel oferty','Listing owner','בעל הנכס'),esc(property.owner_partner?.name||'—'))}
          ${team.map(p=>row(t('Obsługa rezerwacji','Booking management','ניהול הזמנות'),esc(p.partner?.name||api.partnerName(p)||'—'))).join('')}</article>
          ${hint(t('Każda firma łączy własne konto Stripe w panelu partnera. Tutaj sprawdzisz jej uprawnienia.','Each company connects its Stripe account in its partner portal. Check its permissions here.','כל עסק מחבר את החשבון שלו בפורטל השותף. כאן בודקים הרשאות.'))}`,
          [['stripe','Stripe Connect'],['section:partner',t('Zarządzaj dostępem','Manage access','ניהול גישה')]],approvalEditor);break;
        }
        case 'booking_setup':{
          const c=state.h3Configuration&&!state.h3ConfigurationError?Core.normalizeH3Configuration(state.h3Configuration):null;
          popup(labels.booking_setup,`<section data-stay-review></section>`+(c?`<article>${row(t('Minimalny pobyt','Minimum stay','שהייה מזערית'),t('Liczba nocy','Nights','לילות'),chip(esc(c.property.minimum_stay_nights??'—')))}
          ${rooms.map(r=>row(name(r),t('Maksymalna liczba gości','Maximum guests','מספר אורחים מרבי'),esc(r.effective_max_occupancy??'—'))).join('')}</article>
          ${hint(t('Sprawdź warunki na wybrane daty przed zmianą zasad.','Check a stay for your dates before changing the rules.','בדקו שהייה בתאריכים הרצויים לפני שינוי הכללים.'))}`:hint(labels.bad)),
          [...(c?[['rules',t('Edytuj zasady','Edit policies','עריכת כללים')]]:[]),...(loaded?[['quote',labels.quote]]:[]),more('booking_setup')],stayReview);break;
        }
        case 'activity':popup(labels.activity,`<article>${(workspace.activity||[]).map(e=>row(esc(String(e.action||'').replaceAll('_',' ')),esc(String(e.entity_type||'').replaceAll('_',' '))+' · '+esc(e.source||''),esc(stamp(e.created_at)))).join('')||t('Brak zmian','No activity','אין שינויים')}</article>`,[more('activity')]);break;
        case 'advanced':popup(labels.advanced,
          `<div class="dh-tools">${tools.map(([k,i,label,summary])=>btn('section:'+k,
            `<span class="dh-icon">${icon(i)}</span><span><b>${label}</b><small>${summary}</small></span>${icon('ChevronRight')}`,'dh-tool')).join('')}</div>`,
          [['desk',labels.title]]);break;
      }
    }

    function editAlbum(room=null){
      if(!alive())return;
      if(!root.CEHotelAlbum){
        if(!room)api.media();else api.room(room.id);
        return;
      }
      const pending=room?(state.roomPhotoProposals||[]).some(p=>p.room_id===room.id):
        (state.partnerPropertyProposals?.proposals||[]).some(p=>p.status==='pending_admin_review');
      const title=t('Zdjęcia','Photos','תמונות')+' · '+(room?(Core.i18nText(room.name_i18n,lang)||room.code):api.title);
      if(pending){
        popup(title,hint(t('Najpierw rozpatrz zmiany partnera.','Review the partner’s changes first.','תחילה יש לבדוק את שינויי השותף.')),
          [['section:overview',t('Sprawdź zmiany','Review changes','בדיקת שינויים')]]);
        return;
      }
      const initial=Core.normalizeGallery(room?room.gallery:property.photos);
      const files=new Map(),uploaded=new Map();
      const version=Number(state.contentControl?.operational_profile?.version||0);
      const publish=t('Zapisz i opublikuj','Save and publish','שמירה ופרסום');
      const review=t('Sprawdź zmiany','Review changes','בדיקת שינויים');
      const failed=t('Nie udało się potwierdzić zapisu. Odśwież panel i sprawdź galerię.','Could not verify the save. Refresh and check this album.','לא ניתן לאמת את השמירה. רעננו ובדקו את הגלריה.');
      openModal({title,className:'cehd-popup',body:`<div class="cea-admin" dir="${lang==='he'?'rtl':'ltr'}">
        <div class="cea-toolbar"><label>${t('Dodaj zdjęcia','Add photos','הוספת תמונות')}
          <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif"></label>
          <small>JPG, PNG, WebP, AVIF · 20 MB · ${t('do 30 nowych zdjęć','up to 30 new photos','עד 30 תמונות חדשות')}</small></div>
        <div data-album-list></div>
        <div role="alert"></div></div>`,
        footer:`<span role="status" data-album-status></span><button type="button" class="btn-primary" data-album-save disabled>${review}</button>`,
        onClose(){for(const url of files.keys())URL.revokeObjectURL(url);},
        onReady(overlay){
          const body=overlay.querySelector('.cea-admin'),input=body.querySelector('input');
          const msg=overlay.querySelector('[data-album-status]'),error=body.querySelector('[role=alert]');
          const save=overlay.querySelector('[data-album-save]');
          let reviewed=false,busy=false;
          function changes({photos,cover}){
            reviewed=false;save.textContent=review;error.textContent='';msg.textContent='';
            save.disabled=JSON.stringify(photos)===JSON.stringify(initial)&&(room!=null||cover===(property.cover_image_url||null));
          }
          const editor=root.CEHotelAlbum.mount(body.querySelector('[data-album-list]'),{
            lang,urls:initial,available:room?Core.normalizeGallery(property.photos):[],
            property:!room,cover:room?null:property.cover_image_url,onChange:changes
          });
          input.onchange=()=>{
            try{
              const selected=api.validateSelectedImages(input.files);
              if(selected.length)editor.add(selected.map(f=>{const url=URL.createObjectURL(f);files.set(url,f);return url;}));
            }catch(err){msg.textContent=err.message;}
            input.value='';
          };
          save.onclick=async()=>{
            if(busy||!alive()||state.modal!==overlay)return;
            const {photos,cover}=editor.get();
            const added=photos.filter(u=>!initial.includes(u)).length,removed=initial.filter(u=>!photos.includes(u)).length;
            const fresh=photos.filter(u=>files.has(u)&&!uploaded.has(u));
            if(fresh.length>30||photos.length>50){
              msg.textContent=t('Za dużo zdjęć','Too many photos','יותר מדי תמונות')+' · max '+(fresh.length>30?30:50);return;
            }
            if(!reviewed){
              msg.textContent=t('Po zmianach','After changes','אחרי השינויים')+' · '+photos.length+'  (+'+added+' / −'+removed+')';
              save.textContent=publish;reviewed=true;return;
            }
            busy=true;api.setModalSaving(overlay,true);body.inert=true;save.disabled=true;
            msg.textContent=t('Zapisuję…','Saving…','שומר…');
            let writing=false;
            try{
              if(fresh.length){
                const media=window.HotelsV2AdminMedia, batch=fresh.map(u=>files.get(u));
                const urls=room?await media.uploadRoomGallery(property.slug,room.id,batch):await media.uploadPropertyGallery(property.slug,batch);
                if(urls.length!==fresh.length)throw Error('upload');
                fresh.forEach((url,i)=>uploaded.set(url,urls[i]));
              }
              if(!alive()||state.modal!==overlay)return;
              const resolve=u=>uploaded.get(u)||u;
              const final=photos.map(resolve);
              writing=true;
              if(room){
                await Repository.saveRoomAlbum(id,room.id,room.version,initial,final);
              }else{
                await Repository.applyPropertyControlPlan({
                  contract_version:'hotels_v2_admin_b_property_control_v1',hotel_id:id,
                  expected_property_updated_at:property.updated_at,reviewed_at:new Date().toISOString(),
                  expected_operational_profile_version:version,
                  expected_original:{photos:initial,cover_image_url:property.cover_image_url||null},
                  payload:{photos:final,cover_image_url:resolve(cover)}
                },Core.newUuid());
              }
              if(state.modal!==overlay)return;
              closeModal({force:true});
              api.toast(t('Zapisano zdjęcia','Photos saved','התמונות נשמרו'),'success');
              await api.reload();
            }catch(err){
              msg.textContent=writing&&err?.code==='57014'
                ?t('Upłynął czas zapisu. Zmiany wycofano. Spróbuj ponownie.','Save timed out. No changes were made. Please try again.','הזמן לשמירה הסתיים. השינויים בוטלו. נסו שוב.')
                :writing&&(err?.isStale||err?.code==='PT409')
                ?t('Galeria zmieniła się podczas edycji. Odśwież panel przed kolejnym zapisem.','The album changed during editing. Refresh before saving again.','האלבום השתנה בזמן העריכה. רעננו לפני שמירה נוספת.')
                :writing?failed:t('Nie udało się przesłać zdjęć. Sprawdź pliki.','Upload failed. Check the selected files.','העלאה נכשלה. בדקו את הקבצים.');
              save.textContent=review;reviewed=false;
            }finally{
              busy=false;api.setModalSaving(overlay,false);body.inert=false;save.disabled=false;
            }
          };
        }
      });
    }
    function handle(key) {
      if(!alive())return;
      const [k,x,y,z]=key.split(':');
      switch(k){
        case 'back': api.closeWorkspace();break;
        case 'desk':go();break;
        case 'refresh':cal.deskSyncAt=0;go();break;
        case 'today':go(api.today());break;
        case 'jump':jump();break;
        case 'view':go(cal.anchor_date,Number(x));break;
        case 'prev':case 'next':{
          const n=k==='prev'?-1:1;
          go(view<=14?add(from,n*view):month(from,n*(view===60?2:1)));break;
        }
        case 'day':showDays(x,add(x,1),y===''?null:+y);break;
        case 'span':showDays(y,z,+x);break;
        case 'reservation':reservation(upcoming[+x]);break;
        case 'bookings':bookingList();break;
        case 'unpaid':if(paymentsEnabled)unpaidList();break;
        case 'section':if(tools.some(([id])=>id===x))api.section(x);break;
        case 'rules':api.rules();break;
        case 'media':editAlbum();break;
        case 'album':if(rooms[+x])editAlbum(rooms[+x]);break;
        case 'addRoom':api.room();break;
        case 'editRoom':api.room(rooms[+x].id);break;
        case 'editRates':api.editRates(null);break;
        case 'distribution':case 'calendar':api.section(k);break;
        case 'runSync':if(cal.external_calendar?.provider_capability?.manual_sync_available&&sources.some(s=>s.id===x&&s.is_enabled))api.sync(x);break;
        case 'quote':case 'lock':stay(k,x,y,z?Number(z):0);break;
        case 'sync':showFeed();break;
        case 'stripe':case 'payments':finances();break;
        case 'help':popup(labels.help,`<p>${t('Kliknij noc, aby sprawdzić zajętość lub przygotować blokadę. Kolor pokazuje status nocy. Białe pola wymagają jeszcze sprawdzenia taryfy i długości pobytu.','Select a night to inspect it or prepare a block. Colour shows occupancy. White cells still require a rate and stay-length check.','בחרו לילה לבדיקת תפוסה או חסימה. לילות לבנים עדיין דורשים בדיקת מחיר ואורך שהייה.')}</p>
          <p>${t('Booking.com przesyła zajęte terminy przez iCal. Każdy apartament ma osobny link zwrotny.','Booking.com imports show occupied nights. Each apartment has its own return link.','יומני Booking.com מציגים לילות תפוסים. לכל דירה קישור נפרד.')}</p>`,[['sync'],['advanced']]);break;
        default:pane(k);
      }
    }
    dom.addEventListener('click',e=>{const b=e.target.closest('button[data-hd]');if(b&&!b.disabled)handle(b.dataset.hd);});
    if(detail){
      get('#dh-jump').onchange=e=>handle('section:'+e.target.value);
      get('.dh-topic h1').focus({preventScroll:true});
      sources=cal.external_calendar?.sources||[];
      synced=!!cal.external_calendar&&!cal.external_calendar_error;
    }else{
      for(const b of dom.querySelectorAll('[data-hd="sync"]'))b.disabled=true;
      load().catch(()=>{if(alive())get('#grid').textContent=labels.bad;});
    }
    const flip=get('#policy-switch'),notice=get('#policy-readout');
    let policy=null;
    async function updatePolicy(change=false){
      if(!flip||!notice||(change&&(!policy||flip.disabled)))return;
      flip.disabled=true;flip.setAttribute?.('aria-busy','true');
      notice.textContent=labels.loading;
      const previous=policy;
      try{
        const db=await root.getSupabase();
        const {data:v,error}=await db.rpc('ce_hotel_auto_policy',{p_hotel:id,p_enabled:change?!previous.enabled:null,p_revision:change?previous.revision:null});
        if(!alive())return;
        if(error||v?.hotel_id!==id||typeof v.enabled!=='boolean'||typeof v.stripe!=='boolean'||typeof v.gates!=='boolean'
            ||!Number.isSafeInteger(v.revision)||!Array.isArray(v.rooms)
            ||(change&&(v.enabled===previous.enabled||v.revision!==previous.revision+1)))throw Error('Policy read');
        policy=v;
        flip.setAttribute('aria-checked',String(v.enabled));
        flip.textContent=v.enabled?t('Włączone','On','פעיל'):t('Wyłączone','Off','כבוי');
        const ready=rooms.filter(r=>v.rooms.some(x=>x.id===r.id&&x.ready===true)).length;
        const manual=t('Partner akceptuje zapytania.','The partner reviews requests.','השותף מאשר בקשות.');
        const full=t('Cała kwota online przez Stripe.','Full payment online via Stripe.','תשלום מלא דרך Stripe.');
        const fee=t('Opłata CyprusEye online, reszta u partnera.','CyprusEye fee online, balance at the property.','דמי הזמנה ל־CyprusEye באינטרנט והיתרה במקום האירוח.');
        const safety=t('Niezweryfikowane daty wymagają akceptacji partnera.','Unverified dates require partner approval.','תאריכים ללא אימות דורשים אישור מהשותף.');
        notice.textContent=!v.enabled?manual:!v.gates||!ready?
          t('Oczekiwanie na gotowość kalendarza lub płatności. ','Waiting for calendar or payment readiness. ','ממתינים לאימות היומן או התשלום. ')+manual:
          ready+'/'+rooms.length+' · '+(v.stripe?full:fee)+' '+safety;
        flip.disabled=false;
      }catch{
        if(!alive())return;
        policy=null;
        notice.textContent=t('Nie udało się potwierdzić ustawienia. Odśwież panel.','Could not verify this setting. Refresh the panel.','לא ניתן לאמת את ההגדרה. רעננו את הלוח.');
        flip.textContent='—';flip.removeAttribute?.('aria-checked');
      }finally{flip.removeAttribute?.('aria-busy');}
    }
    if(flip)flip.onclick=()=>updatePolicy(true);
    if(!detail)void getRateInbox().then(data=>rateBadge(data.pending.length)).catch(()=>{});
    if(!detail)void stayInbox().then(data=>showPendingCount(data.pending.length)).catch(()=>{});
    updatePolicy();
    const paymentQuery=stripe().catch(()=>{if(alive()&&get('#stripe'))get('#stripe').textContent=labels.bad;});
    return editAlbum;
  }
  root.CEHotelDesk=Object.freeze({mount,range,nights,indexDays,runs});
})(globalThis);
