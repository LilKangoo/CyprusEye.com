import fs from 'node:fs';
import { test, expect, type Page } from '@playwright/test';

test.use({ serviceWorkers: 'block' });
const dto = JSON.parse(fs.readFileSync('tests/integration/fixtures/hotels-v2-114492-synthetic-workspace.json', 'utf8'));

async function setup(page: Page, absent = false, stage40 = false) {
  await page.clock.setFixedTime(new Date('2026-09-22T12:00:00Z'));
  await page.route('**/*', route => new URL(route.request().url()).pathname === '/114492-local'
    ? route.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="en"><body><div id="partnerPortalView"></div><section id="partnerHotelWorkspaceView" hidden></section><dialog id="partnerHotelWorkspaceReview"></dialog></body></html>' })
    : route.abort());
  await page.goto('/114492-local');
  for (const file of ['admin/admin.css', 'partners/hotels-v2-workspace.css']) await page.addStyleTag({ content: fs.readFileSync(file, 'utf8') });
  await page.evaluate(({ dto, absent, stage40 }) => {
    const w = window as any; w.__calls492 = []; w.__dto492 = dto;
    w.getSupabase = () => ({ rpc: async (name: string, args: any) => {
      w.__calls492.push(name);
      if (name === 'hotel_v2_partner_get_workspace_114493' && !absent) {
        if (args.p_from !== dto.availability.from || args.p_to !== dto.availability.to) throw new Error('Synthetic fixture range mismatch');
        return { data: structuredClone(dto), error: null };
      }

      if (stage40 && name === 'hotel_v2_partner_get_room_photo_review_stage41') {
        return {data:{room_id:args.p_room_id,pending:w.__roomProposal41 || null,latest_status:w.__roomProposal41 ? 'pending_admin_review' : null,uploads:['/images/recovered-logo.webp','/images/discard-me.webp'],removed:w.__removed41?.[args.p_room_id] || []},error:null};
      }
      if (stage40 && name === 'hotel_v2_partner_remove_room_photo_storage_stage41') {
        if (w.__delayRemoval41) await new Promise<void>(resolve => { w.__finishRemoval41 = resolve; });
        w.__removed41 ||= {};
        w.__removed41[args.p_room_id] = Array.from(new Set([...(w.__removed41[args.p_room_id] || []), args.p_url]));
        return {data:{room_id:args.p_room_id,url:args.p_url,removed:true,disposition:'exclude_only'},error:null};
      }
      if (stage40 && name === 'hotel_v2_partner_preview_room_photos_stage41') {
        const d=args.p_draft, room=dto.rooms.find((r:any)=>r.id===d.intent.id);
        const original=Object.fromEntries(['id','hotel_id','code','name_i18n','description_i18n','gallery','capacity_adults','capacity_children','max_occupancy','bed_configuration','bathrooms','size_sqm','amenities','inventory_mode','base_inventory_count','status','sort_order','floor_label_i18n','version','updated_at'].map(k=>[k,room[k]]));
        const op={entity:'room_photos',action:'update',id:room.id,expected_version:room.version,expected_original:original,payload:d.intent.payload,reason:d.intent.reason};
        const plan={contract_version:'hotels_v2_h3_2b_content_plan_v1',review_id:'88888888-8888-4888-8888-888888888888',partner_id:dto.partner.id,hotel_id:dto.hotel_id,assignment_id:dto.assignment.id,permission_version:dto.assignment.permission_version,access_snapshot_token:dto.assignment.access_snapshot_token,domain_snapshot_token:dto.content_snapshot_token,reviewed_at:'2026-09-22T12:00:00Z',expires_at:'2026-09-22T12:30:00Z',plan_fingerprint:'c'.repeat(64),operations:[op]};
        w.__roomPlan41=plan;
        return {data:{contract_version:'hotels_v2_h3_2b_content_preview_v1',partner_id:dto.partner.id,hotel_id:dto.hotel_id,changed:true,blocking_reasons:[],impacts:[{entity:'room_photos',action:'update',id:room.id,changed:true,fields:['gallery'],before:{gallery:room.gallery},after:op.payload,affected_room_type_ids:[room.id],affected_room_rate_ids:[],from:null,to:null}],reviewed_plan:plan},error:null};
      }
      if (stage40 && name === 'hotel_v2_partner_apply_room_photos_stage41') {
        const plan=args.p_reviewed_plan,op=plan.operations[0];
        if(JSON.stringify(plan)!==JSON.stringify(w.__roomPlan41)) throw new Error('Review differs from exact preview');
        w.__roomProposal41={id:plan.review_id,gallery:op.payload.gallery,reason:op.reason,created_at:'2026-09-22T12:01:00Z'};
        return {data:{contract_version:'hotels_v2_h3_2b_content_apply_result_v1',partner_id:dto.partner.id,hotel_id:dto.hotel_id,correlation_id:args.p_correlation_id,idempotency_key:args.p_idempotency_key,replayed:false,changed:true,activity:[{id:'99999999-9999-4999-8999-999999999999',hotel_id:dto.hotel_id,entity_type:'room_type',entity_id:op.id,action:'update',actor_type:'partner',source:'hotels_v2_h3_2b_partner_workspace',correlation_id:args.p_correlation_id,created_at:'2026-09-22T12:01:00Z'}],workspace:null},error:null};
      }
      if (stage40 && name === 'hotel_v2_partner_preview_content_plan_stage40') {
        const draft = args.p_draft, p = dto.property, fields = Object.keys(draft.intent.payload).sort();
        const id = '77777777-7777-4777-8777-777777777777';
        const before = Object.fromEntries(fields.map(key => [key, p[key]]));
        const after = structuredClone(draft.intent.payload);
        const plan = { contract_version:'hotels_v2_h3_2b_content_plan_v1',review_id:'88888888-8888-4888-8888-888888888888',partner_id:dto.partner.id,hotel_id:dto.hotel_id,assignment_id:dto.assignment.id,permission_version:dto.assignment.permission_version,access_snapshot_token:dto.assignment.access_snapshot_token,domain_snapshot_token:dto.content_snapshot_token,reviewed_at:'2026-09-22T12:00:00Z',expires_at:'2026-09-22T12:30:00Z',plan_fingerprint:'c'.repeat(64),operations:[{entity:draft.intent.entity,action:'update',id,expected_version:0,expected_original:structuredClone(dto.property_draft),payload:after,reason:draft.intent.reason}] };
        w.__plan40=plan;
        return {data:{contract_version:'hotels_v2_h3_2b_content_preview_v1',partner_id:dto.partner.id,hotel_id:dto.hotel_id,changed:true,blocking_reasons:[],impacts:[{entity:draft.intent.entity,action:'update',id,changed:true,fields,before,after,affected_room_type_ids:[],affected_room_rate_ids:[],from:null,to:null}],reviewed_plan:plan},error:null};
      }
      if (stage40 && name === 'hotel_v2_partner_apply_property_notice_stage41') {
        const plan=args.p_reviewed_plan, op=plan.operations[0];
        if(JSON.stringify(plan)!==JSON.stringify(w.__plan40)) throw new Error('Review differs from exact preview');
        const keys=['title_i18n','description_i18n','city','address_line','district','postal_code','country','latitude','longitude','google_maps_url','amenities','check_in_from','check_out_until'];
        const content=Object.fromEntries(keys.map(key=>[key,dto.property[key]]));
        dto.property_draft={exists:true,id:op.id,status:'pending_admin_review',version:1,source_property_updated_at:dto.property.updated_at,content:{...content,...op.payload},photos:{},updated_at:'2026-09-22T12:01:00Z'};
        dto.content_snapshot_token='d'.repeat(64);
        return {data:{contract_version:'hotels_v2_h3_2b_content_apply_result_v1',partner_id:dto.partner.id,hotel_id:dto.hotel_id,correlation_id:args.p_correlation_id,idempotency_key:args.p_idempotency_key,replayed:false,changed:true,activity:[{id:'99999999-9999-4999-8999-999999999999',hotel_id:dto.hotel_id,entity_type:'property',entity_id:dto.hotel_id,action:'update',actor_type:'partner',source:'hotels_v2_h3_2b_partner_workspace',correlation_id:args.p_correlation_id,created_at:'2026-09-22T12:01:00Z'}],workspace:null},error:null};
      }

      // Separate optional reads are intentionally unavailable; they must not
      // prevent the complete workspace/Payments/Availability DTO rendering.
      return { data: null, status: 404, error: { code: 'PGRST202', message: `Could not find the function public.${name} in the schema cache` } };
    } });
  }, { dto, absent, stage40 });
  for (const file of ['admin/hotels-v2-workspace-core.js', 'js/hotels-v2-partner-workspace-core.js', 'js/hotels-v2-partner-workspace-repository.js', 'js/hotels-v2-workspace-help.js', 'js/hotels-v2-partner-workspace.js']) {
    await page.addScriptTag({ content: fs.readFileSync(file, 'utf8') });
  }
  await page.evaluate(async () => {
    const w = window as any, d = w.__dto492;
    await w.HotelsV2PartnerWorkspace.open({ partnerId: d.partner.id, assignment: { assignment_id: d.assignment.id, hotel_id: d.hotel_id } });
  });
}

