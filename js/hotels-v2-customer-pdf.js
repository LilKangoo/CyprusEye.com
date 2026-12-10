// Local A4 PDF generation. Rasterized text uses browser font shaping, including RTL.
// No dependencies, third-party requests, remote content, private tokens or payment links.
import {hotelAccountCopy,hotelDetailRows,hotelStatusLabel} from './hotels-v2-customer-account.js';

const encoder=new TextEncoder();
const ascii=s=>encoder.encode(s);
export function jpegPagesToPdf(pages){
 if(!Array.isArray(pages)||!pages.length||pages.length>20)throw Error('INVALID_PDF_PAGES');
 const chunks=[],offsets=[0];let offset=0;
 function add(bytes){const b=typeof bytes==='string'?ascii(bytes):bytes;chunks.push(b);offset+=b.length;}
 function object(n,body,stream=null){
  offsets[n]=offset;add(n+' 0 obj\n');add(body);
  if(stream){add('\nstream\n');add(stream);add('\nendstream');}
  add('\nendobj\n');
 }
 add('%PDF-1.4\n');add(new Uint8Array([37,226,227,207,211,10]));
 object(1,'<< /Type /Catalog /Pages 2 0 R >>');
 object(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
 for(const [i,p] of pages.entries()){
  if(!(p.jpeg instanceof Uint8Array)||p.jpeg.length<4||p.jpeg[0]!==255||p.jpeg[1]!==216||p.jpeg[p.jpeg.length-2]!==255||p.jpeg[p.jpeg.length-1]!==217||!Number.isInteger(p.width)||!Number.isInteger(p.height)||p.width<1||p.height<1)throw Error('INVALID_JPEG_PAGE');
  const n=3+i*3, content=ascii('q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ');
  object(n,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 '+(n+1)+' 0 R >> >> /Contents '+(n+2)+' 0 R >>');
  object(n+1,'<< /Type /XObject /Subtype /Image /Width '+p.width+' /Height '+p.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+p.jpeg.length+' >>',p.jpeg);
  object(n+2,'<< /Length '+content.length+' >>',content);
 }
 const start=offset,count=offsets.length;
 add('xref\n0 '+count+'\n0000000000 65535 f \n');
 for(let i=1;i<count;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
 add('trailer\n<< /Size '+count+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
 return new Blob(chunks,{type:'application/pdf'});
}
function wrapText(ctx,value,width){
 const text=String(value??'—').replace(/[\x00-\x1f\x7f]/g,' ').slice(0,2000);
 const chars=Array.from(text);const lines=[];let current='';
 for(const ch of chars){
  if(current&&ctx.measureText(current+ch).width>width){
   const space=current.lastIndexOf(' ');
   if(space>0){lines.push(current.slice(0,space));current=current.slice(space+1)+ch;}
   else{lines.push(current);current=ch;}
  }else current+=ch;
 }
 if(current||!lines.length)lines.push(current);
 return lines;
}
async function loadLogo(){
 const image=new Image();image.src=new URL('/assets/cyprus_logo-128.png',location.origin).href;
 try{await image.decode();return image.naturalWidth?image:null;}catch{return null;}
}
export async function makeHotelBookingPdf(booking,lang='en'){
 if(!booking?.hotel_v2||!booking.payment_verified||!/^[-0-9a-f]{36}$/i.test(booking.order_id||''))throw Error('UNVERIFIED_RECEIPT');
 const copy=hotelAccountCopy(lang),rtl=lang==='he',W=1240,H=1754,M=84,R=W-M;
 const logo=await loadLogo(),pages=[];let canvas,ctx,y,pageNumber=0;
 const lineH=41;
 function line(text,x,baseline,size=30,bold=false,color='#15283c',direction=rtl?'rtl':'ltr'){
  ctx.font=(bold?'600 ':'400 ')+size+'px Arial, sans-serif';ctx.fillStyle=color;
  ctx.direction=direction;ctx.textAlign=direction==='rtl'?'right':'left';ctx.fillText(String(text),x,baseline);
 }
 async function finish(){
  ctx.fillStyle='#dce6ee';ctx.fillRect(M,H-126,W-2*M,2);
  line('CyprusEye.com',M,H-83,24,false,'#526174','ltr');ctx.textAlign='right';ctx.fillText(String(pageNumber),R,H-83);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.94));
  if(!blob)throw Error('PDF_RENDER_FAILED');
  pages.push({width:W,height:H,jpeg:new Uint8Array(await blob.arrayBuffer())});
 }
 function start(){
  if(++pageNumber>20)throw Error('PDF_TOO_LONG');
  canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw Error('PDF_CANVAS_UNAVAILABLE');ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#126a93';ctx.fillRect(0,0,W,16);
  if(logo)ctx.drawImage(logo,M,62,88,88);
  line('CyprusEye · Save & Travel',M+(logo?108:0),116,31,true,'#126a93','ltr');
  y=220;
 }
 async function ensure(height){if(y+height>H-164){await finish();start();}}
 async function textBlock(value,size,bold=false,color='#15283c',direction=rtl?'rtl':'ltr'){
  ctx.font=(bold?'600 ':'400 ')+size+'px Arial, sans-serif';
  const lines=wrapText(ctx,value,W-2*M);
  for(const text of lines){await ensure(size+20);line(text,direction==='rtl'?R:M,y+size,size,bold,color,direction);y+=size+16;}
 }
 start();
 await textBlock(copy.document,50,true);
 await textBlock(hotelStatusLabel(booking,lang),32,true,'#126a93');
 await textBlock(booking.title,38,true);y+=20;
 for(const [label,value] of hotelDetailRows(booking,lang)){
  // A full-width stacked row avoids overlapping long RTL names or references.
  if(label)await textBlock(label,25,false,'#526174');
  const direction=label===copy.reference||label===copy.email||label===copy.arrival||label===copy.departure?'ltr':rtl?'rtl':'ltr';
  await textBlock(value??'—',32,true,'#15283c',direction);
  await ensure(18);ctx.fillStyle='#e2e8ef';ctx.fillRect(M,y,W-2*M,2);y+=18;
 }
 await textBlock(copy.account,25,false,'#526174');
 await textBlock('https://cypruseye.com/achievements.html?section=reservations',24,false,'#126a93','ltr');
 await finish();
 return jpegPagesToPdf(pages);
}
