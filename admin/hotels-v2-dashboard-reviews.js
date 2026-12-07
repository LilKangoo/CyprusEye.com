/* Hotels-only Dashboard inbox. Existing Admin RPCs remain authoritative. */
(function hotelDashboardReviews(root) {
  'use strict';
  const hotelId = '9b6d99a0-923a-4fbc-be54-c066e856e6ca';
  const reviewUrl = '/admin/dashboard.html?hotel_review=' + hotelId + '#hotels';
  let running = false, initialized = false;
  const byId = id => root.document.getElementById(id);
  const getClient = () => typeof root.getSupabase === 'function' ? root.getSupabase() : root.sb || root.__SB__;
  function isActive() {
    return root.document.visibilityState !== 'hidden' && byId('viewDashboard')?.classList.contains('active');
  }
  function clear(section, list, status) {
    section.hidden = true;
    list.replaceChildren();
    status.textContent = 'Checking hotel proposals…';
  }
  function appendRow(list, heading, detail) {
    const row = root.document.createElement('div');
    row.className = 'admin-stat-card';
    row.style.marginBottom = '8px';
    const content = root.document.createElement('div');
    content.className = 'stat-card-content';
    const title = root.document.createElement('strong');
    title.textContent = heading;
    const desc = root.document.createElement('p');
    desc.className = 'stat-card-label';
    desc.textContent = detail;
    const link = root.document.createElement('a');
    link.className = 'btn-secondary';
    link.href = reviewUrl;
    link.textContent = 'Open review';
    content.append(title, desc);
    row.append(content, link);
    list.append(row);
  }
  async function refresh() {
    const section = byId('hotelDashboardReviews'), list = byId('hotelDashboardReviewsList'), status = byId('hotelDashboardReviewsStatus');
    if (!section || !list || !status || running || !isActive()) return;
    const client = getClient(), repo = root.HotelsV2WorkspaceRepository;
    if (!client?.auth?.getSession || !repo) return;
    running = true;
    const button = byId('hotelDashboardReviewsRefresh');
    if (button) button.disabled = true;
    try {
      const session = (await client.auth.getSession())?.data?.session;
      if (!session?.user?.id) { clear(section, list, status); return; }
      const actor = session.user.id;
      const [rooms, property] = await Promise.allSettled([
        repo.getRoomPhotoProposals(hotelId),
        repo.getPartnerPropertyProposals(hotelId),
      ]);
      const current = (await client.auth.getSession())?.data?.session;
      if (current?.user?.id !== actor || !isActive()) { clear(section, list, status); return; }
      list.replaceChildren();
      const roomRows = rooms.status === 'fulfilled' ? rooms.value : [];
      const propertyRows = property.status === 'fulfilled' ? property.value.proposals.filter(p => p.status === 'pending_admin_review') : [];
      const incomplete = rooms.status !== 'fulfilled' || property.status !== 'fulfilled';
      section.hidden = false;
      if (rooms.status !== 'fulfilled' && property.status !== 'fulfilled') {
        status.textContent = 'Hotel proposals could not be loaded. Refresh to retry.';
        return;
      }
      const count = roomRows.length + propertyRows.length;
      status.textContent = count + (count === 1 ? ' pending hotel change' : ' pending hotel changes') + (incomplete ? ' — some proposals could not be loaded.' : '');
      for (const row of roomRows) {
        const name = row.room_name?.en || row.room_name?.pl || row.room_code || 'Room';
        appendRow(list, '7 Kamares — ' + name + ' gallery', row.reason || 'Room photos awaiting approval');
      }
      for (const row of propertyRows) {
        appendRow(list, '7 Kamares — property change', 'Property information or photos awaiting approval');
      }
    } catch (_) {
      list.replaceChildren();
      section.hidden = false;
      status.textContent = 'Hotel proposals could not be loaded. Refresh to retry.';
    } finally {
      running = false;
      if (button) button.disabled = false;
    }
  }
  function init() {
    if (initialized || !byId('hotelDashboardReviews')) return;
    initialized = true;
    byId('hotelDashboardReviewsRefresh')?.addEventListener('click', refresh);
    root.addEventListener('focus', refresh);
    root.addEventListener('hashchange', refresh);
    root.document.addEventListener('visibilitychange', refresh);
    root.document.addEventListener('ce-auth:state', refresh);
    const view = byId('viewDashboard');
    if (view && root.MutationObserver) new root.MutationObserver(refresh).observe(view, {attributes:true,attributeFilter:['class']});
    root.setInterval(refresh, 45000);
    refresh();
  }
  if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})(window);
