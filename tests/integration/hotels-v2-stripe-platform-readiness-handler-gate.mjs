// Exercise the real Edge handler with offline adapters, never live credentials/API.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {webcrypto} from 'node:crypto';
import {connectConfig,createConnectService} from '../../supabase/functions/hotels-stripe-connect/service.mjs';
const source=fs.readFileSync(new URL('../../supabase/functions/hotels-stripe-connect/index.ts',import.meta.url),'utf8')
 .replace(/^import .*;\n/gm,'');
const javascript=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText;
async function run({owner=false,connected=false,admin=true,authenticated=true,patch={},body={action:'verify_platform_configuration'},origin='https://local.example.invalid'}={}) {
 const values={HOTELS_CONNECT_ORIGIN:'https://local.example.invalid',STRIPE_CONNECT_CLIENT_ID:'ca_Synthetic',HOTELS_CONNECT_MODE:'test',
  STRIPE_SECRET_KEY:'sk_test_SYNTHETIC_NOT_A_CREDENTIAL',STRIPE_CONNECT_WEBHOOK_SECRET:'whsec_SYNTHETIC_ONLY',
  SUPABASE_URL:'https://local.example.invalid',SUPABASE_SERVICE_ROLE_KEY:'synthetic-service',SUPABASE_ANON_KEY:'synthetic-anon',...patch};
 let handler;const calls=[];
 class Stripe { static createFetchHttpClient(){return {};} }
 const createClient=(_url,key)=>({auth:{getUser:async()=>({data:{user:authenticated?{id:'30000000-0000-4000-8000-000000000001'}:null},error:null})},
  rpc:async(name,args)=>{calls.push({name,args,key});
   if(name==='ce_partner_connect_scope'){
     assert.equal(key,'synthetic-anon');
     return {data:owner,error:null};
   }
   if(name==='hotel_v2_stripe_connect_service'){
     assert.equal(key,'synthetic-service');
     if(args.p_action==='scope')return {data:{authorized:true,enabled:true}};
     if(args.p_action==='status')return {data:connected?{status:'CONNECTED',checked_at:'2027-01-02T00:00:00Z'}:null};
     if(args.p_action==='begin')return {data:{state:args.p_request.state}};
     throw new Error('unexpected operation');
   }
   if(name==='hotel_v2_admin_get_capability_lifecycle_114490')return admin?{data:{contract_version:'hotels_v2_capability_lifecycle_v1'},error:null}:{data:null,error:{code:'42501'}};
   assert.equal(name,'hotel_v2_attest_stripe_platform_readiness');assert.equal(key,'synthetic-service');
   return {data:true,error:null};
  }});
 vm.runInNewContext(javascript,{Deno:{env:{get:name=>values[name]},serve:callback=>{handler=callback;}},
  createClient,Stripe,connectConfig,createConnectService,Request,Response,URL,crypto:webcrypto});
 const response=await handler(new Request('https://local.example.invalid/functions/v1/hotels-stripe-connect',{
  method:'POST',headers:{origin,Authorization:'Bearer synthetic-local-only'},body:JSON.stringify(body)}));
 return {response,calls};
}
test('real handler attests server configuration only after Admin check, without changing flags/accounts',async()=>{
 const {response,calls}=await run();assert.equal(response.status,200);
 assert.deepEqual(calls.map(c=>c.name),['hotel_v2_admin_get_capability_lifecycle_114490','hotel_v2_attest_stripe_platform_readiness']);
 assert.deepEqual(await response.json(),{contract_version:'hotels_standard_connect_server_v1',configuration_verified:true,
  account_connected:false,capability_enabled_by_this_request:false});
});
for(const [name,options] of Object.entries({
 unauthenticated:{authenticated:false},nonAdmin:{admin:false},foreignOrigin:{origin:'https://other.example.invalid'},
 invalidMode:{patch:{HOTELS_CONNECT_MODE:'invalid'}},wrongKeyMode:{patch:{STRIPE_SECRET_KEY:'sk_live_SYNTHETIC_ONLY'}},
 missingWebhook:{patch:{STRIPE_CONNECT_WEBHOOK_SECRET:''}},invalidWebhook:{patch:{STRIPE_CONNECT_WEBHOOK_SECRET:'bad'}},
 browserReadiness:{body:{action:'verify_platform_configuration',ready:true}},
 browserAccount:{body:{action:'verify_platform_configuration',account_id:'acct_Untrusted'}}
}))test(`configuration attestation fails closed: ${name}`,async()=>{
 const {response,calls}=await run(options);assert.ok(response.status>=400);
 assert.equal(calls.some(c=>c.name==='hotel_v2_attest_stripe_platform_readiness'),false);
});

const status={action:'owner_status',partner_id:'11000000-0000-4000-8000-000000000001',hotel_id:'11000000-0000-4000-8000-000000000002'};
const begin={...status,action:'owner_begin',request_id:'21000000-0000-4000-8000-000000000001'};
test('Owner can check the server without starting onboarding or changing global attestation',async()=>{
 const {response,calls}=await run({admin:false,owner:true,body:status});
 assert.equal(response.status,200);
 assert.equal((await response.json()).status,'NOT_CONNECTED');
 assert.deepEqual(calls.map(c=>c.args.p_action||c.name),['ce_partner_connect_scope','scope','status']);
});
test('Only explicit owner action starts Standard OAuth',async()=>{
 const {response,calls}=await run({admin:false,owner:true,body:begin});
 assert.equal(response.status,200);
 const url=new URL((await response.json()).authorization_url);
 assert.equal(url.origin,'https://connect.stripe.com');
 assert.equal(url.searchParams.get('redirect_uri'),'https://local.example.invalid/partners/stripe-connect-return.html');
 assert.deepEqual(calls.map(c=>c.args.p_action||c.name),['ce_partner_connect_scope','scope','status','scope','begin']);
});
for(const [name,opts] of Object.entries({
 missingAuth:{authenticated:false},wrongScope:{owner:false},linked:{connected:true},injected:{body:{...begin,ready:true}},
 invalidEnv:{patch:{STRIPE_CONNECT_WEBHOOK_SECRET:'bad'}},badOrigin:{origin:'https://other.invalid'},
 testModeOnProduction:{origin:'https://cypruseye.com',patch:{HOTELS_CONNECT_ORIGIN:'https://cypruseye.com'}}
}))test('Owner setup fails closed · '+name,async()=>{
 const {response,calls}=await run({body:begin,admin:false,owner:true,...opts});
 assert.ok(response.status>=400);
 assert.ok(calls.every(c=>c.args.p_action!=='begin'&&c.name!=='hotel_v2_attest_stripe_platform_readiness'));
});
