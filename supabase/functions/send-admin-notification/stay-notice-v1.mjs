// Candidate, shared by the existing notification Edge Function. No payment actions.
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const mailbox=/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const date=/^\d{4}-\d{2}-\d{2}$/;
export function renderStayNotice(claim,id){
 if(!claim||claim.state!=='claimed'||claim.delivery_id!==id||!uuid.test(id)||!uuid.test(claim.order_id||'')||!uuid.test(claim.attempt_id||'')||!['A','B','C'].includes(claim.mode)||!['guest','partner'].includes(claim.audience)||!['confirmed','cancelled'].includes(claim.decision)||!['en','pl','he'].includes(claim.lang)||typeof claim.email!=='string'||claim.email.length>254||!mailbox.test(claim.email)||!date.test(claim.arrival_date||'')||!date.test(claim.departure_date||'')||claim.departure_date<=claim.arrival_date||(claim.decision==='confirmed'&&claim.mode==='A')) return null;
 const copy={
 en:{confirmed:'Hotel stay confirmed',cancelled:'Hotel stay cancelled',dates:'Stay',ref:'Booking reference',guestConfirmed:'Your stay at 7 Kamares has been confirmed after online payment. Check your booking receipt for the payment and remaining balance details.',partnerConfirmed:'A stay at 7 Kamares has been confirmed automatically after online payment. Please check the partner panel for details.',guestCancelled:'Your stay at 7 Kamares has been cancelled. Any applicable refund is handled separately by the relevant payment recipient according to the booking conditions. This email is not a refund confirmation.',partnerCancelled:'A confirmed stay at 7 Kamares has been cancelled. Please check the partner panel. Any applicable financial settlement is handled separately.'},
 pl:{confirmed:'Pobyt potwierdzony',cancelled:'Pobyt anulowany',dates:'Termin pobytu',ref:'Numer rezerwacji',guestConfirmed:'Twój pobyt w 7 Kamares został potwierdzony po płatności online. Szczegóły płatności i pozostałej należności znajdziesz w potwierdzeniu rezerwacji.',partnerConfirmed:'Pobyt w 7 Kamares został potwierdzony automatycznie po płatności online. Sprawdź szczegóły w panelu partnera.',guestCancelled:'Twój pobyt w 7 Kamares został anulowany. Ewentualny zwrot obsługuje osobno właściwy odbiorca płatności zgodnie z warunkami rezerwacji. Ta wiadomość nie potwierdza zwrotu.',partnerCancelled:'Potwierdzony pobyt w 7 Kamares został anulowany. Sprawdź panel partnera. Ewentualne rozliczenie odbywa się osobno.'},
 he:{confirmed:'השהייה אושרה',cancelled:'השהייה בוטלה',dates:'תאריכי השהייה',ref:'מספר הזמנה',guestConfirmed:'השהייה שלך ב-7 Kamares אושרה לאחר תשלום מקוון. פרטי התשלום והיתרה מופיעים באישור ההזמנה.',partnerConfirmed:'שהייה ב-7 Kamares אושרה אוטומטית לאחר תשלום מקוון. יש לבדוק את הפרטים בלוח הבקרה לשותפים.',guestCancelled:'השהייה שלך ב-7 Kamares בוטלה. החזר כספי, אם מגיע, יטופל בנפרד על ידי מקבל התשלום לפי תנאי ההזמנה. הודעה זו אינה אישור החזר.',partnerCancelled:'שהייה מאושרת ב-7 Kamares בוטלה. יש לבדוק את לוח הבקרה לשותפים. ההתחשבנות הכספית מטופלת בנפרד.'}
 }[claim.lang];
 const title=copy[claim.decision];const message=copy[claim.audience+(claim.decision==='confirmed'?'Confirmed':'Cancelled')];const dates=copy.dates+': '+claim.arrival_date+' – '+claim.departure_date;const ref=copy.ref+': '+claim.order_id;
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
