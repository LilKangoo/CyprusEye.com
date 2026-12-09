import fs from 'node:fs';
import vm from 'node:vm';
const ui=fs.readFileSync('admin/hotels-v2-workspace.js','utf8');
const take=(a:string,b:string)=>{const i=ui.indexOf(a),j=ui.indexOf(b,i+1);if(i<0||j<=i)throw new Error('Missing source anchor');return ui.slice(i,j);};
describe('Hotels V2 published Admin integration clarity',()=>{
 test('locked permissions show saved ON and OFF without exposing edit controls or inventing access',()=>{
   const context:any={Core:{asArray:(v:any)=>Array.isArray(v)?v:[],HOTEL_PARTNER_CAPABILITIES:['manage_prices','process_bookings']},escapeHtml:String,enabledPartnerCapabilities:(v:any)=>Object.keys(v).filter(k=>v[k]),partnerCapabilityLabel:(v:string)=>v};
   vm.runInNewContext(take('  function lockedPartnerPermissionsMarkup(', '  function renderPartnerPanel('),context);
   const html=context.lockedPartnerPermissionsMarkup({assignments:[{assignment_active:true,partner:{name:'Example'},permission:{capabilities:{manage_prices:true,process_bookings:false}}}]},null);
   expect(html).toContain('1/2 saved permissions');
   expect(html).toContain('manage_prices</span><strong>ON');
   expect(html).toContain('process_bookings</span><strong>OFF');
   expect(html).not.toContain('data-edit-partner-permission');
   expect(context.lockedPartnerPermissionsMarkup(null,new Error('private'))).toContain('Verified permission snapshot unavailable');
   expect(context.lockedPartnerPermissionsMarkup(null,new Error('private'))).not.toContain('private');
 });
 test('published distribution exposes the same reviewed source controls, refresh reads only',()=>{
   const markup=take('  function renderDistributionPanel(', '  function renderActivityPanel(');
   expect(markup).toContain('renderExternalCalendarControl()');
   expect(markup).toContain('bindExternalCalendarControls(panel)');
   const refresh=markup.slice(markup.indexOf("panel.querySelector('[data-refresh-distribution-control]')"),markup.indexOf("const capabilities = panel.querySelector"));
   expect(refresh).toContain('Repository.getExternalCalendarControl');
   expect(refresh).not.toMatch(/Repository\.(apply|set|save|getExternalCalendarProviderReviews)/);
   expect(refresh).toContain('state.workspace !== workspace');
 });
});

describe('Hotels directory does not wait for public booking proof',()=>{
  const deferred=()=>{let resolve!:(value:any)=>void;let reject!:(error:any)=>void;const promise=new Promise<any>((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
  const flush=()=>new Promise<void>(resolve=>setImmediate(resolve));
  function harness(){
    const requests:any[]=[];
    const state:any={loading:false,properties:[]};
    const renders:any[]=[];
    let revision=0;
    const context:any={
      state, init:()=>{}, byId:()=>null,
      Repository:{
        listProperties:async()=>[{id:'pilot',is_published:true,title:'Pilot '+(++revision)},{id:'legacy'}],
        getPublishedBookingRuntime:()=>{const request=deferred();requests.push(request);return request.promise;},
      },
      isPublishedPilot:(row:any)=>row.id==='pilot',
      renderPropertyList:()=>renders.push(JSON.parse(JSON.stringify(state.properties))),
      updateDirectoryStats:()=>{},openReviewFromLocation:async()=>{},toast:()=>{},escapeHtml:String,
    };
    vm.runInNewContext(take('  let directoryLoadGeneration = 0;', '  // Both the notification handler'),context);
    return {context,state,requests,renders};
  }
  test('shows directory before runtime is available and enriches only after it succeeds',async()=>{
    const {context,state,requests,renders}=harness();
    await context.loadPropertyList();
    expect(state.loading).toBe(false);
    expect(renders).toHaveLength(1);
    expect(state.properties).toHaveLength(2);
    expect(state.properties[0].booking_runtime).toBeNull();
    requests[0].resolve({hotel_id:'pilot',request_enabled:true,auto_enabled:false,paid_enabled:false});
    await flush();
    expect(state.properties[0].booking_runtime.request_enabled).toBe(true);
    expect(renders).toHaveLength(2);
  });
  test('older runtime cannot overwrite a refreshed directory, and failure stays unverified',async()=>{
    const {context,state,requests,renders}=harness();
    await context.loadPropertyList();
    await context.loadPropertyList();
    expect(state.properties[0].title).toBe('Pilot 2');
    requests[0].resolve({hotel_id:'pilot',request_enabled:true,auto_enabled:true,paid_enabled:true});
    await flush();
    expect(state.properties[0].booking_runtime).toBeNull();
    expect(renders).toHaveLength(2);
    requests[1].reject(new Error('unavailable'));
    await flush();
    expect(state.properties[0].title).toBe('Pilot 2');
    expect(state.properties[0].booking_runtime).toBeNull();
    expect(state.loading).toBe(false);
  });
});
