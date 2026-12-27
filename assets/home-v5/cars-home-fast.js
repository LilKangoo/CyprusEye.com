import { supabase } from '/js/supabaseClient.js';
import {
  buildPricingMatrixForOfferRow,
  calculateCarRentalQuote,
  normalizeLocationForOffer,
} from '/js/car-pricing.js';
import { openCarOfferModal } from '/js/car-offer-modal.js?v=20260630_city_place';
import {
  buildCarCityOptionsHtml,
  buildCarLocationOptionsHtml,
  hydrateCarRentalCityCatalogForActiveRuntime,
  isPaphosSpecificCarLocationValue,
} from '/js/car-location-options.js';
import {
  buildBlankFinderState,
  coerceReturnLocationForPickup,
  isPaphosWidgetLocation,
  mapCityToLegacyLocationForPricing,
  normalizeCarCity,
  normalizePaphosWidgetLocation,
  resolveCarFleet,
  resolveOfferState,
} from '/js/car-rental-flow.js';
import {
  buildCarRentalAvailabilityInputFingerprint,
  resolveCarRentalAvailability,
} from '/js/car-rental-availability-adapter.js?v=20261001filters1';
import { calculateRentalDaysFromLocalDateTimes } from '/js/car-rental-duration-contract.js';
import { createCarRentalAvailabilityRepository } from '/js/car-rental-availability-repository.js';
import {
  resolveCarSecurityDepositPresentation,
  resolveGenericVehicleCopy,
} from '/js/car-rental-public-presentation.js';

let vehicleKinds = [];
let vehicleKindsFailed = false;
let allHomeCars = [];
let homeCarsById = {};
let homeCarsByLocation = { larnaca: [], paphos: [] };
let homeCarsCurrentLocation = 'larnaca';
let homeCarsSavedOnly = false;
let homeCarsLastQuoteByCarId = {};
let homeCarsFinderState = null;
let homeCarsShadowTimer = null;
let homeCarsShadowFingerprint = '';
let homeCarsShadowGeneration = 0;
let homeCarsHybridState = null;
const homeCarsCatalogRepository = createCarRentalAvailabilityRepository({ supabase });

let homeCarsCarouselUpdate = null;
let previousBodyCarLocation = null;

function normalizeCarUiLang(value) {
  const normalized = String(value || '').trim().toLowerCase().split('-')[0];
  if (normalized === 'pl' || normalized === 'en' || normalized === 'he') return normalized;
  return 'en';
}

function getLang() {
  return normalizeCarUiLang(window.appI18n?.language || document.documentElement?.lang || 'en');
}

function text(pl, en, he = '') {
  const lang = getLang();
  if (lang === 'pl') return pl || en || he || '';
  if (lang === 'he') return he || en || pl || '';
  return en || pl || he || '';
}

function pickHomeCarLocalizedValue(value, language = getLang(), fallback = '') {
  if (window.CELanguage?.pickLocalizedValue) {
    return window.CELanguage.pickLocalizedValue(value, language, fallback);
  }

  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return value || fallback;
  }

  const chain = language === 'pl' ? ['pl', 'en'] : language === 'he' ? ['he', 'en', 'pl'] : ['en', 'pl'];
  for (const code of chain) {
    if (value[code]) return value[code];
  }
  return Object.values(value).find(Boolean) || fallback;
}

function pickHomeCarLocalizedField(source, fieldName, language = getLang(), fallback = '') {
  if (window.CELanguage?.pickLocalizedField) {
    return window.CELanguage.pickLocalizedField(source, fieldName, language, fallback);
  }
  return pickHomeCarLocalizedValue(source?.[fieldName], language, null)
    || pickHomeCarLocalizedValue({
      he: source?.[`${fieldName}_he`],
      en: source?.[`${fieldName}_en`],
      pl: source?.[`${fieldName}_pl`] || source?.[fieldName],
    }, language, fallback);
}

function filterHomeCarsForLanguage(cars, language = getLang()) {
  if (window.CELanguage?.filterRecordsReadyForLanguage) {
    return window.CELanguage.filterRecordsReadyForLanguage(cars, 'car', language);
  }
  return Array.isArray(cars) ? cars : [];
}

function getHomeCarsShadowConfig() {
  const config = window.CE_CAR_MULTICITY_SHADOW_CONFIG;
  if (config && typeof config === 'object' && config.enabled === true) return config;
  return { enabled: true, renderMapped: true, debounceMs: 30 };
}

function buildHomeCarsAvailabilityInput(legacyRenderedOffers, finderState) {
  const config = getHomeCarsShadowConfig();
  if (!config || !finderState) return null;
  const input = {
    supabase,
    pickupCityCode: normalizeCarCity(finderState.pickupLocation),
    returnCityCode: normalizeCarCity(finderState.returnLocation),
    pickupPlaceType: finderState.pickupPlaceType || 'hotel',
    returnPlaceType: finderState.returnPlaceType || 'hotel',
    pickupDate: finderState.pickupDate || '',
    pickupTime: finderState.pickupTime || '10:00',
    returnDate: finderState.returnDate || '',
    returnTime: finderState.returnTime || '10:00',
    passengers: finderState.passengers || 1,
    fullInsurance: finderState.fullInsurance === true,
    youngDriver: finderState.youngDriver === true,
    language: getLang(),
    filters: {
      platform: 'homepage',
      vehicleKindIds: finderState.vehicleKindIds || [],
      ...(finderState.northAllowed === true ? { requireNorthAllowed: true } : {}),
      isLanguageEligible: (offer, language) => {
        const checker = window.CELanguage?.isRecordReadyForLanguage;
        return typeof checker === 'function' ? checker(offer, 'car', language) : true;
      },
    },
    mode: config.renderMapped === true ? 'hybrid' : 'shadow',
    legacyOffers: Array.isArray(legacyRenderedOffers) ? legacyRenderedOffers : [],
  };
  if (!input.pickupCityCode || !input.returnCityCode || !input.pickupDate || !input.returnDate) return null;
  return input;
}

function scheduleHomeCarsAvailabilityShadow(legacyRenderedOffers, finderState) {
  const config = getHomeCarsShadowConfig();
  const input = buildHomeCarsAvailabilityInput(legacyRenderedOffers, finderState);
  if (!config || !input) return;
  const fingerprint = buildCarRentalAvailabilityInputFingerprint(input);
  if (fingerprint === homeCarsShadowFingerprint) return;
  if (config.renderMapped === true && homeCarsHybridState?.fingerprint !== fingerprint) {
    homeCarsHybridState = null;
  }
  homeCarsShadowFingerprint = fingerprint;
  const generation = ++homeCarsShadowGeneration;
  if (homeCarsShadowTimer) clearTimeout(homeCarsShadowTimer);
  homeCarsShadowTimer = setTimeout(() => {
    const promise = resolveCarRentalAvailability(input).then((result) => {
      if (generation !== homeCarsShadowGeneration) return result;
      window.__CE_CAR_MULTICITY_SHADOW_RESULT__ = result;
      if (input.mode === 'hybrid') {
        homeCarsHybridState = { fingerprint, result };
        for (const offer of result.renderedOffers || []) {
          if (offer?.id) homeCarsById[String(offer.id)] = offer;
        }
        window.__CE_CAR_MULTICITY_HYBRID_RESULT__ = result;
        window.dispatchEvent(new CustomEvent('ce:car-multicity-hybrid-ready', {
          detail: { source: 'homepage', renderMode: result.renderMode, metrics: result.metrics },
        }));
        renderHomeCarsTabs();
        renderFinderStatus();
        renderHomeCars();
      }
      window.dispatchEvent(new CustomEvent('ce:car-multicity-shadow-ready', {
        detail: { source: 'homepage', comparison: result.comparison, metrics: result.metrics },
      }));
      return result;
    });
    window.__CE_CAR_MULTICITY_SHADOW_PROMISE__ = promise;
  }, Number(config.debounceMs) >= 0 ? Number(config.debounceMs) : 30);
}

function resolveHomeCarsRenderedOffers(legacyRenderedOffers, finderState) {
  const config = getHomeCarsShadowConfig();
  const input = buildHomeCarsAvailabilityInput(legacyRenderedOffers, finderState);
  if (config?.renderMapped !== true || !input) return legacyRenderedOffers;
  const knownThresholdRuntime = window.__CE_CAR_MULTICITY_HYBRID_RESULT__?.featureFlagEnabled === true
    && window.__CE_CAR_MULTICITY_HYBRID_RESULT__?.thresholdFeatureFlagEnabled === true;
  if (!homeCarsHybridState) return knownThresholdRuntime ? [] : legacyRenderedOffers;
  const fingerprint = buildCarRentalAvailabilityInputFingerprint(input);
  if (homeCarsHybridState.fingerprint !== fingerprint) return knownThresholdRuntime ? [] : legacyRenderedOffers;
  return Array.isArray(homeCarsHybridState.result?.renderedOffers)
    ? homeCarsHybridState.result.renderedOffers
    : legacyRenderedOffers;
}

