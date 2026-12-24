(function () {
  'use strict';
  const by = (id) => document.getElementById(id),
    $ = (id) => by('td-' + id),
    list = by('transportAdminV2RoutesList'),
    view = by('viewTransport'),
    modal = $('modal');
  if (!list || !view || !modal) return;
  const esc = (v) =>
    String(v ?? '').replace(
      /[&<>"']/g,
      (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x],
    );
  const round = (n) => Math.round(Number(n) * 100 + 1e-8) / 100;
  const money = (v, c = 'EUR') =>
    round(v).toLocaleString('pl-PL', { maximumFractionDigits: 2 }) + ' ' + (c === 'EUR' ? '€' : esc(c));
  const btn = (a, t, cls = '', attrs = '') =>
    '<button type="button" class="' + cls + '" data-td="' + esc(a) + '" ' + attrs + '>' + t + '</button>';
  const row = (l, r) => '<div class="td-row"><span>' + l + '</span><strong>' + r + '</strong></div>';
  const two = (l, r) => '<div class="td-two">' + l + r + '</div>';
  const field = (label, id, v, type = 'number', attrs = '') =>
    '<label>' +
    label +
    '<input id="td-' +
    id +
    '" value="' +
    esc(v) +
    '" type="' +
    type +
    '" ' +
    (type === 'number' ? 'min="0" step="0.01" ' : '') +
    attrs +
    '></label>';
  const sw = (name, label, checked, disabled = false) =>
    row(
      label,
      btn(
        name,
        '',
        'td-switch',
        'role="switch" aria-label="' +
          label +
          '" aria-checked="' +
          checked +
          '" ' +
          (disabled ? 'disabled' : ''),
      ),
    );
  const geo = (c) => (c === 'iskele_hotel' ? 'iskele' : c);
  let api,
    groups = [],
    selected = '',
    draft,
    dirty = false,
    saving = false,
    ready = false,
    map,
    marks,
    network,
    z = false,
    prepared,
    undo;
  const history = [];
  const loc = (id) => api.state.locationById[id] || {};
  const code = (id) => String(loc(id).code || '').toLowerCase();
  const N = (id) =>
    esc(
      {
        larnaca_airport: 'Larnaka · LCA',
        paphos_airport: 'Pafos · PFO',
        iskele: 'İskele',
        iskele_hotel: 'İskele · hotel',
      }[code(id)] ||
        loc(id).name_local ||
        loc(id).name ||
        code(id) ||
        '—',
    );
  const label = (r) => N(r.origin_location_id) + ' → ' + N(r.destination_location_id);
  const pairLabel = (g) =>
    N(g[0].origin_location_id) + (g.length === 2 ? ' ↔ ' : ' → ') + N(g[0].destination_location_id);
  const gid = (r) => [r.origin_location_id, r.destination_location_id].sort().join(':');
  const rules = (r) =>
    api.state.pricingRules
      .filter((t) => t.route_id === r.id)
      .sort((a, b) => a.priority - b.priority || Date.parse(b.updated_at) - Date.parse(a.updated_at));
  const path = (r) =>
    network?.routes[geo(code(r.origin_location_id)) + '-' + geo(code(r.destination_location_id))];
  const dist = (r) => {
    let d = r && path(r);
    return d ? String(d[0]).replace('.', ',') + ' km　·　≈ ' + d[1] + ' min' : 'Brak danych drogowych';
  };
  const version = (r) => ({ id: r.id, version: r.updated_at });
  const snapshot = (r) => ({ ...version(r), rules: rules(r).map(version) });
  const valid = (n) => n > 0 && Number.isFinite(n) && round(n) === n;
  const notify = (s, t = 'info') => api.notify(s, t);
  const feeKeys = {
    night:['Noc ponad cenę dnia','night_price',25],
    person:['Dodatkowa osoba','extra_passenger_fee',25],
    small:['Bagaż podręczny','extra_bag_fee',15],
    large:['Duży bagaż','oversize_bag_fee',20],
    seat:['Fotelik','child_seat_fee'],
    boost:['Podstawka','booster_seat_fee'],
    wait:['Godzina postoju','waiting_fee_per_hour']
  };
  const rate = (r,k) => r.desk_percent?.[k] ?? feeKeys[k][2];
  const fee = (d,k,v) => round(d * ((k==='night'?100:0) + v) / 100);
  const oldFee = (r,t,k) => k==='night'?+r.night_price:k==='wait'&&!+t.waiting_fee_per_hour?round(60*(+t.waiting_fee_per_minute||0)):+t[feeKeys[k][1]];
  let pctRows, pctPick, pctReview;
  function percentages(scope) {
    if (dirty) return error('Zapisz lub odrzuć zmiany trasy przed edycją dopłat.');
    pctRows = api.state.routes.map(r=>({r,rs:rules(r),ref:snapshot(r)}));
    pctPick = new Set(Array.isArray(scope)?scope:(scope==='bulk'?[...modal.querySelectorAll('[data-pair]:checked')].flatMap(el=>bulkRows[+el.dataset.pair].map(x=>x.id)):scope==='all'?pctRows.map(x=>x.r.id):draft?.legs.map(l=>l.r.id))||[]);
    pop('Dopłaty procentowe', '<div id="td-rates"><p>Procent od ceny dziennej każdego kierunku. Wypełnij tylko zmieniane pola. Puste pozostaną bez zmian.</p>'+
      '<div class="td-rategrid"><section><div class="td-actions">'+btn('pctAll','Wszystkie')+btn('pctPair','Ta para')+btn('pctClear','Wyczyść')+'</div>'+
      field('Szukaj kierunku','findLeg','','search','placeholder="Miasto lub lotnisko"')+
      '<div class="td-scroll">'+pctRows.map(({r,rs},i)=>'<label class="td-check"><input type="checkbox" data-leg="'+i+'"><span>'+label(r)+'<small>'+money(r.day_price,r.currency)+' · reguły '+rs.length+'</small></span></label>').join('')+'</div></section>'+
      '<section><div class="td-two">'+Object.entries(feeKeys).map(([k,[name]])=>field(name+' (%)','pct-'+k,'','number','max="1000" placeholder="bez zmian"')).join('')+'</div>'+
      btn('pctDefault','Standard · noc 25 / osoba 25 / bagaże 15 i 20%')+
      '<p id="td-sample"></p></section></div><div class="td-row"><strong id="td-scope"></strong>'+btn('pctCheck','Sprawdź kwoty →','td-primary')+'</div></div>'+
      '<div id="td-rateReview" hidden></div>');
    refreshPct();
  }
  function refreshPct(){
    let count=0, first;
    modal.querySelectorAll('[data-leg]').forEach(el=>{
      const x=pctRows[+el.dataset.leg];
      el.checked=pctPick.has(x.r.id);
      if(el.checked){count+=x.rs.length;first??=x.r}
      el.parentElement.hidden=!el.parentElement.textContent.toLowerCase().includes($('findLeg').value.trim().toLowerCase());
    });
    $('scope').textContent='Kierunki '+pctPick.size+' / '+pctRows.length+' · reguły '+count;
    $('sample').innerHTML=first?label(first)+' · '+money(first.day_price)+'<br>'+Object.keys(feeKeys).map(k=>{
      const el=$('pct-'+k);
      return el.value && el.validity.valid ? feeKeys[k][0]+' '+money(fee(first.day_price,k,+el.value)):'';
    }).filter(Boolean).join(' · '):'Wybierz kierunki';
    $('error').textContent='';
  }
  function checkPct(){
    const rates={}, rows=[], parts=[];
    for(const k of Object.keys(feeKeys)){
      const el=$('pct-'+k);
      if(!el.validity.valid) return error('Wpisz od 0 do 1000%, maksymalnie dwa miejsca po przecinku.');
      if(el.value!=='') rates[k]=+el.value;
    }
    if(!pctPick.size||!Object.keys(rates).length)return error('Zaznacz kierunki i wpisz przynajmniej jeden procent.');
    for(const {ref,r,rs} of pctRows){
      if(!pctPick.has(r.id))continue;
      if(!rs.length||r.currency!=='EUR'||!valid(+r.day_price))return error('Każdy kierunek musi mieć regułę oraz dodatnią cenę w EUR.');
      rows.push(ref);
      parts.push('<section class="td-part"><h4>'+label(r)+' · '+money(r.day_price)+'</h4>'+rs.map((t,i)=>
        (rs.length>1?'<p>Reguła '+(i+1)+' · '+esc(t.id.slice(0,8))+'</p>':'')+
        Object.entries(rates).map(([k,v])=>row(feeKeys[k][0]+' · '+v+'%',money(oldFee(r,t,k))+' → '+money(fee(r.day_price,k,v)))).join('')
      ).join('')+'</section>');
    }
    prepared={op:'percent',rates,rows};
    $('rates').hidden=true;
    $('rateReview').hidden=false;
    $('rateReview').innerHTML='<p>'+esc($('scope').textContent)+'. Dotyczy wszystkich reguł tych kierunków, także sezonowych i wyłączonych. Cena dzienna i zaliczki pozostają bez zmian. Procenty będą stosowane przy zmianie ceny w panelu mapy.</p><div class="td-scroll">'+parts.join('')+'</div>'+two(btn('pctBack','← Popraw'),btn('confirm','Zapisz dopłaty','td-primary'));
    modal.scrollTop=0;
  }
  function standard(r, rs) {
    return (
      r.currency === 'EUR' &&
      +r.included_passengers === 4 &&
      +r.included_bags === 4 &&
      +r.included_large_bags === 2 &&
      fee(r.day_price,'night',rate(r,'night')) === +r.night_price &&
      rs.length &&
      rs.every(
        (t) =>
          t.is_active &&
          !t.valid_from &&
          !t.valid_to &&
          String(t.night_start).slice(0, 5) === '22:00' &&
          String(t.night_end).slice(0, 5) === '06:00' &&
          Object.keys(feeKeys).every(k=>rate(r,k)==null||oldFee(r,t,k)===fee(r.day_price,k,rate(r,k))),
      )
    );
  }
  function groupRows(rows) {
    const seen = new Set(),
      result = [];
    for (let r of rows) {
      let k = gid(r);
      if (seen.has(k)) continue;
      seen.add(k);
      const rev = api.reverse(r);
      let g = rev ? [r, rev] : [r];
      if (rev && code(rev.origin_location_id) === 'larnaca_airport') g.reverse();
      result.push(g);
    }
    return result.sort(
      (a, b) =>
        Number(
          code(b[0].origin_location_id) === 'larnaca_airport' &&
            code(b[0].destination_location_id) === 'iskele',
        ) -
        Number(
          code(a[0].origin_location_id) === 'larnaca_airport' &&
            code(a[0].destination_location_id) === 'iskele',
        ),
    );
  }
  function render(context) {
    const facets = $('more').querySelectorAll('select');
    const used = [...facets].filter((x) => x.value).length;
    $('more').querySelector('summary').textContent = 'Filtry' + (used ? ' · ' + used : '');
    api = context;
    groups = groupRows(api.rows);
    $('count').textContent =
      'Połączenia · ' +
      groupRows(api.state.routes).length +
      '　 Kierunki · ' +
      api.state.routes.length +
      '　 Lokalizacje · ' +
      api.state.locations.length;
    if (!dirty && !saving) choose(groups.find((g) => gid(g[0]) === selected) || groups[0]);
    if (dirty && !groups.some((g) => gid(g[0]) === selected))
      $('count').textContent += ' · Edytowana trasa poza filtrem';
    drawList();
    if (!ready) {
      ready = true;
      initMap();
    }
  }
  function drawList() {
    const matches = new Set(api.rows.map((x) => x.id));
    list.innerHTML =
      groups
        .map((g, i) => {
          let r = g[0],
            rt = g.length === 2 && g.every((x) => x.allows_round_trip && x.is_active),
            mixed = g.length === 2 && +r.day_price !== +g[1].day_price;
          let extra = g.some((x) => !x.is_active)
            ? ' · Pauza'
            : g.some((x) => rules(x).length !== 1)
              ? ' · ⚠'
              : mixed
                ? ' · różne ceny'
                : '';
          return (
            '<div class="td-item">' +
            btn(
              'pick:' + i,
              '<span>' +
                pairLabel(g) +
                extra +
                '</span><span>' +
                money(r.day_price, r.currency) +
                '</span><span>' +
                money(r.night_price, r.currency) +
                '</span><span title="' +
                (rt ? 'Powrót dostępny' : 'Sprawdź powrót') +
                '">' +
                (rt ? '✓' : '–') +
                '</span>',
              'td-line ' + (selected === gid(r) ? 'td-on' : ''),
            ) +
            '<details class="td-directions"><summary>Operacje dla kierunku</summary>' +
            g
              .filter((x) => matches.has(x.id))
              .map(api.record)
              .join('') +
            '</details></div>'
          );
        })
        .join('') || '<p>No routes match the current filters.</p>';
  }
  function choose(g) {
    dirty = false;
    selected = g ? gid(g[0]) : '';
    draft = g
      ? {
          legs: g.map((r) => ({
            r,
            rs: rules(r),
            ref: snapshot(r),
            d: +r.day_price,
            p: +r.max_passengers,
            m: +r.max_bags,
          })),
          link: g.length === 2 && +g[0].day_price === +g[1].day_price,
          rt: g.every((r) => r.allows_round_trip),
          active: g.every((r) => r.is_active),
        }
      : null;
    edit();
    if (map) fit(z);
  }
  function guard() {
    return !saving && (!dirty || confirm('Porzucić niezapisane zmiany?'));
  }
  function status() {
    dirty = true;
    $('save').disabled = false;
    $('discard').hidden = false;
  }
  function currentPrice(l) {
    return l.d === +l.r.day_price ? +l.r.night_price : fee(l.d,'night',rate(l.r,'night'));
  }
  function edit() {
    const el = $('editor');
    if (!draft) {
      el.innerHTML = '<p>Wybierz połączenie lub dodaj trasę.</p>';
      return;
    }
    const { legs, link, rt, active } = draft,
      f = legs[0],
      r = f.r,
      g = legs.map((l) => l.r),
      both = legs.length === 2;
    const normal = legs.every((l) => standard(l.r, l.rs));
    const price = (l, i) =>
      (both && !link ? '<p>' + label(l.r) + '</p>' : '') +
      two(
        field('☀　Dzień (' + esc(l.r.currency) + ')', 'price' + i, l.d, 'number', normal ? '' : 'disabled'),
        '<div class="td-night"><small>☾　NOC ' +
          (normal ? '· +'+rate(l.r,'night')+'%' : '') +
          '</small><strong id="td-night' +
          i +
          '"></strong></div>',
      );
    el.innerHTML =
      '<div class="td-part">' +
      row(
        '<small>EDYCJA ' + (both ? 'PARY' : 'KIERUNKU') + '</small>',
        btn(
          'active',
          draft.active === false && g.some((x) => x.is_active) && !draft.toggleActive
            ? '◐ Różne statusy'
            : active
              ? '● Aktywna'
              : 'Ⅱ Wstrzymana',
          active ? 'td-pill' : 'td-pill td-off',
        ),
      ) +
      '<h3>' +
      pairLabel(g) +
      '</h3><p id="td-distance">' +
      dist(r) +
      '</p></div><div class="td-part">' +
      sw('return', 'Rezerwacja z powrotem', rt && both, !both) +
      (both
        ? sw('link', 'Wspólna cena w obu kierunkach', link, !normal)
        : '<p>Brak kierunku odwrotnego. Dodaj go w kreatorze zaawansowanym.</p>') +
      (both && g[0].allows_round_trip !== g[1].allows_round_trip && !draft.toggleReturn
        ? '<p class="td-warn">Różne ustawienia powrotu. Przełącznik zmienia oba kierunki.</p>'
        : '') +
      price(f, 0) +
      (both && !link ? price(legs[1], 1) : '') +
      '<p>' +
      (normal
        ? 'Noc od 22:00 do 06:00. Dopłaty od ceny dziennej.'
        : 'Taryfa niestandardowa lub brak reguł. Otwórz Reguły i zaliczki.') +
      '</p>' +
      (legs.some((l) => l.rs.length > 1)
        ? '<p class="td-warn">Kilka reguł. Zmiana ceny przeliczy dopłaty we wszystkich wskazanych regułach.</p>'
        : '') +
      '</div><div class="td-part"><h4>W cenie przejazdu</h4><p>' +
      esc(r.included_passengers) +
      ' os.　·　' +
      esc(r.included_bags) +
      ' podręczne　·　' +
      esc(r.included_large_bags) +
      ' duże</p><div id="td-fees"></div>' +
      '<details><summary>Kierunki · edycja, limity i kalkulator</summary>' +
      legs
        .map(
          (l, i) =>
            '<p>' +
            label(l.r) +
            '</p>' +
            two(field('Maks. osób', 'p' + i, l.p), field('Maks. bagaży', 'm' + i, l.m)) +
            '<div class="td-actions">' +
            btn('edit:' + i, 'Edytuj kierunek') +
            btn('pricing:' + i, 'Reguły i zaliczki') +
            btn('bookings:' + i, 'Rezerwacje') +
            btn('quote:' + i, 'Kalkulator') +
            '</div>',
        )
        .join('') +
      '</details>' +
      btn('percent:pair','%  Ustaw dopłaty','td-pill') + two(btn('pricing:0', 'Reguły i zaliczki'), btn('test', 'Test wyceny')) +
      '</div>' +
      '<div class="td-part">' +
      row(rt && both ? 'Tam i z powrotem · dzień' : 'W jedną stronę · dzień', '<span id="td-sum"></span>') +
      '<div class="td-actions">' +
      btn('delete', 'Usuń', 'td-danger') +
      btn('review', 'Sprawdź i zapisz →', 'td-primary', 'id="td-save" ' + (dirty ? '' : 'disabled')) +
      btn('discard', 'Odrzuć', '', 'id="td-discard" ' + (dirty ? '' : 'hidden')) +
      '</div></div>';
    calc();
  }
  function calc() {
    let { legs, rt, link } = draft,
      f = legs[0];
    for (const [i, l] of legs.entries()) {
      if ($('night' + i)) $('night' + i).textContent = money(currentPrice(l), l.r.currency);
    }
    $('fees').innerHTML = legs
      .filter((l, i) => !i || !link || JSON.stringify(l.r.desk_percent)!==JSON.stringify(f.r.desk_percent))
      .map((l) => {
        const t = l.rs[0];
        if (!t || !standard(l.r, l.rs)) return '';
        return (
          (legs.length > 1 && (!link || JSON.stringify(legs[0].r.desk_percent)!==JSON.stringify(legs[1].r.desk_percent)) ? '<p>' + label(l.r) + '</p>' : '') +
          Object.keys(feeKeys).filter(k=>k!=='night' && rate(l.r,k)!=null)
            .map(k=>row(feeKeys[k][0]+' · '+rate(l.r,k)+'%', '+ '+money(fee(l.d,k,rate(l.r,k)))))
            .join('')
        );
      })
      .join('');
    $('sum').textContent =
      rt && legs.length === 2 && f.r.currency !== legs[1].r.currency
        ? 'Różne waluty'
        : money(f.d + (rt && legs[1] ? legs[1].d : 0), f.r.currency);
  }
  function pop(t, s) {
    modal.innerHTML =
      row('<h3 id="td-title">' + t + '</h3>', btn('close', '✕')) +
      s +
      '<p class="td-warn" role="alert" id="td-error"></p>';
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
  }
  function error(s) {
    if (modal.open) {
      $('error').textContent = s;
      $('error').scrollIntoView({ block: 'nearest' });
    } else notify(s, 'error');
  }
  function plan() {
    const rows = [];
    for (const l of draft.legs) {
      let r = l.r,
        patch = {};
      if (l.d !== +r.day_price) patch.price = l.d;
      if (l.p !== +r.max_passengers) patch.p = l.p;
      if (l.m !== +r.max_bags) patch.m = l.m;
      if (draft.toggleReturn && draft.rt !== r.allows_round_trip) patch.rt = draft.rt;
      if (draft.toggleActive && draft.active !== r.is_active) patch.active = draft.active;
      if (
        !valid(l.d) ||
        !Number.isInteger(l.p) ||
        l.p < r.included_passengers ||
        !Number.isInteger(l.m) ||
        l.m < +r.included_bags + +r.included_large_bags
      )
        return error('Sprawdź ceny i limity. Limit nie może być niższy niż liczba w cenie.');
      if (Object.keys(patch).length) rows.push({ ...l.ref, ...patch });
    }
    if (draft.rt && draft.toggleReturn && !draft.active) return error('Najpierw aktywuj oba kierunki.');
    review({ op: 'update', rows });
  }
  function review(payload) {
    if (!payload.rows.length) return error('Brak zmian do zapisania.');
    let del = payload.op === 'delete',
      changes = [];
    for (let x of payload.rows) {
      const r = api.state.routeById[x.id];
      if (!r || r.updated_at !== x.version) return error('Dane się zmieniły. Odśwież widok.');
      let s = '<h4>' + label(r) + '</h4>';
      if (del) s += '<p>Usunięcie kierunku i reguł · ' + x.rules.length + '</p>';
      if (x.price != null)
        s +=
          row('Dzień', money(r.day_price) + ' → ' + money(x.price)) +
          row('Noc', money(r.night_price) + ' → ' + money(fee(x.price,'night',rate(r,'night')))) +
          row('Osoba / podręczny / duży', ['person','small','large'].map(k=>money(fee(x.price,k,rate(r,k)))).join(' / ')) +
          '<p>Liczba aktualizowanych reguł · ' +
          x.rules.length +
          '</p>';
      if ('rt' in x) s += row('Powrót', x.rt ? 'Włącz' : 'Wyłącz');
      if ('active' in x) s += row('Sprzedaż', x.active ? 'Włącz' : 'Wstrzymaj');
      if (x.p || x.m)
        s += row('Limit osób / bagaży', (x.p || r.max_passengers) + ' / ' + (x.m || r.max_bags));
      changes.push('<div class="td-part">' + s + '</div>');
    }
    prepared = payload;
    pop(
      del ? 'Usunąć wybrane kierunki?' : 'Sprawdź zmiany',
      '<p>Liczba kierunków · ' +
        changes.length +
        '</p><div class="td-scroll">' +
        changes.join('') +
        '</div>' +
        (del
          ? '<p class="td-warn">Usunięcie jest trwałe. Kierunki z rezerwacjami można tylko wstrzymać.</p>'
          : '') +
        btn('confirm', del ? 'Usuń trwale' : 'Zapisz zmiany', del ? 'td-danger' : 'td-primary'),
    );
  }
  async function persist() {
    if (saving || !prepared) return;
    const req = prepared;
    saving = true;
    const inverse =
      req.op === 'update'
        ? req.rows.map((x) => {
            const r = api.state.routeById[x.id],
              old = { id: x.id };
            for (let [k, v] of Object.entries({
              price: 'day_price',
              rt: 'allows_round_trip',
              active: 'is_active',
              p: 'max_passengers',
              m: 'max_bags',
            }))
              if (k in x) old[k] = r[v];
            return old;
          })
        : null;
    modal.querySelectorAll('button').forEach((b) => (b.disabled = true));
    try {
      const result = await api.persist(req);
      prepared = null;
      dirty = false;
      modal.close();
      undo = null;
      const names =
        req.op === 'create'
          ? N(req.a) + ' ↔ ' + N(req.b)
          : req.rows.map((x) => label(api.state.routeById[x.id])).join(', ');
      history.unshift(
        new Date().toLocaleTimeString('pl-PL') +
          ' · ' +
          { update: 'Edycja', create: 'Dodano', percent: 'Dopłaty %', delete: 'Usunięto' }[req.op] +
          ' · ' +
          names,
      );
      if (req.op === 'create') {
        selected = gid({ origin_location_id: req.a, destination_location_id: req.b });
        by('btnTransportAdminV2ClearFilters').click();
      }
      await api.reload();
      const synced = result?.ids?.every((id) =>
        req.op === 'delete'
          ? !api.state.routeById[id]
          : Date.parse(api.state.routeById[id]?.updated_at) === Date.parse(result.version),
      );
      if (synced && inverse)
        undo = {
          op: 'update',
          rows: inverse.map((old) => ({ ...snapshot(api.state.routeById[old.id]), ...old })),
        };
      notify(
        synced ? 'Zapisano zmiany' : 'Zapisano. Odśwież dane, aby sprawdzić wynik.',
        synced ? 'success' : 'info',
      );
    } catch (e) {
      if (!prepared) {
        notify('Zapisano. Odśwież widok.', 'info');
      } else
        error(
          e.code === '23505'
            ? 'Ta trasa już istnieje. Odśwież listę.'
            : e.message || 'Nie udało się potwierdzić zapisu. Odśwież listę.',
        );
    } finally {
      saving = false;
      modal.querySelectorAll('button').forEach((b) => (b.disabled = false));
      if (!dirty) {
        choose(groups.find((g) => gid(g[0]) === selected) || groups[0]);
        drawList();
      }
    }
  }
  function create(a = '') {
    let active = api.state.locations.filter((l) => l.is_active),
      options =
        '<option value="">Wybierz…</option>' +
        active.map((l) => '<option value="' + esc(l.id) + '">' + N(l.id) + '</option>').join('');
    pop(
      'Dodaj połączenie',
      two(
        '<label>Start<select id="td-a">' + options + '</select></label>',
        '<label>Cel<select id="td-b">' + options + '</select></label>',
      ) +
        btn('locations', '＋ Dodaj lokalizację') +
        '<p id="td-route"></p>' +
        two(field('Dzień (€)', 'cost', ''), '<div class="td-night">Noc<strong id="td-nc">—</strong></div>') +
        two(field('Maks. osób', 'cap', 8), field('Maks. bagaży', 'bags', 8)) +
        '<label class="td-check"><input id="td-ret" type="checkbox" checked> Pozwól kupić powrót</label><label class="td-check"><input id="td-open" type="checkbox"> Od razu włącz sprzedaż</label><p>Oba kierunki · 4 osoby, 4 podręczne i 2 duże w cenie. Dopłaty 25%, 15%, 20%. Noc +25%. Zaliczka 20%. Foteliki i postój bez dopłaty. Pozostałe opcje w kreatorze.</p>' +
        two(btn('wizard', 'Kreator zaawansowany'), btn('checkCreate', 'Sprawdź parę', 'td-primary')),
    );
    $('a').value = a;
    checkNew();
  }
  function checkNew(reviewing = false) {
    const a = $('a').value,
      b = $('b').value,
      d = +$('cost').value,
      p = +$('cap').value,
      m = +$('bags').value,
      rt = $('ret').checked,
      active = $('open').checked;
    const r = { origin_location_id: a, destination_location_id: b };
    $('nc').textContent = d ? money(d * 1.25) : '—';
    $('route').textContent =
      a && b
        ? dist(r) + (path(r) ? '' : ' · Trasa dostępna z listy. Mapa wymaga przygotowania przebiegu drogi.')
        : '';
    let issue =
      !a || !b
        ? 'Wybierz oba punkty.'
        : a === b || (geo(code(a)) && geo(code(a)) === geo(code(b)))
          ? 'Wybierz różne punkty.'
          : api.state.routes.some((x) => gid(x) === gid(r))
            ? 'Istnieje już co najmniej jeden kierunek. Użyj edytora lub kreatora.'
            : !valid(d) || !Number.isInteger(p) || p < 4 || !Number.isInteger(m) || m < 6
              ? 'Podaj cenę i limity co najmniej 4 osób i 6 bagaży.'
              : '';
    $('error').textContent = reviewing || (a && b && issue && !issue.startsWith('Podaj')) ? issue : '';
    if (!reviewing || issue) return;
    prepared = { op: 'create', a, b, price: d, p, m, rt, active };
    pop(
      'Utworzyć dwa kierunki?',
      '<h4>' +
        N(a) +
        ' ↔ ' +
        N(b) +
        '</h4>' +
        row('Dzień / noc', money(d) + ' / ' + money(d * 1.25)) +
        row('Maks. osób / bagaży', p + ' / ' + m) +
        row('Powrót', rt ? 'Tak' : 'Nie') +
        row('Sprzedaż', active ? 'Aktywna' : 'Wstrzymana') +
        btn('confirm', 'Utwórz oba kierunki', 'td-primary'),
    );
  }
  let bulkRows;
  function bulk() {
    bulkRows = groups.map((g) => g.map((r) => ({ ...snapshot(r), route: r })));
    pop(
      'Edycja grupowa',
      btn('percent:bulk','%  Ustaw dopłaty dla zaznaczonych tras','td-pill') +
      '<p>Filtry określają listę par. Wybór obejmuje również przeciwny kierunek.</p><label class="td-check"><input type="checkbox" id="td-all"> Zaznacz wszystkie widoczne pary</label><div class="td-scroll">' +
        groups
          .map(
            (g, i) =>
              '<label class="td-check"><input type="checkbox" data-pair="' +
              i +
              '">' +
              pairLabel(g) +
              '</label>',
          )
          .join('') +
        '</div>' +
        two(
          '<label>Operacja<select id="td-op"><option value="price">Wspólna cena</option><option value="yes">Włącz powroty</option><option value="no">Wyłącz powroty</option><option value="pause">Wstrzymaj</option><option value="resume">Aktywuj</option></select></label>',
          field('Cena dzienna (€)', 'bulkprice', ''),
        ) +
        two(btn('global', 'Ustawienia grupowe'), btn('checkBulk', 'Sprawdź zakres', 'td-primary')),
    );
  }
  function checkBulk() {
    let op = $('op').value,
      d = +$('bulkprice').value,
      rows = [];
    for (let el of modal.querySelectorAll('[data-pair]:checked')) {
      let legs = bulkRows[+el.dataset.pair];
      if (op === 'yes' && (legs.length !== 2 || legs.some((x) => !x.route.is_active)))
        return error('Powrót wymaga dwóch aktywnych kierunków.');
      for (const { route: r, ...ref } of legs) {
        if (op === 'price' && (!valid(d) || !standard(r, rules(r))))
          return error('Podaj dodatnią cenę i wybierz tylko standardowe trasy EUR.');
        rows.push({
          ...ref,
          ...(op === 'price'
            ? { price: d }
            : op === 'yes' || op === 'no'
              ? { rt: op === 'yes' }
              : { active: op === 'resume' }),
        });
      }
    }
    review({ op: 'update', rows });
  }
  function test() {
    let legs = draft.legs;
    pop(
      'Test wyceny',
      '<p>Uwzględnia bieżącą edycję, bez kuponów. Te same dodatki w każdą stronę.</p>' +
        two(
          '<label>Start<select id="td-from">' +
            legs
              .map((l, i) => '<option value="' + i + '">' + N(l.r.origin_location_id) + '</option>')
              .join('') +
            '</select></label>',
          '<label>Przejazd<select id="td-trip"><option value="1">W jedną stronę</option>' +
            (legs.length === 2 && draft.rt ? '<option value="2" selected>Z powrotem</option>' : '') +
            '</select></label>',
        ) +
        two(field('Wyjazd', 'out', '12:00', 'time'), field('Powrót', 'back', '22:00', 'time')) +
        two(field('Osoby', 'pax', 4), field('Podręczne', 'sm', 4)) +
        two(field('Duże bagaże', 'lg', 2), field('Postój (min)', 'delay', 0)) +
        two(field('Foteliki', 'seats', 0), field('Podstawki', 'boost', 0)) +
        '<div id="td-bill"></div>',
    );
    quote();
  }
  function quote() {
    const vals = ['pax', 'sm', 'lg', 'delay', 'seats', 'boost'].map((k) => +$(k).value),
      [passengers, bags, oversizeBags, waitingMinutes, childSeats, boosterSeats] = vals;
    const f = +$('from').value,
      n = +$('trip').value;
    let sum = 0,
      deposit = 0,
      html = '',
      currency;
    const fail = (t) => ($('bill').textContent = t);
    $('back').disabled = n === 1;
    if (!passengers || !vals.every((x) => Number.isInteger(x) && x >= 0))
      return fail('Sprawdź liczbę osób i dodatków.');
    for (let i = 0; i < n; i++) {
      let { r, rs, d, p, m } = draft.legs[i ? 1 - f : f],
        travelTime = $(i ? 'back' : 'out').value;
      if (!travelTime || !valid(d) || !Number.isInteger(p) || !Number.isInteger(m))
        return fail('Sprawdź cenę, limity i czas.');
      if (currency && currency !== r.currency) return fail('Różne waluty. Sprawdź każdy kierunek osobno.');
      currency = r.currency;
      if (
        !rs.length ||
        rs.some((t) => t.valid_from || t.valid_to || !t.is_active) ||
        rs.some((t) =>
          [
            'child_seat_fee',
            'booster_seat_fee',
            'waiting_fee_per_hour',
            'waiting_fee_per_minute',
            'waiting_included_minutes',
            'deposit_mode',
            'deposit_enabled',
            'deposit_value',
            'deposit_base_floor',
            'extra_passenger_fee',
            'extra_bag_fee',
            'oversize_bag_fee',
            'night_start',
            'night_end',
          ].some((k) => t[k] !== rs[0][k]),
        )
      )
        return fail('Wybierz konkretną regułę w zakładce Kalkulator.');
      let rule = { ...rs[0] },
        route = { ...r, max_passengers: p, max_bags: m };
      if (d !== +r.day_price) {
        Object.assign(route, { day_price:d,night_price:fee(d,'night',rate(r,'night')) });
        for(const [k,[,col]] of Object.entries(feeKeys)) if(k!=='night' && rate(r,k)!=null) rule[col]=fee(d,k,rate(r,k));
        if(rate(r,'wait')!=null)rule.waiting_fee_per_minute=round(rule.waiting_fee_per_hour/60);
      }
      let q = api.quote(route, rule, {
        tripType: 'one_way',
        rateMode: 'auto',
        travelTime,
        passengers,
        bags,
        oversizeBags,
        waitingMinutes,
        childSeats,
        boosterSeats,
      });
      if (q.warnings.length) return fail(q.warnings.join(' '));
      html +=
        row(label(r), money(q.total, currency)) +
        '<p>Baza ' +
        money(q.baseFare, currency) +
        ' · dodatki ' +
        money(q.extrasTotal, currency) +
        '</p>';
      sum += q.total;
      deposit += q.depositAmount;
    }
    $('bill').innerHTML =
      html +
      row('Razem', money(sum, currency)) +
      row('Zaliczka', money(deposit, currency)) +
      row('U kierowcy', money(sum - deposit, currency));
  }
  function run(action, target) {
    let [a, index] = action.split(':'),
      i = +index || 0;
    if (saving || !api) return;
    if(a==='percent') return percentages(index);
    if(a==='pctCheck') return checkPct();
    if(a==='pctBack'){prepared=null;$('rates').hidden=false;$('rateReview').hidden=true;return refreshPct()}
    if(a==='pctAll'||a==='pctPair'||a==='pctClear'){
      pctPick=new Set(a==='pctAll'?pctRows.map(x=>x.r.id):a==='pctPair'?draft?.legs.map(l=>l.r.id):[]);
      return refreshPct();
    }
    if(a==='pctDefault'){
      for(const [k,v] of Object.entries(feeKeys)) if(v[2]!=null)$('pct-'+k).value=v[2];
      return refreshPct();
    }
    if (a === 'close') {
      modal.close();
      return;
    }
    if (a === 'confirm') return persist();
    if (a === 'jump') {
      by('transportAdminV2RoutesSearch').focus();
      return;
    }
    if (a === 'world' || a === 'zoom') return fit(a === 'zoom');
    if (a === 'history')
      return pop(
        'Historia tej sesji',
        '<p>Operacje zapisane w tym edytorze od otwarcia panelu. Cofnąć można ostatnią zmianę ustawień lub ceny.</p>' +
          (undo ? btn('undo', 'Sprawdź cofnięcie zmiany') : '') +
          history.map((x) => '<p>' + x + '</p>').join(''),
      );
    if (a === 'undo' && undo && !dirty) return review(undo);
    if (a === 'undo') return error('Najpierw zapisz lub odrzuć bieżącą edycję.');
    if (
      [
        'bulk',
        'create',
        'pick',
        'locations',
        'global',
        'wizard',
        'delete',
        'edit',
        'pricing',
        'bookings',
        'quote',
      ].includes(a)
    ) {
      if (dirty && a === 'delete') return error('Odrzuć lub zapisz bieżące zmiany przed usunięciem.');
      const targetLeg = draft?.legs[i]?.r.id;
      if (!guard()) return;
      modal.close();
      if (dirty) choose(groups.find((g) => gid(g[0]) === selected) || groups[0]);
      if (a === 'bulk') return bulk();
      if (a === 'create') return create(index || '');
      if (a === 'pick') {
        choose(groups[i]);
        drawList();
        if (view.clientWidth < 901) $('editor').scrollIntoView({ block: 'start' });
        return;
      }
      if (a === 'locations' || a === 'global')
        return api.activate(a === 'global' ? 'globalSettings' : 'locations');
      if (a === 'wizard') return by('btnTransportAdminV2AddRoute').click();
      if (!draft) return;
      if (a === 'delete') return review({ op: 'delete', rows: draft.legs.map((l) => l.ref) });
      if (targetLeg) return api.action(a, targetLeg, target);
    }
    if (a === 'checkBulk') return checkBulk();
    if (a === 'checkCreate') return checkNew(true);
    if (!draft) return;
    if (a === 'test') return test();
    if (a === 'review') return plan();
    if (a === 'discard') return choose(groups.find((g) => gid(g[0]) === selected) || groups[0]);
    if (a === 'link') {
      draft.link = !draft.link;
      if (draft.link) draft.legs[1].d = draft.legs[0].d;
    } else if (a === 'return') {
      draft.rt = !draft.rt;
      draft.toggleReturn = true;
    } else if (a === 'active') {
      draft.active = !draft.active;
      draft.toggleActive = true;
    } else return;
    dirty = true;
    edit();
  }
  view.addEventListener('click', (e) => {
    let b = e.target.closest('[data-td]');
    if (b) {
      e.preventDefault();
      run(b.dataset.td, b);
    }
  });
  $('editor').addEventListener('input', (e) => {
    let m = e.target.id.match(/^td-(price|p|m)([01])$/);
    if (!m || !draft) return;
    let v = +e.target.value,
      l = draft.legs[+m[2]];
    if (m[1] === 'price') {
      l.d = v;
      if (draft.link) draft.legs[1].d = v;
    } else l[m[1]] = v;
    status();
    calc();
  });
  modal.addEventListener('cancel', (e) => {
    if (saving) e.preventDefault();
  });
  modal.addEventListener('input', (e) => {
    if ($('rates')){
      if(e.target.hasAttribute('data-leg')) {
        const id=pctRows[+e.target.dataset.leg].r.id;
        e.target.checked?pctPick.add(id):pctPick.delete(id);
      }
      return refreshPct();
    }
    if ($('bill')) quote();
    if ($('cost')) checkNew();
    if (e.target === $('all'))
      modal.querySelectorAll('[data-pair]').forEach((x) => (x.checked = e.target.checked));
    if ($('op')) $('bulkprice').disabled = $('op').value !== 'price';
  });
  window.addEventListener('beforeunload', (e) => {
    if (dirty || saving) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
  function decode(line, lat = 0, lng = 0) {
    let i = 0;
    const delta = () => {
      let n = 0,
        shift = 0,
        c;
      do {
        c = line.charCodeAt(i++) - 63;
        n |= (c & 31) << shift;
        shift += 5;
      } while (c >= 32);
      return (n >>> 1) ^ -(n & 1);
    };
    const points = [];
    while (i < line.length) {
      lat += delta();
      lng += delta();
      points.push([lat / 1e5, lng / 1e5]);
    }
    return points;
  }
  function createMap(network, base) {
    const mapNode = $('map');
    const map = L.map(mapNode, {
      zoomAnimation: false,
      fadeAnimation: false,
      zoomControl: false,
      zoomSnap: 0.1,
      minZoom: 6.5,
      maxZoom: 12.5,
      maxBounds: [
        [33.4, 30.5],
        [36.9, 36],
      ],
      attributionControl: false,
      scrollWheelZoom: false,
      preferCanvas: true,
    }).setView([35, 33.4], 9);
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control
      .attribution({ prefix: false, position: 'bottomleft' })
      .addAttribution(
        '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> · OSRM · Leaflet',
      )
      .addTo(map);
    const canvas = L.DomUtil.create('canvas', 'leaflet-zoom-hide', map.getPanes().tilePane),
      ctx = canvas.getContext('2d');
    const palette = {
      land: '#344e60',
      scrub: '#335663',
      forest: '#26505a',
      residential: '#415e70',
      water: '#122942',
      reservoir: '#122942',
      tertiary: '#526c7c',
      secondary: '#526c7c',
      primary: '#526c7c',
      trunk: '#587388',
      motorway: '#6a8596',
    };
    const layers = Object.entries(palette).map(([k, color]) => [
      k,
      color,
      (base.layers[k] || []).map((line) => {
        const p = new Path2D();
        for (const pair of decode(line, 3400000, 3200000)) {
          const pt = map.project(pair, 12);
          p.lineTo(pt.x, pt.y);
        }
        return p;
      }),
    ]);
    function terrain() {
      const sz = map.getSize(),
        d = Math.min(devicePixelRatio || 1, 2),
        z = map.getZoom(),
        scale = 2 ** (z - 12);
      const origin = map.containerPointToLayerPoint([0, 0]),
        p = map.getPixelOrigin().add(origin);
      canvas.width = sz.x * d;
      canvas.height = sz.y * d;
      canvas.style.width = sz.x + 'px';
      canvas.style.height = sz.y + 'px';
      L.DomUtil.setPosition(canvas, origin);
      ctx.setTransform(scale * d, 0, 0, scale * d, -p.x * d, -p.y * d);
      ctx.lineJoin = 'round';
      for (const [k, color, paths] of layers) {
        const w = { motorway: 2.4, trunk: 1.75, primary: 1.4, secondary: 0.9, tertiary: 0.7 }[k];
        if (k === 'tertiary' && z < 10) continue;
        ctx.fillStyle = color;
        ctx.strokeStyle = color;
        ctx.lineWidth = ((w || 2) * Math.max(0.7, 1 + 0.21 * (z - 9))) / scale;
        if (k === 'land') {
          ctx.strokeStyle = '#476878';
          ctx.lineWidth = 7 / scale;
          for (const path of paths) ctx.stroke(path);
        }
        for (const path of paths) w ? ctx.stroke(path) : ctx.fill(path);
      }
      if (z < 10.5) return;
      const used = [];
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.font = 'bold 11px sans-serif';
      ctx.lineWidth = 3;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#637976';
      ctx.strokeStyle = '#ffffffdd';
      for (const [name, y, x, type] of base.towns) {
        if ((type === 'suburb' && z < 12) || (type === 'village' && z < 9.8)) continue;
        const { x: u, y: v } = map.latLngToContainerPoint([y, x]);
        if (u < 25 || v < 48 || u > sz.x - 25 || v > sz.y - 12) continue;
        if (
          Object.values(network.points).some((l) => map.latLngToContainerPoint(l).distanceTo([u, v]) < 74) ||
          used.some(([i, j]) => Math.abs(u - i) < 102 && Math.abs(v - j) < 40)
        )
          continue;
        ctx.strokeText(name, u, v);
        ctx.fillText(name, u, v);
        used.push([u, v]);
      }
    }
    map.on('moveend resize', terrain);
    map.on('viewreset', terrain);
    terrain();
    return map;
  }
  async function initMap() {
    try {
      let [net, base] = await Promise.all(
        ['roads', 'cyprus'].map((k) => fetch('/assets/transfer-v2/' + k + '.json').then((r) => r.json())),
      );
      network = net;
      map = createMap(network, base);
      marks = L.layerGroup().addTo(map);
      new ResizeObserver(() => {
        if ($('map').clientWidth) {
          map.invalidateSize();
          fit(z);
        }
      }).observe($('map'));
      fit(false);
    } catch (e) {
      $('km').textContent = 'Mapa niedostępna. Wybierz trasę z listy.';
    }
  }
  function fit(v) {
    if (!map || !marks || !$('map').clientWidth) return;
    const r = draft?.legs[0].r,
      d = r && path(r),
      small = $('map').clientWidth < 510;
    z = !!(v && d);
    marks.clearLayers();
    $('km').textContent = dist(r);
    if ($('distance')) $('distance').textContent = dist(r);
    view.querySelector('[data-td="zoom"]').disabled = !d;
    view
      .querySelectorAll('.td-tools button')
      .forEach((b) => b.classList.toggle('td-on', b.dataset.td === (z ? 'zoom' : 'world')));
    const line = d && decode(d[2]);
    map.fitBounds(
      z
        ? line
        : small
          ? [
              [34.55, 32.33],
              [35.42, 34.13],
            ]
          : [
              [34.5, 32.18],
              [35.65, 34.48],
            ],
      {
        paddingTopLeft: z ? [65, 72] : [26, 45],
        paddingBottomRight: z ? [65, 75] : [26, 39],
        animate: false,
        maxZoom: 11,
      },
    );
    if (!z && r)
      groups.forEach((g, i) => {
        const t = g.find((x) => x.origin_location_id === r.origin_location_id && x.is_active),
          p = t && path(t);
        if (p)
          L.polyline(decode(p[2]), { color: '#98cbd4', opacity: 0.48, weight: 1.6, dashArray: '4 5' })
            .addTo(marks)
            .on('click', () => run('pick:' + i));
      });
    if (line)
      for (let [color, weight] of [
        ['#092738', 9],
        ['#54ffdb', 5],
      ])
        L.polyline(line, { color, weight, opacity: 1, interactive: false }).addTo(marks);
    const drawn = new Set();
    for (let l of api.state.locations) {
      let k = geo(code(l.id)),
        point = network.points[k];
      if (!Array.isArray(point) || drawn.has(k)) continue;
      drawn.add(k);
      let on = r && [geo(code(r.origin_location_id)), geo(code(r.destination_location_id))].includes(k);
      function menu() {
        const entries = groups
          .map((g, i) =>
            g.some((t) => geo(code(t.origin_location_id)) === k || geo(code(t.destination_location_id)) === k)
              ? btn('pick:' + i, pairLabel(g) + ' · ' + money(g[0].day_price, g[0].currency))
              : '',
          )
          .join('');
        pop(
          k === 'iskele' ? 'İskele' : N(l.id),
          btn('create:' + l.id, '＋ Dodaj połączenie', 'td-primary') +
            '<div class="td-options">' +
            entries +
            '</div>',
        );
      }
      L.circleMarker(point, {
        radius: on ? 7 : 4,
        fillColor: on ? '#56ffdc' : '#cfe8f4',
        weight: on ? 3 : 1.5,
        color: '#11273a',
        fillOpacity: 1,
      })
        .on('click', menu)
        .addTo(marks);
      if (!on && (z || (small && ['protaras', 'lefkara', 'larnaca', 'paphos_airport'].includes(k)))) continue;
      let [dx, dy] = {
        larnaca: [-36, -26],
        larnaca_airport: [6, 27],
        paphos: [6, -24],
        paphos_airport: [17, 25],
        protaras: [-8, -24],
        ayia_napa: [-4, 27],
        lefkara: [-41, -19],
        limassol: [0, 26],
      }[k] || [0, -24];
      let text =
        k === 'larnaca_airport'
          ? 'LCA'
          : k === 'paphos_airport'
            ? 'PFO'
            : k === 'iskele'
              ? 'İskele'
              : N(l.id);
      L.marker(point, {
        icon: L.divIcon({
          className: 'td-marker',
          iconSize: [94, 24],
          iconAnchor: [47 - dx, 12 - dy],
          html: '<span class="td-pin ' + (on ? 'td-selected' : '') + '">' + text + '</span>',
        }),
        zIndexOffset: on ? 500 : 0,
      })
        .on('click', menu)
        .addTo(marks);
    }
  }
  globalThis.CETransportDesk = Object.freeze({ render, openRates: percentages });
})();
