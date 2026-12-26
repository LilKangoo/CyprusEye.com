// The catalogue, pricing, coupons, referrals, validation and submission stay in transport-booking.js.
const make = (tag, cls, label) => {
  const node = document.createElement(tag);
  node.className = cls;
  if (label != null) node.textContent = label;
  if (tag === 'button') node.type = 'button';
  return node;
};
const change = el => el.dispatchEvent(new Event('change', { bubbles:true }));
const icons = {"bookmark": "\n<svg\n  class=\"lucide lucide-bookmark\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z\" />\n</svg>\n", "users": "\n<svg\n  class=\"lucide lucide-users\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" />\n  <path d=\"M16 3.128a4 4 0 0 1 0 7.744\" />\n  <path d=\"M22 21v-2a4 4 0 0 0-3-3.87\" />\n  <circle cx=\"9\" cy=\"7\" r=\"4\" />\n</svg>\n", "map-pin": "\n<svg\n  class=\"lucide lucide-map-pin\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0\" />\n  <circle cx=\"12\" cy=\"10\" r=\"3\" />\n</svg>\n", "plane": "\n<svg\n  class=\"lucide lucide-plane\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2\" />\n</svg>\n", "circle-dot": "\n<svg\n  class=\"lucide lucide-circle-dot\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <circle cx=\"12\" cy=\"12\" r=\"1\" />\n  <circle cx=\"12\" cy=\"12\" r=\"10\" />\n</svg>\n", "arrow-down-up": "\n<svg\n  class=\"lucide lucide-arrow-down-up\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"m3 16 4 4 4-4\" />\n  <path d=\"M7 20V4\" />\n  <path d=\"m21 8-4-4-4 4\" />\n  <path d=\"M17 4v16\" />\n</svg>\n", "calendar-days": "\n<svg\n  class=\"lucide lucide-calendar-days\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M8 2v3\" />\n  <path d=\"M16 2v3\" />\n  <rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\" />\n  <path d=\"M3 9h18\" />\n  <path d=\"M8 13h.01\" />\n  <path d=\"M12 13h.01\" />\n  <path d=\"M16 13h.01\" />\n  <path d=\"M8 17h.01\" />\n  <path d=\"M12 17h.01\" />\n  <path d=\"M16 17h.01\" />\n</svg>\n", "clock-3": "\n<svg\n  class=\"lucide lucide-clock-3\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <circle cx=\"12\" cy=\"12\" r=\"10\" />\n  <path d=\"M12 6v6h4\" />\n</svg>\n", "arrow-right": "\n<svg\n  class=\"lucide lucide-arrow-right\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M5 12h14\" />\n  <path d=\"m12 5 7 7-7 7\" />\n</svg>\n", "arrow-right-left": "\n<svg\n  class=\"lucide lucide-arrow-right-left\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"m16 3 4 4-4 4\" />\n  <path d=\"M20 7H4\" />\n  <path d=\"m8 21-4-4 4-4\" />\n  <path d=\"M4 17h16\" />\n</svg>\n", "chevron-right": "\n<svg\n  class=\"lucide lucide-chevron-right\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"m9 18 6-6-6-6\" />\n</svg>\n", "car-front": "\n<svg\n  class=\"lucide lucide-car-front\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"m21 8-2 2-1.5-3.7A2 2 0 0 0 15.646 5H8.4a2 2 0 0 0-1.903 1.257L5 10 3 8\" />\n  <path d=\"M7 14h.01\" />\n  <path d=\"M17 14h.01\" />\n  <rect width=\"18\" height=\"8\" x=\"3\" y=\"10\" rx=\"2\" />\n  <path d=\"M5 18v2\" />\n  <path d=\"M19 18v2\" />\n</svg>\n", "map": "\n<svg\n  class=\"lucide lucide-map\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z\" />\n  <path d=\"M15 5.764v15\" />\n  <path d=\"M9 3.236v15\" />\n</svg>\n", "maximize-2": "\n<svg\n  class=\"lucide lucide-maximize-2\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M15 3h6v6\" />\n  <path d=\"m21 3-7 7\" />\n  <path d=\"m3 21 7-7\" />\n  <path d=\"M9 21H3v-6\" />\n</svg>\n", "minimize-2": "\n<svg\n  class=\"lucide lucide-minimize-2\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"m14 10 7-7\" />\n  <path d=\"M20 10h-6V4\" />\n  <path d=\"m3 21 7-7\" />\n  <path d=\"M4 14h6v6\" />\n</svg>\n"};
const car=`<svg viewBox="0 0 165 76" aria-hidden="true"><defs><linearGradient id="silver" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".48" stop-color="#dce8eb"/><stop offset=".53" stop-color="#91aab3"/><stop offset=".9" stop-color="#d7e4e6"/><stop offset="1" stop-color="#69848b"/></linearGradient></defs><ellipse cx="83" cy="63" rx="76" ry="6" fill="#215763" opacity=".14"/><path d="M7 56L10 40Q13 34 44 30L67 14Q96 6 120 15L142 30L154 32L158 51L151 57L19 60Z" fill="url(#silver)" stroke="#547282"/><path d="M51 31L70 16Q91 11 117 17L136 30Z" fill="#193949"/><path d="M91 15L89 31M112 15L120 31" stroke="#90a5b1" stroke-width="3"/><path d="M54 34L140 33M85 34V54M119 34L114 54" stroke="#728f9a" fill="none"/><path d="M9 46H28L20 55H8Z" fill="#173440"/><path d="M12 40L38 38L29 44H12" fill="white"/><path d="M140 34L155 35L156 40L143 39" fill="#f57b54"/><path d="M80 37H74M108 37H102" stroke="#203946" stroke-width="2"/>${[44,131].map(x=>'<circle cx="'+x+'" cy="55" r="13" fill="#14303d"/><circle cx="'+x+'" cy="55" r="8" fill="#b9c9cc" stroke="#61737c" stroke-width="2"/><circle cx="'+x+'" cy="55" r="4" fill="#405866"/>').join('')}</svg>`;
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
  if (!main || !form.querySelector('#ride-loading')) return;
  const [route,extras,contact]=form.querySelectorAll('#ride-fields > .transport-section');
  const get=id=>document.getElementById('transport'+id);
  const fields=[e.originSelect,e.destinationSelect,e.returnOriginSelect,e.returnDestinationSelect];
  const [origin,dest,ro,rd]=fields;
  const wrapper = field => field.closest('.transport-field');
  const quote=get('QuotePanel'), submit=form.querySelector('.transport-submit-row');
  if (!quote || !submit || !contact || !wrapper(origin) || !wrapper(dest)) return;
  for(const key of ['ConfirmQuote','AgreePolicy','ReturnSameExtras'])get(key)?.setAttribute('role','switch');
  const board=form.querySelector('.tv-board'), bar=make('div','tv-bar'), swap=make('button','tv-swap','⇄');
  const geo=form.querySelector('.tv-geo'), mapNode=form.querySelector('.tv-map'), tools=make('div','tv-tools');
  const mode=make('button',''), focus=make('button',''), expand=make('button','','⛶');
  const stats=make('div','tv-stats'), metrics=make('strong',''), note=make('small',''), leg=make('button','');
  const alternatives=make('div','tv-options'), heading=make('div','tv-head'), other=make('strong',''), all=make('button',''), cards=make('div','tv-cards');
  const panel=form.querySelector('.tv-panel'), back=make('button','tv-back'), next=make('button','tv-next');
  const summary=make('button','tv-summary'), label=make('span',''), price=make('strong',''), warning=make('div','tv-warning');
  const itinerary=make('div','tv-itinerary'), trip=make('div','tv-type');
  const one=make('button',''), both=make('button',''), singleOnly=make('small','tv-single');

  const title=main.querySelector('#transportBookingTitle');
  let step=0, picking=false, returning=false, closeUp=true, mapView=null, roads=null;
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
    if(!picking && x.value===id){picking=true;closeUp=false;render();return}
    if(!picking && id===y.value){document.getElementById(y.id+'Picker')?.click();return}
    const field=picking||!x.value?x:y;
    if(geo.classList.contains("tv-large"))expand.click();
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
    picking=false;returning=false;closeUp=true;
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
  function icon(k){
    const i=make('span','ride-icon');
    i.innerHTML=icons[k];i.setAttribute('aria-hidden','true');return i;
  }
  const scroll=make('div','ride-scroll'), dock=make('div','ride-dock'), grip=make('button','ride-grip');
  const top=make('div','ride-top'), save=make('button','ride-save'), saved=new Set();
  const pop=make('dialog','ride-pop'), done=make('button','ride-done'), pax=make('button','ride-pax');
  const card=make('div','ride-card'), info=make('div',''), tag=make('small',''), ride=make('strong',''), included=make('span','');
  const art=make('div','ride-art');art.innerHTML=car;
  info.append(tag,ride,included);card.append(art,info);
  const title2=make('h2',''), blurb=make('p','ride-sub');
  top.append(title2,save);save.append(icon('bookmark'));
  const savedBox=make('details','ride-saved'), savedTitle=make('summary',''), savedList=make('div','');
  savedBox.append(savedTitle,savedList);
  save.onclick=()=>{
    const key=JSON.stringify([origin.value,dest.value]);
    if(saved.has(key))saved.delete(key);else saved.add(key);
    savedBox.open=true;render();
  };
  pax.onclick=()=>pop.showModal();
  done.onclick=()=>pop.close();
  pop.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target.tagName==='INPUT'){ev.preventDefault();ev.target.blur();pop.close()}});
  const sheet=value=>{panel.dataset.sheet=value;grip.setAttribute('aria-expanded',String(value==='open'))};
  grip.onclick=()=>sheet(panel.dataset.sheet==='open'?'normal':'open');
  let start;
  grip.onpointerdown=ev=>{start=ev.clientY;grip.setPointerCapture(ev.pointerId)};
  grip.onpointerup=ev=>{
    const d=ev.clientY-start;
    if(Math.abs(d)<20)return;
    const fn=e=>{e.stopImmediatePropagation();grip.removeEventListener('click',fn,true)};
    grip.addEventListener('click',fn,true);
    setTimeout(()=>grip.removeEventListener('click',fn,true),400);
    sheet(d<0?'open':panel.dataset.sheet==='open'?'normal':'mini');
  };
  function go(to,scrollTop=true) {
    if(to>step&&!canAdvance())return;
    step=to;panel.dataset.step=String(step);
    route.hidden=step!==0;
    for(const node of [quote,submit,itinerary,contact,back])node.hidden=step!==2;
    dock.hidden=step===2;
    sheet(step===2?'open':'normal');
    render();
    if(scrollTop){scroll.scrollTop=0;(step===2?back:one).focus({preventScroll:true})}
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
    title2.textContent=t('Zaplanuj przejazd','Plan your ride','תכנון נסיעה');
    blurb.textContent=t('Prywatny transfer na Cyprze','Private transfer in Cyprus','הסעה פרטית בקפריסין');
    save.disabled=!active;
    save.ariaLabel=t('Zapisz trasę w tej karcie','Save route in this tab','שמירת מסלול בכרטיסייה');
    save.setAttribute('aria-pressed',String(saved.has(JSON.stringify([origin.value,dest.value]))));
    savedBox.hidden=!saved.size;
    savedTitle.textContent=t('Zapisane w tej karcie','Saved in this tab','נשמרו בכרטיסייה')+' ('+saved.size+')';
    savedList.replaceChildren();
    for(const key of saved){
      const [a,b]=JSON.parse(key),item=make('button','',name(a)+' → '+name(b));
      item.onclick=()=>{setPair(a,b);savedBox.open=false};
      savedList.append(item);
    }
    grip.ariaLabel=t('Zmień wysokość panelu','Resize panel','שינוי גובה הלוח');
    const people=make('span',''), count=get('Passengers').value, bags=Number(get('Bags').value)+Number(get('OversizeBags').value);
    const more=t('Pasażerowie, bagaż i dodatki','Passengers, bags and extras','נוסעים, מטען ותוספות');
    people.append(make('strong','',t(count+' os. · '+bags+' szt. bagażu',count+' passengers · '+bags+' bags',count+' נוסעים · '+bags+' תיקים')),make('small','',more));
    pax.replaceChildren(icon('users'),people,icon('chevron-right'));
    extras.querySelector('h2').textContent=more;
    done.textContent=t('Gotowe','Done','סיום')+(total?.isBookable?' · '+money(total.total,total.currency):'');
    tag.textContent=t('PRYWATNY TRANSFER','PRIVATE TRANSFER','הסעה פרטית');
    ride.textContent=t('Całe auto dla Ciebie','A car just for you','רכב פרטי עבורך');
    card.hidden=!active;
    if(active){
      const {included_passengers:a,included_bags:b,included_large_bags:c}=active;
      included.textContent=t('W cenie '+a+' os. · '+b+' podręczne · '+c+' duże','Includes '+a+' people · '+b+' small · '+c+' large','כולל '+a+' נוסעים · '+b+' קטנים · '+c+' גדולים');
    }
    next.disabled=!canAdvance()||!!total?.hasBlockingCapacity;
    next.textContent=t('Dalej','Continue','המשך');next.append(icon('arrow-right'));
    back.textContent=t('‹  Edytuj przejazd','‹  Edit ride','עריכת נסיעה');
    label.textContent=t('Razem','Total','סה״כ');
    label.append(' ⌃');price.textContent=total?.isBookable?money(total.total,total.currency):'—';
    contact.querySelector('h2').textContent=t('Dane i wycena','Details & price','פרטים ומחיר');
    metrics.hidden=!data;
    warning.textContent=badTime()?t('Powrót musi być później niż wyjazd.','Return must be after pickup.','החזרה צריכה להיות אחרי היציאה.'):total?.hasBlockingCapacity ? total.warnings.join(' ') :
      (!canAdvance()&&step!==2 ? get('QuoteStatus').textContent || t('Uzupełnij trasę i termin.','Choose your route and time.','בחרו מסלול ומועד.'):'');
    warning.hidden=!warning.textContent;
    swap.disabled=!find(dest.value,origin.value);
    swap.title=swap.ariaLabel=t('Odwróć trasę','Reverse route','החלפת כיוון');
    one.textContent=t('W jedną stronę','One way','כיוון אחד');
    both.textContent=t('Z powrotem','Round trip','הלוך ושוב');
    one.prepend(icon('arrow-right'));both.prepend(icon('arrow-right-left'));
    both.disabled=!active||!allowsReturn(active);
    singleOnly.hidden=!active||!both.disabled;
    singleOnly.textContent=t('Dostępny tylko przejazd w jedną stronę.','Only one-way bookings are available.','ניתן להזמין כיוון אחד בלבד.');
    one.setAttribute('aria-pressed',String(!isReturn));both.setAttribute('aria-pressed',String(isReturn));
    mode.textContent=picking||!x?t('Wskaż start','Pick a start','בחרו מוצא'):t('Zmień start','Change pickup','שינוי מוצא');
    mode.setAttribute('aria-pressed',String(picking||!x));
    focus.textContent=closeUp?t('Cała wyspa','Whole island','כל האי'):t('Przybliż trasę','Zoom to route','הגדלת מסלול');
    focus.prepend(icon('map'));focus.disabled=!data;expand.replaceChildren(icon(geo.classList.contains('tv-large')?'minimize-2':'maximize-2'));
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
  board.append(geo);geo.append(metrics);stats.append(leg,note);
  summary.append(label,price);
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

  submit.append(e.submitButton);
  const grid=route.querySelector('.transport-field-grid');
  route.querySelector('h2').hidden=true;
  route.prepend(top,blurb);
  grid.before(bar);
  for(const [field,k] of [[origin,'circle-dot'],[dest,'map-pin'],[e.travelDateInput,'calendar-days'],[e.travelTimeInput,'clock-3']]){
    wrapper(field).prepend(icon(k));wrapper(field).classList.add('ride-field');
  }
  swap.replaceChildren(icon('arrow-down-up'));
  route.append(pax,card,savedBox,stats,alternatives);
  pop.append(extras,done);
  dock.append(summary,next);
  scroll.append(back,route,itinerary,contact,quote,submit);
  panel.append(grip,scroll,warning,dock,pop);

  next.onclick=()=>go(2);back.onclick=()=>go(0);
  both.addEventListener('click',()=>sheet('open'));
  // The submit handler resets the form before emitting the accepted booking.
  // Read the submitted total from the event, never from the next ride's quote.
  const confirmation=make('dialog','ride-receipt'), content=get('SubmitSuccess');
  content.className='ride-receipt-body';
  content.hidden=false;
  confirmation.setAttribute('aria-labelledby','ride-received');
  confirmation.setAttribute('aria-describedby','ride-reference ride-amount ride-mail');
  confirmation.append(content);
  document.body.append(confirmation);
  confirmation.onclose=()=>{
    content.replaceChildren();
    returning=picking=false;
    closeUp=true;
    go(0);
  };
  document.addEventListener('ce:transport:booking-submitted',({detail})=>{
    if(!detail || confirmation.open)return;
    const mark=make('div','ride-tick');
    mark.setAttribute('aria-hidden','true');
    mark.innerHTML='<svg viewBox="0 0 40 40" width="44" height="44" fill="none"><path d="M8 21l8 8L32 12" stroke="white" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const heading=make('h2','',t('Mamy Twoje zgłoszenie!','Request received!','הבקשה התקבלה!'));
    heading.id='ride-received';
    const note=make('p','',t('Sprawdzimy dostępność kierowcy i odpowiemy e-mailem.','We’ll check driver availability and email you.','נבדוק זמינות נהג ונשיב בדוא״ל.'));
    const summary=make('div','ride-receipt-summary');
    const row=(id,label,value)=>{
      const line=make('div','');
      line.id=id;
      line.append(make('span','',label),make('bdi','',value));
      summary.append(line);
    };
    if(detail.bookingId && detail.bookingId!=='--------')
      row('ride-reference',t('Numer rezerwacji','Booking reference','מספר הזמנה'),'#'+detail.bookingId);
    row('ride-amount',detail.isRoundTrip?t('Razem w obie strony','Round-trip total','סה״כ הלוך ושוב'):t('Razem','Total','סה״כ'),money(detail.total,detail.currency));
    const mail=make('p','ride-mail',t('W ciągu 24 godzin sprawdź skrzynkę odbiorczą i folder Spam.','Please check your email and spam folder within 24 hours.','בדקו את תיבת הדואר ואת תיקיית הספאם בתוך 24 שעות.'));
    mail.id='ride-mail';
    const ok=make('button','',t('OK, wróć do transferów','OK, back to transfers','אישור וחזרה להסעות'));
    ok.autofocus=true;
    ok.onclick=()=>confirmation.close();
    content.replaceChildren(mark,heading,note,summary,mail);
    if(detail.compatibilityHint)content.append(make('small','',detail.compatibilityHint));
    content.append(ok);
    confirmation.showModal();
  });
  const resize=()=>{
    const bottom=document.querySelector('.ce-bottom-nav');
    main.style.setProperty('--ride-inset',main.offsetTop+(bottom?.offsetHeight||0)+'px');
  };
  resize();
  window.addEventListener('resize',resize);
  for(const item of document.querySelectorAll('header,.ce-bottom-nav,.ce-service-strip'))new ResizeObserver(resize).observe(item);
  for(const field of route.querySelectorAll('.ride-field')){
    field.addEventListener('click',ev=>{
      if(!ev.target.closest('button,input,select,label'))field.querySelector('button')?.click();
    });
  }
  const receipt=make('dialog','ride-pop'), closeReceipt=make('button','ride-done');
  panel.append(receipt);
  summary.onclick=()=>{
    if(!state.lastQuote?.isBookable)return;
    const clone=quote.cloneNode(true);
    clone.hidden=false;
    clone.querySelectorAll('input,button,.transport-coupon-box,.transport-referral-box,label').forEach(el=>el.remove());
    for(const node of [clone,...clone.querySelectorAll('[id]')])node.removeAttribute('id');
    closeReceipt.textContent=t('Zamknij','Close','סגירה');
    receipt.replaceChildren(clone,closeReceipt);receipt.showModal();
  };
  closeReceipt.onclick=()=>receipt.close();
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
    if(large)document.body.append(geo);else board.append(geo);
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
      if(step!==2||pop.open){ev.preventDefault();ev.stopImmediatePropagation();if(!pop.open&&canAdvance())go(2)}
    },true);
    e.miniOpenQuoteButton?.addEventListener('click',ev=>{
      if(step===2)return;
      ev.stopImmediatePropagation();panel.scrollIntoView({block:'start'});
    },true);
  }
  // Start with a priced example from the active catalogue only when the URL has no preset.
  if(!state.deepLinkRouteId && origin.value===state.locations[0]?.id && dest.value===state.locations[1]?.id){
    const id=k=>state.locations.find(l=>l.code===k)?.id;
    const a=id('larnaca_airport'),b=id('protaras');
    if(find(a,b))setPair(a,b);
  }
  go(0,false);
  form.querySelector('#ride-loading').dispatchEvent(new Event('ride-ready'));
  resize();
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
  function endpoint(point,start,k,title,id){
    const marker=make('button','ride-point '+(start?'ride-start':'ride-end'));
    marker.ariaLabel=title;
    const dot=make('span','ride-dot');
    dot.innerHTML=icons[k.endsWith('_airport')?'plane':start?'circle-dot':'map-pin'];
    marker.append(dot,make('span','ride-flag',title));
    marker.onclick=()=>selectPin(id);
    L.marker(point,{keyboard:false,icon:L.divIcon({className:'ride-marker',iconSize:[34,34],iconAnchor:[17,32],html:marker})}).addTo(marks);
  }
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
      if(closeUp&&current.data&&!picking){if(active)endpoint(point,id===x,k,name(id),id);continue}
      if(!ok&&small)continue;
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
    const {x:w,y:h}=map.getSize();
    if(!current||!w||!h)return;
    const panel=mapNode.closest('form')?.querySelector('.tv-panel');
    const off=panel&&panel.offsetWidth<w*.8?panel.offsetWidth+20:0;
    const rtl=getComputedStyle(document.body).direction==='rtl';
    const px=Math.min(100,(w-off)*.21);
    const bounds=current.closeUp&&line?line:[[34.55,32.21],[35.69,34.59]];
    map.fitBounds(bounds,{animate:false,paddingTopLeft:[(rtl?0:off)+px,Math.min(126,h*.38)],paddingBottomRight:[(rtl?off:0)+px,Math.min(110,h*.29)],maxZoom:12});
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
    if(line)for(const [color,weight] of [['#fff',9],['#007e71',5.5]])L.polyline(line,{color,weight,interactive:false}).addTo(lines);
    fit();
  }};
}
