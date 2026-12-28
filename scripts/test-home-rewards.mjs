import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const js = await readFile(new URL('../js/home-rewards.js', import.meta.url));
const events = new EventTarget();
globalThis.document = Object.assign(events, {querySelectorAll: () => []});
globalThis.window = events;
const {claimVisit, revealCoupon} = await import('data:text/javascript;base64,' + js.toString('base64'));
function client(rpc) {
  return {rpc, auth: {onAuthStateChange() {}, async getSession() {
    return {data:{session:window.CE_STATE.session}};
  }}};
}
test('concurrent check-ins share one request and refresh XP', async () => {
  window.CE_STATE = {session:{user:{id:'qa'}}};
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{geolocation:{
    getCurrentPosition(resolve) {resolve({coords:{latitude:35,longitude:33}});}
  }}});
  let calls = 0;
  const sb = client(async (name,args) => {
    calls++;
    assert.equal(name,'claim_poi_visit');
    assert.deepEqual(args,{p_poi_id:'A',p_lat:35,p_lng:33});
    return {data:{user_id:'qa',xp:1050,level:2,visited_places:['A']}};
  });
  await Promise.all(Array.from({length:20},()=>claimVisit(sb,'A','qa')));
  assert.equal(calls,1);
  assert.equal(window.CE_STATE.profile.xp,1050);
  assert.equal(window.CE_STATE.profile.level,2);
  await assert.rejects(claimVisit(sb,'A','other'),/login_required/);
  assert.equal(calls,1);
});
test('a late coupon response cannot survive logout and guest requests stop locally', async () => {
  window.CE_STATE = {session:{user:{id:'qa'}}};
  let calls=0, shown=0, gated=0;
  const sb = client(async () => {
    calls++;
    window.CE_STATE.session=null;
    return {data:'fixture'};
  });
  const click=()=>revealCoupon(sb,'B',()=>shown++,()=>gated++);
  await click();
  await click();
  assert.deepEqual([calls,shown,gated],[1,0,1]);
});
