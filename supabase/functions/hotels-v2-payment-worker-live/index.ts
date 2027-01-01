// LIVE candidate, no activation unless readConfig accepts explicit release settings.
import Stripe from 'npm:stripe@23.2.0';
import {readConfig,createService,createLiveAdapter,createHandler,dispatchDueHotelNotifications,refreshConnectedAccountReadiness} from './runtime.mjs';
let handler: ((req: Request) => Promise<Response>) | null = null;
// Configuration failure diagnostics: fixed labels only, never environment values or provider messages.
const configErrors = new Set(["LIVE_RUNTIME_DISABLED","RESTRICTED_LIVE_KEY_REQUIRED","LIVE_WEBHOOK_REQUIRED","LIVE_ACCOUNT_REQUIRED","WORKER_TOKEN_REQUIRED","EXACT_LIVE_PROJECT_REQUIRED","PROJECT_SERVICE_ROLE_REQUIRED","EXACT_PILOT_RETURN_URL_REQUIRED","PAYMENT_CONFIGURATION_REQUIRED"]);

Deno.serve(async (req: Request) => {
  if(!handler){
    try{
      const config=readConfig(Deno.env.toObject());
      const stripe=new Stripe(config.key,{apiVersion:'2026-11-18.endive',httpClient:Stripe.createFetchHttpClient(),maxNetworkRetries:0,timeout:8000});
      const service=createService(config);
      handler=createHandler({config,service,adapterFactory:()=>createLiveAdapter(stripe,config,Stripe.createSubtleCryptoProvider()),notificationDispatch:()=>dispatchDueHotelNotifications(config),readinessDispatch:adapter=>refreshConnectedAccountReadiness({service,stripe:adapter,config})});
    }catch(error){
      const reason = error instanceof Error && configErrors.has(error.message) ? error.message : 'INITIALIZATION_FAILED';
      console.warn('HOTELS_LIVE_INIT_FAILED', reason);
      return new Response('{"ok":false,"code":"LIVE_NOT_CONFIGURED"}',{status:503,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});}
  }
  return handler(req);
});
