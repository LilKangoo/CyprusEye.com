// Sandbox-only Edge candidate. No production Supabase fallback. Do not deploy live.
import Stripe from 'npm:stripe@23.2.0';
import {readConfig,createService,createSandboxAdapter,createHandler} from './runtime.mjs';
let handler: ((req: Request) => Promise<Response>) | null = null;
Deno.serve(async (req: Request) => {
  if(!handler){
    try{
      const config=readConfig(Deno.env.toObject());
      const stripe=new Stripe(config.key,{apiVersion:'2026-11-18.endive',httpClient:Stripe.createFetchHttpClient(),maxNetworkRetries:0,timeout:8000});
      const service=createService(config);
      handler=createHandler({config,service,adapterFactory:()=>createSandboxAdapter(stripe,config,Stripe.createSubtleCryptoProvider())});
    }catch(_){return new Response('{"ok":false,"code":"SANDBOX_NOT_CONFIGURED"}',{status:503,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});}
  }
  return handler(req);
});
