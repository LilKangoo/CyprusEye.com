import {getAllowedCarPlaceTypes} from './car-rental-flow.js';
import {bases, cityCode, localBase, planCars} from './plan-services.js?v=journey3';
import { present, overlayRoad } from '../assets/planner/ui.js?v=itemedit1';
import { showToast } from './toast.js';

let sb = typeof window !== 'undefined' && typeof window.getSupabase === 'function' ? window.getSupabase() : null;
const hotelPricingEngine = typeof window !== 'undefined' ? (window.CE_HOTEL_PRICING || null) : null;

function isPlannerHotelDisplayOnly(hotel) {
  return String(hotel?.id || '') === '9b6d99a0-923a-4fbc-be54-c066e856e6ca';
}

let catalogData = {
  trips: [],
  hotels: [],
  cars: [],
  pois: [],
  recommendations: [],
  recommendationCategories: [],
};

function isPlanMissingColumnError(error, columnName) {
  const code = String(error?.code || '').trim();
  const message = String(error?.message || error?.details || error?.hint || '').toLowerCase();
  const column = String(columnName || '').toLowerCase();
  return code === '42703'
    || code === 'PGRST204'
    || (column && message.includes(column) && (
      message.includes('does not exist')
      || message.includes('could not find')
      || message.includes('schema cache')
    ));
}

async function ensureSupabase({ timeoutMs = 5000, stepMs = 100 } = {}) {
  if (sb) return sb;
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (typeof window !== 'undefined' && typeof window.getSupabase === 'function') {
      sb = window.getSupabase();
      if (sb) return sb;
    }
    await new Promise((r) => setTimeout(r, stepMs));
  }
  return null;
}

async function ensureSupabaseSessionFromPersistedSnapshot({ timeoutMs = 5000, stepMs = 150 } = {}) {
  const client = sb || (typeof window !== 'undefined' && typeof window.getSupabase === 'function' ? window.getSupabase() : null);
  if (!client?.auth?.getSession || !client?.auth?.setSession) {
    return false;
  }

  try {
    const current = await client.auth.getSession();
    if (current?.data?.session) {
      return true;
    }
  } catch (_) {}

  const ceAuth = typeof window !== 'undefined' ? window.CE_AUTH : null;
  if (!ceAuth || typeof ceAuth.readPersistedSession !== 'function') {
    return false;
  }

  let snapshot = null;
  try {
    snapshot = ceAuth.readPersistedSession();
  } catch (_) {
    snapshot = null;
  }

  const snapSession = snapshot?.session;
  const access_token = typeof snapSession?.access_token === 'string' ? snapSession.access_token.trim() : '';
  const refresh_token = typeof snapSession?.refresh_token === 'string' ? snapSession.refresh_token.trim() : '';
  if (!access_token || !refresh_token) {
    return false;
  }

  try {
    await client.auth.setSession({ access_token, refresh_token });
  } catch (_) {
    return false;
  }

  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const { data } = await client.auth.getSession();
      if (data?.session) {
        return true;
      }
    } catch (_) {}
    await new Promise((r) => setTimeout(r, stepMs));
  }

  return false;
}

function getRecommendationLatLngForItem(it) {
  const d = it?.data && typeof it.data === 'object' ? it.data : null;
  const lat = d && d.lat != null ? Number(d.lat) : null;
  const lng = d && d.lng != null ? Number(d.lng) : null;
  if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };

  const sourceId = d && d.source_id != null ? String(d.source_id) : null;
  const refId = it?.ref_id != null ? String(it.ref_id) : null;
  const match = catalogData.recommendations.find((r) => String(r?.id) === String(refId || sourceId));
  const ml = match && match.latitude != null ? Number(match.latitude) : null;
  const mg = match && match.longitude != null ? Number(match.longitude) : null;
  if (Number.isFinite(ml) && Number.isFinite(mg)) return { lat: ml, lng: mg };
  return null;
}

// The western trailhead is not a car destination. Keep the original POI ID for check-ins.
const avakasParking = {lat:34.920534,lng:32.3377191}; // OSM parking aisle 639937821
const isAvakas = id => ['avakas-gorge-west-entrance','avakas-gorge'].includes(String(id));
function parkingPoi(p){
  if(!isAvakas(p?.id))return p;
  return {...p,...avakasParking,google_url:'https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=34.920534,32.3377191'};
}
function getMapLatLngForItem(it) {
  const type = String(it?.item_type || '').trim();
  if (type === 'recommendation') return getRecommendationLatLngForItem(it);
  return getPoiLatLngForItem(it);
}

function buildPlanExportModel() {
  const plan = currentPlan;
  if (!plan || !plan.id) return null;
  const days = Array.from(planDaysById.values())
    .slice()
    .sort((a, b) => Number(a?.day_index || 0) - Number(b?.day_index || 0));

  const formatTimeRangeLabel = (data) => {
    const d = data && typeof data === 'object' ? data : {};
    const start = String(d.start_time || '').trim();
    const end = String(d.end_time || '').trim();
    if (start && end) return `${start}–${end}`;
    if (start) return start;
    return '';
  };

  const labelForType = (type) => {
    if (type === 'trip') return t('plan.ui.itemType.trip', 'Trip');
    if (type === 'hotel') return t('plan.ui.itemType.hotel', 'Hotel');
    if (type === 'car') return t('plan.ui.itemType.car', 'Car');
    if (type === 'poi') return t('plan.ui.itemType.poi', 'Place to see');
    if (type === 'note') return t('plan.ui.itemType.note', 'Note');
    return t('plan.ui.itemType.item', 'Item');
  };

  const dayModels = days.map((d) => {
    const items = Array.isArray(dayItemsByDayId.get(d.id)) ? dayItemsByDayId.get(d.id) : [];
    const rows = (items || [])
      .filter(Boolean)
      .sort((a, b) => Number(a?.sort_order || 0) - Number(b?.sort_order || 0))
      .map((it) => {
        const data = it?.data && typeof it.data === 'object' ? it.data : {};
        const resolved = resolveItemDisplay(it);
        const title = String(resolved?.title || data?.name || it?.title || '').trim();
        const subtitle = String(resolved?.subtitle || '').trim();
        const description = String(resolved?.description || '').trim();
        const price = String(resolved?.price || '').trim();
        const url = String(resolved?.url || '').trim();
        const notes = String(data?.notes || it?.notes || '').trim();
        const timeLabel = formatTimeRangeLabel(data);
        return {
          type: labelForType(it?.item_type),
          rawType: String(it?.item_type || ''),
          title: title || labelForType(it?.item_type),
          timeLabel,
          subtitle,
          description,
          price,
          url,
          notes,
        };
      });
    return {
      dayIndex: Number(d?.day_index || 0) || 0,
      date: d?.date ? String(d.date) : '',
      city: d?.city ? String(d.city) : '',
      notes: d?.notes ? String(d.notes) : '',
      items: rows,
    };
  });

  const party = getPartyForPlan(plan);
  const people = Math.max(1, Number(plan?.people_count || (party.adults + party.children) || 1) || 1);

  return {
    plan: {
      id: String(plan.id),
      title: String(plan?.title || '').trim(),
      baseCity: String(plan?.base_city || '').trim(),
      startDate: String(plan?.start_date || '').trim(),
      endDate: String(plan?.end_date || '').trim(),
      includeNorth: !!plan?.include_north,
      people,
      adults: Math.max(0, Number(party.adults || 0) || 0),
      children: Math.max(0, Number(party.children || 0) || 0),
    },
    days: dayModels,
  };
}

function buildPlanPrintHtml(model) {
  const p = model?.plan || {};
  const title = p.title || t('plan.print.title', 'Trip plan');
  const subtitle = [p.baseCity ? `${t('plan.print.base', 'Base')}: ${p.baseCity}` : '', p.startDate ? `${p.startDate} → ${p.endDate || ''}`.trim() : '']
    .filter(Boolean)
    .join(' • ');

  const brandLogoUrl = 'https://cypruseye.com/assets/cyprus_logo-1000x1054.png';

  const daysHtml = (model?.days || [])
    .map((d) => {
      const head = `${escapeHtml(t('plan.print.day', 'Day'))} ${escapeHtml(String(d.dayIndex || ''))}${d.date ? ` · ${escapeHtml(d.date)}` : ''}${d.city ? ` · ${escapeHtml(d.city)}` : ''}`;
      const items = (d.items || [])
        .map((it) => {
          const meta = [it.timeLabel, it.type, it.subtitle, it.price].filter(Boolean).join(' • ');
          const link = it.url ? `<div class="meta"><a href="${escapeHtml(it.url)}" target="_blank" rel="noopener">${escapeHtml(it.url)}</a></div>` : '';
          const desc = it.description ? `<div class="meta">${escapeHtml(it.description)}</div>` : '';
          const notes = it.notes ? `<div class="meta">${escapeHtml(it.notes)}</div>` : '';
          return `<div class="row">
            <div class="name">${escapeHtml(it.title || '')}</div>
            ${meta ? `<div class="meta">${escapeHtml(meta)}</div>` : ''}
            ${desc}
            ${link}
            ${notes}
          </div>`;
        })
        .join('');

      const dayNotes = d.notes ? `<div class="day-notes">${escapeHtml(d.notes)}</div>` : '';
      return `<section class="day">
        <h2>${head}</h2>
        ${dayNotes}
        ${items || `<div class="empty">${escapeHtml(t('plan.print.noItems', 'No items.'))}</div>`}
      </section>`;
    })
    .join('');

  const partyLine = `${escapeHtml(t('plan.print.people', 'People'))}: ${escapeHtml(String(p.people || 1))}${Number(p.adults) || Number(p.children) ? ` (${escapeHtml(t('plan.print.adults', 'Adults'))} ${escapeHtml(String(p.adults))}, ${escapeHtml(t('plan.print.children', 'Children'))} ${escapeHtml(String(p.children))})` : ''}`;

  return `<!doctype html>
  <html>
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>${escapeHtml(title)}</title>
      <style>
        :root{--fg:#0f172a;--muted:#475569;--border:#e2e8f0;--bg:#ffffff;}
        *{box-sizing:border-box;}
        body{margin:0; font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial; color:var(--fg); background:var(--bg);}
        .wrap{max-width:920px; margin:0 auto; padding:28px;}
        header{display:flex; gap:12px; align-items:flex-start; justify-content:space-between; border-bottom:1px solid var(--border); padding-bottom:16px; margin-bottom:18px;}
        .hgroup h1{margin:0; font-size:22px; letter-spacing:-0.02em;}
        .hgroup .sub{margin-top:6px; color:var(--muted); font-size:12px;}
        .badge{display:inline-flex; align-items:center; gap:6px; font-size:12px; color:var(--muted);}
        .logo{height:34px; width:auto; display:block;}
        .day{border:1px solid var(--border); border-radius:14px; padding:14px 14px; margin:12px 0; break-inside:avoid;}
        .day h2{margin:0 0 10px; font-size:14px;}
        .day-notes{color:var(--muted); font-size:12px; margin-bottom:10px;}
        .row{padding:10px 10px; border:1px solid var(--border); border-radius:12px; margin:8px 0;}
        .name{font-weight:700; font-size:13px;}
        .meta{color:var(--muted); font-size:12px; margin-top:4px; word-break:break-word;}
        .empty{color:var(--muted); font-size:12px; padding:8px 0;}
        a{color:#2563eb; text-decoration:none;}
        @media print{
          .wrap{padding:0;}
          header{border:none; margin-bottom:12px; padding-bottom:0;}
          .day{page-break-inside:avoid;}
        }
      </style>
    </head>
    <body>
      <div class="wrap">
        <header>
          <div class="hgroup">
            <h1>${escapeHtml(title)}</h1>
            <div class="sub">${escapeHtml(subtitle)}</div>
            <div class="sub">${escapeHtml(partyLine)}</div>
          </div>
          <div style="display:grid; gap:8px; justify-items:end;">
            <img class="logo" src="${escapeHtml(brandLogoUrl)}" alt="CyprusEye" />
            <div class="badge">${escapeHtml(t('plan.print.generated', 'Generated'))}: ${escapeHtml(new Date().toISOString().slice(0, 10))}</div>
          </div>
        </header>
        ${daysHtml || ''}
      </div>
      <script>window.addEventListener('load', () => { setTimeout(() => { try { window.print(); } catch(e){} }, 120); });</script>
    </body>
  </html>`;
}

function downloadPlanPdf() {
  const model = buildPlanExportModel();
  if (!model) {
    showToast(t('plan.ui.toast.selectPlanFirst', 'Select a plan first.'), 'info');
    return;
  }
  const html = buildPlanPrintHtml(model);
  const w = window.open('', '_blank');
  if (!w) {
    showToast(t('plan.ui.toast.popupBlocked', 'Popup blocked. Allow popups to download PDF.'), 'error');
    return;
  }
  w.document.open();
  w.document.write(html);
  w.document.close();
}

async function emailPlanToUser() {
  if (!sb || !currentPlan?.id) {
    showToast(t('plan.ui.toast.selectPlanFirst', 'Select a plan first.'), 'info');
    return;
  }

  await waitForAuthReadySafe();
  try {
    const btn = el('planEmailBtn');
    if (btn instanceof HTMLButtonElement) {
      btn.disabled = true;
      btn.textContent = t('plan.ui.email.sending', translated('Wysyłanie…','Sending…','שולח…'));
    }
    const { data, error } = await sb.functions.invoke('send-plan-email', {
      body: { plan_id: String(currentPlan.id), lang: currentLang() },
    });
    if (error) throw error;
    if (data?.simulated) {
      showToast(t('plan.ui.toast.emailSimulated', 'Email simulated (SMTP not configured).'), 'info');
    } else {
      showToast(t('plan.ui.toast.emailSent', 'Plan emailed to your address.'), 'success');
    }
  } catch (e) {
    console.error('Failed to send plan email', e);
    const msg = String(e?.message || '').toLowerCase();
    if (msg.includes('failed to fetch') || msg.includes('cors') || msg.includes('functions')) {
      showToast(t('plan.ui.toast.emailFunctionUnavailable', 'Email function is not available (Edge Function not deployed or blocked).'), 'error');
    } else {
      showToast(e?.message || t('plan.ui.toast.emailFailed', 'Failed to send email.'), 'error');
    }
  } finally {
    const btn = el('planEmailBtn');
    if (btn instanceof HTMLButtonElement) {
      btn.disabled = false;
      btn.textContent = t('plan.actions.email', 'Email plan');
    }
  }
}

async function waitForSupabaseUser({ timeoutMs = 15000, stepMs = 250 } = {}) {
  const start = Date.now();

  try {
    await waitForAuthReadySafe({ timeoutMs: Math.min(7000, timeoutMs) });
  } catch (_) {}

  while (Date.now() - start < timeoutMs) {
    try {
      const stateUser = window?.CE_STATE?.session?.user || null;
      if (stateUser) return stateUser;
    } catch (_) {}

    try {
      if (sb?.auth?.getSession) {
        const { data, error } = await sb.auth.getSession();
        if (!error && data?.session?.user) return data.session.user;
      }
    } catch (_) {}

    await new Promise((r) => setTimeout(r, stepMs));
  }

  return null;
}

async function waitForAuthReadySafe({ timeoutMs = 4500 } = {}) {
  try {
    const fn = typeof window !== 'undefined' ? window.waitForAuthReady : null;
    if (typeof fn !== 'function') return null;

    const timeout = new Promise((resolve) => {
      window.setTimeout(() => resolve(null), timeoutMs);
    });
    return await Promise.race([Promise.resolve(fn()), timeout]);
  } catch (_) {
    return null;
  }
}

function formHasCars(fd) {
  const has = String(fd.get('has_cars') || '').trim();
  return !!has;
}

const el = (id) => document.getElementById(id);

const planListEl = () => el('planList');
const createStatusEl = () => el('planCreateStatus');

const emptyStateEl = () => el('planEmptyState');
const sidebarDetailsEl = () => el('planSidebarDetails');
const detailsWrapEl = () => el('planDetails');
const daysEl = () => el('planDays');
const catalogEl = () => el('planCatalog');
const costSummaryEl = () => el('planCostSummary');
const requestBookingBtnEl = () => el('planRequestBookingBtn');
const requestBookingStatusEl = () => el('planRequestBookingStatus');

const saveStatusEl = () => el('planSaveStatus');

let currentPlan = null;
let dayItemsByDayId = new Map();
let planDaysById = new Map();
let catalogActiveTab = 'trips';
let catalogSearch = '';
let recommendationsCategoryFilter = '';
let catalogSavedOnly = false;
let recommendationsDiscountOnly = false;
let catalogLoadedForPlanId = null;
let catalogLangWired = false;
let lastNonSavedCatalogTab = 'trips';

let lastSelectedDayIdForCatalog = '';

let hotelAmenitiesMap = {};
let hotelAmenitiesLoaded = false;

let savedCatalogUidCache = 'anon';

function setSavedCatalogUidCache(uid) {
  const next = String(uid || '').trim() || 'anon';
  savedCatalogUidCache = next;
}

function savedCatalogStorageKeyForUid(uid) {
  const id = String(uid || '').trim() || 'anon';
  return `ce_plan_catalog_saved_v1_${id}`;
}

function savedCatalogStorageKey() {
  return savedCatalogStorageKeyForUid(savedCatalogUidCache);
}

function getSavedCatalogAuthedUserId() {
  return savedCatalogUidCache && savedCatalogUidCache !== 'anon' ? savedCatalogUidCache : '';
}

function loadSavedCatalogMapForUid(uid) {
  try {
    const raw = localStorage.getItem(savedCatalogStorageKeyForUid(uid));
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed;
  } catch (_) {
    return {};
  }
}

function loadSavedCatalogMap() {
  return loadSavedCatalogMapForUid(savedCatalogUidCache);
}

function saveSavedCatalogMapForUid(uid, map) {
  try {
    localStorage.setItem(savedCatalogStorageKeyForUid(uid), JSON.stringify(map || {}));
  } catch (_) {}
}

function saveSavedCatalogMap(map) {
  saveSavedCatalogMapForUid(savedCatalogUidCache, map);
}

function normalizeSavedCatalogMap(map) {
  const src = map && typeof map === 'object' ? map : {};
  const out = {};
  ['trip', 'hotel', 'car', 'poi', 'recommendation'].forEach((k) => {
    const arr = Array.isArray(src[k]) ? src[k] : [];
    const uniq = [];
    const seen = new Set();
    arr.forEach((v) => {
      const s = String(v || '').trim();
      if (!s || seen.has(s)) return;
      seen.add(s);
      uniq.push(s);
    });
    out[k] = uniq;
  });
  return out;
}

async function loadSavedCatalogMapRemote(userId) {
  if (!sb) return {};
  const uid = String(userId || '').trim();
  if (!uid) return {};
  try {
    const { data, error } = await sb
      .from('user_saved_catalog_items')
      .select('item_type, ref_id')
      .eq('user_id', uid);
    if (error) throw error;
    const m = { trip: [], hotel: [], car: [], poi: [], recommendation: [] };
    (Array.isArray(data) ? data : []).forEach((r) => {
      const t = String(r?.item_type || '').trim();
      const id = String(r?.ref_id || '').trim();
      if (!t || !id) return;
      if (!Array.isArray(m[t])) return;
      m[t].push(id);
    });
    return normalizeSavedCatalogMap(m);
  } catch (e) {
    console.warn('Failed to load saved catalog items', e);
    return {};
  }
}

async function persistSavedCatalogItemRemote({ userId, itemType, refId, saved }) {
  if (!sb) return true;
  const uid = String(userId || '').trim();
  const type = String(itemType || '').trim();
  const id = String(refId || '').trim();
  if (!uid || !type || !id) return true;
  try {
    if (saved) {
      const { error } = await sb
        .from('user_saved_catalog_items')
        .upsert({ user_id: uid, item_type: type, ref_id: id }, { onConflict: 'user_id,item_type,ref_id' });
      if (error) throw error;
      return true;
    }

    const { error } = await sb
      .from('user_saved_catalog_items')
      .delete()
      .eq('user_id', uid)
      .eq('item_type', type)
      .eq('ref_id', id);
    if (error) throw error;
    return true;
  } catch (e) {
    console.warn('Failed to persist saved catalog item', e);
    return false;
  }
}

async function syncSavedCatalogWithRemoteForUser(userId) {
  const uid = String(userId || '').trim();
  if (!uid) return;
  setSavedCatalogUidCache(uid);

  const localUser = normalizeSavedCatalogMap(loadSavedCatalogMapForUid(uid));
  const localAnon = normalizeSavedCatalogMap(loadSavedCatalogMapForUid('anon'));
  const remote = normalizeSavedCatalogMap(await loadSavedCatalogMapRemote(uid));

  const merged = { trip: [], hotel: [], car: [], poi: [], recommendation: [] };
  const unionInto = (t, arr) => {
    const set = new Set(merged[t]);
    (Array.isArray(arr) ? arr : []).forEach((v) => {
      const s = String(v || '').trim();
      if (!s || set.has(s)) return;
      set.add(s);
      merged[t].push(s);
    });
  };

  ['trip', 'hotel', 'car', 'poi', 'recommendation'].forEach((t) => {
    unionInto(t, remote[t]);
    unionInto(t, localUser[t]);
    unionInto(t, localAnon[t]);
  });

  const remoteSet = new Set();
  ['trip', 'hotel', 'car', 'poi', 'recommendation'].forEach((t) => {
    (Array.isArray(remote[t]) ? remote[t] : []).forEach((id) => {
      remoteSet.add(`${t}:${String(id || '').trim()}`);
    });
  });

  const toInsert = [];
  ['trip', 'hotel', 'car', 'poi', 'recommendation'].forEach((t) => {
    (Array.isArray(merged[t]) ? merged[t] : []).forEach((id) => {
      const key = `${t}:${String(id || '').trim()}`;
      if (!key || remoteSet.has(key)) return;
      toInsert.push({ user_id: uid, item_type: t, ref_id: String(id) });
    });
  });

  if (toInsert.length) {
    try {
      const { error } = await sb
        .from('user_saved_catalog_items')
        .upsert(toInsert, { onConflict: 'user_id,item_type,ref_id' });
      if (error) throw error;
    } catch (e) {
      console.warn('Failed to sync saved catalog items', e);
    }
  }

  saveSavedCatalogMapForUid(uid, merged);
  try {
    localStorage.removeItem(savedCatalogStorageKeyForUid('anon'));
  } catch (_) {}
}

function isCatalogItemSaved({ itemType, refId }) {
  const type = String(itemType || '').trim();
  const id = String(refId || '').trim();
  if (!type || !id) return false;
  const m = loadSavedCatalogMap();
  const arr = Array.isArray(m[type]) ? m[type] : [];
  return arr.includes(id);
}

function toggleCatalogItemSaved({ itemType, refId }) {
  const type = String(itemType || '').trim();
  const id = String(refId || '').trim();
  if (!type || !id) return false;
  const m = loadSavedCatalogMap();
  const arr = Array.isArray(m[type]) ? m[type].slice() : [];
  const idx = arr.indexOf(id);
  let nextSaved = false;
  if (idx >= 0) {
    arr.splice(idx, 1);
    nextSaved = false;
  } else {
    arr.push(id);
    nextSaved = true;
  }
  m[type] = arr;
  saveSavedCatalogMap(m);
  return nextSaved;
}

async function loadHotelAmenitiesForDisplay() {
  if (!sb || hotelAmenitiesLoaded) return;
  hotelAmenitiesLoaded = true;
  try {
    let { data, error } = await sb
      .from('hotel_amenities')
      .select('code, icon, name_en, name_pl, name_he, is_popular')
      .eq('is_active', true);
    if (error && isPlanMissingColumnError(error, 'name_he')) {
      ({ data, error } = await sb
        .from('hotel_amenities')
        .select('code, icon, name_en, name_pl, is_popular')
        .eq('is_active', true));
    }
    if (error) throw error;
    if (Array.isArray(data)) {
      const next = {};
      data.forEach((a) => {
        if (a && a.code) next[String(a.code)] = a;
      });
      hotelAmenitiesMap = next;
    }
  } catch (e) {
    console.warn('Failed to load hotel amenities', e);
  }
}

function renderHotelAmenitiesChips(hotel) {
  const amenities = Array.isArray(hotel?.amenities) ? hotel.amenities : [];
  if (!amenities.length) return '';
  const lang = currentLang();
  const items = amenities
    .map((code) => hotelAmenitiesMap[String(code)] || null)
    .filter(Boolean)
    .sort((a, b) => (b.is_popular ? 1 : 0) - (a.is_popular ? 1 : 0))
    .slice(0, 12);
  if (!items.length) return '';
  return `<div class="ce-hotel-amenities">${items
    .map((a) => {
      const name = pickLocalizedField(a, 'name', '');
      const label = `${a.icon || ''} ${name || ''}`.trim();
      return label ? `<span class="ce-detail-chip">${escapeHtml(label)}</span>` : '';
    })
    .filter(Boolean)
    .join('')}</div>`;
}

function sameLink(a,b){
  if(!a||!b)return false;
  try{
    const key=x=>{
      const u=new URL(x,location.origin);
      const q=u.searchParams.get('q')||u.searchParams.get('query');
      if(q&&/google\./.test(u.hostname)&&/^-?[\d.]+,\s*-?[\d.]+$/.test(q))return q.split(',').map(Number).join(',');
      return u.host.replace(/^www\./,'')+u.pathname.replace(/\/$/,'')+u.search+u.hash;
    };
    return key(a)===key(b);
  }catch{return a===b}
}
const orderingDays=new Set();
async function reorderTimeline(dayId,ids,moved){
  const plan=currentPlan?.id;
  if(!sb||!plan||orderingDays.has(dayId))return false;
  const old=dayItemsByDayId.get(dayId)||[];
  const byId=new Map(old.filter(x=>x.item_type!=='note').map(x=>[x.id,x]));
  if(ids.length!==byId.size||new Set(ids).size!==ids.length||ids.some(id=>!byId.has(id)))return false;
  const next=ids.map(id=>byId.get(id));
  const index=ids.indexOf(moved);
  orderingDays.add(dayId);
  try{
    async function write(row,order){
      if(row.sort_order===order)return;
      const {error,data}=await sb.from('user_plan_items').update({sort_order:order})
        .eq('id',row.id).eq('plan_day_id',dayId).eq('sort_order',row.sort_order).select('id').single();
      if(error||!data)throw error||Error('Order conflict');
      row.sort_order=order;
    }
    const before=index>0?Number(next[index-1].sort_order):0;
    const after=index+1<next.length?Number(next[index+1].sort_order):before+2048;
    if(index>=0&&after-before>1&&after<=2147483647){
      await write(next[index],Math.floor((before+after)/2));
    }else{
      for(const [j,row] of next.entries())await write(row,1000000+1024*j);
    }
    if(currentPlan?.id===plan){
      dayItemsByDayId.set(dayId,[...next,...old.filter(x=>x.item_type==='note')]);
      renderPlanDaysUi(plan,Array.from(planDaysById.values()));
    }
    return true;
  }catch(error){
    console.warn('Timeline reorder failed',error);
    showToast(translated('Nie zapisano kolejności. Sprawdź plan.','Could not save order. Check your plan.','שמירת הסדר נכשלה'),'error');
    if(currentPlan?.id===plan)await loadPlanDays(plan);
    return false;
  }finally{orderingDays.delete(dayId)}
}

async function editTimeline(dayId,id,kind,values){
  const plan=currentPlan?.id;
  if(!plan||!planDaysById.has(dayId)||orderingDays.has(dayId))return false;
  const item=dayItemsByDayId.get(dayId)?.find(x=>x.id===id);
  if(kind!=='day'&&!item)return false;
  orderingDays.add(dayId);
  try{
    let ok=false;
    if(kind==='day')ok=await updateDayField(dayId,{city:values.city.trim()||null,notes:values.notes.trim()||null});
    if(kind==='time'&&item.item_type==='poi')ok=await updatePlanItemData(id,{...item.data,start_time:values.start||null,end_time:values.end||null});
    if(kind==='remove'){
      const range=item.data?.range_id;
      const ids=range?[...dayItemsByDayId.values()].flat().filter(x=>x.item_type===item.item_type&&x.data?.range_id===range).map(x=>x.id):[id];
      const {error,data}=await sb.from('user_plan_items').delete().in('id',ids).in('plan_day_id',[...planDaysById.keys()]).select('id');
      ok=!error&&data?.length===ids.length;
    }
    if(ok&&currentPlan?.id===plan)await loadPlanDays(plan);
    return !!ok;
  }finally{orderingDays.delete(dayId)}
}
async function startEdit(dayId,id,target,editor,follow){
  const it=dayItemsByDayId.get(dayId)?.find(x=>x.id===id);
  if(!it||!currentPlan)return;
  const plan=currentPlan, days=[...planDaysById.values()], d=it.data||{}, o=d.options||{}, q=d.plan_quote||{};
  const type=it.item_type, car=type==='car',hotel=type==='hotel',trip=type==='trip',range=car||hotel;
  const tr=translated,esc=escapeHtml,src=resolveCatalogEntryForItem(it),party=getPartyForPlan(plan);
  const title='<b>'+tr('Edytuj','Edit','עריכה')+' · '+esc(resolveItemDisplay(it).title||d.text||'')+'</b>';
  const err=tr('Nie udało się zapisać. Odśwież plan i spróbuj ponownie.','Could not save. Reload the plan and retry.','לא ניתן לשמור. נסו לרענן.');
  let f,busy=false;
  async function commit(first,last,data,price,ref=it.ref_id){
    if(busy||!f.isConnected||currentPlan?.id!==plan.id)return;
    busy=true;f.inert=true;
    try{
      const {error}=await sb.rpc('planner_edit_item_v1',{p_item:id,p_day:first,p_last:last,p_data:data,p_price:price??null,p_ref:ref??null,p_previous:it.data??null});
      if(error)throw error;
      if(currentPlan?.id===plan.id){follow(first);await loadPlanDays(plan.id)}
    }catch(error){console.error(error);f.querySelector('[role=alert]').textContent=err}
    finally{busy=false;f.inert=false}
  }
  if(rideItem(it)){
    f=editor(target,title+'<div class="ridePlan"></div><button type="button" class="btn soft" data-a="closeInline">'+tr('Anuluj','Cancel','ביטול')+'</button>',null,id);
    try{
      const m=await import('./plan-transfer.js?v=itemedit1');
      await m.mount(f.querySelector('.ridePlan'),{tr,esc,days,selected:dayId,people:d.extras?.passengers,city:plan.base_city,lang:currentLang(),money:formatMoney,initial:it,
        save:async ([{dayId:first,routeId,...ride}])=>{
          if((dayItemsByDayId.get(first)||[]).some(x=>x.id!==id&&rideItem(x)&&x.ref_id===routeId&&x.data.travelTime===ride.travelTime)){
            f.querySelector('[role=alert]').textContent=tr('Ten przejazd jest już w planie','Ride already in plan','הנסיעה כבר בתוכנית');return;
          }
          await commit(first,first,{...d,...ride},ride.total,routeId);
        }});
    }catch(error){console.error(error);f.querySelector('[role=alert]').textContent=tr('Nie udało się wczytać tras','Unable to load routes','טעינת המסלולים נכשלה')}
    return;
  }
  const pair=(a,b)=>'<div class="times">'+a+b+'</div>';
  const label=(s,input)=>'<label>'+s+input+'</label>';
  const select=(k,s,opts)=>label(s,'<select required name="'+k+'">'+opts+'</select>');
  const day=(k,s,val)=>select(k,s,days.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===val?'selected':'')+'>'+esc(x.date)+'</option>').join(''));
  const field=(k,s,val,t='text',attrs='')=>label(s,'<input type="'+t+'" name="'+k+'" value="'+esc(String(val??''))+'" '+attrs+'>');
  const num=(k,s,val,min)=>field(k,s,o[k]??val,'number','required min="'+min+'" step="1"');
  const start=tr('Od','From','מ'),end=tr('Do','Until','עד');
  let html=title+(range?pair(day('first',start,d.range_start_day_id||dayId),day('last',end,d.range_end_day_id||dayId)):day('first',tr('Dzień','Day','יום'),dayId));
  if(car){
    const city=cityCode(q.city||d.pickup_city||src?.location||plan.base_city);
    html+=pair(field('start',tr('Godzina odbioru','Pickup time','שעת איסוף'),q.pickupTime||'10:00','time','required'),field('end',tr('Godzina zwrotu','Return time','שעת החזרה'),q.returnTime||'10:00','time','required'))+
      pair(select('pickup',tr('Odbiór','Pickup','איסוף'),placeOptions(city+':'+(q.pickupPlaceType||'hotel'))),select('drop',tr('Zwrot','Return','החזרה'),placeOptions(cityCode(q.returnCity||city)+':'+(q.returnPlaceType||'hotel'))))+
      pair(field('pickup_address',tr('Adres odbioru','Pickup address','כתובת איסוף'),o.pickup_address),field('return_address',tr('Adres zwrotu','Return address','כתובת החזרה'),o.return_address))+
      pair(num('num_passengers',tr('Pasażerowie','Passengers','נוסעים'),party.adults+party.children,1),num('child_seats',tr('Foteliki','Child seats','מושבים'),0,0))+
      '<label class="cover"><input type="checkbox" name="full_insurance" '+(q.fullInsurance?'checked':'')+'>'+tr('Pełne ubezpieczenie','Full insurance','ביטוח מלא')+'</label>';
  }else if(type!=='note'){
    html+=pair(field('start',hotel?tr('Przyjazd','Check-in','כניסה'):start,d.start_time,'time'),field('end',hotel?tr('Wyjazd','Check-out','יציאה'):end,d.end_time,'time'));
    if(trip||hotel)html+=pair(num('adults',tr('Dorośli','Adults','מבוגרים'),party.adults,1),num('children',tr('Dzieci','Children','ילדים'),party.children,0));
    if(trip&&src?.pricing_model==='per_hour')html+=num('hours',tr('Liczba godzin','Hours','שעות'),src.min_hours||1,src.min_hours||1);
    if(trip&&src?.pricing_model==='per_day')html+=num('days',tr('Liczba dni','Days','ימים'),1,1);
  }
  html+=label(tr('Uwagi','Notes','הערות'),'<textarea rows="2" name="notes" maxlength="2000" '+(type==='note'?'required':'')+'>'+esc(type==='note'?d.text||'':o.notes||'')+'</textarea>')+'<output aria-live="polite"></output>';
  f=editor(target,html,'item',id);
  const out=f.querySelector('output'),submit=f.querySelector('[type=submit]'),msg=f.querySelector('[role=alert]');
  const invalid=tr('Sprawdź daty, godziny i liczbę osób.','Check dates, times and guests.','בדקו תאריכים, שעות ומספר אנשים');
  const unavailable=tr('Brak wyceny dla tych ustawień.','No quote for these settings.','אין מחיר זמין');
  let rev=0,timer;
  async function refresh(save=false){
    const seq=++rev;
    clearTimeout(timer);
    submit.disabled=true;msg.textContent='';out.textContent='';
    if(!f.checkValidity())return;
    const v=Object.fromEntries(new FormData(f)),a=planDaysById.get(v.first),b=range?planDaysById.get(v.last):a;
    if(!a||!b||(range&&b.date<=a.date)||(!range&&v.end&&(!v.start||v.end<=v.start))||(+v.days>days.length-a.day_index+1)||(+v.child_seats>+v.num_passengers)){msg.textContent=invalid;return}
    const opts={...o,notes:v.notes.trim()};
    for(const k of ['adults','children','hours','days','num_passengers','child_seats'])if(k in v)opts[k]=+v[k];
    const data={...d,options:opts};
    if(type==='note')data.text=opts.notes;
    else if(!car){data.start_time=v.start||null;data.end_time=v.end||null}
    let price=it.estimated_price;
    try{
      if((trip||hotel)&&!src)throw Error('Missing catalog entry');
      if(car){
        const cfg=rentalParams(v.pickup,v.drop,v.start,v.end,!!v.full_insurance);
        Object.assign(opts,{pickup_address:v.pickup_address,return_address:v.return_address,full_insurance:cfg.fullInsurance});
        out.textContent=tr('Wycena…','Pricing…','מחשב מחיר…');
        const offers=await planCars(sb,cfg.city,a.date,b.date,opts.num_passengers,plan.include_north,currentLang(),catalogData.cars,cfg);
        if(seq!==rev||!f.isConnected)return;
        price=offers.find(x=>String(x.id)===String(it.ref_id))?.quote?.total;
        data.pickup_city=cfg.city;data.plan_quote={from:a.date,to:b.date,...cfg,total:price};
      }else if(trip)price=calcTripTotal(src,opts);
      else if(hotel){
        const n=b.day_index-a.day_index,g=opts.adults+opts.children;
        price=isPlannerHotelDisplayOnly(src)?null:(hotelPricingEngine?.calculateHotelPrice?hotelPricingEngine.calculateHotelPrice(src,g,n,{arrivalDate:a.date}):calculateHotelPrice(src,g,n))?.total;
      }
      if(hotel&&isPlannerHotelDisplayOnly(src))out.textContent=tr('Tylko informacyjnie','Information only','מידע בלבד');
      else if(car||trip||hotel){
        if(!Number.isFinite(Number(price))||!(price>0))throw Error('Quote unavailable');
        out.textContent=tr('Łącznie','Total','סה״כ')+' · '+formatMoney(price,it.currency||'EUR');
      }
      if(price>0&&(range||trip))data.price=formatMoney(price,it.currency||'EUR');
      if(save)await commit(a.id,b.id,data,price);
      submit.disabled=false;
    }catch(error){if(seq===rev){out.textContent='';msg.textContent=unavailable}}
  }
  f.oninput=e=>{
    if(trip&&src?.pricing_model==='per_hour'){
      const {start,end,hours}=f.elements;
      if(e.target===end&&end.value&&start.value&&end.value>start.value){
        hours.value=Math.max(Number(hours.min),Math.ceil((end.valueAsNumber-start.valueAsNumber)/3600000));
      }else if(e.target===start||e.target===hours){
        const finish=start.valueAsNumber+hours.valueAsNumber*3600000;
        if(finish>=0&&finish<86400000)end.valueAsNumber=finish;
        else end.value='';
      }
    }
    ++rev;clearTimeout(timer);submit.disabled=true;out.textContent='…';timer=setTimeout(()=>refresh(),car?200:0)};
  f.onsubmit=e=>{e.preventDefault();if(!busy)refresh(true)};
  refresh();
}

