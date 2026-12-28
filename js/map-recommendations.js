/**
 * MAP RECOMMENDATIONS - CyprusEye
 * Zielone znaczniki rekomendacji na mapie głównej
 */

// ============================================================================
// STATE
// ============================================================================
let mapRecommendations = [];
let recommendationMarkers = new Map();
let recommendationMapById = new Map();
let recommendationModalOpen = false;
let recommendationMapInstance = null;
let recommendationMarkersVisible = true;
let recommendationCategoryFilterSlugs = new Set();
let pendingPromoReveal = null;
let promoAuthStateListenerAttached = false;
const RECOMMENDATION_MARKER_Z_INDEX_BASE = 4200;

function normalizeRecommendationLang(value) {
  const normalized = String(value || '').trim().toLowerCase().split('-')[0];
  if (normalized === 'pl' || normalized === 'en' || normalized === 'he') return normalized;
  return 'en';
}

function getCurrentLanguage() {
  const i18n = window.appI18n || {};
  return normalizeRecommendationLang(i18n.language || document.documentElement.lang || 'en');
}

function isRecommendationPolish(language = getCurrentLanguage()) {
  return normalizeRecommendationLang(language) === 'pl';
}

function recommendationText(pl, en, language = getCurrentLanguage(), he = '') {
  const normalized = normalizeRecommendationLang(language);
  if (normalized === 'pl') return pl || en || he || '';
  if (normalized === 'he') return he || en || pl || '';
  return en || pl || he || '';
}

function pickRecommendationField(source, fieldName, language = getCurrentLanguage(), fallback = '') {
  if (window.CELanguage?.pickLocalizedField) {
    return window.CELanguage.pickLocalizedField(source, fieldName, language, fallback);
  }

  const chain = language === 'pl' ? ['pl', 'en'] : language === 'he' ? ['he', 'en', 'pl'] : ['en', 'pl'];
  if (source?.[fieldName] && typeof source[fieldName] === 'object' && !Array.isArray(source[fieldName])) {
    for (const code of chain) {
      if (source[fieldName][code]) return source[fieldName][code];
    }
    const first = Object.values(source[fieldName]).find(Boolean);
    if (first) return first;
  }
  for (const code of chain) {
    const value = source?.[`${fieldName}_${code}`] || (code === 'pl' ? source?.[fieldName] : '');
    if (value) return value;
  }
  return fallback;
}

// ============================================================================
// TRACKING FUNCTIONS
// ============================================================================
async function trackRecommendationView(recId) {
  try {
    const supabase = window.getSupabase ? window.getSupabase() : (window.sb || null);
    if (!supabase) return;
    
    await supabase.from('recommendation_views').insert([{ 
      recommendation_id: recId 
    }]);
    console.log('✅ [map-rec] View tracked:', recId);
  } catch (e) {
    console.warn('[map-rec] Track view error:', e);
  }
}

async function trackRecommendationClick(recId, clickType) {
  try {
    const supabase = window.getSupabase ? window.getSupabase() : (window.sb || null);
    if (!supabase) return;
    
    await supabase.from('recommendation_clicks').insert([{ 
      recommendation_id: recId,
      click_type: clickType
    }]);
    console.log('✅ [map-rec] Click tracked:', recId, clickType);
  } catch (e) {
    console.warn('[map-rec] Track click error:', e);
  }
}

function safeDecodeURIComponent(value) {
  if (typeof value !== 'string') {
    return '';
  }
  try {
    return decodeURIComponent(value);
  } catch (_) {
    return value;
  }
}

function openAuthLoginGate() {
  try {
    if (window.__authModalController && typeof window.__authModalController.open === 'function') {
      window.__authModalController.open('login');
      return true;
    }
  } catch (_) {}

  try {
    if (typeof window.openAuthModal === 'function') {
      window.openAuthModal('login');
      return true;
    }
  } catch (_) {}

  const loginOpener =
    document.querySelector('[data-open-auth][data-auth-target="login"]') ||
    document.querySelector('[data-open-auth]');

  if (loginOpener instanceof HTMLElement) {
    loginOpener.click();
    return true;
  }

  console.warn('[map-recommendations] Auth opener not found for promo code gate.');
  return false;
}

