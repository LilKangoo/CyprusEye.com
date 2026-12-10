// Candidate, shared by the existing notification Edge Function. No payment actions.
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const mailbox=/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const date=/^\d{4}-\d{2}-\d{2}$/;
const customerOrdersUrl='https://cypruseye.com/achievements.html?section=reservations';
export function renderStayNotice(claim,id){
 if(!claim||claim.state!=='claimed'||claim.delivery_id!==id||!uuid.test(id)||!uuid.test(claim.order_id||'')||!uuid.test(claim.attempt_id||'')||!['A','B','C'].includes(claim.mode)||!['guest','partner'].includes(claim.audience)||!['confirmed','cancelled','payment_required'].includes(claim.decision)||!['en','pl','he'].includes(claim.lang)||typeof claim.email!=='string'||claim.email.length>254||!mailbox.test(claim.email)||!date.test(claim.arrival_date||'')||!date.test(claim.departure_date||'')||claim.departure_date<=claim.arrival_date||(claim.decision==='confirmed'&&claim.mode==='A'&&claim.mode_a_fee_confirmed!==true)) return null;
 if(claim.decision==='payment_required'){
  const url=claim.checkout_url,expiry=Date.parse(claim.payment_expires_at);
  if(claim.mode!=='A'||claim.audience!=='guest'||!Number.isSafeInteger(claim.payment_amount_minor)||claim.payment_amount_minor<=0||claim.payment_amount_minor>99999999||typeof url!=='string'||url.length>4096||!/^https:\/\/checkout\.stripe\.com\/[A-Za-z0-9][A-Za-z0-9._~!$&'()*+,;=:@%/?#-]*$/.test(url)||/%(?![0-9A-Fa-f]{2})/.test(url)||/(\/|%2f)([.]|%2e){1,2}(\/|%2f|$)/i.test(url.split(/[?#]/)[0])||!Number.isFinite(expiry)||expiry<=Date.now())return null;
  const words={
   en:{title:'Pay your reservation fee',body:'The partner has accepted your request. Sign in or create a verified account with the email used for your booking, then pay the CyprusEye reservation fee through Stripe from My Orders & Bookings. Your stay is confirmed only after verified payment. Arrange the remaining balance directly with the partner.',fee:'Reservation fee',deadline:'Payment deadline (Cyprus time)',action:'Open My Orders & Bookings'},
   pl:{title:'Opłać rezerwację',body:'Partner zaakceptował Twoje zapytanie. Zaloguj się lub utwórz zweryfikowane konto na e-mail podany podczas rezerwacji, a następnie opłać opłatę rezerwacyjną CyprusEye przez Stripe w panelu zamówień. Pobyt zostanie potwierdzony dopiero po zweryfikowaniu płatności. Pozostałą należność rozlicz bezpośrednio z partnerem.',fee:'Opłata rezerwacyjna',deadline:'Termin płatności (czas cypryjski)',action:'Otwórz moje rezerwacje'},
   he:{title:'תשלום דמי הזמנה',body:'השותף אישר את בקשתך. יש להתחבר או ליצור חשבון מאומת עם כתובת הדוא״ל של ההזמנה, ולשלם דרך Stripe באזור ההזמנות. השהייה תאושר לאחר אימות התשלום. את היתרה יש להסדיר ישירות מול השותף.',fee:'דמי הזמנה',deadline:'מועד אחרון לתשלום (שעון קפריסין)',action:'פתיחת ההזמנות שלי'}
  }[claim.lang];
  const locale={en:'en-GB',pl:'pl-PL',he:'he-IL'}[claim.lang];
  const fee=words.fee+': '+new Intl.NumberFormat(locale,{style:'currency',currency:'EUR'}).format(claim.payment_amount_minor/100);
  const deadline=words.deadline+': '+new Intl.DateTimeFormat(locale,{timeZone:'Asia/Nicosia',dateStyle:'medium',timeStyle:'short'}).format(new Date(expiry));
  const dates=claim.arrival_date+' – '+claim.departure_date;
  const esc=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/'/g,'&#39;');
  return {to:claim.email,subject:words.title+' — 7 Kamares',text:[words.title,words.body,fee,deadline,dates,claim.order_id,customerOrdersUrl].join('\n\n'),html:'<div dir="'+(claim.lang==='he'?'rtl':'ltr')+'" lang="'+claim.lang+'"><h2>'+esc(words.title)+'</h2>'+[words.body,fee,deadline,dates,claim.order_id].map(x=>'<p>'+esc(x)+'</p>').join('')+'<p><a href="'+esc(customerOrdersUrl)+'">'+esc(words.action)+'</a></p></div>'};
 }
 const copy={
 en:{confirmed:'Hotel stay confirmed',cancelled:'Hotel stay cancelled',dates:'Stay',ref:'Booking reference',guestConfirmed:'Your stay at 7 Kamares has been confirmed. Check your booking receipt for the applicable payment and remaining balance details.',partnerConfirmed:'A stay at 7 Kamares has been confirmed automatically. Please check the partner panel for booking and settlement details.',guestCancelled:'Your stay at 7 Kamares has been cancelled. Any applicable refund is handled separately by the relevant payment recipient according to the booking conditions. This email is not a refund confirmation.',partnerCancelled:'A confirmed stay at 7 Kamares has been cancelled. Please check the partner panel. Any applicable financial settlement is handled separately.'},
 pl:{confirmed:'Pobyt potwierdzony',cancelled:'Pobyt anulowany',dates:'Termin pobytu',ref:'Numer rezerwacji',guestConfirmed:'Twój pobyt w 7 Kamares został potwierdzony. Informacje o płatnościach i pozostałej należności znajdziesz w potwierdzeniu rezerwacji.',partnerConfirmed:'Pobyt w 7 Kamares został potwierdzony automatycznie. Sprawdź szczegóły rezerwacji i rozliczenia w panelu partnera.',guestCancelled:'Twój pobyt w 7 Kamares został anulowany. Ewentualny zwrot obsługuje osobno właściwy odbiorca płatności zgodnie z warunkami rezerwacji. Ta wiadomość nie potwierdza zwrotu.',partnerCancelled:'Potwierdzony pobyt w 7 Kamares został anulowany. Sprawdź panel partnera. Ewentualne rozliczenie odbywa się osobno.'},
 he:{confirmed:'השהייה אושרה',cancelled:'השהייה בוטלה',dates:'תאריכי השהייה',ref:'מספר הזמנה',guestConfirmed:'השהייה שלך ב-7 Kamares אושרה. פרטי התשלום והיתרה מופיעים באישור ההזמנה.',partnerConfirmed:'שהייה ב-7 Kamares אושרה אוטומטית. יש לבדוק את פרטי ההזמנה וההתחשבנות בלוח הבקרה לשותפים.',guestCancelled:'השהייה שלך ב-7 Kamares בוטלה. החזר כספי, אם מגיע, יטופל בנפרד על ידי מקבל התשלום לפי תנאי ההזמנה. הודעה זו אינה אישור החזר.',partnerCancelled:'שהייה מאושרת ב-7 Kamares בוטלה. יש לבדוק את לוח הבקרה לשותפים. ההתחשבנות הכספית מטופלת בנפרד.'}
 }[claim.lang];
 const title=copy[claim.decision];const message=claim.mode==='A'&&claim.decision==='confirmed'&&claim.audience==='partner'?{en:'A stay at 7 Kamares has been confirmed after the verified reservation fee payment. Please check the partner panel.',pl:'Pobyt w 7 Kamares został potwierdzony po zweryfikowaniu opłaty rezerwacyjnej. Sprawdź panel partnera.',he:'השהייה ב-7 Kamares אושרה לאחר אימות תשלום דמי ההזמנה. יש לבדוק את לוח הבקרה לשותפים.'}[claim.lang]:copy[claim.audience+(claim.decision==='confirmed'?'Confirmed':'Cancelled')];const dates=copy.dates+': '+claim.arrival_date+' – '+claim.departure_date;const ref=copy.ref+': '+claim.order_id;
 return {to:claim.email,subject:title+' — 7 Kamares',text:[title,message,dates,ref,'https://cypruseye.com'].join('\n\n'),html:`<div dir="${claim.lang==='he'?'rtl':'ltr'}" lang="${claim.lang}"><h2>${title}</h2><p>${message}</p><p>${dates}</p><p>${ref}</p><p><a href="https://cypruseye.com">CyprusEye.com</a></p></div>`};
}

export const HOTEL_FEE_TEMPLATE_KEY='hotel_reservation_fee_requested';
const feeCopy={
 en:['Hotel','Stay','Reservation fee','Payment deadline (Cyprus time)','Booking reference','Sign in using the verified booking email before paying. Your stay is confirmed only after verified payment. Arrange the remaining balance directly with the partner.'],
 pl:['Hotel','Termin pobytu','Opłata rezerwacyjna','Termin płatności (czas cypryjski)','Numer rezerwacji','Przed płatnością zaloguj się na konto ze zweryfikowanym e-mailem rezerwacji. Pobyt zostanie potwierdzony dopiero po zweryfikowaniu płatności. Pozostałą należność rozlicz bezpośrednio z partnerem.'],
 he:['מלון','תאריכי השהייה','דמי הזמנה','מועד אחרון לתשלום (שעון קפריסין)','מספר הזמנה','לפני התשלום התחברו לחשבון עם כתובת הדוא״ל המאומתת של ההזמנה. השהייה תאושר לאחר אימות התשלום. את היתרה יש להסדיר ישירות מול השותף.']
};
const feeEsc=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/'/g,'&#39;');
function feeVariables(claim){
 const locale={en:'en-GB',pl:'pl-PL',he:'he-IL'}[claim.lang];
 return {
  hotel_name:'7 Kamares',booking_reference:claim.order_id,stay_dates:claim.arrival_date+' – '+claim.departure_date,
  reservation_fee:new Intl.NumberFormat(locale,{style:'currency',currency:'EUR'}).format(claim.payment_amount_minor/100),
  currency:'EUR',payment_deadline:new Intl.DateTimeFormat(locale,{timeZone:'Asia/Nicosia',dateStyle:'medium',timeStyle:'short'}).format(new Date(claim.payment_expires_at)),
  payment_url:customerOrdersUrl
 };
}
// Editable prose is separate from the immutable, verified payment details.
// Only a valid, unexpired Mode A guest claim may render this template.
export function renderHotelFeeTemplate(claim,id,content){
 const fallback=renderStayNotice(claim,id);
 if(!fallback||claim.decision!=='payment_required')return null;
 const entry=content?.[claim.lang];
 if(!entry||typeof entry!=='object'||Array.isArray(entry))return null;
 const vars=feeVariables(claim),copy=feeCopy[claim.lang];
 try{
  const replace=(value,html=false)=>{
   if(typeof value!=='string')return '';
   return value.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g,(_,name)=>{
    if(!Object.prototype.hasOwnProperty.call(vars,name))throw Error('unknown_variable');
    return html?feeEsc(vars[name]):vars[name];
   }).trim();
  };
  const subject=replace(entry.subject),heading=replace(entry.heading),intro=replace(entry.intro),cta=replace(entry.cta);
  if(!subject||!heading||!intro||!cta||/[\r\n]/.test(subject)||subject.length>998)return null;
  const custom=replace(entry.html,true);
  // Custom HTML is an admin-authored body fragment, not a way to replace the canonical payment controls.
  const body=custom||'<p style="margin:0 0 20px;color:#475569;font-size:16px;line-height:1.55">'+feeEsc(intro)+'</p>';
  const values=[vars.hotel_name,vars.stay_dates,vars.reservation_fee,vars.payment_deadline,vars.booking_reference];
  const details=values.map((v,i)=>copy[i]+': '+v);
  const rows=values.map((v,i)=>'<tr><td style="padding:6px 8px;color:#475569;font-size:13px">'+feeEsc(copy[i])+'</td><td style="padding:6px 8px;font-size:13px;font-weight:700;overflow-wrap:anywhere">'+feeEsc(v)+'</td></tr>').join('');
  const html='<div lang="'+claim.lang+'" dir="'+(claim.lang==='he'?'rtl':'ltr')+'" style="background:#eef4ff;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#0f172a"><div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:18px;padding:28px"><table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 18px"><tr><td style="padding:0 7px 0 0"><img src="https://cypruseye.com/assets/cyprus_logo-1000x1054.png" alt="" width="16" height="16" style="display:block"></td><td style="font-size:12px;font-weight:900;letter-spacing:.14em;text-transform:uppercase;color:#ef4444">CyprusEye</td></tr></table><h1 style="font-size:24px;line-height:1.25;margin:0 0 16px">'+feeEsc(heading)+'</h1>'+body+'<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f1f5f9;border-radius:12px;margin:16px 0">'+rows+'</table><p style="font-size:13px;color:#475569;line-height:1.5">'+feeEsc(copy[5])+'</p><p style="margin:20px 0 0"><a href="'+feeEsc(vars.payment_url)+'" style="display:inline-block;background:#ef4444;color:#ffffff;text-decoration:none;border-radius:10px;padding:12px 18px;font-weight:800">'+feeEsc(cta)+'</a></p></div></div>';
  return {to:fallback.to,subject,html,text:[heading,intro,...details,copy[5],cta+': '+vars.payment_url].join('\n\n')};
 }catch(_){return null;}
}
async function loadHotelFeeTemplate(supabase){
 try{
  const {data:catalog,error}=await supabase.from('email_template_catalog').select('key,active_version_id,production_enabled').eq('key',HOTEL_FEE_TEMPLATE_KEY).eq('is_active',true).maybeSingle();
  if(error||catalog?.key!==HOTEL_FEE_TEMPLATE_KEY||catalog.production_enabled!==true||!uuid.test(catalog.active_version_id||''))return null;
  const {data:version,error:versionError}=await supabase.from('email_template_versions').select('id,template_key,status,content').eq('id',catalog.active_version_id).eq('template_key',HOTEL_FEE_TEMPLATE_KEY).eq('status','published').maybeSingle();
  return !versionError&&version?.id===catalog.active_version_id&&version.template_key===HOTEL_FEE_TEMPLATE_KEY&&version.status==='published'?version.content:null;
 }catch(_){return null;}
}

export async function deliverStayNotice({supabase,id,send,combined=false}){
 if(typeof id!=='string'||!uuid.test(id))return {ok:false,code:'invalid_delivery'};
 try{
  const {data,error}=await supabase.rpc(combined===true?'hotel_v2_service_claim_stay_or_reminder_v2':'hotel_v2_service_claim_stay_notice_v1',{p_delivery_id:id});
  if(error||!data)return {ok:false,code:'claim_failed'};
  if(data.state==='sent'||data.state==='superseded')return {ok:true,code:data.state};
  if(data.state==='review_required'||data.state==='recipient_unavailable')return {ok:false,code:data.state};
  let mail=renderStayNotice(data,id);if(!mail)return {ok:false,code:'invalid_claim'};
  if(data.decision==='payment_required'){
   const content=await loadHotelFeeTemplate(supabase);
   // Re-check the expiry after the DB read, including the fallback path.
   mail=renderHotelFeeTemplate(data,id,content)||renderStayNotice(data,id);
   if(!mail)return {ok:false,code:'invalid_claim'};
  }
  let sent=false;try{sent=(await send(mail))===true;}catch(_){sent=false;}
  const finish=await supabase.rpc(combined===true?'hotel_v2_service_finish_stay_or_reminder_v2':'hotel_v2_service_finish_stay_notice_v1',{p_delivery_id:id,p_attempt_id:data.attempt_id,p_sent:sent});
  if(finish.error||finish.data!==true)return {ok:false,code:'review_required'};
  return sent?{ok:true,code:'sent'}:{ok:false,code:'review_required'};
 }catch(_){return {ok:false,code:'review_required'};}
}
export async function paidPendingNoticeDecision(supabase,id){
 if(typeof id!=='string'||!uuid.test(id))return 'unavailable';
 try{const r=await supabase.rpc('hotel_v2_service_skip_paid_pending_notice_v1',{p_fulfillment_id:id});return r.error||typeof r.data!=='boolean'?'unavailable':r.data?'skip':'continue';}catch(_){return 'unavailable';}
}