function entryDetails(dayId,id){
  const it=dayItemsByDayId.get(dayId)?.find(x=>x.id===id);
  if(!it)return null;
  const data=it.data||{},type=it.item_type,src=resolveCatalogEntryForItem(it)||{};
  const display=resolveItemDisplay(it);
  const fields=[];
  const add=(pl,en,he,value)=>{if(value)fields.push([translated(pl,en,he),value])};
  if(rideItem(it)){
    const e=data.extras||{};
    add('Pasażerowie','Passengers','נוסעים',e.passengers);
    add('Małe bagaże','Small bags','תיקים',e.bags);
    add('Duże bagaże','Large bags','מזוודות',e.oversizeBags);
    add('Foteliki','Child seats','מושבים',e.childSeats);
    add('Podstawki','Boosters','בוסטרים',e.boosterSeats);
    add('Oczekiwanie (min)','Waiting (min)','המתנה',e.waitingMinutes);
  }else if(type==='car'&&data.plan_quote){
    const c=data.plan_quote;
    const place=(city,k)=>[localBase(city,currentLang()),({hotel:translated('Hotel','Hotel','מלון'),airport:translated('Lotnisko','Airport','שדה תעופה'),address:translated('Adres','Address','כתובת')})[k]].filter(Boolean).join(' · ');
    add('Odbiór','Pickup','איסוף',[c.from,c.pickupTime,place(c.city,c.pickupPlaceType)].filter(Boolean).join(' · '));
    add('Zwrot','Return','החזרה',[c.to,c.returnTime,place(c.returnCity||c.city,c.returnPlaceType)].filter(Boolean).join(' · '));
  }else if(type==='hotel'&&data.range_id){
    add('Pobyt','Stay','שהייה',[getPlanDateByDayIndex(data.range_start_day_index),getPlanDateByDayIndex(data.range_end_day_index)].join(' – '));
  }
  const opts=data.options||{};
  add('Dorośli','Adults','מבוגרים',opts.adults);
  add('Dzieci','Children','ילדים',opts.children);
  add('Godziny','Hours','שעות',opts.hours);
  add('Dni','Days','ימים',opts.days);
  add('Pasażerowie','Passengers','נוסעים',opts.num_passengers);
  add('Foteliki','Child seats','מושבים',opts.child_seats);
  add('Adres odbioru','Pickup address','כתובת איסוף',opts.pickup_address);
  add('Adres zwrotu','Return address','כתובת החזרה',opts.return_address);
  if(data.plan_quote?.fullInsurance)add('Pełne ubezpieczenie','Full insurance','ביטוח מלא',translated('Tak','Yes','כן'));
  add('Uwagi','Notes','הערות',opts.notes);
  const url=display.url||'';
  const html=rideItem(it)?'':renderDetailsHtml(type,src,{...display,image:''},true);
  return {html,fields,range:!!data.range_id,poi:type==='poi',start:data.start_time,end:data.end_time,
    url:type!=='recommendation'&&/^(https?:\/\/|\/?[\w-]+\.html\b)/i.test(url)?url:'',
    promo:ensureLoggedInForPromo};
}
function drawTrip(){
  const copy=document.getElementById('planCopy');
  if(copy)copy.textContent='© '+new Date().getFullYear()+' CyprusEye.com • '+translated('Graj, zwiedzaj i planuj wakacje jednocześnie.','Play, explore and plan your holidays at the same time.','שחקו, טיילו ותכננו את החופשה שלכם.');
  const plan=currentPlan;
  const summary=plan?computePlanCostSummary():null;
  const days=Array.from(planDaysById.values()).map(day=>{
    const items=[],other=[];
    for(const it of dayItemsByDayId.get(day.id)||[]){
      const display=resolveItemDisplay(it);
      if(it.item_type==='note'){
        other.push({id:it.id,icon:'sticky-note',title:it.data?.text||display.title});
        continue;
      }
      if(!['poi','recommendation'].includes(it.item_type)){
        const data=it.data||{}, quote=data.plan_quote||{};
        const [kind,icon]=rideItem(it)?[translated('Transfer','Transfer','הסעה'),'bus']:({
          trip:[translated('Wycieczka','Trip','טיול'),'sailboat'],
          hotel:[translated('Nocleg','Stay','לינה'),'bed-double'],
          car:[translated('Wynajem auta','Car rental','השכרת רכב'),'car-front']
        })[it.item_type]||[translated('Usługa','Service','שירות'),'calendar-days'];
        const a=data.range_start_day_index,b=data.range_end_day_index;
        const period=a&&b&&a!==b?translated('Dni ','Days ','ימים ')+a+'–'+b:'';
        const clock=rideItem(it)?data.travelTime:it.item_type==='car'?
          [day.day_index===a&&quote.pickupTime,day.day_index===b&&quote.returnTime].filter(Boolean).join(' – '):formatPoiTimeLabel(it);
        items.push({id:it.id,service:true,icon,title:display.title||data.title||kind,image:display.image||data.image,
          kind,time:[kind,clock].filter(Boolean).join(' · '),sub:[period,display.price].filter(Boolean).join(' · ')});
        continue;
      }
      const ll=getMapLatLngForItem(it);
      const time=formatPoiTimeLabel(it);
      const kind=it.item_type==='poi'?t('plan.ui.itemType.poi','Place'):t('plan.ui.catalog.recommendations','Recommended');
      items.push({id:it.id,parking:isAvakas(getItemSourceRef(it)),title:display.title,image:display.image,ll:ll?[ll.lat,ll.lng]:null,time,kind,sub:time?kind:''});
    }
    return {...day,items,other};
  });
  const loaded=!!plan&&catalogLoadedForPlanId===plan.id;
  const picks=loaded?[
    ...catalogData.trips.map(t=>({tab:'trips',id:t.id,title:getTripTitle(t),image:getServiceImageUrl('trip',t),icon:'⛵'})),
    ...catalogData.recommendations.map(r=>({tab:'recommendations',id:r.id,title:pickLocalizedField(r,'title',''),image:r.image_url,icon:'⭐'})),
    ...catalogData.pois.map(p=>{
      const tags=p.raw?.tags||p.tags;
      return {tab:'pois',id:p.id,title:getPoiTitle(p),image:getServiceImageUrl('poi',p),icon:p.category_icon,tags:tags?.length?tags.map(v=>localBase(v,currentLang())):['-']};
    })
  ]:[];
  present({startEdit,editEntry:editTimeline,entryDetails,reorder:reorderTimeline,days,plan,loaded,picks,total:summary?formatMoney(summary.total,summary.currency):'',party:plan?getPartyForPlan(plan):null,
    open(key,id,title){
      if(key==='overlay')return openDayMapOverlay(id,(dayItemsByDayId.get(id)||[]).filter(it=>['poi','recommendation'].includes(it.item_type)));
      lastSelectedDayIdForCatalog=id;
      chosenIdea=key==='idea'?title:null;
      recommendationsCategoryFilter='';recommendationsDiscountOnly=false;
      catalogSearch='';
      catalogSavedOnly=key==='saved';
      catalogActiveTab=catalogSavedOnly?'saved':chosenIdea?.tab||'trips';
      if(!catalogSavedOnly)lastNonSavedCatalogTab=catalogActiveTab;
      renderServiceCatalog();
    }
  });
}

function renderPlanDaysUi(planId, rows) {
  const container = daysEl();
  if (!container) return;

  const expandStorageKey = currentPlan?.id ? `cePlanExpand:${String(currentPlan.id)}` : '';
  const readExpandedState = () => {
    if (!expandStorageKey) return {};
    try {
      const raw = localStorage.getItem(expandStorageKey);
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) {
      return {};
    }
  };
  const writeExpandedState = (next) => {
    if (!expandStorageKey) return;
    try {
      localStorage.setItem(expandStorageKey, JSON.stringify(next && typeof next === 'object' ? next : {}));
    } catch (_) {
      // ignore
    }
  };
  const expandedState = readExpandedState();

  const isProbablyMapsUrl = (u) => {
    const s = String(u || '').toLowerCase();
    if (!s) return false;
    return s.includes('maps.google.') || s.includes('google.com/maps') || s.includes('maps.app.goo.gl') || s.includes('goo.gl/maps') || s.includes('openstreetmap.org');
  };
  const mapsUrlForItem = (it, src, resolved) => {
    const type = String(it?.item_type || '').trim();
    const s = src && typeof src === 'object' ? src : {};
    if (type === 'recommendation') {
      const lat = s?.latitude != null ? Number(s.latitude) : (s?.lat != null ? Number(s.lat) : null);
      const lng = s?.longitude != null ? Number(s.longitude) : (s?.lng != null ? Number(s.lng) : null);
      const fallback = Number.isFinite(lat) && Number.isFinite(lng) ? `https://www.google.com/maps?q=${lat},${lng}` : '';
      return String(s?.google_url || s?.google_maps_url || fallback || '').trim();
    }
    if (type === 'poi') {
      const d = it?.data && typeof it.data === 'object' ? it.data : {};
      if(isAvakas(getItemSourceRef(it)))return parkingPoi({id:getItemSourceRef(it)}).google_url;
      const lat = d?.lat != null ? Number(d.lat) : null;
      const lng = d?.lng != null ? Number(d.lng) : null;
      const fallback = Number.isFinite(lat) && Number.isFinite(lng) ? `https://www.google.com/maps?q=${lat},${lng}` : '';
      const u = String(resolved?.url || '').trim();
      return String(fallback || (isProbablyMapsUrl(u) ? u : '') || '').trim();
    }
    const u = String(resolved?.url || '').trim();
    return isProbablyMapsUrl(u) ? u : '';
  };
  const websiteUrlForItem = (it, src, resolved) => {
    const type = String(it?.item_type || '').trim();
    const s = src && typeof src === 'object' ? src : {};
    if (type === 'recommendation') {
      return String(s?.website_url || s?.url || '').trim();
    }
    const u = String(resolved?.url || '').trim();
    return isProbablyMapsUrl(u) ? '' : u;
  };
  const quickActionsHtml = (it, src, resolved) => {
    const mapsUrl = mapsUrlForItem(it, src, resolved);
    const web=websiteUrlForItem(it,src,resolved);const webUrl=sameLink(mapsUrl,web)?"":web;
    if (!mapsUrl && !webUrl) return '';
    return `
      <div class="ce-quick-actions" aria-label="${escapeHtml(t('plan.ui.common.actions', 'Actions'))}">
        ${mapsUrl ? `<a href="${escapeHtml(mapsUrl)}" target="_blank" rel="noopener" class="ce-qa" aria-label="${escapeHtml(t('plan.ui.recommendations.openMaps', 'Open in maps'))}">📍</a>` : ''}
        ${webUrl ? `<a href="${escapeHtml(webUrl)}" target="_blank" rel="noopener" class="ce-qa" aria-label="${escapeHtml(t('plan.ui.common.open', 'Open'))}">🔗</a>` : ''}
      </div>
    `;
  };

  const safeRows = Array.isArray(rows) ? rows : [];
  if (!safeRows.length) {
    container.innerHTML = `<div style="color:#64748b;">${escapeHtml(t('plan.ui.days.noDays', 'No days generated yet.'))}</div>`;
    return;
  }

  container.innerHTML = safeRows
    .map((d) => {
      const dayWord = t('plan.ui.common.day', 'Day');
      const label = d.date ? `${dayWord} ${d.day_index} · ${d.date}` : `${dayWord} ${d.day_index}`;
      const city = (d.city || '').trim();
      const notes = (d.notes || '').trim();
      const items = Array.isArray(dayItemsByDayId.get(d.id)) ? dayItemsByDayId.get(d.id) : [];
      const noteItems = items.filter((it) => it && it.item_type === 'note');
      const serviceItems = items.filter((it) => it && it.item_type && it.item_type !== 'note');
      const poiItems = serviceItems.filter((it) => it && it.item_type === 'poi');
      const mapItems = serviceItems.filter((it) => it && (it.item_type === 'poi' || it.item_type === 'recommendation'));
      const nonPoiServiceItems = serviceItems.filter((it) => it && it.item_type && it.item_type !== 'poi');
      const servicesHtml = serviceItems.length
        ? `
          <div style="border-top: 1px solid #e2e8f0; padding-top:0.5rem;">
            <div style="font-size:12px; color:#64748b; margin-bottom:0.25rem;">${escapeHtml(t('plan.ui.days.services', 'Services'))}</div>
            <div class="ce-day-dnd-list" data-day-dnd-list="services" data-day-id="${escapeHtml(String(d.id || ''))}" style="display:grid; gap:0.5rem;">
              ${nonPoiServiceItems
                .map((it) => {
                  const typeLabel = rideItem(it)?translated('Transfer','Transfer','הסעה'):getServiceTypeLabel(it.item_type);
                  const resolved = resolveItemDisplay(it);
                  const title = String(resolved?.title || '');
                  const subtitle = String(resolved?.subtitle || '');
                  const description = String(resolved?.description || '');
                  const url = String(resolved?.url || '');
                  const price = String(resolved?.price || '');
                  const image = String(resolved?.image || '');
                  const src = resolveCatalogEntryForItem(it);
                  const panelId = `ceDayDetail_${String(it.id || '').replace(/[^a-zA-Z0-9_-]/g, '')}`;
                  const isPanelOpen = !!expandedState[panelId];
                  const rangeStart = it?.data && typeof it.data === 'object' ? Number(it.data.range_start_day_index || 0) : 0;
                  const rangeEnd = it?.data && typeof it.data === 'object' ? Number(it.data.range_end_day_index || 0) : 0;
                  const rangeId = it?.data && typeof it.data === 'object' ? String(it.data.range_id || '') : '';
                  const rangeBadge = rangeId && rangeStart > 0 && rangeEnd > 0 ? ` (${escapeHtml(t('plan.print.day', 'Day'))} ${rangeStart}–${escapeHtml(t('plan.print.day', 'Day'))} ${rangeEnd})` : '';
                  const imgUrls = src ? getServiceImageUrls(it.item_type, src) : (image ? [image] : []);
                  const imgUrlsAttr = imgUrls.length ? escapeHtml(encodeURIComponent(JSON.stringify(imgUrls))) : '';
                  const thumb = image
                    ? `<button type="button" class="ce-day-thumb" data-ce-lightbox-urls="${imgUrlsAttr}" data-ce-lightbox-index="0" aria-label="${escapeHtml(t('plan.ui.common.open', 'Open'))}">
                         <img src="${escapeHtml(image)}" alt="" loading="lazy" style="width:64px; height:48px; object-fit:cover; border-radius:8px; border:1px solid #e2e8f0;" />
                       </button>`
                    : '';
                  const preview = (it.item_type === 'hotel' || it.item_type === 'trip' || it.item_type === 'recommendation') ? '' : (description ? `<div style=\"color:#475569; font-size:12px;\">${escapeHtml(description)}</div>` : '');
                  const more = src ? renderExpandablePanel({ panelId, type: it.item_type, src, resolved, open: isPanelOpen }) : '';
                  const qa = quickActionsHtml(it, src, resolved);

                  const primaryCity = rideItem(it) ? '' : String(subtitle || '').split('•')[0].trim();
                  const metaLeft = [typeLabel, primaryCity].filter(Boolean).join(' • ');
                  return `
                    <div class="ce-day-item-row" data-dnd-item-id="${escapeHtml(String(it.id || ''))}" data-dnd-day-id="${escapeHtml(String(d.id || ''))}" data-dnd-kind="services" style="display:flex; gap:0.5rem; align-items:flex-start; justify-content:space-between;">
                      ${thumb ? `<div class="ce-day-item-thumb" style="flex:0 0 auto;">${thumb}</div>` : ''}
                      <div class="ce-day-item-main" style="flex:1 1 auto; min-width:0;">
                        <div class="ce-day-item-meta">
                          <div class="ce-day-item-meta__left">${escapeHtml(metaLeft)}</div>
                          ${price ? `<div class=\"ce-day-item-meta__right\">${escapeHtml(price)}</div>` : ''}
                        </div>
                        <div class="ce-day-item-title">${escapeHtml(title)}${rangeBadge}</div>
                        ${subtitle ? `<div class=\"ce-day-item-sub\">${escapeHtml(subtitle)}</div>` : ''}
                        ${preview}
                        ${more}
                      </div>
                      <div class="ce-day-item-actions" style="display:flex; gap:0.5rem; flex-wrap:wrap; justify-content:flex-end;">
                        <button type="button" class="btn btn-sm" data-order-move="up" aria-label="${escapeHtml(t('plan.ui.common.moveUp', 'Move up'))}">↑</button>
                        <button type="button" class="btn btn-sm" data-order-move="down" aria-label="${escapeHtml(t('plan.ui.common.moveDown', 'Move down'))}">↓</button>
                        ${qa}
                        <button type="button" class="btn btn-sm" data-day-item-delete="${it.id}" data-range-id="${escapeHtml(rangeId)}" aria-label="${escapeHtml(t('plan.ui.common.delete', 'Delete'))}">✕</button>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>
        `
        : '';

      const poiHtml = poiItems.length
        ? (() => {
          const sorted = [...poiItems];
          return `
            <div style="border-top: 1px solid #e2e8f0; padding-top:0.5rem;">
              <div style="font-size:12px; color:#64748b; margin-bottom:0.25rem;">${escapeHtml(t('plan.ui.days.placesSchedule', 'Places (schedule)'))}</div>
              <div class="ce-day-dnd-list" data-day-dnd-list="pois" data-day-id="${escapeHtml(String(d.id || ''))}" style="display:grid; gap:0.5rem;">
                ${sorted
                  .map((it) => {
                    const resolved = resolveItemDisplay(it);
                    const title = String(resolved?.title || '');
                    const description = String(resolved?.description || '');
                    const url = String(resolved?.url || '');
                    const image = String(resolved?.image || '');
                    const src = resolveCatalogEntryForItem(it);
                    const timeLabel = formatPoiTimeLabel(it);
                    const imgUrls = src ? getServiceImageUrls('poi', src) : (image ? [image] : []);
                    const imgUrlsAttr = imgUrls.length ? escapeHtml(encodeURIComponent(JSON.stringify(imgUrls))) : '';
                    const thumb = image
                      ? `<button type="button" class="ce-day-thumb" data-ce-lightbox-urls="${imgUrlsAttr}" data-ce-lightbox-index="0" aria-label="${escapeHtml(t('plan.ui.common.open', 'Open'))}">
                           <img src="${escapeHtml(image)}" alt="" loading="lazy" style="width:64px; height:48px; object-fit:cover; border-radius:8px; border:1px solid #e2e8f0;" />
                         </button>`
                      : '';
                    const startV = it?.data && typeof it.data === 'object' ? String(it.data.start_time || '') : '';
                    const endV = it?.data && typeof it.data === 'object' ? String(it.data.end_time || '') : '';
                    const preview = description ? `<div style=\"color:#475569; font-size:12px; margin-top:0.25rem;\">${escapeHtml(description)}</div>` : '';
                    const more = src ? renderDetailsHtml('poi',src,{...resolved,description:'',image},true) : '';
                    const qa = quickActionsHtml(it, src, resolved);
                    return `
                      <div class="ce-day-item-row ce-day-item-row--poi" data-dnd-item-id="${escapeHtml(String(it.id || ''))}" data-dnd-day-id="${escapeHtml(String(d.id || ''))}" data-dnd-kind="pois" style="display:flex; gap:0.5rem; align-items:flex-start; justify-content:space-between;">
                        ${thumb ? `<div class="ce-day-item-thumb" style="flex:0 0 auto;">${thumb}</div>` : ''}
                        <div class="ce-day-item-main" style="flex:1 1 auto; min-width:0;">
                          <div style="display:flex; gap:0.5rem; align-items:baseline; flex-wrap:wrap;">
                            <div style="color:#0f172a; font-weight:600;">${placeIcon(src)}${escapeHtml(title || t('plan.ui.days.placeFallback', 'Place'))}</div>
                            ${timeLabel ? `<div style=\"color:#64748b; font-size:12px;\">${escapeHtml(timeLabel)}</div>` : ''}
                          </div>
                          ${preview}
                          ${more}
                          <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-top:0.25rem;">
                            <label style="display:flex; gap:0.25rem; align-items:center; font-size:12px; color:#0f172a;">
                              ${escapeHtml(t('plan.ui.days.start', 'Start'))}
                              <input type="time" value="${escapeHtml(startV)}" data-poi-time-start="${it.id}" style="max-width:120px;" />
                            </label>
                            <label style="display:flex; gap:0.25rem; align-items:center; font-size:12px; color:#0f172a;">
                              ${escapeHtml(t('plan.ui.days.end', 'End'))}
                              <input type="time" value="${escapeHtml(endV)}" data-poi-time-end="${it.id}" style="max-width:120px;" />
                            </label>
                            <button type="button" class="btn btn-sm" data-poi-time-save="${it.id}">${escapeHtml(t('plan.ui.days.saveTime', 'Save time'))}</button>
                          </div>
                        </div>
                        <div class="ce-day-item-actions" style="display:flex; gap:0.5rem; flex-wrap:wrap; justify-content:flex-end;">
                          <button type="button" class="btn btn-sm" data-order-move="up" aria-label="${escapeHtml(t('plan.ui.common.moveUp', 'Move up'))}">↑</button>
                          <button type="button" class="btn btn-sm" data-order-move="down" aria-label="${escapeHtml(t('plan.ui.common.moveDown', 'Move down'))}">↓</button>
                          ${qa}
                          <button type="button" class="btn btn-sm" data-day-item-delete="${it.id}" aria-label="${escapeHtml(t('plan.ui.common.delete', 'Delete'))}">✕</button>
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </div>
          `;
        })()
        : '';

      const itemsHtml = noteItems.length
        ? `
          <div class="ce-day-dnd-list" data-day-dnd-list="notes" data-day-id="${escapeHtml(String(d.id || ''))}" style="margin-top:0.5rem; display:grid; gap:0.5rem;">
            ${noteItems
              .map((it) => {
                const text = it?.data && typeof it.data === 'object' ? String(it.data.text || '').trim() : '';
                return `
                  <div class="ce-day-item-row ce-day-item-row--note" data-dnd-item-id="${escapeHtml(String(it.id || ''))}" data-dnd-day-id="${escapeHtml(String(d.id || ''))}" data-dnd-kind="notes" style="display:flex; gap:0.5rem; align-items:flex-start;">
                    <div style="display:flex; flex-direction:column; gap:0.25rem;">
                      <button type="button" class="btn btn-sm" data-order-move="up" aria-label="${escapeHtml(t('plan.ui.common.moveUp', 'Move up'))}">↑</button>
                      <button type="button" class="btn btn-sm" data-order-move="down" aria-label="${escapeHtml(t('plan.ui.common.moveDown', 'Move down'))}">↓</button>
                    </div>
                    <div style="flex:1 1 auto; color:#475569;">${escapeHtml(text)}</div>
                    <button type="button" class="btn btn-sm" data-day-item-delete="${it.id}" aria-label="${escapeHtml(t('plan.ui.common.delete', 'Delete'))}">✕</button>
                  </div>
                `;
              })
              .join('')}
          </div>
        `
        : '';

      return `
        <div class="card" style="padding: 0.75rem; border: 1px solid #e2e8f0;">
          <div style="display:flex; justify-content:space-between; gap:0.75rem; flex-wrap:wrap;">
            <strong>${escapeHtml(label)}</strong>
            <span style="color:#64748b;">${escapeHtml(city)}</span>
          </div>
          <div class="ce-day-actions">
            <button type="button" class="btn btn-sm" data-day-add-to-day="${d.id}">${escapeHtml(t('plan.ui.days.addToDay', currentLang() === 'pl' ? 'Dodaj do dnia' : 'Add to day'))}</button>
            <button type="button" class="btn btn-sm" data-day-map-open="${d.id}">🗺️ ${escapeHtml(t('plan.ui.days.map', currentLang() === 'pl' ? 'Mapa dnia' : 'Day map'))}</button>
          </div>
          <div style="margin-top:0.5rem; display:grid; gap:0.5rem;">
            <details class="ce-day-fields">
              <summary class="ce-day-fields__summary">
                <span class="ce-day-fields__summary-left">
                  <span class="ce-day-fields__title">${escapeHtml(t('plan.ui.days.cityNotes', currentLang() === 'pl' ? 'Miasto i notatki' : 'City & notes'))}</span>
                  ${city ? `<span class=\"ce-day-fields__hint\">${escapeHtml(city)}</span>` : ''}
                </span>
                <span class="ce-day-fields__chev">▾</span>
              </summary>
              <div class="ce-day-fields__body">
                <div style="display:grid; gap:0.25rem;">
                  <label style="font-size:12px; color:#64748b;" for="dayCity_${d.id}">${escapeHtml(t('plan.ui.days.city', 'City'))}</label>
                  <input id="dayCity_${d.id}" type="text" value="${escapeHtml(city)}" data-day-city="${d.id}" placeholder="${escapeHtml(t('plan.ui.days.city', 'City'))}" list="ceCityOptions" />
                </div>
                <div style="display:grid; gap:0.25rem;">
                  <label style="font-size:12px; color:#64748b;" for="dayNotes_${d.id}">${escapeHtml(t('plan.ui.days.dayNotes', 'Day notes'))}</label>
                  <textarea id="dayNotes_${d.id}" rows="2" data-day-notes="${d.id}" placeholder="${escapeHtml(t('plan.ui.days.notesPlaceholder', 'Notes'))}">${escapeHtml(notes)}</textarea>
                </div>
                <div style="display:flex; gap:0.5rem; flex-wrap:wrap; align-items:center;">
                  <button type="button" class="btn btn-sm" data-day-save="${d.id}">${escapeHtml(t('plan.ui.days.saveDay', 'Save day'))}</button>
                  <span style="color:#64748b; font-size:12px;" data-day-status="${d.id}"></span>
                </div>
              </div>
            </details>
            ${servicesHtml}
            ${poiHtml}
            <div id="dayMap_${d.id}" style="height: 180px; border-radius: 10px; overflow: hidden; border: 1px solid #e2e8f0; display:none;"></div>
            ${itemsHtml}
          </div>
        </div>
      `;
    })
    .join('');

  drawTrip();

  container.querySelectorAll('[data-day-save]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const dayId = btn.getAttribute('data-day-save');
      if (!dayId) return;
      const cityEl = container.querySelector(`[data-day-city="${dayId}"]`);
      const notesEl = container.querySelector(`[data-day-notes="${dayId}"]`);
      const statusEl = container.querySelector(`[data-day-status="${dayId}"]`);

      const city = cityEl instanceof HTMLInputElement ? cityEl.value.trim() : '';
      const notes = notesEl instanceof HTMLTextAreaElement ? notesEl.value.trim() : '';

      if (statusEl instanceof HTMLElement) statusEl.textContent = t('plan.ui.status.saving', 'Saving…');
      const updated = await updateDayField(dayId, { city: city || null, notes: notes || null });
      if (updated) {
        if (statusEl instanceof HTMLElement) statusEl.textContent = t('plan.ui.status.saved', 'Saved.');
        const prev = planDaysById.get(dayId) || {};
        planDaysById.set(dayId, { ...prev, ...updated });
        renderServiceCatalog();
      } else {
        if (statusEl instanceof HTMLElement) statusEl.textContent = t('plan.ui.status.error', 'Error.');
      }
    });
  });

  container.querySelectorAll('[data-day-city]').forEach((input) => {
    if (!(input instanceof HTMLInputElement)) return;
    input.addEventListener('input', () => {
      const dayId = input.getAttribute('data-day-city');
      if (!dayId) return;
      const prev = planDaysById.get(dayId) || {};
      planDaysById.set(dayId, { ...prev, city: input.value.trim() || null });
      renderServiceCatalog();
    });
  });

  container.querySelectorAll('[data-day-add-to-day]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dayId = btn.getAttribute('data-day-add-to-day');
      if (!dayId) return;

      lastSelectedDayIdForCatalog = dayId;
      document.querySelector('.planner-shell').dataset.sheet='catalog';
      if (catalogActiveTab === 'saved' && catalogSavedOnly) {
        catalogSavedOnly = false;
        catalogActiveTab = lastNonSavedCatalogTab || 'trips';
      } else if (catalogActiveTab === 'saved') {
        catalogActiveTab = lastNonSavedCatalogTab || 'trips';
      }

      renderServiceCatalog();

      const catWrap = catalogEl();
      if (catWrap && typeof catWrap.scrollIntoView === 'function') {
        catWrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  container.querySelectorAll('[data-day-item-delete]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const itemId = btn.getAttribute('data-day-item-delete');
      if (!itemId) return;
      const rangeId = btn.getAttribute('data-range-id');
      const ok = rangeId ? await deleteRangeItems(rangeId) : await deleteDayItem(itemId);
      if (ok) {
        await loadPlanDays(planId);
      }
    });
  });

  // Expand / collapse details panels (modern UI)
  container.querySelectorAll('[data-expand-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-expand-toggle');
      if (!target) return;
      const panel = container.querySelector(`#${CSS.escape(target)}`);
      if (!(panel instanceof HTMLElement)) return;
      const isHidden = panel.hasAttribute('hidden');
      const nextState = readExpandedState();
      if (isHidden) {
        panel.removeAttribute('hidden');
        panel.classList.add('ce-expand-panel--open');
        panel.style.maxHeight = '0px';
        panel.offsetHeight;
        const inner = panel.querySelector('.ce-expand-panel__inner');
        const h = inner instanceof HTMLElement ? inner.scrollHeight : panel.scrollHeight;
        panel.style.maxHeight = `${Math.max(120, h)}px`;
        const row = btn.closest('.ce-day-item-row');
        if (row instanceof HTMLElement && typeof row.scrollIntoView === 'function') {
          row.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
        window.setTimeout(() => {
          if (panel.classList.contains('ce-expand-panel--open')) {
            panel.style.maxHeight = 'none';
          }
        }, 220);
        nextState[target] = true;
      } else {
        const inner = panel.querySelector('.ce-expand-panel__inner');
        const h = inner instanceof HTMLElement ? inner.scrollHeight : panel.scrollHeight;
        panel.style.maxHeight = `${Math.max(120, h)}px`;
        panel.offsetHeight;
        panel.style.maxHeight = '0px';
        window.setTimeout(() => {
          panel.classList.remove('ce-expand-panel--open');
          panel.setAttribute('hidden', '');
        }, 180);
        delete nextState[target];
      }
      writeExpandedState(nextState);
      btn.setAttribute('aria-expanded', isHidden ? 'true' : 'false');
      const icon = btn.querySelector('.ce-expand-btn__icon');
      if (icon instanceof HTMLElement) icon.textContent = isHidden ? '−' : '+';
    });
  });

  container.querySelectorAll('[data-expand-toggle]').forEach((btn) => {
    const target = btn.getAttribute('data-expand-toggle');
    if (!target) return;
    if (!expandedState[target]) return;
    const panel = container.querySelector(`#${CSS.escape(target)}`);
    if (!(panel instanceof HTMLElement)) return;
    if (!panel.hasAttribute('hidden')) return;
    panel.removeAttribute('hidden');
    panel.classList.add('ce-expand-panel--open');
    panel.style.maxHeight = 'none';
    btn.setAttribute('aria-expanded', 'true');
    const icon = btn.querySelector('.ce-expand-btn__icon');
    if (icon instanceof HTMLElement) icon.textContent = '−';
  });

  // Promo code reveal (login-gated) for recommendation cards inside day panels
  container.querySelectorAll('[data-rec-promo-btn]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const promo = btn.getAttribute('data-rec-promo-btn') || '';
      if (!promo) return;
      const card = btn.closest('[data-rec-card]');
      const codeEl = card ? card.querySelector('[data-rec-promo-code]') : null;
      if (!(codeEl instanceof HTMLElement)) return;
      if (codeEl.dataset.visible === '1') return;

      await ensureLoggedInForPromo(() => {
        codeEl.textContent = promo;
        codeEl.dataset.visible = '1';
      });
    });
  });

  container.querySelectorAll('[data-poi-time-save]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const itemId = btn.getAttribute('data-poi-time-save');
      if (!itemId) return;
      const startEl = container.querySelector(`[data-poi-time-start="${itemId}"]`);
      const endEl = container.querySelector(`[data-poi-time-end="${itemId}"]`);
      const start = startEl instanceof HTMLInputElement ? startEl.value.trim() : '';
      const end = endEl instanceof HTMLInputElement ? endEl.value.trim() : '';

      const prev = findDayItem(itemId);
      const prevData = prev?.data && typeof prev.data === 'object' ? prev.data : {};
      const nextData = { ...prevData, start_time: start || null, end_time: end || null };
      const updated = await updatePlanItemData(itemId, nextData);
      if (updated) {
        await loadPlanDays(planId);
      }
    });
  });

  renderPlanCostSummary();

  container.querySelectorAll('[data-day-map-open]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dayId = btn.getAttribute('data-day-map-open');
      if (!dayId) return;
      const items = Array.isArray(dayItemsByDayId.get(dayId)) ? dayItemsByDayId.get(dayId) : [];
      const serviceItems = items.filter((it) => it && it.item_type && it.item_type !== 'note');
      const mapItems = serviceItems.filter((it) => it && (it.item_type === 'poi' || it.item_type === 'recommendation'));
      openDayMapOverlay(dayId, mapItems);
    });
  });

  wirePlanItemsReorderButtons(container);
}

