import { plannerFares } from "./transport-booking.js?v=ride-day1";
import { cityCode } from "./plan-services.js?v=journey3";

const style = `
#tripPanel #planCatalog .ridePlan input[type=text]{max-width:none!important}
#planCatalog .ridePlan .rpList{max-height:180px;overflow:auto;display:grid;gap:4px;padding:5px;border:1px solid #d5e5e3;border-radius:14px}
#planCatalog .ridePlan .rpList button{text-align:start;background:white}
#planCatalog .ridePlan .rpList button:is(:hover,:focus){background:#e5f6f2}

#planCatalog .ridePlan{display:grid;gap:14px;color:#153542;font-size:14px;min-width:0}
.ridePlan *{box-sizing:border-box}
.ridePlan .rpMap{height:clamp(160px,24vh,240px);border-radius:18px;background:#ccebee;isolation:isolate;z-index:0}
.ridePlan .rpPin{border:3px solid white;color:white;text-align:center;border-radius:50%;font:bold 14px/26px system-ui;box-shadow:0 2px 6px #00263755}
.ridePlan .rpGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.ridePlan .rpWay{grid-template-columns:minmax(0,1fr) 40px minmax(0,1fr);align-items:end}
#planCatalog .ridePlan label{display:grid;gap:5px;font-weight:650;font-size:13px;color:#294858;min-width:0;margin:0}
#planCatalog .ridePlan :is(input,select,button){min-width:0;width:100%;height:44px;background:white;color:#113845;border:1px solid #c9dcd9;border-radius:12px;padding:0 10px;font:600 15px system-ui;margin:0;cursor:pointer}
#planCatalog .ridePlan :is(input,select,button):focus-visible{outline:2px solid #008474}
#planCatalog .ridePlan button{background:#e5f6f2;color:#00665b;border:0}
#planCatalog .ridePlan button:is([aria-pressed=true],.rpAdd){background:#00776b;color:white}
#planCatalog .ridePlan button:disabled{opacity:.55;cursor:default}
.ridePlan .rpFoot{display:grid;grid-template-columns:1fr 1fr;align-items:center;padding:12px;gap:10px;background:#eff9f7;border-radius:16px}
.ridePlan .rpFoot strong{display:block;color:#00685d;font-size:22px}
.ridePlan .rpRoute{margin-top:-6px;text-align:center;font-weight:600;color:#42606c}
.ridePlan [hidden]{display:none!important}
#planCatalog .ridePlan .rpNum{display:flex;align-items:center;border:1px solid #d5e5e3;border-radius:13px;padding:6px;gap:2px}
#planCatalog .rpNum button{width:34px;height:34px;border-radius:10px;font-size:18px;flex-shrink:0}
#planCatalog .rpNum input{border:0;height:32px;text-align:center;appearance:textfield;padding:0}
.ridePlan input::-webkit-inner-spin-button{appearance:none}
@media(max-width:600px){
#planCatalog .ridePlan :is(input,select){font-size:16px}
.ridePlan .rpWay{grid-template-columns:minmax(0,1fr) 40px}
.ridePlan .rpWay label:last-child{grid-row:2}
.ridePlan .rpWay button{grid-area:1/2/3/3;align-self:center;transform:rotate(90deg)}
.ridePlan .rpFoot{grid-template-columns:1fr}
}`;
export async function mount(
  root,
  { tr, esc, days, selected, people, city, lang, money, save, initial },
) {
  const roads = fetch("/assets/transfer-v2/roads.json")
    .then((r) => r.json())
    .catch(() => null);
  const api = await plannerFares();
  if (!root.isConnected) return;
  const name = (p) =>
    (lang === "he" && p.name_he) || (lang === "pl" && p.name_local) || p.name;
  const loc = api.locations,
    get = (id) => loc.find((p) => p.id === id);
  const options = days
    .map(
      (d) =>
        `<option value="${esc(d.id)}">${tr("Dzień", "Day", "יום")} ${d.day_index} · ${esc(d.date)}</option>`,
    )
    .join("");
  const fields = [
    ["passengers", tr("Pasażerowie", "Passengers", "נוסעים"), people],
    [
      "bags",
      tr("Bagaż podręczny", "Small bags", "תיקי יד"),
      Math.min(people, 2),
    ],
    ["oversizeBags", tr("Duże walizki", "Large bags", "מזוודות גדולות"), 0],
    ["childSeats", tr("Foteliki", "Child seats", "מושבי ילדים"), 0],
    ["boosterSeats", tr("Podstawki", "Boosters", "בוסטרים"), 0],
    [
      "waitingMinutes",
      tr("Oczekiwanie (min)", "Waiting (min)", "המתנה בדקות"),
      0,
    ],
  ];
  const pickup = tr("Skąd", "From", "מוצא"),
    drop = tr("Dokąd", "To", "יעד"),
    swap = tr("Zamień kierunek", "Swap locations", "החלפת כיוון");
  const day = tr("Dzień przejazdu", "Travel day", "יום נסיעה"),
    back = tr("Dzień powrotu", "Return day", "יום חזרה"),
    time = tr("Godzina", "Pickup time", "שעת איסוף");
  const dateRow = (key, label) =>
    `<label>${label}<select id="rp${key}">${options}</select></label><label>${time}<input id="rp${key}Time" type="time" value="12:00" required></label>`;
  root.innerHTML = `<style>${initial?style.replaceAll('#planCatalog','.inlineEdit'):style}</style>
    <div class="rpMap" dir="ltr"></div><div class="rpRoute" hidden></div>
    <div class="rpGrid"><button type="button" id="rpOne" aria-pressed="true">${tr("W jedną stronę", "One way", "כיוון אחד")}</button><button type="button" id="rpTwo" aria-pressed="false">${tr("Tam i z powrotem", "Round trip", "הלוך וחזור")}</button></div>
    <div class="rpGrid rpWay"><label>${pickup}<input type="text" role="combobox" aria-controls="rpList" aria-expanded="false" autocomplete="off" id="rpFrom" placeholder="${pickup}"></label>
    <button type="button" id="rpSwap" aria-label="${swap}">⇄</button>
    <label>${drop}<input type="text" role="combobox" aria-controls="rpList" aria-expanded="false" autocomplete="off" id="rpTo" placeholder="${drop}"></label></div>
    <div class="rpList" id="rpList" role="listbox" hidden></div>
    <div class="rpGrid">${dateRow("Day", day)}</div>
    <div class="rpGrid" hidden id="rpReturn">${dateRow("Back", back)}</div>
    <div class="rpGrid">${fields.map(([id, label, value]) => `<div style="font-size:13px;font-weight:650">${label}<span class="rpNum" style="margin-top:5px"><button type="button" aria-label="− ${label}">−</button><input id="rp${id}" type="number" inputmode="numeric" min="${id === "passengers" ? 1 : 0}" max="99999" required value="${value}" aria-label="${label}"><button type="button" aria-label="+ ${label}">+</button></span></div>`).join("")}</div>
    <div class="rpFoot"><div aria-live="polite"><span id="rpInfo"></span><strong id="rpPrice"></strong></div><button type="button" class="rpAdd" disabled>${tr("Dodaj do planu", "Add to plan", "הוספה לתוכנית")}</button></div>`;
  const $ = (q) => root.querySelector(q),
    field = (k) => $("#rp" + k);
  field("Day").value = selected || days[0]?.id;
  field("Back").value = days.at(-1)?.id;
  const base = loc.find(p=>cityCode(p.code)===cityCode(city));
  const usable=(a,b)=>a&&b&&a.id!==b.id&&api.find(a.id,b.id);
  const origins=loc.filter(a=>loc.some(b=>usable(a,b)));
  const start=origins.find(a=>a.code.endsWith('_airport')&&usable(a,base))||origins.find(a=>usable(a,base))||origins[0];
  field("From").value=start?name(start):'';
  field("To").value=usable(start,base)?name(base):'';
  if(initial){
    const a=origins.find(x=>loc.some(y=>usable(x,y)?.id===initial.ref_id));
    const b=a&&loc.find(y=>usable(a,y)?.id===initial.ref_id);
    field('From').value=a?name(a):'';
    field('To').value=b?name(b):'';
    field('DayTime').value=initial.data.travelTime;
    for(const [key] of fields)field(key).value=initial.data.extras?.[key]??0;
    field('One').parentElement.hidden=true;
    $('.rpAdd').textContent=tr('Zapisz','Save','שמירה');
  }
  let round = false,
    busy = false,
    draw = () => {};
  function location(k) {
    const value = field(k).value.trim().toLowerCase();
    return loc.find((p) =>
      [
        name(p),
        p.name,
        p.name_local,
        p.name_he,
        p.code,
        { larnaca_airport: "LCA", paphos_airport: "PFO" }[p.code],
      ].some((s) => s && s.toLowerCase() === value),
    );
  }
  function update() {
    const a = location("From"),
      b = location("To"),
      r = api.find(a?.id, b?.id);
    field('To').disabled=!origins.includes(a);
    field('Swap').disabled=!usable(b,a)||!r;
    const canReturn=!!(r&&api.allowsReturn(r)&&usable(b,a));
    field('Two').disabled=!canReturn;
    if(round&&!canReturn){
      round=false;field('Return').hidden=true;
      field('One').setAttribute('aria-pressed','true');field('Two').setAttribute('aria-pressed','false');
    }
    draw(a, r ? b : null);
    const info = field("Info"),
      price = field("Price"),
      add = $(".rpAdd");
    add.disabled = true;
    price.textContent = "";
    info.textContent = tr(
      "Wybierz trasę z listy",
      "Select a route from the list",
      "בחרו מסלול מהרשימה",
    );
    if (!a || !b) return;
    const rev = round && api.find(b.id, a.id);
    if (!r || (round && (!rev || !api.allowsReturn(r)))) {
      info.textContent = tr(
        "Przejazd niedostępny w tym kierunku",
        "Unavailable in this direction",
        "הנסיעה אינה זמינה בכיוון הזה",
      );
      return;
    }
    info.textContent = tr(
      "Sprawdź dzień, godzinę i liczbę osób",
      "Check day, time and passengers",
      "בדקו יום, שעה ומספר נוסעים",
    );
    if (fields.some(([k]) => !field(k).validity.valid)) return;
    const extras = Object.fromEntries(
      fields.map(([k]) => [k, +field(k).value]),
    );
    const legs = [];
    for (const [key, route] of round
      ? [
          ["Day", r],
          ["Back", rev],
        ]
      : [["Day", r]]) {
      const d = days.find((x) => x.id === field(key).value),
        travelTime = field(key + "Time").value;
      if (!d?.date || !travelTime) return;
      if (
        legs.length &&
        d.date + travelTime <= legs[0].date + legs[0].travelTime
      ) {
        info.textContent = tr(
          "Powrót musi być później",
          "Return must be later",
          "החזרה חייבת להיות מאוחרת יותר",
        );
        return;
      }
      const q = api.quote(route, d.date, { ...extras, travelTime });
      if (!q || !q.total || q.currency !== "EUR") {
        info.textContent = tr(
          "Sprawdź limit osób i bagażu lub wybierz inną trasę",
          "Check passenger and bag limits or choose another route",
          "בדקו את מגבלת הנוסעים והמטען",
        );
        return;
      }
      const title =
        name(get(route.origin_location_id)) +
        " → " +
        name(get(route.destination_location_id));
      legs.push({
        dayId: d.id,
        routeId: route.id,
        title,
        date: d.date,
        travelTime,
        extras,
        total: q.total,
      });
    }
    info.textContent = round
      ? legs.map((l) => money(l.total, "EUR")).join(" + ")
      : tr("Razem", "Total", "סך הכול");
    price.textContent = money(
      legs.reduce((s, l) => s + l.total, 0),
      "EUR",
    );
    add.disabled = busy;
    return legs;
  }
  root.querySelectorAll(".rpNum button").forEach(
    (button) =>
      (button.onclick = (e) => {
        e.preventDefault();
        const input = button.parentElement.querySelector("input");
        if (button.previousElementSibling) input.stepUp();
        else input.stepDown();
        update();
      }),
  );
  const list = field("List");
  function close() {
    list.hidden = true;
    for (const k of ["From", "To"])
      field(k).setAttribute("aria-expanded", "false");
  }
  for (const key of ["From", "To"]) {
    const input = field(key);
    function open(filter) {
      close();
      const a = location("From");
      list.replaceChildren();
      for (const p of loc) {
        if(key==='From'?!origins.includes(p):!usable(a,p))continue;
        if (
          filter &&
          ![name(p), p.name, p.name_local, p.code].some(
            (x) => x && x.toLowerCase().includes(filter.toLowerCase()),
          )
        )
          continue;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = name(p);
        btn.setAttribute("role", "option");
        btn.onclick = () => {
          input.value = name(p);
          if(key==='From'&&!usable(p,location('To')))field('To').value='';
          close();
          update();
        };
        list.append(btn);
      }
      list.hidden = !list.children.length;
      input.setAttribute("aria-expanded", String(!list.hidden));
    }
    input.onfocus = () => {
      input.select();
      open("");
    };
    input.onclick = () => {
      input.select();
      open("");
    };
    input.oninput = () => {
      if(key==='From')field('To').value='';
      open(input.value.trim());
    };
    input.onblur=()=>{
      const p=location(key);
      if(key==='From'?!origins.includes(p):!usable(location('From'),p))input.value='';
      else input.value=name(p);
      update();
    };
    input.onkeydown = (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        list.firstChild?.focus();
      }
      if (e.key === "Enter") {
        e.preventDefault();
        if (!list.hidden) list.firstChild?.click();
      }
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
      }
    };
  }
  root.addEventListener("focusout", (e) => {
    if (
      !list.contains(e.relatedTarget) &&
      e.relatedTarget !== field("From") &&
      e.relatedTarget !== field("To") &&
      e.relatedTarget
    )
      close();
  });
  root.addEventListener("click", (e) => {
    if (
      !list.contains(e.target) &&
      e.target !== field("From") &&
      e.target !== field("To")
    )
      close();
  });

  field("Swap").onclick = () => {
    const x = field("From"),
      y = field("To");
    [x.value, y.value] = [y.value, x.value];
    update();
  };
  for (const key of ["One", "Two"])
    field(key).onclick = () => {
      round = key === "Two";
      field("Return").hidden = !round;
      field("One").setAttribute("aria-pressed", String(!round));
      field("Two").setAttribute("aria-pressed", String(round));
      update();
    };
  root.oninput = root.onchange = update;
  $(".rpAdd").onclick = async () => {
    if (busy) return;
    const legs = update();
    if (!legs) return;
    busy = true;
    $(".rpAdd").disabled = true;
    try {
      await save(legs);
    } finally {
      busy = false;
      if (root.isConnected) update();
    }
  };
  update();
  const network = await roads;
  if (!root.isConnected) return;
  if (!network || !window.L) {
    $(".rpMap").hidden = true;
    return;
  }
  const map = L.map($(".rpMap"), {
    scrollWheelZoom: false,dragging:!initial,
    zoomSnap: 0.1,
    attributionControl: false,
  });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
  }).addTo(map);
  L.control
    .attribution({ prefix: false })
    .addAttribution('© <a href="https://osm.org/copyright">OpenStreetMap</a>')
    .addTo(map);
  const layer = L.layerGroup().addTo(map);
  const observer = new ResizeObserver(() => {
    map.invalidateSize();
    last = "";
    update();
  });
  let last = "";
  observer.observe($(".rpMap"));
  const cleanup = new MutationObserver(() => {
    if (!root.isConnected) {
      observer.disconnect();
      cleanup.disconnect();
      map.remove();
    }
  });
  cleanup.observe(root.getRootNode(), { childList: true, subtree: true });
  draw = (a, b) => {
    const code = (p) => (p?.code === "iskele_hotel" ? "iskele" : p?.code);
    const x = code(a),
      y = code(b),
      key = x + "-" + y;
    if (last === key) return;
    last = key;
    layer.clearLayers();
    const data = network.routes[key],
      line = data ? decode(data[2]) : [];
    $(".rpRoute").hidden = !data;
    if (data)
      $(".rpRoute").textContent =
        data[0] + " km · ≈ " + data[1] + " " + tr("min", "min", "דק׳");
    if (line.length)
      for (const [color, weight] of [
        ["white", 8],
        ["#00776b", 5],
      ])
        L.polyline(line, { color, weight }).addTo(layer);
    const pts = [];
    [x, y].forEach((k, i) => {
      const p = network.points[k];
      if (!p) return;
      pts.push(p);
      L.marker(p, {
        icon: L.divIcon({
          className: "",
          iconSize: [32, 32],
          html:
            '<div class="rpPin" style="background:' +
            (i ? "#133649" : "#00776b") +
            '">' +
            (i ? "B" : "A") +
            "</div>",
        }),
      }).addTo(layer);
    });
    map.fitBounds(
      line.length
        ? line
        : pts.length === 2
          ? pts
          : [
              [34.55, 32.21],
              [35.69, 34.59],
            ],
      { padding: [28, 28], animate: false, maxZoom: 12 },
    );
  };
  update();
}
// Both static layers and road geometry use signed, delta-encoded lat/lon pairs (1e-5°).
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