function buildHomeCarsFleetByPricingLocation(cars) {
  const grouped = { larnaca: [], paphos: [] };
  const mergedById = new Map();
  const hybridActive = getHomeCarsShadowConfig()?.renderMapped === true
    && homeCarsHybridState?.result?.renderMode !== 'legacy';
  const source = hybridActive ? (cars || []) : [...allHomeCars, ...(cars || [])];
  for (const car of source) {
    if (car?.id) mergedById.set(String(car.id), car);
  }
  for (const car of mergedById.values()) {
    const rawLocation = car?.pricingContext?.legacyBookingLocation
      || car?.availabilityContext?.legacyBookingLocation
      || car?.location;
    const location = String(rawLocation || '').toLowerCase() === 'paphos' ? 'paphos' : 'larnaca';
    grouped[location].push(car);
  }
  return grouped;
}

function getHomeCarName(car) {
  return window.getCarName
    ? window.getCarName(car)
    : pickHomeCarLocalizedField(car, 'car_model', getLang(), '')
      || pickHomeCarLocalizedField(car, 'car_type', getLang(), '')
      || 'Car';
}

function getSaveLabel() {
  return text('Zapisz', 'Save', 'שמירה');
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

function getCarMediaDisplayUrl(url) {
  if (window.CE_MEDIA_VIEWER?.getDisplayUrl) {
    return window.CE_MEDIA_VIEWER.getDisplayUrl(url);
  }
  return String(url || '').split('#')[0];
}

function getCarCardImageUrl(url) {
  if (window.CE_MEDIA_VIEWER?.getOptimizedImageUrl) {
    return window.CE_MEDIA_VIEWER.getOptimizedImageUrl(url, {
      width: 720,
      height: 420,
      quality: 72,
      resize: 'cover',
    });
  }
  return getCarMediaDisplayUrl(url);
}

function isCarPanorama(url) {
  if (window.CE_MEDIA_VIEWER?.isPanorama) {
    return window.CE_MEDIA_VIEWER.isPanorama(url);
  }
  return false;
}

function toDateInputValue(date) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function buildDefaultFinderState() {
  return buildBlankFinderState();
}

function evaluateFinderOffer(state) {
  const resolved = resolveCarFleet(
    state?.pickupLocation,
    state?.returnLocation,
    !!state?.youngDriver
  );
  return {
    offer: resolved.effectiveOffer,
    routeOffer: resolved.routeOffer,
    paphosEligible: resolved.paphosEligible,
    forcedToLarnaca: resolved.forcedToLarnaca,
  };
}

function normalizePaphosLocation(value) {
  return normalizePaphosWidgetLocation(value);
}

function isThresholdHybridRuntimeActive() {
  return homeCarsHybridState?.result?.featureFlagEnabled === true
    && homeCarsHybridState?.result?.thresholdFeatureFlagEnabled === true
    && homeCarsHybridState?.result?.renderMode === 'hybrid';
}

function getFinderDurationState(state) {
  const pickupDate = String(state?.pickupDate || '').trim();
  const returnDate = String(state?.returnDate || '').trim();
  const pickupTime = String(state?.pickupTime || '10:00').trim() || '10:00';
  const returnTime = String(state?.returnTime || '10:00').trim() || '10:00';

  if (!pickupDate || !returnDate) {
    return { ready: false, reason: 'missing_dates' };
  }

  const thresholdRuntime = isThresholdHybridRuntimeActive();
  if (thresholdRuntime) {
    try {
      const days = calculateRentalDaysFromLocalDateTimes({
        pickupDate,
        pickupTime,
        returnDate,
        returnTime,
      });
      if (!days) return { ready: false, reason: 'return_before_pickup' };
      return { ready: true, hours: null, days, minimumDays: 1, thresholdRuntime: true };
    } catch (_error) {
      return { ready: false, reason: 'invalid_dates' };
    }
  }

  const pickup = new Date(`${pickupDate}T${pickupTime}`);
  const ret = new Date(`${returnDate}T${returnTime}`);
  if (Number.isNaN(pickup.getTime()) || Number.isNaN(ret.getTime())) return { ready: false, reason: 'invalid_dates' };
  const hours = (ret.getTime() - pickup.getTime()) / 36e5;
  if (!Number.isFinite(hours) || hours <= 0) return { ready: false, reason: 'return_before_pickup' };
  const days = Math.ceil(hours / 24);
  if (!Number.isFinite(days) || days < 3) return { ready: false, reason: 'minimum_days', days, minimumDays: 3 };
  return { ready: true, hours, days, minimumDays: 3, thresholdRuntime: false };
}

function isHomeCarsFinderReady(state) {
  const activeState = state || homeCarsFinderState || buildDefaultFinderState();
  const duration = getFinderDurationState(activeState);
  return Boolean(
    duration.ready
    && String(activeState.pickupLocation || '').trim()
    && String(activeState.returnLocation || '').trim()
  );
}

function setHomeCarsResultsVisible(visible) {
  const shouldShow = Boolean(visible);
  const grid = document.getElementById('carsHomeGrid');
  const tabsRow = document.getElementById('carsHomeTabsRow');
  const carouselNav = document.getElementById('carsHomeCarouselNav');

  if (grid) {
    grid.hidden = !shouldShow;
    if (!shouldShow) {
      grid.innerHTML = '';
      grid.scrollLeft = 0;
    }
  }
  if (tabsRow) tabsRow.hidden = !shouldShow;
  if (carouselNav) carouselNav.hidden = !shouldShow;
}

function getFromPrice(car) {
  const loc = String(car?.location || '').toLowerCase();
  if (loc === 'paphos') {
    return car.price_10plus_days || car.price_per_day || 30;
  }
  return car.price_per_day || car.price_10plus_days || car.price_7_10days || car.price_4_6days || 35;
}

function buildPricingMapForLocation(location) {
  const loc = location === 'paphos' ? 'paphos' : 'larnaca';
  const out = {};
  const cars = homeCarsByLocation[loc] || [];

  cars.forEach((car) => {
    const carModelName = getHomeCarName(car);

    if (loc === 'larnaca') {
      const perDay = car.price_per_day || car.price_10plus_days || car.price_7_10days || car.price_4_6days || 35;
      out[carModelName] = [perDay * 3, perDay, perDay, perDay];
      return;
    }

    out[carModelName] = [
      car.price_3days || 130,
      car.price_4_6days || 34,
      car.price_7_10days || 32,
      car.price_10plus_days || 30,
    ];
  });

  return out;
}

function buildFinderLocationOptions(selectedValue, options = {}) {
  return buildCarCityOptionsHtml({
    selectedValue,
    includePlaceholder: !!options.includePlaceholder,
  });
}

function readFinderStateFromDom(baseState = null) {
  const defaults = {
    ...buildDefaultFinderState(),
    ...(baseState && typeof baseState === 'object' ? baseState : {}),
  };
  return {
    pickupDate: String(document.getElementById('carsFinderPickupDate')?.value || defaults.pickupDate).trim(),
    pickupTime: String(document.getElementById('carsFinderPickupTime')?.value || defaults.pickupTime).trim() || defaults.pickupTime,
    returnDate: String(document.getElementById('carsFinderReturnDate')?.value || defaults.returnDate).trim(),
    returnTime: String(document.getElementById('carsFinderReturnTime')?.value || defaults.returnTime).trim() || defaults.returnTime,
    pickupLocation: String(document.getElementById('carsFinderPickupLocation')?.value || defaults.pickupLocation).trim() || defaults.pickupLocation,
    returnLocation: String(document.getElementById('carsFinderReturnLocation')?.value || defaults.returnLocation).trim() || defaults.returnLocation,
    fullInsurance: !!document.getElementById('carsFinderInsurance')?.checked,
    northAllowed: !!document.getElementById('carsFinderNorth')?.checked,
    vehicleKindIds: Array.from(document.querySelectorAll('[data-rental-kind]:checked')).map(el => el.value),
    youngDriver: !!document.getElementById('carsFinderYoungDriver')?.checked,
    passengers: Math.max(1, Number(document.getElementById('carsFinderPassengers')?.value || defaults.passengers || 2)),
  };
}

function setFinderSelectSafe(selectEl, value, fallback = '') {
  if (!(selectEl instanceof HTMLSelectElement)) return false;
  const previousValue = String(selectEl.value || '');
  const options = Array.from(selectEl.options || []);
  const hasValue = options.some((opt) => String(opt.value || '') === String(value || ''));
  if (hasValue) {
    selectEl.value = value;
    return previousValue !== String(selectEl.value || '');
  }

  const hasFallback = options.some((opt) => String(opt.value || '') === String(fallback || ''));
  if (hasFallback) {
    selectEl.value = fallback;
    return previousValue !== String(selectEl.value || '');
  }

  return false;
}

function updateHomeCarsFinderSummary(state = null) {
  const summaryEl = document.getElementById('carsFinderSummary');
  if (!summaryEl) return;

  const activeState = state || homeCarsFinderState || buildDefaultFinderState();
  const offer = evaluateFinderOffer(activeState);
  const offerLabel = offer.offer === 'paphos'
    ? text('Strefa Pafos', 'Paphos zone', 'אזור פאפוס')
    : text('Cały Cypr', 'Island-wide', 'כל קפריסין');
  const duration = getFinderDurationState(activeState);
  const passengers = Math.max(1, Number(activeState.passengers || 2));
  const daysUnit = text('dni', 'days', 'ימים');
  const passengersUnit = text('pasażerów', 'passengers', 'נוסעים');

  summaryEl.textContent = duration.ready
    ? `${offerLabel} • ${duration.days} ${daysUnit} • ${passengers} ${passengersUnit}`
    : `${offerLabel} • ${passengers} ${passengersUnit}`;
}

function applyHomeCarsFinderLocationRules(state = null) {
  const pickup = document.getElementById('carsFinderPickupLocation');
  const ret = document.getElementById('carsFinderReturnLocation');
  if (!(pickup instanceof HTMLSelectElement) || !(ret instanceof HTMLSelectElement)) {
    return null;
  }

  const activeState = state || homeCarsFinderState || buildDefaultFinderState();
  const previousReturn = String(activeState.returnLocation || ret.value || '').trim();

  ret.innerHTML = buildFinderLocationOptions('', {
    includePlaceholder: true,
  });

  setFinderSelectSafe(ret, previousReturn || '', '');
  return {
    restrictToPaphos: false,
    returnLocation: String(ret.value || '').trim(),
  };
}

function renderFinderStatus() {
  const statusEl = document.getElementById('carsFinderStatus');
  if (!statusEl) return;

  const state = homeCarsFinderState || buildDefaultFinderState();
  const duration = getFinderDurationState(state);
  const offer = evaluateFinderOffer(state);
  const offerLabel = offer.offer === 'paphos'
    ? text('Strefa Pafos', 'Paphos zone', 'אזור פאפוס')
    : text('Cały Cypr', 'Island-wide', 'כל קפריסין');

  statusEl.classList.remove('is-warning', 'is-paphos', 'is-larnaca');

  if (!String(state.pickupLocation || '').trim() || !String(state.returnLocation || '').trim()) {
    statusEl.textContent = text(
      'Wybierz odbiór i zwrot, aby system dobrał właściwą ofertę i odblokował pojazdy.',
      'Choose pickup and return so the system can resolve the correct offer and unlock vehicles.',
      'בחרו נקודת איסוף והחזרה כדי שהמערכת תבחר את ההצעה הנכונה ותציג את כלי הרכב.'
    );
    return;
  }

  if (!duration.ready) {
    if (duration.reason === 'minimum_days') {
      statusEl.textContent = text(
        'Minimalny wynajem to 3 dni. Ustaw dłuższy okres, aby zobaczyć pełne wyceny.',
        'Minimum rental is 3 days. Increase rental length to see full live totals.',
        'משך ההשכרה המינימלי הוא 3 ימים. האריכו את התקופה כדי לראות מחיר מלא.'
      );
      statusEl.classList.add('is-warning');
      return;
    }
    if (duration.reason === 'return_before_pickup') {
      statusEl.textContent = text(
        'Data zwrotu musi być późniejsza niż data odbioru.',
        'Return date/time must be later than pickup date/time.',
        'תאריך ושעת ההחזרה חייבים להיות אחרי תאריך ושעת האיסוף.'
      );
      statusEl.classList.add('is-warning');
      return;
    }
    statusEl.textContent = text(
      'Uzupełnij trasę i daty. Lista pojazdów zaktualizuje się automatycznie.',
      'Complete route and dates. Vehicle list will refresh automatically.',
      'השלימו מסלול ותאריכים. רשימת כלי הרכב תתעדכן אוטומטית.'
    );
    return;
  }

  if (offer.forcedToLarnaca) {
    statusEl.textContent = text(
      'Dostępność dla młodego kierowcy jest sprawdzana osobno dla każdego pojazdu. Pokazujemy tylko kwalifikujące się oferty.',
      'Young-driver availability is checked separately for each vehicle. Only eligible offers are shown.',
      'זמינות לנהג צעיר נבדקת בנפרד לכל כלי רכב. מוצגות רק הצעות מתאימות.'
    );
    statusEl.classList.add('is-warning');
    return;
  }

  statusEl.classList.add(offer.offer === 'paphos' ? 'is-paphos' : 'is-larnaca');
  statusEl.textContent = text(
    `Aktywna oferta: ${offerLabel}. Lista pojazdów jest dobierana automatycznie wyłącznie z trasy.`,
    `Active offer: ${offerLabel}. Vehicle list is selected automatically from your route only.`,
    `הצעה פעילה: ${offerLabel}. רשימת כלי הרכב נבחרת אוטומטית לפי המסלול בלבד.`
  );
}

function renderHomeCarsFinder() {
  const root = document.getElementById('carsHomeFinder');
  if (!root) return;

  const state = homeCarsFinderState || buildDefaultFinderState();
  const offer = evaluateFinderOffer(state);
  const offerLabel = offer.offer === 'paphos'
    ? text('Strefa Pafos', 'Paphos zone', 'אזור פאפוס')
    : text('Cały Cypr', 'Island-wide', 'כל קפריסין');
  const duration = getFinderDurationState(state);
  const daysUnit = text('dni', 'days', 'ימים');
  const passengersUnit = text('pasażerów', 'passengers', 'נוסעים');
  const summaryLine = duration.ready
    ? `${offerLabel} • ${duration.days} ${daysUnit} • ${Math.max(1, Number(state.passengers || 2))} ${passengersUnit}`
    : `${offerLabel} • ${Math.max(1, Number(state.passengers || 2))} ${passengersUnit}`;
  const restrictReturnToPaphos = isPaphosWidgetLocation(state.pickupLocation) && !state.youngDriver;

  const hasThresholdOffers = Object.values(homeCarsByLocation || {}).some((fleet) => (
    Array.isArray(fleet) && fleet.some((offer) => offer?.pricing_strategy === 'threshold_daily_rate')
  ));
  const insuranceFilterLabel = hasThresholdOffers
    ? text(
      'Opcjonalne ubezpieczenie (dostępność i cena zależą od pojazdu)',
      'Optional insurance (availability and price depend on the vehicle)',
      'ביטוח אופציונלי (הזמינות והמחיר תלויים ברכב)',
    )
    : text('Pełne AC (+17€/dzień)', 'Full insurance (+17€/day)', 'ביטוח מלא (+€17 ליום)');

  root.innerHTML = `
    <div class="home-cars-finder-accordion is-open">
      <div class="home-cars-finder-panel">
        <div class="home-cars-finder-panel__header">
          <h3>${escapeHtml(text('Znajdź pojazd w 15 sekund', 'Find a vehicle in 15 seconds', 'מצאו כלי רכב ב-15 שניות'))}</h3>
          <p>${escapeHtml(text(
            'Najpierw wybierz trasę i termin. Dopiero potem pokażemy dostępne pojazdy z właściwej oferty.',
            'Choose route and timing first. We will unlock matching vehicles only after the route is complete.',
            'בחרו קודם מסלול וזמנים. נציג כלי רכב מתאימים רק אחרי שהמסלול יושלם.'
          ))}</p>
        </div>

        <div class="home-cars-finder-zones" aria-hidden="true">
          <span class="home-cars-finder-zone home-cars-finder-zone--larnaca">${escapeHtml(text('🚗 Oferta Larnaka / cały Cypr', '🚗 Larnaca offer / island-wide', '🚗 הצעת לרנקה / כל האי'))}</span>
          <span class="home-cars-finder-zone home-cars-finder-zone--paphos">${escapeHtml(text('🌴 Strefa Pafos', '🌴 Paphos zone', '🌴 אזור פאפוס'))}</span>
          <span id="carsFinderSummary" class="home-cars-finder-zone">${escapeHtml(summaryLine)}</span>
        </div>

        <div class="home-cars-finder-grid">
          <label class="home-cars-finder-field">
            <span>${escapeHtml(text('Data odbioru', 'Pickup date', 'תאריך איסוף'))}</span>
            <input id="carsFinderPickupDate" type="date" value="${escapeHtml(state.pickupDate)}" />
          </label>
          <label class="home-cars-finder-field">
            <span>${escapeHtml(text('Godzina odbioru', 'Pickup time', 'שעת איסוף'))}</span>
            <input id="carsFinderPickupTime" type="time" value="${escapeHtml(state.pickupTime)}" />
          </label>
          <label class="home-cars-finder-field">
            <span>${escapeHtml(text('Data zwrotu', 'Return date', 'תאריך החזרה'))}</span>
            <input id="carsFinderReturnDate" type="date" value="${escapeHtml(state.returnDate)}" />
          </label>
          <label class="home-cars-finder-field">
            <span>${escapeHtml(text('Godzina zwrotu', 'Return time', 'שעת החזרה'))}</span>
            <input id="carsFinderReturnTime" type="time" value="${escapeHtml(state.returnTime)}" />
          </label>
          <label class="home-cars-finder-field">
            <span>${escapeHtml(text('Pasażerowie', 'Passengers', 'נוסעים'))}</span>
            <input id="carsFinderPassengers" type="number" min="1" max="12" value="${escapeHtml(String(Math.max(1, Number(state.passengers || 2))))}" />
          </label>
          <label class="home-cars-finder-field home-cars-finder-field--location">
            <span>${escapeHtml(text('Miejsce odbioru', 'Pickup location', 'מיקום איסוף'))}</span>
            <select id="carsFinderPickupLocation">${buildFinderLocationOptions(state.pickupLocation, { includePlaceholder: true })}</select>
          </label>
          <label class="home-cars-finder-field home-cars-finder-field--location">
            <span>${escapeHtml(text('Miejsce zwrotu', 'Return location', 'מיקום החזרה'))}</span>
            <select id="carsFinderReturnLocation">${buildFinderLocationOptions(state.returnLocation, { includePlaceholder: true, restrictToPaphos: restrictReturnToPaphos })}</select>
          </label>
          <div class="home-cars-finder-field home-cars-finder-field--extras">
            <span>${escapeHtml(text('Dodatki', 'Extras', 'תוספות'))}</span>
            <fieldset class="vehicle-kind-filter"><legend>${escapeHtml(text('Rodzaj pojazdu', 'Vehicle type', 'סוג כלי רכב'))}</legend><p>${escapeHtml(text('Możesz wybrać kilka. Brak zaznaczenia = wszystkie rodzaje.', 'Choose several. No selection means all types.', 'אפשר לבחור כמה. ללא בחירה מוצגים כל הסוגים.'))}</p><div class="vehicle-kind-options">${vehicleKinds.map(kind => { const icon = {car:'🚗',quad:'🛞',buggy:'🏎️',scooter:'🛵',bicycle:'🚲'}[kind.code] || '◈'; return `<label><input type="checkbox" data-rental-kind value="${escapeHtml(kind.id)}" ${(state.vehicleKindIds || []).includes(kind.id) ? 'checked' : ''}><span>${icon} ${escapeHtml(pickHomeCarLocalizedValue(kind.name_i18n, getLang(), kind.code))}</span></label>`; }).join('')}</div>${vehicleKindsFailed ? `<p role="status">${escapeHtml(text('Nie udało się pobrać rodzajów pojazdów. Odśwież stronę.', 'Could not load vehicle types. Refresh the page.', 'לא ניתן לטעון סוגי כלי רכב. רעננו את התצוגה.'))}</p>` : ''}</fieldset>
            <div class="home-cars-finder-inline-options">
              <label class="home-cars-finder-checkbox north-option">
                <input id="carsFinderNorth" type="checkbox" ${state.northAllowed ? 'checked' : ''} />
                <span><strong>${escapeHtml(text('Jadę na północ Cypru', 'Travelling to northern Cyprus', 'נוסעים לצפון קפריסין'))}</strong><small>${escapeHtml(text('Tylko pojazdy ze zgodą wypożyczalni na przejazd.', 'Only vehicles with rental-company permission to cross.', 'רק כלי רכב עם אישור חברת ההשכרה למעבר.'))}</small></span>
              </label>
              <label class="home-cars-finder-checkbox">
                <input id="carsFinderInsurance" type="checkbox" ${state.fullInsurance ? 'checked' : ''} />
                <span>${escapeHtml(insuranceFilterLabel)}</span>
              </label>
              <label class="home-cars-finder-checkbox">
                <input id="carsFinderYoungDriver" type="checkbox" ${state.youngDriver ? 'checked' : ''} />
                <span>${escapeHtml(text('Młody kierowca (cena zależy od wybranego pojazdu)', 'Young driver (price depends on the selected vehicle)', 'נהג צעיר (המחיר תלוי בכלי הרכב שנבחר)'))}</span>
              </label>
            </div>
          </div>
        </div>

        <div class="home-cars-finder-actions">
          <button id="carsFinderReset" type="button" class="btn ghost home-cars-finder-reset">
            ${escapeHtml(text('Resetuj filtr', 'Reset finder', 'איפוס החיפוש'))}
          </button>
        </div>

        <p id="carsFinderStatus" class="home-cars-finder-status" aria-live="polite"></p>
      </div>
    </div>
  `;

  const controls = root.querySelectorAll('input, select');
  controls.forEach((control) => {
    const sourceId = String(control.id || '').trim();
    control.addEventListener('change', () => syncHomeCarsFinderState({ fromUser: true, sourceId }));
    if (control.tagName === 'INPUT') {
      control.addEventListener('input', () => syncHomeCarsFinderState({ fromUser: true, sourceId }));
    }
  });

  const resetBtn = document.getElementById('carsFinderReset');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      homeCarsFinderState = buildDefaultFinderState();
      renderHomeCarsFinder();
      syncHomeCarsFinderState({ fromUser: false });
    });
  }

  renderFinderStatus();
}

