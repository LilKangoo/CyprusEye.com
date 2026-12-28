// Only the current authenticated session can request a code. Do not retain it in the catalogue.
let generation = 0;
let owner;
function clearCoupons() {
  generation++;
  document.querySelectorAll('.rec-map-modal-promo-code,.rec-card-promo-code').forEach(el => {
    el.textContent = '';
    if (el.classList.contains('rec-map-modal-promo-code')) {
      el.dataset.visible = 'false';
      el.style.display = 'none';
    } else el.dataset.promoVisible = 'false';
  });
}
document.addEventListener('ce-auth:state', e => {
  const id = (e.detail || window.CE_STATE)?.session?.user?.id;
  if (!id || id !== owner) clearCoupons();
  owner = id;
});
window.addEventListener('pagehide', clearCoupons);
window.addEventListener('storage', e => {
  if (!e.key || e.key === 'ce_auth_session_v1' || e.key.endsWith('-auth-token')) clearCoupons();
});
function observeAuth(sb) {
  if (observeAuth.bound) return;
  observeAuth.bound = true;
  sb.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT' || session?.user?.id !== owner) clearCoupons();
    owner = session?.user?.id;
  });
}
async function userId(sb) {
  const result = await sb.auth.getSession();
  return result.error ? null : result.data?.session?.user?.id;
}
export async function revealCoupon(sb, id, show, login) {
  try {
    observeAuth(sb);
    const user = await userId(sb);
    if (!user) { clearCoupons(); login(); return false; }
    owner = user;
    const token = generation;
    const { data, error } = await sb.rpc('reveal_recommendation_coupon', { p_id: id });
    if (user !== await userId(sb) || token !== generation) return false;
    if (error || !data) throw new Error('coupon_unavailable');
    return show(data);
  } catch {
    const message = {pl:'Nie udało się pobrać kuponu. Spróbuj ponownie.',he:'לא ניתן לקבל את הקופון. נסו שוב.'};
    window.showToast?.(message[document.documentElement.lang] || 'Could not load coupon. Try again.', 'error');
    return false;
  }
}

const pending = new Map();
export async function claimVisit(sb, id, expectedUser) {
  const user = await userId(sb);
  if (!user || (expectedUser && user !== expectedUser)) throw new Error('login_required');
  const key = user + ':' + id;
  if (pending.has(key)) return pending.get(key);
  const request = (async () => {
    const {coords} = await new Promise((resolve,reject) =>
      navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:true,maximumAge:10000,timeout:12000}));
    if (user !== await userId(sb)) throw new Error('session_changed');
    const {data,error} = await sb.rpc('claim_poi_visit', {
      p_poi_id:id, p_lat:coords.latitude, p_lng:coords.longitude
    });
    if (error) throw error;
    if (data?.user_id !== user || user !== await userId(sb)) throw new Error('session_changed');
    const state = window.CE_STATE;
    if (state?.session?.user?.id === user) {
      const {xp,level,visited_places} = data;
      state.profile = {...(state.profile || {}), id:user, xp, level, visited_places};
      window.updateHeaderStats?.({xp,level,badges:visited_places.length,name:state.profile.username || state.profile.name,avatar_url:state.profile.avatar_url});
    }
    return data;
  })();
  pending.set(key,request);
  try { return await request; } finally { pending.delete(key); }
}
