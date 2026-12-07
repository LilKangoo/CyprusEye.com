/* Hotels-only Dashboard inbox. Existing Admin RPCs remain authoritative. */
(function hotelDashboardReviews(root) {
  'use strict';
  const hotelId = '9b6d99a0-923a-4fbc-be54-c066e856e6ca';
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  function reviewUrl(proposalId, kind) {
    const exact = uuid.test(proposalId || '') && ['room','property'].includes(kind);
    return '/admin/dashboard.html?hotel_review=' + hotelId
      + (exact ? '&hotel_proposal=' + proposalId + '&hotel_review_kind=' + kind : '') + '#hotels';
  }
  // Admin's navigation is a button-driven view switch, not a hash router.
  // Use that existing navigation; only the Hotels loader consumes our query.
  function activateReviewRoute() {
    if (!root.location?.search || typeof root.URLSearchParams !== 'function') return false;
    const params = new root.URLSearchParams(root.location.search);
    if (params.get('hotel_review') !== hotelId || root.location.hash !== '#hotels') return false;
    const view = byId('viewHotels');
    if (!view) return false;
    if (!view.classList.contains('active')) root.document.querySelector('.admin-nav-item[data-view="hotels"]')?.click();
    if (byId('hotelsTabHotels')?.hidden) root.document.querySelector('.hotels-tab-button[data-tab="hotels"]')?.click();
    const active = view.classList.contains('active') && !byId('hotelsTabHotels')?.hidden;
    if (active && typeof root.HotelsV2Workspace?.openReviewFromLocation === 'function') {
      // An already active Hotels view may not run the directory loader again.
      // Explicitly open the URL; the workspace deduplicates concurrent loaders.
      void root.HotelsV2Workspace.openReviewFromLocation().catch(error => console.error('Hotel review navigation failed', error));
    }
    return active;
  }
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
  function appendRow(list, heading, detail, proposalId, kind) {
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
    link.href = reviewUrl(proposalId, kind);
    link.textContent = 'Open review';
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
          || !root.history?.pushState || !root.location?.assign) return;
      event.preventDefault();
      root.history.pushState(null, '', link.href);
      if (!activateReviewRoute()) root.location.assign(link.href);
    });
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
        appendRow(list, '7 Kamares — ' + name + ' gallery', row.reason || 'Room photos awaiting approval', row.id, 'room');
      }
      for (const row of propertyRows) {
        appendRow(list, '7 Kamares — property change', 'Property information or photos awaiting approval', row.id, 'property');
      }
      // A cold email/push URL initially lands on Dashboard. Route only after
      // the session and at least one authorized Hotels read are verified.
      activateReviewRoute();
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
