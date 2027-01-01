// A one-use post-commit signal. No payment details or caller-supplied URLs.
const api = 'https://daoohnbnnowmmcizgvrq.supabase.co';
const reply = (status: number) => new Response(null,{status,headers:{'Cache-Control':'no-store'}});

Deno.serve(async (req:Request) => {
  if(req.method!=='POST') return reply(405);
  if(!req.headers.get('content-type')?.startsWith('application/json')) return reply(415);
  if(!req.body || Number(req.headers.get('content-length'))>256) return reply(400);
  let input;
  try {
    const reader=req.body.getReader();
    let raw='';
    for(;;){
      const {value,done}=await reader.read();
      if(done) break;
      if(raw.length+value.length>256) { await reader.cancel(); return reply(413); }
      raw+=new TextDecoder().decode(value);
    }
    input=JSON.parse(raw);
  } catch {return reply(400);}
  if(typeof input?.job_id!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(input.job_id)||
     typeof input.proof!=='string'||!/^[a-f0-9]{64}$/.test(input.proof)||Object.keys(input).length!==2) return reply(400);
  try {
    if(Deno.env.get('SUPABASE_URL')!==api) return reply(503);
    const token=Deno.env.get('HOTELS_LIVE_WORKER_TOKEN');
    const key=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}')?.default||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if(!key||!token) return reply(503);
    const headers=new Headers({'content-type':'application/json',apikey:key});
    if(!key.startsWith('sb_secret_')) headers.set('Authorization','Bearer '+key);
    const check=await fetch(api+'/rest/v1/rpc/ce_consume_checkout_wake',{
      method:'POST',redirect:'error',headers,signal:AbortSignal.timeout(4500),
      body:JSON.stringify({p_job:input.job_id,p_proof:input.proof})
    });
    if(!check.ok) return reply(503);
    if(await check.json()!==true) return reply(403);
    // Keep the worker's existing lease, idempotency key and scheduled fallback.
    const work=await fetch(api+'/functions/v1/hotels-v2-payment-worker-live/worker',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),
      headers:{'content-type':'application/json','x-hotels-worker-token':token},body:'{}'
    });
    await work.body?.cancel();
    return reply(work.ok?204:502);
  } catch { return reply(503); }
});
