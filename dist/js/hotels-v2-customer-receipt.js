// Local, dependency-free A4 receipt. No personal data or recovery token is uploaded.
const UUID=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const receiptCopy={
 en:{title:'Booking confirmation',reference:'Booking reference',guest:'Guest',email:'Email',checkin:'Check-in',checkout:'Check-out',nights:'Nights',guests:'Guests',rooms:'Accommodation',total:'Stay total',due:'Online payment due',feeAfterAcceptance:'Booking fee after acceptance',later:'Pay the property separately',private:'Private recovery code — do not share',footer:'This is a booking record, not a tax invoice. Status reflects the last verified response. Manage the booking in My Orders & Bookings using the same email.',pending:'Awaiting partner confirmation',payment:'Awaiting payment',paid:'Paid',feePaid:'Booking fee paid · confirmed',confirmed:'Confirmed',cancelled:'Cancelled',declined:'Declined',failed:'Payment failed',expired:'Expired',review:'Refund under review',refunded:'Refund processed',unknown:'Status not verified',track:'Track booking',download:'Download PDF',account:'My Orders & Bookings',signIn:'Sign in',register:'Create account',switchAccount:'Switch account',sameEmail:'Sign in or create an account using the same email as the booking.',wrongAccount:'This account uses a different email. Switch to the account used for the booking.',close:'Close',error:'The receipt could not be generated. Try again.',pay:'Pay now',refresh:'Refresh status',unavailable:'Could not verify the current booking status. Try again.'},
 pl:{title:'Potwierdzenie rezerwacji',reference:'Numer rezerwacji',guest:'Gość',email:'E-mail',checkin:'Przyjazd',checkout:'Wyjazd',nights:'Noce',guests:'Goście',rooms:'Zakwaterowanie',total:'Cena pobytu',due:'Płatność online',feeAfterAcceptance:'Opłata rezerwacyjna po akceptacji',later:'Do zapłaty w obiekcie',private:'Prywatny kod odzyskiwania — nie udostępniaj',footer:'To dokument rezerwacji, nie faktura. Status pochodzi z ostatniej zweryfikowanej odpowiedzi. Zarządzaj rezerwacją na koncie z tym samym adresem e-mail.',pending:'Oczekuje na akceptację partnera',payment:'Oczekuje na płatność',paid:'Opłacono',feePaid:'Opłata rezerwacyjna opłacona · potwierdzono',confirmed:'Potwierdzono',cancelled:'Anulowano',declined:'Odrzucono',failed:'Płatność nieudana',expired:'Termin wygasł',review:'Zwrot w trakcie obsługi',refunded:'Zwrot wykonany',unknown:'Status niezweryfikowany',track:'Śledź rezerwację',download:'Pobierz PDF',account:'Moje zamówienia i rezerwacje',signIn:'Zaloguj się',register:'Utwórz konto',switchAccount:'Zmień konto',sameEmail:'Zaloguj się lub utwórz konto z adresem e-mail podanym w rezerwacji.',wrongAccount:'To konto ma inny adres e-mail. Przełącz się na konto użyte do rezerwacji.',close:'Zamknij',error:'Nie udało się utworzyć dokumentu. Spróbuj ponownie.',pay:'Zapłać teraz',refresh:'Odśwież status',unavailable:'Nie udało się zweryfikować statusu. Spróbuj ponownie.'},
 he:{title:'אישור הזמנה',reference:'מספר הזמנה',guest:'אורח',email:'דוא״ל',checkin:'כניסה',checkout:'יציאה',nights:'לילות',guests:'אורחים',rooms:'אירוח',total:'מחיר כולל',due:'תשלום מקוון',feeAfterAcceptance:'דמי הזמנה לאחר אישור',later:'תשלום במקום האירוח',private:'קוד שחזור פרטי — אין לשתף',footer:'זהו מסמך הזמנה ולא חשבונית מס. המצב משקף את התשובה האחרונה שאומתה. ניהול ההזמנה בחשבון עם אותה כתובת דוא״ל.',pending:'ממתין לאישור השותף',payment:'ממתין לתשלום',paid:'שולם',feePaid:'דמי הזמנה שולמו · אושר',confirmed:'אושר',cancelled:'בוטל',declined:'נדחה',failed:'התשלום נכשל',expired:'פג תוקף',review:'החזר בבדיקה',refunded:'החזר בוצע',unknown:'המצב לא אומת',track:'מעקב הזמנה',download:'הורדת PDF',account:'ההזמנות שלי',signIn:'כניסה',register:'יצירת חשבון',switchAccount:'החלפת חשבון',sameEmail:'היכנסו או צרו חשבון עם כתובת הדוא״ל של ההזמנה.',wrongAccount:'חשבון זה משתמש בדוא״ל אחר. החליפו לחשבון של ההזמנה.',close:'סגירה',error:'לא ניתן ליצור את המסמך. נסו שוב.',pay:'תשלום כעת',refresh:'רענון מצב',unavailable:'לא ניתן לאמת את מצב ההזמנה. נסו שוב.'}
};
export function language(lang){return Object.hasOwn(receiptCopy,lang)?lang:'en';}
export function localized(v,lang){if(typeof v==='string'){try{const p=JSON.parse(v);if(p&&typeof p==='object')return localized(p,lang);}catch(_){}return v;}return v?.[lang]||v?.en||v?.pl||'';}
export function safePhoto(value,origin=location.origin){try{if(typeof value!=='string'||!value.trim())return null;const u=new URL(value,origin);if(u.username||u.password||!['https:','http:'].includes(u.protocol)||u.protocol==='http:'&&u.origin!==origin)return null;return u.href;}catch(_){return null;}}
export function accountUrl(reference,lang){if(!UUID.test(reference||''))throw Error('INVALID_REFERENCE');const p=new URLSearchParams({section:'reservations',booking:reference,lang:language(lang)});return '/achievements.html?'+p;}
export function checkoutFromOrder(order,now=Date.now()){
 if(order?.status!=='payment_pending'||order.payment_required!==true||!Number.isFinite(Date.parse(order.hold_expires_at))||Date.parse(order.hold_expires_at)<=now)return null;
 try{const u=new URL(order.checkout_url);if(u.origin!=='https://checkout.stripe.com'||u.username||u.password||u.pathname.length<2||u.pathname.startsWith('//'))return null;return order.checkout_url;}catch(_){return null;}
}
export function orderPresentation(order,lang){
 const c=receiptCopy[language(lang)],state=order?.status;
 if(state==='confirmed'&&order.paid_at&&order.mode==='C')return {filter:'confirmed',className:'paid',label:c.paid};
 if(state==='confirmed'&&order.paid_at&&order.mode==='A')return {filter:'confirmed',className:'confirmed',label:c.feePaid};
 const map={request_pending:['pending','pending',c.pending],payment_pending:['pending','awaiting_payment',c.payment],confirmed:['confirmed','confirmed',c.confirmed],cancelled:['completed','cancelled',c.cancelled],declined:['completed','cancelled',c.declined],expired:['completed','cancelled',c.expired],payment_failed:['completed','cancelled',c.failed],compensation_required:['pending','awaiting_payment',c.review],compensated:['completed','completed',c.refunded]};
 const v=map[state]||['pending','pending',c.unknown];return {filter:v[0],className:v[1],label:v[2]};
}
export function formatMoney(value,lang){if(value==null||value===''||!Number.isFinite(Number(value)))return '—';return new Intl.NumberFormat(language(lang),{style:'currency',currency:'EUR'}).format(Number(value));}
function formatDate(value,lang){if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return '—';const d=new Date(value+'T12:00:00Z');return Number.isFinite(d.getTime())?new Intl.DateTimeFormat(language(lang),{dateStyle:'medium',timeZone:'UTC'}).format(d):'—';}
function image(url){return new Promise(resolve=>{if(!url){resolve(null);return;}const i=new Image();i.crossOrigin='anonymous';i.referrerPolicy='no-referrer';const timer=setTimeout(()=>resolve(null),3000);i.onload=()=>{clearTimeout(timer);resolve(i);};i.onerror=()=>{clearTimeout(timer);resolve(null);};i.src=url;});}
function crop(ctx,img,x,y,w,h){const s=Math.max(w/img.naturalWidth,h/img.naturalHeight),sw=w/s,sh=h/s;ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.drawImage(img,(img.naturalWidth-sw)/2,(img.naturalHeight-sh)/2,sw,sh,x,y,w,h);ctx.restore();}
function pdfBlob(jpeg,width,height){
 const enc=new TextEncoder(),parts=[],offsets=[0];let length=0;
 function add(value){const b=typeof value==='string'?enc.encode(value):value;parts.push(b);length+=b.length;}
 function obj(n,body){offsets[n]=length;add(n+' 0 obj\n');for(const b of body)add(b);add('\nendobj\n');}
 add('%PDF-1.4\n%CyprusEye\n');
 obj(1,['<< /Type /Catalog /Pages 2 0 R >>']);obj(2,['<< /Type /Pages /Kids [3 0 R] /Count 1 >>']);
 obj(3,['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>']);
 obj(4,['<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n',jpeg,'\nendstream']);
 const stream='q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n';obj(5,['<< /Length '+enc.encode(stream).length+' >>\nstream\n'+stream+'endstream']);
 const xref=length;add('xref\n0 6\n0000000000 65535 f \n');for(let i=1;i<=5;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');add('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
 return new Blob(parts,{type:'application/pdf'});
}
export async function makeHotelReceiptPDF(snapshot,lang='en'){
 if(!UUID.test(snapshot?.reference||''))throw Error('INVALID_RECEIPT');
 const l=language(lang),c=receiptCopy[l],rtl=l==='he';
 const canvas=document.createElement('canvas');canvas.width=1240;canvas.height=1754;
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('CANVAS_UNAVAILABLE');
 const logoUrl=new URL('/assets/cyprus_logo-128.png',location.origin).href;
 const [logo,photo]=await Promise.all([image(logoUrl),image(safePhoto(snapshot.photo))]);
 const ink='#142b3c',muted='#617587',teal='#075f69',w=1064,left=88;
 ctx.fillStyle='#fff';ctx.fillRect(0,0,1240,1754);
 ctx.fillStyle=teal;ctx.fillRect(0,0,1240,12);
 function line(t,x,y,size=25,weight=500,color=ink,max=w,dir=rtl?'rtl':'ltr'){ctx.font=weight+' '+size+'px Arial, sans-serif';ctx.fillStyle=color;ctx.direction=dir;ctx.textAlign=dir==='rtl'?'right':'left';ctx.textBaseline='top';ctx.fillText(String(t??'—'),x,y,max);}
 function wrap(t,x,y,max,size=24,weight=500,color=ink,dir=rtl?'rtl':'ltr',maxLines=3){
   ctx.font=weight+' '+size+'px Arial, sans-serif';const chars=Array.from(String(t??'—'));let text='',rows=[];for(const ch of chars){if(text&&ctx.measureText(text+ch).width>max){rows.push(text);text=ch;}else text+=ch;}if(text)rows.push(text);if(!rows.length)rows=['—'];if(rows.length>maxLines){rows=rows.slice(0,maxLines);rows[maxLines-1]+='…';}rows.forEach((v,i)=>line(v,x,y+i*(size+9),size,weight,color,max,dir));return rows.length*(size+9);
 }
 if(logo)crop(ctx,logo,left,45,92,92);
 line('CyprusEye',left+(logo?110:0),52,42,700,teal,w,'ltr');line('SAVE & TRAVEL',left+(logo?112:0),105,19,600,muted,w,'ltr');
 const anchor=rtl?1152:left;
 line(c.title,anchor,165,44,700,ink);
 const property=String(snapshot.hotelName||'7 Kamares');line(property,anchor,224,31,600,ink);
 ctx.fillStyle='#eaf4f5';ctx.fillRect(left,279,w,65);line(snapshot.statusLabel||c.unknown,rtl?1130:left+20,295,27,700,teal,w-40);
 let y=370;
 if(photo){crop(ctx,photo,left,y,w,312);y+=338;}
 line(c.reference,anchor,y,20,600,muted);y+=29;wrap(snapshot.reference,left,y,w,26,600,ink,'ltr',1);y+=54;
 const gap=40,col=(w-gap)/2;const ax=rtl?left+col:left,bx=rtl?left+w:left+col+gap;
 function pair(a,av,b,bv,dirA=rtl?'rtl':'ltr',dirB=rtl?'rtl':'ltr'){
   line(a,ax,y,20,600,muted,col);line(b,bx,y,20,600,muted,col);y+=29;
   const h=Math.max(wrap(av,dirA==='rtl'?left+col:left,y,col,25,600,ink,dirA,3),wrap(bv,dirB==='rtl'?left+w:left+col+gap,y,col,25,600,ink,dirB,3));
   y+=h+24;
 }
 pair(c.guest,snapshot.name,c.email,snapshot.email,rtl?'rtl':'ltr','ltr');
 pair(c.checkin,formatDate(snapshot.arrival,l),c.checkout,formatDate(snapshot.departure,l));
 pair(c.nights,snapshot.nights,c.guests,snapshot.guests);
 line(c.rooms,anchor,y,20,600,muted);y+=29;y+=wrap(snapshot.rooms||'—',anchor,y,w,25,600,ink,rtl?'rtl':'ltr',2)+16;
 ctx.fillStyle='#eaf4f5';ctx.fillRect(left,y,w,106);line(c.total,rtl?1130:left+22,y+17,21,600,muted,w-44);line(formatMoney(snapshot.total,l),rtl?1130:left+22,y+47,39,700,teal,w-44);y+=124;
 if(snapshot.dueNow!=null||snapshot.dueToPartner!=null){
   pair(snapshot.feeAfterAcceptance!=null?c.feeAfterAcceptance:c.due,formatMoney(snapshot.feeAfterAcceptance??snapshot.dueNow,l),c.later,formatMoney(snapshot.dueToPartner,l));
 }
 if(snapshot.code&&/^[a-f0-9]{64}$/i.test(snapshot.code)){line(c.private,anchor,y,18,600,muted);y+=25;y+=wrap(snapshot.code,left,y,w,17,500,ink,'ltr',2)+12;}
 const footerY=Math.max(1590,y+4);wrap(c.footer,anchor,Math.min(footerY,1632),w,18,500,muted,rtl?'rtl':'ltr',4);
 const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('PDF_IMAGE_FAILED')),'image/jpeg',.92));
 return pdfBlob(new Uint8Array(await blob.arrayBuffer()),canvas.width,canvas.height);
}
export async function downloadHotelReceipt(snapshot,lang){
 const blob=await makeHotelReceiptPDF(snapshot,lang);const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='CyprusEye-'+snapshot.reference+'.pdf';a.hidden=true;document.body.appendChild(a);try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
}
