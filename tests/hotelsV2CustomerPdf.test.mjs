import test from 'node:test';
import assert from 'node:assert/strict';
import {jpegPagesToPdf} from '../js/hotels-v2-customer-pdf.js';
const page={width:1240,height:1754,jpeg:new Uint8Array([255,216,255,217])};
test('PDF byte offsets and page tree are correct for multiple pages',async()=>{
 const blob=jpegPagesToPdf([page,page]);
 assert.equal(blob.type,'application/pdf');
 const bytes=new Uint8Array(await blob.arrayBuffer());
 const text=new TextDecoder('latin1').decode(bytes);
 assert.ok(text.startsWith('%PDF-1.4'));
 assert.match(text,/\/Count 2 \/Kids \[3 0 R 6 0 R\]/);
 const start=Number(text.match(/startxref\n(\d+)/)[1]);assert.equal(text.slice(start,start+4),'xref');
 const table=text.slice(start).split('\n');assert.equal(table[1],'0 9');
 for(let i=1;i<9;i++){const pos=Number(table[i+2].slice(0,10));assert.equal(text.slice(pos,pos+7),i+' 0 obj');}
 assert.ok(text.endsWith('%%EOF\n'));
});
test('rejects empty or invalid image input',()=>{
 assert.throws(()=>jpegPagesToPdf([]));assert.throws(()=>jpegPagesToPdf([{...page,jpeg:new Uint8Array([1,2,3,4])}]));
});
