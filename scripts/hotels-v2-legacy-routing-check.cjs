// Test exact verified Stripe handler and routing; replace ONLY the downstream legacy handlers
// with spies. No network, no real Stripe credentials, no real Supabase database.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');
const test = require('node:test');
const ts = require(process.argv[2]);
const sources = process.argv.slice(3);
assert.equal(sources.length, 4, 'expected repo-before, repo-after, deployed-before, deployed-after');
const GUARD = 'routed: "hotels_v2_separate_webhook"';
const contract = 'hotels-114494';
const sigSecret = 'stage19-local-hmac-fixture-not-a-provider-secret';
const names = ['readEnv','requireEnv','parseStripeSignature','hexToBytes','timingSafeEqual','computeStripeSignature','verifyStripeWebhook'];
const routes = Object.freeze({
  'checkout.session.completed':'handleCheckoutCompleted',
  'checkout.session.expired':'handleCheckoutExpired',
  'payment_intent.succeeded':'handlePaymentSucceeded',
  'payment_intent.payment_failed':'handlePaymentFailed',
  'customer.subscription.created':'handleSubscriptionUpdate',
  'customer.subscription.updated':'handleSubscriptionUpdate',
  'customer.subscription.deleted':'handleSubscriptionDeleted',
  'charge.refunded':'handleChargeRefunded',
  'checkout.session.async_payment_succeeded':null,
  'checkout.session.async_payment_failed':null,
  'invoice.paid':null,
});
const selected = new Set(Object.keys(routes).filter(k=>k.startsWith('checkout.session.')||k.startsWith('payment_intent.')||k==='charge.refunded'));
function compile(file, patched) {
  const raw = fs.readFileSync(file, 'utf8');
  assert.equal(raw.includes(GUARD), patched);
  const sf = ts.createSourceFile('index.ts', raw, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  assert.equal(sf.parseDiagnostics.length,0);
  const functions = sf.statements.filter(s=>ts.isFunctionDeclaration(s)&&names.includes(s.name?.text));
  assert.equal(functions.length,names.length);
  const cors = sf.statements.filter(s=>ts.isVariableStatement(s)&&s.declarationList.declarations.some(d=>d.name.getText(sf)==='corsHeaders'));
  assert.equal(cors.length,1);
  const serve = sf.statements.filter(s=>ts.isExpressionStatement(s)&&ts.isCallExpression(s.expression)&&s.expression.expression.getText(sf)==='serve');
  assert.equal(serve.length,1);
  const handlerText=serve[0].getText(sf);
  assert.ok(handlerText.includes('event = await verifyStripeWebhook('));
  if(patched) {
    assert.ok(handlerText.indexOf(GUARD)>handlerText.indexOf('event = await verifyStripeWebhook('));
    assert.ok(handlerText.indexOf(GUARD)<handlerText.indexOf('supabase = createClient('));
  }
  // Refuse to silently omit new downstream handlers. All direct calls in the switch
  // must be known to the test and appear in both baseline and patched source.
  const called=[...handlerText.matchAll(/await (handle\w+)\(/g)].map(m=>m[1]);
  assert.deepEqual([...new Set(called)].sort(),[...new Set(Object.values(routes).filter(Boolean))].sort());
  return ts.transpileModule([...functions,...cors,...serve].map(s=>s.getText(sf)).join('\n'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None},reportDiagnostics:true}).outputText;
}
function runner(program, envOverride={}) {
  let callback, calls=[], clients=0;
  const env={STRIPE_SECRET_KEY:'local-test-fixture-not-a-real-key',STRIPE_WEBHOOK_SECRET:sigSecret,SUPABASE_URL:'http://unused.invalid',SUPABASE_SERVICE_ROLE_KEY:'local-fixture',...envOverride};
  const c={Deno:{env:{get:k=>env[k]}},crypto:crypto.webcrypto,TextEncoder,TextDecoder,Request,Response,Headers,
    console:{log(){},warn(){},error(){}},serve:fn=>{assert.equal(callback,undefined);callback=fn;},createClient:()=>{clients++;return Object.freeze({});}};
  for(const name of new Set(Object.values(routes).filter(Boolean))) c[name]=async(_db,obj)=>calls.push([name,obj.id]);
  vm.runInNewContext(program,c,{filename:'isolated-exact-handler.js',timeout:2000});
  assert.equal(typeof callback,'function');
  return {async invoke(type,metadata={},options={}){
    calls=[];clients=0;
    const kind=type.startsWith('checkout.session.')?'checkout.session':type.startsWith('payment_intent.')?'payment_intent':type.startsWith('charge.')?'charge':'subscription';
    const body=JSON.stringify({id:'evt_fixture',type,livemode:true,data:{object:{id:'fixture_object',object:kind,metadata,client_reference_id:'fixture_legacy_order'}}});
    const time=String(Math.floor(Date.now()/1000));
    const sig=crypto.createHmac('sha256',sigSecret).update(time+'.'+body).digest('hex');
    const headers=options.noSig?{}:{'stripe-signature':'t='+time+',v1='+(options.invalid?'0'.repeat(64):sig)};
    const method=options.method||'POST';
    const req=new Request('http://local.invalid/stripe-webhook',{method,headers,...(['GET','HEAD','OPTIONS'].includes(method)?{}:{body:options.tamper?body.replace('fixture_object','changed_object'):body})});
    const resp=await callback(req);const raw=await resp.text();let json;try{json=JSON.parse(raw)}catch{json=raw;}
    return {status:resp.status,body:json,calls:[...calls],clients};
  }};
}
for(let idx=0;idx<4;idx+=2){
  const label=idx===0?'GIT':'DEPLOYED_V69';
  const before=compile(sources[idx],false),after=compile(sources[idx+1],true);
  test(label+' unmarked legacy event routing identical, including other contracts',async()=>{
    for(const [type,handler] of Object.entries(routes))for(const metadata of [{},{cypruseye_contract:'kangoo-other',order_id:'fixture'},{cypruseye_contract:'hotels-114494-other'},{cypruseye_contract:'HOTELS-114494'}]){
      const a=await runner(before).invoke(type,metadata),b=await runner(after).invoke(type,metadata);
      assert.deepEqual(b,a,type);assert.equal(b.status,200);assert.equal(b.clients,1);
      assert.deepEqual(b.calls,handler?[[handler,'fixture_object']]:[]);
    }
  });
  test(label+' marked Hotels V2 events never initialize legacy DB or call handlers',async()=>{
    for(const type of selected){
      const b=await runner(after).invoke(type,{cypruseye_contract:contract,order_id:'fixture_legacy_order'});
      assert.equal(b.status,200,type);assert.deepEqual(b.body,{received:true,routed:'hotels_v2_separate_webhook'});assert.equal(b.clients,0);assert.deepEqual(b.calls,[]);
      // Even inconsistent order metadata must not escape to generic fulfillment.
      const c=await runner(after).invoke(type,{cypruseye_contract:contract});assert.equal(c.clients,0);assert.deepEqual(c.calls,[]);
    }
  });
  test(label+' signed marker cannot bypass original signature verification',async()=>{
    for(const opts of [{noSig:true},{invalid:true},{tamper:true}]){
      const type='checkout.session.completed',m={cypruseye_contract:contract};
      const a=await runner(before).invoke(type,m,opts),b=await runner(after).invoke(type,m,opts);
      assert.deepEqual(b,a);assert.equal(b.status,400);assert.equal(b.clients,0);assert.deepEqual(b.calls,[]);
    }
  });
  test(label+' subscription and unrelated events remain outside hotel exclusion',async()=>{
    for(const type of ['customer.subscription.created','customer.subscription.updated','customer.subscription.deleted','invoice.paid']){
      const a=await runner(before).invoke(type,{cypruseye_contract:contract}),b=await runner(after).invoke(type,{cypruseye_contract:contract});assert.deepEqual(a,b);assert.equal(b.clients,1);
    }
  });
  test(label+' health and missing configuration preserve old behavior',async()=>{
    for(const method of ['GET','HEAD','OPTIONS']) assert.deepEqual(await runner(before).invoke('checkout.session.completed',{}, {method}),await runner(after).invoke('checkout.session.completed',{}, {method}));
    for(const key of ['STRIPE_SECRET_KEY','STRIPE_WEBHOOK_SECRET']){
      const env={[key]:''};const m={cypruseye_contract:contract};const type='checkout.session.completed';
      const a=await runner(before,env).invoke(type,m),b=await runner(after,env).invoke(type,m);
      assert.deepEqual(a,b);assert.equal(b.status,500);assert.equal(b.clients,0);
    }
  });
}