function syncHomeCarsFinderState(options = {}) {
  const { fromUser = false, sourceId = '' } = options;
  const hasFinderInputs = !!document.getElementById('carsFinderPickupDate');
  const current = homeCarsFinderState || buildDefaultFinderState();
  homeCarsFinderState = hasFinderInputs ? readFinderStateFromDom(current) : current;
  homeCarsFinderState.passengers = Math.max(1, Number(homeCarsFinderState.passengers || 2));

  const shouldApplyLocationRules = hasFinderInputs && (
    !fromUser
    || sourceId === 'carsFinderPickupLocation'
  );

  if (shouldApplyLocationRules) {
    const locationState = applyHomeCarsFinderLocationRules(homeCarsFinderState);
    if (locationState) {
      homeCarsFinderState.returnLocation = locationState.returnLocation;
    }
  }

  const { offer } = evaluateFinderOffer(homeCarsFinderState);
  if (homeCarsCurrentLocation !== offer) {
    homeCarsCurrentLocation = offer;
  }

  updateHomeCarsFinderSummary(homeCarsFinderState);
  renderHomeCarsTabs();
  renderHomeCars();
  renderFinderStatus();
  try {
    homeCarsCarouselUpdate?.();
  } catch (_) {}
}

function buildQuoteForCarWithFinder(car, finderState) {
  if (!car || !finderState) return null;

  const duration = getFinderDurationState(finderState);
  if (!duration.ready) return null;

  const location = String(car.location || '').toLowerCase() === 'paphos' ? 'paphos' : 'larnaca';
  const carModelName = getHomeCarName(car);
  if (!carModelName) return null;

  const pricingMatrix = buildPricingMatrixForOfferRow(car, location);

  if (!Array.isArray(pricingMatrix) || pricingMatrix.length < 4 || !pricingMatrix.some((v) => Number.isFinite(v) && v > 0)) {
    return null;
  }

  const pickupCity = normalizeCarCity(finderState.pickupLocation, 'larnaca');
  const returnCity = normalizeCarCity(finderState.returnLocation, pickupCity || 'larnaca');
  const pickupLocation = mapCityToLegacyLocationForPricing(pickupCity, location, finderState.pickupPlaceType || 'hotel');
  const returnLocation = mapCityToLegacyLocationForPricing(returnCity, location, finderState.returnPlaceType || 'hotel');

  return calculateCarRentalQuote({
    pricingMatrix,
    offer: location,
    carModel: carModelName,
    pickupDateStr: finderState.pickupDate,
    returnDateStr: finderState.returnDate,
    pickupTimeStr: finderState.pickupTime,
    returnTimeStr: finderState.returnTime,
    pickupLocation,
    returnLocation,
    fullInsurance: !!finderState.fullInsurance,
    youngDriver: car?.young_driver_fee === true && !!finderState.youngDriver,
    offerRow: car,
  });
}

