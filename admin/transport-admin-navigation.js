(function registerTransportAdminNavigation(root) {
  'use strict';

  const STORAGE_KEY = 'ce_transport_admin_v2_active_tab';
  const DEFAULT_TAB = 'routes';
  const TAB_DEFINITIONS = Object.freeze([
    Object.freeze({ key: 'routes', tabId: 'transportAdminV2TabRoutes', panelId: 'transportAdminV2PanelRoutes' }),
    Object.freeze({ key: 'locations', tabId: 'transportAdminV2TabLocations', panelId: 'transportAdminV2PanelLocations' }),
    Object.freeze({ key: 'advancedPricing', tabId: 'transportAdminV2TabAdvancedPricing', panelId: 'transportAdminV2PanelAdvancedPricing' }),
    Object.freeze({ key: 'quoteTester', tabId: 'transportAdminV2TabQuoteTester', panelId: 'transportAdminV2PanelQuoteTester' }),
    Object.freeze({ key: 'globalSettings', tabId: 'transportAdminV2TabGlobalSettings', panelId: 'transportAdminV2PanelGlobalSettings' }),
    Object.freeze({ key: 'bookings', tabId: 'transportAdminV2TabBookings', panelId: 'transportAdminV2PanelBookings' }),
    Object.freeze({ key: 'legacyTools', tabId: 'transportAdminV2TabLegacyTools', panelId: 'transportAdminV2PanelLegacyTools' }),
  ]);

  const TAB_BY_KEY = new Map(TAB_DEFINITIONS.map((definition) => [definition.key, definition]));
  let singleton = null;

  function normalizeTabKey(value) {
    const key = String(value || '').trim();
    return TAB_BY_KEY.has(key) ? key : DEFAULT_TAB;
  }

  function readStoredTab(storage) {
    if (!storage || typeof storage.getItem !== 'function') return '';
    try {
      const key = String(storage.getItem(STORAGE_KEY) || '').trim();
      return TAB_BY_KEY.has(key) ? key : '';
    } catch (_error) {
      return '';
    }
  }

  function writeStoredTab(storage, key) {
    if (!storage || typeof storage.setItem !== 'function') return;
    try {
      storage.setItem(STORAGE_KEY, key);
    } catch (_error) {
    }
  }

  function associateControlsWithForm(element, formId) {
    if (!element || !formId || typeof element.querySelectorAll !== 'function') return;
    element.querySelectorAll('button, input, select, textarea').forEach((control) => {
      if (typeof control.setAttribute === 'function' && !control.getAttribute('form')) {
        control.setAttribute('form', formId);
      }
    });
  }

  function moveElement(documentRef, elementId, panelId, options = {}) {
    const element = documentRef?.getElementById?.(elementId);
    const panel = documentRef?.getElementById?.(panelId);
    if (!element || !panel || element.parentNode === panel) return false;
    associateControlsWithForm(element, options.formId || '');
    panel.appendChild(element);
    return true;
  }

  function moveChildren(documentRef, sourceId, panelId) {
    const source = documentRef?.getElementById?.(sourceId);
    const panel = documentRef?.getElementById?.(panelId);
    if (!source || !panel) return false;
    while (source.firstChild) panel.appendChild(source.firstChild);
    return true;
  }

  function mountInformationArchitecture(documentRef) {
    const view = documentRef?.getElementById?.('viewTransport');
    if (!view || view.dataset?.transportAdminV2Mounted === '1') return;

    const globalPanelId = 'transportAdminV2PanelGlobalSettings';
    moveElement(documentRef, 'transportRouteGlobalCapacityPanel', globalPanelId, { formId: 'transportRouteForm' });
    moveElement(documentRef, 'transportPricingGlobalLuggagePanel', globalPanelId, { formId: 'transportPricingForm' });
    moveElement(documentRef, 'transportPricingDepositGlobalControls', globalPanelId, { formId: 'transportPricingForm' });
    moveElement(documentRef, 'transportRouteSetBuilderPanel', globalPanelId);
    moveElement(documentRef, 'transportRouteCityBulkPanel', globalPanelId);
    moveElement(documentRef, 'transportPricingCityBulkPanel', globalPanelId, { formId: 'transportPricingForm' });

    moveChildren(documentRef, 'transportTabLocations', 'transportAdminV2PanelLocations');
    moveElement(documentRef, 'transportLegacyRouteEditor', 'transportAdminV2PanelLegacyTools');
    moveElement(documentRef, 'transportRoutesList', 'transportAdminV2PanelLegacyTools');
    moveElement(documentRef, 'transportPricingEditor', 'transportAdminV2PanelAdvancedPricing');
    moveElement(documentRef, 'transportPricingList', 'transportAdminV2PanelAdvancedPricing');
    moveElement(documentRef, 'transportAdvancedPricingMatrix', 'transportAdminV2PanelAdvancedPricing');
    moveChildren(documentRef, 'transportTabBookings', 'transportAdminV2PanelBookings');

    moveElement(documentRef, 'transportLegacyModeControls', 'transportAdminV2PanelLegacyTools');
    moveElement(documentRef, 'transportLegacyWorkflowStrip', 'transportAdminV2PanelLegacyTools');
    moveElement(documentRef, 'transportGuidedPanel', 'transportAdminV2PanelLegacyTools');
    moveElement(documentRef, 'transportLegacyControlCenter', 'transportAdminV2PanelQuoteTester');

    arrangeDesk(documentRef, view);
    if (view.dataset) view.dataset.transportAdminV2Mounted = '1';
  }

  const mainKeys = ['routes', 'locations', 'bookings'];
  function arrangeDesk(doc, view) {
    const get = id => doc.getElementById(id);
    const tabs = get('transportAdminV2Tablist');
    if (!tabs?.before || !doc.createElement) return;
    const bar = doc.createElement('div');
    bar.className = 'td-bar';
    tabs.before(bar);
    bar.append(tabs);
    const deck = doc.createElement('div');
    deck.className='td-deck';
    bar.before(deck);
    deck.append(bar);
    const close = doc.createElement('button');
    close.className='btn-secondary td-dismiss';
    close.type='button';
    close.textContent='✕';
    close.setAttribute('aria-label','Zamknij i wróć do mapy');
    close.onclick=()=>get('transportAdminV2TabRoutes').click();
    deck.addEventListener('keydown',e=>{
      if(e.key==='Escape' && !e.defaultPrevented && !tools.open && deck.classList.contains('floating')) {
        e.preventDefault();
        close.click();
      }
    });
    const tools = doc.createElement('details');
    tools.id = 'td-tools';
    const summary = doc.createElement('summary');
    summary.textContent = 'Narzędzia';
    const toolTabs = doc.createElement('div');
    toolTabs.setAttribute('role','tablist');
    toolTabs.setAttribute('aria-label','Narzędzia tras');
    tools.append(summary,toolTabs);
    bar.append(tools,close);
    doc.addEventListener('click', e => { if (!tools.contains(e.target)) tools.open = false; });
    tools.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.stopPropagation(); tools.open = false; tools.firstChild.focus(); }
    });
    for (const {key, tabId, panelId} of TAB_DEFINITIONS) {
      const panel = get(panelId);
      if (key === 'routes') continue;
      panel.classList.add('td-page');
      deck.append(panel);
      const header = panel.querySelector('header');
      if (!mainKeys.includes(key)) {
        const tab = get(tabId);
        tools.lastChild.append(tab);
        tab.addEventListener('click', () => {
          tools.open = false;
          header.querySelector('button').focus({preventScroll:true});
        });
      }
      const back = doc.createElement('button');
      back.type = 'button';
      back.className = 'btn-secondary';
      back.textContent = '← Wróć do tras';
      back.onclick = () => get('transportAdminV2TabRoutes').click();
      header.append(back);
    }
    function search(bodyId, hint) {
      const body = get(bodyId);
      const box = doc.createElement('input');
      box.type = 'search';
      box.className = 'td-filter';
      box.placeholder = hint;
      box.setAttribute('aria-label', hint);
      const wrap = body.closest('.admin-table-container');
      wrap.before(box);
      const result = doc.createElement('p');
      result.setAttribute('role','status');
      box.after(result);
      const filter = () => {
        const term = box.value.trim().toLowerCase();
        let count = 0;
        for (const tr of body.rows) {
          tr.hidden = !tr.textContent.toLowerCase().includes(term);
          if (!tr.hidden) count++;
        }
        result.hidden = !term;
        result.textContent = 'Wyniki: ' + count;
      };
      box.oninput = filter;
      new MutationObserver(filter).observe(body,{ childList:true });
      filter();
      const jump = doc.createElement('button');
      jump.type = 'button';
      jump.textContent = 'Szukaj na liście ↓';
      jump.className = 'btn-secondary';
      jump.onclick = () => { box.focus(); box.scrollIntoView({block:'center'}); };
      wrap.closest('.td-page').querySelector('header').append(jump);
    }
    search('transportLocationsTableBody','Szukaj lokalizacji, kodu lub grupy');
    search('transportPricingTableBody','Szukaj reguły według trasy');
    search('transportRoutesTableBody','Szukaj kierunku');
    const status = get('transportBookingsStatusFilter');
    const cards = get('transportAdminV2PanelBookings').querySelectorAll('.admin-stat-card');
    ['', 'pending', 'awaiting_payment'].forEach((value,i) => {
      const card = cards[i];
      card.tabIndex = 0;
      card.setAttribute('role','button');
      card.onclick = () => {
        status.value = value;
        status.dispatchEvent(new Event('change',{bubbles:true}));
      };
      card.onkeydown = e => { if (['Enter',' '].includes(e.key)) { e.preventDefault(); card.click(); } };
      const sync = () => card.setAttribute('aria-pressed',String(status.value === value));
      status.addEventListener('change',sync);
      sync();
    });
    const tasks = [
      ['transportRouteGlobalCapacityPanel','Pasażerowie i limity'],
      ['transportPricingGlobalLuggagePanel','Bagaże i dopłaty'],
      ['transportPricingDepositGlobalControls','Zaliczki','advancedPricing','transportPricingDepositValue'],
      ['transportRouteSetBuilderPanel','Dodawanie wielu połączeń','legacyTools','transportRouteDayPrice'],
      ['transportRouteCityBulkPanel','Trasy między miastami','legacyTools','transportRouteDayPrice'],
      ['transportPricingCityBulkPanel','Reguły między miastami','advancedPricing','transportPricingRoute']
    ];
    tasks.forEach(([id,title,source,field],i) => {
      const block = get(id);
      const fold = doc.createElement('details');
      fold.className = 'td-task';
      fold.open = i === 0;
      const label = doc.createElement('summary');
      label.textContent = title;
      block.before(fold);
      fold.append(label);
      if (source) {
        const edit = doc.createElement('button');
        edit.type = 'button';
        edit.className = 'btn-secondary';
        edit.textContent = 'Sprawdź dane źródłowe →';
        edit.onclick = () => {
          get(TAB_BY_KEY.get(source).tabId).click();
          get(field).scrollIntoView({block:'center'});
          get(field).focus({preventScroll:true});
        };
        const hint = doc.createElement('p');
        hint.textContent = 'Ta operacja korzysta z bieżących pól formularza „' + get(TAB_BY_KEY.get(source).tabId).textContent.trim() + '”.';
        fold.append(hint,edit);
      }
      fold.append(block);
    });
  }

  function create(options = {}) {
    const documentRef = options.document || root.document || null;
    const storage = options.storage === undefined ? root.sessionStorage : options.storage;
    const shouldMount = options.mountLayout !== false;
    let activeTab = DEFAULT_TAB;
    let initialized = false;

    function getElements() {
      return TAB_DEFINITIONS.map((definition) => ({
        ...definition,
        tab: documentRef?.getElementById?.(definition.tabId) || null,
        panel: documentRef?.getElementById?.(definition.panelId) || null,
      }));
    }

    function activate(rawKey, activationOptions = {}) {
      const key = normalizeTabKey(rawKey);
      const elements = getElements();
      if (!elements.some((entry) => entry.key === key && entry.tab && entry.panel)) return activeTab;

      const tools = documentRef?.getElementById?.('td-tools');
      activeTab = key;
      elements.forEach((entry) => {
        if (!entry.tab || !entry.panel) return;
        const selected = entry.key === key;
        entry.tab.setAttribute('aria-selected', selected ? 'true' : 'false');
        // Each mounted tablist needs one keyboard entry point.
        const groupDefault = tools && (mainKeys.includes(key) ? 'advancedPricing' : 'routes');
        entry.tab.tabIndex = selected || entry.key === groupDefault ? 0 : -1;
        entry.tab.classList?.toggle?.('is-active', selected);
        entry.panel.hidden = !selected;
      });

      if (tools) {
        const deck=tools.closest('.td-deck');
        const floating=!['routes','bookings'].includes(key);
        const routes=documentRef.getElementById('transportAdminV2PanelRoutes');
        const wasOpen=deck.classList.contains('floating');
        deck.classList.toggle('floating',floating);
        routes.inert=floating;
        if(floating){
          routes.hidden=false;
          deck.setAttribute('role','dialog');
          deck.setAttribute('aria-label',documentRef.getElementById(TAB_BY_KEY.get(key).tabId).textContent.trim());
          const page=documentRef.getElementById(TAB_BY_KEY.get(key).panelId);
          page.scrollTop=0;
          if (!activationOptions.focus) deck.querySelector('.td-dismiss').focus({preventScroll:true});
        }else{
          deck.removeAttribute('role');
          deck.removeAttribute('aria-label');
          if(wasOpen)documentRef.getElementById(TAB_BY_KEY.get(key).tabId).focus({preventScroll:true});
        }
        tools.firstChild.textContent = mainKeys.includes(key) ? 'Narzędzia' : documentRef.getElementById(TAB_BY_KEY.get(key).tabId).textContent.trim();
        tools.classList.toggle('is-active', !mainKeys.includes(key));
        if (key === 'quoteTester') {
          for (const part of ['Selector','Simulator']) {
            const toggle = documentRef.querySelector('[data-transport-collapse-target="transportCollapse' + part + 'Body"]');
            if (toggle?.getAttribute('aria-expanded') === 'false') toggle.click();
          }
        }
        if (!floating && !wasOpen && activationOptions.persist !== false && tools.parentElement.getBoundingClientRect().top < 60) tools.parentElement.scrollIntoView({block:'start'});
      }
      if (activationOptions.persist !== false) writeStoredTab(storage, key);
      if (activationOptions.focus === true) {
        const activeEntry = elements.find((entry) => entry.key === key);
        activeEntry?.tab?.focus?.();
      }
      return activeTab;
    }

    function handleKeydown(event, currentIndex) {
      const key = String(event?.key || '');
      const current = TAB_DEFINITIONS[currentIndex];
      if (key === 'Enter' || key === ' ') {
        event.preventDefault?.();
        const tab = documentRef.getElementById(current.tabId);
        if (typeof tab?.click === 'function') tab.click();
        else activate(current.key, { focus: true });
        return;
      }
      const group = documentRef?.getElementById?.('td-tools')
        ? TAB_DEFINITIONS.filter(t => mainKeys.includes(t.key) === mainKeys.includes(current.key))
        : TAB_DEFINITIONS;
      const index = group.indexOf(current);
      let next = index;
      if (key === 'ArrowRight') next = (index + 1) % group.length;
      else if (key === 'ArrowLeft') next = (index + group.length - 1) % group.length;
      else if (key === 'Home') next = 0;
      else if (key === 'End') next = group.length - 1;
      else return;
      event.preventDefault?.();
      activate(group[next].key, { focus: true });
    }

    function initialize() {
      if (initialized) return api;
      if (shouldMount) mountInformationArchitecture(documentRef);

      getElements().forEach((entry, index) => {
        if (!entry.tab) return;
        entry.tab.addEventListener?.('click', () => activate(entry.key));
        entry.tab.addEventListener?.('keydown', (event) => handleKeydown(event, index));
      });

      initialized = true;
      activate(readStoredTab(storage) || DEFAULT_TAB, { persist: false });
      return api;
    }

    function getActiveTab() {
      return activeTab;
    }

    const api = Object.freeze({ activate, getActiveTab, initialize });
    return api;
  }

  function initialize(options = {}) {
    if (!singleton) singleton = create(options);
    return singleton.initialize();
  }

  function activate(key, options = {}) {
    return initialize().activate(key, options);
  }

  function getActiveTab() {
    return singleton?.getActiveTab?.() || DEFAULT_TAB;
  }

  const api = Object.freeze({
    DEFAULT_TAB,
    STORAGE_KEY,
    TAB_DEFINITIONS,
    activate,
    create,
    getActiveTab,
    initialize,
  });

  Object.defineProperty(root, 'TransportAdminNavigation', {
    value: api,
    configurable: false,
    enumerable: true,
    writable: false,
  });
})(globalThis);