function wirePlanItemsReorderButtons(container) {
  if (!(container instanceof HTMLElement)) return;

  container.querySelectorAll('[data-order-move]').forEach((btn) => {
    if (!(btn instanceof HTMLElement)) return;
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();

      const dir = String(btn.getAttribute('data-order-move') || '').trim();
      const row = btn.closest('[data-dnd-item-id]');
      const list = btn.closest('[data-day-dnd-list]');
      if (!(row instanceof HTMLElement) || !(list instanceof HTMLElement)) return;

      const kind = String(list.getAttribute('data-day-dnd-list') || '').trim();
      const dayId = String(list.getAttribute('data-day-id') || '').trim();
      if (!kind || !dayId) return;

      const sib = dir === 'up' ? row.previousElementSibling : row.nextElementSibling;
      if (!(sib instanceof HTMLElement)) return;
      if (sib.getAttribute('data-dnd-item-id') == null) return;

      if (dir === 'up') {
        list.insertBefore(row, sib);
      } else {
        const after = sib.nextElementSibling;
        list.insertBefore(row, after);
      }

      const ok = await persistDndListOrder({ dayId, kind, listEl: list });
      if (ok) {
        await loadPlanDays(currentPlan?.id);
      }
    });
  });
}

let cePlanDndState = { draggingId: '', fromDayId: '', kind: '', el: null };

function dndSortBase(kind) {
  if (kind === 'notes') return 0;
  if (kind === 'services') return 1000000;
  if (kind === 'pois') return 2000000;
  return 1000000;
}

async function persistDndListOrder({ dayId, kind, listEl }) {
  if (!sb || !dayId || !(listEl instanceof HTMLElement)) return false;
  const rows = Array.from(listEl.querySelectorAll('[data-dnd-item-id]'));
  const ids = rows
    .map((r) => (r instanceof HTMLElement ? String(r.getAttribute('data-dnd-item-id') || '').trim() : ''))
    .filter(Boolean);
  const base = dndSortBase(kind);
  const payloads = ids.map((id, idx) => ({ id, plan_day_id: dayId, sort_order: base + idx * 10 }));
  if (!payloads.length) return true;
  try {
    for (const p of payloads) {
      const { error } = await sb
        .from('user_plan_items')
        .update({ plan_day_id: p.plan_day_id, sort_order: p.sort_order })
        .eq('id', p.id);
      if (error) {
        showToast(error.message || t('plan.ui.toast.failedToUpdateItem', 'Failed to update item'), 'error');
        return false;
      }
    }
    return true;
  } catch (e) {
    showToast(String(e?.message || e || t('plan.ui.toast.failedToUpdateItem', 'Failed to update item')), 'error');
    return false;
  }
}

function wirePlanItemsDragDrop(container) {
  if (!(container instanceof HTMLElement)) return;

  container.querySelectorAll('[data-dnd-item-id]').forEach((row) => {
    if (!(row instanceof HTMLElement)) return;
    const handle = row.querySelector('.ce-dnd-handle');
    if (handle instanceof HTMLElement) {
      wireTouchDndHandle({ container, row, handle });
    }
    row.addEventListener('dragstart', (e) => {
      const id = String(row.getAttribute('data-dnd-item-id') || '').trim();
      const dayId = String(row.getAttribute('data-dnd-day-id') || '').trim();
      const kind = String(row.getAttribute('data-dnd-kind') || '').trim();
      if (!id || !dayId || !kind) return;
      cePlanDndState = { draggingId: id, fromDayId: dayId, kind, el: row };
      row.classList.add('ce-dnd-dragging');
      try {
        if (e && e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', id);
        }
      } catch (_) {}
    });

    row.addEventListener('dragend', () => {
      row.classList.remove('ce-dnd-dragging');
      cePlanDndState = { draggingId: '', fromDayId: '', kind: '', el: null };
    });
  });

  container.querySelectorAll('[data-day-dnd-list]').forEach((list) => {
    if (!(list instanceof HTMLElement)) return;
    list.addEventListener('dragleave', () => {
      list.classList.remove('ce-dnd-over');
    });
    list.addEventListener('dragover', (e) => {
      if (!cePlanDndState.draggingId) return;
      const kind = String(list.getAttribute('data-day-dnd-list') || '').trim();
      if (kind !== cePlanDndState.kind) return;
      e.preventDefault();
      list.classList.add('ce-dnd-over');
      try {
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      } catch (_) {}

      const draggingEl = cePlanDndState.el;
      if (!(draggingEl instanceof HTMLElement)) return;

      const targetRow = (e.target instanceof HTMLElement) ? e.target.closest('[data-dnd-item-id]') : null;
      if (!(targetRow instanceof HTMLElement) || targetRow === draggingEl) {
        if (draggingEl.parentElement === list) {
          list.appendChild(draggingEl);
        }
        return;
      }

      const rect = targetRow.getBoundingClientRect();
      const before = e.clientY < rect.top + rect.height / 2;
      if (before) list.insertBefore(draggingEl, targetRow);
      else list.insertBefore(draggingEl, targetRow.nextSibling);
    });

    list.addEventListener('drop', async (e) => {
      if (!cePlanDndState.draggingId) return;
      const kind = String(list.getAttribute('data-day-dnd-list') || '').trim();
      if (kind !== cePlanDndState.kind) return;
      e.preventDefault();
      list.classList.remove('ce-dnd-over');
      const toDayId = String(list.getAttribute('data-day-id') || '').trim();
      const fromDayId = cePlanDndState.fromDayId;
      const draggingEl = cePlanDndState.el;
      if (!(draggingEl instanceof HTMLElement) || !toDayId || !fromDayId) return;

      draggingEl.setAttribute('data-dnd-day-id', toDayId);
      const fromList = container.querySelector(`[data-day-dnd-list="${escapeCss(kind)}"][data-day-id="${escapeCss(fromDayId)}"]`);

      const ok1 = await persistDndListOrder({ dayId: toDayId, kind, listEl: list });
      const ok2 = (fromList instanceof HTMLElement) ? await persistDndListOrder({ dayId: fromDayId, kind, listEl: fromList }) : true;
      if (ok1 && ok2) {
        await loadPlanDays(currentPlan?.id);
      }
    });
  });
}

function wireTouchDndHandle({ container, row, handle }) {
  if (!(container instanceof HTMLElement)) return;
  if (!(row instanceof HTMLElement)) return;
  if (!(handle instanceof HTMLElement)) return;

  let active = false;
  let startTimer = 0;

  const clear = () => {
    active = false;
    if (startTimer) window.clearTimeout(startTimer);
    startTimer = 0;
    row.classList.remove('ce-dnd-dragging');
    cePlanDndState = { draggingId: '', fromDayId: '', kind: '', el: null };
  };

  const start = () => {
    const id = String(row.getAttribute('data-dnd-item-id') || '').trim();
    const dayId = String(row.getAttribute('data-dnd-day-id') || '').trim();
    const kind = String(row.getAttribute('data-dnd-kind') || '').trim();
    if (!id || !dayId || !kind) return;
    active = true;
    cePlanDndState = { draggingId: id, fromDayId: dayId, kind, el: row };
    row.classList.add('ce-dnd-dragging');
  };

  const findListAtPoint = (x, y) => {
    try {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
      const el = document.elementFromPoint(x, y);
      if (!(el instanceof HTMLElement)) return null;
      return el.closest('[data-day-dnd-list]');
    } catch (_) {
      return null;
    }
  };

  const move = (x, y) => {
    if (!active) return;
    const list = findListAtPoint(x, y);
    if (!(list instanceof HTMLElement)) return;
    const kind = String(list.getAttribute('data-day-dnd-list') || '').trim();
    if (!kind || kind !== cePlanDndState.kind) return;

    let at = null;
    try {
      at = document.elementFromPoint(x, y);
    } catch (_) {
      at = null;
    }
    const targetRow = (at instanceof HTMLElement) ? at.closest('[data-dnd-item-id]') : null;
    if (!(targetRow instanceof HTMLElement) || targetRow === row) {
      if (row.parentElement === list) list.appendChild(row);
      else list.appendChild(row);
      return;
    }
    try {
      const rect = targetRow.getBoundingClientRect();
      const before = y < rect.top + rect.height / 2;
      if (before) list.insertBefore(row, targetRow);
      else list.insertBefore(row, targetRow.nextSibling);
    } catch (_) {}
  };

  const end = async (x, y) => {
    if (!active) {
      clear();
      return;
    }
    const list = findListAtPoint(x, y);
    const kind = cePlanDndState.kind;
    const fromDayId = cePlanDndState.fromDayId;
    const toDayId = list instanceof HTMLElement ? String(list.getAttribute('data-day-id') || '').trim() : '';
    if (list instanceof HTMLElement && toDayId && kind) {
      row.setAttribute('data-dnd-day-id', toDayId);
      const fromList = container.querySelector(`[data-day-dnd-list="${escapeCss(kind)}"][data-day-id="${escapeCss(fromDayId)}"]`);
      const ok1 = await persistDndListOrder({ dayId: toDayId, kind, listEl: list });
      const ok2 = (fromList instanceof HTMLElement) ? await persistDndListOrder({ dayId: fromDayId, kind, listEl: fromList }) : true;
      if (ok1 && ok2) {
        await loadPlanDays(currentPlan?.id);
      }
    }
    clear();
  };

  const getXY = (ev) => {
    if (ev && ev.touches && ev.touches[0]) return { x: ev.touches[0].clientX, y: ev.touches[0].clientY };
    if (ev && ev.changedTouches && ev.changedTouches[0]) return { x: ev.changedTouches[0].clientX, y: ev.changedTouches[0].clientY };
    return { x: ev.clientX, y: ev.clientY };
  };

  handle.addEventListener('touchstart', (ev) => {
    if (startTimer) window.clearTimeout(startTimer);
    startTimer = window.setTimeout(() => {
      start();
    }, 160);
    void ev;
  }, { passive: true });

  handle.addEventListener('touchmove', (ev) => {
    if (!active) return;
    ev.preventDefault();
    const { x, y } = getXY(ev);
    move(x, y);
  }, { passive: false });

  handle.addEventListener('touchend', async (ev) => {
    if (startTimer) window.clearTimeout(startTimer);
    startTimer = 0;
    const { x, y } = getXY(ev);
    await end(x, y);
  }, { passive: true });

  handle.addEventListener('touchcancel', () => {
    clear();
  }, { passive: true });
}