for (const width of [1440, 390]) test(`114493 installed workspace with 114492 DTO reads on ${width}px without mutation or legacy fallback`, async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({ width, height: 900 }); await setup(page);
  await expect(page.locator('[data-phw-panel="overview"]')).toBeVisible();
  await expect(page.locator('#partnerHotelWorkspaceView')).not.toContainText('hotels_lifecycle_catalog_drift');
  for (const section of ['rooms', 'rates_pricing', 'calendar_availability', 'payments']) {
    const direct = page.locator(`.phw-sidebar [data-phw-section="${section==='rooms'?'property_content':section}"]:visible, .phw-mobile-nav [data-phw-section="${section==='rooms'?'property_content':section}"]:visible`).first();
    if (await direct.count()) await direct.click();
    else { await page.locator('[data-phw-more]').click(); await page.locator(`[data-phw-drawer] [data-phw-section="${section==='rooms'?'property_content':section}"]`).click(); }
    if(section==='rooms')await page.locator('[data-phw-property-tab="rooms"]').click();
    await expect(page.locator(`[data-phw-panel="${section}"]`)).toBeVisible();
    if (section === 'calendar_availability') await expect(page.locator('[data-phw-calendar-room]')).toBeVisible();
    if (section === 'payments') {
      await expect(page.locator('[data-phw-stripe-lifecycle]')).toContainText('NOT_CONNECTED');
      await expect(page.locator('[data-phw-stripe-lifecycle]')).toContainText('STALE');
      await expect(page.locator('[data-phw-stripe-connection]')).toHaveCount(0);
    }
  }
  const state = await page.evaluate(() => {
    const w = window as any;
    return { calls: w.__calls492, pricing: !!w.__dto492.pricing, availability: !!w.__dto492.availability,
      stripe: w.__dto492.stripe_connection.account_status, architecture: w.__dto492.property.architecture_version };
  });
  expect(state).toMatchObject({ pricing: true, availability: true, stripe: 'NOT_CONNECTED', architecture: 'rooms_v2' });
  expect(state.calls.filter((n: string) => n.includes('get_workspace'))).toEqual(['hotel_v2_partner_get_workspace_114493']);
  expect(state.calls.some((n: string) => /preview|apply|submit|oauth/.test(n))).toBe(false);
  expect(errors).toEqual([]);
});