function revealRecommendationPromoCode(id, code) {
  const normalizedId = String(id || '');
  const promoCode = String(code || '').trim();
  if (!normalizedId || !promoCode) {
    return false;
  }

  const codeEl = document.getElementById(`recPromoCode-${normalizedId}`);
  if (!(codeEl instanceof HTMLElement)) {
    return false;
  }
  if (codeEl.dataset.visible === 'true') {
    return true;
  }

  trackRecommendationClick(normalizedId, 'promo_code');
  codeEl.textContent = promoCode;
  codeEl.dataset.visible = 'true';
  codeEl.style.display = 'block';
  return true;
}

function ensurePromoAuthStateListener() {
  if (promoAuthStateListenerAttached) {
    return;
  }
  promoAuthStateListenerAttached = true;

  document.addEventListener('ce-auth:state', () => {
    if (!pendingPromoReveal) {
      return;
    }
    const user = window.CE_STATE?.session?.user || null;
    if (!user) {
      return;
    }

    const payload = pendingPromoReveal;
    pendingPromoReveal = null;
    void window.showRecommendationPromoCode(payload.id);
  });
}

const recommendationIconCache = new Map();

function normalizeCategorySlug(value) {
  const normalized = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return normalized || 'uncategorized';
}

function getRecommendationCategoryMeta(rec) {
  const category = rec?.recommendation_categories || {};
  const linkedPoiCategoryDirect = category?.poi_categories && typeof category.poi_categories === 'object'
    ? category.poi_categories
    : null;

  const fallbackSlug = normalizeCategorySlug(
    category.slug
    || category.name_en
    || category.name_pl
    || rec?.category_name_en
    || rec?.category_name_pl
    || 'uncategorized'
  );
  const poiCategories = Array.isArray(window.POI_CATEGORIES_DATA) ? window.POI_CATEGORIES_DATA : [];
  const linkedPoiCategoryById = (() => {
    const id = String(category?.poi_category_id || '').trim();
    if (!id) return null;
    return poiCategories.find((item) => String(item?.id || '').trim() === id) || null;
  })();
  const linkedPoiCategoryBySlug = poiCategories.find((item) => normalizeCategorySlug(item?.slug || '') === fallbackSlug) || null;
  const linkedPoiCategory = linkedPoiCategoryDirect || linkedPoiCategoryById || linkedPoiCategoryBySlug || null;

  const slug = normalizeCategorySlug(linkedPoiCategory?.slug || fallbackSlug);
  const icon = String(
    linkedPoiCategory?.icon
    || category.icon
    || rec?.category_icon
    || rec?.icon
    || '📍'
  ).trim() || '📍';

  const lang = getCurrentLanguage();
  const name = pickRecommendationField(linkedPoiCategory || category, 'name', lang, slug);
  const color = String(linkedPoiCategory?.color || category.color || rec?.category_color || '#22c55e').trim() || '#22c55e';

  return { slug, icon, name, color };
}

function matchesRecommendationCategoryFilter(rec) {
  if (!recommendationCategoryFilterSlugs || recommendationCategoryFilterSlugs.size === 0) {
    return true;
  }
  const meta = getRecommendationCategoryMeta(rec);
  return recommendationCategoryFilterSlugs.has(meta.slug);
}

function applyRecommendationMarkerVisibility(mapInstance = recommendationMapInstance) {
  const targetMap = mapInstance || recommendationMapInstance;
  if (!targetMap || typeof targetMap.hasLayer !== 'function') {
    return;
  }

  recommendationMarkers.forEach((marker, recId) => {
    if (!marker) return;
    const rec = recommendationMapById.get(String(recId)) || null;
    const passesCategory = rec ? matchesRecommendationCategoryFilter(rec) : true;
    const shouldShow = recommendationMarkersVisible && passesCategory;

    if (shouldShow) {
      if (!targetMap.hasLayer(marker)) {
        marker.addTo(targetMap);
      }
    } else if (targetMap.hasLayer(marker)) {
      targetMap.removeLayer(marker);
    }
  });
}

function getRecommendationEmoji(rec) {
  const meta = getRecommendationCategoryMeta(rec);
  const raw = String(meta.icon || '📍').trim();
  if (!raw) return '📍';
  const glyph = Array.from(raw).slice(0, 2).join('');
  return glyph || '📍';
}