function renderHomeCarsTabs() {
  const tabsWrap = document.getElementById('carsHomeTabs');
  if (!tabsWrap) return;

  const finderReady = isHomeCarsFinderReady(homeCarsFinderState || buildDefaultFinderState());
  const tabsRow = document.getElementById('carsHomeTabsRow');
  if (!finderReady) {
    tabsWrap.innerHTML = '';
    if (tabsRow) tabsRow.hidden = true;
    return;
  }
  if (tabsRow) tabsRow.hidden = false;

  const offer = evaluateFinderOffer(homeCarsFinderState || buildDefaultFinderState());
  const routeReady = String(homeCarsFinderState?.pickupLocation || '').trim() && String(homeCarsFinderState?.returnLocation || '').trim();
  const offerLabel = !routeReady
    ? text('Wybierz trasę, aby odblokować pojazdy', 'Choose route to unlock vehicles', 'בחרו מסלול כדי לפתוח כלי רכב')
    : offer.offer === 'paphos'
      ? text('Aktywna oferta: strefa Pafos', 'Active offer: Paphos zone', 'הצעה פעילה: אזור פאפוס')
      : text('Aktywna oferta: cały Cypr', 'Active offer: island-wide', 'הצעה פעילה: כל קפריסין');
  const savedLabel = text('Zapisane', 'Saved', 'שמורים');
  const savedStar = homeCarsSavedOnly ? '★' : '☆';

  tabsWrap.innerHTML = [
    `<span class="recommendations-home-tab ce-home-pill active" aria-live="polite">${escapeHtml(offerLabel)}</span>`,
    `<button class="recommendations-home-tab ce-home-pill ${homeCarsSavedOnly ? 'active' : ''}" type="button" data-filter="saved" aria-pressed="${homeCarsSavedOnly ? 'true' : 'false'}">${escapeHtml(savedLabel)} ${savedStar}</button>`,
  ].join('');

  const savedBtn = tabsWrap.querySelector('button[data-filter="saved"]');
  if (savedBtn) {
    savedBtn.addEventListener('click', () => {
      const uid = window.CE_STATE?.session?.user?.id ? String(window.CE_STATE.session.user.id) : '';
      const isAuthed = !!uid || document.documentElement?.dataset?.authState === 'authenticated';
      if (!isAuthed) {
        try {
          const openSavedAuth = window.CE_SAVED_CATALOG && window.CE_SAVED_CATALOG.openAuthModal;
          if (typeof openSavedAuth === 'function') {
            openSavedAuth('login');
          } else if (typeof window.openAuthModal === 'function') {
            window.openAuthModal('login');
          }
        } catch (_) {}
        return;
      }

      if (!homeCarsSavedOnly) {
        try {
          const syncFn = window.CE_SAVED_CATALOG && window.CE_SAVED_CATALOG.syncForCurrentUser;
          if (typeof syncFn === 'function') {
            void Promise.resolve(syncFn()).finally(() => {
              homeCarsSavedOnly = true;
              renderHomeCarsTabs();
              renderHomeCars();
              try {
                homeCarsCarouselUpdate?.();
              } catch (_) {}
            });
            return;
          }
        } catch (_) {}
      }

      homeCarsSavedOnly = !homeCarsSavedOnly;
      renderHomeCarsTabs();
      renderHomeCars();
      try {
        homeCarsCarouselUpdate?.();
      } catch (_) {}
    });
  }
}