function escapeCss(v) {
  return String(v || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

let ceDayMapOverlayState = {
  map: null,
  markers: [],
  watchId: null,
  userMarker: null,
  userAccuracyCircle: null,
  lastUserLatLng: null,
  lastUserAccuracyM: null,
  follow: false,
  animFrame: null,
  animFrom: null,
  animTo: null,
  animStartedAt: 0,
  animDurationMs: 650,
};

function ensureDayMapOverlay() {
  if (typeof document === 'undefined') return null;
  let root = document.getElementById('ceDayMapOverlay');
  if (root) return root;
  root = document.createElement('div');
  root.id = 'ceDayMapOverlay';
  root.hidden = true;
  root.innerHTML = `
    <div class="ce-map-ov__backdrop" data-ce-map-ov-close="1"></div>
    <div class="ce-map-ov__panel" role="dialog" aria-modal="true">
      <div class="ce-map-ov__top">
        <div class="ce-map-ov__title" data-ce-map-ov-title="1"></div>
        <div class="ce-map-ov__actions">
          <button type="button" class="btn btn-sm" data-ce-map-ov-follow="1">🧭</button>
          <button type="button" class="btn btn-sm" data-ce-map-ov-locate="1">📍</button>
          <button type="button" class="btn btn-sm" data-ce-map-ov-recenter="1">🎯</button>
          <button type="button" class="btn btn-sm" data-ce-map-ov-close="1">✕</button>
        </div>
      </div>
      <div class="ce-map-ov__body">
        <div class="ce-map-ov__map" id="ceDayMapOverlayMap"></div>
        <div class="ce-map-ov__list" id="ceDayMapOverlayList"></div>
      </div>
    </div>
  `;
  document.body.appendChild(root);
  return root;
}

function closeDayMapOverlay() {
  const root = document.getElementById('ceDayMapOverlay');
  if (!(root instanceof HTMLElement)) return;
  root.hidden = true;
  document.body.classList.remove('ce-map-ov-open');
  ceDayMapOverlayState.follow = false;
  if (ceDayMapOverlayState.animFrame != null) {
    try {
      cancelAnimationFrame(ceDayMapOverlayState.animFrame);
    } catch (_) {}
  }
  ceDayMapOverlayState.animFrame = null;
  ceDayMapOverlayState.animFrom = null;
  ceDayMapOverlayState.animTo = null;
  if (ceDayMapOverlayState.watchId != null && typeof navigator !== 'undefined' && navigator.geolocation) {
    try {
      navigator.geolocation.clearWatch(ceDayMapOverlayState.watchId);
    } catch (_) {
    }
  }
  ceDayMapOverlayState.watchId = null;
}

function openDayMapOverlay(dayId, items) {
  const root = ensureDayMapOverlay();
  if (!(root instanceof HTMLElement)) return;

  const titleEl = root.querySelector('[data-ce-map-ov-title]');
  const dayModel = planDaysById.get(dayId) || {};
  const dayWord = t('plan.ui.common.day', 'Day');
  const label = dayModel?.date ? `${dayWord} ${dayModel?.day_index} · ${dayModel?.date}` : `${dayWord} ${dayModel?.day_index || ''}`.trim();
  if (titleEl instanceof HTMLElement) titleEl.textContent = label;

  root.hidden = false;
  document.body.classList.add('ce-map-ov-open');

  const mapEl = root.querySelector('#ceDayMapOverlayMap');
  const listEl = root.querySelector('#ceDayMapOverlayList');
  if (!(mapEl instanceof HTMLElement) || !(listEl instanceof HTMLElement)) return;

  const timeline=(dayItemsByDayId.get(dayId)||[]).filter(x=>x.item_type!=='note');
  const points = (items || [])
    .map((it) => {
      const ll = getMapLatLngForItem(it);
      if (!ll) return null;
      const resolved = resolveItemDisplay(it);
      const type = String(it?.item_type || '').trim();
      const title = String(resolved?.title || '').trim() || (type === 'poi' ? t('plan.ui.days.placeFallback', 'Place') : t('plan.ui.common.item', 'Item'));
      return { id: String(it?.id || ''), type, title, lat: ll.lat, lng: ll.lng };
    })
    .filter(Boolean);

  if (!points.length) {
    listEl.innerHTML = `<div style="color:#64748b; padding:0.75rem;">${escapeHtml(t('plan.ui.days.noMapPoints', 'No map points for this day.'))}</div>`;
    return;
  }

  const first = points[0];
  const ensureMap = () => {
    try {
      if (typeof L === 'undefined') return null;
    } catch (_) {
      return null;
    }
    if (ceDayMapOverlayState.map) return ceDayMapOverlayState.map;
    const map = L.map(mapEl, { zoomControl: true, attributionControl: true });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);
    ceDayMapOverlayState.map = map;
    return map;
  };

  const map = ensureMap();
  if (!map) return;
  map.setView([first.lat, first.lng], 12);
  window.setTimeout(() => {
    try {
      map.invalidateSize();
    } catch (_) {
    }
  }, 120);

  for (const m of ceDayMapOverlayState.markers) {
    try {
      map.removeLayer(m);
    } catch (_) {
    }
  }
  ceDayMapOverlayState.markers = [];

  const bounds = [];
  points.forEach((p, idx) => {
    const num = timeline.findIndex(x=>x.id===p.id)+1||idx+1;
    const icon = L.divIcon({
      className: 'ce-map-ov__pin',
      html: `<div class="ce-map-ov__pin-inner">${num}</div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });
    const marker = L.marker([p.lat, p.lng], { icon }).addTo(map);
    marker.bindPopup(escapeHtml(p.title));
    ceDayMapOverlayState.markers.push(marker);
    bounds.push([p.lat, p.lng]);
  });
  if (bounds.length > 1) {
    try {
      map.fitBounds(bounds, { padding: [30, 30] });
    } catch (_) {
    }
  }

  overlayRoad(map, points, ceDayMapOverlayState.markers);
  const rowIcon = (type) => {
    if (type === 'poi') return '📌';
    if (type === 'recommendation') return '⭐';
    return '•';
  };

  const persistMapPointsOrder = (nextPoints) => {
    const mapped=new Set(points.map(x=>x.id));
    let cursor=0;
    return reorderTimeline(dayId,timeline.map(x=>mapped.has(x.id)?nextPoints[cursor++].id:x.id),null);
  };

  listEl.innerHTML = `
    <div class="ce-map-ov__list-head">${escapeHtml(t('plan.ui.days.points', 'Points'))}</div>
    <div class="ce-map-ov__list-items">
      ${points
        .map((p, idx) => {
          const num = timeline.findIndex(x=>x.id===p.id)+1||idx+1;
          return `
            <div class="ce-map-ov__row" style="display:flex; gap:0.5rem; align-items:center;">
              <button type="button" class="ce-map-ov__row-focus" data-ce-map-ov-focus="${escapeHtml(String(idx))}" style="display:flex; gap:0.5rem; align-items:center; flex:1 1 auto; min-width:0;">
                <span class="ce-map-ov__row-num">${escapeHtml(String(num))}</span>
                <span class="ce-map-ov__row-ico" aria-hidden="true">${escapeHtml(rowIcon(p.type))}</span>
                <span class="ce-map-ov__row-title" style="min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(p.title)}</span>
              </button>
              <span class="ce-map-ov__row-move" style="display:flex; gap:0.25rem;">
                <button type="button" class="btn btn-sm" data-ce-map-ov-move="up" data-ce-map-ov-idx="${escapeHtml(String(idx))}" aria-label="${escapeHtml(t('plan.ui.common.moveUp', 'Move up'))}">↑</button>
                <button type="button" class="btn btn-sm" data-ce-map-ov-move="down" data-ce-map-ov-idx="${escapeHtml(String(idx))}" aria-label="${escapeHtml(t('plan.ui.common.moveDown', 'Move down'))}">↓</button>
              </span>
            </div>
          `;
        })
        .join('')}
    </div>
  `;

  const onFocusClick = (e) => {
    const t = e.target;
    if (!(t instanceof HTMLElement)) return;
    const mv = t.closest('[data-ce-map-ov-move]');
    if (mv instanceof HTMLElement) {
      e.preventDefault();
      e.stopPropagation();
      const dir = String(mv.getAttribute('data-ce-map-ov-move') || '').trim();
      const idx = Number(mv.getAttribute('data-ce-map-ov-idx'));
      if (!Number.isFinite(idx)) return;
      const next = points.slice();
      const to = dir === 'up' ? idx - 1 : idx + 1;
      if (to < 0 || to >= next.length) return;
      const tmp = next[idx];
      next[idx] = next[to];
      next[to] = tmp;
      (async () => {
        const ok = await persistMapPointsOrder(next);
        if (!ok) return;
        await loadPlanDays(currentPlan?.id);
        const refreshed = Array.isArray(dayItemsByDayId.get(dayId)) ? dayItemsByDayId.get(dayId) : [];
        const refreshedServices = refreshed.filter((it) => it && it.item_type && it.item_type !== 'note');
        const refreshedMapItems = refreshedServices.filter((it) => it && (it.item_type === 'poi' || it.item_type === 'recommendation'));
        openDayMapOverlay(dayId, refreshedMapItems);
      })();
      return;
    }
    const btn = t.closest('[data-ce-map-ov-focus]');
    if (!(btn instanceof HTMLElement)) return;
    const i = Number(btn.getAttribute('data-ce-map-ov-focus'));
    if (!Number.isFinite(i) || i < 0 || i >= points.length) return;
    const p = points[i];
    try {
      map.setView([p.lat, p.lng], Math.max(14, map.getZoom() || 14), { animate: true });
      const marker = ceDayMapOverlayState.markers[i];
      if (marker) marker.openPopup();
    } catch (_) {
    }
  };
  listEl.onclick = onFocusClick;

  const closeBtns = root.querySelectorAll('[data-ce-map-ov-close]');
  closeBtns.forEach((b) => {
    b.onclick = () => closeDayMapOverlay();
  });

  const recenterBtn = root.querySelector('[data-ce-map-ov-recenter]');
  if (recenterBtn instanceof HTMLElement) {
    recenterBtn.onclick = () => {
      try {
        if (bounds.length > 1) map.fitBounds(bounds, { padding: [30, 30] });
        else map.setView([first.lat, first.lng], 13, { animate: true });
      } catch (_) {
      }
    };
  }

  const locateBtn = root.querySelector('[data-ce-map-ov-locate]');
  if (locateBtn instanceof HTMLElement) {
    locateBtn.onclick = () => {
      startUserLocationWatch(map);
      if (ceDayMapOverlayState.lastUserLatLng) {
        const u = ceDayMapOverlayState.lastUserLatLng;
        try {
          map.setView([u.lat, u.lng], Math.max(15, map.getZoom() || 15), { animate: true });
        } catch (_) {
        }
      }
    };
  }

  const followBtn = root.querySelector('[data-ce-map-ov-follow]');
  if (followBtn instanceof HTMLElement) {
    followBtn.setAttribute('aria-pressed', ceDayMapOverlayState.follow ? 'true' : 'false');
    followBtn.onclick = () => {
      ceDayMapOverlayState.follow = !ceDayMapOverlayState.follow;
      followBtn.setAttribute('aria-pressed', ceDayMapOverlayState.follow ? 'true' : 'false');
      if (ceDayMapOverlayState.follow) {
        startUserLocationWatch(map);
        if (ceDayMapOverlayState.lastUserLatLng) {
          const u = ceDayMapOverlayState.lastUserLatLng;
          try {
            map.setView([u.lat, u.lng], Math.max(15, map.getZoom() || 15), { animate: true });
          } catch (_) {}
        }
      }
    };
  }
}

function startUserLocationWatch(map) {
  if (!map) return;
  if (ceDayMapOverlayState.watchId != null) return;
  if (typeof navigator === 'undefined' || !navigator.geolocation) return;

  const icon = (typeof L !== 'undefined')
    ? L.divIcon({
      className: 'ce-map-ov__me',
      html: `<div class="ce-map-ov__me-avatar" data-ce-map-me="1"></div>`,
      iconSize: [34, 34],
      iconAnchor: [17, 17],
    })
    : null;

  const setAccuracyCircle = (lat, lng, accuracyM) => {
    if (typeof L === 'undefined') return;
    if (!Number.isFinite(Number(accuracyM)) || Number(accuracyM) <= 0) return;
    ceDayMapOverlayState.lastUserAccuracyM = Number(accuracyM);
    if (!ceDayMapOverlayState.userAccuracyCircle) {
      try {
        ceDayMapOverlayState.userAccuracyCircle = L.circle([lat, lng], {
          radius: Math.max(10, Math.min(500, Number(accuracyM))),
          color: 'rgba(56,189,248,.65)',
          weight: 1,
          fillColor: 'rgba(56,189,248,.20)',
          fillOpacity: 0.35,
        }).addTo(map);
      } catch (_) {}
      return;
    }
    try {
      ceDayMapOverlayState.userAccuracyCircle.setLatLng([lat, lng]);
      ceDayMapOverlayState.userAccuracyCircle.setRadius(Math.max(10, Math.min(500, Number(accuracyM))));
    } catch (_) {}
  };

  const smoothSetUserLatLng = (lat, lng) => {
    const next = { lat: Number(lat), lng: Number(lng) };
    if (!Number.isFinite(next.lat) || !Number.isFinite(next.lng)) return;

    if (!icon) {
      ceDayMapOverlayState.lastUserLatLng = next;
      return;
    }

    if (!ceDayMapOverlayState.userMarker) {
      try {
        ceDayMapOverlayState.userMarker = L.marker([next.lat, next.lng], { icon }).addTo(map);
      } catch (_) {}
      ceDayMapOverlayState.lastUserLatLng = next;
      return;
    }

    const prev = ceDayMapOverlayState.lastUserLatLng || next;
    ceDayMapOverlayState.animFrom = { lat: prev.lat, lng: prev.lng };
    ceDayMapOverlayState.animTo = { lat: next.lat, lng: next.lng };
    ceDayMapOverlayState.animStartedAt = performance && typeof performance.now === 'function' ? performance.now() : Date.now();

    if (ceDayMapOverlayState.animFrame != null) {
      try {
        cancelAnimationFrame(ceDayMapOverlayState.animFrame);
      } catch (_) {}
    }

    const step = () => {
      const now = performance && typeof performance.now === 'function' ? performance.now() : Date.now();
      const t = Math.max(0, Math.min(1, (now - ceDayMapOverlayState.animStartedAt) / ceDayMapOverlayState.animDurationMs));
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const a = ceDayMapOverlayState.animFrom;
      const b = ceDayMapOverlayState.animTo;
      if (!a || !b) return;
      const ilat = a.lat + (b.lat - a.lat) * ease;
      const ilng = a.lng + (b.lng - a.lng) * ease;
      try {
        ceDayMapOverlayState.userMarker.setLatLng([ilat, ilng]);
      } catch (_) {}
      if (ceDayMapOverlayState.follow) {
        try {
          map.panTo([ilat, ilng], { animate: true });
        } catch (_) {}
      }
      if (t < 1) {
        ceDayMapOverlayState.animFrame = requestAnimationFrame(step);
      } else {
        ceDayMapOverlayState.animFrame = null;
        ceDayMapOverlayState.lastUserLatLng = { lat: b.lat, lng: b.lng };
      }
    };

    ceDayMapOverlayState.animFrame = requestAnimationFrame(step);
  };

  try {
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        const lat = pos?.coords?.latitude;
        const lng = pos?.coords?.longitude;
        const acc = pos?.coords?.accuracy;
        if (typeof lat !== 'number' || typeof lng !== 'number') return;
        smoothSetUserLatLng(lat, lng);
        if (typeof acc === 'number') setAccuracyCircle(lat, lng, acc);
      },
      () => {
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 12000 }
    );
    ceDayMapOverlayState.watchId = id;
  } catch (_) {
  }
}

function safeUuid() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  } catch (_) {}
  return `r_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

async function waitForPlacesData({ timeoutMs = 1200, stepMs = 100 } = {}) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (Array.isArray(window.PLACES_DATA) && window.PLACES_DATA.length) return true;
    if (window.PLACES_DATA_LOADED === true) return Array.isArray(window.PLACES_DATA) && window.PLACES_DATA.length;
    await new Promise((r) => setTimeout(r, stepMs));
  }
  return Array.isArray(window.PLACES_DATA) && window.PLACES_DATA.length;
}

async function loadPoisForCatalog() {
  const ok = await waitForPlacesData({ timeoutMs: 1500, stepMs: 150 });
  if (ok) return { data: window.PLACES_DATA, error: null };

  if (!sb) return { data: [], error: null };
  const [pois,categories]=await Promise.all([
    sb.from('pois').select('*').eq('status', 'published').order('created_at', { ascending: false }).range(0, 199),
    sb.from('poi_categories').select('id,slug,icon,name_en,name_pl').eq('active',true)
  ]);
  if(pois.data)pois.data=pois.data.map(p=>{
    const category=categories.data?.find(c=>c.id===p.category_id)||categories.data?.find(c=>c.slug===p.category);
    return category?{...p,category_icon:category.icon,category_name_pl:category.name_pl,category_name_en:category.name_en}:p;
  });
  return pois;
}

function formatPlanLabel(plan) {
  const title = (plan?.title || '').trim() || 'Untitled plan';
  const start = plan?.start_date ? String(plan.start_date) : '';
  const end = plan?.end_date ? String(plan.end_date) : '';
  const range = start && end ? `${start} → ${end}` : (start || end);
  return range ? `${title} · ${range}` : title;
}

function getPlanDateByDayIndex(dayIndex) {
  const target = Number(dayIndex || 0) || 0;
  if (!target) return '';
  for (const day of planDaysById.values()) {
    if (Number(day?.day_index || 0) === target) {
      return String(day?.date || '').trim();
    }
  }
  return '';
}

function setStatus(targetEl, msg, type) {
  if (!(targetEl instanceof HTMLElement)) return;
  targetEl.textContent = msg || '';
  if (type) {
    targetEl.dataset.tone = type;
  } else {
    delete targetEl.dataset.tone;
  }
}

function formatMoney(amount, currency = 'EUR') {
  const a = Number(amount || 0);
  const c = String(currency || 'EUR').toUpperCase();
  if (!Number.isFinite(a)) return `${c} 0.00`;
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: c }).format(a);
  } catch (_) {
    return `${c} ${a.toFixed(2)}`;
  }
}

function partyStorageKey(planId) {
  return planId ? `ce_plan_party_${planId}` : 'ce_plan_party_';
}

function getPartyForPlan(plan) {
  const planId = plan?.id ? String(plan.id) : '';
  const people = Math.max(1, Number(plan?.people_count || 1) || 1);
  if (!planId) return { adults: people, children: 0 };

  try {
    const raw = localStorage.getItem(partyStorageKey(planId));
    const parsed = raw ? JSON.parse(raw) : null;
    const a = Math.max(0, Number(parsed?.adults || 0) || 0);
    const c = Math.max(0, Number(parsed?.children || 0) || 0);
    if (a + c > 0) return { adults: a, children: c };
  } catch (_) {}

  return { adults: people, children: 0 };
}

function savePartyForPlan(planId, party) {
  if (!planId) return;
  const a = Math.max(0, Number(party?.adults || 0) || 0);
  const c = Math.max(0, Number(party?.children || 0) || 0);
  try {
    localStorage.setItem(partyStorageKey(String(planId)), JSON.stringify({ adults: a, children: c }));
  } catch (_) {}
}

function parseHashPlanId() {
  const hash = String(window.location.hash || '').trim();
  const m = hash.match(/^#plan:([0-9a-fA-F-]{36})$/);
  return m ? m[1] : null;
}

function setHashPlanId(id) {
  if (!id) {
    if (window.location.hash) window.location.hash = '';
    return;
  }
  window.location.hash = `plan:${id}`;
}

const LAST_SELECTED_PLAN_KEY = 'ce_last_selected_plan_id_v1';

function getLastSelectedPlanId() {
  try {
    const v = localStorage.getItem(LAST_SELECTED_PLAN_KEY);
    return v && isUuid(v) ? v : null;
  } catch (_) {
    return null;
  }
}

function setLastSelectedPlanId(id) {
  try {
    if (!id) {
      localStorage.removeItem(LAST_SELECTED_PLAN_KEY);
      return;
    }
    localStorage.setItem(LAST_SELECTED_PLAN_KEY, String(id));
  } catch (_) {}
}

async function getCurrentUser() {
  if (!sb) return null;

  return await waitForSupabaseUser();
}

function daysBetweenInclusive(startDate, endDate) {
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  const diffDays = Math.round((end.getTime() - start.getTime()) / 86400000);
  if (!Number.isFinite(diffDays) || diffDays < 0) return null;
  return diffDays + 1;
}

function addDays(dateStr, offsetDays) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  d.setUTCDate(d.getUTCDate() + offsetDays);
  const iso = d.toISOString().slice(0, 10);
  return iso;
}

function currentLang() {
  const viaSwitcher = typeof window.getCurrentLanguage === 'function' ? window.getCurrentLanguage() : '';
  const viaApp = (window.appI18n && window.appI18n.language) ? window.appI18n.language : '';
  const viaDom = document.documentElement.lang || '';
  const raw = viaSwitcher || viaApp || viaDom || 'en';
  const s = String(raw || 'en').trim().toLowerCase();
  if (s.startsWith('pl')) return 'pl';
  if (s.startsWith('en')) return 'en';
  if (s.startsWith('he')) return 'he';
  return 'en';
}

function t(key, fallback) {
  const lang = currentLang();
  if (typeof window.appI18n?.getTranslationString === 'function') {
    const resolved = window.appI18n.getTranslationString(key, lang);
    if (typeof resolved === 'string') return resolved;
  }
  const dict = window.appI18n && window.appI18n.translations ? window.appI18n.translations[lang] : null;
  if (!dict || typeof dict !== 'object') return fallback;

  if (key && typeof dict[key] === 'string') {
    return dict[key];
  }

  const parts = String(key || '').split('.').filter(Boolean);
  let cur = dict;
  for (const p of parts) {
    if (!cur || typeof cur !== 'object') return fallback;
    cur = cur[p];
  }
  return typeof cur === 'string' ? cur : fallback;
}

function pickI18nValue(i18nObj, fallback) {
  const fallbackStr = typeof fallback === 'string' ? fallback : '';
  if (window.CELanguage?.pickLocalizedValue) {
    const picked = window.CELanguage.pickLocalizedValue(i18nObj, currentLang(), fallbackStr);
    return typeof picked === 'string' ? picked : fallbackStr;
  }
  if (!i18nObj || typeof i18nObj !== 'object') return fallbackStr;
  const lang = currentLang();
  const chain = lang === 'pl' ? ['pl', 'en'] : lang === 'he' ? ['he', 'en', 'pl'] : ['en', 'pl'];
  const v = chain.map((code) => i18nObj[code]).find(Boolean) || Object.values(i18nObj).find(Boolean) || fallbackStr;
  return typeof v === 'string' ? v : fallbackStr;
}

function pickLocalizedField(source, fieldName, fallback = '') {
  const fallbackStr = typeof fallback === 'string' ? fallback : '';
  const lang = currentLang();
  if (window.CELanguage?.pickLocalizedField) {
    const picked = window.CELanguage.pickLocalizedField(source, fieldName, lang, fallbackStr);
    return typeof picked === 'string' ? picked : fallbackStr;
  }
  if (!source || !fieldName) return fallbackStr;
  if (source[fieldName] && typeof source[fieldName] === 'object' && !Array.isArray(source[fieldName])) {
    const picked = pickI18nValue(source[fieldName], '');
    if (picked) return picked;
  }
  const chain = lang === 'pl' ? ['pl', 'en'] : lang === 'he' ? ['he', 'en', 'pl'] : ['en', 'pl'];
  for (const code of chain) {
    const value = source[`${fieldName}_${code}`] || (code === 'pl' ? source[fieldName] : '');
    if (value && String(value).trim()) return String(value);
  }
  return fallbackStr;
}

function planText(pl, en) {
  return currentLang() === 'pl' ? pl : en;
}

function normalizeStr(v) {
  return String(v || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function cityKey(v) {
  const s = normalizeStr(v);
  if (!s) return '';
  if (s.includes('paphos') || s.includes('pafos') || s.includes('πάφος')) return 'paphos';
  if (s.includes('larnaca') || s.includes('larnaka') || s.includes('λάρνακα') || s.includes('lάρνακα')) return 'larnaca';
  if (s.includes('limassol') || s.includes('lemesos') || s.includes('lemessos') || s.includes('λιμεσός')) return 'limassol';
  if (s.includes('nicosia') || s.includes('lefkosia') || s.includes('λευκωσία')) return 'nicosia';
  if (s.includes('ayia napa') || s.includes('agia napa') || s.includes('napa')) return 'ayia napa';
  if (s.includes('protaras') || s.includes('paralimni')) return 'protaras';
  return s;
}

function cityMatches(a, b) {
  const aa = cityKey(a);
  const bb = cityKey(b);
  if (!aa || !bb) return false;
  return aa === bb || aa.includes(bb) || bb.includes(aa);
}

function isAllCitiesLabel(v) {
  const s = normalizeStr(v);
  if (!s) return false;
  return s === 'all cities' || s === 'all city' || s === 'wszystkie miasta';
}

function cityToCarLocation(city) {
  const c = normalizeStr(city);
  if (!c) return null;
  if (c.includes('paphos') || c.includes('pafos') || c.includes('πάφος')) return 'paphos';
  if (c.includes('larnaca') || c.includes('larnaka') || c.includes('lάρνακα')) return 'larnaca';
  if (c.includes('ayia napa') || c.includes('agia napa') || c.includes('napa')) return 'larnaca';
  if (c.includes('protaras') || c.includes('paralimni')) return 'larnaca';
  return null;
}

function carPickupFeeForCity(city) {
  const raw = cityKey(city);
  const k = String(raw || '').trim().toLowerCase().replace(/\s+/g, '-');
  if (!k) return 0;
  if (k === 'nicosia' || k === 'ayia-napa') return 15;
  if (k === 'protaras' || k === 'limassol') return 20;
  if (k === 'paphos') return 40;
  return 0;
}

function getCityForDayIndex(idx) {
  const want = Number(idx);
  if (!Number.isFinite(want) || want <= 0) return '';
  for (const d of planDaysById.values()) {
    if (Number(d?.day_index) === want) return String(d?.city || '').trim();
  }
  return '';
}

function getCatalogContext() {
  const selectedDayId = lastSelectedDayIdForCatalog || '';
  const day = selectedDayId ? planDaysById.get(selectedDayId) : null;
  const city = (currentPlan?.base_city || day?.city || '').trim();
  const includeNorth = !!currentPlan?.include_north;
  return { city, includeNorth };
}

function getTripTitle(trip) {
  if(trip?.title?.[currentLang()])return trip.title[currentLang()];
  if (typeof window.getTripName === 'function') return window.getTripName(trip);
  return pickLocalizedField(trip, 'title', trip?.slug || t('plan.ui.itemType.trip', 'Trip'));
}

function getTripDescriptionText(trip) {
  if (!trip || typeof trip !== 'object') return '';
  {
    const direct = pickLocalizedField(trip, 'description', '');
    if (direct && String(direct).trim()) return String(direct);
  }
  const parseI18nString = (maybeJsonStr) => {
    if (typeof maybeJsonStr !== 'string') return null;
    const s = String(maybeJsonStr || '').trim();
    if (!s) return null;
    if (!(s.startsWith('{') || s.startsWith('['))) return null;
    try {
      const parsed = JSON.parse(s);
      if (parsed && typeof parsed === 'object') return parsed;
    } catch (_) {}
    return null;
  };
  let windowFallback = '';
  if (typeof window.getTripDescription === 'function') {
    const d = window.getTripDescription(trip);
    if (d && String(d).trim()) {
      const parsed = parseI18nString(d);
      if (parsed && typeof parsed === 'object') {
        const picked = pickI18nValue(parsed, '');
        if (picked && String(picked).trim()) return String(picked);
      }
      windowFallback = String(d);
    }
  }
  const descObjRaw = trip.description_i18n || trip.description;
  const descObj =
    (descObjRaw && typeof descObjRaw === 'object')
      ? descObjRaw
      : parseI18nString(descObjRaw);
  if (descObj && typeof descObj === 'object') {
    const d = pickI18nValue(descObj, '');
    if (d && String(d).trim()) return String(d);
  }
  if (typeof trip.description === 'string') {
    const parsed = parseI18nString(trip.description);
    if (parsed && typeof parsed === 'object') {
      const d = pickI18nValue(parsed, '');
      if (d && String(d).trim()) return String(d);
    }
    return trip.description || windowFallback;
  }
  return windowFallback || '';
}

function getHotelTitle(hotel) {
  if(hotel?.title?.[currentLang()])return hotel.title[currentLang()];
  if (typeof window.getHotelName === 'function') return window.getHotelName(hotel);
  return pickLocalizedField(hotel, 'title', hotel?.slug || t('plan.ui.itemType.hotel', 'Hotel'));
}

function getHotelDescriptionText(hotel) {
  if (!hotel || typeof hotel !== 'object') return '';
  {
    const direct = pickLocalizedField(hotel, 'description', '');
    if (direct && String(direct).trim()) return String(direct);
  }
  let windowFallback = '';
  if (typeof window.getHotelDescription === 'function') {
    const d = window.getHotelDescription(hotel);
    if (d && String(d).trim()) windowFallback = String(d);
  }
  const descObj = hotel.description_i18n || hotel.description;
  if (descObj && typeof descObj === 'object') {
    const d = pickI18nValue(descObj, '');
    if (d && String(d).trim()) return String(d);
  }
  if (typeof hotel.description === 'string') return hotel.description || windowFallback;
  return windowFallback || '';
}

function getHotelCity(hotel) {
  if (!hotel || typeof hotel !== 'object') return '';
  const raw =
    hotel.city_i18n ||
    hotel.location_i18n ||
    hotel.town_i18n ||
    hotel.area_i18n ||
    hotel.destination_i18n ||
    hotel.city ||
    hotel.location ||
    hotel.town ||
    hotel.area ||
    hotel.destination ||
    (hotel.address && typeof hotel.address === 'object' ? hotel.address.city : '') ||
    '';

  if (raw && typeof raw === 'object') {
    const picked = pickI18nValue(raw, '');
    return String(picked || '').trim();
  }
  return String(raw || '').trim();
}

function isUuid(v) {
  const s = String(v || '').trim();
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(s);
}

function getCarTitle(car) {
  if (typeof window.getCarName === 'function') return window.getCarName(car);
  return pickLocalizedField(car, 'car_model', '')
    || pickLocalizedField(car, 'car_type', '')
    || t('plan.ui.itemType.car', 'Car');
}

function getCarDescription(car) {
  if (!car || typeof car !== 'object') return '';
  {
    const direct = pickLocalizedField(car, 'description', '');
    if (direct && String(direct).trim()) return String(direct);
  }
  return pickI18nValue(car?.description_i18n, car?.description || '');
}

function getPoiTitle(poi) {
  if(currentLang()==='en'){
    const fixes={'Wąwóz Avakas – wejście zachodnie':'Avakas Gorge – West Entrance','Miejskie Akwarium w Limassol':'Limassol Municipal Aquarium','Muzeum Archeologiczne w Nikozji':'Archaeological Museum in Nicosia'};
    const title=(poi?.raw||poi)?.name_i18n?.en;
    if(Object.hasOwn(fixes,title))return fixes[title];
  }
  const raw = poi && typeof poi === 'object' && poi.raw && typeof poi.raw === 'object' ? poi.raw : null;
  {
    const translatedValue=(raw || poi)?.name_i18n?.[currentLang()];
    if(typeof translatedValue==='string' && translatedValue.trim())return translatedValue.trim();
    const direct = pickLocalizedField(raw || poi, 'name', '');
    if (direct && String(direct).trim()) return String(direct);
  }
  const name = pickI18nValue((raw && raw.name_i18n) || poi?.name_i18n, (raw && raw.name) || poi?.name || t('plan.ui.itemType.poiShort', 'POI'));
  return name || t('plan.ui.itemType.poiShort', 'POI');
}

function getPoiDescription(poi) {
  if(currentLang()==='en'){
    const fixes={'Wąwóz Avakas – wejście zachodnie':'An alternative entrance to Avakas Gorge with a quieter hiking trail and different rock formations.','Miejskie Akwarium w Limassol':'A small educational aquarium showcasing local marine life and conservation programmes.','Muzeum Archeologiczne w Nikozji':'A collection of artefacts tracing the history of Cyprus from prehistoric times to the Middle Ages.'};
    const title=(poi?.raw||poi)?.name_i18n?.en;
    if(Object.hasOwn(fixes,title))return fixes[title];
  }
  const raw = poi && typeof poi === 'object' && poi.raw && typeof poi.raw === 'object' ? poi.raw : null;
  {
    const translatedValue=(raw || poi)?.description_i18n?.[currentLang()];
    if(typeof translatedValue==='string' && translatedValue.trim())return translatedValue.trim();
    const direct = pickLocalizedField(raw || poi, 'description', '');
    if (direct && String(direct).trim()) return String(direct);
  }
  return pickI18nValue((raw && raw.description_i18n) || poi?.description_i18n, (raw && raw.description) || poi?.description || '');
}

function placeIcon(poi) {
  const icon=poi?.category_icon || '📍';
  const label=(currentLang()==='pl' && poi?.category_name_pl) || poi?.category_name_en;
  const accessible=label && label!==poi?.category
    ? `role="img" aria-label="${escapeHtml(label)}"` : 'aria-hidden="true"';
  return `<span class="tripCategoryIcon" ${accessible}>${escapeHtml(icon)}</span> `;
}

function getPoiCategory(poi) {
  const raw = poi && typeof poi === 'object' && poi.raw && typeof poi.raw === 'object' ? poi.raw : null;
  {
    const direct = pickLocalizedField(raw || poi, 'category', '');
    if (direct && String(direct).trim()) return String(direct);
  }
  const val =
    pickI18nValue((raw && raw.category_i18n) || poi?.category_i18n, (raw && raw.category) || poi?.category || '') ||
    String((raw && (raw.area || raw.region || raw.city_area)) || poi?.area || poi?.region || '').trim();
  return String(val || '').trim();
}

function getItemSourceRef(it) {
  if (!it) return null;
  const refId = it?.ref_id != null ? String(it.ref_id) : '';
  if (refId) return refId;
  const d = it?.data && typeof it.data === 'object' ? it.data : null;
  const sourceId = d && d.source_id != null ? String(d.source_id) : '';
  return sourceId || null;
}

function resolveCatalogEntryForItem(it) {
  const itemType = String(it?.item_type || '').trim();
  const ref = getItemSourceRef(it);
  if (!ref) return null;

  if (itemType === 'trip') return catalogData.trips.find((x) => String(x?.id) === ref) || null;
  if (itemType === 'hotel') return catalogData.hotels.find((x) => String(x?.id) === ref) || null;
  if (itemType === 'car') return catalogData.cars.find((x) => String(x?.id) === ref) || null;
  if (itemType === 'poi') return catalogData.pois.find((x) => String(x?.id) === ref) || null;
  if (itemType === 'recommendation') return catalogData.recommendations.find((x) => String(x?.id) === ref) || null;
  return null;
}

function resolveItemDisplay(it) {
  const d = it?.data && typeof it.data === 'object' ? it.data : {};
  const itemType = String(it?.item_type || '').trim();
  const src = resolveCatalogEntryForItem(it);

  const currency = (currentPlan?.currency || 'EUR').toUpperCase();
  const party = getPartyForPlan(currentPlan);
  const people = Math.max(1, Number(currentPlan?.people_count || (party.adults + party.children) || 1) || 1);
  const rangeStart = Number(d.range_start_day_index || 0) || 0;
  const rangeEnd = Number(d.range_end_day_index || 0) || 0;
  const rangeDays = rangeStart > 0 && rangeEnd > 0 ? Math.max(1, Math.abs(rangeEnd - rangeStart) + 1) : 1;

  if(rideItem(it))return {title:d.title,subtitle:d.travelTime,description:translated('Pasażerowie','Passengers','נוסעים')+' · '+d.extras.passengers,price:formatMoney(d.total,'EUR'),url:rideLink(it)};
  if (itemType === 'trip' && src) {
    const total = calcTripTotal(src, d.options || { adults: party.adults, children: party.children, hours: 1, days: 1 });
    return {
      title: getTripTitle(src),
      subtitle: String(src?.start_city || '').trim(),
      description: getTripDescriptionText(src),
      url: d.url ? String(d.url) : (src?.slug ? `trip.html?slug=${encodeURIComponent(String(src.slug))}` : ''),
      price: total ? String(formatMoney(total, currency)).trim() : '',
      image: String(d.image || getServiceImageUrl('trip', src) || '').trim(),
    };
  }

  if (itemType === 'hotel' && src) {
    const nights = Math.max(1, rangeDays - 1);
    const arrivalDate = getPlanDateByDayIndex(rangeStart);
    const res = isPlannerHotelDisplayOnly(src) ? null : hotelPricingEngine?.calculateHotelPrice
      ? hotelPricingEngine.calculateHotelPrice(src || {}, d.options?.adults ? d.options.adults+(d.options.children||0) : people, nights, { arrivalDate })
      : calculateHotelPrice(src || {}, d.options?.adults ? d.options.adults+(d.options.children||0) : people, nights);
    const total = Number(res?.total || 0) || 0;
    const slug = src?.slug ? String(src.slug) : '';
    const urlFallback = slug ? `hotel.html?slug=${encodeURIComponent(slug)}` : 'hotels.html';
    return {
      title: getHotelTitle(src),
      subtitle: getHotelCity(src),
      description: getHotelDescriptionText(src),
      url: String(d.url || urlFallback).trim(),
      price: isPlannerHotelDisplayOnly(src) ? translated('Tylko do wglądu','Information only','לצפייה בלבד') : total ? String(formatMoney(total, currency)).trim() : '',
      image: String(d.image || getServiceImageUrl('hotel', src) || '').trim(),
    };
  }

  if (itemType === 'car' && src) {
    const location = String(src?.location || '').trim();
    const pickupCity = String(d.pickup_city || '').trim() || getCityForDayIndex(rangeStart);
    const subtitleLocation = pickupCity || location;
    const north = src?.north_allowed ? t('plan.ui.catalog.northOk', 'north ok') : '';
    const total = d.plan_quote?.total ?? calcCarTotal(src || {}, { location: pickupCity || src?.location, days: Math.max(1,rangeDays-1) });
    const computed = total ? String(formatMoney(total, currency)).trim() : '';
    const from = getCarFromPricePerDay(src);
    const fromOnly = from != null ? `${Number(from).toFixed(0)}€ ${t('plan.ui.pricing.perDay', '/ day')}` : '';
    return {
      title: getCarTitle(src),
      subtitle: [subtitleLocation, north].filter(Boolean).join(' • '),
      description: getCarDescription(src),
      url: String(d.url || getCarLink(src) || '').trim(),
      price: String(computed || d.price || fromOnly).trim(),
      image: String(d.image || getServiceImageUrl('car', src) || '').trim(),
    };
  }

  if (itemType === 'poi' && src) {
    const urlFallback =
      src?.google_url ||
      src?.google_maps_url ||
      (src?.lat != null && src?.lng != null ? `https://www.google.com/maps?q=${src.lat},${src.lng}` : '');
    return {
      title: getPoiTitle(src),
      subtitle: '',
      description: getPoiDescription(src),
      url: String(d.url || urlFallback || '').trim(),
      price: String(d.price || '').trim(),
      image: String(d.image || getServiceImageUrl('poi', src) || '').trim(),
    };
  }

  if (itemType === 'recommendation' && src) {
    const title = pickLocalizedField(src, 'title', '');
    const description = pickLocalizedField(src, 'description', '');
    const discountText = pickLocalizedField(src, 'discount_text', '');

    const lat = src?.latitude != null ? Number(src.latitude) : (src?.lat != null ? Number(src.lat) : null);
    const lng = src?.longitude != null ? Number(src.longitude) : (src?.lng != null ? Number(src.lng) : null);
    const mapsFallback = Number.isFinite(lat) && Number.isFinite(lng) ? `https://www.google.com/maps?q=${lat},${lng}` : '';
    const mapsUrl = String(src?.google_url || src?.google_maps_url || mapsFallback || '').trim();
    const websiteUrl = String(src?.website_url || src?.url || '').trim();
    const url = String(d.url || mapsUrl || websiteUrl || '').trim();

    const cat = src?.recommendation_categories && typeof src.recommendation_categories === 'object' ? src.recommendation_categories : {};
    const catName = pickLocalizedField(cat, 'name', '');
    const catIcon = cat?.icon || '📍';
    const subtitle = [catIcon, catName].filter(Boolean).join(' ').trim();

    return {
      title: String(title || '').trim(),
      subtitle: subtitle,
      description: String(description || '').trim(),
      url,
      price: String(discountText || d.price || '').trim(),
      image: String(d.image || getServiceImageUrl('recommendation', src) || '').trim(),
    };
  }

  return {
    title: String(d.title || '').trim(),
    subtitle: String(d.subtitle || '').trim(),
    description: String(d.description || '').trim(),
    url: String(d.url || '').trim(),
    price: String(d.price || '').trim(),
    image: String(d.image || '').trim(),
  };
}

function getServiceImageUrl(type, obj) {
  try {
    const photos = obj && Array.isArray(obj.photos) ? obj.photos : null;
    const gallery = obj && Array.isArray(obj.gallery) ? obj.gallery : null;
    const direct = obj && (obj.cover_image_url || obj.main_image_url || obj.image_url || obj.thumbnail_url || obj.main_image_url || obj.featured_image_url || obj.photo_url || obj.image || obj.cover || obj.thumbnail);
    const arrFirst = (photos && photos[0]) || (gallery && gallery[0]) || null;
    const val = direct || arrFirst;
    return val ? String(val) : '';
  } catch (_) {
    return '';
  }
}

function getServiceImageUrls(type, obj) {
  try {
    const urls = [];
    const direct = obj && (obj.cover_image_url || obj.main_image_url || obj.featured_image_url || obj.image_url || obj.thumbnail_url || obj.photo_url || obj.image || obj.cover || obj.thumbnail);
    if (direct) urls.push(String(direct));

    const photos = obj && Array.isArray(obj.photos) ? obj.photos : null;
    const gallery = obj && Array.isArray(obj.gallery) ? obj.gallery : null;
    const extras = (photos || []).concat(gallery || []);
    extras.forEach((u) => {
      if (!u) return;
      urls.push(String(u));
    });

    const seen = new Set();
    return urls
      .map((u) => String(u).trim())
      .filter(Boolean)
      .filter((u) => {
        const key = u;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 12);
  } catch (_) {
    return [];
  }
}

function renderGalleryHtml(urls, { alt = '' } = {}) {
  const list = Array.isArray(urls) ? urls.filter(Boolean) : [];
  if (!list.length) return '';
  return `
    <div class="ce-detail-gallery" role="group" aria-label="Gallery">
      ${list
        .map(
          (u) =>
            `<button type="button" class="ce-detail-gallery__item" data-ce-gallery-item="1"><img src="${escapeHtml(
              u
            )}" alt="${escapeHtml(alt)}" loading="lazy" /></button>`
        )
        .join('')}
    </div>
  `;
}

let ceLightboxState = { urls: [], index: 0 };

function ensureCeLightbox() {
  if (typeof document === 'undefined') return null;
  let root = document.getElementById('ceLightbox');
  if (root) return root;
  root = document.createElement('div');
  root.id = 'ceLightbox';
  root.hidden = true;
  root.innerHTML = `
    <div class="ce-lightbox__backdrop" data-ce-lightbox-close="1"></div>
    <div class="ce-lightbox__panel" role="dialog" aria-modal="true">
      <button type="button" class="ce-lightbox__close" aria-label="${translated('Zamknij','Close','סגירה')}" data-ce-lightbox-close="1">×</button>
      <button type="button" class="ce-lightbox__nav ce-lightbox__prev" aria-label="${translated('Poprzednie','Previous','הקודם')}" data-ce-lightbox-prev="1">‹</button>
      <button type="button" class="ce-lightbox__nav ce-lightbox__next" aria-label="${translated('Następne','Next','הבא')}" data-ce-lightbox-next="1">›</button>
      <img class="ce-lightbox__img" alt="" />
    </div>
  `;
  document.body.appendChild(root);

  const close = () => {
    root.hidden = true;
    document.body.classList.remove('ce-lightbox-open');
  };
  const show = () => {
    const img = root.querySelector('.ce-lightbox__img');
    if (!(img instanceof HTMLImageElement)) return;
    const u = ceLightboxState.urls[ceLightboxState.index] || '';
    img.src = u;
  };

  root.addEventListener('click', (e) => {
    const t = e.target;
    if (!(t instanceof HTMLElement)) return;
    if (t.closest('[data-ce-lightbox-close]')) {
      close();
      return;
    }
    if (t.closest('[data-ce-lightbox-prev]')) {
      if (ceLightboxState.urls.length) {
        ceLightboxState.index = (ceLightboxState.index - 1 + ceLightboxState.urls.length) % ceLightboxState.urls.length;
        show();
      }
      return;
    }
    if (t.closest('[data-ce-lightbox-next]')) {
      if (ceLightboxState.urls.length) {
        ceLightboxState.index = (ceLightboxState.index + 1) % ceLightboxState.urls.length;
        show();
      }
      return;
    }
  });

  document.addEventListener('keydown', (e) => {
    if (root.hidden) return;
    if (e.key === 'Escape') {
      close();
      return;
    }
    if (e.key === 'ArrowLeft') {
      if (ceLightboxState.urls.length) {
        ceLightboxState.index = (ceLightboxState.index - 1 + ceLightboxState.urls.length) % ceLightboxState.urls.length;
        show();
      }
      return;
    }
    if (e.key === 'ArrowRight') {
      if (ceLightboxState.urls.length) {
        ceLightboxState.index = (ceLightboxState.index + 1) % ceLightboxState.urls.length;
        show();
      }
    }
  });

  root.__ceShow = show;
  return root;
}

let ceLightboxWired = false;

function wireCeLightboxDelegation() {
  if (ceLightboxWired) return;
  ceLightboxWired = true;

  document.addEventListener('click', (e) => {
    const t = e.composedPath()[0];
    if (!(t instanceof HTMLElement)) return;

    const coverBtn = t.closest('[data-ce-lightbox-urls]');
    if (coverBtn instanceof HTMLElement) {
      const rawUrls = coverBtn.getAttribute('data-ce-lightbox-urls') || '';
      if (rawUrls) {
        try {
          const decoded = decodeURIComponent(rawUrls);
          const urls = JSON.parse(decoded);
          const idx = Number(coverBtn.getAttribute('data-ce-lightbox-index') || 0) || 0;
          if (Array.isArray(urls) && urls.length) {
            ceLightboxState = { urls: urls.map((u) => String(u || '')).filter(Boolean), index: Math.max(0, Math.min(idx, urls.length - 1)) };
            const lb = ensureCeLightbox();
            if (!lb) return;
            document.body.classList.add('ce-lightbox-open');
            lb.hidden = false;
            if (typeof lb.__ceShow === 'function') lb.__ceShow();
            return;
          }
        } catch (_) {
          // ignore
        }
      }
    }

    const btn = t.closest('[data-ce-gallery-item]');
    if (!(btn instanceof HTMLElement)) return;
    const gallery = btn.closest('.ce-detail-gallery');
    if (!(gallery instanceof HTMLElement)) return;
    const imgs = Array.from(gallery.querySelectorAll('img'));
    const urls = imgs.map((im) => (im instanceof HTMLImageElement ? im.currentSrc || im.src : '')).filter(Boolean);
    if (!urls.length) return;
    const clickedImg = btn.querySelector('img');
    const clickedSrc = clickedImg instanceof HTMLImageElement ? (clickedImg.currentSrc || clickedImg.src) : '';
    let idx = clickedSrc ? urls.indexOf(clickedSrc) : -1;
    if (idx < 0) idx = 0;
    ceLightboxState = { urls, index: idx };
    const lb = ensureCeLightbox();
    if (!lb) return;
    document.body.classList.add('ce-lightbox-open');
    lb.hidden = false;
    if (typeof lb.__ceShow === 'function') lb.__ceShow();
  });
}

function renderDetailsHtml(type, src, resolved, inline=false) {
  const safeType = String(type || '').trim();
  const s = src && typeof src === 'object' ? src : {};
  const r = resolved && typeof resolved === 'object' ? resolved : {};
  const title = String(r.title || '').trim();
  const desc = inline && r.description===title ? '' : String(r.description || '').trim();

  const techDetails = (rowsHtml) => {
    const inner = String(rowsHtml || '').trim();
    if (!inner) return '';
    if(inline)return inner;
    const label = t('plan.ui.details.technical', 'Technical details');
    return `<details class="ce-detail-tech"><summary>${escapeHtml(label)}</summary><div class="ce-detail-tech__body">${inner}</div></details>`;
  };

  const kv = (label, value) => {
    const v = String(value || '').trim();
    if (!v) return '';
    return `<div class="ce-detail-row"><div class="ce-detail-row__k">${escapeHtml(label)}</div><div class="ce-detail-row__v">${escapeHtml(v)}</div></div>`;
  };

  const list = (label, arr) => {
    const items = Array.isArray(arr) ? arr.map((x) => String(x || '').trim()).filter(Boolean) : [];
    if (!items.length) return '';
    return `
      <div class="ce-detail-row">
        <div class="ce-detail-row__k">${escapeHtml(label)}</div>
        <div class="ce-detail-row__v">
          <div class="ce-detail-chips">${items.map((x) => `<span class="ce-detail-chip">${escapeHtml(x)}</span>`).join('')}</div>
        </div>
      </div>
    `;
  };

  const images = getServiceImageUrls(safeType, s);
  const gallery = renderGalleryHtml(inline ? images.filter(url=>url!==r.image) : images, { alt: title });

  if (safeType === 'car') {
    const features = (typeof window !== 'undefined' && typeof window.getCarFeatures === 'function') ? window.getCarFeatures(s) : (Array.isArray(s.features) ? s.features : []);
    const model = (typeof window !== 'undefined' && typeof window.getCarName === 'function') ? window.getCarName(s) : String(s.car_model || '');
    const carType = (typeof window !== 'undefined' && typeof window.getCarType === 'function') ? window.getCarType(s) : pickI18nValue(s.car_type,s.car_type);
    const from = getCarFromPricePerDay(s);
    const fromText = from != null ? `${Number(from).toFixed(0)}€ ${t('plan.ui.pricing.perDay', '/ day')}` : '';
    return `
      ${gallery}
      ${desc ? `<div class="ce-detail-desc">${escapeHtml(desc)}</div>` : ''}
      <div class="ce-detail-grid">
        ${inline ? '' : kv(t('plan.ui.details.location', 'Location'), s.location)}
        ${inline ? '' : kv(t('plan.ui.details.fromPrice', 'From'), fromText)}
        ${inline ? '' : kv(t('plan.ui.details.model', 'Model'), model)}
        ${kv(t('plan.ui.details.type', 'Type'), carType)}
        ${kv(t('plan.ui.details.deposit', 'Deposit'), s.deposit)}
        ${kv(t('plan.ui.details.transmission', 'Transmission'), s.transmission || s.gearbox)}
        ${kv(t('plan.ui.details.fuel', 'Fuel'), s.fuel)}
        ${kv(t('plan.ui.details.seats', 'Seats'), s.seats)}
      </div>
      ${list(t('plan.ui.details.features', 'Features'), features)}
    `;
  }

  if (safeType === 'hotel') {
    const city = getHotelCity(s);
    const descTitle = t('plan.ui.details.descriptionTitle', 'Description');
    const descHtml = desc ? escapeHtml(desc).replace(/\n/g, '<br/>') : '';
    const amenitiesHtml = renderHotelAmenitiesChips(s);
    return `
      ${gallery}
      ${inline ? '' : `<div class="ce-hotel-head">
        ${title ? `<div class="ce-hotel-title">${escapeHtml(title)}</div>` : ''}
        ${city ? `<div class="ce-hotel-city">${escapeHtml(city)}</div>` : ''}
      </div>`}
      ${descHtml ? `<div class="ce-hotel-section"><div class="ce-hotel-section__title">${escapeHtml(descTitle)}</div><div class="ce-detail-desc">${descHtml}</div></div>` : ''}
      ${amenitiesHtml}
    `;
  }

  if (safeType === 'trip') {
    const duration = s.duration || s.duration_hours || s.duration_label;
    const startCity = s.start_city || s.city;
    const includes = s.includes || s.included || s.inclusions;
    const excludes = s.excludes || s.not_included || s.exclusions;
    const descTitle = t('plan.ui.details.descriptionTitle', 'Description');
    const descHtml = desc ? escapeHtml(desc).replace(/\n/g, '<br/>') : '';
    return `
      ${gallery}
      ${descHtml ? `<div class="ce-detail-section"><div class="ce-detail-section__title">${escapeHtml(descTitle)}</div><div class="ce-detail-desc">${descHtml}</div></div>` : ''}
      <div class="ce-detail-grid">
        ${inline ? '' : kv(t('plan.ui.details.startCity', 'Start city'), startCity)}
        ${kv(t('plan.ui.details.duration', 'Duration'), duration)}
        ${inline ? '' : kv(t('plan.ui.details.price', 'Price'), r.price)}
      </div>
      ${typeof includes === 'string' && includes.trim() ? `<div class="ce-detail-section"><div class="ce-detail-section__title">${escapeHtml(t('plan.ui.details.included', 'Included'))}</div><div class="ce-detail-desc">${escapeHtml(includes)}</div></div>` : ''}
      ${typeof excludes === 'string' && excludes.trim() ? `<div class="ce-detail-section"><div class="ce-detail-section__title">${escapeHtml(t('plan.ui.details.notIncluded', 'Not included'))}</div><div class="ce-detail-desc">${escapeHtml(excludes)}</div></div>` : ''}
    `;
  }

  if (safeType === 'recommendation') {
    const rawPromo = String(s?.promo_code || '').trim();
    const discountText = String(pickLocalizedField(s, 'discount_text', '')).trim();

    const cat = s?.recommendation_categories && typeof s.recommendation_categories === 'object' ? s.recommendation_categories : {};
    const catName = String(pickLocalizedField(cat, 'name', '')).trim();
    const catIcon = String(cat?.icon || '').trim();
    const catLabel = [catIcon, catName].filter(Boolean).join(' ').trim();

    const lat = s?.latitude != null ? Number(s.latitude) : (s?.lat != null ? Number(s.lat) : null);
    const lng = s?.longitude != null ? Number(s.longitude) : (s?.lng != null ? Number(s.lng) : null);
    const mapsFallback = Number.isFinite(lat) && Number.isFinite(lng) ? `https://www.google.com/maps?q=${lat},${lng}` : '';
    const mapsUrl = String(s?.google_url || s?.google_maps_url || mapsFallback || '').trim();
    const websiteUrl = String(s?.website_url || r?.url || '').trim();

    const showCodeLabel = t('plan.ui.recommendations.showCode', planText('Pokaż kod', 'Show code'));
    const mapsLabel = t('plan.ui.recommendations.openMaps', planText('Otwórz w mapach', 'Open in maps'));
    const openLabel = t('plan.ui.common.open', 'Open');

    const promoHtml = rawPromo && discountText
      ? `
        <div class="rec-card-promo" data-rec-card="1">
          <div class="rec-card-promo-label">${escapeHtml(discountText)}</div>
          <div class="rec-card-promo-code" data-rec-promo-code="1" data-visible="0"></div>
          <button type="button" class="rec-btn rec-btn-secondary" data-rec-promo-btn="${escapeHtml(rawPromo)}">${escapeHtml(showCodeLabel)}</button>
        </div>
      `
      : '';

    const links = `
      <div class="ce-detail-actions">
        ${mapsUrl ? `<a href="${escapeHtml(mapsUrl)}" target="_blank" rel="noopener" class="btn btn-sm ce-detail-actionbtn">${escapeHtml(mapsLabel)}</a>` : ''}
        ${websiteUrl ? `<a href="${escapeHtml(websiteUrl)}" target="_blank" rel="noopener" class="btn btn-sm ce-detail-actionbtn">${escapeHtml(openLabel)}</a>` : ''}
      </div>
    `;

    const tech = techDetails(
      `${Number.isFinite(lat) && Number.isFinite(lng) ? kv(t('plan.ui.details.coordinates', 'Coordinates'), `${lat}, ${lng}`) : ''}`
    );

    return `
      ${gallery}
      ${desc ? `<div class="ce-detail-desc">${escapeHtml(desc)}</div>` : ''}
      ${catLabel ? `<div class="ce-detail-badges"><span class="ce-detail-badge">${escapeHtml(catLabel)}</span></div>` : ''}
      ${promoHtml}
      ${links}
      ${tech}
    `;
  }

  // POI + fallback
  const poiCategory = getPoiCategory(s);
  const tech = techDetails(`${s?.lat != null && s?.lng != null ? kv(t('plan.ui.details.coordinates', 'Coordinates'), `${s.lat}, ${s.lng}`) : ''}`);
  return `
    ${gallery}
    ${desc ? `<div class="ce-detail-desc">${escapeHtml(desc)}</div>` : ''}
    ${!inline && poiCategory ? `<div class="ce-detail-badges"><span class="ce-detail-badge">${escapeHtml(poiCategory)}</span></div>` : ''}
    ${tech}
  `;
}

function renderExpandablePanel({ panelId, type, src, resolved, open = false }) {
  const pid = String(panelId || '').trim();
  if (!pid) return '';
  const content = renderDetailsHtml(type, src, resolved);
  if (!String(content || '').trim()) return '';

  const safeType = String(type || '').trim();
  const typeLabel = safeType ? getServiceTypeLabel(safeType) : '';
  const title = String(resolved?.title || '').trim();
  const head = (typeLabel || title)
    ? `<div class="ce-detail-head"><span class="ce-detail-head__type">${escapeHtml(typeLabel || '')}</span>${title ? `<span class="ce-detail-head__title">${escapeHtml(title)}</span>` : ''}</div>`
    : '';

  const isOpen = !!open;
  return `
    <div class="ce-expand" data-expand-wrap="1">
      <button type="button" class="ce-expand-btn" data-expand-toggle="${escapeHtml(pid)}" aria-expanded="${isOpen ? 'true' : 'false'}">
        <span>${escapeHtml(t('plan.ui.common.moreInfo', 'More info'))}</span>
        <span class="ce-expand-btn__icon" aria-hidden="true">${isOpen ? '−' : '+'}</span>
      </button>
      <div id="${escapeHtml(pid)}" class="ce-expand-panel${isOpen ? ' ce-expand-panel--open' : ''}"${isOpen ? '' : ' hidden'} style="${isOpen ? 'max-height:none;' : ''}">
        <div class="ce-expand-panel__inner">
          ${head}
          ${content}
        </div>
      </div>
    </div>
  `;
}

function calcTripTotal(trip, { adults = 1, children = 0, hours = 1, days = 1 } = {}) {
  adults = Number(adults || 0) || 0;
  children = Number(children || 0) || 0;
  hours = Number(hours || 0) || 0;
  days = Number(days || 0) || 0;

  const pm = trip?.pricing_model || 'per_person';
  if (pm === 'per_person') {
    const per = Number(trip?.price_per_person || 0) || 0;
    return per * (adults + children);
  }
  if (pm === 'base_plus_extra') {
    const base = Number(trip?.price_base || 0) || 0;
    const included = Number(trip?.included_people || 0) || 0;
    const extra = Number(trip?.price_extra_person || 0) || 0;
    const totalPeople = adults + children;
    const extraPeople = Math.max(0, totalPeople - included);
    return base + extraPeople * extra;
  }
  if (pm === 'per_hour') {
    const hourly = Number(trip?.price_base || trip?.hourly_rate || 0) || 0;
    const minH = Number(trip?.min_hours || 1) || 1;
    const billable = Math.max(minH, hours || 0);
    return billable * hourly;
  }
  if (pm === 'per_day') {
    const daily = Number(trip?.price_base || trip?.daily_rate || 0) || 0;
    const billableDays = Math.max(1, days || 0);
    return billableDays * daily;
  }
  return Number(trip?.price_base || 0) || Number(trip?.price_per_person || 0) || 0;
}

