// Candidate, shared by the existing notification Edge Function. No payment actions.
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const mailbox=/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const date=/^\d{4}-\d{2}-\d{2}$/;
export function renderStayNotice(claim,id){
 if(!claim||claim.state!=='claimed'||claim.delivery_id!==id||!uuid.test(id)||!uuid.test(claim.order_id||'')||!uuid.test(claim.attempt_id||'')||!['A','B','C'].includes(claim.mode)||!['guest','partner'].includes(claim.audience)||!['confirmed','cancelled','payment_required'].includes(claim.decision)||!['en','pl','he'].includes(claim.lang)||typeof claim.email!=='string'||claim.email.length>254||!mailbox.test(claim.email)||!date.test(claim.arrival_date||'')||!date.test(claim.departure_date||'')||claim.departure_date<=claim.arrival_date||(claim.decision==='confirmed'&&claim.mode==='A'&&claim.mode_a_fee_confirmed!==true)) return null;
 if(claim.decision==='payment_required'){
  const url=claim.checkout_url,expiry=Date.parse(claim.payment_expires_at);
  if(claim.mode!=='A'||claim.audience!=='guest'||!Number.isSafeInteger(claim.payment_amount_minor)||claim.payment_amount_minor<=0||claim.payment_amount_minor>99999999||typeof url!=='string'||url.length>4096||!/^https:\/\/checkout\.stripe\.com\/[A-Za-z0-9][A-Za-z0-9._~!$&'()*+,;=:@%/?#-]*$/.test(url)||/%(?![0-9A-Fa-f]{2})/.test(url)||/(\/|%2f)([.]|%2e){1,2}(\/|%2f|$)/i.test(url.split(/[?#]/)[0])||!Number.isFinite(expiry)||expiry<=Date.now())return null;
  const words={
   en:{title:'Pay your reservation fee',body:'The partner has accepted your request. Pay the CyprusEye reservation fee using Stripe. Your stay is confirmed only after verified payment. Arrange the remaining balance directly with the partner.',fee:'Reservation fee',deadline:'Payment deadline (Cyprus time)',action:'Pay securely with Stripe'},
   pl:{title:'Opłać rezerwację',body:'Partner zaakceptował Twoje zapytanie. Opłać opłatę rezerwacyjną CyprusEye przez Stripe. Pobyt zostanie potwierdzony dopiero po zweryfikowaniu płatności. Pozostałą należność rozlicz bezpośrednio z partnerem.',fee:'Opłata rezerwacyjna',deadline:'Termin płatności (czas cypryjski)',action:'Zapłać bezpiecznie przez Stripe'},
   he:{title:'תשלום דמי הזמנה',body:'השותף אישר את בקשתך. יש לשלם את דמי ההזמנה באמצעות Stripe. השהייה תאושר לאחר אימות התשלום. את היתרה יש להסדיר ישירות מול השותף.',fee:'דמי הזמנה',deadline:'מועד אחרון לתשלום (שעון קפריסין)',action:'תשלום מאובטח באמצעות Stripe'}
  }[claim.lang];
  const locale={en:'en-GB',pl:'pl-PL',he:'he-IL'}[claim.lang];
  const fee=words.fee+': '+new Intl.NumberFormat(locale,{style:'currency',currency:'EUR'}).format(claim.payment_amount_minor/100);
  const deadline=words.deadline+': '+new Intl.DateTimeFormat(locale,{timeZone:'Asia/Nicosia',dateStyle:'medium',timeStyle:'short'}).format(new Date(expiry));
  const dates=claim.arrival_date+' – '+claim.departure_date;
  const esc=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/'/g,'&#39;');
  return {to:claim.email,subject:words.title+' — 7 Kamares',text:[words.title,words.body,fee,deadline,dates,claim.order_id,url].join('\n\n'),html:'<div dir="'+(claim.lang==='he'?'rtl':'ltr')+'" lang="'+claim.lang+'"><h2>'+esc(words.title)+'</h2>'+[words.body,fee,deadline,dates,claim.order_id].map(x=>'<p>'+esc(x)+'</p>').join('')+'<p><a href="'+esc(url)+'">'+esc(words.action)+'</a></p></div>'};
 }
 const copy={
 en:{confirmed:'Hotel stay confirmed',cancelled:'Hotel stay cancelled',dates:'Stay',ref:'Booking reference',guestConfirmed:'Your stay at 7 Kamares has been confirmed. Check your booking receipt for the applicable payment and remaining balance details.',partnerConfirmed:'A stay at 7 Kamares has been confirmed automatically. Please check the partner panel for booking and settlement details.',guestCancelled:'Your stay at 7 Kamares has been cancelled. Any applicable refund is handled separately by the relevant payment recipient according to the booking conditions. This email is not a refund confirmation.',partnerCancelled:'A confirmed stay at 7 Kamares has been cancelled. Please check the partner panel. Any applicable financial settlement is handled separately.'},
 pl:{confirmed:'Pobyt potwierdzony',cancelled:'Pobyt anulowany',dates:'Termin pobytu',ref:'Numer rezerwacji',guestConfirmed:'Twój pobyt w 7 Kamares został potwierdzony. Informacje o płatnościach i pozostałej należności znajdziesz w potwierdzeniu rezerwacji.',partnerConfirmed:'Pobyt w 7 Kamares został potwierdzony automatycznie. Sprawdź szczegóły rezerwacji i rozliczenia w panelu partnera.',guestCancelled:'Twój pobyt w 7 Kamares został anulowany. Ewentualny zwrot obsługuje osobno właściwy odbiorca płatności zgodnie z warunkami rezerwacji. Ta wiadomość nie potwierdza zwrotu.',partnerCancelled:'Potwierdzony pobyt w 7 Kamares został anulowany. Sprawdź panel partnera. Ewentualne rozliczenie odbywa się osobno.'},
 he:{confirmed:'השהייה אושרה',cancelled:'השהייה בוטלה',dates:'תאריכי השהייה',ref:'מספר הזמנה',guestConfirmed:'השהייה שלך ב-7 Kamares אושרה. פרטי התשלום והיתרה מופיעים באישור ההזמנה.',partnerConfirmed:'שהייה ב-7 Kamares אושרה אוטומטית. יש לבדוק את פרטי ההזמנה וההתחשבנות בלוח הבקרה לשותפים.',guestCancelled:'השהייה שלך ב-7 Kamares בוטלה. החזר כספי, אם מגיע, יטופל בנפרד על ידי מקבל התשלום לפי תנאי ההזמנה. הודעה זו אינה אישור החזר.',partnerCancelled:'שהייה מאושרת ב-7 Kamares בוטלה. יש לבדוק את לוח הבקרה לשותפים. ההתחשבנות הכספית מטופלת בנפרד.'}
 }[claim.lang];
 const title=copy[claim.decision];const message=claim.mode==='A'&&claim.decision==='confirmed'&&claim.audience==='partner'?{en:'A stay at 7 Kamares has been confirmed after the verified reservation fee payment. Please check the partner panel.',pl:'Pobyt w 7 Kamares został potwierdzony po zweryfikowaniu opłaty rezerwacyjnej. Sprawdź panel partnera.',he:'השהייה ב-7 Kamares אושרה לאחר אימות תשלום דמי ההזמנה. יש לבדוק את לוח הבקרה לשותפים.'}[claim.lang]:copy[claim.audience+(claim.decision==='confirmed'?'Confirmed':'Cancelled')];const dates=copy.dates+': '+claim.arrival_date+' – '+claim.departure_date;const ref=copy.ref+': '+claim.order_id;
 return {to:claim.email,subject:title+' — 7 Kamares',text:[title,message,dates,ref,'https://cypruseye.com'].join('\n\n'),html:`<div dir="${claim.lang==='he'?'rtl':'ltr'}" lang="${claim.lang}"><h2>${title}</h2><p>${message}</p><p>${dates}</p><p>${ref}</p><p><a href="https://cypruseye.com">CyprusEye.com</a></p></div>`};
}
export async function deliverStayNotice({supabase,id,send}){
 if(typeof id!=='string'||!uuid.test(id))return {ok:false,code:'invalid_delivery'};
 try{
  const {data,error}=await supabase.rpc('hotel_v2_service_claim_stay_notice_v1',{p_delivery_id:id});
  if(error||!data)return {ok:false,code:'claim_failed'};
  if(data.state==='sent'||data.state==='superseded')return {ok:true,code:data.state};
  if(data.state==='review_required'||data.state==='recipient_unavailable')return {ok:false,code:data.state};
  const mail=renderStayNotice(data,id);if(!mail)return {ok:false,code:'invalid_claim'};
  let sent=false;try{sent=(await send(mail))===true;}catch(_){sent=false;}
  const finish=await supabase.rpc('hotel_v2_service_finish_stay_notice_v1',{p_delivery_id:id,p_attempt_id:data.attempt_id,p_sent:sent});
  if(finish.error||finish.data!==true)return {ok:false,code:'review_required'};
  return sent?{ok:true,code:'sent'}:{ok:false,code:'review_required'};
 }catch(_){return {ok:false,code:'review_required'};}
}
export async function paidPendingNoticeDecision(supabase,id){
 if(typeof id!=='string'||!uuid.test(id))return 'unavailable';
 try{const r=await supabase.rpc('hotel_v2_service_skip_paid_pending_notice_v1',{p_fulfillment_id:id});return r.error||typeof r.data!=='boolean'?'unavailable':r.data?'skip':'continue';}catch(_){return 'unavailable';}
}
