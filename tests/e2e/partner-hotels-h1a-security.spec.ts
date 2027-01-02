import { readFileSync } from 'node:fs';
import { expect, test } from './fixtures';
import { enableSupabaseStub, waitForSupabaseStub } from './utils/supabase';

const PARTNER_A_ID = '40000000-0000-4000-8000-000000000001';
const PARTNER_A_USER_ID = '30000000-0000-4000-8000-000000000001';
const PARTNER_B_ID = '40000000-0000-4000-8000-000000000002';
const HOTEL_A_ID = '50000000-0000-4000-8000-000000000001';
const HOTEL_B_ID = '50000000-0000-4000-8000-000000000002';
const BOOKING_A_ID = '60000000-0000-4000-8000-000000000001';
const BOOKING_B_ID = '60000000-0000-4000-8000-000000000002';
const FULFILLMENT_A_ID = '70000000-0000-4000-8000-000000000001';

function seedHotelsH1aPartnerPortal() {
  return () => {
    const PARTNER_A_USER_ID = '30000000-0000-4000-8000-000000000001';
    const PARTNER_B_ID = '40000000-0000-4000-8000-000000000002';
    const HOTEL_A_ID = '50000000-0000-4000-8000-000000000001';
    const HOTEL_B_ID = '50000000-0000-4000-8000-000000000002';
    const BOOKING_A_ID = '60000000-0000-4000-8000-000000000001';
    const BOOKING_B_ID = '60000000-0000-4000-8000-000000000002';
    const FULFILLMENT_A_ID = '70000000-0000-4000-8000-000000000001';

    (window as any).__supabaseStub = {
      ...(window as any).__supabaseStub,
      onReady: (stub: any) => {
        const assigned = (window as any).__assignedWorkspace;
        const PARTNER_A_ID = assigned?.partner.id || '40000000-0000-4000-8000-000000000001';
        stub.clearPersistence?.();
        stub.reset?.();

        (window as any).__rawHotelBookingSelectCount = 0;
        stub.selectErrorsByTable = new Proxy({}, {
          get(_target, property) {
            if (property === 'partners' && (window as any).__embeddedPartner) {
              (window as any).__separatePartnerReads = ((window as any).__separatePartnerReads || 0) + 1;
            }
            if (String(property) === 'hotel_bookings') {
              (window as any).__rawHotelBookingSelectCount += 1;
              return { message: 'raw_hotel_bookings_access_forbidden_in_h1a_fixture' };
            }
            return undefined;
          },
        });

        const user = stub.seedUser({
          email: 'hotel-a.partner@example.test',
          password: 'partner-password',
          profile: {
            id: PARTNER_A_USER_ID,
            email: 'hotel-a.partner@example.test',
            username: 'hotela',
            name: 'Hotel Partner A',
          },
        });

        stub.seedTable('profiles', [{
          id: user.id,
          email: user.email,
          username: 'hotela',
          name: 'Hotel Partner A',
          is_admin: false,
        }]);
        stub.seedTable('partners', [
          {
            id: PARTNER_A_ID,
            name: 'Synthetic Hotel Partner A',
            slug: 'synthetic-hotel-a',
            status: 'active',
            can_manage_hotels: true,
          },
          {
            id: PARTNER_B_ID,
            name: 'Synthetic Hotel Partner B',
            slug: 'synthetic-hotel-b',
            status: 'active',
            can_manage_hotels: true,
          },
        ]);
        const multi = (window as any).__multiplePartnerAccounts;
        if (multi) localStorage.setItem('ce_partner_selected_v1', multi);
        stub.seedTable('partner_users', [...(multi ? [{
          id: '41000000-0000-4000-8000-000000000002',
          partner_id: PARTNER_B_ID,
          user_id: user.id,
          role: 'owner',
          created_at: '2026-07-11T08:00:00.000Z',
        }] : []), {
          id: '41000000-0000-4000-8000-000000000001',
          partner_id: PARTNER_A_ID,
          partner: (window as any).__embeddedPartner,
          user_id: user.id,
          role: 'owner',
          created_at: '2026-08-11T08:00:00.000Z',
        }]);

        stub.seedTable('hotels', [
          {
            id: HOTEL_A_ID,
            slug: 'synthetic-boutique-a',
            title: { en: 'Synthetic Boutique Hotel' },
            city: 'Ayia Napa',
            cover_image_url: '/images/hotels/synthetic-a.webp',
            photos: [],
            room_types: [{
              id: 'room-a',
              name: { en: 'Sea View' },
              inventory_units: 2,
              rate_plans: [{ id: 'rate-a', name: { en: 'Flexible' } }],
            }],
            address_line: 'Synthetic address',
            country: 'Cyprus',
          },
          {
            id: HOTEL_B_ID,
            slug: 'synthetic-boutique-b',
            title: { en: 'Other Partner Hotel' },
            city: 'Paphos',
            photos: [],
            room_types: [],
          },
        ]);

        // Deliberately seed raw PII. The Partner Portal must never select this
        // table; the Proxy above turns any attempted select into a counted error.
        stub.seedTable('hotel_bookings', [
          {
            id: BOOKING_A_ID,
            hotel_id: HOTEL_A_ID,
            status: 'pending',
            customer_name: 'RAW HOTEL PII MUST NOT RENDER',
            customer_email: 'raw-hotel-pii-never-read@example.test',
            customer_phone: '+35799009999',
            booking_details: { private_note: 'RAW PRIVATE HOTEL NOTE' },
          },
          {
            id: BOOKING_B_ID,
            hotel_id: HOTEL_B_ID,
            status: 'pending',
            customer_name: 'OTHER PARTNER RAW PII',
          },
        ]);

        const pendingFulfillment = (
          id: string,
          partnerId: string,
          bookingId: string,
          hotelId: string,
          summary: string,
        ) => ({
          id,
          partner_id: partnerId,
          resource_type: 'hotels',
          booking_id: bookingId,
          resource_id: hotelId,
          status: 'pending_acceptance',
          reference: `HOTEL-${bookingId.slice(0, 8)}`,
          summary,
          start_date: '2026-09-01',
          end_date: '2026-09-04',
          total_price: 420,
          currency: 'EUR',
          details: { operational_fixture: true },
          accepted_at: null,
          rejected_at: null,
          contact_revealed_at: null,
          created_at: '2026-08-11T08:00:01.000Z',
        });

        stub.seedTable('partner_service_fulfillments', [
          pendingFulfillment(
            FULFILLMENT_A_ID,
            PARTNER_A_ID,
            BOOKING_A_ID,
            HOTEL_A_ID,
            'Synthetic Boutique Hotel',
          ),
          pendingFulfillment(
            '70000000-0000-4000-8000-000000000002',
            PARTNER_B_ID,
            BOOKING_B_ID,
            HOTEL_B_ID,
            'Other Partner Hotel',
          ),
        ]);

        stub.seedTable('shop_order_fulfillments', []);
        stub.seedTable('service_deposit_requests', []);
        stub.seedTable('partner_resources', [{
          id: 'partner-hotel-a-resource',
          partner_id: PARTNER_A_ID,
          resource_type: 'hotels',
          resource_id: HOTEL_A_ID,
          is_active: true,
        }]);
        stub.seedTable('partner_resource_assignments', []);
        stub.seedTable('partner_availability_blocks', []);

        const operationalRows = [
          {
            __partner_id: PARTNER_A_ID,
            fulfillment_id: FULFILLMENT_A_ID,
            booking_id: BOOKING_A_ID,
            hotel_id: HOTEL_A_ID,
            arrival_date: '2026-09-01',
            departure_date: '2026-09-04',
            nights: 3,
            num_adults: 2,
            num_children: 1,
            total_price: 420,
            base_price: 400,
            final_price: 420,
            extras_price: 20,
            selected_extras: [{ code: 'breakfast' }],
            room_type_id: 'room-a',
            room_type_name: { en: 'Sea View' },
            rate_plan_id: 'rate-a',
            rate_plan_name: { en: 'Flexible' },
            cancellation_policy_type: 'flexible',
            room_inventory_units: 2,
            status: 'pending',
            currency: 'EUR',
          },
          {
            __partner_id: PARTNER_B_ID,
            fulfillment_id: '70000000-0000-4000-8000-000000000002',
            booking_id: BOOKING_B_ID,
            hotel_id: HOTEL_B_ID,
            arrival_date: '2026-09-01',
            departure_date: '2026-09-04',
            nights: 3,
            num_adults: 1,
            num_children: 0,
            total_price: 999,
            base_price: 999,
            final_price: 999,
            extras_price: 0,
            selected_extras: [],
            room_type_id: 'room-b',
            room_type_name: { en: 'Other Partner Room' },
            rate_plan_id: 'rate-b',
            rate_plan_name: { en: 'Other Partner Rate' },
            cancellation_policy_type: 'strict',
            room_inventory_units: 1,
            status: 'pending',
            currency: 'EUR',
          },
        ];

        stub.setRpcHandler(
          'partner_get_hotel_booking_operational_context',
          (params: any) => {
            const bookingIds = Array.isArray(params?.p_booking_ids) ? params.p_booking_ids : [];
            const hotelIds = Array.isArray(params?.p_hotel_ids) ? params.p_hotel_ids : [];
            const rows = operationalRows
              .filter((row) => row.__partner_id === params?.p_partner_id)
              .filter((row) => !bookingIds.length || bookingIds.includes(row.booking_id))
              .filter((row) => !hotelIds.length || hotelIds.includes(row.hotel_id))
              .map(({ __partner_id: _partnerId, ...row }) => row);
            return { data: rows, error: null };
          },
        );
        if (assigned) {
          stub.setRpcHandler('hotel_v2_partner_get_workspace_114493', (params:any) => {
            if (params.p_partner_id !== assigned.partner.id || params.p_hotel_id !== assigned.hotel_id
              || params.p_from !== assigned.availability.from || params.p_to !== assigned.availability.to) {
              return {data:null,error:{message:'Unexpected scope'}};
            }
            return {data:assigned,error:null};
          });
          stub.setRpcHandler('ce_hotel_approval', () => ({data:{
            hotel_id:assigned.hotel_id,partner_id:assigned.partner.id,assignment_id:assigned.assignment.id,
            permission_version:assigned.assignment.permission_version,approval_required:true,
          }, error:null}));
        }
        stub.setRpcHandler('hotel_v2_partner_get_workspace', () => ({
          data: null, error: { code: '42501', message: 'Fixture access denied' }
        }));
        stub.setRpcHandler('hotel_v2_partner_list_assigned_properties', () => {
          throw new Error('historical_catalog_sensitive_read_must_not_run');
        });
        stub.setRpcHandler('hotel_v2_partner_list_assigned_properties_114491', (params: any) => {
          if (params?.p_partner_id !== PARTNER_A_ID) {
            return { data: null, error: { code: '42501', message: 'partner_scope_denied' } };
          }
          const capabilities = {
            edit_property_content: false,
            edit_property_photos: false,
            edit_room_content: false,
            edit_room_photos: false,
            create_rooms: false,
            edit_room_structure: false,
            manage_prices: false,
            manage_availability: false,
            process_bookings: false,
            request_booking_changes: false,
            view_payment_status: true,
            initiate_stripe_onboarding: false,
          };
          return {
            data: {
              contract_version: 'hotels_v2_h3_2a_partner_permissions_v1',
              partner: { id: PARTNER_A_ID, role: 'owner' },
              foundation_only: true,
              workspace_available: false,
              properties: [{
                assignment_id: assigned?.assignment.id || '80000000-0000-4000-8000-000000000001',
                hotel_id: assigned?.hotel_id || HOTEL_A_ID,
                slug: 'synthetic-boutique-a',
                name_i18n: { pl: 'Syntetyczny hotel butikowy', en: 'Synthetic Boutique Hotel', he: 'מלון בוטיק לדוגמה' },
                city: 'Ayia Napa',
                cover_image_url: '/images/hotels/synthetic-a.webp',
                foundation_status: 'foundation_only',
                workspace_available: false,
                permission: assigned
                  ? {exists:true,version:assigned.assignment.permission_version,has_mutation_capability:true,capabilities:assigned.assignment.capabilities}
                  : { exists: true, version: 1, has_mutation_capability: false, capabilities },
              }],
            },
            error: null,
          };
        });

        stub.setSession({
          id: user.id,
          email: user.email,
          user_metadata: { name: 'Hotel Partner A' },
        });
        if (stub.state?.currentSession) {
          stub.state.currentSession.access_token = 'hotel-a-partner-token';
          stub.state.currentSession.refresh_token = 'hotel-a-partner-refresh-token';
        }
      },
    };
  };
}

