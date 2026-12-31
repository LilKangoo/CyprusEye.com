(() => {
  'use strict';
  const base='https://daoohnbnnowmmcizgvrq.supabase.co/functions/v1/seven-arches-ical/';
  const dict={
    en:['Private CyprusEye calendar','Copy link','Copied','Download .ics','Select the same apartment in Booking.com → Rates & Availability → Sync calendars → Add calendar connection. Paste this URL as the import link. Downloads are snapshots only.','Try again','Busy','Copy manually','Loading…','Could not verify iCal dates'],
    pl:['Prywatny kalendarz CyprusEye','Kopiuj link','Skopiowano','Pobierz .ics','W Booking.com wybierz ten sam apartament → Ceny i dostępność → Synchronizuj kalendarze → Dodaj połączenie. Wklej link do importu. Pobrany plik to jednorazowa kopia.','Spróbuj ponownie','Zajęte','Skopiuj ręcznie','Wczytywanie…','Nie udało się sprawdzić dat iCal'],
    he:['יומן פרטי של CyprusEye','העתקת קישור','הועתק','הורדת קובץ ‎.ics','ב־Booking.com בחרו את אותה דירה, מחירים וזמינות, סנכרון יומנים והוספת חיבור. הדביקו את קישור הייבוא. הקובץ הוא עותק חד פעמי.','נסו שוב','תפוס','העתקה ידנית','טוען…','לא ניתן לאמת את תאריכי iCal']
  };
  function element(tag,label){
    const e=document.createElement(tag);e.textContent=label||'';
    if(tag==='button'){e.type='button';e.className='btn-sm btn-secondary';e.style.cssText='padding:9px 14px;border:1px solid #5b979b;border-radius:10px;cursor:pointer';}
    return e;
  }
  async function link(box,hotel,room,partner,lang,provider){
    const t=dict[lang]||dict.en;
    const run=Symbol(); box.icalRun=run;
    box.replaceChildren();box.hidden=!room;
    if(!room)return;
    const current=()=>box.isConnected&&box.icalRun===run;
    box.style.cssText='margin:12px 0;padding:14px;border:1px solid #398e9366;background:#16878712;border-radius:14px;min-width:0;max-width:100%;overflow-wrap:anywhere;box-sizing:border-box';
    const title=element('strong',t[0]),status=element('small',t[8]);
    status.setAttribute('role','status');box.append(title,element('br'),status);
    try{
      const {data,error}=await window.getSupabase().rpc('ce_room_ical_link',{p_hotel:hotel,p_room:room,p_partner:partner});
      if(!current())return;
      if(error||typeof data!=='string'||!data.startsWith(base)||!(/^[a-f0-9]{64}\.ics$/).test(data.slice(base.length)))throw Error();
      const input=element('input');input.type='text';input.readOnly=true;input.dir='ltr';input.value=data;
      input.setAttribute('aria-label',t[0]);input.style.cssText='width:100%;box-sizing:border-box;min-width:0;padding:10px;border-radius:9px;margin:9px 0;font:13px monospace;background:#fff;color:#103341;border:1px solid #86afb2';
      input.onclick=()=>input.select();
      const row=element('div'),copy=element('button',t[1]),save=element('button',t[3]);
      row.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:center';
      copy.style.background='#08786f';copy.style.color='white';
      copy.onclick=async()=>{try{await navigator.clipboard.writeText(data);status.textContent=t[2];}catch{input.focus();input.select();status.textContent=t[7];}};
      save.onclick=async()=>{
        save.disabled=true;
        try{
          const r=await fetch(data,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
          const body=await r.text();
          if(!r.ok||!body.startsWith('BEGIN:VCALENDAR')||!body.trim().endsWith('END:VCALENDAR'))throw Error();
          if(!current())return;
          const a=element('a');a.href=URL.createObjectURL(new Blob([body],{type:'text/calendar'}));
          a.download='CyprusEye-'+room+'.ics';box.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
        }catch{status.textContent=t[5];}finally{save.disabled=false;}
      };
      status.textContent='';row.append(copy,save,status);
      box.replaceChildren(title,input,row);
      if(provider==='booking_com')box.append(element('p',t[4]));
    }catch{
      if(!current())return;
      const retry=element('button',t[5]);retry.onclick=()=>link(box,hotel,room,partner,lang,provider);
      status.replaceWith(retry);
    }
  }
  function bind(root,hotel,partner,lang){
    root.querySelectorAll('[data-ce-export]').forEach(box=>link(box,hotel,box.dataset.ceExport,partner,lang,box.dataset.provider));
    const wizard=root.querySelector('[data-phw-calendar-wizard]');
    if(wizard){
      const update=()=>link(wizard.querySelector('[data-ce-preview]'),hotel,wizard.elements.room_type_id.value,partner,lang,wizard.elements.source_type.value);
      wizard.addEventListener('change',e=>{if(['source_type','room_type_id'].includes(e.target.name))update();});
    }
  }
  async function mark(root,hotel,partner,lang,from,to){
    const t=dict[lang]||dict.en;
    const cells=[...root.querySelectorAll('[data-ce-night]')];
    if(!cells.length)return;
    try{
      const {data,error}=await window.getSupabase().rpc('ce_ical_busy_nights',{p_hotel:hotel,p_partner:partner,p_scope:'external',p_from:from,p_to:to});
      if(error||!data)throw Error();
      const byRoom=new Map(Object.entries(data).map(([id,days])=>[id,new Set(days)]));
      for(const cell of cells){
        if(!cell.isConnected||!byRoom.get(cell.dataset.ceRoom)?.has(cell.dataset.ceNight))continue;
        cell.dataset.icalBlocked='true';
        const badge=element('span','iCal');
        badge.style.cssText='font-size:10px;font-weight:700;line-height:1.2;color:inherit';
        cell.append(badge);
        if(cell.dataset.ceZero==='true'){
          cell.style.cssText+=';background:#8c263c!important;color:white!important;border-color:#f18091!important';
          const title=t[6]+' · iCal';
          cell.setAttribute('aria-label',cell.dataset.ceNight+' · '+title);
          cell.title=title;
          const label=cell.querySelector('small');if(label)label.textContent=title;
        }
      }
    }catch{
      if(cells[0].isConnected)root.querySelector('[data-ce-alert]')?.replaceChildren(t[9]);
    }
  }
  window.CEHotelIcal={bind,mark};
})();