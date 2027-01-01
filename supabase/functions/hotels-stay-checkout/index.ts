// Narrow bridge. Caller proves access in Postgres. Never store or log a client secret.
const db='https://daoohnbnnowmmcizgvrq.supabase.co';
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const env=(key:string)=>Deno.env.get(key)||'';
const origins=new Set(['https://cypruseye.com','https://www.cypruseye.com']);
async function read(url:string,options:RequestInit){
  const res=await fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(9000)});
  if(!res.ok)throw Error('rejected');
  return res.json();
}
Deno.serve(async(req:Request)=>{
  const origin=req.headers.get('Origin')||'';
  if(!origins.has(origin))return new Response(null,{status:403});
  const headers={'Cache-Control':'private, no-store','Access-Control-Allow-Origin':origin,'Vary':'Origin',
   'Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info, x-supabase-api-version',
   'Access-Control-Allow-Methods':'POST, OPTIONS'};
  const reject=(status=409)=>Response.json({ok:false},{status,headers});
  if(req.method==='OPTIONS')return new Response(null,{headers,status:204});
  if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json')||
    Number(req.headers.get('content-length'))>512)return reject(400);
  try{
    const raw=await req.text();
    if(raw.length>512)return reject(400);
    const {action,order_id:id,token}=JSON.parse(raw);
    const admin=token===null;
    if(!['open','cancel'].includes(action)||typeof id!=='string'||!uuid.test(id)||
       (admin?action!=='cancel':typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token)))return reject(400);
    const anon=env('SUPABASE_ANON_KEY')||JSON.parse(env('SUPABASE_PUBLISHABLE_KEYS')||'{}').default;
    const stripe=env('HOTELS_LIVE_STRIPE_KEY');
    if(env('SUPABASE_URL')!==db||!anon||!stripe.startsWith('rk_live_'))return reject(503);
    const proof=new Headers({'content-type':'application/json',apikey:anon});
    if(admin){
      const authorization=req.headers.get('authorization')||'';
      if(!/^Bearer [\w.-]+$/i.test(authorization))return reject(403);
      proof.set('authorization',authorization);
    }else if(!anon.startsWith('sb_publishable_'))proof.set('authorization','Bearer '+anon);
    const target=await read(db+'/rest/v1/rpc/ce_hotel_checkout_target',{method:'POST',headers:proof,
      body:JSON.stringify({p_order:id,p_token:token})});
    if(target?.order_id!==id||!/^cs_live_[a-zA-Z0-9_]{1,200}$/.test(target.session)||
       !Number.isSafeInteger(target.amount)||target.amount<=0||
       (admin?!uuid.test(target.actor):target.actor!==null||target.embedded!==true))return reject(403);
    const url='https://api.stripe.com/v1/checkout/sessions/'+target.session;
    const auth={'Authorization':'Bearer '+stripe,'Stripe-Version':'2026-12-16.endive'};
    const matches=(s:Record<string,any>)=>s?.id===target.session&&s.livemode===true&&s.mode==='payment'&&
      s.currency==='eur'&&s.amount_total===target.amount&&s.client_reference_id===id&&s.object==='checkout.session'&&
      s.metadata?.cypruseye_contract==='hotels-114494'&&s.metadata.order_id===id&&s.payment_status==='unpaid';
    let s=await read(url,{headers:auth});
    if(!matches(s))return reject();
    if(action==='open'){
      if(s.status!=='open'||s.ui_mode!=='elements'||!s.client_secret?.startsWith(s.id+'_secret_'))return reject();
      return Response.json({clientSecret:s.client_secret},{headers});
    }
    if(s.status==='open')s=await read(url+'/expire',{method:'POST',headers:{...auth,
      'content-type':'application/x-www-form-urlencoded','Idempotency-Key':'hotels:close:'+id},body:''});
    if(!matches(s)||s.status!=='expired')return reject();
    const key=JSON.parse(env('SUPABASE_SECRET_KEYS')||'{}').default||env('SUPABASE_SERVICE_ROLE_KEY');
    if(!key)return reject(503);
    const service=new Headers({'content-type':'application/json',apikey:key});
    if(!key.startsWith('sb_secret_'))service.set('authorization','Bearer '+key);
    const closed=await read(db+'/rest/v1/rpc/ce_close_unpaid_stay',{method:'POST',headers:service,
      body:JSON.stringify({p_order:id,p_session:target.session,p_admin:target.actor})});
    return closed===true?Response.json({closed:true},{headers}):reject();
  }catch{return reject();}
});