test.describe('Hotels H1A Partner Portal security and manual fulfillment', () => {
  test('shows only exact-partner pending Hotel context via the non-PII RPC and keeps actions manual', async ({ page }) => {
    await page.addInitScript(seedHotelsH1aPartnerPortal());
    await enableSupabaseStub(page);
    await page.goto('/partners/', { waitUntil: 'domcontentloaded' });
    await waitForSupabaseStub(page);

    // One scoped assignment goes straight to its workspace. A denial must leave a route back.
    const desk = page.locator('#partnerHotelWorkspaceView');
    await expect(desk.locator('[role="alert"]')).toBeVisible();
    await expect(desk).not.toContainText('Other Partner Hotel');
    await expect(desk.locator('[data-phw-panel]')).toHaveCount(0);
    const opened = await page.evaluate(() => (window as any).__supabaseStub.getRpcCalls()
      .filter((call: any) => call.name === 'hotel_v2_partner_get_workspace'));
    expect(opened).toEqual([expect.objectContaining({params:expect.objectContaining({
      p_partner_id:PARTNER_A_ID,p_hotel_id:HOTEL_A_ID
    })})]);
    await desk.locator('[data-phw-close]').click();
    await expect(page.locator('#partnerPortalApp:not([hidden])')).toBeVisible();
    await expect(page.locator('#partnerPortalStatus')).toHaveText('Loaded 1 fulfillments.');
    await expect(page.locator('#fulfillmentsHint')).toContainText('1 fulfillment(s) awaiting acceptance');

    const row = page.locator(`#fulfillmentsTableBody tr[data-fulfillment-id="${FULFILLMENT_A_ID}"]`);
    await expect(row).toBeVisible();
    await expect(row).toContainText('Synthetic Boutique Hotel');
    await expect(row).toContainText('420.00 EUR');
    await expect(row.locator('button[data-action="accept"]')).toBeVisible();
    await expect(row.locator('button[data-action="reject"]')).toBeVisible();
    await expect(page.locator('#fulfillmentsTableBody')).not.toContainText('Other Partner Hotel');
    await expect(page.locator('#fulfillmentsTableBody')).not.toContainText('999.00 EUR');

    await expect(page.locator('#partnerAssignedHotelsCard')).toBeHidden();
    await expect(desk).toBeHidden();
    const assignedHotelAudit = await page.evaluate(() => (window as any).__supabaseStub.getRpcCalls()
      .filter((call: any) => call.name === 'hotel_v2_partner_list_assigned_properties_114491'));
    expect(assignedHotelAudit).toEqual([
      expect.objectContaining({ params: { p_partner_id: PARTNER_A_ID } }),
    ]);
    expect(await page.evaluate(() => (window as any).__supabaseStub.getRpcCalls()
      .filter((call: any) => call.name === 'hotel_v2_partner_list_assigned_properties'))).toEqual([]);

    await row.locator('button[data-partner-details-open]').click();
    const details = page.locator('#partnerDetailsModal.is-open');
    await expect(details).toBeVisible();
    await expect(page.locator('#partnerDetailsBody')).toContainText('Hotel request snapshot');
    await expect(page.locator('#partnerDetailsBody')).toContainText('2 adult(s) + 1 child(ren)');
    await expect(page.locator('#partnerDetailsBody')).toContainText('Sea View');
    await expect(page.locator('#partnerDetailsBody')).toContainText('Flexible');
    await expect(page.locator('#partnerDetailsBody')).toContainText('Configured units');
    await expect(page.locator('#partnerDetailsBody')).toContainText('2');
    await expect(page.locator('#partnerDetailsBody')).not.toContainText('RAW HOTEL PII MUST NOT RENDER');
    await expect(page.locator('#partnerDetailsBody')).not.toContainText('raw-hotel-pii-never-read@example.test');
    await expect(page.locator('#partnerDetailsBody')).not.toContainText('+35799009999');
    await expect(page.locator('#partnerDetailsBody')).not.toContainText('RAW PRIVATE HOTEL NOTE');
    await page.locator('[data-partner-details-close]').first().click();
    await expect(details).toBeHidden();

    const initialAudit = await page.evaluate(() => ({
      rawSelects: (window as any).__rawHotelBookingSelectCount,
      rpcCalls: (window as any).__supabaseStub.getRpcCalls()
        .filter((call: any) => call.name === 'partner_get_hotel_booking_operational_context'),
      mutations: (window as any).__supabaseStub.getMutationCalls(),
    }));

    expect(initialAudit.rawSelects).toBe(0);
    expect(initialAudit.mutations.filter((call: any) => call.table === 'hotel_bookings')).toHaveLength(0);
    expect(initialAudit.rpcCalls.length).toBeGreaterThanOrEqual(2);
    expect(initialAudit.rpcCalls.every((call: any) => call.params?.p_partner_id === PARTNER_A_ID)).toBe(true);
    expect(initialAudit.rpcCalls.some((call: any) => call.params?.p_booking_ids?.includes(BOOKING_A_ID))).toBe(true);
    expect(initialAudit.rpcCalls.some((call: any) => call.params?.p_hotel_ids?.includes(HOTEL_A_ID))).toBe(true);
    expect(initialAudit.rpcCalls.some((call: any) => call.params?.p_booking_ids?.includes(BOOKING_B_ID))).toBe(false);
    expect(JSON.stringify(initialAudit.rpcCalls)).not.toMatch(/customer_name|customer_email|customer_phone|private_note/i);

    await page.evaluate(() => {
      const client = (window as any).getSupabase();
      (window as any).__partnerFulfillmentActionCalls = [];
      client.functions = {
        invoke: async (name: string, options: any) => {
          (window as any).__partnerFulfillmentActionCalls.push({ name, body: options?.body || null });
          return { data: { ok: true }, error: null };
        },
      };
    });

    page.once('dialog', async (dialog) => dialog.accept());
    await row.locator('button[data-action="accept"]').click();
    await expect.poll(
      async () => page.evaluate(() => (window as any).__partnerFulfillmentActionCalls.length),
    ).toBe(1);

    const rejectDialogs: string[] = [];
    page.on('dialog', async (dialog) => {
      rejectDialogs.push(dialog.type());
      await dialog.accept(dialog.type() === 'prompt' ? 'No rooms available' : undefined);
    });
    await row.locator('button[data-action="reject"]').click();
    await expect.poll(
      async () => page.evaluate(() => (window as any).__partnerFulfillmentActionCalls.length),
    ).toBe(2);

    const result = await page.evaluate(({ bookingId, fulfillmentId }) => ({
      calls: (window as any).__partnerFulfillmentActionCalls,
      booking: (window as any).__supabaseStub.getTableRows('hotel_bookings')
        .find((item: any) => item.id === bookingId),
      fulfillment: (window as any).__supabaseStub.getTableRows('partner_service_fulfillments')
        .find((item: any) => item.id === fulfillmentId),
      rawSelects: (window as any).__rawHotelBookingSelectCount,
    }), { bookingId: BOOKING_A_ID, fulfillmentId: FULFILLMENT_A_ID });

    expect(result.calls).toEqual([
      expect.objectContaining({
        name: 'partner-fulfillment-action',
        body: expect.objectContaining({ fulfillment_id: FULFILLMENT_A_ID, action: 'accept' }),
      }),
      expect.objectContaining({
        name: 'partner-fulfillment-action',
        body: expect.objectContaining({ fulfillment_id: FULFILLMENT_A_ID, action: 'reject' }),
      }),
    ]);
    expect(rejectDialogs).toEqual(['prompt', 'confirm']);
    expect(result.booking).toEqual(expect.objectContaining({ status: 'pending' }));
    expect(result.fulfillment).toEqual(expect.objectContaining({
      partner_id: PARTNER_A_ID,
      status: 'pending_acceptance',
      accepted_at: null,
      rejected_at: null,
    }));
    expect(result.rawSelects).toBe(0);
  });
});

