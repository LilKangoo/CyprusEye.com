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
    const alive=()=>host.isConnected && state.workspace===workspace && state.calendar===cal && state.activeTab==='desk';
    const get=s=>dom.querySelector(s);
    const nav=(k,i)=>btn(k,labels[k],'nav'+(k==='desk'?' active':''),i);
    const link=(k,s=labels[k],i)=>btn(k,s,'link',i);
    const view=cal.deskView || (container.clientWidth<780?7:14);
    cal.deskView=view;
    const [from,to]=range(cal.anchor_date,view);
    const dates=nights(from,add(to,1));
    const heading=d=>fmt(d,{month:'long',year:'numeric'});
    const period=month(from)===month(to)?heading(from):fmt(from)+' – '+fmt(to,{day:'numeric',month:'short',year:'numeric'});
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
    dom.innerHTML=`<link rel="stylesheet" href="/admin/hotel-desk.css?v=20270101a">
    <div class="frame" dir="${lang==='he'?'rtl':'ltr'}"><nav class="rail" aria-label="Hotels">
      <div class="navtitle">${t('Noclegi','Hotels','אירוח')}</div>${nav('desk','CalendarDays')+nav('bookings','BookOpen')+nav('pricing','Tags')+nav('rooms','BedDouble')+nav('content','Images')}
      <div class="navtitle">${labels.settings}</div>${nav('sync','RefreshCw')+nav('payments','CreditCard')+nav('booking_setup','SlidersHorizontal')+nav('partner','Users')+nav('activity','History')}
      <div class="sbottom">${nav('help','CircleHelp')}<div class="spacer"></div>${nav('advanced','Settings2')}</div></nav>
      <main><div id="head"><div class="row">${ib('back',labels.back,'ArrowLeft')+btn('back',photo(property)+`<span><b>${esc(api.title)}</b><small>${esc(property.city||'')} · Cyprus</small></span>`+icon('ChevronDown'),'property')}</div>
      <div class="row">${ib('refresh',labels.refresh,'RefreshCw')+ib('advanced',labels.advanced,'Settings2')}</div></div>
      <div class="deskbody">
        <div class="intro between"><div><h1>${labels.title}</h1><div class="sub row">${icon('RefreshCw')}<span id="last" aria-live="polite">${labels.loading}</span></div></div>
          <div class="actions hero-actions">${btn('quote',labels.quote,'btn','Calculator','disabled')+btn('lock',labels.lock,'btn primary','LockKeyhole','disabled')}</div></div>
        <section class="card calendar"><div class="toolbar between">
          <div class="row"><div class="row arrows">${ib('prev',t('Poprzedni okres','Previous period','הקודם'),'ChevronLeft')+ib('next',t('Następny okres','Next period','הבא'),'ChevronRight')}</div>
          ${btn('jump',esc(period)+icon('ChevronDown'),'period')+btn('today',t('Dziś','Today','היום'),'btn tiny')}</div>
          <div class="seg">${views.map(([n,s])=>btn('view:'+n,s,view===n?'on':'','',`aria-pressed="${view===n}"`)).join('')}</div>
        </div><div id="grid" aria-busy="true"><div class="empty sub">${labels.loading}</div></div>
        <div class="legend"></div></section>
        <div class="lower"><section class="card"><div class="cardtop between"><h2>${infoTitle}</h2>${link('bookings',t('Wszystkie','All','הכל')+icon('ChevronRight'))}</div>
          ${incoming?`<div class="minihead"><span>${t('Numer','Reference','מספר')}</span><span>${t('Termin','Dates','תאריכים')}</span><span class="aptcol">${t('Apartament','Apartment','דירה')}</span><span>${t('Status','Status','מצב')}</span></div>`+incoming:`<p class="empty sub">${bookings?labels.empty:labels.bad}</p>`}
        </section><section class="card connections"><div class="cardtop between"><h2>${settings}</h2>${ib('help',labels.help,'CircleHelp','quiet')}</div>
        ${btn('sync',`<span class="brandbox bookingcom">B.</span><span>Booking.com<small id="feeds">${labels.loading}</small></span>`+icon('ChevronRight'),'setting')}
        ${btn('stripe',`<span class="brandbox stripe">s</span><span>Stripe Connect<small id="stripe">${labels.loading}</small></span>`+icon('ChevronRight'),'setting')}
        ${link('stripe',t('Konfiguracja Stripe','Stripe setup','הגדרות Stripe'),'CreditCard')}</section></div>
      </div></main></div>`;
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
      const [control,res]=await Promise.all([
        Repository.getAvailabilityControl(id,a,b),
        db.rpc('ce_ical_busy_nights',{p_hotel:id,p_partner:null,p_scope:'external',p_from:a,p_to:b})
      ]);
      if (res.error||!rooms.length||rooms.some(r=>!Array.isArray(res.data?.[r.id]))) throw Error('Incomplete room coverage');
      return {control,at:indexDays(control,res.data)};
    }
    async function load(){
      const [sync,result]=await Promise.allSettled([Repository.getExternalCalendarControl(id),readRange(from,to)]);
      if(!alive())return;
      synced=sync.status==='fulfilled';
      cal.external_calendar=synced?sync.value:null;
      cal.external_calendar_error=synced?null:sync.reason;
      sources=cal.external_calendar?.sources||[];
      showSync();
      if(result.status==='rejected'){
        get('#grid').innerHTML=`<div class="empty" role="alert">${labels.bad} ${link('refresh')}</div>`;
      } else {
        cal.data=result.value.control;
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
        const account=!a?labels.bad:a.account_status==='NOT_CONNECTED'?notConnected:esc(a.account_status||'—');
        const access=a?.enabled?t('Partner może połączyć firmę','Partner may connect their company','השותף רשאי לחבר את העסק'):t('Sprawdź uprawnienia partnera','Check partner access','בדיקת הרשאות השותף');
        return {account,html:`<p><b>${esc(stripeView.partners[i].partner?.name||labels.partner)}</b> · ${account}<br>${access}</p>`};
      });
      const platform=stripeView.lifecycle?.feature_flags?.hotel_stripe_connect_enabled;
      const flag=platform==null?'—':platform?t('Włączone','Enabled','פעיל'):t('Wyłączone','Disabled','כבוי');
      paymentHtml=`<p><b>Stripe Connect · ${flag}</b><br>${config} · ${esc(proof.value?.state||'—')}</p>${accounts.map(a=>a.html).join('')||labels.partner}
      <p>${t('Partner loguje się w swoim panelu i wybiera Połącz ze Stripe. Zgodę na połączenie firmy zatwierdza w Stripe. Weryfikacja konfiguracji nie pobiera pieniędzy.','The partner selects Connect with Stripe in their own portal and approves the company connection on Stripe. Verifying the configuration does not charge anyone.','השותף בוחר חיבור ל־Stripe בפורטל שלו ומאשר את חיבור החברה ב־Stripe. בדיקת התצורה אינה מחייבת בתשלום.')}</p>`;
      get('#stripe').textContent=accounts.length===1?accounts[0].account:config;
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
      if (!synced)return popup(labels.sync,labels.bad,[['refresh'],['distribution']]);
      popup(labels.sync,rooms.map((r,j)=>`<article><b>${name(r)}</b>
        ${feeds(r).map(s=>`<p>Booking.com → CyprusEye · ${sourceOK(s)?t('Aktywne','Active','פעיל'):labels.unknown}<br>
        ${t('Ostatni udany import','Last successful import','ייבוא אחרון')} · ${stamp(s.health?.last_success_at)}<br>
        ${t('Aktywne wpisy','Active entries','רשומות פעילות')} · ${esc(s.health?.last_active_event_count??'—')}</p>`).join('')||`<p>${t('Brak źródła Booking.com','No Booking.com feed','אין יומן Booking.com')}</p>`}
        <button type="button" class="btn-secondary" data-export-room="${j}">CyprusEye → Booking.com · ${t('Pokaż link iCal','Show iCal link','הצגת קישור iCal')}</button></article>`).join(''),
        [['distribution'],['refresh']],el=>{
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
          <div role="alert"></div></form>`,
        onReady(el){
          const form=el.querySelector('form'),submit=el.querySelector('button[type="submit"]');
          const start=form.elements.arrival_date,end=form.elements.departure_date;
          start.onchange=()=>{if(start.value){end.min=add(start.value,1);if(end.value<=start.value)end.value=add(start.value,lock?1:2);}};
          form.onsubmit=async ev=>{
            ev.preventDefault();
            if(submit.disabled)return;
            const fd=new FormData(form),room=fd.get('room_type_id'),s=start.value,e=end.value;
            const msg=form.querySelector('[role=alert]');
            if(!rooms.some(r=>r.id===room)||s<api.today()||e<=s||e>add(s,lock?62:61)||(lock&&fd.get('reason').trim().length<3)){
              msg.textContent=t('Sprawdź daty i pola formularza. Wybierz krótszy zakres.','Check the fields and dates. Select a shorter range.','בדקו את השדות ובחרו טווח קצר יותר.');return;
            }
            submit.disabled=true;
            msg.textContent=labels.loading;
            try {
              const {at,control}=await readRange(s,add(e,-1));
              if(!alive()||!el.isConnected)return;
              if([...new FormData(form)].some(([k,v])=>v!==fd.get(k))){msg.textContent=labels.refresh;return;}
              const days=nights(s,e),conflict=days.find(d=>at(room,d)!=='free');
              if(conflict){
                msg.textContent=fmt(conflict,{dateStyle:'long'})+' · '+labels[at(room,conflict)];return;
              }
              msg.textContent='';
              if(lock){
                const intents=days.map(stay_date=>({entity:'daily_inventory',action:'upsert',id:null,
                  payload:{room_type_id:room,stay_date,reason:fd.get('reason').trim(),closed:true,closed_mode:'set'}}));
                await api.previewDraft(intents,review,{control,restoreViewport:true,deskOwner:el});
              }else await api.previewStay(null,form,el);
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
    function handle(key) {
      if(!alive())return;
      const [k,x,y,z]=key.split(':');
      switch(k){
        case 'back': api.closeWorkspace();break;
        case 'desk': case 'refresh': go();break;
        case 'today':go(api.today());break;
        case 'jump':jump();break;
        case 'view':go(cal.anchor_date,Number(x));break;
        case 'prev':case 'next':{
          const n=k==='prev'?-1:1;
          go(view<=14?add(from,n*view):month(from,n*(view===60?2:1)));break;
        }
        case 'day':showDays(x,add(x,1),y===''?null:+y);break;
        case 'span':showDays(y,z,+x);break;
        case 'reservation':popup(infoTitle,api.card(upcoming[+x],false),[['bookings']],api.bindCancel);break;
        case 'quote':case 'lock':stay(k,x,y,z?Number(z):0);break;
        case 'sync':showFeed();break;
        case 'stripe':popup('Stripe Connect',paymentHtml||labels.loading,[['payments'],['partner']]);break;
        case 'help':popup(labels.help,`<p>${t('Kliknij noc, aby sprawdzić zajętość lub przygotować blokadę. Kolor pokazuje status nocy. Białe pola wymagają jeszcze sprawdzenia taryfy i długości pobytu.','Select a night to inspect it or prepare a block. Colour shows occupancy. White cells still require a rate and stay-length check.','בחרו לילה לבדיקת תפוסה או חסימה. לילות לבנים עדיין דורשים בדיקת מחיר ואורך שהייה.')}</p>
          <p>${t('Booking.com przesyła zajęte terminy przez iCal. Każdy apartament ma osobny link zwrotny.','Booking.com imports show occupied nights. Each apartment has its own return link.','יומני Booking.com מציגים לילות תפוסים. לכל דירה קישור נפרד.')}</p>`,[['sync'],['advanced']]);break;
        default:api.section(k);
      }
    }
    dom.addEventListener('click',e=>{const b=e.target.closest('button[data-hd]');if(b&&!b.disabled)handle(b.dataset.hd);});
    load().catch(()=>{if(alive())get('#grid').textContent=labels.bad;});
    stripe().catch(()=>{if(alive())get('#stripe').textContent=labels.bad;});
  }
  root.CEHotelDesk=Object.freeze({mount,range,nights,indexDays,runs});
})(globalThis);
