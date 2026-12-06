// Synthetic integration harness. Only the test adapter maps the pinned public
// literal to loopback TLS. The application worker and SQL are unmodified.
import { handleRequest } from '../../supabase/functions/hotels-v2-external-calendar-sync/index.ts';
import { CONTRACTS, fetchCalendar, parseICalendar, parseSourceContract } from '../../supabase/functions/hotels-v2-external-calendar-sync/core.ts';
const assert=(ok,label)=>{if(!ok)throw Error(label);};
const phase=Deno.env.get('STAGE13_PHASE');
assert(['tls_preflight','import','failure','recovery'].includes(phase),'INVALID_PHASE');
const secret=Deno.env.get('STAGE13_JWT_SECRET');
const internal=Deno.env.get('STAGE13_INTERNAL_SECRET');
assert(/^[a-f0-9]{64}$/.test(secret??'')&&/^[a-f0-9]{64}$/.test(internal??''),'INVALID_SYNTHETIC_SECRETS');
const from=Deno.env.get('STAGE13_FROM'),until=Deno.env.get('STAGE13_UNTIL');
assert(/^\d{8}$/.test(from??'')&&/^\d{8}$/.test(until??'')&&from<until,'INVALID_FIXTURE_DATES');
const enc=new TextEncoder();
const b64=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
async function token(role){
  const now=Math.floor(Date.now()/1000),h=b64(enc.encode(JSON.stringify({alg:'HS256',typ:'JWT'}))),p=b64(enc.encode(JSON.stringify({role,aud:'authenticated',sub:'10000000-0000-4000-8000-000000000009',iat:now-5,exp:now+600})));
  const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  return h+'.'+p+'.'+b64(new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(h+'.'+p))));
}
const service=await token('service_role'),anon=await token('anon');
const api='http://127.0.0.1:3000';
const cert=await Deno.readTextFile('/code/cert.pem'),key=await Deno.readTextFile('/code/key.pem'),ca=await Deno.readTextFile('/code/ca.pem');
if(phase!=='tls_preflight'){
let ready=false;
for(let i=0;i<60;i++){
  try{const r=await fetch(api+'/',{signal:AbortSignal.timeout(1000)});await r.body?.cancel();if(r.status===200){ready=true;break;}}catch{}
  await new Promise(r=>setTimeout(r,500));
}
assert(ready,'POSTGREST_NOT_READY');
const denied=await fetch(api+'/rpc/hotel_v2_external_calendar_scheduler_enqueue',{method:'POST',headers:{authorization:'Bearer '+anon,'content-type':'application/json'},body:'{"p_limit":1}'});
assert([401,403,404].includes(denied.status),'ANON_WORKER_RPC_DENIAL_'+denied.status);await denied.body?.cancel();
console.log('SIGNED_ANON_WORKER_RPC_DENIED=PASS');
}
let providerCalls=0,connections=0,handshakes=0;
const safeCode=value=>typeof value==='string'&&/^[a-zA-Z0-9_]{1,120}$/.test(value)?value:'unknown';
const provider=Deno.serve({hostname:'127.0.0.1',port:8443,cert,key,onListen(){}},req=>{
  providerCalls++;
  if(new URL(req.url).pathname!=='/gate.ics'||req.method!=='GET')return new Response('bad request',{status:400});
  let body='BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//CyprusEye//Synthetic Stage 13//EN\r\n';
  if(phase==='import'||phase==='tls_preflight')body+='BEGIN:VEVENT\r\nUID:stage13-private-fixture-id\r\nDTSTART;VALUE=DATE:'+from+'\r\nDTEND;VALUE=DATE:'+until+'\r\nSEQUENCE:1\r\nEND:VEVENT\r\n';
  body+='END:VCALENDAR\r\n';
  if(phase==='failure')body='stage13-private-provider-failure';
  return new Response(body,{status:phase==='failure'?503:200,headers:{'content-type':phase==='failure'?'text/plain':'text/calendar','content-length':String(enc.encode(body).length),'connection':'close'}});
});
const environment={SUPABASE_URL:'https://stage13.example.invalid',SUPABASE_SERVICE_ROLE_KEY:service,HOTELS_V2_ICAL_SYNC_SECRET:internal};
const fetchImpl=async(input,init)=>{
  const u=new URL(String(input));
  assert(u.origin===environment.SUPABASE_URL&&/^\/rest\/v1\/rpc\/hotel_v2_external_calendar_[a-z_]+$/.test(u.pathname)&&!u.search&&!u.hash,'UNEXPECTED_RPC_TARGET');
  const reply=await fetch(api+u.pathname.replace('/rest/v1',''),{...init,redirect:'error'});
  const name=u.pathname.split('/').at(-1);
  if(!reply.ok){
    let error={};try{error=await reply.clone().json();}catch{}
    console.log('RPC_FAILURE name='+name+' http='+reply.status+' code='+safeCode(error.code)+' reason='+safeCode(error.message));
  }else if(name==='hotel_v2_external_calendar_worker_get_source'){
    try{
      const source=parseSourceContract(await reply.clone().json());
      assert(source.ical_url==='https://93.184.216.34/gate.ics','SOURCE_URL_SCOPE');
      console.log('WORKER_SOURCE_CONTRACT_AND_FIXTURE_URL=PASS');
    }catch(error){console.log('WORKER_SOURCE_PROBE_FAILURE='+safeCode(error?.code??error?.message));throw error;}
  }
  return reply;
};
const calendarConnect=async target=>{
  assert(target.address==='93.184.216.34'&&target.hostname==='93.184.216.34'&&target.port===443&&target.url.href==='https://93.184.216.34/gate.ics','UNEXPECTED_PINNED_FEED');
  connections++;
  // Separate CA and end-entity certificate. Never disable verification.
  let conn;
  try{
    conn=await Deno.connectTls({hostname:'127.0.0.1',port:8443,caCerts:[ca]});
    await conn.handshake();
    handshakes++;
    return conn;
  }catch(error){
    try{conn?.close();}catch{}
    // Synthetic loopback only; no provider URL or credentials in this error.
    console.log('LOCAL_TLS_HANDSHAKE_FAILURE='+String(error?.message??error).replace(/[\r\n]/g,' ').slice(0,350));
    throw error;
  }
};
if(phase==='tls_preflight'){
  try{
    // The identical worker transport/parser is exercised before any DB starts.
    const result=await fetchCalendar('https://93.184.216.34/gate.ics',{connect:calendarConnect,resolve:async()=>{throw Error('UNEXPECTED_DNS');}});
    const parsed=await parseICalendar(result.text,'Asia/Nicosia');
    const iso=d=>d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6,8);
    assert(result.httpStatus===200&&parsed.events.length===1&&parsed.events[0].starts_on===iso(from)&&parsed.events[0].ends_on===iso(until),'TLS_PREFLIGHT_PARSE');
    assert(connections===1&&handshakes===1&&providerCalls===1,'TLS_PREFLIGHT_COUNTS');
    console.log('DENO_VERIFIED_TLS_AND_ORIGINAL_ICAL_PARSER=PASS');
  }finally{await provider.shutdown();}
}else{
const worker=Deno.serve({hostname:'127.0.0.1',port:8765,onListen(){}},request=>handleRequest(request,{environment,fetchImpl,calendarConnect}));
try{
  const invoke=async value=>fetch('http://127.0.0.1:8765/',{method:'POST',headers:{'content-type':'application/json','x-hotels-v2-ical-sync-secret':value},body:JSON.stringify({contract_version:CONTRACTS.request,enqueue_scheduled:true,limit:1}),signal:AbortSignal.timeout(90000)});
  const forbidden=await invoke('wrong-synthetic-secret');assert(forbidden.status===401,'WORKER_AUTH_DENIAL');await forbidden.body?.cancel();assert(providerCalls===0&&connections===0,'UNAUTHORIZED_PROVIDER_ACCESS');
  const result=await invoke(internal),text=await result.text();
  const data=JSON.parse(text);
  console.log('WORKER_DIAGNOSTIC phase='+phase+' http='+result.status+' leased='+String(data.leased_count)+' success='+String(data.succeeded_count)+' failed='+String(data.failed_count)+' ambiguous='+String(data.ambiguous_count)+' code='+safeCode(data.error??data.results?.[0]?.error_code)+' connects='+connections+' handshakes='+handshakes+' requests='+providerCalls);
  assert(result.status===200&&data.global_enabled===true&&data.leased_count===1&&data.ambiguous_count===0,'WORKER_RESULT_'+result.status+'_'+safeCode(data.error??data.results?.[0]?.error_code));
  assert(connections===1&&handshakes===1&&providerCalls===1,'TLS_REQUEST_COUNT_'+connections+'_'+handshakes+'_'+providerCalls+'_'+safeCode(data.results?.[0]?.error_code));
  assert(!/stage13-private|93\.184\.216\.34|gate\.ics/.test(text),'PRIVATE_DATA_IN_WORKER_RESPONSE');
  if(phase==='failure')assert(data.failed_count===1&&data.succeeded_count===0&&data.results[0].failure_recorded===true,'FAILURE_RECEIPT');
  else assert(data.succeeded_count===1&&data.failed_count===0,'SUCCESS_RECEIPT');
  console.log('REAL_LOCAL_TLS_AND_SIGNED_RPC_'+phase.toUpperCase()+'=PASS');
}finally{await Promise.all([worker.shutdown(),provider.shutdown()]);}
}
