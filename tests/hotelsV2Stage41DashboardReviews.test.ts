import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const read = (file: string) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');
const source = read('admin/hotels-v2-dashboard-reviews.js');

function dashboard(options: { rooms?: any[]; property?: any[]; failRooms?: boolean; loggedIn?: boolean; visible?: boolean } = {}) {
  const events: Record<string, () => any> = {};
  const nodes: Record<string, any> = {};
  const node = (): any => ({
    children: [] as any[], style: {}, hidden: true, textContent: '',
    classList: { contains: () => true },
    addEventListener(name: string, cb: () => any) { events[name] = cb; },
    append(...children: any[]) { this.children.push(...children); },
    replaceChildren() { this.children = []; },
  });
  for (const id of ['viewDashboard','hotelDashboardReviews','hotelDashboardReviewsList','hotelDashboardReviewsStatus','hotelDashboardReviewsRefresh']) nodes[id] = node();
  let user: any = options.loggedIn === false ? null : { id: 'test-admin' };
  let calls = 0;
  const window = {
    document: { readyState: 'complete', visibilityState: options.visible === false ? 'hidden' : 'visible', getElementById: (id: string) => nodes[id], createElement: node, addEventListener: (n: string, cb: () => any) => { events[n] = cb; } },
    getSupabase: () => ({ auth: { getSession: async () => ({ data: { session: user ? { user } : null } }) } }),
    HotelsV2WorkspaceRepository: {
      getRoomPhotoProposals: async () => { calls++; if (options.failRooms) throw new Error('test failure'); return options.rooms || []; },
      getPartnerPropertyProposals: async () => { calls++; return { proposals: options.property || [] }; },
    },
    addEventListener: (n: string, cb: () => any) => { events[n] = cb; },
    setInterval: (cb: () => any) => { events.tick = cb; },
  };
  vm.runInNewContext(source, { window });
  return { nodes, events, calls: () => calls, logout: () => { user = null; } };
}
async function settle() { for (let i=0; i<15; i++) await Promise.resolve(); }

test('hotel review inbox lists pending proposals and renders user text as text', async () => {
  const h = dashboard({ rooms: [{room_name:{en:'Upper Floor'},reason:'<test>'}], property: [{status:'pending_admin_review'}] });
  await settle();
  expect(h.nodes.hotelDashboardReviewsStatus.textContent).toBe('2 pending hotel changes');
  const rows = h.nodes.hotelDashboardReviewsList.children;
  expect(rows).toHaveLength(2);
  expect(rows[0].children[0].children[1].textContent).toBe('<test>');
  expect(rows[0].children[1].href).toContain('hotel_review=9b6d99a0-923a-4fbc-be54-c066e856e6ca#hotels');
  h.logout();
  await h.events.tick();
  expect(h.nodes.hotelDashboardReviews.hidden).toBe(true);
  expect(h.nodes.hotelDashboardReviewsList.children).toHaveLength(0);
});

test('failed hotel read is not presented as an authoritative zero', async () => {
  const h = dashboard({failRooms:true});
  await settle();
  expect(h.nodes.hotelDashboardReviewsStatus.textContent).toContain('could not be loaded');
});

test('hotel review inbox does not fetch with no session or hidden document', async () => {
  const a = dashboard({loggedIn:false}), b = dashboard({visible:false});
  await settle();
  expect(a.calls()).toBe(0);
  expect(b.calls()).toBe(0);
});

test('double click while room photo preview is in flight does not create another plan', async () => {
  const ui = read('js/hotels-v2-partner-workspace.js');
  const start = ui.indexOf('  let roomPhotoReviewInFlight = false;');
  const end = ui.indexOf('  function commercialColumns', start);
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  let calls = 0, opens = 0, resolve: (value: any) => void = () => {};
  const state = {generation:1,pending:null};
  const review = vm.runInNewContext(ui.slice(start,end)+'\nreview;', {
    state, Core:{PUBLISHED_ARCHITECTURE_TARGET:'pilot'},
    Repository:{previewContentPlan:()=>{calls++;return new Promise(r=>{resolve=r;});}},
    setStatus:()=>{},text:(x: string)=>x,openReview:()=>{opens++;},directExternalCalendarEnabled:()=>false
  });
  const button = {disabled:false}, draft = {hotel_id:'pilot',intent:{entity:'room_photos'}};
  const pending = review('content',draft,button);
  await review('content',draft,button);
  expect(calls).toBe(1);
  expect(button.disabled).toBe(true);
  resolve({changed:true});
  await pending;
  expect(opens).toBe(1);
  expect(button.disabled).toBe(false);
});
