import { test, expect } from '@playwright/test';
import path from 'node:path';

for(const [width,lang] of [[375,'pl'],[1280,'en'],[390,'he']] as const){
  test('admin publishes only the chosen album · '+lang,async({page})=>{
    await page.setViewportSize({width,height:800});
    await page.route('https://album.test/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><main></main>'}));
    await page.goto('https://album.test/');
    for(const f of ['admin/admin.css','admin/hotel-desk-shell.css','assets/css/hotel-album-editor.css'])
      await page.addStyleTag({path:path.resolve(f)});
    for(const f of ['js/hotel-album-editor.js','admin/hotel-desk.js'])
      await page.addScriptTag({path:path.resolve(f)});
    await page.evaluate(lang=>{
      const w=window as any;
      w.writes=[];w.uploads=[];
      const state:any={activeTab:'desk',calendar:{anchor_date:'2027-01-02'},workspace:{
        property:{id:'property',slug:'test',photos:['/a','/b'],cover_image_url:'/a',updated_at:'2027-01-02'},
        room_types:['ground','upper'].map(id=>({status:'active',id,name_i18n:id,gallery:['/a','/'+id],version:5}))}};
      w.getSupabase=()=>({rpc:async()=>({data:{ground:[],upper:[]}})});
      w.HotelsV2AdminMedia={uploadRoomGallery:async(s:string,id:string,files:File[])=>{
        w.uploads.push([s,id,files.length]);return ['/new'];
      }};
      const Repository={
        getAvailabilityControl:async()=>({cells:[]}),getExternalCalendarControl:async()=>({sources:[]}),
        getStripePlatformReadiness:async()=>({ready:true}),
        saveRoomAlbum:async(...a:any[])=>w.writes.push(a),
        applyPropertyControlPlan:async(p:any)=>w.writes.push(p)
      };
      const closeModal=()=>{state.modal?.remove();state.cleanup?.();state.modal=null;};
      w.closeTestDialog=closeModal;
      function openModal(o:any){
        closeModal();const el=document.createElement('div');state.modal=el;state.cleanup=o.onClose;
        el.className='hotel-workspace-modal cehd-native cehd-popup';
        el.innerHTML='<section class="hotel-workspace-modal__dialog"><header><h3>'+o.title+'</h3></header><div class="hotel-workspace-modal__body">'+o.body+'</div><footer>'+o.footer+'</footer></section>';
        document.body.append(el);o.onReady(el);
      }
      w.CEHotelDesk.mount(document.querySelector('main'),{state,lang,openModal,closeModal,Repository,
        Core:{i18nText:String,normalizeGallery:(a:any)=>a,newUuid:()=>crypto.randomUUID()},
        esc:String,attr:String,today:()=>state.calendar.anchor_date,stripePaymentsView:()=>({partners:[]}),
        title:'Test',validateSelectedImages:Array.from,setModalSaving(){},toast(){},reload(){}});
    },lang);
    const open=async(key:string)=>page.locator('[data-hd="'+key+'"]').first().click();
    await page.evaluate(()=>{
      const w=window as any;
      w.switchWrites=[];
      let mode={hotel_id:'property',partner_id:'test-partner',assignment_id:'assignment',name:'Test Partner',
        permission_version:2,revision:null as string|null,approval_required:true};
      const rpc=w.getSupabase().rpc;
      w.getSupabase=()=>({rpc:async(name:string,args:any)=>{
        if(name!=='ce_hotel_approval')return rpc(name,args);
        if(args.p_required!==undefined){
          w.switchWrites.push(args);
          mode={...mode,approval_required:args.p_required,revision:'r'+w.switchWrites.length};
        }
        return {data:mode};
      }});
    });
    await open('partner');
    const approval=page.locator('[data-ce-approval] [role=switch]');
    await expect(approval).toHaveAttribute('aria-checked','true');
    await approval.click();
    await page.locator('[data-confirm-approval] .btn-secondary').click();
    expect(await page.evaluate(()=>(window as any).switchWrites)).toEqual([]);
    await approval.click();
    await page.locator('[data-allow-direct]').click();
    await expect(approval).toHaveAttribute('aria-checked','false');
    await approval.click();
    await expect(approval).toHaveAttribute('aria-checked','true');
    const shared={p_hotel:'property',p_partner:'test-partner',p_version:2};
    expect(await page.evaluate(()=>(window as any).switchWrites)).toEqual([
      {...shared,p_required:false,p_revision:null},{...shared,p_required:true,p_revision:'r1'}
    ]);
    await page.evaluate(()=>(window as any).closeTestDialog());
    await open('content');await open('album:1');
    await expect(page.locator('.hotel-workspace-modal h3')).toContainText('upper');
    const list=page.locator('.cea-editor > .cea-list');
    await page.locator('.cea-toolbar input').setInputFiles({name:'one.webp',mimeType:'image/webp',buffer:Buffer.from('test')});
    await expect(list.locator('img')).toHaveCount(3);
    await list.locator('.cea-back').last().click();
    await list.locator('.cea-remove').first().click();
    expect(await list.evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(1);
    const save=page.locator('[data-album-save]');
    await save.click();
    expect(await page.evaluate(()=>(window as any).writes)).toEqual([]);
    await save.click();
    await expect(save).toHaveCount(0);
    expect(await page.evaluate(()=>(window as any).uploads)).toEqual([['test','upper',1]]);
    expect(await page.evaluate(()=>(window as any).writes)).toEqual([['property','upper',5,['/a','/upper'],['/new','/upper']]]);
    await open('content');await open('media');
    await list.locator('.cea-next').first().click();
    await list.locator('.cea-cover').first().click();
    await save.click();await save.click();
    await expect(save).toHaveCount(0);
    expect(await page.evaluate(()=>(window as any).writes[1].payload)).toEqual({photos:['/b','/a'],cover_image_url:'/b'});
  });
}