test('Hotels handles a cancelled lookup and lets a multi-property partner choose an exact assignment', async ({page})=>{
  await page.addInitScript(seedHotelsH1aPartnerPortal());
  await enableSupabaseStub(page);
  await page.goto('/partners/?lang=en&view=orders', {waitUntil:'domcontentloaded'});
  await waitForSupabaseStub(page);
  await expect(page.locator('#partnerNavHotels')).toBeVisible();
  await page.evaluate(()=>{
    const w=window as any, stub=w.__supabaseStub;
    const name='hotel_v2_partner_list_assigned_properties_114491';
    const original=stub.rpcHandlers[name];
    let count=0;
    stub.setRpcHandler(name,async (args:any)=>{
      const result=original(args);
      if (++count===1) {
        await new Promise(resolve=>{w.__resumeDiscovery=resolve;});
        return result;
      }
      result.data.properties.push({...result.data.properties[0],name_i18n:{en:'Second',pl:'Drugi',he:'שני'},
        assignment_id:'80000000-0000-4000-8000-000000000003',hotel_id:'50000000-0000-4000-8000-000000000003'});
      return result;
    });
  });
  const desk=page.locator('#partnerHotelWorkspaceView');
  await page.locator('#partnerNavHotels').click();
  await expect(desk.locator('[aria-busy=true]')).toBeVisible();
  await desk.locator('[data-phw-close]').click();
  await page.evaluate(()=>(window as any).__resumeDiscovery());
  await expect(desk).toBeHidden();
  await expect(page.locator('#partnerAssignedHotelsCard')).toBeHidden();
  await page.locator('#partnerNavHotels').click();
  const chooser=page.locator('#partnerAssignedHotelsCard');
  await expect(chooser).toBeVisible();
  await expect(chooser.locator('[data-assigned-hotel-workspace]')).toHaveCount(2);
  await expect(chooser).toContainText('Synthetic Boutique Hotel');
  await expect(chooser).toContainText('Payments');
  await expect(chooser).not.toContainText('Other Partner Hotel');
  await expect(chooser.locator('[data-action="accept"],[data-action="reject"],[type="submit"]')).toHaveCount(0);
  await chooser.locator('[data-assigned-hotel-workspace]').last().click();
  await expect(desk.locator('[role=alert]')).toBeVisible();
  expect(await page.evaluate(()=>(window as any).__supabaseStub.getRpcCalls()
    .filter((c:any)=>c.name==='hotel_v2_partner_get_workspace').map((c:any)=>c.params.p_hotel_id)))
    .toEqual(['50000000-0000-4000-8000-000000000003']);
});