function renderHomeCars() {
  const grid = document.getElementById('carsHomeGrid');
  if (!grid) return;

  let list = filterHomeCarsForLanguage(homeCarsByLocation[homeCarsCurrentLocation] || []);
  const finderState = homeCarsFinderState || buildDefaultFinderState();
  const passengerCount = Math.max(1, Number(finderState.passengers || 2));
  const finderReady = isHomeCarsFinderReady(finderState);

  if (!finderReady) {
    const duration = getFinderDurationState(finderState);
    if (
      duration.reason === 'minimum_days'
      && String(finderState.pickupLocation || '').trim()
      && String(finderState.returnLocation || '').trim()
    ) {
      scheduleHomeCarsAvailabilityShadow(list, finderState);
    }
    setHomeCarsResultsVisible(false);
    homeCarsCarouselUpdate?.();
    return;
  }

  setHomeCarsResultsVisible(true);

  if (homeCarsSavedOnly) {
    const api = window.CE_SAVED_CATALOG;
    if (api && typeof api.isSaved === 'function') {
      list = list.filter(car => api.isSaved('car', String(car?.id || '')));
    } else {
      list = [];
    }
  }

  list = list.filter((car) => {
    const capacity = Number(car?.max_passengers || 0);
    if (!Number.isFinite(capacity) || capacity <= 0) return true;
    return capacity >= passengerCount;
  });

  if (finderState.youngDriver) {
    list = list.filter((car) => !!car?.young_driver_fee);
  }

  if (finderState.northAllowed === true) list = list.filter(car => car.north_allowed === true);
  if (finderState.vehicleKindIds?.length) list = list.filter(car => finderState.vehicleKindIds.includes(car.vehicle_kind_id));

  const legacyRenderedOffers = list;
  scheduleHomeCarsAvailabilityShadow(legacyRenderedOffers, finderState);
  list = resolveHomeCarsRenderedOffers(legacyRenderedOffers, finderState);
  if (finderState.northAllowed === true) list = list.filter(car => car.north_allowed === true);
  if (finderState.vehicleKindIds?.length) list = list.filter(car => finderState.vehicleKindIds.includes(car.vehicle_kind_id));

  // Saved-only filtering must happen after the shared hybrid resolver. A
  // threshold offer is intentionally absent from the legacy bootstrap list,
  // so deriving allowed IDs from that list would make a saved mapped offer
  // impossible to display.
  if (homeCarsSavedOnly) {
    const api = window.CE_SAVED_CATALOG;
    list = api && typeof api.isSaved === 'function'
      ? list.filter((car) => api.isSaved('car', String(car?.id || '')))
      : [];
  }

  if (!list.length) {
    grid.innerHTML = `
      <div style="flex: 0 0 100%; text-align: center; padding: 40px 20px; color: #9ca3af;">
        <p>${escapeHtml(
          finderState.vehicleKindIds?.length
            ? text('Brak pojazdów wybranego rodzaju spełniających wszystkie filtry. Zmień rodzaj, trasę lub pozostałe ustawienia.', 'No vehicles of the selected types match all filters. Change the type, route or other settings.', 'אין כלי רכב מהסוגים שנבחרו המתאימים לכל המסננים. שנו את הסוג, המסלול או ההגדרות.')
            : finderState.northAllowed
            ? text('Brak pojazdów ze zgodą na północ dla wybranej trasy, terminu i pozostałych filtrów.', 'No north-permitted vehicles match your route, dates and other filters.', 'אין כלי רכב עם אישור לצפון המתאימים למסלול, לתאריכים ולמסננים שנבחרו.')
            : finderState.youngDriver
            ? text(
              `Brak pojazdów dla ${passengerCount} pasażerów z opcją młodego kierowcy w tym ustawieniu`,
              `No vehicles available for ${passengerCount} passengers with young driver enabled in the current setup`,
              `אין כלי רכב זמינים ל-${passengerCount} נוסעים עם נהג צעיר בהגדרה הנוכחית`
            )
            : text(
              `Brak pojazdów dla ${passengerCount} pasażerów w tym ustawieniu`,
              `No vehicles available for ${passengerCount} passengers in current setup`,
              `אין כלי רכב זמינים ל-${passengerCount} נוסעים בהגדרה הנוכחית`
            )
        )}</p>
      </div>
    `;
    homeCarsCarouselUpdate?.();
    return;
  }

  homeCarsLastQuoteByCarId = {};
  const vehicleCopy = resolveGenericVehicleCopy(getLang());
  const totalLabel = text('Razem', 'Total', 'סה״כ');
  const daysLabel = text('dni', 'days', 'ימים');
  const fromLabel = text('Od', 'From', 'מ-');
  const perDayLabel = text('/ dzień', '/ day', '/ יום');

  const rows = list.map((car) => {
    const quote = car?.pricingContext?.quote
      || car?.availabilityContext?.quote
      || car?.quote
      || (finderReady ? buildQuoteForCarWithFinder(car, finderState) : null);
    homeCarsLastQuoteByCarId[String(car.id)] = quote;
    return { car, quote };
  });

  if (finderReady) {
    rows.sort((a, b) => {
      const aTotal = Number(a.quote?.total || Number.POSITIVE_INFINITY);
      const bTotal = Number(b.quote?.total || Number.POSITIVE_INFINITY);
      if (aTotal !== bTotal) return aTotal - bTotal;
      const aSort = Number(a.car?.sort_order || 0);
      const bSort = Number(b.car?.sort_order || 0);
      return aSort - bSort;
    });
  }

  const renderCards = (visibleRows) => visibleRows.map(({ car, quote }) => {
    const title = getHomeCarName(car);
    const transmissionCode = String(car.transmission || '').toLowerCase();
    const transmission = transmissionCode === 'automatic'
      ? text('Automat', 'Automatic', 'אוטומטי')
      : transmissionCode === 'manual'
        ? text('Manual', 'Manual', 'ידני')
        : text('Nie dotyczy', 'Not applicable', 'לא רלוונטי');
    const thresholdOffer = car?.pricing_strategy === 'threshold_daily_rate';
    const securityDeposit = resolveCarSecurityDepositPresentation(car, getLang());
    const seats = Number(car?.max_passengers);
    const seatsText = Number.isInteger(seats) && seats > 0
      ? text(`${seats} miejsc`, `${seats} seats`, `${seats} מושבים`)
      : '';

    const imageUrlRaw = car.image_url || `https://placehold.co/400x250/1e293b/ffffff?text=${encodeURIComponent(title)}`;
    const imageFallbackUrl = getCarMediaDisplayUrl(imageUrlRaw);
    const imageUrl = getCarCardImageUrl(imageUrlRaw);
    const imageIsPanorama = isCarPanorama(imageUrlRaw);
    const quoteLine = quote
      ? [`${totalLabel} ${Number(quote.total).toFixed(2)}€`, `${quote.days} ${daysLabel}`, seatsText].filter(Boolean).join(' • ')
      : [`${fromLabel} ${Number(getFromPrice(car)).toFixed(0)}€ ${perDayLabel}`, transmission, seatsText].filter(Boolean).join(' • ');

    return `
      <a
        href="#"
        class="recommendation-home-card"
        data-car-offer-id="${escapeHtml(car.id)}"
        onclick="openCarHomeModal('${escapeHtml(car.id)}'); return false;"
      >
        ${securityDeposit.visible ? `<div class="ce-home-featured-badge" data-security-deposit-state="${escapeHtml(securityDeposit.state)}">${escapeHtml(securityDeposit.label)}</div>` : ''}
        <button
          type="button"
          class="ce-save-star ce-home-card-star"
          data-ce-save="1"
          data-item-type="car"
          data-ref-id="${escapeHtml(car.id)}"
          aria-label="${getSaveLabel()}"
          title="${getSaveLabel()}"
          onclick="event.preventDefault(); event.stopPropagation();"
        >☆</button>
        ${imageIsPanorama ? '<span class="ce-media-badge ce-media-badge--under-star">360°</span>' : ''}
        <img
          src="${escapeHtml(imageUrl)}"
          data-original-src="${escapeHtml(imageFallbackUrl)}"
          alt="${escapeHtml(title)}"
          class="ce-home-card-image"
          loading="lazy"
          decoding="async"
          onerror="this.onerror=null; this.src=this.dataset.originalSrc || '/assets/cyprus_logo-128.png'"
        />
        <div class="ce-home-card-overlay">
          <h3 class="ce-home-card-title" aria-label="${escapeHtml(vehicleCopy.singular)}: ${escapeHtml(title)}">${escapeHtml(title)}</h3>
          <p class="ce-home-card-subtitle">${escapeHtml(quoteLine)}</p>
        </div>
      </a>
    `;
  }).join('');

  const progressive = window.CE_HOME_PROGRESSIVE;
  if (progressive?.mount) {
    progressive.mount({
      grid,
      items: rows,
      batchByViewport: { mobile: 2, tablet: 4, desktop: 6 },
      emptyHtml: `
        <div style="flex: 0 0 100%; text-align: center; padding: 40px 20px; color: #9ca3af;">
          <p>${escapeHtml(text(
            `Brak pojazdów dla ${passengerCount} pasażerów w tym ustawieniu`,
            `No vehicles available for ${passengerCount} passengers in current setup`,
            `אין כלי רכב זמינים ל-${passengerCount} נוסעים בהגדרה הנוכחית`
          ))}</p>
        </div>
      `,
      renderItems: renderCards,
      onRendered: () => {
        try {
          if (window.CE_SAVED_CATALOG && typeof window.CE_SAVED_CATALOG.refreshButtons === 'function') {
            window.CE_SAVED_CATALOG.refreshButtons(grid);
          }
        } catch (_) {}
        homeCarsCarouselUpdate?.();
      },
      updateArrows: () => homeCarsCarouselUpdate?.(),
    });
    return;
  }

  grid.innerHTML = renderCards(rows);
  try {
    if (window.CE_SAVED_CATALOG && typeof window.CE_SAVED_CATALOG.refreshButtons === 'function') {
      window.CE_SAVED_CATALOG.refreshButtons(grid);
    }
  } catch (_) {}
  homeCarsCarouselUpdate?.();
}