function calculateHotelPrice(hotel, persons, nights) {
  if (isPlannerHotelDisplayOnly(hotel)) return { total: null, displayOnly: true };
  if (hotelPricingEngine?.calculateHotelPrice) {
    return hotelPricingEngine.calculateHotelPrice(hotel, persons, nights);
  }
  const model = hotel?.pricing_model || 'per_person_per_night';
  const tiers = hotel?.pricing_tiers?.rules || [];
  if (!tiers.length) return { total: 0, pricePerNight: 0, billableNights: nights, tier: null };

  persons = Number(persons) || 1;
  nights = Number(nights) || 1;

  const findTierByPersons = () => {
    let rule = tiers.find((r) => Number(r.persons) === persons);
    if (rule) return rule;
    const lowers = tiers.filter((r) => Number(r.persons) <= persons);
    if (lowers.length) {
      return lowers.sort((a, b) => Number(b.persons) - Number(a.persons))[0];
    }
    return null;
  };

  const findBestTierByNights = () => {
    const matching = tiers
      .filter((r) => !r.min_nights || Number(r.min_nights) <= nights)
      .sort((a, b) => (Number(b.min_nights) || 0) - (Number(a.min_nights) || 0));
    return matching[0] || tiers[0];
  };

  const findBestTierByPersonsAndNights = () => {
    let personTiers = tiers.filter((r) => Number(r.persons) === persons);
    if (!personTiers.length) {
      const lowers = tiers.filter((r) => Number(r.persons) <= persons);
      if (lowers.length) {
        const maxPersons = Math.max(...lowers.map((r) => Number(r.persons)));
        personTiers = lowers.filter((r) => Number(r.persons) === maxPersons);
      }
    }
    if (!personTiers.length) return null;
    const matching = personTiers
      .filter((r) => !r.min_nights || Number(r.min_nights) <= nights)
      .sort((a, b) => (Number(b.min_nights) || 0) - (Number(a.min_nights) || 0));
    return matching[0] || personTiers[0];
  };

  let rule = null;
  switch (model) {
    case 'flat_per_night':
      rule = findBestTierByNights();
      break;
    case 'tiered_by_nights':
      rule = findBestTierByPersonsAndNights();
      break;
    case 'per_person_per_night':
    case 'category_per_night':
    default:
      rule = findBestTierByPersonsAndNights();
      break;
  }

  if (!rule) {
    rule = tiers.sort((a, b) => Number(a.price_per_night) - Number(b.price_per_night))[0];
  }

  const pricePerNight = Number(rule.price_per_night || 0);
  const minNights = Number(rule.min_nights || 0);
  const billableNights = minNights ? Math.max(minNights, nights) : nights;
  const total = billableNights * pricePerNight;
  return { total, pricePerNight, billableNights, tier: rule };
}

function calcCarTotal(carOffer, { location, days } = {}) {
  const fleetKey = cityKey(carOffer?.location || '');
  const pickupKey = cityKey(location || '') || fleetKey;
  const d = Math.max(1, Number(days || 0) || 1);
  const billableDays = Math.max(3, d);

  if (fleetKey === 'paphos') {
    const p3 = Number(carOffer?.price_3days || 0) || 0;
    if (billableDays === 3 && p3 > 0) return p3;

    let rate = Number(carOffer?.price_4_6days || 0) || 0;
    if (billableDays >= 7 && billableDays <= 10) rate = Number(carOffer?.price_7_10days || 0) || rate;
    if (billableDays >= 10) rate = Number(carOffer?.price_10plus_days || 0) || rate;
    if (!rate) rate = Number(carOffer?.price_per_day || 0) || 0;
    return (Number(rate) || 0) * billableDays;
  }

  const perDay =
    Number(carOffer?.price_per_day || 0) ||
    Number(carOffer?.price_10plus_days || 0) ||
    Number(carOffer?.price_7_10days || 0) ||
    Number(carOffer?.price_4_6days || 0) ||
    0;
  const base = perDay * billableDays;
  const pickupFee = carPickupFeeForCity(pickupKey);
  return base + pickupFee;
}

function getHotelMinPricePerNight(hotel) {
  if (isPlannerHotelDisplayOnly(hotel)) return window.HotelsV2SevenArchesPublicPricing?.getDisplay(hotel)?.min_nightly_rate ?? null;
  if (hotelPricingEngine?.getHotelMinPricePerNight) {
    return hotelPricingEngine.getHotelMinPricePerNight(hotel, { preferredPersons: 2 });
  }
  const rules = hotel?.pricing_tiers?.rules || [];
  if (!rules.length) return null;
  let min = Infinity;
  rules.forEach((r) => {
    const p = Number(r?.price_per_night);
    if (Number.isFinite(p) && p < min) min = p;
  });
  return Number.isFinite(min) ? min : null;
}

function getCarFromPricePerDay(carOffer) {
  const loc = String(carOffer?.location || '').toLowerCase();
  if (loc === 'paphos') {
    const from = Number(carOffer?.price_10plus_days || carOffer?.price_per_day || 0) || 0;
    return from || null;
  }
  const from =
    Number(carOffer?.price_per_day || 0) ||
    Number(carOffer?.price_10plus_days || 0) ||
    Number(carOffer?.price_7_10days || 0) ||
    Number(carOffer?.price_4_6days || 0) ||
    null;
  return from;
}

function computePlanCostSummary() {
  const currency = (currentPlan?.currency || 'EUR').toUpperCase();
  const party = getPartyForPlan(currentPlan);
  const people = Math.max(1, Number(currentPlan?.people_count || (party.adults + party.children) || 1) || 1);

  let tripsTotal = 0;
  let hotelsTotal = 0;
  let carsTotal = 0, ridesTotal = 0;

  const byRange = new Map();
  const allItems = [];
  dayItemsByDayId.forEach((items) => {
    (Array.isArray(items) ? items : []).forEach((it) => {
      if (!it || !it.item_type || it.item_type === 'note' || it.item_type === 'poi') return;
      allItems.push(it);
    });
  });

  allItems.forEach((it) => {
    const d = it?.data && typeof it.data === 'object' ? it.data : {};
    const rangeId = d.range_id ? String(d.range_id) : '';
    if (rangeId) {
      if (!byRange.has(rangeId)) byRange.set(rangeId, it);
      return;
    }

    if(rideItem(it))ridesTotal+=Number(d.total)||0;
    if (it.item_type === 'trip') {
      const ref = catalogData.trips.find((t) => String(t?.id) === String(it.ref_id)) || null;
      tripsTotal += calcTripTotal(ref || {}, d.options || { adults: party.adults, children: party.children, hours: 1, days: 1 });
    }
  });

  byRange.forEach((it) => {
    const d = it?.data && typeof it.data === 'object' ? it.data : {};
    const start = Number(d.range_start_day_index || 0) || 0;
    const end = Number(d.range_end_day_index || 0) || 0;
    const days = start > 0 && end > 0 ? Math.max(1, Math.abs(end - start) + 1) : 1;

    if (it.item_type === 'hotel') {
      const ref = catalogData.hotels.find((h) => String(h?.id) === String(it.ref_id)) || null;
      if (isPlannerHotelDisplayOnly(ref || { id: it.ref_id })) return;
      const nights = Math.max(1, days - 1);
      const arrivalDate = getPlanDateByDayIndex(start);
      const res = hotelPricingEngine?.calculateHotelPrice
        ? hotelPricingEngine.calculateHotelPrice(ref || {}, d.options?.adults ? d.options.adults+(d.options.children||0) : people, nights, { arrivalDate })
        : calculateHotelPrice(ref || {}, d.options?.adults ? d.options.adults+(d.options.children||0) : people, nights);
      hotelsTotal += Number(res.total || 0) || 0;
      return;
    }

    if (it.item_type === 'car') {
      const ref = catalogData.cars.find((c) => String(c?.id) === String(it.ref_id)) || null;
      const pickupCity = String(d.pickup_city || '').trim() || getCityForDayIndex(start);
      carsTotal += d.plan_quote?.total ?? calcCarTotal(ref || {}, { location: pickupCity || ref?.location, days:Math.max(1,days-1) });
    }
  });

  const total = tripsTotal + hotelsTotal + carsTotal + ridesTotal;
  return {
    currency,
    people,
    tripsTotal,
    hotelsTotal,
    carsTotal, ridesTotal,
    total,
  };
}

function renderPlanCostSummary() {
  const wrap = costSummaryEl();
  if (!wrap) return;
  if (!currentPlan?.id) {
    wrap.innerHTML = `<div style="color:#64748b;">${escapeHtml(t('plan.cost.empty', 'Select a plan and add services to see totals.'))}</div>`;
    return;
  }

  const s = computePlanCostSummary();
  wrap.innerHTML = `
    <div style="display:flex; justify-content:space-between; gap:0.75rem;"><span style="color:#64748b;">${escapeHtml(t('plan.ui.cost.trips', 'Trips'))}</span><strong>${escapeHtml(formatMoney(s.tripsTotal, s.currency))}</strong></div>
    <div style="display:flex; justify-content:space-between; gap:0.75rem;"><span style="color:#64748b;">${escapeHtml(t('plan.ui.cost.cars', 'Cars'))}</span><strong>${escapeHtml(formatMoney(s.carsTotal, s.currency))}</strong></div>
    <div style="display:flex; justify-content:space-between; gap:0.75rem;"><span style="color:#64748b;">${escapeHtml(t('plan.ui.cost.accommodation', 'Accommodation'))}</span><strong>${escapeHtml(formatMoney(s.hotelsTotal, s.currency))}</strong></div>
    ${s.ridesTotal? `<div style="display:flex;justify-content:space-between"><span>${translated('Transfery','Transfers','הסעות')}</span><strong>${escapeHtml(formatMoney(s.ridesTotal,'EUR'))}</strong></div>`:''}
    ${rideNotice()}
    <div style="border-top:1px solid #e2e8f0; margin-top:0.25rem; padding-top:0.5rem; display:flex; justify-content:space-between; gap:0.75rem;">
      <span style="color:#0f172a; font-weight:700;">${escapeHtml(t('plan.ui.cost.total', 'Total'))}</span>
      <span style="color:#0f172a; font-weight:800;">${escapeHtml(formatMoney(s.total, s.currency))}</span>
    </div>
    <div style="color:#64748b; font-size:12px;">${escapeHtml(t('plan.ui.cost.peopleLinePrefix', 'People'))}: ${escapeHtml(String(s.people))}. ${escapeHtml(translated('Ceny wynajmu dotyczą wybranego terminu. Godziny odbioru i zwrotu mogą zmienić cenę.', 'Rental prices reflect your dates. Changing pickup or return times may affect the price.', 'מחיר ההשכרה תלוי בתאריכים ובשעות האיסוף וההחזרה.'))}</div>
  `;
}

function getCarLink(car) {
  const location = String(car?.location || '').toLowerCase();
  if (location === 'paphos') return 'autopfo.html';
  if (location === 'larnaca') return 'car-rental.html';
  return 'car.html';
}

function getServiceTypeLabel(type) {
  if (type === 'trip') return t('plan.ui.itemType.trip', 'Trip');
  if (type === 'hotel') return t('plan.ui.itemType.hotel', 'Hotel');
  if (type === 'car') return t('plan.ui.itemType.car', 'Car');
  if (type === 'poi') return t('plan.ui.itemType.place', 'Place');
  if (type === 'recommendation') return t('plan.ui.itemType.recommendation', 'Recommendation');
  return t('plan.ui.itemType.item', 'Item');
}

async function loadServiceCatalog(planId) {
  if (!planId) {
    const wrap = catalogEl();
    if (wrap) wrap.innerHTML = '';
    catalogLoadedForPlanId = null;
    return;
  }

  if (!sb) {
    sb = await ensureSupabase();
  }
  if (!sb) {
    const wrap = catalogEl();
    if (wrap) {
      wrap.innerHTML = `<div style="color:#ef4444;">${escapeHtml(t('plan.ui.catalog.failedToLoad', 'Failed to load services.'))}</div>`;
    }
    return;
  }

  if (catalogLoadedForPlanId === planId && (catalogData.trips.length || catalogData.hotels.length || catalogData.cars.length || catalogData.pois.length)) {
    renderServiceCatalog();
    return;
  }

  const wrap = catalogEl();
  if (wrap) {
    wrap.innerHTML = `<div style="color:#64748b;">${escapeHtml(t('plan.ui.catalog.loadingServices', 'Loading services…'))}</div>`;
  }

  if (!catalogLangWired) {
    let raf = 0;
    document.addEventListener('wakacjecypr:languagechange', () => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        raf = 0;
        renderServiceCatalog();
      });
      setTimeout(() => {
        if (!raf) renderServiceCatalog();
      }, 80);
    });
    catalogLangWired = true;
  }

  const loadTrips = async () => {
    let res = await sb
      .from('trips')
      .select('*')
      .eq('is_published', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false })
      .range(0, 99);
    if (res?.error && String(res.error.message || '').toLowerCase().includes('sort_order')) {
      res = await sb
        .from('trips')
        .select('*')
        .eq('is_published', true)
        .order('created_at', { ascending: false })
        .range(0, 99);
    }
    return res;
  };

  const loadHotels = async () => {
    let res = await sb
      .from('hotels')
      .select('*')
      .eq('is_published', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false })
      .range(0, 99);
    if (res?.error && String(res.error.message || '').toLowerCase().includes('sort_order')) {
      res = await sb
        .from('hotels')
        .select('*')
        .eq('is_published', true)
        .order('created_at', { ascending: false })
        .range(0, 99);
    }
    const errMsg = String(res?.error?.message || '').toLowerCase();
    const missingPublished = res?.error && (errMsg.includes('is_published') || errMsg.includes('column') || errMsg.includes('does not exist'));
    if (missingPublished || (!res?.error && Array.isArray(res?.data) && res.data.length === 0)) {
      let alt = await sb
        .from('hotels')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false })
        .range(0, 99);
      if (alt?.error && String(alt.error.message || '').toLowerCase().includes('sort_order')) {
        alt = await sb.from('hotels').select('*').order('created_at', { ascending: false }).range(0, 99);
      }
      if (!alt?.error && Array.isArray(alt?.data)) res = alt;
    }
    const displayHotel = res?.data?.find(isPlannerHotelDisplayOnly);
    if (displayHotel) {
      try { await window.HotelsV2SevenArchesPublicPricing?.loadDisplay(displayHotel, sb); }
      catch (_) { /* Keep the published catalog row; booking stays off. */ }
    }
    return res;
  };

  const loadCars = async () => {
    let res = await sb
      .from('car_offers')
      .select('*')
      .eq('is_available', true)
      .eq('is_published', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false })
      .range(0, 99);
    if (res?.error && String(res.error.message || '').toLowerCase().includes('sort_order')) {
      res = await sb
        .from('car_offers')
        .select('*')
        .eq('is_available', true)
        .eq('is_published', true)
        .order('created_at', { ascending: false })
        .range(0, 99);
    }
    return res;
  };

  const loadRecommendationCategories = async () => {
    try {
      return await sb
        .from('recommendation_categories')
        .select('*')
        .eq('active', true)
        .order('display_order', { ascending: true });
    } catch (e) {
      return { data: [], error: e };
    }
  };

  const loadRecommendations = async () => {
    try {
      return await sb
        .from('recommendations')
        .select('*, recommendation_categories(name_pl, name_en, name_he, icon, color)')
        .eq('active', true)
        .order('featured', { ascending: false })
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: false })
        .range(0, 99);
    } catch (e) {
      return { data: [], error: e };
    }
  };

  try {
    const [tripsRes, hotelsRes, carsRes, poisRes, recCatsRes, recsRes] = await Promise.all([
      loadTrips(),
      loadHotels(),
      loadCars(),
      loadPoisForCatalog(),
      loadRecommendationCategories(),
      loadRecommendations(),
    ]);

    if (tripsRes.error) console.warn('Failed to load trips catalog', tripsRes.error);
    if (hotelsRes.error) console.warn('Failed to load hotels catalog', hotelsRes.error);
    if (carsRes.error) console.warn('Failed to load cars catalog', carsRes.error);
    if (poisRes.error) console.warn('Failed to load POI catalog', poisRes.error);
    if (recCatsRes.error) console.warn('Failed to load recommendation categories', recCatsRes.error);
    if (recsRes.error) console.warn('Failed to load recommendations', recsRes.error);

    catalogData = {
      trips: Array.isArray(tripsRes.data) ? tripsRes.data : [],
      hotels: Array.isArray(hotelsRes.data) ? hotelsRes.data : [],
      cars: Array.isArray(carsRes.data) ? carsRes.data : [],
      pois: Array.isArray(poisRes.data) ? poisRes.data.map(parkingPoi) : [],
      recommendations: Array.isArray(recsRes.data) ? recsRes.data : [],
      recommendationCategories: Array.isArray(recCatsRes.data) ? recCatsRes.data : [],
    };
    catalogLoadedForPlanId = planId;
    renderServiceCatalog();
    if(currentPlan?.id===planId) {renderPlanCostSummary();drawTrip()}
  } catch (e) {
    console.error('Failed to load services catalog', e);
    const wrap = catalogEl();
    if (wrap) {
      wrap.innerHTML = `<div style="color:#ef4444;">${escapeHtml(t('plan.ui.catalog.failedToLoad', 'Failed to load services.'))}</div>`;
    }
  }
}

async function ensureLoggedInForPromo(onAuthenticated) {
  try {
    let session = null;
    const maybeSession = await waitForAuthReadySafe({ timeoutMs: 2000 });
    if (maybeSession && maybeSession.user) session = maybeSession;
    const state = typeof window !== 'undefined' ? (window.CE_STATE || {}) : {};
    if (state.session && state.session.user) session = state.session;
    if (session && session.user) {
      if (typeof onAuthenticated === 'function') onAuthenticated(session);
      return true;
    }
    if (typeof window !== 'undefined' && typeof window.openAuthModal === 'function') {
      window.openAuthModal('login');
    } else {
      const opener = document.querySelector('[data-open-auth]');
      if (opener instanceof HTMLElement) opener.click();
    }
    return false;
  } catch (e) {
    console.warn('[plan] ensureLoggedInForPromo failed', e);
    return false;
  }
}

function ensureCatalogDaySelectionDefaults() {
  if (lastSelectedDayIdForCatalog && planDaysById.has(lastSelectedDayIdForCatalog)) return;
  const first = Array.from(planDaysById.keys())[0] || '';
  lastSelectedDayIdForCatalog = first;
}

function buildDayOptionsHtml() {
  const days = Array.from(planDaysById.values())
    .slice()
    .sort((a, b) => Number(a?.day_index || 0) - Number(b?.day_index || 0));
  return days
    .map((d) => {
      const dayWord = t('plan.ui.common.day', 'Day');
      const label = d?.date ? `${dayWord} ${d.day_index} · ${d.date}` : `${dayWord} ${d.day_index}`;
      const selected = String(d?.id || '') === String(lastSelectedDayIdForCatalog || '') ? ' selected' : '';
      return `<option value="${escapeHtml(String(d?.id || ''))}"${selected}>${escapeHtml(label)}</option>`;
    })
    .join('');
}

async function addServiceItemToDay({ dayId, itemType, refId, data }) {
  if (!sb) return;
  if (!dayId) {
    showToast(t('plan.ui.toast.selectDayFirst', 'Select a day first.'), 'info');
    return;
  }
  if (!itemType) return;

  const safeRefId = isUuid(refId) ? String(refId) : null;
  const payloadData = data && typeof data === 'object' ? { ...data } : null;
  if (payloadData && safeRefId === null && refId != null && String(refId).trim()) {
    payloadData.source_id = String(refId);
  }

  const payload = {
    plan_day_id: dayId,
    item_type: itemType,
    ref_id: safeRefId,
    data: payloadData,
    sort_order: Math.floor(Date.now() / 1000),
  };

  const { error } = await sb
    .from('user_plan_items')
    .insert([payload]);

  if (error) {
    console.error('Failed to add service item', error);
    showToast(error.message || t('plan.ui.toast.failedToAddItem', 'Failed to add item'), 'error');
    return;
  }

  await loadPlanDays(currentPlan?.id);

  const label = getServiceTypeLabel(itemType);
  showToast(`${label} ${t('plan.ui.toast.addedToPlan', 'added to your plan.')}`, 'success');
}

async function addServiceRangeToDays({ startDayId, endDayId, itemType, refId, data }) {
  if (!sb) return;
  if (!startDayId || !endDayId) {
    showToast(t('plan.ui.toast.selectStartEndDay', 'Select start and end day.'), 'info');
    return;
  }
  if (!itemType) return;

  const start = planDaysById.get(startDayId);
  const end = planDaysById.get(endDayId);
  const startIndex = start?.day_index;
  const endIndex = end?.day_index;
  if (!start || !end || !Number.isFinite(Number(startIndex)) || !Number.isFinite(Number(endIndex))) {
    showToast(t('plan.ui.toast.invalidDayRange', 'Invalid day range.'), 'error');
    return;
  }

  const min = Math.min(Number(startIndex), Number(endIndex));
  const max = Math.max(Number(startIndex), Number(endIndex));
  if(itemType==='hotel'&&Number(endIndex)<=Number(startIndex)){
    showToast(translated('Wybierz wyjazd po przyjeździe','Check-out must follow check-in','בחרו תאריך עזיבה אחרי ההגעה'),'error');return;
  }
  if(itemType==='car'&&(!data?.plan_quote||end.date<=start.date||data.plan_quote.from!==start.date||data.plan_quote.to!==end.date)){
    showToast(translated('Sprawdź termin','Check rental dates','בדקו תאריכים'),'error');return;
  }
  const days = Array.from(planDaysById.values()).filter((d) => Number(d?.day_index) >= min && Number(d?.day_index) <= max);
  if (!days.length) {
    showToast(t('plan.ui.toast.invalidDayRange', 'Invalid day range.'), 'error');
    return;
  }

  const rangeId = safeUuid();
  const safeRefId = isUuid(refId) ? String(refId) : null;
  const baseData = data && typeof data === 'object' ? { ...data } : {};
  if (safeRefId === null && refId != null && String(refId).trim()) {
    baseData.source_id = String(refId);
  }
  baseData.range_id = rangeId;
  baseData.range_start_day_id = startDayId;
  baseData.range_end_day_id = endDayId;
  baseData.range_start_day_index = min;
  baseData.range_end_day_index = max;

  if (itemType === 'car') {
    const pickupCity = String(data?.plan_quote?.city || currentPlan?.base_city || start?.city || '').trim();
    if (pickupCity) {
      baseData.pickup_city = pickupCity;
    }
  }

  const payloads = days.map((d) => ({
    plan_day_id: d.id,
    item_type: itemType,
    ref_id: safeRefId,
    data: { ...baseData },
    sort_order: Math.floor(Date.now() / 1000),
  }));

  const { error } = await sb.from('user_plan_items').insert(payloads);
  if (error) {
    console.error('Failed to add range items', error);
    showToast(error.message || t('plan.ui.toast.failedToAddRange', 'Failed to add range'), 'error');
    return;
  }

  await loadPlanDays(currentPlan?.id);

  const label = getServiceTypeLabel(itemType);
  showToast(`${label} ${t('plan.ui.toast.addedToPlanRangePrefix', 'added to your plan (Day')} ${min}–${max}).`, 'success');
}

async function deleteRangeItems(rangeId) {
  if (!sb || !rangeId) return false;
  const { error } = await sb.from('user_plan_items').delete().contains('data', { range_id: rangeId });
  if (error) {
    console.error('Failed to delete range', error);
    showToast(error.message || t('plan.ui.toast.failedToDeleteRange', 'Failed to delete range'), 'error');
    return false;
  }
  return true;
}