test('Hotel landing uses the previously selected membership and allows a return to the partner selector', async ({page})=>{
  await page.addInitScript(() => {
    (window as any).__multiplePartnerAccounts = '40000000-0000-4000-8000-000000000001';
  });
  await page.addInitScript(seedHotelsH1aPartnerPortal());
  await enableSupabaseStub(page);
  await page.goto('/partners/', {waitUntil:'domcontentloaded'});
  const desk=page.locator('#partnerHotelWorkspaceView');
  await expect(desk.locator('[role="alert"]')).toBeVisible();
  const lookups = () => page.evaluate(()=>(window as any).__supabaseStub.getRpcCalls()
    .filter((c:any)=>c.name==='hotel_v2_partner_list_assigned_properties_114491').map((c:any)=>c.params.p_partner_id));
  expect(await lookups()).toEqual([PARTNER_A_ID]);
  await desk.locator('[data-phw-close]').click();
  await expect(page.locator('#partnerSelect')).toHaveValue(PARTNER_A_ID);
  await expect(page.locator('#partnerSelect option')).toHaveCount(2);
  await expect(desk).toBeHidden();
});


test('mobile reload rechecks the linked membership without an extra partner lookup', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(id => {
    (window as any).__embeddedPartner = { id, name:'Synthetic Hotel Partner A', status:'active', can_manage_hotels:true };
  }, PARTNER_A_ID);
  await page.addInitScript(seedHotelsH1aPartnerPortal());
  await enableSupabaseStub(page);
  await page.goto('/partners/', {waitUntil:'domcontentloaded'});
  for (const reload of [false,true]) {
    if (reload) await page.reload({waitUntil:'domcontentloaded'});
    // The synthetic workspace denies access. A joined row does not grant access by itself.
    await expect(page.locator('#partnerHotelWorkspaceView [role="alert"]')).toBeVisible();
    const counts = await page.evaluate(() => ({
      separateReads:(window as any).__separatePartnerReads || 0,
      assigned:(window as any).__supabaseStub.getRpcCalls()
        .filter((c:any)=>c.name==='hotel_v2_partner_list_assigned_properties_114491').map((c:any)=>c.params.p_partner_id),
    }));
    expect(counts).toEqual({separateReads:0,assigned:[PARTNER_A_ID]});
  }
});