test('missing successor shows actionable unavailable state without historical or raw fallback', async ({ page }) => {
  await setup(page, true);
  await expect(page.getByRole('alert')).toContainText('The Partner workspace RPC hotel_v2_partner_get_workspace_114493 is unavailable in the API schema cache. No fallback was attempted.');
  expect(await page.evaluate(() => (window as any).__calls492)).toEqual(['hotel_v2_partner_get_workspace_114493']);
});


// Stage 40: converted hotel uses the new API only, and the draft stays private.
for (const width of [1440,390]) test(`Stage40 converted Property Review and Save ${width}px`, async ({page}) => {
  const errors:string[]=[];page.on('pageerror',err=>errors.push(err.message));
  await page.setViewportSize({width,height:900});await setup(page,false,true);
  const direct=page.locator('.phw-sidebar [data-phw-section="property_content"]:visible, .phw-mobile-nav [data-phw-section="property_content"]:visible').first();
  if(await direct.count()) await direct.click();else {await page.locator('[data-phw-more]').click();await page.locator('[data-phw-drawer] [data-phw-section="property_content"]').click();}
  const form=page.locator('[data-phw-property-content]');await expect(form).toBeVisible();
  await form.locator('input[name="city"]').fill('Stage40 browser proposal');
  await form.locator('input[name="reason"]').fill('Stage40 reviewed browser proposal');
  await form.getByRole('button',{name:'Review',exact:true}).click();
  const dialog=page.locator('#partnerHotelWorkspaceReview');await expect(dialog).toBeVisible();
  await dialog.getByRole('button',{name:'Save reviewed change'}).click();await expect(dialog).toBeHidden();
  await expect(page.locator('#partnerHotelWorkspaceView')).toContainText('Pending Admin review');
  const state=await page.evaluate(()=>{const w=window as any;return {calls:w.__calls492,city:w.__dto492.property.city,proposal:w.__dto492.property_draft.content.city};});
  expect(state.city).toBe('Lefkara');expect(state.proposal).toBe('Stage40 browser proposal');
  expect(state.calls.filter((n:string)=>/partner_(?:preview_content_plan|apply_property_notice)/.test(n))).toEqual(['hotel_v2_partner_preview_content_plan_stage40','hotel_v2_partner_apply_property_notice_stage41']);
  expect(errors).toEqual([]);
});

