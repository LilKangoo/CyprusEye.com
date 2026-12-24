// The catalogue, pricing, coupons, referrals, validation and submission stay in transport-booking.js.
const make = (tag, cls, label) => {
  const node = document.createElement(tag);
  node.className = cls;
  if (label != null) node.textContent = label;
  if (tag === 'button') node.type = 'button';
  return node;
};
const change = el => el.dispatchEvent(new Event('change', { bubbles:true }));
const asset = '/assets/transfer-v2/';
const loadJSON = async name => {
  const res = await fetch(asset + name + '.json');
  if (!res.ok) throw Error(name);
  return res.json();
};
function leaflet() {
  if (window.L?.map) return Promise.resolve(window.L);
  return new Promise((resolve,reject) => {
    const script = document.createElement('script');
    script.src = asset + 'leaflet.js';
    script.onload = () => resolve(window.L);
    script.onerror = reject;
    document.head.append(script);
  });
}
export function mountTransfers({els:e, state, money, text:t, language, find, allowsReturn, preview}) {
  const form=e.form, main=form.closest('main');
  if (!main || main.classList.contains('tv2')) return;
  const [route,extras,contact]=form.querySelectorAll(':scope > .transport-section');
  const get=id=>document.getElementById('transport'+id);
  const fields=[e.originSelect,e.destinationSelect,e.returnOriginSelect,e.returnDestinationSelect];
  const [origin,dest,ro,rd]=fields;
  const wrapper = field => field.closest('.transport-field');
  const quote=get('QuotePanel'), submit=form.querySelector('.transport-submit-row');
  if (!quote || !submit || !contact || !wrapper(origin) || !wrapper(dest)) return;
  for(const key of ['ConfirmQuote','AgreePolicy','ReturnSameExtras'])get(key)?.setAttribute('role','switch');
  const board=make('div','tv-board'), bar=make('div','tv-bar'), swap=make('button','tv-swap','⇄');
  const geo=make('div','tv-geo'), mapNode=make('div','tv-map'), tools=make('div','tv-tools');
  const mode=make('button',''), focus=make('button',''), expand=make('button','','⛶');
  const stats=make('div','tv-stats'), metrics=make('strong',''), note=make('small',''), leg=make('button','');
  const alternatives=make('div','tv-options'), heading=make('div','tv-head'), other=make('strong',''), all=make('button',''), cards=make('div','tv-cards');
  const panel=make('div','tv-panel'), tabs=make('div','tv-tabs'), back=make('button','tv-back'), next=make('button','tv-next');
  const summary=make('div','tv-summary'), label=make('span',''), price=make('strong',''), warning=make('div','tv-warning');
  const itinerary=make('div','tv-itinerary'), trip=make('div','tv-type');
  const one=make('button',''), both=make('button',''), singleOnly=make('small','tv-single');
  const steps=[0,1,2].map(()=>make('button',''));
  const hero=main.querySelector('.transport-hero'), title=hero.querySelector('h1'), description=hero.querySelector('p');
  [title,description].forEach(el=>el.removeAttribute('data-i18n'));
  let step=0, picking=false, returning=false, closeUp=false, mapView=null, roads=null;
  let previous=[origin.value,dest.value], editingPair=false, pending=false;
  const loc=id=>state.locationById.get(id);
  const code=id=>loc(id)?.code||'';
  const round=()=>e.tripTypeSelect.value==='round_trip';
  const name=id=>{
    const row=loc(id);
    if(!row)return '—';
    const short={larnaca_airport:'LCA',paphos_airport:'PFO',iskele:'İskele',iskele_hotel:t('İskele · hotel','İskele · hotel','איסקלה · מלון')};
    return short[row.code] || (language()==='he' && row.name_he) || (language()==='pl' && row.name_local) || row.name;
  };
  const path=(x,y)=>find(x,y) && roads?.routes[code(x)+'-'+code(y)];
  function chosen() {return returning?[ro,rd]:[origin,dest]}
  function amount(r,ret=false) {
    if(!r)return '';
    const n=preview(r,ret);
    return n==null ? '—' : new Intl.NumberFormat(language(),{style:'currency',currency:r.currency||'EUR',minimumFractionDigits:0,maximumFractionDigits:2}).format(n);
  }
  function lengths(data) {
    return new Intl.NumberFormat(language()).format(data[0])+' '+t('km','km','ק״מ')+' · ≈ '+data[1]+' '+t('min','min','דק׳');
  }
  function selectPin(id) {
    const [x,y]=chosen();
    if(!picking && x.value===id){picking=true;render();return}
    const field=picking||!x.value?x:y;
    field.value=id;
    picking=false;
    change(field);
  }
  function setPair(x,y) {
    editingPair=true;
    origin.value=x;dest.value=y;
    change(origin);change(dest);
    editingPair=false;
    syncPair();
  }
  function syncPair() {
    if(editingPair)return;
    const [x,y]=previous;
    if(dest.value&&!find(origin.value,dest.value)&&origin.value) dest.value='';
    if(round()&&ro.value===y&&rd.value===x) {
      editingPair=true;
      ro.value=dest.value;rd.value=origin.value;
      change(ro);change(rd);editingPair=false;
    }
    previous=[origin.value,dest.value];
    const active=find(...previous);
    if(round()&&(!active||!allowsReturn(active)))setTrip(false);
    picking=false;returning=false;closeUp=false;
    if(!dest.value) dest.dispatchEvent(new Event('input',{bubbles:true}));
    if(step>0)go(0,false);
    schedule();
  }
  function setTrip(value) {
    e.tripTypeSelect.value=value?'round_trip':'one_way';
    change(e.tripTypeSelect);
    returning=false;
  }
  function badTime(){
    return round()&&e.returnDateInput.value===e.travelDateInput.value&&e.returnTimeInput.value<=e.travelTimeInput.value;
  }
  function canAdvance(){
    if(badTime())return false;
    const a=state.activeRoute;
    if(!a||!state.lastQuote?.isBookable||!e.travelDateInput.value||!e.travelTimeInput.value)return false;
    if(round()&&(!state.activeReturnRoute||!allowsReturn(a)||!e.returnDateInput.value||!e.returnTimeInput.value))return false;
    return !step||!state.lastQuote.hasBlockingCapacity;
  }
  const quick=make('div','tv-quick');
  const quickFields=[e.passengersInput,e.oversizeBagsInput].map(input=>wrapper(input));
  const anchors=quickFields.map(field=>{
    const anchor=document.createComment('passenger or luggage control');
    field.before(anchor);
    return anchor;
  });
  function go(to,scroll=true) {
    if(to>step && (to!==step+1 || !canAdvance()))return;
    step=to;
    panel.dataset.step=String(step);
    quickFields.forEach((field,i)=>step===0?quick.append(field):anchors[i].after(field));
    [route,extras,contact].forEach((el,i)=>el.hidden=i!==step);
    quote.hidden=submit.hidden=itinerary.hidden=step!==2;
    summary.hidden=next.hidden=step===2;back.hidden=step===0;
    render();
    if(scroll) {
      panel.scrollIntoView({block:'start'});
      steps[step].focus({preventScroll:true});
    }
  }
  function schedule(){
    if(pending)return;
    pending=true;
    queueMicrotask(()=>{pending=false;render()});
  }
  function render(){
    const active=state.activeRoute, total=state.lastQuote, isReturn=round();
    if(!isReturn)returning=false;
    const [x,y]=chosen().map(o=>o.value);
    for(const [a,b] of [[origin,dest],[ro,rd]]){
      for(const opt of b.options){
        const hidden=!!(a.value&&opt.value&&!find(a.value,opt.value));
        if(opt.hidden!==hidden)opt.hidden=hidden;
      }
    }
    const names=[
      ['CouponCode','Kod rabatowy','Coupon code','קוד קופון'],
      ['ReferralCode','Kod polecający','Referral code','קוד הפניה']
    ];
    for(const [key,...values] of names){
      const input=get(key),caption=form.querySelector('label[for="transport'+key+'"]');
      if(caption&&input){caption.textContent=t(...values);input.placeholder=t(...values)}
    }
    get('ApplyCoupon').textContent=t('Zastosuj','Apply','החלה');
    get('ClearCoupon').textContent=t('Usuń','Clear','הסרה');
    const discount=get('QuoteRowCoupon')?.querySelector('span');
    if(discount)discount.textContent=t('Rabat','Coupon discount','הנחת קופון');
    if(e.miniOpenQuoteButton)e.miniOpenQuoteButton.textContent=step===2?t('Wycena','Quote','מחיר'):t('Szczegóły','Details','פרטים');
    const data=path(x,y);
    title.textContent=t('Prywatne transfery na Cyprze','Private transfers in Cyprus','הסעות פרטיות בקפריסין');
    description.textContent=t('Wybierz trasę na mapie lub z listy. Cena obejmuje całą grupę.','Choose a route on the map or from the list. Prices are for your group.','בחרו מסלול במפה או ברשימה. המחיר הוא לכל הקבוצה.');
    const words=[t('Trasa','Route','מסלול'),t('Dodatki','Extras','תוספות'),t('Dane i wycena','Details & price','פרטים ומחיר')];
    steps.forEach((el,i)=>{
      el.textContent=(i+1)+'. '+words[i];
      el.disabled=i>step && (i>step+1||!canAdvance());
      el.setAttribute('aria-current',i===step?'step':'false');
    });
    next.disabled=!canAdvance();
    next.textContent=t('Dalej','Continue','המשך')+' · '+words[Math.min(step+1,2)];
    back.textContent=t('Wróć','Back','חזרה');
    label.textContent=t('Razem za grupę','Group total','סה״כ לקבוצה');
    price.textContent=total?.isBookable?money(total.total,total.currency):'—';
    warning.textContent=badTime()?t('Powrót musi być później niż wyjazd.','Return must be after pickup.','החזרה צריכה להיות אחרי היציאה.'):total?.hasBlockingCapacity ? total.warnings.join(' ') :
      (!canAdvance()&&step!==2 ? get('QuoteStatus').textContent || t('Uzupełnij trasę i termin.','Choose your route and time.','בחרו מסלול ומועד.'):'');
    warning.hidden=!warning.textContent;
    swap.disabled=!find(dest.value,origin.value);
    swap.title=swap.ariaLabel=t('Odwróć trasę','Reverse route','החלפת כיוון');
    one.textContent=t('W jedną stronę','One way','כיוון אחד');
    both.textContent=t('Z powrotem','Round trip','הלוך ושוב');
    both.disabled=!active||!allowsReturn(active);
    singleOnly.hidden=!active||!both.disabled;
    singleOnly.textContent=t('Dostępny tylko przejazd w jedną stronę.','Only one-way bookings are available.','ניתן להזמין כיוון אחד בלבד.');
    one.setAttribute('aria-pressed',String(!isReturn));both.setAttribute('aria-pressed',String(isReturn));
    mode.textContent=picking||!x?t('Wskaż start','Pick a start','בחרו מוצא'):t('Zmień start','Change pickup','שינוי מוצא');
    mode.setAttribute('aria-pressed',String(picking||!x));
    focus.textContent=closeUp?t('Cała wyspa','Whole island','כל האי'):t('Przybliż trasę','Zoom to route','הגדלת מסלול');
    focus.disabled=!data;
    expand.ariaLabel=geo.classList.contains('tv-large')?t('Zamknij','Close','סגירה'):t('Pełny ekran','Full screen','מסך מלא');
    leg.hidden=!isReturn;
    leg.textContent=returning?t('Pokaż wyjazd','Show outbound','הצגת הלוך'):t('Pokaż powrót','Show return','הצגת חזור');
    metrics.textContent=(returning?t('Powrót · ','Return · ','חזור · '):'')+(data?lengths(data):y?t('Brak dokładnego punktu na mapie','Exact map point unavailable','אין מיקום מדויק במפה'):x?t('Wybierz cel','Choose a destination','בחרו יעד'):t('Wybierz miejsce odbioru','Choose pickup','בחרו מוצא'));
    note.textContent=data?t('Szacunek między punktami, bez ruchu na żywo. Ceny na mapie za jeden przejazd przed rabatem.','Estimated between markers, excluding live traffic. Map prices are per leg before discounts.','הערכה בין הסמנים ללא עומסי תנועה בזמן אמת. מחירי המפה לכיוון אחד לפני הנחות.'):t('Wszystkie lokalizacje znajdziesz na liście.','All locations are available in the list.','כל המיקומים זמינים ברשימה.');
    if (data && [code(x),code(y)].includes('iskele_hotel')) {
      note.textContent=t('Czas i dystans liczymy do punktu w mieście İskele. Podaj nazwę i adres hotelu w danych przejazdu.','Time and distance use the İskele town marker. Enter the hotel name and address in trip details.','הזמן והמרחק מחושבים לפי נקודה בעיר איסקלה. יש להזין את שם המלון וכתובתו בפרטי הנסיעה.');
    }
    const endpoint = chosen().find(field=>['iskele','iskele_hotel'].includes(code(field.value)));
    if (endpoint) {
      const hotel = code(endpoint.value)==='iskele_hotel';
      const alt = state.locations.find(row=>row.code===(hotel?'iskele':'iskele_hotel'));
      if (alt && (!y || (x===endpoint.value ? find(alt.id,y) : find(x,alt.id)))) {
        const toggle = make('button','tv-iskele',hotel
          ? t('Wybierz adres w mieście','Choose a city address','בחירת כתובת בעיר')
          : t('Wybierz hotel w İskele','Choose a hotel in İskele','בחירת מלון באיסקלה'));
        toggle.type='button';
        toggle.onclick=()=>{endpoint.value=alt.id;change(endpoint)};
        note.append(' ',toggle);
      }
    }
    itinerary.replaceChildren();
    for(const [a,b,date,time] of [[origin,dest,e.travelDateInput,e.travelTimeInput],...(isReturn?[[ro,rd,e.returnDateInput,e.returnTimeInput]]:[])]){
      const d=path(a.value,b.value);
      itinerary.append(make('strong','',name(a.value)+' → '+name(b.value)),make('small','',date.value+' · '+time.value+(d?' · '+lengths(d):'')));
    }
    const options=state.locations.map(l=>find(x,l.id)).filter(r=>r&&r.destination_location_id!==y);
    options.sort((a,b)=>(preview(a,returning)??Infinity)-(preview(b,returning)??Infinity));
    other.textContent=t('Inne cele','Other destinations','יעדים נוספים')+' · '+name(x);
    alternatives.hidden=!options.length;
    all.textContent=t('Wszystkie','View all','הכול');
    cards.replaceChildren();
    for(const r of options.slice(0,3)){
      const id=r.destination_location_id,d=path(x,id);
      const btn=make('button','',name(id));
      btn.append(make('small','',d?lengths(d):'—'),make('strong','',amount(r,returning)));
      btn.onclick=()=>{picking=false;selectPin(id)};
      cards.append(btn);
    }
    mapView?.update({x,y,data,closeUp,picking:picking||!x,returning,amount,name});
  }
  bar.append(wrapper(origin),swap,wrapper(dest));
  tools.append(mode,focus,expand);geo.append(mapNode,tools);
  stats.append(metrics,leg,note);heading.append(other,all);alternatives.append(heading,cards);
  board.append(bar,geo,stats,alternatives);
  tabs.append(...steps);summary.append(label,price);
  wrapper(e.tripTypeSelect).hidden=true;
  trip.append(one,both);route.querySelector('h2').after(trip,singleOnly);
  for(const input of extras.querySelectorAll('input[type=number]')){
    const wrap=make('div','tv-count'), minus=make('button','','−'),plus=make('button','','+');
    input.before(wrap);wrap.append(minus,input,plus);
    for(const b of [minus,plus]){
      b.setAttribute('aria-label',b.textContent+' '+input.closest('.transport-field').querySelector('label').textContent);
      b.onclick=()=>{if(b===plus)input.stepUp();else input.stepDown();change(input)};
    }
  }
  route.append(quick);
  submit.append(e.submitButton);
  panel.append(tabs,route,extras,itinerary,contact,summary,warning,next,quote,submit,get('SubmitSuccess'),back);
  form.append(board,panel);
  main.classList.add('tv2');
  steps.forEach((el,i)=>el.onclick=()=>go(i));
  next.onclick=()=>go(step+1);back.onclick=()=>go(step-1);
  one.onclick=()=>setTrip(false);both.onclick=()=>setTrip(true);
  swap.onclick=()=>setPair(dest.value,origin.value);
  mode.onclick=()=>{picking=!picking;closeUp=false;render()};
  focus.onclick=()=>{closeUp=!closeUp;render()};
  leg.onclick=()=>{returning=!returning;picking=false;render()};
  all.onclick=()=>{
    const field=chosen()[1];
    const trigger=document.getElementById(field.id+'Picker');
    if(trigger) trigger.click();else field.focus();
  };
  expand.onclick=()=>{
    const large=geo.classList.toggle('tv-large');
    if(large)document.body.append(geo);else bar.after(geo);
    document.body.classList.toggle('tv-expanded',large);
    expand.textContent=large?'×':'⛶';render();expand.focus();
  };
  document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&geo.classList.contains('tv-large'))expand.click()});
  origin.addEventListener('change',syncPair);dest.addEventListener('change',syncPair);
  for(const field of [ro,rd])field.addEventListener('change',()=>{
    if(editingPair)return;
    if(field===ro&&rd.value&&!find(ro.value,rd.value)){
      rd.value='';change(rd);
    }
    if(step>0)go(0,false);
    returning=true;picking=false;schedule();
  });
  document.addEventListener('ce:transport:quote-updated',schedule);
  document.addEventListener('wakacjecypr:languagechange',schedule);
  {
    form.addEventListener('submit',ev=>{
      if(step!==2){ev.preventDefault();ev.stopImmediatePropagation();if(canAdvance())go(step+1)}
    },true);
    e.miniOpenQuoteButton?.addEventListener('click',ev=>{
      if(step===2)return;
      ev.stopImmediatePropagation();panel.scrollIntoView({block:'start'});
    },true);
  }
  // Start with a priced example from the active catalogue only when the URL has no preset.
  if(!state.deepLinkRouteId && origin.value===state.locations[0]?.id && dest.value===state.locations[1]?.id){
    const id=k=>state.locations.find(l=>l.code===k)?.id;
    const a=id('larnaca_airport'),b=id('limassol');
    if(find(a,b))setPair(a,b);
  }
  go(0,false);
  Promise.all([leaflet(),loadJSON('roads'),loadJSON('cyprus')]).then(([L,network,base])=>{
    // Shared town coordinates, distinct booking IDs and directional road geometry.
    network.points.iskele_hotel = network.points.iskele;
    for (const other of ['larnaca','larnaca_airport']) {
      network.routes['iskele_hotel-'+other] = network.routes['iskele-'+other];
      network.routes[other+'-iskele_hotel'] = network.routes[other+'-iskele'];
    }
    roads=network;
    mapView=createMap({L,base,network,mapNode,loc,find,code,state,selectPin});
    render();
  }).catch(err=>{
    geo.hidden=true;
    console.warn('Using transport selectors without map',err);
  });
}