function getRecommendationIcon(rec) {
  if (typeof L === 'undefined' || typeof L.divIcon !== 'function') {
    return null;
  }

  const emoji = getRecommendationEmoji(rec);
  if (recommendationIconCache.has(emoji)) {
    return recommendationIconCache.get(emoji);
  }

  const icon = L.divIcon({
    className: 'recommendation-marker',
    html: `<span class="recommendation-marker__emoji" aria-hidden="true">${emoji}</span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -16],
  });
  recommendationIconCache.set(emoji, icon);
  return icon;
}

function getRecommendationMarkersStats(mapInstance = recommendationMapInstance) {
  const targetMap = mapInstance || recommendationMapInstance;
  let visibleCount = 0;

  recommendationMarkers.forEach((marker) => {
    if (!marker || !recommendationMarkersVisible) {
      return;
    }
    if (!targetMap || typeof targetMap.hasLayer !== 'function') {
      return;
    }
    if (targetMap.hasLayer(marker)) {
      visibleCount += 1;
    }
  });

  return {
    total: mapRecommendations.length,
    rendered: recommendationMarkers.size,
    visible: recommendationMarkersVisible ? visibleCount : 0,
    isVisible: recommendationMarkersVisible,
  };
}

function getMapRecommendationsData() {
  return Array.isArray(mapRecommendations) ? [...mapRecommendations] : [];
}

function getVisibleRecommendationIdsForMap(mapInstance = recommendationMapInstance) {
  if (!recommendationMarkersVisible) {
    return [];
  }

  const targetMap = mapInstance || recommendationMapInstance;
  const visibleIds = [];
  recommendationMarkers.forEach((marker, recId) => {
    if (!marker) return;
    if (targetMap && typeof targetMap.hasLayer === 'function') {
      if (targetMap.hasLayer(marker)) {
        visibleIds.push(String(recId));
      }
      return;
    }
    visibleIds.push(String(recId));
  });
  return visibleIds;
}

function getRecommendationMarkerById(recId) {
  const id = String(recId || '').trim();
  if (!id) return null;
  return recommendationMarkers.get(id) || null;
}

function openRecommendationMarkerPopup(recId, mapInstance = recommendationMapInstance) {
  const marker = getRecommendationMarkerById(recId);
  if (!marker) {
    return;
  }

  const targetMap = mapInstance || recommendationMapInstance;
  try {
    if (targetMap && typeof targetMap.hasLayer === 'function' && !targetMap.hasLayer(marker)) {
      marker.addTo(targetMap);
    }
    if (targetMap && typeof targetMap.setView === 'function') {
      targetMap.setView(marker.getLatLng(), Math.max(13, targetMap.getZoom() || 13), { animate: true });
    }
  } catch (_) {}
}

function dispatchRecommendationMarkersUpdate(mapInstance = recommendationMapInstance) {
  try {
    window.dispatchEvent(new CustomEvent('mapRecommendationMarkersUpdated', {
      detail: getRecommendationMarkersStats(mapInstance),
    }));
  } catch (_) {}
}

function setRecommendationMarkersVisibility(mapInstance, visible = true) {
  const targetMap = mapInstance || recommendationMapInstance;
  if (!targetMap) {
    recommendationMarkersVisible = Boolean(visible);
    dispatchRecommendationMarkersUpdate();
    return;
  }

  recommendationMarkersVisible = Boolean(visible);
  applyRecommendationMarkerVisibility(targetMap);
  dispatchRecommendationMarkersUpdate(targetMap);
}

function setRecommendationCategoryFilter(mapInstance, categorySlugs = []) {
  if (Array.isArray(categorySlugs) && categorySlugs.length > 0) {
    recommendationCategoryFilterSlugs = new Set(
      categorySlugs
        .map((slug) => normalizeCategorySlug(slug))
        .filter(Boolean)
    );
  } else {
    recommendationCategoryFilterSlugs = new Set();
  }

  const targetMap = mapInstance || recommendationMapInstance;
  if (targetMap) {
    applyRecommendationMarkerVisibility(targetMap);
    dispatchRecommendationMarkersUpdate(targetMap);
  } else {
    dispatchRecommendationMarkersUpdate();
  }
}

// ============================================================================
// LOAD RECOMMENDATIONS
// ============================================================================
let recommendationStartupPromise = null;
async function waitForMapRecommendationClient() {
  for (let attempt = 0; attempt < 50; attempt++) {
    const client = window.supabaseClient || window.sb || window.__SB__ || window.getSupabase?.();
    if (client) return client;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  return null;
}
function preloadMapRecommendations() {
  if (!recommendationStartupPromise) recommendationStartupPromise = loadRecommendationsForMap();
  return recommendationStartupPromise;
}

async function loadRecommendationsForMap() {
  try {
    // Get Supabase client
    const supabase = await waitForMapRecommendationClient();
    
    if (!supabase) {
      console.warn('[map-recommendations] Supabase client not available');
      return [];
    }
    
    console.log('🟢 Loading recommendations for map...');
    
    let data = null;
    let error = null;

    const primaryQuery = await supabase
      .from('recommendations')
      .select('id,category_id,title_pl,title_en,title_el,title_he,description_pl,description_en,description_el,description_he,location_name,latitude,longitude,image_url,images,google_url,website_url,phone,email,has_promo_code,discount_text_pl,discount_text_en,discount_text_el,discount_text_he,offer_text_pl,offer_text_en,offer_text_el,offer_text_he,display_order,priority,view_count,click_count,active,featured,created_at,updated_at, recommendation_categories(name_pl, name_en, name_he, icon, color, poi_category_id, poi_categories(slug, name_en, name_pl, name_he, icon, color))')
      .eq('active', true)
      .not('latitude', 'is', null)
      .not('longitude', 'is', null);
    data = primaryQuery.data;
    error = primaryQuery.error;

    if (error) {
      const message = String(error?.message || error?.details || '');
      if (/poi_category_id|poi_categories|column .* does not exist|Could not find/i.test(message)) {
        const fallbackQuery = await supabase
          .from('recommendations')
          .select('id,category_id,title_pl,title_en,title_el,title_he,description_pl,description_en,description_el,description_he,location_name,latitude,longitude,image_url,images,google_url,website_url,phone,email,has_promo_code,discount_text_pl,discount_text_en,discount_text_el,discount_text_he,offer_text_pl,offer_text_en,offer_text_el,offer_text_he,display_order,priority,view_count,click_count,active,featured,created_at,updated_at, recommendation_categories(name_pl, name_en, name_he, icon, color)')
          .eq('active', true)
          .not('latitude', 'is', null)
          .not('longitude', 'is', null);
        data = fallbackQuery.data;
        error = fallbackQuery.error;
      }
    }
    
    if (error) {
      console.warn('[map-recommendations] Error loading:', error);
      return [];
    }
    
    mapRecommendations = data || [];
    recommendationMapById = new Map(
      mapRecommendations.map((rec) => [String(rec?.id || ''), rec]).filter(([id]) => !!id)
    );
    console.log(`✅ Loaded ${mapRecommendations.length} recommendations with coordinates`);
    dispatchRecommendationMarkersUpdate();
    
    return mapRecommendations;
  } catch (error) {
    console.warn('[map-recommendations] Exception:', error);
    return [];
  }
}

// ============================================================================
// SYNC MARKERS
// ============================================================================
function syncRecommendationMarkers(mapInstance) {
  if (!mapInstance) {
    console.warn('[map-recommendations] Map is not ready');
    return;
  }
  recommendationMapInstance = mapInstance;

  if (mapRecommendations.length === 0) {
    console.log('[map-recommendations] No recommendations to display');
    dispatchRecommendationMarkersUpdate(mapInstance);
    return;
  }
  
  console.log(`🟢 Syncing ${mapRecommendations.length} recommendation markers...`);
  
  mapRecommendations.forEach((rec) => {
    if (!rec.latitude || !rec.longitude) return;
    const recId = String(rec.id || '').trim();
    if (!recId) return;
    const icon = getRecommendationIcon(rec);
    if (!icon) return;
    
    const hasMarker = recommendationMarkers.has(recId);
    if (!hasMarker) {
      const marker = L.marker([rec.latitude, rec.longitude], {
        icon,
        zIndexOffset: RECOMMENDATION_MARKER_Z_INDEX_BASE,
      });
      if (recommendationMarkersVisible) {
        marker.addTo(mapInstance);
      }
      marker.unbindPopup();

      marker.on('click', () => {
        try {
          window.dispatchEvent(new CustomEvent('ce:map-item-selected', {
            detail: { type: 'recommendation', id: recId },
          }));
        } catch (_) {}
        if (typeof window.setCurrentMapItem === 'function') {
          window.setCurrentMapItem(
            { type: 'recommendation', id: recId },
            { focus: false, scroll: false, force: true }
          );
        }
      });
      
      recommendationMarkers.set(recId, marker);
    } else {
      const marker = recommendationMarkers.get(recId);
      if (marker && typeof marker.setIcon === 'function') {
        marker.setIcon(icon);
        marker.setZIndexOffset(RECOMMENDATION_MARKER_Z_INDEX_BASE);
      }
      marker.unbindPopup();
      if (recommendationMarkersVisible) {
        if (!mapInstance.hasLayer(marker)) {
          marker.addTo(mapInstance);
        }
      } else if (mapInstance.hasLayer(marker)) {
        mapInstance.removeLayer(marker);
      }
    }
  });
  recommendationMapById = new Map(
    mapRecommendations.map((rec) => [String(rec?.id || ''), rec]).filter(([id]) => !!id)
  );
  applyRecommendationMarkerVisibility(mapInstance);
  console.log(`✅ Synced ${recommendationMarkers.size} recommendation markers`);
  dispatchRecommendationMarkersUpdate(mapInstance);
}

// ============================================================================
// CREATE POPUP
// ============================================================================

function createRecommendationPopup(rec) {
  const category = rec.recommendation_categories || {};
  const lang = getCurrentLanguage();
  const saveLabel = recommendationText('Zapisz', 'Save', lang, 'שמירה');

  const title = pickRecommendationField(rec, 'title', lang, recommendationText('Bez tytułu', 'Untitled', lang, 'ללא כותרת'));
  
  const categoryName = pickRecommendationField(category, 'name', lang);
  
  const discount = pickRecommendationField(rec, 'discount_text', lang);
  
  const detailsLabel = recommendationText('Zobacz szczegóły', 'View details', lang, 'פרטים נוספים');
  
  return `
    <div class="rec-map-popup" style="min-width: 220px; padding: 4px;">
      ${rec.image_url ? `
        <img src="${rec.image_url}" alt="${title}" style="width: 100%; height: 100px; object-fit: cover; border-radius: 8px; margin-bottom: 10px;" loading="lazy" />
      ` : ''}
      
      <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 6px; font-size: 12px; color: #22c55e; font-weight: 600;">
        <span>${category.icon || '🎁'}</span>
        <span>${categoryName}</span>
        ${discount ? `<span style="background: #dcfce7; color: #166534; padding: 2px 6px; border-radius: 4px; font-size: 11px; margin-left: auto;">🎁 ${discount}</span>` : ''}
      </div>
      
      <h3 style="margin: 0 0 8px 0; font-size: 16px; font-weight: 700; color: #111827; line-height: 1.3;">${title}</h3>
      
      ${rec.location_name ? `
        <div style="display: flex; align-items: center; gap: 4px; color: #6b7280; font-size: 13px; margin-bottom: 10px;">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
            <circle cx="12" cy="10" r="3"/>
          </svg>
          ${rec.location_name}
        </div>
      ` : ''}
      
      <div style="display:flex; gap:8px; align-items:center;">
        <button 
          onclick="openRecommendationDetailModal('${rec.id}')" 
          style="
            flex: 1;
            padding: 10px 16px;
            background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
            color: white;
            border: none;
            border-radius: 10px;
            font-weight: 600;
            font-size: 14px;
            cursor: pointer;
            transition: transform 0.15s, box-shadow 0.15s;
          "
          onmouseover="this.style.transform='translateY(-1px)'; this.style.boxShadow='0 4px 12px rgba(34,197,94,0.4)';"
          onmouseout="this.style.transform=''; this.style.boxShadow='';"
        >
          ${detailsLabel}
        </button>
        <button
          type="button"
          class="ce-save-star ce-save-star-sm"
          data-ce-save="1"
          data-item-type="recommendation"
          data-ref-id="${String(rec.id || '')}"
          aria-label="${saveLabel}"
          title="${saveLabel}"
          onclick="event.preventDefault(); event.stopPropagation();"
        >☆</button>
      </div>
    </div>
  `;
}

// ============================================================================
// MODAL
// ============================================================================
window.openRecommendationDetailModal = function(id) {
  const rec = mapRecommendations.find(r => r.id === id);
  if (!rec) {
    console.warn('[map-recommendations] Recommendation not found:', id);
    return;
  }
  
  const category = rec.recommendation_categories || {};
  const lang = getCurrentLanguage();
  
  const title = pickRecommendationField(rec, 'title', lang);
  
  const description = pickRecommendationField(rec, 'description', lang);
  
  const discount = pickRecommendationField(rec, 'discount_text', lang);
  
  const offer = pickRecommendationField(rec, 'offer_text', lang);
  
  const categoryName = pickRecommendationField(category, 'name', lang);
  
  const openMapLabel = recommendationText('Otwórz w mapach', 'Open in maps', lang, 'פתח במפות');
  const callLabel = recommendationText('Zadzwoń', 'Call', lang, 'התקשר');
  const offerLabel = recommendationText('🎁 Specjalna oferta', '🎁 Special offer', lang, '🎁 הצעה מיוחדת');
  const showCodeLabel = recommendationText('Pokaż kod', 'Show code', lang, 'הצג קוד');
  const saveLabel = recommendationText('Zapisz', 'Save', lang, 'שמירה');
  
  // Create or get modal
  let modal = document.getElementById('recMapModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'recMapModal';
    modal.className = 'rec-map-modal-overlay';
    document.body.appendChild(modal);
  }
  
  modal.innerHTML = `
    <div class="rec-map-modal-content">
      <button class="rec-map-modal-close" onclick="closeRecommendationDetailModal()">&times;</button>
      
      ${rec.image_url ? `
        <img src="${rec.image_url}" alt="${title}" class="rec-map-modal-image" />
      ` : `
        <div class="rec-map-modal-image-placeholder">
          <span style="font-size: 48px;">${category.icon || '🎁'}</span>
        </div>
      `}
      
      <div class="rec-map-modal-body">
        <div class="rec-map-modal-category">
          <span>${category.icon || '📍'}</span>
          <span>${categoryName || 'Rekomendacja'}</span>
        </div>
        
        <div style="display:flex; align-items:flex-start; justify-content:space-between; gap: 12px;">
          <h2 class="rec-map-modal-title" style="margin: 0;">${title}</h2>
          <button
            type="button"
            class="ce-save-star ce-save-star-sm"
            data-ce-save="1"
            data-item-type="recommendation"
            data-ref-id="${String(rec.id || '')}"
            aria-label="${saveLabel}"
            title="${saveLabel}"
            onclick="event.preventDefault(); event.stopPropagation();"
          >☆</button>
        </div>
        
        ${rec.location_name ? `
          <div class="rec-map-modal-location">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
              <circle cx="12" cy="10" r="3"/>
            </svg>
            ${rec.location_name}
          </div>
        ` : ''}
        
        ${description ? `
          <p class="rec-map-modal-description">${description}</p>
        ` : ''}
        
        ${offer ? `
          <div class="rec-map-modal-offer">
            <strong>${offerLabel}</strong>
            <p>${offer}</p>
          </div>
        ` : ''}
        
        ${rec.has_promo_code ? `
          <div class="rec-map-modal-promo">
            <div class="rec-map-modal-promo-label">${discount || recommendationText("Kupon","Coupon",lang,"קופון")}</div>
            <div class="rec-map-modal-promo-code" id="recPromoCode-${rec.id}" data-visible="false"></div>
            <button
              type="button"
              class="rec-map-modal-promo-btn"
              data-rec-id="${String(rec.id || '')}"

            >
              ${showCodeLabel}
            </button>
          </div>
        ` : ''}
        
        <div class="rec-map-modal-actions">
          ${rec.google_url ? `
            <a href="${rec.google_url}" target="_blank" rel="noopener" class="rec-map-modal-btn rec-map-modal-btn-primary" onclick="trackRecommendationClick('${rec.id}', 'google')">
              🗺️ ${openMapLabel}
            </a>
          ` : ''}
          
          ${rec.phone ? `
            <a href="tel:${rec.phone}" class="rec-map-modal-btn rec-map-modal-btn-secondary" onclick="trackRecommendationClick('${rec.id}', 'phone')">
              📞 ${rec.phone}
            </a>
          ` : ''}
        </div>
        
        ${(rec.latitude && rec.longitude) ? `
          <div id="recMapModalMiniMap" class="rec-map-modal-minimap"></div>
        ` : ''}
      </div>
    </div>
  `;
  
  modal.style.display = 'flex';
  document.body.style.overflow = 'hidden';
  recommendationModalOpen = true;

  try {
    if (window.CE_SAVED_CATALOG && typeof window.CE_SAVED_CATALOG.refreshButtons === 'function') {
      window.CE_SAVED_CATALOG.refreshButtons(modal);
    }
  } catch (_) {}

  const promoBtn = modal.querySelector('.rec-map-modal-promo-btn');
  if (promoBtn instanceof HTMLButtonElement) {
    promoBtn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      const recId = promoBtn.dataset.recId || '';
      void window.showRecommendationPromoCode(recId);
    });
  }
  
  // Track view
  trackRecommendationView(rec.id);
  
  // Initialize mini map
  if (rec.latitude && rec.longitude && typeof L !== 'undefined') {
    setTimeout(() => {
      try {
        const miniMapEl = document.getElementById('recMapModalMiniMap');
        if (miniMapEl && !miniMapEl._leaflet_id) {
          const miniMap = L.map('recMapModalMiniMap', { 
            zoomControl: true,
            scrollWheelZoom: false
          }).setView([rec.latitude, rec.longitude], 15);
          
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap'
          }).addTo(miniMap);
          
          L.marker([rec.latitude, rec.longitude], { icon: L.divIcon({className: 'rec-pin', html: '<div style="border:3px solid white;background:#00786a;border-radius:50%;height:18px;width:18px;box-shadow:0 1px 5px #3458"></div>', iconSize:[24,24]}) }).addTo(miniMap);
        }
      } catch (e) {
        console.warn('[map-recommendations] Mini map error:', e);
      }
    }, 300);
  }
  
  // Close on escape
  document.addEventListener('keydown', handleModalEscape);
  
  // Close on backdrop click
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      closeRecommendationDetailModal();
    }
  });
};

function handleModalEscape(e) {
  if (e.key === 'Escape' && recommendationModalOpen) {
    closeRecommendationDetailModal();
  }
}

window.closeRecommendationDetailModal = function() {
  const modal = document.getElementById('recMapModal');
  if (modal) {
    modal.style.display = 'none';
  }
  document.body.style.overflow = '';
  recommendationModalOpen = false;
  pendingPromoReveal = null;
  document.removeEventListener('keydown', handleModalEscape);
};

window.showRecommendationPromoCode = async function(id) {
  const { revealCoupon } = await import('/js/home-rewards.js?v=1');
  return revealCoupon(window.getSupabase?.() || window.sb, id,
    code => revealRecommendationPromoCode(id, code), () => {
      ensurePromoAuthStateListener();
      pendingPromoReveal = { id };
      openAuthLoginGate();
    });
};

// ============================================================================
// INIT
// ============================================================================
async function initMapRecommendations(mapInstance) {
  if (!mapInstance) {
    console.warn('[map-recommendations] No map instance provided');
    return;
  }
  
  await preloadMapRecommendations();
  syncRecommendationMarkers(mapInstance);
  setRecommendationMarkersVisibility(mapInstance, recommendationMarkersVisible);
}

// Export for use in app.js
window.initMapRecommendations = initMapRecommendations;
window.syncRecommendationMarkers = syncRecommendationMarkers;
window.loadRecommendationsForMap = loadRecommendationsForMap;
window.trackRecommendationClick = trackRecommendationClick;
window.trackRecommendationView = trackRecommendationView;
window.setRecommendationMarkersVisibility = setRecommendationMarkersVisibility;
window.setRecommendationCategoryFilter = setRecommendationCategoryFilter;
window.getRecommendationMarkersStats = getRecommendationMarkersStats;
window.getMapRecommendationsData = getMapRecommendationsData;
window.getVisibleRecommendationIdsForMap = getVisibleRecommendationIdsForMap;
window.getRecommendationMarkerById = getRecommendationMarkerById;
window.openRecommendationMarkerPopup = openRecommendationMarkerPopup;
window.getRecommendationCategoryMeta = getRecommendationCategoryMeta;

// Begin public catalog reads while the rest of the page initializes.
if (document.getElementById('map')) preloadMapRecommendations();
