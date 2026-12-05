// Real pinned Stripe SDK; no network calls, real signature generation/verification.
import Stripe from 'npm:stripe@23.2.0';
import {createSandboxAdapter} from './runtime.mjs';
Deno.test('actual SDK accepts authentic raw bytes and rejects tampering',async()=>{
  const secret='whsec_fixture_only_not_a_credential';
  const stripe=new Stripe('rk_test_fixture_only_not_a_credential',{apiVersion:'2026-11-18.endive',httpClient:Stripe.createFetchHttpClient(),maxNetworkRetries:0});
  const crypto=Stripe.createSubtleCryptoProvider();
  const cfg={testOnly:true,key:'rk_test_fixture_only_not_a_credential',webhookSecret:secret,account:'acct_Fixture'};
  const a=createSandboxAdapter(stripe,cfg,crypto);
  const raw=JSON.stringify({id:'evt_Fixture',object:'event',livemode:false,created:Math.floor(Date.now()/1000),type:'checkout.session.completed',data:{object:{}}});
  const signature=await stripe.webhooks.generateTestHeaderStringAsync({payload:raw,secret,cryptoProvider:crypto});
  const event=await a.verifyWebhook(raw,signature);
  if(event.id!=='evt_Fixture'||event.livemode!==false)throw Error('SIGNATURE_RECEIPT');
  for(const [body,header] of [[raw+' ',signature],[raw,signature.replace(/v1=[a-f0-9]+/,'v1='+'0'.repeat(64))]]){
    let rejected=false;try{await a.verifyWebhook(body,header);}catch(_){rejected=true;}if(!rejected)throw Error('TAMPER_ACCEPTED');
  }
});
