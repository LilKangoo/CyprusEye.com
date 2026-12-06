#!/usr/bin/env python3
"""Local sandbox scheduler. No database or Stripe secret, no production URL."""
import argparse, json, os, re, time, urllib.request, urllib.error

def main():
    p=argparse.ArgumentParser();p.add_argument('--ticks',type=int,default=1);p.add_argument('--interval',type=int,default=15);a=p.parse_args()
    if not 1<=a.ticks<=240 or not 5<=a.interval<=300:raise SystemExit('INVALID_SCHEDULE')
    base=os.environ.get('HOTELS_SANDBOX_WORKER_URL','');token=os.environ.get('HOTELS_SANDBOX_WORKER_TOKEN','')
    if not re.fullmatch(r'http://(?:127\.0\.0\.1|localhost):[0-9]{2,5}/(?:functions/v1/)?hotels-v2-payment-worker/worker',base) or not re.fullmatch(r'[A-Za-z0-9_-]{43,128}',token):raise SystemExit('LOCAL_SANDBOX_CONFIGURATION_REQUIRED')
    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self,*args,**kwargs):return None
    opener=urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect())
    for i in range(a.ticks):
        try:
            with opener.open(urllib.request.Request(base,data=b'{}',method='POST',headers={'X-Hotels-Worker-Token':token,'Content-Type':'application/json'}),timeout=120) as r:
                data=json.loads(r.read(4096));state=data.get('state');print('WORKER_TICK='+state if state in ('idle','finished','recovered','deferred','reconcile') and data.get('ok') is True else 'WORKER_TICK=UNEXPECTED',flush=True)
        except (OSError,ValueError,urllib.error.URLError):print('WORKER_TICK=RETRY_REQUIRED',flush=True)
        if i+1<a.ticks:time.sleep(a.interval)
if __name__=='__main__':main()