function initHomeCarsCarousel() {
  const prev = document.querySelector('.home-carousel-container .home-carousel-nav.prev[data-target="#carsHomeGrid"]');
  const next = document.querySelector('.home-carousel-container .home-carousel-nav.next[data-target="#carsHomeGrid"]');
  const grid = document.getElementById('carsHomeGrid');
  if (!prev || !next || !grid) return;
  if (grid.dataset.carouselInit === 'true') return;
  grid.dataset.carouselInit = 'true';

  const scrollBy = () => Math.round(grid.clientWidth * 0.85);
  const updateArrows = () => {
    const maxScroll = grid.scrollWidth - grid.clientWidth - 1;
    const atStart = grid.scrollLeft <= 1;
    const atEnd = grid.scrollLeft >= maxScroll;
    prev.hidden = atStart;
    next.hidden = atEnd;
    const noOverflow = grid.scrollWidth <= grid.clientWidth + 1;
    if (noOverflow) {
      prev.hidden = true;
      next.hidden = true;
    }
  };

  homeCarsCarouselUpdate = updateArrows;

  prev.addEventListener('click', () => {
    grid.scrollBy({ left: -scrollBy(), behavior: 'smooth' });
    setTimeout(updateArrows, 350);
  });

  next.addEventListener('click', () => {
    grid.scrollBy({ left: scrollBy(), behavior: 'smooth' });
    setTimeout(updateArrows, 350);
  });

  grid.addEventListener('scroll', updateArrows, { passive: true });
  window.addEventListener('resize', updateArrows);
  updateArrows();
}

function setBodyCarLocation(next) {
  if (!document.body) return;

  if (previousBodyCarLocation === null) {
    previousBodyCarLocation = document.body.dataset.carLocation || '';
  }

  if (next) {
    document.body.dataset.carLocation = next;
  } else {
    if (previousBodyCarLocation) {
      document.body.dataset.carLocation = previousBodyCarLocation;
    } else {
      delete document.body.dataset.carLocation;
    }
  }
}

