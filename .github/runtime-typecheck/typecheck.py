#!/usr/bin/env python3
"""CI-only, lockfile-pinned mobile typecheck overlay. No native build or deployment."""
import json, os, shutil, subprocess, sys, tempfile
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]
MOBILE=Path(__file__).resolve().parent/'mobile'
DENO_TEST='tests/integration/hotels-v2-stripe-connect-signature.deno.ts'

def need(ok,msg):
    if not ok: raise RuntimeError(msg)

def run(cmd,cwd=ROOT,env=None,capture=False):
    return subprocess.run(cmd,cwd=cwd,env=env,check=True,text=True,stdout=subprocess.PIPE if capture else None)

def main():
    manifest=json.loads((MOBILE/'package.json').read_text())
    lock=json.loads((MOBILE/'package-lock.json').read_text())
    names={**manifest['dependencies'],**manifest['devDependencies']}
    for key in ('dependencies','devDependencies'):
        need(manifest[key]==lock['packages'][''][key],'mobile lock root drift')
    cfg=json.loads((ROOT/'tsconfig.json').read_text())
    need(cfg['compilerOptions']['strict'] is True and cfg['compilerOptions']['module']=='ESNext','typecheck strict/module drift')
    need(cfg['exclude'].count(DENO_TEST)==1,'Deno runtime partition missing or duplicated')
    nm=ROOT/'node_modules';tsc=nm/'typescript/bin/tsc'
    need(tsc.is_file() and not nm.is_symlink(),'install web dependencies first')
    need(run(['node','--version'],capture=True).stdout.strip()=='v22.17.1','Node version drift')
    need(run(['node',str(tsc),'--version'],capture=True).stdout.strip()=='Version 5.9.3','TypeScript version drift')
    linked=[];full=None
    with tempfile.TemporaryDirectory(prefix='cypruseye-mobile-typecheck-') as name:
        temp=Path(name);mobile=temp/'mobile';mobile.mkdir()
        for p in ('package.json','package-lock.json'):shutil.copyfile(MOBILE/p,mobile/p)
        user=temp/'user.npmrc';global_=temp/'global.npmrc';user.touch();global_.touch()
        env=dict(os.environ);env.update(NPM_CONFIG_USERCONFIG=str(user),NPM_CONFIG_GLOBALCONFIG=str(global_),NPM_CONFIG_REGISTRY='https://registry.npmjs.org/',NPM_CONFIG_IGNORE_SCRIPTS='true',PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD='1')
        run(['npm','ci','--prefer-offline','--ignore-scripts','--include=dev','--no-audit','--no-fund'],mobile,env)
        need(all((MOBILE/p).read_bytes()==(mobile/p).read_bytes() for p in ('package.json','package-lock.json')),'mobile lock drift')
        try:
            for pkg in sorted(names):
                version=lock['packages']['node_modules/'+pkg]['version'];src=mobile/'node_modules'/pkg;dst=nm/pkg
                need(json.loads((src/'package.json').read_text())['version']==version,'mobile package drift '+pkg)
                if dst.exists() or dst.is_symlink():
                    need((dst/'package.json').is_file() and json.loads((dst/'package.json').read_text())['version']==version,'dependency collision '+pkg)
                else:
                    dst.parent.mkdir(parents=True,exist_ok=True);dst.symlink_to(src,target_is_directory=True);linked.append((dst,src))
            # Compare the exact compiler graph with and without the single Deno entry.
            with tempfile.NamedTemporaryFile(mode='w',prefix='tsconfig.runtime-full-',suffix='.json',dir=ROOT,delete=False) as f:
                full=Path(f.name);json.dump({'extends':'./tsconfig.json','exclude':[x for x in cfg['exclude'] if x!=DENO_TEST]},f)
            def files(config):
                out=run(['node',str(tsc),'-p',str(config),'--listFilesOnly','--pretty','false'],capture=True).stdout.splitlines()
                need(out and all(Path(x).is_absolute() and Path(x).is_file() for x in out),'invalid compiler file list')
                return {Path(x).resolve() for x in out}
            aa=files(full);bb=files(ROOT/'tsconfig.json')
            need(aa-bb=={(ROOT/DENO_TEST).resolve()} and not bb-aa,'compiler graph drift')
            print('RUNTIME_NODE_FILE_SCOPE=PASS',flush=True)
            run(['npm','run','typecheck'])
            print('RUNTIME_NODE_TYPECHECK=PASS',flush=True)
        finally:
            if full is not None:full.unlink(missing_ok=True)
            for dst,src in reversed(linked):
                need(dst.is_symlink() and dst.readlink()==src,'overlay changed unexpectedly '+str(dst))
                dst.unlink()
    print('RUNTIME_MOBILE_OVERLAY_REMOVED=PASS',flush=True)

if __name__=='__main__':main()
