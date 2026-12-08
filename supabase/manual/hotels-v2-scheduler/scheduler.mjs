// CyprusEye only. No public routes, no Stripe keys, no DB credentials.
export const ENDPOINT='https://daoohnbnnowmmcizgvrq.supabase.co/functions/v1/hotels-v2-payment-worker-live/worker';
export const CRON='* * * * *';
const JOBS=new Set(['checkout','expire_session','refund','reversal']);
const STATES=new Set(['finished','recovered','deferred','reconcile']);
const fail=code=>{throw new Error(code);};
// Bounded sequential calls. Never retry a failed HTTP request within this tick.
// SQL lease + provider idempotency handle uncertain requests at later ticks.
export async function tick(event,env,fetcher=fetch,now=Date.now){
  if(env?.HOTELS_SCHEDULER_ENABLED!=='YES')return {state:'disabled',calls:0};
  if(event?.cron!==CRON||!Number.isSafeInteger(event.scheduledTime))fail('BAD_CRON');
  const start=now();
  if(!Number.isFinite(start)||Math.abs(start-event.scheduledTime)>120000)fail('STALE_CRON');
  const token=env.HOTELS_LIVE_WORKER_TOKEN;
  if(typeof token!=='string'||!/^[A-Za-z0-9_-]{43,128}$/.test(token))fail('TOKEN_REQUIRED');
  let calls=0;
  while(calls<3){
    const left=45000-(now()-start);
    if(left<1000)break;
    // Cloudflare compatibility dates before 2026-12-22 reject redirect:error.
    // Manual never follows a redirect; the HTTP 200 gate below rejects every 3xx.
    let r;
    try{r=await fetcher(ENDPOINT,{method:'POST',redirect:'manual',headers:{'x-hotels-worker-token':token,'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(Math.min(14000,left))});}catch{fail('WORKER_UNREACHABLE');}
    calls++;
    if(r.status!==200)fail('WORKER_HTTP_NONPASS');
    if(!/^application\/json(?:;|$)/i.test(r.headers.get('content-type')||''))fail('WORKER_BAD_RECEIPT');
    let data;
    try{const reader=r.body?.getReader();if(!reader)fail('BODY');const chunks=[];let n=0;try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>2048){await reader.cancel();fail('BODY');}chunks.push(value);}}finally{reader.releaseLock();}const bytes=new Uint8Array(n);let off=0;for(const c of chunks){bytes.set(c,off);off+=c.byteLength;}data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{fail('WORKER_BAD_RECEIPT');}
    if(data?.ok!==true)fail('WORKER_BAD_RECEIPT');
    if(data.state==='idle'&&Object.keys(data).length===2)return {state:'idle',calls};
    if(!STATES.has(data.state)||!JOBS.has(data.kind)||Object.keys(data).length!==3)fail('WORKER_BAD_RECEIPT');
    if(data.state==='deferred'||data.state==='reconcile')return {state:data.state,calls};
  }
  return {state:'bounded',calls};
}
export default {
  fetch(){return new Response('Not found',{status:404,headers:{'Cache-Control':'no-store'}});},
  async scheduled(event,env){const result=await tick(event,env);console.log('HOTELS_SCHEDULER_RESULT',result.state,result.calls);}
};
