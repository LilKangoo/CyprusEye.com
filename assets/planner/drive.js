// OSM Geofabrik Cyprus. Integer coordinates relative to 34N,32E. Directed edges, turn restrictions.
let ready;
async function load() {
  const response = await fetch("cy-road-v1.bin");
  if (!response.ok) throw Error("Road data unavailable");
  const bytes = new Uint8Array(await response.arrayBuffer());
  const b =
    bytes[0] === 31
      ? new Uint8Array(
          await new Response(
            new Blob([bytes])
              .stream()
              .pipeThrough(new DecompressionStream("gzip")),
          ).arrayBuffer(),
        )
      : bytes;
  let i = 0;
  function read() {
    let v = 0,
      n = 0;
    do {
      if (i >= b.length || n > 28) throw Error("Road data");
      v |= (b[i] & 127) << n;
      n += 7;
    } while (b[i++] & 128);
    return v;
  }
  function delta() {
    let n = read();
    return n & 1 ? -(n + 1) / 2 : n / 2;
  }
  const N = read(),
    M = read();
  if (N !== 170396 || M !== 203177) throw Error("Wrong graph");
  const head = new Int32Array(N).fill(-1),
    next = new Int32Array(2 * M),
    to = new Int32Array(2 * M),
    offset = new Int32Array(M + 1),
    len = new Float32Array(M),
    cost = new Float32Array(M),
    X = new Int32Array(b.length >> 1),
    Y = new Int32Array(X.length),
    rules = new Map();
  let p = 0,
    x = 0,
    y = 0;
  function add(u, v, j) {
    to[j] = v;
    next[j] = head[u];
    head[u] = j;
  }
  for (let k = 0; k < M; k++) {
    const u = read(),
      v = read(),
      s = b[i++],
      n = b[i++];
    add(u, v, k * 2);
    to[k * 2 + 1] = u;
    if (s < 128) add(v, u, k * 2 + 1);
    offset[k] = p;
    for (let j = 0; j < n; j++, p++) {
      Y[p] = y += delta();
      X[p] = x += delta();
      if (j)
        len[k] += Math.hypot((x - X[p - 1]) * 0.913, (y - Y[p - 1]) * 1.11);
    }
    cost[k] = (len[k] * 3.6) / (s & 127);
  }
  offset[M] = p;
  while (i < b.length) {
    let k = read(),
      v = read();
    if (!rules.has(k)) rules.set(k, { only: [], no: [] });
    rules.get(k)[v & 1 ? "only" : "no"].push(v >> 1);
  }
  // Limit snapping to roads reachable in both directions from the main network.
  const prevHead = new Int32Array(N).fill(-1),
    prevNext = new Int32Array(2 * M);
  let centre = 0,
    near = Infinity;
  for (let u = 0; u < N; u++)
    for (let e = head[u]; e >= 0; e = next[e]) {
      const v = to[e];
      prevNext[e] = prevHead[v];
      prevHead[v] = e;
      const p = offset[e >> 1],
        dist = (Y[p] - 89900) ** 2 + (X[p] - 162000) ** 2;
      if (dist < near) {
        near = dist;
        centre = u;
      }
    }
  function reach(h, n, inv) {
    const found = new Uint8Array(N),
      stack = [centre];
    found[centre] = 1;
    while (stack.length)
      for (let e = h[stack.pop()]; e >= 0; e = n[e]) {
        const v = to[e ^ inv];
        if (!found[v]) {
          found[v] = 1;
          stack.push(v);
        }
      }
    return found;
  }
  const forward = reach(head, next, 0),
    backward = reach(prevHead, prevNext, 1),
    cells = new Map();
  for (let k = 0; k < M; k++) {
    if (!forward[to[2 * k + 1]] || !backward[to[2 * k]]) continue;
    let last = -1;
    for (let j = offset[k]; j < offset[k + 1]; j++) {
      let c = (Y[j] >> 10) * 1024 + (X[j] >> 10);
      if (c === last) continue;
      if (!cells.has(c)) cells.set(c, []);
      cells.get(c).push(k);
      last = c;
    }
  }
  function snap([a, c]) {
    const y = (a - 34) * 1e5,
      x = (c - 32) * 1e5;
    let best = 1500,
      result;
    for (let l = -2; l <= 2; l++)
      for (let m = -2; m <= 2; m++) {
        for (const k of cells.get(((y >> 10) + l) * 1024 + (x >> 10) + m) ||
          []) {
          let metres = 0;
          for (let j = offset[k]; j < offset[k + 1]; j++) {
            if (j > offset[k])
              metres += Math.hypot(
                (X[j] - X[j - 1]) * 0.913,
                (Y[j] - Y[j - 1]) * 1.11,
              );
            const dist = Math.hypot((x - X[j]) * 0.913, (y - Y[j]) * 1.11);
            if (dist < best) {
              best = dist;
              result = { k, j, metres, dist };
            }
          }
        }
      }
    return result;
  }
  function run(a, z) {
    if (!a || !z) return null;
    const queue = [],
      time = new Float64Array(2 * M).fill(Infinity),
      prev = new Int32Array(2 * M).fill(-1);
    function push(e, t, from) {
      if (t >= time[e]) return;
      time[e] = t;
      prev[e] = from;
      let j = e & 1 ? offset[e >> 1] : offset[(e >> 1) + 1] - 1;
      let score =
        t + Math.hypot((X[j] - X[z.j]) * 0.913, (Y[j] - Y[z.j]) * 1.11) / 27;
      let l = queue.length;
      while (l && queue[(l - 1) >> 1][0] > score) {
        queue[l] = queue[(l - 1) >> 1];
        l = (l - 1) >> 1;
      }
      queue[l] = [score, t, e];
    }
    function reverse(k) {
      for (let e = head[to[2 * k]]; e >= 0; e = next[e])
        if (e === 2 * k + 1) return true;
      return false;
    }
    let best = Infinity,
      last = -1,
      tail = -1,
      meters = 0;
    const duration = (k, m) => (cost[k] * m) / (len[k] || 1);
    const ends = new Map();
    function end(e, m) {
      const u = to[e ^ 1];
      if (!ends.has(u)) ends.set(u, []);
      ends.get(u).push([e, m]);
    }
    end(2 * z.k, z.metres);
    if (reverse(z.k)) end(2 * z.k + 1, len[z.k] - z.metres);
    if (a.k === z.k && (a.j <= z.j || reverse(a.k))) {
      meters = Math.abs(z.metres - a.metres);
      best = duration(a.k, meters);
    }
    push(2 * a.k, duration(a.k, len[a.k] - a.metres), -1);
    if (reverse(a.k)) push(2 * a.k + 1, duration(a.k, a.metres), -1);
    // At junctions departure and arrival may use other incident ways.
    function node(s) {
      return s.j === offset[s.k]
        ? to[2 * s.k + 1]
        : s.j === offset[s.k + 1] - 1
          ? to[2 * s.k]
          : -1;
    }
    let first = node(a),
      dest = node(z);
    if (first >= 0)
      for (let e = head[first]; e >= 0; e = next[e]) {
        push(e, cost[e >> 1], -2);
        if (e >> 1 === z.k) {
          let m = e & 1 ? len[z.k] - z.metres : z.metres;
          if (duration(z.k, m) < best) {
            best = duration(z.k, m);
            tail = e;
            meters = m;
          }
        }
      }
    while (queue.length) {
      const [score, t, e] = queue[0],
        item = queue.pop();
      if (score >= best) break;
      if (queue.length) {
        let l = 0,
          r;
        while ((r = l * 2 + 1) < queue.length) {
          if (r + 1 < queue.length && queue[r + 1][0] < queue[r][0]) r++;
          if (queue[r][0] >= item[0]) break;
          queue[l] = queue[r];
          l = r;
        }
        queue[l] = item;
      }
      if (t > time[e]) continue;
      const u = to[e],
        rule = rules.get(e);
      if (u === dest) {
        best = t;
        last = e;
        tail = -1;
        meters = 0;
        break;
      }
      const ok = (f) =>
        !rule ||
        (!rule.no.includes(f) && (!rule.only.length || rule.only.includes(f)));
      if (ends.has(u))
        for (let [f, m] of ends.get(u)) {
          const c = t + duration(z.k, m);
          if (c < best && ok(f)) {
            best = c;
            last = e;
            tail = f;
            meters = m;
          }
        }
      for (let f = head[u]; f >= 0; f = next[f])
        if (ok(f)) push(f, t + cost[f >> 1] + (f === (e ^ 1) ? 35 : 0), e);
    }
    if (!Number.isFinite(best)) return null;
    const line = [];
    function trace(l, r) {
      for (let j = l; ; j += Math.sign(r - l)) {
        line.push([34 + Y[j] / 1e5, 32 + X[j] / 1e5]);
        if (j === r) break;
      }
    }
    let path = [];
    for (let e = last; e >= 0; e = prev[e]) path.push(e);
    for (const e of path.reverse()) {
      const k = e >> 1,
        start = prev[e] === -1;
      meters += start ? (e & 1 ? a.metres : len[k] - a.metres) : len[k];
      trace(
        start ? a.j : e & 1 ? offset[k + 1] - 1 : offset[k],
        e & 1 ? offset[k] : offset[k + 1] - 1,
      );
    }
    if (tail >= 0) trace(tail & 1 ? offset[z.k + 1] - 1 : offset[z.k], z.j);
    else if (last < 0) trace(a.j, z.j);
    return { line, meters, seconds: best, gap: Math.max(a.dist, z.dist) };
  }
  return (points) => {
    let s = points.map(snap);
    return s.slice(1).map((z, j) => run(s[j], z));
  };
}
self.onmessage = async ({ data: { id, points } }) => {
  try {
    ready ??= load();
    const route = await ready;
    self.postMessage({ id, legs: route(points) });
  } catch {
    ready = null;
    self.postMessage({ id, error: true });
  }
};