function buildReservationFormHtml({ location, selectedCarId, prefill = null }) {
  const loc = location === 'paphos' ? 'paphos' : 'larnaca';
  const cars = homeCarsByLocation[loc] || [];
  const selectedCar = cars.find((car) => String(car?.id || '') === String(selectedCarId || '')) || null;

  const today = new Date();
  const pickupDefault = today.toISOString().split('T')[0];
  const returnDefaultDate = new Date(today.getTime());
  returnDefaultDate.setDate(returnDefaultDate.getDate() + 3);
  const returnDefault = returnDefaultDate.toISOString().split('T')[0];
  const pickupDateValue = String(prefill?.pickupDate || pickupDefault);
  const returnDateValue = String(prefill?.returnDate || returnDefault);
  const pickupTimeValue = String(prefill?.pickupTime || '10:00');
  const returnTimeValue = String(prefill?.returnTime || '10:00');
  const insuranceChecked = !!prefill?.fullInsurance;
  const youngDriverAllowed = selectedCar?.young_driver_fee === true;
  const youngDriverChecked = youngDriverAllowed && !!prefill?.youngDriver;
  const passengersValue = Math.max(1, Number(prefill?.passengers || 2));

  const optionsHtml = cars.map((car) => {
    const title = getHomeCarName(car);
    const transmission = String(car.transmission || '').toLowerCase() === 'automatic'
      ? text('Automat', 'Automatic', 'אוטומטי')
      : text('Manual', 'Manual', 'ידני');
    const seats = car.max_passengers || 5;
    const seatsText = text(`${seats} miejsc`, `${seats} seats`, `${seats} מושבים`);

    return `<option value="${escapeHtml(title)}" data-offer-id="${escapeHtml(car.id)}" ${String(car.id) === String(selectedCarId) ? 'selected' : ''}>${escapeHtml(title)} — ${escapeHtml(transmission)} • ${escapeHtml(seatsText)}</option>`;
  }).join('');

  const youngDriverBlock = youngDriverAllowed
    ? `
      <div class="auto-checkbox">
        <input type="checkbox" id="res_young_driver" name="young_driver" ${youngDriverChecked ? 'checked' : ''}>
        <label for="res_young_driver" data-i18n="carRental.page.reservation.fields.youngDriver.label">Młody kierowca / staż &lt; 3 lata</label>
      </div>
    `
    : '';

  const i18nPrefix = loc === 'paphos' ? 'carRentalPfo.page.reservation' : 'carRental.page.reservation';
  const whatsappKey = loc === 'paphos' ? 'carRentalPfo.page.reservation.whatsapp' : 'carRental.page.reservation.actions.whatsapp';

  const minBanner = text(
    'Minimalny wynajem: 3 dni. Każde rozpoczęte 24h to kolejny dzień.',
    'Minimum rental: 3 days (3 nights). Each started 24h counts as an extra day.',
    'השכרה מינימלית: 3 ימים. כל 24 שעות שהתחילו נחשבות כיום נוסף.'
  );
  const couponLabel = text('Kod kuponu', 'Coupon code', 'קוד קופון');
  const couponPlaceholder = text('Wpisz kod kuponu', 'Enter coupon code', 'הזינו קוד קופון');
  const couponApplyLabel = text('Zastosuj', 'Apply', 'החל');
  const couponClearLabel = text('Wyczyść', 'Clear', 'נקה');
  const couponSummaryLabel = text('Mam kod kuponu', 'I have a coupon code', 'יש לי קוד קופון');
  const selectedPickupLocation = loc === 'paphos'
    ? normalizePaphosLocation(prefill?.pickupLocation)
    : (isPaphosSpecificCarLocationValue(prefill?.pickupLocation)
      ? String(prefill?.pickupLocation || '').trim()
      : (normalizeLocationForOffer(prefill?.pickupLocation, 'larnaca') || ''));
  const selectedReturnLocation = loc === 'paphos'
    ? normalizePaphosLocation(prefill?.returnLocation)
    : (isPaphosSpecificCarLocationValue(prefill?.returnLocation)
      ? String(prefill?.returnLocation || '').trim()
      : (normalizeLocationForOffer(prefill?.returnLocation, 'larnaca') || ''));
  const restrictReturnToPaphos = isPaphosWidgetLocation(selectedPickupLocation) && !youngDriverChecked;
  const pickupOptionsHtml = buildCarLocationOptionsHtml({
    includePlaceholder: true,
    selectedValue: selectedPickupLocation,
  });
  const returnOptionsHtml = buildCarLocationOptionsHtml({
    includePlaceholder: true,
    restrictToPaphos: restrictReturnToPaphos,
    selectedValue: restrictReturnToPaphos
      ? coerceReturnLocationForPickup(selectedPickupLocation, selectedReturnLocation || '')
      : selectedReturnLocation,
  });

  return `
    <div class="auto-reservation-intro">
      <h3 class="auto-reservation-title" data-i18n="${i18nPrefix}.title">Złóż rezerwację</h3>
      <p class="auto-reservation-description" data-i18n="${i18nPrefix}.description">Wypełnij formularz poniżej lub napisz do nas na WhatsApp – odpowiadamy najszybciej jak to możliwe.</p>
      <div class="auto-reservation-banner">
        ${escapeHtml(minBanner)}
      </div>
      <div class="auto-reservation-actions">
        <a class="ghost" href="https://wa.me/48534073861" target="_blank" rel="noopener" data-i18n="${whatsappKey}">Napisz na WhatsApp</a>
      </div>
    </div>

    <form id="localReservationForm" class="auto-reservation-form" novalidate>
      <section class="auto-form-section">
        <div class="auto-form-section__header">
          <h4 class="auto-form-section__title" data-i18n="${i18nPrefix}.sections.contact">Dane kontaktowe</h4>
        </div>
        <div class="auto-form-grid">
          <div class="auto-field">
            <label for="res_full_name" data-i18n="${i18nPrefix}.fields.fullName.label">Imię i nazwisko *</label>
            <input type="text" id="res_full_name" name="full_name" required placeholder="Jan Kowalski" data-i18n-attrs="placeholder:${i18nPrefix}.fields.fullName.placeholder">
          </div>
          <div class="auto-form-columns">
            <div class="auto-field">
              <label for="res_email" data-i18n="${i18nPrefix}.fields.email.label">Email *</label>
              <input type="email" id="res_email" name="email" required placeholder="jan@example.com" data-i18n-attrs="placeholder:${i18nPrefix}.fields.email.placeholder">
            </div>
            <div class="auto-field">
              <label for="res_phone" data-i18n="${i18nPrefix}.fields.phone.label">Telefon *</label>
              <input type="tel" id="res_phone" name="phone" required placeholder="+48 123 456 789" data-i18n-attrs="placeholder:${i18nPrefix}.fields.phone.placeholder">
            </div>
          </div>
          <div class="auto-field">
            <label for="res_country" data-i18n="${i18nPrefix}.fields.country.label">Kraj</label>
            <input type="text" id="res_country" name="country" placeholder="Polska" data-i18n-attrs="placeholder:${i18nPrefix}.fields.country.placeholder">
          </div>
        </div>
      </section>

      <section class="auto-form-section">
        <div class="auto-form-section__header">
          <h4 class="auto-form-section__title" data-i18n="${i18nPrefix}.sections.rental">Szczegóły wynajmu</h4>
        </div>
        <div class="auto-form-grid">
          <div class="auto-field">
            <label for="res_car">${escapeHtml(`${resolveGenericVehicleCopy(getLang()).select} *`)}</label>
            <select id="res_car" name="car" required>
              <option value="" data-i18n="${i18nPrefix}.fields.car.loading">Ładowanie...</option>
              ${optionsHtml}
            </select>
          </div>

          <div class="auto-form-date-row">
            <div class="auto-field">
              <label for="res_pickup_date" data-i18n="${i18nPrefix}.fields.pickupDate.label">Data odbioru *</label>
              <input type="date" id="res_pickup_date" name="pickup_date" required value="${escapeHtml(pickupDateValue)}">
            </div>
            <div class="auto-field">
              <label for="res_pickup_time" data-i18n="${i18nPrefix}.fields.pickupTime.label">Godzina</label>
              <input type="time" id="res_pickup_time" name="pickup_time" value="${escapeHtml(pickupTimeValue)}">
            </div>
          </div>

          <div class="auto-field">
            <label for="res_pickup_location" data-i18n="${i18nPrefix}.fields.pickupLocation.label">Miejsce odbioru *</label>
            <select id="res_pickup_location" name="pickup_location" required>
              ${pickupOptionsHtml}
            </select>
          </div>

          <div class="auto-field" id="pickupAddressField" hidden>
            <label for="res_pickup_address" data-i18n="${i18nPrefix}.fields.pickupAddress.label">Adres odbioru</label>
            <input type="text" id="res_pickup_address" name="pickup_address" placeholder="Nazwa hotelu lub dokładny adres" data-i18n-attrs="placeholder:${i18nPrefix}.fields.pickupAddress.placeholder">
          </div>

          <div class="auto-form-date-row">
            <div class="auto-field">
              <label for="res_return_date" data-i18n="${i18nPrefix}.fields.returnDate.label">Data zwrotu *</label>
              <input type="date" id="res_return_date" name="return_date" required value="${escapeHtml(returnDateValue)}">
            </div>
            <div class="auto-field">
              <label for="res_return_time" data-i18n="${i18nPrefix}.fields.returnTime.label">Godzina</label>
              <input type="time" id="res_return_time" name="return_time" value="${escapeHtml(returnTimeValue)}">
            </div>
          </div>

          <div class="auto-field">
            <label for="res_return_location" data-i18n="${i18nPrefix}.fields.returnLocation.label">Miejsce zwrotu *</label>
            <select id="res_return_location" name="return_location" required>
              ${returnOptionsHtml}
            </select>
          </div>

          <div class="auto-field" id="returnAddressField" hidden>
            <label for="res_return_address" data-i18n="${i18nPrefix}.fields.returnAddress.label">Adres zwrotu</label>
            <input type="text" id="res_return_address" name="return_address" placeholder="Nazwa hotelu lub dokładny adres" data-i18n-attrs="placeholder:${i18nPrefix}.fields.returnAddress.placeholder">
          </div>
        </div>
      </section>

      <section class="auto-form-section">
        <div class="auto-form-section__header">
          <h4 class="auto-form-section__title" data-i18n="${i18nPrefix}.sections.options">Dodatkowe opcje</h4>
        </div>
        <div class="auto-form-grid">
          <div class="auto-form-columns">
            <div class="auto-field">
              <label for="res_passengers" data-i18n="${i18nPrefix}.fields.passengers.label">Liczba pasażerów</label>
              <input type="number" id="res_passengers" name="num_passengers" min="1" max="8" value="${escapeHtml(String(passengersValue))}">
            </div>
            <div class="auto-field">
              <label for="res_child_seats" data-i18n="${i18nPrefix}.fields.childSeats.label">Foteliki dziecięce (gratis)</label>
              <input type="number" id="res_child_seats" name="child_seats" min="0" max="3" value="0">
            </div>
          </div>

          <div class="auto-checkbox">
            <input type="checkbox" id="res_insurance" name="insurance" ${insuranceChecked ? 'checked' : ''}>
            <label for="res_insurance" data-i18n="${i18nPrefix}.fields.insurance.label">Pełne ubezpieczenie AC (+17€/dzień)</label>
          </div>

          ${youngDriverBlock}

          <div class="auto-field">
            <label for="res_flight" data-i18n="${i18nPrefix}.fields.flight.label">Numer lotu (opcjonalnie)</label>
            <input type="text" id="res_flight" name="flight_number" placeholder="W1234" data-i18n-attrs="placeholder:${i18nPrefix}.fields.flight.placeholder">
          </div>

          <div class="auto-field">
            <label for="res_notes" data-i18n="${i18nPrefix}.fields.notes.label">Uwagi specjalne</label>
            <textarea id="res_notes" name="special_requests" rows="3" placeholder="Dodatkowe informacje lub prośby..." data-i18n-attrs="placeholder:${i18nPrefix}.fields.notes.placeholder"></textarea>
          </div>
        </div>
      </section>

      <div class="auto-optional-tools-grid" data-car-optional-tools>
        <details class="auto-coupon-panel auto-optional-panel" data-car-optional-panel="coupon">
          <summary class="auto-optional-panel__summary">${escapeHtml(couponSummaryLabel)}</summary>
          <div class="auto-field auto-optional-panel__body" aria-live="polite">
            <label for="res_coupon_code" data-i18n="carRental.page.reservation.coupon.label">${escapeHtml(couponLabel)}</label>
            <div class="auto-coupon-row">
              <input type="text" id="res_coupon_code" name="coupon_code" placeholder="${escapeHtml(couponPlaceholder)}" data-i18n-attrs="placeholder:carRental.page.reservation.coupon.placeholder" autocomplete="off" spellcheck="false">
              <button type="button" class="btn btn-secondary secondary" id="btnApplyCoupon" data-i18n="carRental.page.reservation.coupon.apply">${escapeHtml(couponApplyLabel)}</button>
              <button type="button" class="btn ghost" id="btnClearCoupon" hidden data-i18n="carRental.page.reservation.coupon.clear">${escapeHtml(couponClearLabel)}</button>
            </div>
            <p id="couponStatusMessage" class="auto-coupon-status" hidden></p>
          </div>
        </details>
      </div>

      <div id="estimatedPrice" class="auto-estimated-price"></div>

      <div id="reservationError" class="admin-error-message" hidden></div>
      <div id="reservationSuccess" hidden></div>

      <button type="submit" class="btn btn-primary primary auto-submit-btn" id="btnSubmitReservation" data-i18n="${i18nPrefix}.submit">
        Wyślij rezerwację
      </button>

      <p class="auto-reservation-note" data-i18n="${i18nPrefix}.confirmationNote">
        Otrzymasz potwierdzenie na email w ciągu 24h. Sprawdź też folder Spam.
      </p>
    </form>

    <div id="formSubmitConfirmation" class="auto-success-card" hidden>
      <h3 data-i18n="${i18nPrefix}.successTitle">🎉 Gratulacje!</h3>
      <p data-i18n="${i18nPrefix}.successMessage">Twój formularz został wysłany pomyślnie. Sprawdź email i folder Spam w ciągu 24h!</p>
    </div>
  `;
}