test.describe('Partner mobile workspace', () => {
  test.use({hasTouch:true,viewport:{width:390,height:844}});
  test('refresh opens the verified hotel and touch navigation mounts only the selected section', async ({page}) => {
    const workspace = JSON.parse(readFileSync('tests/integration/fixtures/hotels-v2-114492-synthetic-workspace.json','utf8'));
    let imageLoads = 0;
    await page.route('**/images/7a-*.webp', route => {
      imageLoads++;
      return route.fulfill({ contentType:'image/png', path:'assets/cyprus_logo-128.png' });
    });
    await page.clock.setFixedTime(new Date(workspace.availability.from + 'T12:00:00Z'));
    await page.addInitScript(w => {
      (window as any).__assignedWorkspace = w;
      (window as any).__embeddedPartner = {id:w.partner.id,name:'Hotel A',status:'active',can_manage_hotels:true};
    }, workspace);
    await page.addInitScript(seedHotelsH1aPartnerPortal());
    await enableSupabaseStub(page);
    await page.goto('/partners/', {waitUntil:'domcontentloaded'});
    const overview = page.locator('[data-phw-panel="overview"]');
    await expect(overview).toBeVisible();
    await page.reload({waitUntil:'domcontentloaded'});
    await expect(overview).toBeVisible();
    await expect(page.locator('[data-phw-panel]')).toHaveCount(1);
    const reads = await page.evaluate(() => (window as any).__supabaseStub.getRpcCalls().map((c:any)=>c.name));
    for (const name of ['hotel_v2_partner_list_assigned_properties_114491','hotel_v2_partner_get_workspace_114493','ce_hotel_approval']) {
      expect(reads.filter((n:string)=>n===name)).toHaveLength(1);
    }
    expect(imageLoads).toBe(0);
    await page.locator('.phw-mobile-nav [data-phw-section="property_content"]').tap();
    await page.locator('[data-phw-property-tab="photos"]').tap();
    await expect(page.locator('[data-phw-album="property"]')).toBeVisible();
    await expect.poll(() => imageLoads).toBeGreaterThan(0);
    await page.locator('.phw-mobile-nav [data-phw-section="overview"]').tap();
    await expect(overview).toBeVisible();
    await expect(page.locator('[data-phw-panel]')).toHaveCount(1);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  });
});
