import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import fs from 'node:fs';
import ts from 'typescript';

// Execute only the checked-in address/subject selectors. No Deno entrypoint,
// transport, credentials or database client is loaded into this context.
const path='supabase/functions/send-admin-notification/index.ts';
const src=ts.createSourceFile(path,fs.readFileSync(path,'utf8'),ts.ScriptTarget.Latest,true);
const names=['resolveCustomerRecipients','getPartnerNotificationEmails','getField','parseRecipients','valueToString','buildCustomerReceivedSubject'];
const declarations=src.statements.filter(s=>ts.isFunctionDeclaration(s)&&names.includes(s.name?.text));
assert.equal(declarations.length,names.length);
const ctx=vm.createContext({});
vm.runInContext(ts.transpileModule(declarations.map(s=>s.getText(src)).join('\n'),{
  compilerOptions:{target:ts.ScriptTarget.ES2020}
}).outputText,ctx);

test('hotel receipt selector takes only the test customer; receipt is not a confirmation of stay',()=>{
  const record={customer_email:'  Guest@Example.Invalid ',email:'wrong@example.invalid',hotel_name:'Fixture'};
  assert.deepEqual([...ctx.resolveCustomerRecipients('hotels',record)],['guest@example.invalid']);
  assert.deepEqual([...ctx.resolveCustomerRecipients('hotels',{email:'wrong@example.invalid'})],[]);
  assert.equal(ctx.buildCustomerReceivedSubject({category:'hotels',recordId:'test-ref',record}),
    '[HOTELS] We received your request — Fixture — #test-ref');
});

test('partner notification selector uses the exact partner id and the preferred test mailbox',async()=>{
  const calls=[];
  const sb={from(table){calls.push(table);return {select(cols){calls.push(cols);return {
    eq(key,v){calls.push([key,v]);return {async maybeSingle(){return {data:{
      notification_email:'desk@example.invalid',email:'unused@example.invalid'}};}};}
  };}};}};
  assert.deepEqual([...(await ctx.getPartnerNotificationEmails(sb,'test-partner'))],['desk@example.invalid']);
  assert.deepEqual(calls,['partners','notification_email, email',['id','test-partner']]);
});