function buildModalPrefillForLocation(location) {
  const defaults = buildDefaultFinderState();
  const finderState = homeCarsFinderState || defaults;
  const loc = location === 'paphos' ? 'paphos' : 'larnaca';
  const pickupCity = normalizeCarCity(finderState.pickupLocation, 'larnaca');
  const returnCity = normalizeCarCity(finderState.returnLocation, pickupCity || 'larnaca');
  const pickupPlaceType = 'hotel';
  const returnPlaceType = 'hotel';
  const pickupLocation = mapCityToLegacyLocationForPricing(pickupCity, loc, pickupPlaceType);
  const returnLocation = mapCityToLegacyLocationForPricing(returnCity, loc, returnPlaceType);

  return {
    pickupDate: String(finderState.pickupDate || defaults.pickupDate),
    pickupTime: String(finderState.pickupTime || defaults.pickupTime),
    returnDate: String(finderState.returnDate || defaults.returnDate),
    returnTime: String(finderState.returnTime || defaults.returnTime),
    pickupCity,
    returnCity,
    pickupPlaceType,
    returnPlaceType,
    pickupLocation,
    returnLocation,
    fullInsurance: !!finderState.fullInsurance,
    youngDriver: !!finderState.youngDriver,
    passengers: Math.max(1, Number(finderState.passengers || defaults.passengers || 2)),
  };
}

function buildContextualHomeModalPrefill(car, location) {
  const prefill = buildModalPrefillForLocation(location);
  const context = car?.pricingContext || car?.availabilityContext;
  if (!context) return prefill;
  return {
    ...prefill,
    pickupCity: context.pickupCityCode,
    returnCity: context.returnCityCode,
    pickupPlaceType: context.pickupPlaceType,
    returnPlaceType: context.returnPlaceType,
    pickupLocation: context.pickupLegacyPricingLocation,
    returnLocation: context.returnLegacyPricingLocation,
    youngDriver: car?.young_driver_fee === true && (homeCarsFinderState?.youngDriver === true),
  };
}

function setSelectValueIfExists(id, value) {
  const select = document.getElementById(id);
  if (!select || !value) return;
  const hasValue = Array.from(select.options || []).some((opt) => String(opt.value) === String(value));
  if (hasValue) {
    select.value = value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

function applyModalPrefill(prefill) {
  if (!prefill || typeof prefill !== 'object') return;
  setSelectValueIfExists('res_pickup_location', prefill.pickupLocation);
  setSelectValueIfExists('res_return_location', prefill.returnLocation);
}

function openCarHomeModal(carId) {
  const car = homeCarsById[String(carId || '').trim()];
  if (!car) return;

  const context = car.pricingContext || car.availabilityContext;
  const rawLocation = context?.legacyBookingLocation || car.location;
  const loc = String(rawLocation || '').toLowerCase() === 'paphos' ? 'paphos' : 'larnaca';
  const prefill = buildContextualHomeModalPrefill(car, loc);
  const liveQuote = context?.quote || car.quote || homeCarsLastQuoteByCarId[String(car.id)] || buildQuoteForCarWithFinder(car, prefill);
  openCarOfferModal({
    car,
    location: loc,
    fleetByLocation: buildHomeCarsFleetByPricingLocation(homeCarsHybridState?.result?.renderedOffers || []),
    prefill,
    quote: liveQuote,
  });
}

function closeCarHomeModal() {
  const modal = document.getElementById('carHomeModal');
  const modalBody = document.getElementById('carHomeModalBody');
  if (modal) modal.style.display = 'none';
  if (modalBody) modalBody.innerHTML = '';

  setBodyCarLocation('');

  try {
    delete window.CE_CAR_PRICING;
    delete window.CE_CAR_PRICE_QUOTE;
    delete window.CE_CAR_FIND_CURRENT_FLEET_CAR;
  } catch (_) {}

  previousBodyCarLocation = null;
}

window.openCarHomeModal = openCarHomeModal;
window.closeCarHomeModal = closeCarHomeModal;

async function loadHomeCars() {
  const grid = document.getElementById('carsHomeGrid');

  try {
    const offers = supabase
      .from('car_offers')
      .select('*')
      .eq('is_available', true)
      .eq('is_published', true)
      .eq('availability_mode', 'legacy')
      .eq('pricing_strategy', 'legacy_compat')
      .in('location', ['larnaca', 'paphos'])
      .order('sort_order', { ascending: true });

    const kinds = supabase.from('car_vehicle_kinds').select('id,code,name_i18n,is_active,sort_order').eq('is_active', true).order('sort_order', { ascending: true }).order('code', { ascending: true }).then(result => result, () => ({ error: true }));
    // Independent reads. Keep pricing and availability on the existing live services.
    const [{data,error},kindsResponse]=await Promise.all([
      offers,kinds,hydrateCarRentalCityCatalogForActiveRuntime(homeCarsCatalogRepository)
    ]);
    if(error)throw error;
    vehicleKindsFailed=!!kindsResponse.error;
    vehicleKinds=kindsResponse.error?[]:(kindsResponse.data||[]);

    allHomeCars = data || [];
    homeCarsHybridState = null;
    homeCarsShadowFingerprint = '';
    homeCarsById = {};

    const byLoc = { larnaca: [], paphos: [] };
    allHomeCars.forEach((c) => {
      if (!c || !c.id) return;
      const loc = String(c.location || '').toLowerCase() === 'paphos' ? 'paphos' : 'larnaca';
      homeCarsById[String(c.id)] = c;
      byLoc[loc].push(c);
    });

    homeCarsByLocation = byLoc;

    if (!homeCarsFinderState) {
      homeCarsFinderState = buildDefaultFinderState();
    }

    renderHomeCarsFinder();
    renderHomeCarsTabs();
    syncHomeCarsFinderState({ fromUser: false });
    initHomeCarsCarousel();

  } catch (err) {
    console.error('❌ Failed to load home cars:', err);
    if (grid) {
      grid.innerHTML = `
        <div style="flex: 0 0 100%; text-align: center; padding: 40px 20px; color: #ef4444;">
        <p>${escapeHtml(text('Błąd ładowania pojazdów', 'Failed to load vehicles', 'טעינת כלי הרכב נכשלה'))}</p>
        </div>
      `;
    }
  }
}

let homeCarsInitialized = false;

function initHomeCarsModule() {
  if (homeCarsInitialized) return;
  homeCarsInitialized = true;

  const modal = document.getElementById('carHomeModal');
  if (modal) {
    modal.addEventListener('click', (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      if (target.classList.contains('modal-overlay')) {
        closeCarHomeModal();
      }
    });
  }

  try {
    if (window.CE_SAVED_CATALOG && typeof window.CE_SAVED_CATALOG.subscribe === 'function') {
      window.CE_SAVED_CATALOG.subscribe(() => {
        if (homeCarsSavedOnly) {
          renderHomeCars();
          try {
            homeCarsCarouselUpdate?.();
          } catch (_) {}
        }
      });
    }
  } catch (_) {}

  if (typeof window.registerLanguageChangeHandler === 'function') {
    window.registerLanguageChangeHandler(() => {
      const previousState = homeCarsFinderState || buildDefaultFinderState();
      renderHomeCarsTabs();
      homeCarsFinderState = previousState;
      renderHomeCarsFinder();
      syncHomeCarsFinderState({ fromUser: false });
      try {
        homeCarsCarouselUpdate?.();
      } catch (_) {}
    });
  }

  loadHomeCars();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initHomeCarsModule);
} else {
  initHomeCarsModule();
}