test('Stage41 room gallery recovers upload, removes wrong selection and submits privately', async ({page}) => {
  await page.setViewportSize({width:1440,height:900});await setup(page,false,true);
  await page.locator('.phw-sidebar [data-phw-section="property_content"]:visible').first().click();
  await page.locator('[data-phw-property-tab="rooms"]').click();
  const room=dto.rooms[1];
  await page.locator(`[data-phw-room-edit="photos"][data-room-id="${room.id}"]`).click();
  const form=page.locator('[data-phw-room-form="photos"]');
  await expect(form).toBeVisible();
  const logo=form.locator('input[name="gallery"][value="/images/recovered-logo.webp"]');
  const wrong=form.locator('input[name="gallery"][value="/images/discard-me.webp"]');
  await logo.check();await wrong.check();
  // Playwright's has locator is relative to each card, not to the outer form.
  const wrongCard=form.locator('[data-phw-photo-card]').filter({has:page.locator('input[name="gallery"][value="/images/discard-me.webp"]')});
  await expect(wrongCard).toHaveCount(1);
  await wrongCard.locator('[data-phw-remove-photo]').click();
  await expect(wrong).toHaveCount(0);
  await page.locator(`[data-phw-room-edit="photos"][data-room-id="${room.id}"]`).click();
  await expect(form).toBeVisible();
  await expect(wrong).toHaveCount(0);
  await expect(logo).toBeChecked();
  await form.locator('input[name="reason"]').fill('Add recovered logo');
  await form.getByRole('button',{name:'Review',exact:true}).click();
  const dialog=page.locator('#partnerHotelWorkspaceReview');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button',{name:'Send to Admin for approval'}).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('#partnerHotelWorkspaceView')).toContainText('Pending Admin review');
  const state=await page.evaluate((id:string)=>{const w=window as any;return {calls:w.__calls492,live:w.__dto492.rooms.find((r:any)=>r.id===id).gallery,proposal:w.__roomProposal41.gallery};},room.id);
  expect(state.calls.filter((n:string)=>n==='hotel_v2_partner_remove_room_photo_storage_stage41')).toHaveLength(1);
  expect(state.live).toEqual(room.gallery);
  expect(state.proposal).toEqual([...room.gallery,'/images/recovered-logo.webp']);
  expect(state.calls.filter((n:string)=>/partner_(?:preview|apply)_/.test(n))).toEqual(['hotel_v2_partner_preview_room_photos_stage41','hotel_v2_partner_apply_room_photos_stage41']);
});

test('Stage41 durable removal reconciles the replacement editor while RPC is pending', async ({page}) => {
  await page.setViewportSize({width:1440,height:900});await setup(page,false,true);
  await page.locator('.phw-sidebar [data-phw-section="property_content"]:visible').first().click();
  await page.locator('[data-phw-property-tab="rooms"]').click();
  const room=dto.rooms[1];
  await page.locator(`[data-phw-room-edit="photos"][data-room-id="${room.id}"]`).click();
  const form=page.locator('[data-phw-room-form="photos"]');
  const wrong=form.locator('input[name="gallery"][value="/images/discard-me.webp"]');
  const logo=form.locator('input[name="gallery"][value="/images/recovered-logo.webp"]');
  await wrong.check();await logo.check();
  await page.evaluate(()=>{(window as any).__delayRemoval41=true;});
  await form.locator('[data-phw-photo-card]').filter({has:page.locator('input[name="gallery"][value="/images/discard-me.webp"]')}).locator('[data-phw-remove-photo]').click();
  await expect.poll(()=>page.evaluate(()=>typeof (window as any).__finishRemoval41)).toBe('function');
  await page.locator('.phw-sidebar [data-phw-section="overview"]:visible').first().click();
  await page.locator('.phw-sidebar [data-phw-section="property_content"]:visible').first().click();
  await page.locator('[data-phw-property-tab="rooms"]').click();
  await expect(wrong).toBeVisible();
  await page.evaluate(()=>{(window as any).__finishRemoval41();});
  await expect(wrong).toHaveCount(0);
  await expect(logo).toBeChecked();
  await page.locator(`[data-phw-room-edit="photos"][data-room-id="${room.id}"]`).click();
  await expect(form).toBeVisible();
  await expect(wrong).toHaveCount(0);
  await expect(logo).toBeChecked();
});