let chosenIdea=null;
function placeOptions(selected){
  return bases.flatMap(([town])=>{
    const code=cityCode(town);
    const names={hotel:translated('Hotel','Hotel','מלון'),address:translated('Adres','Address','כתובת'),airport:translated('Lotnisko','Airport','נמל תעופה')+' '+(code==='paphos'?'PFO':'LCA')};
    return getAllowedCarPlaceTypes(code).map(kind=>{
      const value=code+':'+kind;
      return `<option value="${value}" ${value===selected?'selected':''}>${escapeHtml(localBase(town,currentLang())+' · '+names[kind])}</option>`;
    });
  }).join('');
}
function rentalParams(pickup,drop,pickupTime,returnTime,fullInsurance=false){
  const [city,pickupPlaceType]=pickup.split(':');
  const [returnCity,returnPlaceType]=drop.split(':');
  return {city,returnCity,pickupPlaceType,returnPlaceType,pickupTime,returnTime,fullInsurance};
}
function bookingLocation(value){
  const [city,type]=value.split(':');
  return type==='airport'?(city==='larnaca'?'airport_lca':'airport_pfo'):type==='hotel'?'hotel':'other';
}
let rentalWindow=null;
let fleet=null;
function rideItem(it){return it?.item_type==='custom'&&it.data?.kind==='transfer'}
function rideLink(it){
  const d=it.data;
  const query=new URLSearchParams({lang:currentLang(),route_id:it.ref_id,plan_date:planDaysById.get(it.plan_day_id)?.date||d.date,plan_time:d.travelTime,plan_pax:d.extras.passengers});
  for(const key of ['bags','oversizeBags','childSeats','boosterSeats','waitingMinutes'])query.set('plan_'+key,d.extras[key]);
  return '/transport.html?'+query;
}
function rideNotice(){
  const rides=[...dayItemsByDayId.values()].flat().filter(rideItem);
  if(!rides.length)return '';
  return `<div style="background:#eff9f7;color:#164644;border-radius:14px;padding:12px;margin:8px 0">${translated('Transfery w budżecie · rezerwuj osobno','Transfers in budget · book separately','הסעות בתקציב · הזמנה בנפרד')}${rides.map(it=>`<a style="display:block;color:#00665b;padding:6px 0" target="_blank" rel="noopener" href="${escapeHtml(rideLink(it))}">${escapeHtml(it.data.title)} · ${escapeHtml(it.data.date)} ${escapeHtml(it.data.travelTime)} · ${escapeHtml(formatMoney(it.data.total,'EUR'))} ↗</a>`).join('')}</div>`;
}
let savingRide=false;
async function saveRides(legs){
  if(savingRide||!sb||!currentPlan)return;
  const id=currentPlan.id;
  const rows=[];
  for(const {dayId,routeId,...ride} of legs){
    if(planDaysById.get(dayId)?.date!==ride.date)return;
    if((dayItemsByDayId.get(dayId)||[]).some(it=>rideItem(it)&&it.ref_id===routeId&&it.data.travelTime===ride.travelTime)){
      showToast(translated('Ten przejazd jest już w planie','Ride already in plan','הנסיעה כבר בתוכנית'),'info');return;
    }
    rows.push({plan_day_id:dayId,item_type:'custom',ref_id:routeId,data:{kind:'transfer',...ride},estimated_price:ride.total,currency:'EUR',sort_order:Math.floor(Date.now()/1000)+rows.length});
  }
  savingRide=true;
  try{
    const {error}=await sb.from('user_plan_items').insert(rows);
    if(error)throw error;
    if(currentPlan?.id===id)await loadPlanDays(id);
    showToast(translated('Dodano do planu','Added to plan','נוסף לתוכנית'),'success');
  }catch(e){console.error(e);showToast(translated('Sprawdź zapis w planie','Check your saved plan','בדקו את התוכנית'),'error')}
  finally{savingRide=false}
}
function readServices(key, load, assign, current){
  if(current?.key===key)return current;
  const entry={key,pending:true,rows:[]};
  assign(entry);
  load().then(rows=>{entry.rows=rows}).catch(()=>{entry.failed=true}).finally(()=>{
    entry.pending=false;
    if(assign()===entry)renderServiceCatalog();
  });
  return entry;
}
function renderServiceCatalog() {
  const wrap = catalogEl();
  if (!wrap) return;

  ensureCatalogDaySelectionDefaults();

  const active = typeof document !== 'undefined' ? document.activeElement : null;
  const hadSearchFocus = active instanceof HTMLInputElement && active.id === 'planCatalogSearch';
  const caretStart = hadSearchFocus ? active.selectionStart : null;
  const caretEnd = hadSearchFocus ? active.selectionEnd : null;

  const ctx = getCatalogContext();
  const lang=currentLang();
  const base=localBase(ctx.city,lang);
  const party=getPartyForPlan(currentPlan);
  const people=party.adults+party.children;
  const days=[...planDaysById.values()].sort((a,b)=>a.day_index-b.day_index);
  const scope=JSON.stringify([currentPlan?.id,ctx.city,days[0]?.date,days.at(-1)?.date,days.length]);
  if(rentalWindow?.scope!==scope||!planDaysById.has(rentalWindow.start)||!planDaysById.has(rentalWindow.end)){
    const place=(cityCode(ctx.city)||'larnaca')+':hotel';
    rentalWindow={scope,pickup:place,drop:place,pickupTime:'10:00',returnTime:'10:00',start:days[0]?.id,end:days.at(-1)?.id};
  }
  const startDay=planDaysById.get(rentalWindow.start);
  const endDay=planDaysById.get(rentalWindow.end);
  const from=startDay?.date,to=endDay?.date;
  const params=rentalParams(rentalWindow.pickup,rentalWindow.drop,rentalWindow.pickupTime,rentalWindow.returnTime);
  const key=JSON.stringify([scope,from,to,people,ctx.includeNorth,lang,params]);
  const carTab=['cars','saved'].includes(catalogActiveTab);
  const routeTab=catalogActiveTab==='transfers';
  const qualified=params.city&&params.pickupTime&&params.returnTime&&from&&to&&to>from;
  if(sb&&currentPlan?.id&&catalogLoadedForPlanId===currentPlan.id){
    if(qualified&&carTab)readServices(key,()=>planCars(sb,params.city,from,to,people,ctx.includeNorth,lang,catalogData.cars,params),v=>v?fleet=v:fleet,fleet);
  }
  const cars=qualified&&fleet?.key===key?fleet.rows:[];
  const trips=chosenIdea?catalogData.trips:catalogData.trips.filter(x=>!ctx.city||!x.start_city||isAllCitiesLabel(x.start_city)||cityMatches(x.start_city,ctx.city));
  const carRow=c=>({id:c.id,title:getCarTitle(c),subtitle:localBase(params.city,lang)+" · "+from+" "+params.pickupTime+" → "+localBase(params.returnCity,lang)+" · "+to+" "+params.returnTime,description:getCarDescription(c),
    location:c.location,price:formatMoney(c.quote.total,c.currency||'EUR'),url:getCarLink(c),image:getServiceImageUrl('car',c),raw:c});

  const dayOptions = buildDayOptionsHtml();

  const tabBtn = (key, label, count) => {
    const isActive = catalogActiveTab === key;
    const n = count != null ? Number(count) : null;
    const badge = Number.isFinite(n) ? `<span class="ce-catalog-tab__count">${escapeHtml(String(n))}</span>` : '';
    return `<button type="button" class="btn btn-sm ce-catalog-tab ${isActive ? 'is-active' : ''}" data-catalog-tab="${key}"><span class="ce-catalog-tab__label">${escapeHtml(label)}</span>${badge}</button>`;
  };

  const counts = {
    trips: trips.length,
    hotels: catalogData.hotels.length,
    cars: fleet?.key===key&&!fleet.pending&&!fleet.failed?cars.length:null,
    pois: catalogData.pois.length,
    recommendations: catalogData.recommendations.length,
  };

  const q = catalogSearch.trim().toLowerCase();
  const matches = (text) => {
    if (!q) return true;
    return String(text || '').toLowerCase().includes(q);
  };

  const getSavedTotals = () => {
    const m = loadSavedCatalogMap();
    const sumArr = (k) => (Array.isArray(m?.[k]) ? m[k].length : 0);
    const total = sumArr('trip') + sumArr('hotel') + sumArr('car') + sumArr('poi') + sumArr('recommendation');
    return { total };
  };

  const renderCatalogTopFilters = () => {
    const { total } = getSavedTotals();
    const savedLabel = t('plan.ui.catalog.savedOnly', planText('Zapisane', 'Saved'));
    const on = catalogActiveTab === 'saved' && catalogSavedOnly;
    const star = on ? '★' : '☆';
    const savedBtn = `<button type="button" class="btn btn-sm ce-catalog-saved ${on ? 'is-active' : ''}" data-catalog-saved-only="1" aria-label="${escapeHtml(savedLabel)}" title="${escapeHtml(savedLabel)}"><span class="ce-catalog-saved__star">${escapeHtml(star)}</span><span class="ce-catalog-saved__label">${escapeHtml(savedLabel)}</span><span class="ce-catalog-saved__count">${escapeHtml(String(total))}</span></button>`;
    return savedBtn;
  };

  const renderRecommendationsFilters = () => {
    if (catalogActiveTab !== 'recommendations') return '';
    const cats = Array.isArray(catalogData.recommendationCategories) ? catalogData.recommendationCategories : [];
    const recs = Array.isArray(catalogData.recommendations) ? catalogData.recommendations : [];
    if (!cats.length) return '';

    let active = String(recommendationsCategoryFilter || '');
    const countByCat = new Map();

    const catNameById = new Map();
    cats.forEach((c) => {
      if (!c || c.id == null) return;
      const name = pickLocalizedField(c, 'name', '');
      catNameById.set(String(c.id), String(name || ''));
    });

    recs.forEach((r) => {
      const catId = String(r?.category_id || '').trim();
      if (!catId) return;

      if (recommendationsDiscountOnly) {
        const discount = pickLocalizedField(r, 'discount_text', '');
        if (!String(discount || '').trim()) return;
      }

      const title = pickLocalizedField(r, 'title', '');
      const descriptionFull = pickLocalizedField(r, 'description', '');
      const catName = catNameById.get(catId) || '';

      if (!matches(`${title} ${catName} ${descriptionFull}`)) return;
      countByCat.set(catId, (countByCat.get(catId) || 0) + 1);
    });

    if (active && (countByCat.get(active) || 0) === 0) {
      recommendationsCategoryFilter = '';
      active = '';
    }

    const items = cats
      .map((c) => {
        const id = c?.id;
        if (!id) return null;
        const count = countByCat.get(String(id)) || 0;
        if (count <= 0) return null;
        const name = pickLocalizedField(c, 'name', '');
        return { id: String(id), icon: c?.icon || '📍', name, count };
      })
      .filter(Boolean);

    if (!items.length) return '';

    const clearLabel = t('recommendations.home.filters.clear', planText('Wyczyść filtry', 'Clear filters'));
    const titleLabel = t('recommendations.home.filters.title', planText('Wybierz kategorię', 'Choose category'));
    const discountOnlyLabel = t('plan.ui.recommendations.discountOnly', planText('Tylko zniżki', 'Discount only'));

    const total = items.reduce((sum, it) => sum + (Number(it?.count) || 0), 0);
    const allLabel = t('plan.ui.recommendations.allCategories', planText('Wszystkie', 'All'));

    return `
      <div class="ce-rec-filters">
        <div class="ce-rec-filters__head">
          <div class="ce-rec-filters__title">${escapeHtml(titleLabel)}</div>
          <div class="ce-rec-filters__actions">
            <button type="button" class="btn btn-sm ${recommendationsDiscountOnly ? 'btn-primary primary' : ''}" data-rec-discount-only="1">${escapeHtml(discountOnlyLabel)}</button>
            <button type="button" class="btn ghost" data-rec-clear="1" ${active || recommendationsDiscountOnly ? '' : 'hidden'}>${escapeHtml(clearLabel)}</button>
          </div>
        </div>

        <div class="ce-rec-chips" id="planRecommendationsCategories">
          <button type="button" class="ce-rec-chip ${active ? '' : 'active'}" data-rec-cat="">
            <span class="ce-rec-chip__icon">✨</span>
            <span class="ce-rec-chip__label">${escapeHtml(allLabel)}</span>
            <span class="ce-rec-chip__count">${escapeHtml(String(total))}</span>
          </button>

          ${items
            .map((c) => {
              const isActive = active && active === c.id;
              return `
                <button type="button" class="ce-rec-chip ${isActive ? 'active' : ''}" data-rec-cat="${escapeHtml(c.id)}">
                  <span class="ce-rec-chip__icon">${escapeHtml(String(c.icon || '📍'))}</span>
                  <span class="ce-rec-chip__label">${escapeHtml(String(c.name || ''))}</span>
                  <span class="ce-rec-chip__count">${escapeHtml(String(c.count || 0))}</span>
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  };

  let list = [];
  let listMode = 'tab';
  if (catalogActiveTab === 'saved') {
    listMode = 'saved';
  }
  if (listMode === 'saved') {
    const m = loadSavedCatalogMap();
    const savedIds = {
      trip: new Set(Array.isArray(m?.trip) ? m.trip : []),
      hotel: new Set(Array.isArray(m?.hotel) ? m.hotel : []),
      car: new Set(Array.isArray(m?.car) ? m.car : []),
      poi: new Set(Array.isArray(m?.poi) ? m.poi : []),
      recommendation: new Set(Array.isArray(m?.recommendation) ? m.recommendation : []),
    };

    const out = [];
    const addSaved = (itemType, rows) => {
      const ids = savedIds[itemType];
      if (!ids || ids.size === 0) return;
      (Array.isArray(rows) ? rows : []).forEach((r) => {
        if (!r || r.id == null) return;
        const id = String(r.id);
        if (!ids.has(id)) return;
        out.push({ ...r, __itemType: itemType, __savedGroup: itemType });
      });
    };

    addSaved(
      'trip',
      trips
        .map((t) => {
          const title = getTripTitle(t);
          const city = t?.start_city || '';
          const description = getTripDescriptionText(t);
          const image = getServiceImageUrl('trip', t);
          const party = getPartyForPlan(currentPlan);
          const total = calcTripTotal(t, { adults: party.adults, children: party.children, hours: 1, days: 1 });
          const price = total ? `${Number(total).toFixed(2)} €` : '';
          const slug = t?.slug || '';
          const url = slug ? `trip.html?slug=${encodeURIComponent(slug)}` : 'trips.html';
          return { id: t?.id, title, subtitle: city, description, price, url, image, lat: null, lng: null, raw: t };
        })
        .filter((x) => matches(`${x.title} ${x.subtitle}`))
    );

    addSaved(
      'hotel',
      catalogData.hotels
        .map((h) => {
          const title = getHotelTitle(h);
          const city = getHotelCity(h);
          const description = getHotelDescriptionText(h);
          const image = getServiceImageUrl('hotel', h);
          const min = getHotelMinPricePerNight(h);
          const price = min != null ? `${t('plan.ui.pricing.from', 'From')}: ${Number(min).toFixed(2)} € ${t('plan.ui.pricing.perNight', '/ night')}` : '';
          const slug = h?.slug || '';
          const url = slug ? `hotel.html?slug=${encodeURIComponent(slug)}` : 'hotels.html';
          return { id: h?.id, title, subtitle: city, description, price, url, image, lat: null, lng: null, raw: h };
        })
        .filter((x) => matches(`${x.title} ${x.subtitle}`))
    );

    addSaved(
      'car',
      cars.map(carRow)
        .filter((x) => matches(`${x.title} ${x.subtitle}`))
    );

    addSaved(
      'poi',
      catalogData.pois
        .map((p) => {
          const title = getPoiTitle(p);
          const description = getPoiDescription(p);
          const category = getPoiCategory(p);
          const image = getServiceImageUrl('poi', p);
          const url = p?.google_url || p?.google_maps_url || (p?.lat != null && p?.lng != null ? `https://www.google.com/maps?q=${p.lat},${p.lng}` : '');
          return { id: p?.id, title, subtitle: category, description, price: '', url, image, lat: p?.lat ?? null, lng: p?.lng ?? null, raw: p };
        })
        .filter((x) => matches(`${x.title}`))
    );

    const catLookup = new Map();
    (Array.isArray(catalogData.recommendationCategories) ? catalogData.recommendationCategories : []).forEach((c) => {
      if (c && c.id != null) catLookup.set(String(c.id), c);
    });
    addSaved(
      'recommendation',
      (Array.isArray(catalogData.recommendations) ? catalogData.recommendations : [])
        .map((r) => {
          const cat = catLookup.get(String(r?.category_id || '')) || r?.recommendation_categories || {};
          const catName = pickLocalizedField(cat, 'name', '');
          const catIcon = cat?.icon || '📍';
          const title = pickLocalizedField(r, 'title', '');
          const descriptionFull = pickLocalizedField(r, 'description', '');
          const description = String(descriptionFull || '').trim();
          const subtitle = [catIcon, catName].filter(Boolean).join(' ').trim();
          const image = String(r?.image_url || '').trim();
          const url = String(r?.website_url || r?.google_url || '').trim();
          const lat = r?.latitude != null ? Number(r.latitude) : null;
          const lng = r?.longitude != null ? Number(r.longitude) : null;
          const discount = pickLocalizedField(r, 'discount_text', '');
          return {
            id: r?.id,
            title: String(title || '').trim(),
            subtitle,
            description,
            price: '',
            url,
            image,
            lat: Number.isFinite(lat) ? lat : null,
            lng: Number.isFinite(lng) ? lng : null,
            raw: {
              ...r,
              recommendation_categories: cat,
              __discount: discount,
            },
          };
        })
        .filter((x) => matches(`${x.title} ${x.subtitle} ${x.description}`))
    );

    list = out;
  } else if (catalogActiveTab === 'trips') {
    list = trips
      .map((t) => {
        const title = getTripTitle(t);
        const city = t?.start_city || '';
        const description = getTripDescriptionText(t);
        const image = getServiceImageUrl('trip', t);
        const party = getPartyForPlan(currentPlan);
        const total = calcTripTotal(t, { adults: party.adults, children: party.children, hours: 1, days: 1 });
        const price = total ? `${Number(total).toFixed(2)} €` : '';
        const slug = t?.slug || '';
        const url = slug ? `trip.html?slug=${encodeURIComponent(slug)}` : 'trips.html';
        return { id: t?.id, title, subtitle: city, description, price, url, image, lat: null, lng: null, raw: t };
      })
      .filter((x) => {
        if (chosenIdea||!ctx.city) return true;
        if (!x.subtitle) return true;
        if (isAllCitiesLabel(x.subtitle)) return true;
        return cityMatches(x.subtitle, ctx.city);
      })
      .filter((x) => matches(`${x.title} ${x.subtitle}`));
  } else if (catalogActiveTab === 'hotels') {
    const baseHotels = catalogData.hotels.map((h) => {
      const title = getHotelTitle(h);
      const city = getHotelCity(h);
      const description = getHotelDescriptionText(h);
      const image = getServiceImageUrl('hotel', h);
      const min = getHotelMinPricePerNight(h);
      const price = min != null ? `${t('plan.ui.pricing.from', 'From')}: ${Number(min).toFixed(2)} € ${t('plan.ui.pricing.perNight', '/ night')}` : '';
      const slug = h?.slug || '';
      const url = slug ? `hotel.html?slug=${encodeURIComponent(slug)}` : 'hotels.html';
      return { id: h?.id, title, subtitle: city, description, price, url, image, lat: null, lng: null, raw: h };
    });

    const byCity = ctx.city ? baseHotels.filter((x) => (!x.subtitle ? true : cityMatches(x.subtitle, ctx.city))) : baseHotels;
    list = byCity.filter((x) => matches(`${x.title} ${x.subtitle}`));
    if (ctx.city && list.length === 0 && baseHotels.length) {
      list = baseHotels.filter((x) => matches(`${x.title} ${x.subtitle}`));
    }
  } else if (catalogActiveTab === 'cars') {
    list=cars.map(carRow).filter(x=>matches(x.title+' '+x.subtitle));
  } else if (catalogActiveTab === 'pois') {
    list = catalogData.pois
      .map((p) => {
        const title = getPoiTitle(p);
        const description = getPoiDescription(p);
        const category = getPoiCategory(p);
        const image = getServiceImageUrl('poi', p);
        const url = p?.google_url || p?.google_maps_url || (p?.lat != null && p?.lng != null ? `https://www.google.com/maps?q=${p.lat},${p.lng}` : '');
        return { id: p?.id, title, subtitle: category, description, price: '', url, image, lat: p?.lat ?? null, lng: p?.lng ?? null, raw: p };
      })
      .filter((x) => matches(`${x.title}`));
  } else if (catalogActiveTab === 'recommendations') {
    let activeCat = String(recommendationsCategoryFilter || '');
    const catLookup = new Map();
    (Array.isArray(catalogData.recommendationCategories) ? catalogData.recommendationCategories : []).forEach((c) => {
      if (c && c.id != null) catLookup.set(String(c.id), c);
    });

    const recsAll = Array.isArray(catalogData.recommendations) ? catalogData.recommendations : [];
    const countByCat = new Map();
    recsAll.forEach((r) => {
      const catId = String(r?.category_id || '').trim();
      if (!catId) return;
      if (recommendationsDiscountOnly) {
        const discount = pickLocalizedField(r, 'discount_text', '');
        if (!String(discount || '').trim()) return;
      }
      const cat = catLookup.get(String(r?.category_id || '')) || r?.recommendation_categories || {};
      const catName = pickLocalizedField(cat, 'name', '');
      const title = pickLocalizedField(r, 'title', '');
      const descriptionFull = pickLocalizedField(r, 'description', '');
      if (!matches(`${title} ${catName} ${descriptionFull}`)) return;
      countByCat.set(catId, (countByCat.get(catId) || 0) + 1);
    });
    if (activeCat && (countByCat.get(activeCat) || 0) === 0) {
      recommendationsCategoryFilter = '';
      activeCat = '';
    }

    list = recsAll
      .filter((r) => {
        if (!activeCat) return true;
        return String(r?.category_id) === activeCat;
      })
      .filter((r) => {
        if (!recommendationsDiscountOnly) return true;
        const discount = pickLocalizedField(r, 'discount_text', '');
        return !!String(discount || '').trim();
      })
      .map((r) => {
        const cat = catLookup.get(String(r?.category_id || '')) || r?.recommendation_categories || {};
        const catName = pickLocalizedField(cat, 'name', '');
        const catIcon = cat?.icon || '📍';
        const title = pickLocalizedField(r, 'title', '');
        const descriptionFull = pickLocalizedField(r, 'description', '');
        const description = String(descriptionFull || '').trim();
        const subtitle = [catIcon, catName].filter(Boolean).join(' ').trim();
        const image = String(r?.image_url || '').trim();
        const url = String(r?.website_url || r?.google_url || '').trim();
        const lat = r?.latitude != null ? Number(r.latitude) : null;
        const lng = r?.longitude != null ? Number(r.longitude) : null;

        const discount = pickLocalizedField(r, 'discount_text', '');

        return {
          id: r?.id,
          title: String(title || '').trim(),
          subtitle,
          description,
          price: '',
          url,
          image,
          lat: Number.isFinite(lat) ? lat : null,
          lng: Number.isFinite(lng) ? lng : null,
          raw: {
            ...r,
            recommendation_categories: cat,
            __discount: discount,
          },
        };
      })
      .filter((x) => matches(`${x.title} ${x.subtitle} ${x.description}`));
  }

  if(chosenIdea)list=list.filter(x=>String(x.id)===String(chosenIdea.id));
  if (catalogSavedOnly && listMode !== 'saved') {
    list = list.filter((x) => {
      const type = catalogActiveTab === 'recommendations' ? 'recommendation' : catalogActiveTab.slice(0, -1);
      return isCatalogItemSaved({ itemType: type, refId: x?.id });
    });
  }

  const currentItems = dayItemsByDayId.get(lastSelectedDayIdForCatalog) || [];
  const selectedIds = new Set(currentItems.map(it=>it.item_type+':'+getItemSourceRef(it)));
  const inDay = x => selectedIds.has((x.__itemType || (catalogActiveTab==='recommendations'?'recommendation':catalogActiveTab.slice(0,-1)))+':'+x.id);
  const rowsHtml = list.length
    ? `<div class="ce-catalog-grid">
        ${list.slice().sort((a,b)=>Number(inDay(b))-Number(inDay(a)))
          .map((x) => {
            const itemType = String(x?.__itemType || (catalogActiveTab === 'recommendations' ? 'recommendation' : catalogActiveTab.slice(0, -1)));
            const tabForItemType = (t) => {
              if (t === 'trip') return 'trips';
              if (t === 'hotel') return 'hotels';
              if (t === 'car') return 'cars';
              if (t === 'poi') return 'pois';
              if (t === 'recommendation') return 'recommendations';
              return catalogActiveTab;
            };
            const rowTab = listMode === 'saved' ? tabForItemType(itemType) : catalogActiveTab;
            const addAttr = `data-catalog-add="1" data-item-type="${escapeHtml(itemType)}" data-ref-id="${escapeHtml(x.id || '')}" data-title="${escapeHtml(x.title || '')}" data-subtitle="${escapeHtml(x.subtitle || '')}" data-description="${escapeHtml(x.description || '')}" data-url="${escapeHtml(x.url || '')}" data-price="${escapeHtml(x.price || '')}" data-image="${escapeHtml(x.image || '')}"`;
            const poiAttrs = x.lat != null && x.lng != null ? ` data-lat="${escapeHtml(String(x.lat))}" data-lng="${escapeHtml(String(x.lng))}"` : '';
            const isRange = itemType === 'hotel' || itemType === 'car';
            const isProbablyMapsUrl = (u) => {
              const s = String(u || '').toLowerCase();
              if (!s) return false;
              return s.includes('maps.google.') || s.includes('google.com/maps') || s.includes('maps.app.goo.gl') || s.includes('goo.gl/maps') || s.includes('openstreetmap.org');
            };
            const mapsUrl = (() => {
              if (itemType === 'recommendation') {
                const raw = x.raw && typeof x.raw === 'object' ? x.raw : {};
                const lat = x.lat != null ? Number(x.lat) : null;
                const lng = x.lng != null ? Number(x.lng) : null;
                const fallback = Number.isFinite(lat) && Number.isFinite(lng) ? `https://www.google.com/maps?q=${lat},${lng}` : '';
                return String(raw?.google_url || raw?.google_maps_url || fallback || '').trim();
              }
              if (itemType === 'poi') {
                const lat = x.lat != null ? Number(x.lat) : null;
                const lng = x.lng != null ? Number(x.lng) : null;
                const fallback = Number.isFinite(lat) && Number.isFinite(lng) ? `https://www.google.com/maps?q=${lat},${lng}` : '';
                const u = String(x.url || '').trim();
                return String(fallback || (isProbablyMapsUrl(u) ? u : '') || '').trim();
              }
              const u = String(x.url || '').trim();
              return isProbablyMapsUrl(u) ? u : '';
            })();
            const webUrl = (() => {
              if (itemType === 'recommendation') {
                const raw = x.raw && typeof x.raw === 'object' ? x.raw : {};
                return String(raw?.website_url || raw?.url || '').trim();
              }
              const u = String(x.url || '').trim();
              return isProbablyMapsUrl(u) ? '' : u;
            })();
            const mapsIcon = mapsUrl
              ? `<a href="${escapeHtml(mapsUrl)}" target="_blank" rel="noopener" class="ce-qa" aria-label="${escapeHtml(t('plan.ui.recommendations.openMaps', 'Open in maps'))}">📍</a>`
              : '';
            const linkIcon = webUrl && !sameLink(mapsUrl,webUrl)
              ? `<a href="${escapeHtml(webUrl)}" target="_blank" rel="noopener" class="ce-qa" aria-label="${escapeHtml(t('plan.ui.common.open', 'Open'))}">🔗</a>`
              : '';
            const dayPickWrap = isRange
              ? (itemType === 'car'
                ? `<div class="ce-catalog-days" data-car-range="1" hidden>
                     <div class="ce-catalog-days__inner" style="display:grid; gap:0.5rem;">
                       <label style="display:grid; gap:0.25rem; font-size:12px; color:#64748b;">
                         ${escapeHtml(t('plan.ui.catalog.pickupDay', 'Dzień odbioru'))}
                         <select data-catalog-range-start="1" class="btn btn-sm ce-catalog-select">${dayOptions}</select>
                       </label>
                       <label style="display:grid; gap:0.25rem; font-size:12px; color:#64748b;">
                         ${escapeHtml(t('plan.ui.catalog.dropoffDay', 'Dzień zwrotu'))}
                         <select data-catalog-range-end="1" class="btn btn-sm ce-catalog-select">${dayOptions}</select>
                       </label>
                       <div data-car-range-days style="font-size:12px; color:#64748b;"></div>
                     </div>
                   </div>`
                : `<div class="ce-catalog-days" data-hotel-range="1" hidden>
                     <div class="ce-catalog-days__inner" style="display:grid; gap:0.5rem;">
                       <label style="display:grid; gap:0.25rem; font-size:12px; color:#64748b;">
                         ${escapeHtml(t('plan.ui.catalog.checkInDay', 'Dzień zameldowania'))}
                         <select data-catalog-range-start="1" class="btn btn-sm ce-catalog-select">${dayOptions}</select>
                       </label>
                       <label style="display:grid; gap:0.25rem; font-size:12px; color:#64748b;">
                         ${escapeHtml(t('plan.ui.catalog.checkOutDay', 'Dzień wymeldowania'))}
                         <select data-catalog-range-end="1" class="btn btn-sm ce-catalog-select">${dayOptions}</select>
                       </label>
                     </div>
                   </div>`)
              : `<div class="ce-catalog-days" data-item-day-pick="1" hidden>
                   <div class="ce-catalog-days__inner" style="display:grid; gap:0.25rem;">
                     <label style="display:grid; gap:0.25rem; font-size:12px; color:#64748b;">
                       ${escapeHtml(t('plan.catalog.addToDay', 'Add to day'))}
                       <select data-catalog-add-day="1" class="btn btn-sm ce-catalog-select">${dayOptions}</select>
                     </label>
                   </div>
                 </div>`;
            const addLabel = isRange
              ? escapeHtml(t('plan.ui.catalog.addRange', 'Dodaj zakres'))
              : escapeHtml(t('plan.catalog.addToDay', 'Add to day'));

            if (itemType === 'recommendation') {
              const lang = currentLang();
              const isPolish = lang === 'pl';
              const raw = x.raw && typeof x.raw === 'object' ? x.raw : {};
              const promo = String(raw?.promo_code || '').trim();
              const discount = String(raw?.__discount || '').trim();
              const showCodeLabel = t('plan.ui.recommendations.showCode', isPolish ? 'Pokaż kod' : 'Show code');

              const promoHtml = promo && discount
                ? `
                  <div class="rec-card-promo" data-rec-card="1" style="margin-top: 10px;">
                    <div class="rec-card-promo-label">${escapeHtml(discount)}</div>
                    <div class="rec-card-promo-code" data-rec-promo-code="1" data-visible="0"></div>
                    <button type="button" class="rec-btn rec-btn-secondary" data-rec-promo-btn="${escapeHtml(promo)}">${escapeHtml(showCodeLabel)}</button>
                  </div>
                `
                : '';

              const description = String(x.description || '').trim();
              const descHtml = description ? `<div class="ce-catalog-preview">${escapeHtml(description)}</div>` : '';

              const img = x.image
                ? `<img src="${escapeHtml(x.image)}" alt="" loading="lazy" class="rec-card-image" style="width:100%; height:120px; object-fit:cover; border-radius:10px; border:1px solid #e2e8f0; margin-bottom: 0.5rem;" />`
                : '';

              const saved = isCatalogItemSaved({ itemType, refId: x.id });
              const star = saved ? '★' : '☆';
              const saveLabel = saved
                ? t('plan.ui.catalog.unsave', isPolish ? 'Zapisane' : 'Saved')
                : t('plan.ui.catalog.save', isPolish ? 'Zapisz' : 'Save');
              const saveBtnStyle = saved ? 'background:#22c55e; border-color:#16a34a; color:#fff;' : '';
              const saveBtn = `<button type="button" class="ce-qa" style="${saveBtnStyle}" data-catalog-save="1" data-item-type="${escapeHtml(itemType)}" data-ref-id="${escapeHtml(String(x.id || ''))}" aria-label="${escapeHtml(saveLabel)}" title="${escapeHtml(saveLabel)}">${star}</button>`;
              const savedStyle = saved ? 'background: rgba(34,197,94,.08); border-color: rgba(34,197,94,.35);' : '';

              return `
                <div class="card ce-catalog-tile" style="padding:0.65rem; border:1px solid #e2e8f0; ${savedStyle}" data-rec-card="1">
                  ${img}
                  <div class="ce-catalog-title">${escapeHtml(x.title)}</div>
                  <div class="ce-catalog-meta">
                    ${x.subtitle ? `<span class=\"ce-catalog-sub\">${escapeHtml(x.subtitle)}</span>` : ''}
                  </div>
                  ${descHtml}
                  ${promoHtml}
                  <div class="ce-catalog-actions">
                    <div class="ce-catalog-actions__top">
                      <button type="button" class="btn btn-sm btn-primary primary ce-catalog-add" data-default-label="${addLabel}" ${addAttr}${poiAttrs}>${addLabel}</button>
                      <div class="ce-quick-actions" aria-label="${escapeHtml(t('plan.ui.common.actions', 'Actions'))}">
                        ${saveBtn}
                        ${mapsIcon}
                        ${linkIcon}
                      </div>
                    </div>
                    <div class="ce-catalog-actions__bottom">
                      ${dayPickWrap}
                    </div>
                  </div>
                </div>
              `;
            }

            const raw = x.raw && typeof x.raw === 'object' ? x.raw : null;
            const imgUrls = raw ? getServiceImageUrls(itemType, raw) : (x.image ? [x.image] : []);
            const imgUrlsAttr = imgUrls.length ? escapeHtml(encodeURIComponent(JSON.stringify(imgUrls))) : '';
            const img = x.image
              ? `<button type="button" class="ce-catalog-cover" data-ce-lightbox-urls="${imgUrlsAttr}" data-ce-lightbox-index="0" style="display:block; width:100%; padding:0; border:0; background:transparent; margin-bottom:0.5rem; cursor:pointer;">
                   <img src="${escapeHtml(x.image)}" alt="" loading="lazy" style="width:100%; height:120px; object-fit:cover; border-radius:10px; border:1px solid #e2e8f0;" />
                 </button>`
              : '';
            const details = renderDetailsHtml(itemType,raw,x,true);
            const showSubtitleMeta = rowTab !== 'pois';

            const saved = isCatalogItemSaved({ itemType, refId: x.id });
            const star = saved ? '★' : '☆';
            const isPolishSave = currentLang() === 'pl';
            const saveLabel = saved
              ? t('plan.ui.catalog.unsave', isPolishSave ? 'Zapisane' : 'Saved')
              : t('plan.ui.catalog.save', isPolishSave ? 'Zapisz' : 'Save');
            const saveBtnStyle = saved ? 'background:#22c55e; border-color:#16a34a; color:#fff;' : '';
            const saveBtn = `<button type="button" class="ce-qa" style="${saveBtnStyle}" data-catalog-save="1" data-item-type="${escapeHtml(itemType)}" data-ref-id="${escapeHtml(String(x.id || ''))}" aria-label="${escapeHtml(saveLabel)}" title="${escapeHtml(saveLabel)}">${star}</button>`;
            const savedStyle = saved ? 'background: rgba(34,197,94,.08); border-color: rgba(34,197,94,.35);' : '';

            return `
              <div class="card ce-catalog-tile" style="padding:0.65rem; border:1px solid #e2e8f0; ${savedStyle}">
                ${img}
                <div class="ce-catalog-title">${itemType==='poi'?placeIcon(raw):''}${escapeHtml(x.title)}</div>
                <div class="ce-catalog-meta">
                  ${showSubtitleMeta && x.subtitle ? `<span class=\"ce-catalog-sub\">${escapeHtml(x.subtitle)}</span>` : ''}
                  ${x.price ? `<span class=\"ce-catalog-price\">${escapeHtml(x.price)}</span>` : ''}
                </div>
                ${details}
                <div class="ce-catalog-actions">
                  <div class="ce-catalog-actions__top">
                    <button type="button" class="btn btn-sm btn-primary primary ce-catalog-add" data-default-label="${addLabel}" ${addAttr}${poiAttrs}>${addLabel}</button>
                    <div class="ce-quick-actions" aria-label="${escapeHtml(t('plan.ui.common.actions', 'Actions'))}">
                      ${saveBtn}
                      ${mapsIcon}
                      ${linkIcon}
                    </div>
                  </div>
                  <div class="ce-catalog-actions__bottom">
                    ${dayPickWrap}
                  </div>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>`
    : `<div style="color:#64748b;">${escapeHtml(t('plan.ui.catalog.noServices', 'No services found.'))}</div>`;

  const recFiltersHtml = chosenIdea?'':renderRecommendationsFilters();
  const topFiltersHtml = renderCatalogTopFilters();
  const { total: savedTotalForSelect } = getSavedTotals();
  const isSavedActive = catalogActiveTab === 'saved' && catalogSavedOnly;
  const selectValue = isSavedActive ? 'saved' : (String(catalogActiveTab || '') || 'trips');
  const tabOpt = (key, label, count) => {
    const n = count != null ? Number(count) : 0;
    const selected = selectValue === key ? 'selected' : '';
    return `<option value="${escapeHtml(key)}" ${selected}>${escapeHtml(`${label} (${n})`)}</option>`;
  };

  const state=fleet;
  const notice=!params.city?translated('Wybierz miasto w ustawieniach planu','Select a city in Edit plan','בחרו עיר בעריכת התוכנית')
    :!routeTab&&!qualified?translated('Zwrot musi być po odbiorze','Return must be after pickup','ההחזרה צריכה להיות אחרי האיסוף')
    :!state||state.pending?translated('Sprawdzam dostępność…','Checking availability…','בודק זמינות…')
    :state.failed?translated('Nie udało się pobrać ofert. Odśwież.','Unable to load offers. Refresh to retry.','לא ניתן לטעון הצעות. רעננו שוב.')
    :!routeTab&&!cars.length?translated('Brak aut dla tego miasta i terminu.','No cars for this city and date range.','אין רכבים בעיר ובתאריכים שבחרתם'):'';
  const routeHtml=routeTab?`<div class="ridePlan">${translated('Wczytuję trasy…','Loading routes…','טוען מסלולים…')}</div>`:'';
  wrap.innerHTML = `
    <div class="ce-catalog-topbar">
      <div class="ce-catalog-tabs" role="tablist" aria-label="${escapeHtml(t('plan.ui.catalog.tabs.label', 'Catalog tabs'))}">
        ${tabBtn('trips', t('plan.ui.catalog.tabs.trips', 'Trips'), counts.trips)}
        ${tabBtn('hotels', t('plan.ui.catalog.tabs.hotels', 'Hotels'), counts.hotels)}
        ${tabBtn('cars', t('plan.ui.catalog.tabs.cars', 'Cars'), counts.cars)}
        ${tabBtn('transfers',translated('Transfery','Transfers','הסעות'),null)}
        ${tabBtn('recommendations', t('plan.ui.catalog.tabs.recommendations', 'Recommendations'), counts.recommendations)}
        ${tabBtn('pois', t('plan.ui.catalog.tabs.pois', 'Places to see'), counts.pois)}
      </div>

      <div class="ce-catalog-tabs-select">
        <select class="ce-catalog-tab-select" data-catalog-tab-select="1" aria-label="${escapeHtml(t('plan.ui.catalog.tabs.select', 'Select category'))}">
          ${tabOpt('saved', t('plan.ui.catalog.savedOnly', 'Saved'), savedTotalForSelect)}
          ${tabOpt('trips', t('plan.ui.catalog.tabs.trips', 'Trips'), counts.trips)}
          ${tabOpt('hotels', t('plan.ui.catalog.tabs.hotels', 'Hotels'), counts.hotels)}
          ${tabOpt('cars', t('plan.ui.catalog.tabs.cars', 'Cars'), counts.cars)}
          ${tabOpt('recommendations', t('plan.ui.catalog.tabs.recommendations', 'Recommendations'), counts.recommendations)}
          ${tabOpt('pois', t('plan.ui.catalog.tabs.pois', 'Places to see'), counts.pois)}
        </select>
      </div>

      <div class="ce-catalog-tools" ${routeTab?"hidden":""}>
        <span class="ce-catalog-city">${escapeHtml(catalogActiveTab==='pois'?translated('Cała wyspa','Entire island','כל האי'):base || t('plan.ui.catalog.allCities', 'All cities'))}${ctx.includeNorth ? ` • ${escapeHtml(t('plan.ui.catalog.north', 'north'))}` : ''}</span>
        <input id="planCatalogSearch" class="ce-catalog-search" type="text" value="${escapeHtml(catalogSearch)}" placeholder="${escapeHtml(t('plan.ui.catalog.searchPlaceholder', 'Search…'))}" />
        <div class="ce-catalog-tools__actions">
          ${topFiltersHtml}
          <button type="button" class="btn btn-sm ce-catalog-refresh" data-catalog-refresh="1" aria-label="${escapeHtml(t('plan.actions.refresh', 'Refresh'))}" title="${escapeHtml(t('plan.actions.refresh', 'Refresh'))}"><span class="ce-catalog-refresh__ico">↻</span><span class="ce-catalog-refresh__txt">${escapeHtml(t('plan.actions.refresh', 'Refresh'))}</span></button>
        </div>
      </div>

    </div>
    ${carTab&&days.length?`<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:12px">
        <label>${translated('Odbiór auta','Car pickup','איסוף רכב')}<select style="width:100%;min-width:0" data-fleet="start">${dayOptions}</select></label>
        <label>${translated('Zwrot auta','Car return','החזרת רכב')}<select style="width:100%;min-width:0" data-fleet="end">${dayOptions}</select></label>
        <label>${translated('Godzina odbioru','Pickup time','שעת איסוף')}<input type="time" data-fleet="pickupTime"></label>
        <label>${translated('Godzina zwrotu','Return time','שעת החזרה')}<input type="time" data-fleet="returnTime"></label>
        <label>${translated('Miejsce odbioru','Pickup location','מקום איסוף')}<select data-fleet="pickup">${placeOptions(rentalWindow.pickup)}</select></label>
        <label>${translated('Miejsce zwrotu','Return location','מקום החזרה')}<select data-fleet="drop">${placeOptions(rentalWindow.drop)}</select></label>
      </div>`:''}
    <div class="ce-catalog-results" style="margin-top:0.75rem;">
      ${recFiltersHtml}
      ${routeTab?routeHtml:catalogActiveTab==='cars'&&notice?notice:rowsHtml}
    </div>
  `;
  if(routeTab){
    const root=wrap.querySelector('.ridePlan');
    if(days.length)import('./plan-transfer.js?v=journey3').then(m=>m.mount(root,{tr:translated,esc:escapeHtml,days,selected:lastSelectedDayIdForCatalog,people,city:ctx.city,lang,money:formatMoney,save:saveRides})).catch(e=>{
      console.error(e);
      root.innerHTML=`<button type="button">${translated('Nie udało się wczytać. Spróbuj ponownie','Unable to load. Retry','טעינה נכשלה. נסו שוב')}</button>`;
      root.firstChild.onclick=()=>renderServiceCatalog();
    });
    else root.textContent=translated('Najpierw wybierz daty','Choose dates first','בחרו תאריכים');
  }
  wrap.querySelectorAll('[data-fleet]').forEach(field=>{
    field.value=rentalWindow[field.dataset.fleet];
    field.onchange=()=>{rentalWindow[field.dataset.fleet]=field.value; renderServiceCatalog()};
  });

  const copy = (pl,en,he) => currentLang()==='pl'?pl:currentLang()==='he'?he:en;
  wrap.querySelectorAll('.ce-catalog-tile').forEach(tile=>{
    const add=tile.querySelector('[data-catalog-add]');
    if(!add)return;
    const {itemType,refId}=add.dataset;
    const chosen=selectedIds.has(itemType+':'+refId);
    const head=document.createElement('button');
    head.type='button';
    head.className='tripOption';
    head.setAttribute('aria-expanded','false');
    const info=document.createElement('span');
    info.className='tripOptionText';
    const title=tile.querySelector('.ce-catalog-title');
    const sub=tile.querySelector('.ce-catalog-meta');
    const thumb=tile.querySelector('.ce-catalog-cover,.rec-card-image');
    const plus=document.createElement('span');
    plus.className='tripPlus';plus.textContent='+';
    info.append(title);
    if(sub.textContent.trim())info.append(sub);else sub.remove();
    if(isAvakas(refId)){
      const parking=document.createElement('small');parking.textContent=copy('Parking przy szlaku','Trail parking','חניה ליד המסלול');info.append(parking)
    }
    if(chosen){
      const badge=document.createElement('small');badge.textContent=copy('✓ W planie dnia','✓ In this day','✓ בתוכנית היום');info.append(badge);
      tile.classList.add('inTrip')
    }
    head.append(info,plus);
    const details=document.createElement('div');
    details.className='tripOptionDetails';details.hidden=true;
    for(const el of Array.from(tile.children))if(el!==thumb)details.append(el);
    if(!thumb){
      const icon=document.createElement('span');icon.className='tripNoImage';
      icon.innerHTML='<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';
      tile.append(icon)
    }
    tile.append(head,details);
    head.onclick=()=>{
      const opening=details.hidden;
      details.hidden=!opening;
      head.setAttribute('aria-expanded',String(opening));
      plus.textContent=opening?'−':'+';
      if(opening){
        const picker=details.querySelector('.ce-catalog-days');
        if(picker?.hidden){picker.hidden=false;add.textContent=copy('Dodaj do planu','Add to plan','הוספה לתוכנית')}
        tile.scrollIntoView({block:'nearest'});
      }
    };
  });
  if(chosenIdea){
    const option=wrap.querySelector('.tripOption');
    if(option){wrap.querySelector('.ce-catalog-topbar').hidden=true;option.click()}
    chosenIdea=null;
  }
  const selectedTab=wrap.querySelector('.ce-catalog-tab.is-active');
  if(selectedTab)selectedTab.parentElement.scrollLeft=selectedTab.offsetLeft-selectedTab.parentElement.offsetLeft-12;
  wrap.querySelectorAll('[data-catalog-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.getAttribute('data-catalog-tab');
      if (!tab) return;

      if (catalogActiveTab === 'saved' && catalogSavedOnly) {
        catalogSavedOnly = false;
      }
      catalogSearch = "";
      catalogActiveTab = tab;
      lastNonSavedCatalogTab = tab;
      if (tab !== 'recommendations') {
        recommendationsCategoryFilter = '';
      }
      renderServiceCatalog();
    });
  });

  const tabSelectEl = wrap.querySelector('[data-catalog-tab-select]');
  if (tabSelectEl instanceof HTMLSelectElement) {
    tabSelectEl.addEventListener('change', () => {
      const tab = String(tabSelectEl.value || '').trim();
      if (!tab) return;

      if (tab === 'saved') {
        catalogSavedOnly = true;
        if (catalogActiveTab !== 'saved') lastNonSavedCatalogTab = catalogActiveTab;
        catalogActiveTab = 'saved';
        recommendationsCategoryFilter = '';
        recommendationsDiscountOnly = false;
        renderServiceCatalog();
        return;
      }

      if (catalogActiveTab === 'saved' && catalogSavedOnly) {
        catalogSavedOnly = false;
      }
      catalogSearch = "";
      catalogActiveTab = tab;
      lastNonSavedCatalogTab = tab;
      if (tab !== 'recommendations') {
        recommendationsCategoryFilter = '';
      }
      renderServiceCatalog();
    });
  }

  // Recommendation category filters
  if (catalogActiveTab === 'recommendations') {
    wrap.querySelectorAll('[data-rec-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-rec-cat') || '';
        recommendationsCategoryFilter = String(id || '');
        renderServiceCatalog();
      });
    });
    const clearBtn = wrap.querySelector('[data-rec-clear]');
    if (clearBtn instanceof HTMLElement) {
      clearBtn.addEventListener('click', () => {
        recommendationsCategoryFilter = '';
        recommendationsDiscountOnly = false;
        renderServiceCatalog();
      });
    }

    const discBtn = wrap.querySelector('[data-rec-discount-only]');
    if (discBtn instanceof HTMLElement) {
      discBtn.addEventListener('click', () => {
        recommendationsDiscountOnly = !recommendationsDiscountOnly;
        renderServiceCatalog();
      });
    }
  }

  const savedOnlyBtn = wrap.querySelector('[data-catalog-saved-only]');
  if (savedOnlyBtn instanceof HTMLElement) {
    savedOnlyBtn.addEventListener('click', () => {
      const next = !(catalogSavedOnly && catalogActiveTab === 'saved');
      catalogSavedOnly = next;
      if (next) {
        if (catalogActiveTab !== 'saved') lastNonSavedCatalogTab = catalogActiveTab;
        catalogActiveTab = 'saved';
        recommendationsCategoryFilter = '';
        recommendationsDiscountOnly = false;
      } else {
        catalogActiveTab = lastNonSavedCatalogTab || 'trips';
      }
      renderServiceCatalog();
    });
  }

  const searchEl = wrap.querySelector('#planCatalogSearch');
  if (searchEl instanceof HTMLInputElement) {
    searchEl.addEventListener('input', () => {
      catalogSearch = searchEl.value;
      renderServiceCatalog();
    });
  }

  if (hadSearchFocus) {
    const next = wrap.querySelector('#planCatalogSearch');
    if (next instanceof HTMLInputElement) {
      try {
        next.focus();
        if (caretStart != null && caretEnd != null) {
          next.setSelectionRange(caretStart, caretEnd);
        }
      } catch (_) {
      }
    }
  }

  wrap.querySelectorAll('[data-catalog-refresh]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      fleet=null;catalogLoadedForPlanId = null;
      await loadServiceCatalog(currentPlan?.id);
    });
  });

  wrap.querySelectorAll('[data-catalog-add]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const row = btn.closest('.card');
      const startSel = row ? row.querySelector('[data-catalog-range-start]') : null;
      const endSel = row ? row.querySelector('[data-catalog-range-end]') : null;
      const rowDaySel = row ? row.querySelector('[data-catalog-add-day]') : null;
      const type = btn.getAttribute('data-item-type');

      const isRange = type === 'hotel' || type === 'car';
      const dayPickWrap = row ? row.querySelector('[data-item-day-pick]') : null;
      if (!isRange) {
        // First click reveals day picker, second click confirms.
        if (dayPickWrap instanceof HTMLElement && dayPickWrap.hasAttribute('hidden')) {
          dayPickWrap.removeAttribute('hidden');
          btn.textContent = t('plan.ui.catalog.confirmAdd', 'Potwierdź dodanie');
          return;
        }
      }

      const dayId = rowDaySel instanceof HTMLSelectElement ? rowDaySel.value : (lastSelectedDayIdForCatalog || '');
      if (rowDaySel instanceof HTMLSelectElement) {
        lastSelectedDayIdForCatalog = rowDaySel.value;
      }
      const refId = btn.getAttribute('data-ref-id') || null;
      const title = btn.getAttribute('data-title') || '';
      const subtitle = btn.getAttribute('data-subtitle') || '';
      const description = btn.getAttribute('data-description') || '';
      const url = btn.getAttribute('data-url') || '';
      const price = btn.getAttribute('data-price') || '';
      const image = btn.getAttribute('data-image') || '';
      const latAttr = btn.getAttribute('data-lat');
      const lngAttr = btn.getAttribute('data-lng');
      const lat = latAttr != null && latAttr !== '' ? Number(latAttr) : null;
      const lng = lngAttr != null && lngAttr !== '' ? Number(lngAttr) : null;
      const baseData = { title, subtitle, description, url, price, image };
      if(type==='car'){
        const offer=cars.find(c=>String(c.id)===refId);
        if(!offer||fleet?.key!==key)return;
        baseData.plan_quote={from,to,...params,total:offer.quote.total};
      }
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        baseData.lat = lat;
        baseData.lng = lng;
      }

      if (type === 'car') {
        const rangeWrap = row ? row.querySelector('[data-car-range]') : null;
        if (rangeWrap instanceof HTMLElement && rangeWrap.hasAttribute('hidden')) {
          rangeWrap.removeAttribute('hidden');
          btn.textContent = t('plan.ui.catalog.confirmRange', 'Potwierdź zakres');
          return;
        }
      }

      if (type === 'hotel') {
        const rangeWrap = row ? row.querySelector('[data-hotel-range]') : null;
        if (rangeWrap instanceof HTMLElement && rangeWrap.hasAttribute('hidden')) {
          rangeWrap.removeAttribute('hidden');
          btn.textContent = t('plan.ui.catalog.confirmRange', 'Potwierdź zakres');
          return;
        }
      }

      if(btn.disabled)return;
      btn.disabled=true;
      try {
      if ((type === 'hotel' || type === 'car') && startSel instanceof HTMLSelectElement && endSel instanceof HTMLSelectElement) {
        await addServiceRangeToDays({
          startDayId: startSel.value,
          endDayId: endSel.value,
          itemType: type,
          refId,
          data: baseData,
        });

      } else {
        await addServiceItemToDay({ dayId, itemType: type, refId, data: baseData });
      }
      } finally { btn.disabled=false; }
    });
  });

  wrap.querySelectorAll('[data-catalog-save]').forEach((btn) => {
    if (!(btn instanceof HTMLElement)) return;
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const type = btn.getAttribute('data-item-type') || '';
      const refId = btn.getAttribute('data-ref-id') || '';
      const before = isCatalogItemSaved({ itemType: type, refId });
      const nextSaved = toggleCatalogItemSaved({ itemType: type, refId });
      renderServiceCatalog();

      const uid = getSavedCatalogAuthedUserId();
      if (uid) {
        const ok = await persistSavedCatalogItemRemote({ userId: uid, itemType: type, refId, saved: nextSaved });
        if (!ok) {
          toggleCatalogItemSaved({ itemType: type, refId });
          renderServiceCatalog();
          showToast(t('plan.ui.catalog.savedSyncFailed', currentLang() === 'pl' ? 'Nie udało się zsynchronizować zapisanych. Spróbuj ponownie.' : 'Could not sync saved items. Please try again.'), 'error');
          return;
        }
      }

      const nowSaved = isCatalogItemSaved({ itemType: type, refId });
      if (nowSaved !== before) {
        const isPolish = currentLang() === 'pl';
        const msg = nowSaved
          ? t('plan.ui.catalog.savedToast', isPolish ? 'Zapisano' : 'Saved')
          : t('plan.ui.catalog.unsavedToast', isPolish ? 'Usunięto z zapisanych' : 'Removed from saved');
        showToast(msg, 'success');
      }
    }, { passive: false });
  });

  // Promo code reveal (login-gated) for recommendation cards
  wrap.querySelectorAll('[data-rec-promo-btn]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const promo = btn.getAttribute('data-rec-promo-btn') || '';
      if (!promo) return;
      const card = btn.closest('[data-rec-card]');
      const codeEl = card ? card.querySelector('[data-rec-promo-code]') : null;
      if (!(codeEl instanceof HTMLElement)) return;
      if (codeEl.dataset.visible === '1') return;

      await ensureLoggedInForPromo(() => {
        codeEl.textContent = promo;
        codeEl.dataset.visible = '1';
      });
    });
  });

  wrap.querySelectorAll('[data-hotel-range]').forEach(picker=>{
    const checkout=picker.querySelector('[data-catalog-range-end]');
    if(days.length)checkout.value=days.at(-1).id;
  });
  wrap.querySelectorAll('[data-car-range]').forEach(picker=>{
    picker.querySelector('[data-catalog-range-start]').value=rentalWindow.start;
    picker.querySelector('[data-catalog-range-end]').value=rentalWindow.end;
    picker.querySelector('.ce-catalog-days__inner').style.display='none';
  });


}

function getPoiLatLngForItem(it) {
  if(isAvakas(getItemSourceRef(it)))return avakasParking;
  const d = it?.data && typeof it.data === 'object' ? it.data : null;
  const lat = d && d.lat != null ? Number(d.lat) : null;
  const lng = d && d.lng != null ? Number(d.lng) : null;
  if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };

  const sourceId = d && d.source_id != null ? String(d.source_id) : null;
  const refId = it?.ref_id != null ? String(it.ref_id) : null;
  const match = catalogData.pois.find((p) => String(p?.id) === String(refId || sourceId));
  if (match && match.lat != null && match.lng != null) {
    const ml = Number(match.lat);
    const mg = Number(match.lng);
    if (Number.isFinite(ml) && Number.isFinite(mg)) return { lat: ml, lng: mg };
  }
  return null;
}

function renderDayMap(dayId, poiItems) {
  try {
    if (typeof L === 'undefined') return;
  } catch (_) {
    return;
  }

  const elMap = document.getElementById(`dayMap_${dayId}`);
  if (!(elMap instanceof HTMLElement)) return;

  const points = (poiItems || []).map(getMapLatLngForItem).filter(Boolean);
  if (!points.length) {
    elMap.style.display = 'none';
    return;
  }
  elMap.style.display = 'block';

  if (elMap.dataset.inited === '1') return;
  elMap.dataset.inited = '1';
  try {
    elMap.style.touchAction = 'pan-y';
  } catch (_) {}

  const first = points[0];
  const map = L.map(elMap, {
    zoomControl: true,
    attributionControl: true,
    scrollWheelZoom: false,
    dragging: !(L?.Browser && L.Browser.mobile),
    tap: false,
  }).setView([first.lat, first.lng], 11);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap',
  }).addTo(map);

  try {
    map.on('click', () => {
      openDayMapOverlay(dayId, poiItems);
    });
  } catch (_) {}

  const bounds = [];
  for (const p of points) {
    const m = L.marker([p.lat, p.lng]).addTo(map);
    bounds.push([p.lat, p.lng]);
    void m;
  }
  if (bounds.length > 1) {
    map.fitBounds(bounds, { padding: [20, 20] });
  }
}

function setCurrentYear() {
  try {
    document.querySelectorAll('[data-current-year]').forEach((node) => {
      if (node instanceof HTMLElement) {
        node.textContent = String(new Date().getFullYear());
      }
    });
  } catch (_) {}
}

async function fetchPlanItemsForDays(dayIds) {
  if (!sb) return new Map();
  if (!Array.isArray(dayIds) || !dayIds.length) return new Map();

  const { data, error } = await sb
    .from('user_plan_items')
    .select('id,plan_day_id,item_type,ref_id,data,sort_order,estimated_price,currency,created_at')
    .in('plan_day_id', dayIds)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) {
    console.error('Failed to load plan items', error);
    showToast(error.message || t('plan.ui.toast.failedToLoadPlanItems', 'Failed to load plan items'), 'error');
    return new Map();
  }

  const rows = Array.isArray(data) ? data : [];
  const grouped = new Map();
  for (const row of rows) {
    const key = row.plan_day_id;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(row);
  }
  return grouped;
}

async function updateDayField(dayId, patch) {
  if (!sb || !dayId) return null;

  const { data, error } = await sb
    .from('user_plan_days')
    .update(patch)
    .eq('id', dayId)
    .select('id,day_index,date,city,notes')
    .single();

  if (error) {
    console.error('Failed to update day', error);
    showToast(error.message || t('plan.ui.toast.failedToUpdateDay', 'Failed to update day'), 'error');
    return null;
  }

  return data;
}

async function addDayNoteItem(planDayId, text) {
  if (!sb || !planDayId) return null;
  const clean = String(text || '').trim();
  if (!clean) return null;

  const payload = {
    plan_day_id: planDayId,
    item_type: 'note',
    data: { text: clean },
    sort_order: 0,
  };

  const { data, error } = await sb
    .from('user_plan_items')
    .insert([payload])
    .select('id,plan_day_id,item_type,ref_id,data,sort_order,estimated_price,currency,created_at')
    .single();

  if (error) {
    console.error('Failed to add note item', error);
    showToast(error.message || t('plan.ui.toast.failedToAddNote', 'Failed to add note'), 'error');
    return null;
  }
  return data;
}

async function updatePlanItemData(itemId, nextData) {
  if (!sb || !itemId) return null;
  const safe = nextData && typeof nextData === 'object' ? nextData : {};
  const { data, error } = await sb
    .from('user_plan_items')
    .update({ data: safe })
    .eq('id', itemId)
    .select('id,plan_day_id,item_type,ref_id,data,sort_order,estimated_price,currency,created_at')
    .single();

  if (error) {
    console.error('Failed to update plan item', error);
    showToast(error.message || t('plan.ui.toast.failedToUpdateItem', 'Failed to update item'), 'error');
    return null;
  }
  return data;
}

function parseTimeToMinutes(t) {
  const s = String(t || '').trim();
  const m = s.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const hh = Math.max(0, Math.min(23, Number(m[1])));
  const mm = Math.max(0, Math.min(59, Number(m[2])));
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;
  return hh * 60 + mm;
}

function formatPoiTimeLabel(it) {
  const d = it?.data && typeof it.data === 'object' ? it.data : {};
  const start = String(d.start_time || '').trim();
  const end = String(d.end_time || '').trim();
  if (start && end) return `${start}–${end}`;
  if (start) return start;
  return '';
}

async function deleteDayItem(itemId) {
  if (!sb || !itemId) return false;
  const { error } = await sb
    .from('user_plan_items')
    .delete()
    .eq('id', itemId);

  if (error) {
    console.error('Failed to delete item', error);
    showToast(error.message || t('plan.ui.toast.failedToDeleteItem', 'Failed to delete item'), 'error');
    return false;
  }
  return true;
}

async function loadPlans({ selectId } = {}) {
  if (!sb) return;

  try {
    await ensureSupabaseSessionFromPersistedSnapshot({ timeoutMs: 4000 });
  } catch (_) {}

  let user = await getCurrentUser();
  if (!user) {
    // After refresh Supabase can briefly report no user while restoring INITIAL_SESSION.
    for (let i = 0; i < 10; i += 1) {
      await new Promise((r) => setTimeout(r, 200));
      user = await getCurrentUser();
      if (user) break;
    }
  }
  if (!user) {
    if (planListEl()) planListEl().innerHTML = '';
    currentPlan = null;
    renderPlanDetails(null);
    return;
  }

  const { data, error } = await sb
    .from('user_plans')
    .select('id,title,start_date,end_date,days_count,base_city,include_north,status,created_at')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Failed to load plans', error);
    showToast(error.message || t('plan.ui.toast.failedToLoadPlans', 'Failed to load plans'), 'error');
    return;
  }

  const plans = Array.isArray(data) ? data : [];
  const list = planListEl();
  if (list) {
    if (!plans.length) {
      list.innerHTML = `<div style="color:#64748b;">${escapeHtml(t('plan.ui.plans.empty', 'No plans yet. Create your first plan above.'))}</div>`;
    } else {
      list.innerHTML = plans
        .map((plan) => {
          const label = formatPlanLabel(plan);
          const isActive = currentPlan?.id && plan.id === currentPlan.id;
          return `
            <button
              type="button"
              class="btn ${isActive ? 'btn-primary primary' : ''}"
              data-plan-id="${plan.id}"
              style="text-align:left; width:100%; justify-content:flex-start; white-space:normal;"
            >${escapeHtml(label)}</button>
          `;
        })
        .join('');

      list.querySelectorAll('[data-plan-id]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-plan-id');
          if (id) {
            setHashPlanId(id);
            await selectPlanById(id);
          }
        });
      });
    }
  }

  const desiredId = selectId || parseHashPlanId() || currentPlan?.id || null;
  if (desiredId) {
    const match = plans.find((p) => p.id === desiredId);
    if (match) {
      await selectPlanById(match.id, { skipListReload: true });
      return;
    }
  }

  if (plans.length && !currentPlan) {
    await selectPlanById(plans[0].id, { skipListReload: true });
  }
}

async function selectPlanById(id, { skipListReload = false } = {}) {
  if (!sb || !id) return;

  const { data, error } = await sb
    .from('user_plans')
    .select('id,user_id,title,start_date,end_date,days_count,base_city,include_north,currency,status,created_at,updated_at')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    console.error('Failed to load plan', error);
    showToast(error.message || t('plan.ui.toast.failedToLoadPlan', 'Failed to load plan'), 'error');
    return;
  }

  if (!data) {
    currentPlan = null;
    renderPlanDetails(null);
    if (!skipListReload) await loadPlans();
    return;
  }

  if(currentPlan?.id!==id){planDaysById=new Map();dayItemsByDayId=new Map()}
  currentPlan = data;
  renderPlanDetails(currentPlan);
  drawTrip();
  await loadPlanDays(currentPlan.id);
  await loadServiceCatalog(currentPlan.id);

  setLastSelectedPlanId(currentPlan.id);

  if (!skipListReload) {
    await loadPlans({ selectId: currentPlan.id });
  }
}

async function loadPlanDays(planId) {
  if (!sb || !planId) return;

  const { data, error } = await sb
    .from('user_plan_days')
    .select('id,day_index,date,city,notes')
    .eq('plan_id', planId)
    .order('day_index', { ascending: true });

  if (error) {
    console.error('Failed to load plan days', error);
    showToast(error.message || t('plan.ui.toast.failedToLoadPlanDays', 'Failed to load plan days'), 'error');
    return;
  }

  const rows = Array.isArray(data) ? data : [];
  const container = daysEl();
  if (!container) return;

  if(planId!==currentPlan?.id)return;
  // Normalize only the uniform legacy local-midnight shift, without writing back user data.
  if(currentPlan.start_date && rows.length && rows.every(r=>r.date && r.date===addDays(currentPlan.start_date,Number(r.day_index)-2))){
    for(const r of rows) r.date=addDays(currentPlan.start_date,Number(r.day_index)-1);
  }
  planDaysById = new Map(rows.map((d) => [d.id, d]));

  ensureCatalogDaySelectionDefaults();

  if (!rows.length) {
    drawTrip();
    container.innerHTML = `<div style="color:#64748b;">${escapeHtml(t('plan.ui.days.noDays', 'No days generated yet.'))}</div>`;
    return;
  }

  const dayIds = rows.map((r) => r.id).filter(Boolean);
  const freshItems = await fetchPlanItemsForDays(dayIds);
  if(planId!==currentPlan?.id)return;
  dayItemsByDayId = freshItems;

  renderPlanDaysUi(planId, rows);
}

let dayLangWired = false;

function wireDayLanguageRefresh() {
  if (dayLangWired) return;
  document.addEventListener('wakacjecypr:languagechange', () => {
    if (!currentPlan?.id) return;
    try {
      const rows = Array.from(planDaysById.values())
        .slice()
        .sort((a, b) => Number(a?.day_index || 0) - Number(b?.day_index || 0));
      renderPlanDaysUi(currentPlan.id, rows);
    } catch (e) {
      console.warn('Failed to refresh plan days after language change', e);
    }
  });
  dayLangWired = true;
}

async function regeneratePlanDays() {
  if (!sb || !currentPlan?.id) return;

  const startEl = el('planEditStart');
  const endEl = el('planEditEnd');
  const baseCityEl = el('planEditBaseCity');

  const startDate = startEl instanceof HTMLInputElement ? startEl.value.trim() : '';
  const endDate = endEl instanceof HTMLInputElement ? endEl.value.trim() : '';
  const baseCity = baseCityEl instanceof HTMLSelectElement ? baseCityEl.value.trim() : '';

  if (!startDate || !endDate) {
    showToast(t('plan.ui.toast.setStartEndDateFirst', 'Set start and end date first.'), 'info');
    return;
  }

  const daysCount = daysBetweenInclusive(startDate, endDate);
  if (!daysCount) {
    showToast(t('plan.ui.toast.invalidDates', 'Invalid dates.'), 'error');
    return;
  }

  const sure = window.confirm(t('plan.ui.confirm.regenerateDays', 'Regenerate days? This will remove existing days and their items.'));
  if (!sure) return;

  setStatus(saveStatusEl(), t('plan.ui.status.regenerating', 'Regenerating…'), 'info');

  const { data: existing, error: loadErr } = await sb
    .from('user_plan_days')
    .select('id')
    .eq('plan_id', currentPlan.id);

  if (loadErr) {
    console.error('Failed to load existing days', loadErr);
    setStatus(saveStatusEl(), loadErr.message || t('plan.ui.toast.failedToLoadDays', 'Failed to load days'), 'error');
    return;
  }

  const existingIds = (Array.isArray(existing) ? existing : []).map((d) => d.id).filter(Boolean);

  if (existingIds.length) {
    const { error: itemsDelErr } = await sb
      .from('user_plan_items')
      .delete()
      .in('plan_day_id', existingIds);

    if (itemsDelErr) {
      console.warn('Failed to delete day items before regen', itemsDelErr);
    }

    const { error: daysDelErr } = await sb
      .from('user_plan_days')
      .delete()
      .eq('plan_id', currentPlan.id);

    if (daysDelErr) {
      console.error('Failed to delete existing days', daysDelErr);
      setStatus(saveStatusEl(), daysDelErr.message || t('plan.ui.toast.failedToDeleteDays', 'Failed to delete days'), 'error');
      return;
    }
  }

  const dayRows = [];
  for (let i = 0; i < daysCount; i += 1) {
    const date = addDays(startDate, i);
    dayRows.push({
      plan_id: currentPlan.id,
      day_index: i + 1,
      date: date,
      city: baseCity || null,
      notes: null,
    });
  }

  const { error: insertErr } = await sb
    .from('user_plan_days')
    .insert(dayRows);

  if (insertErr) {
    console.error('Failed to regenerate days', insertErr);
    setStatus(saveStatusEl(), insertErr.message || t('plan.ui.toast.failedToRegenerate', 'Failed to regenerate'), 'error');
    return;
  }

  const { error: planErr } = await sb
    .from('user_plans')
    .update({
      start_date: startDate || null,
      end_date: endDate || null,
      days_count: daysCount || null,
      base_city: baseCity || null,
    })
    .eq('id', currentPlan.id);

  if (planErr) {
    console.warn('Failed to update plan after day regen', planErr);
  }

  await loadPlans({ selectId: currentPlan.id });
  await loadPlanDays(currentPlan.id);
  renderServiceCatalog();
  setStatus(saveStatusEl(), t('plan.ui.status.daysRegenerated', 'Days regenerated.'), 'success');
}

function renderPlanDetails(plan) {
  const empty = emptyStateEl();
  const wrap = detailsWrapEl();
  const sidebarDetails = sidebarDetailsEl();

  const delBtn = el('planDeleteBtn');
  const refreshBtn = el('planRefreshBtn');
  const pdfBtn = el('planPdfBtn');
  const emailBtn = el('planEmailBtn');
  const saveBtn = el('planSaveBtn');

  if (delBtn instanceof HTMLButtonElement) {
    delBtn.disabled = !plan;
  }
  if (refreshBtn instanceof HTMLButtonElement) {
    refreshBtn.disabled = !plan;
  }
  if (pdfBtn instanceof HTMLButtonElement) {
    pdfBtn.disabled = !plan;
  }
  if (emailBtn instanceof HTMLButtonElement) {
    emailBtn.disabled = !plan;
  }
  if (saveBtn instanceof HTMLButtonElement) {
    saveBtn.disabled = !plan;
  }

  if (!plan) {
    if (wrap) wrap.hidden = true;
    if (empty) empty.hidden = false;
    if (sidebarDetails) sidebarDetails.hidden = true;
    const cat = catalogEl();
    if (cat) cat.innerHTML = '';
    planDaysById = new Map();
    drawTrip();
    return;
  }

  if (empty) empty.hidden = true;
  if (wrap) wrap.hidden = false;
  if (sidebarDetails) sidebarDetails.hidden = false;

  const titleEl = el('planEditTitle');
  const baseCityEl = el('planEditBaseCity');
  const startEl = el('planEditStart');
  const endEl = el('planEditEnd');
  const includeNorthEl = el('planEditIncludeNorth');
  const adultsEl = el('planEditAdults');
  const childrenEl = el('planEditChildren');

  if (titleEl instanceof HTMLInputElement) titleEl.value = plan.title || '';
  fillCities(baseCityEl,plan.base_city);
  if (startEl instanceof HTMLInputElement) startEl.value = plan.start_date || '';
  if (endEl instanceof HTMLInputElement) endEl.value = plan.end_date || '';
  if (includeNorthEl instanceof HTMLInputElement) includeNorthEl.checked = !!plan.include_north;

  const party = getPartyForPlan(plan);
  if (adultsEl instanceof HTMLInputElement) adultsEl.value = String(party.adults ?? 0);
  if (childrenEl instanceof HTMLInputElement) childrenEl.value = String(party.children ?? 0);

  if (!adultsEl?.dataset?.partyWired) {
    if (adultsEl instanceof HTMLInputElement && childrenEl instanceof HTMLInputElement) {
      const syncFromAdultsChildren = () => {
        if (!currentPlan?.id) return;
        const a = Math.max(0, Math.floor(Number(adultsEl.value || 0) || 0));
        const c = Math.max(0, Math.floor(Number(childrenEl.value || 0) || 0));
        savePartyForPlan(currentPlan.id, { adults: a, children: c });
        renderPlanCostSummary();
        renderServiceCatalog();
      };

      adultsEl.addEventListener('input', syncFromAdultsChildren);
      childrenEl.addEventListener('input', syncFromAdultsChildren);
      adultsEl.dataset.partyWired = '1';
    }
  }

  setStatus(saveStatusEl(), '', null);

  renderPlanCostSummary();
}

async function handleCreatePlan(event) {
  event.preventDefault();
  if (!sb) {
    showToast(t('plan.ui.toast.supabaseNotReady', 'Supabase is not ready.'), 'info');
    return;
  }

  const user = await getCurrentUser();
  if (!user) {
    showToast(t('plan.ui.toast.loginFirst', 'Please log in first.'), 'info');
    return;
  }

  const form = el('planCreateForm');
  if (!(form instanceof HTMLFormElement)) return;

  setStatus(createStatusEl(), t('plan.ui.status.creating', 'Creating…'), 'info');

  const title = String(new FormData(form).get('title') || '').trim();
  const baseCity = String(new FormData(form).get('base_city') || '').trim();
  const startDate = String(new FormData(form).get('start_date') || '').trim();
  const endDate = String(new FormData(form).get('end_date') || '').trim();
  const includeNorth = String(new FormData(form).get('include_north') || '') === 'on';

  const aRaw = Math.max(0, Math.floor(Number(new FormData(form).get('adults') || 0) || 0));
  const cRaw = Math.max(0, Math.floor(Number(new FormData(form).get('children') || 0) || 0));
  const sum = aRaw + cRaw;
  const createAdults = sum > 0 ? aRaw : 1;
  const createChildren = sum > 0 ? cRaw : 0;
  const createPeople = Math.max(1, createAdults + createChildren);

  const daysCount = startDate && endDate ? daysBetweenInclusive(startDate, endDate) : null;
  if ((startDate && endDate) && !daysCount) {
    setStatus(createStatusEl(), t('plan.ui.toast.invalidDates', 'Invalid dates.'), 'error');
    return;
  }

  const payload = {
    user_id: user.id,
    title: title || null,
    base_city: baseCity || null,
    start_date: startDate || null,
    end_date: endDate || null,
    days_count: daysCount || null,
    include_north: includeNorth,
    currency: 'EUR',
    people_count: createPeople,
  };

  let created = null;
  let error = null;
  {
    const res = await sb.from('user_plans').insert([payload]).select('*').single();
    created = res.data;
    error = res.error;
  }
  if (error && String(error.message || '').toLowerCase().includes('people_count')) {
    const payload2 = { ...payload };
    delete payload2.people_count;
    const res2 = await sb.from('user_plans').insert([payload2]).select('*').single();
    created = res2.data;
    error = res2.error;
  }

  if (error) {
    console.error('Failed to create plan', error);
    setStatus(createStatusEl(), error.message || t('plan.ui.toast.failedToCreatePlan', 'Failed to create plan'), 'error');
    showToast(error.message || t('plan.ui.toast.failedToCreatePlan', 'Failed to create plan'), 'error');
    return;
  }

  if (created?.id && daysCount && startDate) {
    const dayRows = [];
    for (let i = 0; i < daysCount; i += 1) {
      const date = addDays(startDate, i);
      dayRows.push({
        plan_id: created.id,
        day_index: i + 1,
        date: date,
        city: baseCity || null,
      });
    }

    const { error: dayErr } = await sb
      .from('user_plan_days')
      .insert(dayRows);

    if (dayErr) {
      console.warn('Failed to create plan days', dayErr);
    }
  }

  if (created?.id) {
    savePartyForPlan(created.id, { adults: createAdults, children: createChildren });
  }

  setStatus(createStatusEl(), t('plan.ui.status.created', 'Created.'), 'success');
  form.reset();

  if (created?.id) {
    setHashPlanId(created.id);
    await selectPlanById(created.id, { skipListReload: true });
  }
  await loadPlans({ selectId: created?.id || null });
}

async function handleSavePlan() {
  if (!sb || !currentPlan?.id) return;

  const user = await getCurrentUser();
  if (!user) return;

  const titleEl = el('planEditTitle');
  const baseCityEl = el('planEditBaseCity');
  const startEl = el('planEditStart');
  const endEl = el('planEditEnd');
  const includeNorthEl = el('planEditIncludeNorth');
  const adultsEl = el('planEditAdults');
  const childrenEl = el('planEditChildren');

  const title = titleEl instanceof HTMLInputElement ? titleEl.value.trim() : '';
  const baseCity = baseCityEl instanceof HTMLSelectElement ? baseCityEl.value.trim() : '';
  const startDate = startEl instanceof HTMLInputElement ? startEl.value.trim() : '';
  const endDate = endEl instanceof HTMLInputElement ? endEl.value.trim() : '';
  const includeNorth = includeNorthEl instanceof HTMLInputElement ? includeNorthEl.checked : false;

  const aRaw = adultsEl instanceof HTMLInputElement ? Math.max(0, Math.floor(Number(adultsEl.value || 0) || 0)) : 0;
  const cRaw = childrenEl instanceof HTMLInputElement ? Math.max(0, Math.floor(Number(childrenEl.value || 0) || 0)) : 0;
  const sum = aRaw + cRaw;
  const a = sum > 0 ? aRaw : 1;
  const c = sum > 0 ? cRaw : 0;
  const cleanPeople = Math.max(1, a + c);

  savePartyForPlan(currentPlan.id, { adults: a, children: c });

  const daysCount = startDate && endDate ? daysBetweenInclusive(startDate, endDate) : null;
  if ((startDate && endDate) && !daysCount) {
    setStatus(saveStatusEl(), t('plan.ui.toast.invalidDates', 'Invalid dates.'), 'error');
    return;
  }

  setStatus(saveStatusEl(), t('plan.ui.status.saving', 'Saving…'), 'info');

  const patch = {
    title: title || null,
    base_city: baseCity || null,
    start_date: startDate || null,
    end_date: endDate || null,
    days_count: daysCount || null,
    include_north: includeNorth,
    people_count: cleanPeople,
  };

  let updated = null;
  let error = null;
  {
    const res = await sb.from('user_plans').update(patch).eq('id', currentPlan.id).select('*').single();
    updated = res.data;
    error = res.error;
  }
  if (error && String(error.message || '').toLowerCase().includes('people_count')) {
    const patch2 = { ...patch };
    delete patch2.people_count;
    const res2 = await sb.from('user_plans').update(patch2).eq('id', currentPlan.id).select('*').single();
    updated = res2.data;
    error = res2.error;
  }

  if (error) {
    console.error('Failed to save plan', error);
    setStatus(saveStatusEl(), error.message || t('plan.ui.toast.failedToSave', 'Failed to save'), 'error');
    showToast(error.message || t('plan.ui.toast.failedToSave', 'Failed to save'), 'error');
    return;
  }

  currentPlan = updated || currentPlan;
  setStatus(saveStatusEl(), t('plan.ui.status.saved', 'Saved.'), 'success');
  await loadPlans({ selectId: currentPlan.id });
  await loadPlanDays(currentPlan.id);
  renderServiceCatalog();
  renderPlanCostSummary();
}

async function handleDeletePlan() {
  if (!sb || !currentPlan?.id) return;
  const sure = window.confirm(t('plan.ui.confirm.deletePlan', 'Delete this plan? This cannot be undone.'));
  if (!sure) return;

  const { error } = await sb
    .from('user_plans')
    .delete()
    .eq('id', currentPlan.id);

  if (error) {
    console.error('Failed to delete plan', error);
    showToast(error.message || t('plan.ui.toast.failedToDeletePlan', 'Failed to delete plan'), 'error');
    return;
  }

  showToast(t('plan.ui.toast.planDeleted', 'Plan deleted.'), 'success');
  currentPlan = null;
  setHashPlanId(null);
  renderPlanDetails(null);
  await loadPlans();
}

function escapeHtml(unsafe) {
  if (!unsafe) return '';
  return unsafe
    .toString()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function bookingDialogEl() {
  return el('planBookingDialog');
}
function bookingFormEl() {
  return el('planBookingForm');
}
function bookingFormBodyEl() {
  return el('planBookingFormBody');
}
function bookingFormStatusEl() {
  return el('planBookingFormStatus');
}
function bookingCloseBtnEl() {
  return el('planBookingCloseBtn');
}
function bookingSubmitBtnEl() {
  return el('planBookingSubmitBtn');
}

function plannerCustomerStorageKey() {
  return 'ce_plan_booking_customer_v1';
}

function getSavedPlannerCustomer() {
  try {
    const raw = localStorage.getItem(plannerCustomerStorageKey());
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      name: String(parsed.name || '').trim(),
      email: String(parsed.email || '').trim(),
      phone: String(parsed.phone || '').trim(),
      country: String(parsed.country || '').trim(),
    };
  } catch (_) {
    return null;
  }
}

function savePlannerCustomer(customer) {
  const payload = {
    name: String(customer?.name || '').trim(),
    email: String(customer?.email || '').trim(),
    phone: String(customer?.phone || '').trim(),
    country: String(customer?.country || '').trim(),
    savedAt: Date.now(),
  };
  try {
    localStorage.setItem(plannerCustomerStorageKey(), JSON.stringify(payload));
  } catch (_) {}
}

async function getPrefillCustomerFromSession() {
  const saved = getSavedPlannerCustomer();
  let sessionEmail = '';
  try {
    await waitForAuthReadySafe();
    if (sb?.auth?.getUser) {
      const res = await sb.auth.getUser();
      sessionEmail = String(res?.data?.user?.email || '').trim();
    }
  } catch (_) {}

  return {
    name: saved?.name || '',
    email: saved?.email || sessionEmail || '',
    phone: saved?.phone || '',
    country: saved?.country || '',
  };
}

function wirePlannerBookingDynamicAddressRequirements() {
  const body = bookingFormBodyEl();
  if (!body) return;

  const update = () => {
    const carsCountEl = body.querySelector('input[name="count_cars"]');
    const count = Math.max(0, Math.floor(Number(carsCountEl?.value || 0) || 0));
    for (let i = 0; i < count; i += 1) {
      const pickupSel = body.querySelector(`select[name="car_pickup_location_${i}"]`);
      const returnSel = body.querySelector(`select[name="car_return_location_${i}"]`);
      const pickupAddr = body.querySelector(`input[name="car_pickup_address_${i}"]`);
      const returnAddr = body.querySelector(`input[name="car_return_address_${i}"]`);

      const pickupVal = String(pickupSel?.value || '');
      const returnVal = String(returnSel?.value || '');
      const pickupNeeds = !pickupVal.endsWith(':airport');
      const returnNeeds = !returnVal.endsWith(':airport');

      if (pickupAddr instanceof HTMLInputElement) pickupAddr.required = pickupNeeds;
      if (returnAddr instanceof HTMLInputElement) returnAddr.required = returnNeeds;
    }
  };

  body.addEventListener('change', (e) => {
    const t = e.target;
    if (!(t instanceof HTMLElement)) return;
    if (t.matches('select[name^="car_pickup_location_"]') || t.matches('select[name^="car_return_location_"]')) {
      update();
    }
  });
  update();
}

function buildDayIndexToDateMap() {
  const m = new Map();
  planDaysById.forEach((d) => {
    const idx = Number(d?.day_index || 0) || 0;
    const date = d?.date ? String(d.date) : '';
    if (idx > 0 && date) m.set(idx, date);
  });
  return m;
}

function getSelectedServicesForBooking() {
  const all = [];
  dayItemsByDayId.forEach((items) => {
    (Array.isArray(items) ? items : []).forEach((it) => {
      if (!it || !it.item_type || it.item_type === 'note' || it.item_type === 'poi') return;
      all.push(it);
    });
  });

  const dayById = new Map();
  planDaysById.forEach((d) => dayById.set(String(d.id), d));
  const dayIndexToDate = buildDayIndexToDateMap();

  const byRange = new Map();
  const trips = [];

  all.forEach((it) => {
    const d = it?.data && typeof it.data === 'object' ? it.data : {};
    const rangeId = d.range_id ? String(d.range_id) : '';
    if (rangeId) {
      if (!byRange.has(rangeId)) byRange.set(rangeId, it);
      return;
    }
    if (it.item_type === 'trip') {
      const day = dayById.get(String(it.plan_day_id)) || null;
      const date = day?.date ? String(day.date) : '';
      const ref = catalogData.trips.find((t) => String(t?.id) === String(it.ref_id)) || null;
      trips.push({ item: it, day, date, trip: ref });
    }
  });

  const hotels = [];
  const cars = [];

  byRange.forEach((it) => {
    const d = it?.data && typeof it.data === 'object' ? it.data : {};
    const startIdx = Number(d.range_start_day_index || 0) || 0;
    const endIdx = Number(d.range_end_day_index || 0) || 0;
    const startDate = startIdx > 0 ? (dayIndexToDate.get(startIdx) || '') : '';
    const endDate = endIdx > 0 ? (dayIndexToDate.get(endIdx) || '') : '';

    if (it.item_type === 'hotel') {
      const ref = catalogData.hotels.find((h) => String(h?.id) === String(it.ref_id)) || null;
      hotels.push({ item: it, startIdx, endIdx, startDate, endDate, hotel: ref });
      return;
    }
    if (it.item_type === 'car') {
      const ref = catalogData.cars.find((c) => String(c?.id) === String(it.ref_id)) || null;
      cars.push({ item: it, startIdx, endIdx, startDate, endDate, car: ref });
    }
  });

  return { trips, hotels, cars };
}

async function renderPlannerBookingForm() {
  const body = bookingFormBodyEl();
  if (!body) return;
  if (!currentPlan?.id) {
    body.innerHTML = '<div style="color:#64748b;">Select a plan first.</div>';
    return;
  }

  const selected = getSelectedServicesForBooking();
  const party = getPartyForPlan(currentPlan);

  const customer = await getPrefillCustomerFromSession();

  const dialog=bookingDialogEl();
  dialog.querySelector('h2').textContent=translated('Wspólna rezerwacja','Book together','הזמנה משותפת');
  bookingCloseBtnEl().textContent='×';
  bookingCloseBtnEl().ariaLabel=translated('Zamknij','Close','סגירה');
  bookingSubmitBtnEl().textContent=translated('Wyślij zapytanie','Send request','שליחת בקשה');
  dialog.scrollTop=0;
  const hasTrips = selected.trips.length > 0;
  const hasHotels = selected.hotels.length > 0;
  const hasCars = selected.cars.length > 0;

  if (!hasTrips && !hasHotels && !hasCars) {
    if(rideNotice()){body.innerHTML=rideNotice();const b=bookingSubmitBtnEl();if(b)b.disabled=true;return}
    body.textContent=translated('Dodaj usługę do planu.','Add a service to your plan.','הוסיפו שירות לתוכנית.');bookingSubmitBtnEl().disabled=true;
    return;
  }

  const tripRows = selected.trips
    .map((x, i) => {
      const t = x.trip || {};
      const title = getTripTitle(t) || x.item?.data?.title || 'Trip';
      const date = x.date || '';
      const pm = t?.pricing_model || 'per_person';
      const showHours = pm === 'per_hour';
      const showDays = pm === 'per_day';
      return `
        <div class="card" style="padding:0.75rem; border:1px solid #e2e8f0;">
          <div style="font-weight:700;">${escapeHtml(title)}</div>
          <div style="color:#64748b; font-size:12px;">${escapeHtml(date || '')}</div>
          <input type="hidden" name="trip_ref_id_${i}" value="${escapeHtml(t?.id || x.item?.ref_id || '')}" />
          <input type="hidden" name="trip_date_${i}" value="${escapeHtml(date)}" />
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-top: 0.5rem;">
            <label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a;">
              ${translated('Dorośli','Adults','מבוגרים')}
              <input type="number" name="trip_adults_${i}" min="0" step="1" value="${escapeHtml(String(party.adults || 0))}" />
            </label>
            <label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a;">
              ${translated('Dzieci','Children','ילדים')}
              <input type="number" name="trip_children_${i}" min="0" step="1" value="${escapeHtml(String(party.children || 0))}" />
            </label>
          </div>
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-top: 0.5rem;">
            <label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a; ${showHours ? '' : 'opacity:0.6;'}">
              ${translated('Godziny','Hours','שעות')}
              <input type="number" name="trip_hours_${i}" min="1" step="1" value="1" ${showHours ? '' : 'disabled'} />
            </label>
            <label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a; ${showDays ? '' : 'opacity:0.6;'}">
              ${translated('Dni','Days','ימים')}
              <input type="number" name="trip_days_${i}" min="1" step="1" value="1" ${showDays ? '' : 'disabled'} />
            </label>
          </div>
          <label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a; margin-top:0.5rem;">
            ${translated('Uwagi','Notes','הערות')}
            <textarea name="trip_notes_${i}" rows="2" placeholder="${translated('Dodatkowe informacje','Additional info','מידע נוסף')}"></textarea>
          </label>
        </div>
      `;
    })
    .join('');

  const hotelRows = selected.hotels
    .map((x, i) => {
      const h = x.hotel || {};
      const title = getHotelTitle(h);
      if (isPlannerHotelDisplayOnly(h) || isPlannerHotelDisplayOnly({ id: x.item?.ref_id })) {
        return `<div class="card" data-seven-arches-public-display><strong>${escapeHtml(title)}</strong><p>${translated('Nocleg tylko do wglądu. Usuń go z planu, aby wysłać zapytanie o pozostałe usługi.','Information only. Remove this stay from the plan to request the other services.','לצפייה בלבד. הסירו את הלינה מהתוכנית כדי להזמין שירותים אחרים.')}</p></div>`;
      }
      const arrival = x.startDate || '';
      const departure = x.endDate || '';
      return `
        <div class="card" style="padding:0.75rem; border:1px solid #e2e8f0;">
          <div style="font-weight:700;">${escapeHtml(title)}</div>
          <div style="color:#64748b; font-size:12px;">${escapeHtml(arrival && departure ? `${arrival} → ${departure}` : '')}</div>
          <input type="hidden" name="hotel_ref_id_${i}" value="${escapeHtml(h?.id || x.item?.ref_id || '')}" />
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-top: 0.5rem;">
            <label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a;">
              ${translated('Przyjazd','Arrival','הגעה')}
              <input type="date" name="hotel_arrival_${i}" value="${escapeHtml(arrival)}" required />
            </label>
            <label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a;">
              ${translated('Wyjazd','Departure','עזיבה')}
              <input type="date" name="hotel_departure_${i}" value="${escapeHtml(departure)}" required />
            </label>
          </div>
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-top: 0.5rem;">
            <label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a;">
              ${translated('Dorośli','Adults','מבוגרים')}
              <input type="number" name="hotel_adults_${i}" min="0" step="1" value="${escapeHtml(String(party.adults || 0))}" />
            </label>
            <label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a;">
              ${translated('Dzieci','Children','ילדים')}
              <input type="number" name="hotel_children_${i}" min="0" step="1" value="${escapeHtml(String(party.children || 0))}" />
            </label>
          </div>
          <label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a; margin-top:0.5rem;">
            ${translated('Uwagi','Notes','הערות')}
            <textarea name="hotel_notes_${i}" rows="2" placeholder="${translated('Preferencje i pytania','Preferences, questions...','העדפות ושאלות')}"></textarea>
          </label>
        </div>
      `;
    })
    .join('');

  const carRows = selected.cars
    .map((x, i) => {
      const c = x.car || {};
      const title = x.item?.data?.title || c?.car_model || c?.car_type || 'Car';
      const q=x.item.data?.plan_quote||{};
      const startCity=cityCode(q.city||currentPlan.base_city||c.location);
      const pickupValue=startCity+':'+(q.pickupPlaceType||'hotel');
      const returnValue=cityCode(q.returnCity||startCity)+':'+(q.returnPlaceType||'hotel');
      const pickup = x.startDate || '';
      const ret = x.endDate || '';
      const loc = String(c?.location || '').toLowerCase() || 'paphos';
      const people = Math.max(1, Number(currentPlan?.people_count || 1) || 1);
      return `
        <div class="card" style="padding:0.75rem; border:1px solid #e2e8f0;">
          <div style="font-weight:700;">${escapeHtml(title)}<output data-rental-price="${i}" aria-live="polite"></output></div>
          <input type="hidden" name="car_ref_id_${i}" value="${escapeHtml(c?.id || x.item?.ref_id || '')}" />
          <input type="hidden" name="car_location_${i}" value="${escapeHtml(loc)}" />
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-top: 0.5rem;">
            <label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a;">
              ${translated('Data odbioru','Pickup date','תאריך איסוף')}
              <input type="date" name="car_pickup_date_${i}" value="${escapeHtml(pickup)}" required />
            </label>
            <label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a;">
              ${translated('Data zwrotu','Return date','תאריך החזרה')}
              <input type="date" name="car_return_date_${i}" value="${escapeHtml(ret)}" required />
            </label>
          </div>
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-top: 0.5rem;">
            <label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a;">
              ${translated('Godzina odbioru','Pickup time','שעת איסוף')}
              <input type="time" name="car_pickup_time_${i}" required value="${escapeHtml(q.pickupTime||'10:00')}" />
            </label>
            <label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a;">
              ${translated('Godzina zwrotu','Return time','שעת החזרה')}
              <input type="time" name="car_return_time_${i}" required value="${escapeHtml(q.returnTime||'10:00')}" />
            </label>
          </div>
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-top: 0.5rem;">
            <label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a;">
              ${translated('Miejsce odbioru','Pickup location','מקום איסוף')}
              <select name="car_pickup_location_${i}">
                ${placeOptions(pickupValue)}
              </select>
            </label>
            <label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a;">
              ${translated('Miejsce zwrotu','Return location','מקום החזרה')}
              <select name="car_return_location_${i}">
                ${placeOptions(returnValue)}
              </select>
            </label>
          </div>
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-top: 0.5rem;">
            <label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a;">
              ${translated('Adres odbioru','Pickup address','כתובת איסוף')}
              <input type="text" name="car_pickup_address_${i}"  />
            </label>
            <label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a;">
              ${translated('Adres zwrotu','Return address','כתובת החזרה')}
              <input type="text" name="car_return_address_${i}"  />
            </label>
          </div>
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-top: 0.5rem;">
            <label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a;">
              ${translated('Pasażerowie','Passengers','נוסעים')}
              <input type="number" name="car_num_passengers_${i}" min="1" step="1" value="${escapeHtml(String(people))}" />
            </label>
            <label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a;">
              ${translated('Foteliki dla dzieci','Child seats','מושבי ילדים')}
              <input type="number" name="car_child_seats_${i}" min="0" step="1" value="0" />
            </label>
          </div>
          <label style="display:flex; gap:0.5rem; align-items:center; margin-top:0.5rem;">
            <input type="checkbox" name="car_full_insurance_${i}" />
            ${translated('Pełne ubezpieczenie','Full insurance','ביטוח מלא')}
          </label>
          <label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a; margin-top:0.5rem;">
            ${translated('Numer lotu (opcjonalnie)','Flight number (optional)','מספר טיסה (רשות)')}
            <input type="text" name="car_flight_number_${i}" />
          </label>
          <label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a; margin-top:0.5rem;">
            ${translated('Dodatkowe życzenia','Special requests','בקשות מיוחדות')}
            <textarea name="car_special_requests_${i}" rows="2"></textarea>
          </label>
        </div>
      `;
    })
    .join('');

  body.innerHTML = `
    <div class="card" style="padding: 0.75rem; border:1px solid #e2e8f0;">
      <div style="font-weight:700; margin-bottom:0.5rem;">${translated('Dane kontaktowe','Customer','פרטי קשר')}</div>
      <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
        <label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a;">
          ${translated('Imię i nazwisko','Full name','שם מלא')}
          <input name="customer_name" required value="${escapeHtml(customer.name)}" />
        </label>
        <label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a;">
          ${translated('E-mail','Email','דוא״ל')}
          <input name="customer_email" type="email" required value="${escapeHtml(customer.email)}" />
        </label>
      </div>
      <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-top:0.5rem;">
        <label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a;">
          ${translated('Telefon','Phone','טלפון')}
          <input name="customer_phone" required value="${escapeHtml(customer.phone)}" />
        </label>
        ${hasCars ? `<label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a;">${translated('Kraj zamieszkania','Country (for car booking)','מדינת מגורים')}<input name="customer_country" required value="${escapeHtml(customer.country)}" /></label>` : '<span></span>'}
      </div>
      <label style="display:grid; gap:0.25rem; font-size:12px; color:#0f172a; margin-top:0.5rem;">
        ${translated('Uwagi do całej rezerwacji','Notes for our team (applies to all)','הערות לכל ההזמנה')}
        <textarea name="customer_global_notes" rows="2" placeholder="${translated('Co powinniśmy wiedzieć o podróży?','Anything important about your trip...','מה חשוב שנדע על הנסיעה?')}"></textarea>
      </label>
    </div>
    ${hasTrips ? `<div style="font-weight:800;">${translated('Wycieczki','Trips','טיולים')}</div>${tripRows}` : ''}
    ${hasHotels ? `<div style="font-weight:800;">${translated('Noclegi','Accommodation','לינה')}</div>${hotelRows}` : ''}
    ${hasCars ? `<div style="font-weight:800;">${translated('Wynajem aut','Cars','השכרת רכב')}</div>${carRows}` : ''}
    <input type="hidden" name="has_trips" value="${hasTrips ? '1' : ''}" />
    <input type="hidden" name="has_hotels" value="${hasHotels ? '1' : ''}" />
    <input type="hidden" name="has_cars" value="${hasCars ? '1' : ''}" />
    <input type="hidden" name="count_trips" value="${escapeHtml(String(selected.trips.length))}" />
    <input type="hidden" name="count_hotels" value="${escapeHtml(String(selected.hotels.length))}" />
    <input type="hidden" name="count_cars" value="${escapeHtml(String(selected.cars.length))}" />
  `;
  body.insertAdjacentHTML("afterbegin",rideNotice());
  for(const kind of ['trip','hotel','car'])selected[kind+'s'].forEach(({item},i)=>{
    const opts=item?.data?.options;
    if(!opts)return;
    const set=(key,value)=>{
      const el=body.querySelector('[name="'+kind+'_'+key+'_'+i+'"]');
      if(el&&value!=null){if(el.type==='checkbox')el.checked=!!value;else el.value=value}
    };
    for(const k of ['adults','children','hours','days','num_passengers','child_seats','pickup_address','return_address','full_insurance'])set(k,opts[k]);
    set(kind==='car'?'special_requests':'notes',[formatPoiTimeLabel(item),opts.notes].filter(Boolean).join(' · '));
  });
  const hasDisplayOnlyHotel = selected.hotels.some((x) => isPlannerHotelDisplayOnly(x.hotel) || isPlannerHotelDisplayOnly({ id: x.item?.ref_id }));
  const submitButton = bookingSubmitBtnEl();
  if(submitButton)submitButton.disabled=hasDisplayOnlyHotel;
  const prices=[...body.querySelectorAll('[data-rental-price]')];
  for(const [i,out] of prices.entries()){
    const input=key=>body.querySelector(`[name="car_${key}_${i}"]`);
    let revision=0,timer;
    function refresh(){
      const seq=++revision;
      clearTimeout(timer);
      delete out.dataset.amount;
      out.textContent=translated('Wycena…','Pricing…','מחשב מחיר…');
      submitButton.disabled=true;
      timer=setTimeout(async()=>{
        const val=k=>input(k).value;
        const cfg=rentalParams(val('pickup_location'),val('return_location'),val('pickup_time'),val('return_time'),input('full_insurance').checked);
        let match;
        try{
          if(cfg.pickupTime&&cfg.returnTime&&Number(val('num_passengers'))>0){
            const result=await planCars(sb,cfg.city,val('pickup_date'),val('return_date'),+val('num_passengers'),currentPlan.include_north,currentLang(),catalogData.cars,cfg);
            match=result.find(o=>String(o.id)===String(selected.cars[i].item.ref_id));
          }
        }catch(error){console.error(error)}
        if(seq!==revision||!out.isConnected)return;
        if(match)out.dataset.amount=match.quote.total;
        out.textContent=match?formatMoney(match.quote.total,match.currency||'EUR'):translated('Brak dostępności dla tych danych','Unavailable for this selection','לא זמין לבחירה זו');
        submitButton.disabled=hasDisplayOnlyHotel||prices.some(el=>!el.dataset.amount);
      },240);
    }
    for(const k of ['pickup_date','return_date','pickup_location','return_location','pickup_time','return_time','num_passengers','full_insurance'])input(k).addEventListener('input',refresh);
    refresh();
  }
}

async function submitPlannerBookingForm(event) {
  event.preventDefault();
  if (!sb || !currentPlan?.id) return;

  const form = bookingFormEl();
  if (!(form instanceof HTMLFormElement)) return;

  const fd = new FormData(form);
  const statusEl = bookingFormStatusEl();
  const btn = bookingSubmitBtnEl();
  setStatus(statusEl, '', null);

  const selected = getSelectedServicesForBooking();
  if (selected.hotels.some((x, i) => [x.hotel?.id, x.item?.ref_id, fd.get(`hotel_ref_id_${i}`)]
    .some((id) => isPlannerHotelDisplayOnly({ id })))) {
    setStatus(statusEl, translated('Rezerwacja tego noclegu jest wyłączona. Nie utworzono rezerwacji.','Online booking is not enabled for this accommodation. No booking was created.','לא ניתן להזמין מקום לינה זה. לא נוצרה הזמנה.'), 'error');
    return;
  }

  const customerName = String(fd.get('customer_name') || '').trim();
  const customerEmail = String(fd.get('customer_email') || '').trim();
  const customerPhone = String(fd.get('customer_phone') || '').trim();
  const customerCountry = String(fd.get('customer_country') || '').trim();
  const hasCars = formHasCars(fd);
  const globalNotes = String(fd.get('customer_global_notes') || '').trim();

  if (!customerName || !customerEmail || !customerPhone) {
    setStatus(statusEl, translated('Podaj imię i nazwisko, e-mail i telefon.','Please enter your name, email and phone.','הזינו שם, דוא״ל וטלפון.'), 'error');
    return;
  }
  if (hasCars && !customerCountry) {
    setStatus(statusEl, translated('Podaj kraj zamieszkania.','Enter your country of residence.','הזינו מדינת מגורים.'), 'error');
    return;
  }

  savePlannerCustomer({ name: customerName, email: customerEmail, phone: customerPhone, country: customerCountry });

  if(btn?.disabled||form.inert)return;
  form.inert=true;
  if (btn instanceof HTMLButtonElement) {
    btn.disabled = true;
    btn.textContent = translated('Wysyłanie…','Sending…','שולח…');
  }

  try {
    const user = await getCurrentUser();
    const createdBy = user?.id || null;
    if(!createdBy)throw Error(translated('Zaloguj się ponownie','Please sign in again','התחברו שוב'));
    const tripRows = [];
    selected.trips.forEach((x, i) => {
      const t = x.trip || {};
      const tripId = String(fd.get(`trip_ref_id_${i}`) || t?.id || x.item?.ref_id || '').trim();
      const tripDate = String(fd.get(`trip_date_${i}`) || x.date || '').trim();
      const adults = Math.max(0, Math.floor(Number(fd.get(`trip_adults_${i}`) || 0) || 0));
      const children = Math.max(0, Math.floor(Number(fd.get(`trip_children_${i}`) || 0) || 0));
      const hours = Math.max(1, Math.floor(Number(fd.get(`trip_hours_${i}`) || 1) || 1));
      const days = Math.max(1, Math.floor(Number(fd.get(`trip_days_${i}`) || 1) || 1));
      const notes = String(fd.get(`trip_notes_${i}`) || '').trim();
      const mergedNotes = [notes, globalNotes].filter(Boolean).join('\n');

      const total = calcTripTotal(t, { adults, children, hours, days });
      tripRows.push({
        trip_id: tripId || null,
        trip_slug: t?.slug || null,
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: customerPhone || null,
        trip_date: tripDate || null,
        arrival_date: tripDate || null,
        departure_date: tripDate || null,
        num_adults: adults,
        num_children: children,
        num_hours: hours,
        num_days: days,
        notes: mergedNotes || null,
        total_price: Number(total || 0) || 0,
        lang: currentLang(),
        status: 'pending',
        plan_id: currentPlan.id,
        source: 'planner',
        created_by: createdBy,
        user_id: createdBy,
      });
    });

    const hotelRows = [];
    selected.hotels.forEach((x, i) => {
      const h = x.hotel || {};
      const hotelId = String(fd.get(`hotel_ref_id_${i}`) || h?.id || x.item?.ref_id || '').trim();
      const arrival = String(fd.get(`hotel_arrival_${i}`) || x.startDate || '').trim();
      const departure = String(fd.get(`hotel_departure_${i}`) || x.endDate || '').trim();
      const adults = Math.max(0, Math.floor(Number(fd.get(`hotel_adults_${i}`) || 0) || 0));
      const children = Math.max(0, Math.floor(Number(fd.get(`hotel_children_${i}`) || 0) || 0));
      const notes = String(fd.get(`hotel_notes_${i}`) || '').trim();
      const mergedNotes = [notes, globalNotes].filter(Boolean).join('\n');

      const nights = Math.max(1, nightsBetween(arrival, departure));
      const persons = adults + children;
      const res = hotelPricingEngine?.calculateHotelPrice
        ? hotelPricingEngine.calculateHotelPrice(h, Math.max(1, persons), nights, { arrivalDate: arrival, departureDate: departure })
        : calculateHotelPrice(h, Math.max(1, persons), nights);
      const total = Number(res?.total || 0) || 0;

      hotelRows.push({
        hotel_id: hotelId || null,
        category_id: h?.category_id || null,
        hotel_slug: h?.slug || null,
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: customerPhone || null,
        arrival_date: arrival,
        departure_date: departure,
        num_adults: adults,
        num_children: children,
        nights: Number(res?.billableNights || nights),
        notes: mergedNotes || null,
        total_price: total,
        lang: currentLang(),
        status: 'pending',
        plan_id: currentPlan.id,
        source: 'planner',
        created_by: createdBy,
        user_id: createdBy,
      });
    });

    const carRows = [];
    const defaultAirport = cityToCarLocation(currentPlan?.base_city) === 'larnaca' ? 'airport_lca' : 'airport_pfo';
    for(const [i,x] of selected.cars.entries()){
      const c = x.car || {};
      const pickupDate = String(fd.get(`car_pickup_date_${i}`) || x.startDate || '').trim();
      const returnDate = String(fd.get(`car_return_date_${i}`) || x.endDate || '').trim();
      const pickupTime = String(fd.get(`car_pickup_time_${i}`) || '10:00').trim() || '10:00';
      const returnTime = String(fd.get(`car_return_time_${i}`) || '10:00').trim() || '10:00';
      const origin=String(fd.get(`car_pickup_location_${i}`));const pickupLoc=bookingLocation(origin);
      const destination=String(fd.get(`car_return_location_${i}`));const returnLoc=bookingLocation(destination);
      const pickupAddr = String(fd.get(`car_pickup_address_${i}`) || '').trim();
      const returnAddr = String(fd.get(`car_return_address_${i}`) || '').trim();
      const passengers = Math.max(1, Math.floor(Number(fd.get(`car_num_passengers_${i}`) || 1) || 1));
      const childSeats = Math.max(0, Math.floor(Number(fd.get(`car_child_seats_${i}`) || 0) || 0));
      const fullInsurance = String(fd.get(`car_full_insurance_${i}`) || '') === 'on';
      const flightNumber = String(fd.get(`car_flight_number_${i}`) || '').trim();
      const special = String(fd.get(`car_special_requests_${i}`) || '').trim();
      const mergedSpecial = [origin.split(':')[0]+' → '+destination.split(':')[0], special, globalNotes].filter(Boolean).join('\n');
      const loc = String(fd.get(`car_location_${i}`) || c?.location || 'paphos').toLowerCase() || 'paphos';

      const config=rentalParams(origin,destination,pickupTime,returnTime,fullInsurance);
      if((config.pickupPlaceType!=='airport'&&!pickupAddr)||(config.returnPlaceType!=='airport'&&!returnAddr))throw Error(translated('Podaj wymagane adresy.','Enter the required addresses.','הזינו כתובות.'));
      const valid=await planCars(sb,config.city,pickupDate,returnDate,passengers,currentPlan.include_north,currentLang(),catalogData.cars,config);
      const confirmed=valid.find(o=>String(o.id)===String(x.item.ref_id));
      const shown=form.querySelector(`[data-rental-price="${i}"]`);
      if(!confirmed||Number(shown?.dataset.amount)!==confirmed.quote.total)throw Error(translated('Sprawdź ponownie cenę i dostępność auta.','Recheck car price and availability.','בדקו מחדש מחיר וזמינות.'));
      const carModel=getCarTitle(confirmed);
      carRows.push({
        offer_id:confirmed.id,pickup_city_code:config.city,return_city_code:config.returnCity,
        full_name: customerName,
        email: customerEmail,
        phone: customerPhone,
        country: customerCountry,
        car_model: carModel,
        location: confirmed.location||loc,
        pickup_date: pickupDate,
        pickup_time: pickupTime,
        pickup_location: pickupLoc,
        pickup_address: pickupAddr || null,
        return_date: returnDate,
        return_time: returnTime,
        return_location: returnLoc,
        return_address: returnAddr || null,
        num_passengers: passengers,
        child_seats: childSeats,
        full_insurance: fullInsurance,
        flight_number: flightNumber || null,
        special_requests: mergedSpecial || null,
        lang: currentLang(),
        status: 'pending',
        source: 'planner',
        plan_id: currentPlan.id,
        created_by: createdBy,
        currency: (currentPlan?.currency || 'EUR').toUpperCase(),
      });
    }

    if (tripRows.length) {
      const { error } = await sb.from('trip_bookings').insert(tripRows);
      if (error) throw error;
    }
    if (hotelRows.length) {
      const { error } = await sb.from('hotel_bookings').insert(hotelRows);
      if (error) throw error;
    }
    if (carRows.length) {
      const { error } = await sb.from('car_bookings').insert(carRows);
      if (error) throw error;
    }

    setStatus(statusEl, t('plan.ui.booking.requestSent', 'Request sent. Please check your email and Spam folder within 24 hours.'), 'success');
    showToast(t('plan.ui.toast.bookingRequestSent', 'Booking request sent.'), 'success');
    const dialog = bookingDialogEl();
    if (dialog && typeof dialog.close === 'function') dialog.close();
  } catch (e) {
    console.error('Planner booking submit failed', e);
    setStatus(statusEl, e?.message || t('plan.ui.toast.failedToSendRequest', 'Failed to send request.'), 'error');
    showToast(e?.message || t('plan.ui.toast.failedToSendRequest', 'Failed to send request.'), 'error');
  } finally {
    form.inert=false;
    if (btn instanceof HTMLButtonElement) {
      btn.disabled = !!form.querySelector('[data-rental-price]:not([data-amount])');
      btn.textContent = translated('Wyślij zapytanie','Send request','שליחת בקשה');
    }
  }
}

function wireEvents() {
  const form = el('planCreateForm');
  if (form instanceof HTMLFormElement) {
    form.addEventListener('submit', handleCreatePlan);
  }

  const refreshBtn = el('planRefreshBtn');
  if (refreshBtn instanceof HTMLButtonElement) {
    refreshBtn.addEventListener('click', async () => {
      if (currentPlan?.id) {
        await selectPlanById(currentPlan.id, { skipListReload: true });
        await loadPlans({ selectId: currentPlan.id });
      } else {
        await loadPlans();
      }
    });
  }

  const saveBtn = el('planSaveBtn');
  if (saveBtn instanceof HTMLButtonElement) {
    saveBtn.addEventListener('click', handleSavePlan);
  }

  const regenBtn = el('planRegenDaysBtn');
  if (regenBtn instanceof HTMLButtonElement) {
    regenBtn.addEventListener('click', regeneratePlanDays);
  }

  const delBtn = el('planDeleteBtn');
  if (delBtn instanceof HTMLButtonElement) {
    delBtn.addEventListener('click', handleDeletePlan);
  }

  const pdfBtn = el('planPdfBtn');
  if (pdfBtn instanceof HTMLButtonElement && !pdfBtn.dataset.wired) {
    pdfBtn.addEventListener('click', () => downloadPlanPdf());
    pdfBtn.dataset.wired = '1';
  }

  const emailBtn = el('planEmailBtn');
  if (emailBtn instanceof HTMLButtonElement && !emailBtn.dataset.wired) {
    emailBtn.addEventListener('click', () => emailPlanToUser());
    emailBtn.dataset.wired = '1';
  }

  const reqBtn = requestBookingBtnEl();
  if (reqBtn instanceof HTMLButtonElement && !reqBtn.dataset.wired) {
    reqBtn.addEventListener('click', async () => {
      if (!currentPlan?.id) return;
      const dialog = bookingDialogEl();
      if (!dialog || typeof dialog.showModal !== 'function') {
        const s = computePlanCostSummary();
        const msg = `${t('plan.ui.booking.collectedPrefix', 'Collected:')} ${t('plan.ui.cost.trips', 'Trips')} ${formatMoney(s.tripsTotal, s.currency)}, ${t('plan.ui.cost.cars', 'Cars')} ${formatMoney(s.carsTotal, s.currency)}, ${t('plan.ui.cost.accommodation', 'Hotels')} ${formatMoney(s.hotelsTotal, s.currency)}.`;
        setStatus(requestBookingStatusEl(), msg, 'info');
        showToast(t('plan.ui.toast.bookingFormUnavailable', 'Booking form unavailable in this browser.'), 'info');
        return;
      }
      await renderPlannerBookingForm();
      wirePlannerBookingDynamicAddressRequirements();
      setStatus(bookingFormStatusEl(), '', null);
      dialog.showModal();
    });
    reqBtn.dataset.wired = '1';
  }

  const closeBtn = bookingCloseBtnEl();
  if (closeBtn instanceof HTMLButtonElement && !closeBtn.dataset.wired) {
    closeBtn.addEventListener('click', () => {
      const dialog = bookingDialogEl();
      if (dialog && typeof dialog.close === 'function') dialog.close();
    });
    closeBtn.dataset.wired = '1';
  }

  const bookingForm = bookingFormEl();
  if (bookingForm instanceof HTMLFormElement && !bookingForm.dataset.wired) {
    bookingForm.addEventListener('submit', submitPlannerBookingForm);
    bookingForm.dataset.wired = '1';
  }

  window.addEventListener('hashchange', async () => {
    const id = parseHashPlanId();
    if (id) {
      await selectPlanById(id);
    }
  });
}


function translated(pl,en,he){return currentLang()==='pl'?pl:currentLang()==='he'?he:en}
function fillCities(select,value=''){
  if(!select)return;
  select.replaceChildren(new Option(translated('Wybierz miasto noclegu','Select your stay city','בחירת עיר לינה'),''));
  for(const [name] of bases)select.add(new Option(localBase(name,currentLang()),name));
  const canonical=bases.find(([name])=>cityCode(name)===cityCode(value))?.[0];
  if(value&&!canonical)select.add(new Option(value,value));
  select.value=canonical||value||'';
}
async function init() {
  const updateCities=()=>['planBaseCity','planEditBaseCity'].forEach(id=>fillCities(el(id),el(id)?.value));
  updateCities();
  document.addEventListener('wakacjecypr:languagechange',updateCities);
  drawTrip();
  wireCeLightboxDelegation();
  const ok = await ensureSupabase();
  if (!ok) {
    setStatus(createStatusEl(), t('plan.ui.toast.supabaseNotReady', 'Supabase not ready. Please refresh the page.'), 'error');
    setStatus(saveStatusEl(), t('plan.ui.toast.supabaseNotReady', 'Supabase not ready. Please refresh the page.'), 'error');
    return;
  }

  try {
    await waitForAuthReadySafe({ timeoutMs: 7000 });
  } catch (_) {}
  try {
    await ensureSupabaseSessionFromPersistedSnapshot({ timeoutMs: 7000 });
  } catch (_) {}

  setCurrentYear();

  wireEvents();
  wireDayLanguageRefresh();

  try {
    const u = await getCurrentUser();
    if (u?.id) {
      setSavedCatalogUidCache(u.id);
      await syncSavedCatalogWithRemoteForUser(u.id);
    } else {
      setSavedCatalogUidCache('anon');
    }
  } catch (_) {
    setSavedCatalogUidCache('anon');
  }

  try {
    sb.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_OUT') {
        setSavedCatalogUidCache('anon');
      }

      if (session?.user?.id) {
        setSavedCatalogUidCache(session.user.id);
        await syncSavedCatalogWithRemoteForUser(session.user.id);
      }

      if (event === 'SIGNED_OUT') {
        currentPlan = null;
        renderPlanDetails(null);
        setLastSelectedPlanId(null);
        await loadPlans();
        renderServiceCatalog();
        return;
      }

      if (event === 'INITIAL_SESSION' && !session) {
        const desired = parseHashPlanId() || getLastSelectedPlanId();
        await loadPlans({ selectId: desired || null });
        return;
      }

      if (!session) {
        await loadPlans();
        return;
      }

      if (currentPlan?.id) {
        return;
      }

      const desired = parseHashPlanId() || getLastSelectedPlanId();
      if (desired) {
        await selectPlanById(desired, { skipListReload: true });
      }
      await loadPlans({ selectId: desired || null });
    });
  } catch (_) {}

  await loadPlans();

  const desiredId = parseHashPlanId() || getLastSelectedPlanId();
  if (desiredId) {
    await selectPlanById(desiredId);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  void init();
}
