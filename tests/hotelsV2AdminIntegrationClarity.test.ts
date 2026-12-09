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