// Both static layers and road geometry use signed, delta-encoded lat/lon pairs (1e-5°).
function decode(line,lat=0,lng=0){
  let i=0;
  const delta=()=>{
    let n=0,shift=0,c;
    do {c=line.charCodeAt(i++)-63;n|=(c&31)<<shift;shift+=5}while(c>=32);
    return (n>>>1)^-(n&1);
  };
  const points=[];
  while(i<line.length){lat+=delta();lng+=delta();points.push([lat/1e5,lng/1e5])}
  return points;
}
function createMap({L,base,network,mapNode,find,code,state,selectPin}){
  const map=L.map(mapNode,{zoomControl:false,zoomSnap:.1,minZoom:6.5,maxZoom:12.5,
    maxBounds:[[33.4,30.5],[36.9,36]],attributionControl:false,scrollWheelZoom:false,preferCanvas:true}).setView([35,33.4],9);
  L.control.zoom({position:'bottomright'}).addTo(map);
  L.control.attribution({prefix:false,position:'bottomleft'}).addAttribution('© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> · OSRM · Leaflet').addTo(map);
  const canvas=L.DomUtil.create('canvas','leaflet-zoom-hide',map.getPanes().tilePane),ctx=canvas.getContext('2d');
  const palette={land:'#f7f5e9',scrub:'#d7e9c8',forest:'#b4d9b8',residential:'#ebe6de',water:'#acdbea',reservoir:'#acdbea',tertiary:'#fff',secondary:'#fff',primary:'#fff',trunk:'#ffd481',motorway:'#f3b45b'};
  const layers=Object.entries(palette).map(([k,color])=>[k,color,(base.layers[k]||[]).map(line=>{
    const p=new Path2D();
    for(const pair of decode(line,3400000,3200000)){const pt=map.project(pair,12);p.lineTo(pt.x,pt.y)}
    return p;
  })]);
  function terrain(){
    const sz=map.getSize(),d=Math.min(devicePixelRatio||1,2),z=map.getZoom(),scale=2**(z-12);
    const origin=map.containerPointToLayerPoint([0,0]),p=map.getPixelOrigin().add(origin);
    canvas.width=sz.x*d;canvas.height=sz.y*d;canvas.style.width=sz.x+'px';canvas.style.height=sz.y+'px';
    L.DomUtil.setPosition(canvas,origin);
    ctx.setTransform(scale*d,0,0,scale*d,-p.x*d,-p.y*d);ctx.lineJoin='round';
    for(const [k,color,paths] of layers){
      const w=({motorway:2.4,trunk:1.75,primary:1.4,secondary:.9,tertiary:.7})[k];
      if(k==='tertiary'&&z<10)continue;
      ctx.fillStyle=color;ctx.strokeStyle=color;ctx.lineWidth=(w||2)*Math.max(.7,1+.21*(z-9))/scale;
      if(k==='land'){ctx.strokeStyle='#e2f5f7';ctx.lineWidth=7/scale;for(const path of paths)ctx.stroke(path)}
      for(const path of paths)w?ctx.stroke(path):ctx.fill(path);
    }
    if(z<9.3)return;
    const used=[];
    ctx.setTransform(d,0,0,d,0,0);ctx.font='bold 11px sans-serif';ctx.lineWidth=3;ctx.textAlign='center';ctx.fillStyle='#637976';ctx.strokeStyle='#ffffffdd';
    for(const [name,y,x,type] of base.towns){
      if(type==='suburb'&&z<12||type==='village'&&z<9.8)continue;
      const {x:u,y:v}=map.latLngToContainerPoint([y,x]);
      if(u<25||v<48||u>sz.x-25||v>sz.y-12)continue;
      if(Object.values(network.points).some(l=>map.latLngToContainerPoint(l).distanceTo([u,v])<74)||used.some(([i,j])=>Math.abs(u-i)<102&&Math.abs(v-j)<40))continue;
      ctx.strokeText(name,u,v);ctx.fillText(name,u,v);used.push([u,v]);
    }
  }
  const lines=L.layerGroup().addTo(map),marks=L.layerGroup().addTo(map);
  let current,lastKey='',line=null;
  const nodes=state.locations.filter(l=>Object.hasOwn(network.points,l.code));
  function pins(){
    if(!current)return;
    const {x,y,closeUp,picking,returning,amount,name}=current;
    marks.clearLayers();
    const sz=map.getSize(),taken=[],small=sz.x<530;
    const order=[...nodes].sort((a,b)=>Number([x,y].includes(b.id))-Number([x,y].includes(a.id)));
    for(const row of order){
      const id=row.id,k=row.code,active=id===x||id===y,r=find(x,id),ok=!!r||picking||id===x;
      const point=network.points[k],loc=map.latLngToContainerPoint(point);
      if(loc.x<0||loc.x>sz.x||loc.y<0||loc.y>sz.y)continue;
      const color=id===x?'#143b54':id===y?'#00796c':ok?'#34828e':'#889da7';
      const sharedPin = [code(x),code(y)].includes('iskele_hotel') ? 'iskele_hotel' : 'iskele';
      if (!['iskele','iskele_hotel'].includes(k) || k === sharedPin) {
        const dot=L.circleMarker(point,{radius:active?7:4,weight:2.5,color:'white',fillColor:color,fillOpacity:1,interactive:ok}).addTo(marks);
        if(ok)dot.on('click',()=>selectPin(id));
      }
      if((closeUp&&current.data&&!active&&!picking)||(!ok&&small))continue;
      const title=name(id),price=!picking&&r?amount(r,returning):'';
      const w=Math.min(152,Math.ceil((title.length+price.length)*(small?6.3:7.1)+22)),h=32;
      const pos={larnaca:small?[8,-47]:[18,-40],larnaca_airport:[12,37],limassol:[-24,36],paphos:[0,-35],paphos_airport:[20,34],ayia_napa:[7,39],protaras:[10,-35],lefkara:[-35,-40],nicosia:[-26,-33],iskele:[0,-32],iskele_hotel:[0,34]}[k]||[0,35];
      let rect;
      for(const [dx,dy] of [pos,[0,-36],[0,36],[-w/2-13,0],[w/2+13,0],[-45,-64],[40,67],[0,-92],[0,96],[-100,5],[90,25]]){
        const l=Math.min(sz.x-w-6,Math.max(6,loc.x+dx-w/2)),top=loc.y+dy-h/2;
        if(top<51||top+h>sz.y-19||l+w>sz.x-48&&top+h>sz.y-94)continue;
        if(taken.some(o=>l<o.l+o.w+4&&l+w+4>o.l&&top<o.top+h+4&&top+h+4>o.top))continue;
        if(order.some(j=>{const p=map.latLngToContainerPoint(network.points[j.code]);return p.x>l-6&&p.x<l+w+6&&p.y>top-7&&p.y<top+h+7}))continue;
        rect={l,top,w};break;
      }
      if(!rect && ok){
        for(let top=54;top+h<sz.y-19;top+=37){
          for(let l=6;l+w<sz.x-3;l+=10){
            if(l+w>sz.x-48&&top+h>sz.y-94)continue;
            if(taken.some(o=>l<o.l+o.w+4&&l+w+4>o.l&&top<o.top+h+4&&top+h+4>o.top))continue;
            if(order.some(j=>{const p=map.latLngToContainerPoint(network.points[j.code]);return p.x>l-6&&p.x<l+w+6&&p.y>top-7&&p.y<top+h+7}))continue;
            const score=Math.hypot(l+w/2-loc.x,top+h/2-loc.y);
            if(score<140&&(!rect||score<rect.score))rect={l,top,w,score};
          }
        }
      }
      if(!rect)continue;
      taken.push(rect);
      const {l,top}=rect;
      L.polyline([point,map.containerPointToLatLng([l+w/2,top+h/2])],{color,weight:1,opacity:.65,interactive:false}).addTo(marks);
      const pin=make('button','tv-pin '+(id===x?'tv-from':id===y?'tv-to':''),title);
      if(price)pin.append(make('b','',price));
      pin.disabled=!ok;pin.onclick=()=>selectPin(id);
      L.marker(point,{keyboard:false,icon:L.divIcon({className:'tv-marker',iconSize:[w,h],iconAnchor:[loc.x-l,loc.y-top],html:pin})}).addTo(marks);
    }
  }
  function fit(){
    const w=map.getSize().x;
    if(!current||!w)return;
    if(current.closeUp&&line)map.fitBounds(line,{paddingTopLeft:[Math.min(83,w*.22),94],paddingBottomRight:[Math.min(84,w*.22),84],animate:false,maxZoom:12});
    else map.fitBounds(w<520?[[34.55,32.33],[35.42,34.13]]:[[34.55,32.21],[35.69,34.59]],{paddingTopLeft:[w<520?25:38,49],paddingBottomRight:[w<520?25:38,38],animate:false});
    terrain();pins();
  }
  map.on('moveend',()=>{terrain();pins()});
  new ResizeObserver(()=>{map.invalidateSize({animate:false});fit()}).observe(mapNode);
  return {update(selection){
    current=selection;
    const key=[selection.x,selection.y,selection.closeUp,selection.picking].join(':');
    if(key===lastKey){pins();return}
    lastKey=key;lines.clearLayers();
    line=selection.data?decode(selection.data[2]):null;
    if(line)for(const [color,weight] of [['#fff',8],['#047c73',4.8]])L.polyline(line,{color,weight,interactive:false}).addTo(lines);
    fit();
  }};
}
