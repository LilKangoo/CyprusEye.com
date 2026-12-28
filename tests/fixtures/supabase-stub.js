const AUTH_EVENTS = new Set();
const STORAGE_KEY = '__supabaseStubState';
const WINDOW_NAME_PREFIX = '[[SUPABASE_STUB_STATE=';
const WINDOW_NAME_SUFFIX = ']]';

function createEmptyState() {
  return {
    currentSession: null,
    users: {},
    profiles: {},
    tables: {},
    storageObjects: {},
    xpEvents: {},
    rpcCalls: [],
    mutationCalls: [],
    lastResetRequests: [],
    lastVerificationRequests: [],
  };
}

function getAvailableStorages() {
  const stores = [];
  for (const key of ['sessionStorage', 'localStorage']) {
    try {
      const store = globalThis?.[key];
      if (store && typeof store.getItem === 'function' && typeof store.setItem === 'function') {
        stores.push(store);
      }
    } catch (error) {
      // ignore storage access issues
    }
  }
  return stores;
}

const STORAGE_TARGETS = getAvailableStorages();

function getWindowName() {
  try {
    if (typeof window !== 'undefined' && typeof window.name === 'string') {
      return window.name;
    }
  } catch (error) {
    // ignore access errors
  }
  return '';
}

function setWindowName(value) {
  try {
    if (typeof window !== 'undefined') {
      window.name = value;
    }
  } catch (error) {
    // ignore write errors
  }
}

function readPersistedState() {
  for (const store of STORAGE_TARGETS) {
    try {
      const raw = store.getItem(STORAGE_KEY);
      if (typeof raw === 'string' && raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return parsed;
        }
      }
    } catch (error) {
      // ignore JSON/storage errors
    }
  }
  return readWindowNameState();
}

const state = createEmptyState();

let stubApi = null;

function persistState() {
  const payload = JSON.stringify(state);
  for (const store of STORAGE_TARGETS) {
    try {
      store.setItem(STORAGE_KEY, payload);
    } catch (error) {
      // ignore storage write failures
    }
  }
  writeWindowNameState(state);
}

function clearPersistedStateStorage() {
  for (const store of STORAGE_TARGETS) {
    try {
      store.removeItem(STORAGE_KEY);
    } catch (error) {
      // ignore storage removal issues
    }
  }
  setWindowName(stripWindowNameState(getWindowName()));
}

function readWindowNameState() {
  try {
    const current = getWindowName();
    if (!current) {
      return null;
    }
    const start = current.indexOf(WINDOW_NAME_PREFIX);
    if (start === -1) {
      return null;
    }
    const end = current.indexOf(WINDOW_NAME_SUFFIX, start + WINDOW_NAME_PREFIX.length);
    if (end === -1) {
      return null;
    }
    const raw = current.slice(start + WINDOW_NAME_PREFIX.length, end);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch (error) {
    return null;
  }
}

function stripWindowNameState(current) {
  if (!current) {
    return '';
  }
  const start = current.indexOf(WINDOW_NAME_PREFIX);
  if (start === -1) {
    return current;
  }
  const end = current.indexOf(WINDOW_NAME_SUFFIX, start + WINDOW_NAME_PREFIX.length);
  if (end === -1) {
    return current.slice(0, start);
  }
  return `${current.slice(0, start)}${current.slice(end + WINDOW_NAME_SUFFIX.length)}`;
}

function writeWindowNameState(value) {
  try {
    const serialized = JSON.stringify(value);
    const current = getWindowName();
    const cleaned = stripWindowNameState(current);
    setWindowName(`${cleaned}${WINDOW_NAME_PREFIX}${serialized}${WINDOW_NAME_SUFFIX}`);
  } catch (error) {
    // ignore window.name write failures
  }
}

function hydrateState(source) {
  if (!source || typeof source !== 'object') {
    return;
  }
  state.currentSession = source.currentSession ?? null;
  state.users = source.users ? { ...source.users } : {};
  state.profiles = source.profiles ? { ...source.profiles } : {};
  state.tables = source.tables ? clone(source.tables) : {};
  state.storageObjects = source.storageObjects ? clone(source.storageObjects) : {};
  state.xpEvents = source.xpEvents ? { ...source.xpEvents } : {};
  state.rpcCalls = Array.isArray(source.rpcCalls) ? clone(source.rpcCalls) : [];
  state.mutationCalls = Array.isArray(source.mutationCalls) ? clone(source.mutationCalls) : [];
  state.lastResetRequests = Array.isArray(source.lastResetRequests)
    ? [...source.lastResetRequests]
    : [];
  state.lastVerificationRequests = Array.isArray(source.lastVerificationRequests)
    ? [...source.lastVerificationRequests]
    : [];
}

const persistedState = readPersistedState();
if (persistedState) {
  hydrateState(persistedState);
  writeWindowNameState(state);
} else {
  persistState();
}

function resetState() {
  state.currentSession = null;
  state.users = {};
  state.profiles = {};
  state.tables = {};
  state.storageObjects = {};
  state.xpEvents = {};
  state.rpcCalls = [];
  state.mutationCalls = [];
  state.lastResetRequests = [];
  state.lastVerificationRequests = [];
  persistState();
}

function broadcast(event) {
  for (const handler of AUTH_EVENTS) {
    try {
      handler(event, state.currentSession);
    } catch (error) {
      console.error('supabase stub handler error', error);
    }
  }
}

function clone(value) {
  return value == null ? value : JSON.parse(JSON.stringify(value));
}

function ensureProfile(userId, overrides = {}) {
  if (!userId) return null;
  const existing = state.profiles[userId];
  if (existing) {
    if (overrides && Object.keys(overrides).length) {
      const next = { ...existing, ...overrides, updated_at: new Date().toISOString() };
      if (typeof overrides.username === 'string' && !('username_normalized' in overrides)) {
        next.username_normalized = overrides.username.trim().toLowerCase();
      }
      state.profiles[userId] = next;
    }
    return state.profiles[userId];
  }
  const template = {
    id: userId,
    email: overrides.email || '',
    name: overrides.name || '',
    username: overrides.username || '',
    username_normalized:
      typeof overrides.username === 'string' && overrides.username
        ? overrides.username.trim().toLowerCase()
        : overrides.username_normalized || '',
    xp: overrides.xp ?? 0,
    level: overrides.level ?? 1,
    avatar_url: overrides.avatar_url ?? null,
    visited_places: Array.isArray(overrides.visited_places) ? [...overrides.visited_places] : [],
    updated_at: new Date().toISOString(),
  };
  state.profiles[userId] = template;
  if (!state.xpEvents[userId]) {
    state.xpEvents[userId] = [];
  }
  return template;
}

function seedUser({ email, password, profile = {}, xpEvents = [] }) {
  if (!email) {
    throw new Error('email is required for seedUser');
  }
  const id = profile.id || `user-${Math.random().toString(36).slice(2, 10)}`;
  const metadata = profile.metadata && typeof profile.metadata === 'object' ? { ...profile.metadata } : {};
  if (typeof profile.username === 'string' && !metadata.username) {
    metadata.username = profile.username;
  }
  state.users[email] = {
    id,
    email,
    password,
    confirmed_at: Object.prototype.hasOwnProperty.call(profile, 'confirmed_at')
      ? profile.confirmed_at
      : new Date().toISOString(),
    metadata,
  };
  ensureProfile(id, { ...profile, email });
  state.xpEvents[id] = xpEvents.map((event, index) => ({
    xp_delta: Number(event.xp_delta) || 0,
    reason: event.reason || `xp-event-${index + 1}`,
    created_at: event.created_at || new Date(Date.now() - index * 60000).toISOString(),
  }));
  persistState();
  return state.users[email];
}

function resolveUserByEmail(email) {
  return email ? state.users[email] ?? null : null;
}

function resolveUserById(userId) {
  const id = String(userId || '').trim();
  if (!id) return null;
  return Object.values(state.users || {}).find((user) => String(user?.id || '') === id) || null;
}

function getUserDetailStats(userId) {
  const id = String(userId || '').trim();
  return {
    comments: getTableRows('comments').filter((row) => row.user_id === id).length,
    ratings: getTableRows('ratings').filter((row) => row.user_id === id).length,
    visits: getTableRows('visits').filter((row) => row.user_id === id).length,
    completed_tasks: getTableRows('task_completions').filter((row) => row.user_id === id).length,
    total_xp: (state.profiles?.[id]?.xp ?? 0),
  };
}

function getAdminUserDetails(params = {}) {
  const userId = String(params.target_user_id || params.user_id || '').trim();
  if (!userId) {
    return { data: null, error: { message: 'target_user_id is required' } };
  }

  const profile = clone(state.profiles?.[userId] || { id: userId });
  const authUser = resolveUserById(userId);
  return {
    data: {
      profile,
      stats: getUserDetailStats(userId),
      auth_data: {
        email: authUser?.email || profile.email || '',
        created_at: profile.created_at || profile.updated_at || authUser?.created_at || new Date().toISOString(),
        last_sign_in_at: authUser?.last_sign_in_at || null,
        confirmed_at: authUser?.confirmed_at || null,
        email_confirmed_at: authUser?.confirmed_at || null,
        banned_until: authUser?.banned_until || null,
      },
    },
    error: null,
  };
}

function createStubSession(user) {
  return {
    access_token: 'playwright-offline-session',
    token_type: 'bearer',
    user,
  };
}

function getCurrentUser() {
  return state.currentSession?.user ?? null;
}

function requireSession() {
  const user = getCurrentUser();
  if (!user) {
    return { error: { message: 'Not authenticated' }, user: null };
  }
  return { error: null, user };
}

function selectProfilesSingle(filters = []) {
  const { user, error } = requireSession();
  if (error) {
    return { data: null, error };
  }

  const allowed = Array.isArray(filters)
    ? filters.every((filter) => filter.column !== 'id' || filter.value === user.id)
    : true;
  if (!allowed) {
    return { data: null, error: { message: 'Permission denied' } };
  }

  const profile = state.profiles[user.id];
  if (!profile) {
    return { data: null, error: { message: 'Profile not found' } };
  }
  return { data: clone(profile), error: null };
}

function updateProfile(values, filters = []) {
  const { user, error } = requireSession();
  if (error) {
    return { data: null, error };
  }
  const allowed = filters.every((filter) => filter.column !== 'id' || filter.value === user.id);
  if (!allowed) {
    return { data: null, error: { message: 'Permission denied' } };
  }
  const existing = state.profiles[user.id];
  if (!existing) {
    return { data: null, error: { message: 'Profile not found' } };
  }
  if (typeof values.username === 'string') {
    const normalized = values.username.trim().toLowerCase();
    for (const [profileId, profile] of Object.entries(state.profiles)) {
      if (
        profileId !== user.id &&
        profile &&
        typeof profile.username === 'string' &&
        profile.username.trim().toLowerCase() === normalized
      ) {
        return {
          data: null,
          error: {
            message: 'duplicate key value violates unique constraint "profiles_username_key"',
            code: '23505',
          },
        };
      }
      if (
        profileId !== user.id &&
        profile &&
        typeof profile.username_normalized === 'string' &&
        profile.username_normalized === normalized
      ) {
        return {
          data: null,
          error: {
            message: 'duplicate key value violates unique constraint "profiles_username_key"',
            code: '23505',
          },
        };
      }
    }
  }

  const updated = { ...existing, ...values };
  if (typeof values.username === 'string') {
    const trimmed = values.username.trim();
    updated.username = trimmed;
    if ('username_normalized' in values) {
      updated.username_normalized = values.username_normalized;
    } else {
      updated.username_normalized = trimmed ? trimmed.toLowerCase() : '';
    }
  } else if (typeof values.username_normalized === 'string') {
    updated.username_normalized = values.username_normalized;
  }
  updated.updated_at = new Date().toISOString();
  state.profiles[user.id] = updated;
  persistState();
  return { data: clone(updated), error: null };
}

function insertXpEvents(rows) {
  if (!Array.isArray(rows) || !rows.length) {
    return { data: [], error: null };
  }
  const { user, error } = requireSession();
  if (error) {
    return { data: null, error: { message: 'Not authenticated' } };
  }
  const [row] = rows;
  if (row.user_id && row.user_id !== user.id) {
    return { data: null, error: { message: 'Permission denied' } };
  }
  const payload = {
    xp_delta: Number(row.xp_delta) || 0,
    reason: row.reason || 'event',
    created_at: new Date().toISOString(),
  };
  if (!Array.isArray(state.xpEvents[user.id])) {
    state.xpEvents[user.id] = [];
  }
  state.xpEvents[user.id].unshift(payload);
  const profile = state.profiles[user.id];
  if (profile) {
    profile.xp = (profile.xp || 0) + payload.xp_delta;
    profile.updated_at = new Date().toISOString();
  }
  persistState();
  return { data: [clone(payload)], error: null };
}

function selectXpEventsOrdered(column, { ascending } = {}) {
  const { user, error } = requireSession();
  if (error) {
    return { data: null, error };
  }
  const events = Array.isArray(state.xpEvents[user.id]) ? [...state.xpEvents[user.id]] : [];
  if (column === 'created_at') {
    events.sort((a, b) => {
      const aTime = new Date(a.created_at).getTime();
      const bTime = new Date(b.created_at).getTime();
      return ascending ? aTime - bTime : bTime - aTime;
    });
  }
  return { data: clone(events), error: null };
}

function getTableRows(table) {
  const rows = state.tables?.[table];
  return Array.isArray(rows) ? rows : [];
}

function setTableRows(table, rows) {
  if (!state.tables || typeof state.tables !== 'object') {
    state.tables = {};
  }
  state.tables[table] = Array.isArray(rows) ? clone(rows) : [];
  persistState();
}

function upsertTableRows(table, rows, onConflict = '') {
  const list = getTableRows(table).slice();
  const keys = String(onConflict || '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

  rows.forEach((row) => {
    const payload = clone(row);
    if (table === 'service_deposit_overrides') {
      if (!payload.id) payload.id = `${table}-${Math.random().toString(36).slice(2, 10)}`;
      if (!payload.created_at) payload.created_at = new Date().toISOString();
      if (!payload.updated_at) payload.updated_at = new Date().toISOString();
    }
    if (!keys.length) {
      list.push(payload);
      return;
    }
    const index = list.findIndex((candidate) => keys.every((key) => candidate?.[key] === payload?.[key]));
    if (index >= 0) {
      list[index] = { ...list[index], ...payload };
    } else {
      list.push(payload);
    }
  });

  setTableRows(table, list);
  return getTableRows(table);
}

function takeMutationFailure(table, action, context = {}) {
  const api = stubApi || globalThis.__supabaseStub || {};
  const queue = Array.isArray(api.mutationFailureQueue) ? api.mutationFailureQueue : [];
  const index = queue.findIndex((entry) => (
    entry?.table === table
      && entry?.action === action
      && (!entry?.id || String(entry.id) === String(context.id || ''))
  ));
  if (index < 0) return null;
  return queue.splice(index, 1)[0] || null;
}

function recordMutation(table, action, payload = null, filters = []) {
  if (!Array.isArray(state.mutationCalls)) state.mutationCalls = [];
  state.mutationCalls.push({
    table,
    action,
    payload: clone(payload),
    filters: clone(filters),
    at: new Date().toISOString(),
  });
  persistState();
}

function getProfileRows() {
  return Object.values(state.profiles || {}).map((profile) => clone(profile));
}

function enrichBlogPostRow(row) {
  if (!row || typeof row !== 'object') {
    return row;
  }
  const authorProfile = row.author_profile_id ? clone((state.profiles || {})[row.author_profile_id] || null) : null;
  return {
    ...clone(row),
    author_profile: authorProfile
      ? {
        id: authorProfile.id || null,
        name: authorProfile.name || '',
        username: authorProfile.username || '',
        avatar_url: authorProfile.avatar_url || '',
      }
      : null,
    translations: getTableRows('blog_post_translations')
      .filter((translation) => translation.blog_post_id === row.id)
      .map((translation) => clone(translation)),
  };
}

function enrichBlogTranslationRow(row) {
  if (!row || typeof row !== 'object') {
    return row;
  }
  const blogPost = getTableRows('blog_posts').find((post) => post.id === row.blog_post_id) || null;
  return {
    ...clone(row),
    blog_post: blogPost ? enrichBlogPostRow(blogPost) : null,
  };
}

function materializeRows(table) {
  if (table === 'profiles') {
    return getProfileRows();
  }
  if (table === 'blog_posts') {
    return getTableRows('blog_posts').map((row) => enrichBlogPostRow(row));
  }
  if (table === 'blog_post_translations') {
    return getTableRows('blog_post_translations').map((row) => enrichBlogTranslationRow(row));
  }
  return getTableRows(table).map((row) => clone(row));
}

function compareValues(a, b) {
  if (typeof a === 'string' && typeof b === 'string') {
    return a.localeCompare(b, 'en', { sensitivity: 'base' });
  }
  const aNumber = Number(a);
  const bNumber = Number(b);
  if (Number.isFinite(aNumber) && Number.isFinite(bNumber)) {
    return aNumber - bNumber;
  }
  return String(a ?? '').localeCompare(String(b ?? ''), 'en', { sensitivity: 'base' });
}

function getFilterValue(row, column) {
  const path = String(column || '').split('.').filter(Boolean);
  if (!path.length) {
    return undefined;
  }
  return path.reduce((cursor, segment) => (cursor && typeof cursor === 'object' ? cursor[segment] : undefined), row);
}

function parseInFilterValues(value) {
  const raw = String(value ?? '').trim();
  const inner = raw.startsWith('(') && raw.endsWith(')') ? raw.slice(1, -1) : raw;
  return inner
    .split(',')
    .map((entry) => entry.trim().replace(/^"|"$/g, '').replace(/^'|'$/g, ''))
    .filter(Boolean);
}

function parseOrFilter(expression) {
  return String(expression || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [column, operator, ...rest] = part.split('.');
      const rawValue = rest.join('.');
      return {
        type: String(operator || '').trim(),
        column: String(column || '').trim(),
        value: rawValue === 'null' ? null : rawValue,
      };
    })
    .filter((filter) => filter.column && filter.type);
}

function evaluateGenericFilter(row, filter) {
  if (filter.type === 'or') {
    const filters = Array.isArray(filter.filters) ? filter.filters : [];
    return filters.some((entry) => evaluateGenericFilter(row, entry));
  }

  const value = getFilterValue(row, filter.column);
  switch (filter.type) {
    case 'eq':
      return value === filter.value;
    case 'ilike': {
      const rawPattern = String(filter.value ?? '').toLowerCase();
      const escaped = rawPattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regexPattern = `^${escaped.replace(/%/g, '.*').replace(/_/g, '.')}$`;
      return new RegExp(regexPattern, 'i').test(String(value ?? ''));
    }
    case 'neq':
      return value !== filter.value;
    case 'lt':
      return String(value || '') < String(filter.value || '');
    case 'lte':
      return String(value || '') <= String(filter.value || '');
    case 'gte':
      return String(value || '') >= String(filter.value || '');
    case 'in':
      return Array.isArray(filter.value) && filter.value.includes(value);
    case 'contains':
      return Array.isArray(value) && Array.isArray(filter.value)
        ? filter.value.every((entry) => value.includes(entry))
        : false;
    case 'not':
      if (filter.operator === 'is') {
        return !(filter.value === null ? value == null : value === filter.value);
      }
      if (filter.operator === 'in') {
        return !parseInFilterValues(filter.value).includes(String(value ?? ''));
      }
      return true;
    case 'is':
      return filter.value === null ? value == null : value === filter.value;
    default:
      return true;
  }
}

function applyGenericFilters(rows, filters) {
  return rows.filter((row) => filters.every((filter) => evaluateGenericFilter(row, filter)));
}

function createGenericSelectBuilder(table) {
  const stateBag = {
    filters: [],
    order: null,
    limit: null,
    range: null,
    count: null,
  };

  function execute() {
    let rows = materializeRows(table);
    rows = applyGenericFilters(rows, stateBag.filters);

    if (stateBag.order?.column) {
      const { column, ascending } = stateBag.order;
      rows.sort((a, b) => {
        const result = compareValues(a?.[column], b?.[column]);
        return ascending ? result : -result;
      });
    }

    const count = rows.length;
    if (stateBag.range) {
      rows = rows.slice(stateBag.range.from, stateBag.range.to + 1);
    } else if (Number.isFinite(stateBag.limit)) {
      rows = rows.slice(0, stateBag.limit);
    }

    return { data: clone(rows), error: null, count };
  }

  const builder = {
    eq(column, value) {
      stateBag.filters.push({ type: 'eq', column, value });
      return builder;
    },
    ilike(column, value) {
      stateBag.filters.push({ type: 'ilike', column, value });
      return builder;
    },
    or(expression) {
      stateBag.filters.push({ type: 'or', filters: parseOrFilter(expression) });
      return builder;
    },
    neq(column, value) {
      stateBag.filters.push({ type: 'neq', column, value });
      return builder;
    },
    lt(column, value) {
      stateBag.filters.push({ type: 'lt', column, value });
      return builder;
    },
    lte(column, value) {
      stateBag.filters.push({ type: 'lte', column, value });
      return builder;
    },
    gte(column, value) {
      stateBag.filters.push({ type: 'gte', column, value });
      return builder;
    },
    in(column, value) {
      stateBag.filters.push({ type: 'in', column, value });
      return builder;
    },
    contains(column, value) {
      stateBag.filters.push({ type: 'contains', column, value });
      return builder;
    },
    not(column, operator, value) {
      const normalized = operator === 'null' ? null : value;
      stateBag.filters.push({ type: 'not', column, operator, value: normalized });
      return builder;
    },
    is(column, value) {
      stateBag.filters.push({ type: 'is', column, value: value === 'null' ? null : value });
      return builder;
    },
    order(column, options = {}) {
      stateBag.order = { column, ascending: options.ascending !== false };
      return builder;
    },
    limit(count) {
      stateBag.limit = Number(count);
      return builder;
    },
    range(from, to) {
      stateBag.range = { from: Number(from) || 0, to: Number(to) || 0 };
      return builder;
    },
    async single() {
      const result = execute();
      return { data: result.data?.[0] ?? null, error: null, count: result.count };
    },
    async maybeSingle() {
      const result = execute();
      return { data: result.data?.[0] ?? null, error: null, count: result.count };
    },
    then(resolve, reject) {
      return Promise.resolve(execute()).then(resolve, reject);
    },
  };

  return builder;
}

function createGenericSelectErrorBuilder(message) {
  const result = { data: null, error: { message: message || 'Select failed' } };
  const builder = {
    eq() { return builder; },
    neq() { return builder; },
    in() { return builder; },
    not() { return builder; },
    is() { return builder; },
    gte() { return builder; },
    lte() { return builder; },
    ilike() { return builder; },
    contains() { return builder; },
    order() { return builder; },
    limit() { return builder; },
    range() { return builder; },
    async single() { return result; },
    async maybeSingle() { return result; },
    then(resolve, reject) {
      return Promise.resolve(result).then(resolve, reject);
    },
  };
  return builder;
}

function createGenericUpdateBuilder(table, values) {
  const filters = [];
  function applyUpdate() {
    recordMutation(table, 'update', values, filters);
    const current = getTableRows(table);
    const matchingIds = new Set(applyGenericFilters(current, filters).map((row) => row.id));
    const updatedRows = [];
    const exactId = filters.find((filter) => filter.column === 'id')?.value || null;
    const failure = takeMutationFailure(table, 'update', { id: exactId });
    const nextRows = current.map((row) => {
      if (!matchingIds.has(row.id)) {
        return row;
      }
      const next = { ...row, ...clone(values) };
      if (!next.updated_at) {
        next.updated_at = new Date().toISOString();
      }
      updatedRows.push(next);
      return !failure || failure.afterWrite ? next : row;
    });
    if (!failure || failure.afterWrite) setTableRows(table, nextRows);
    return {
      data: failure ? null : clone(updatedRows),
      error: failure ? clone(failure.error || { message: 'Update failed' }) : null,
    };
  }

  const builder = {
    eq(column, value) {
      filters.push({ type: 'eq', column, value });
      return builder;
    },
    select() {
      const selected = {
        async single() {
          const result = applyUpdate();
          return { data: clone(result.data?.[0] || null), error: result.error };
        },
        then(resolve, reject) {
          return Promise.resolve(applyUpdate()).then(resolve, reject);
        },
      };
      return selected;
    },
    then(resolve, reject) {
      return Promise.resolve(applyUpdate()).then(resolve, reject);
    },
  };
  return builder;
}

function createGenericDeleteBuilder(table) {
  const filters = [];
  let returnRows = false;
  const builder = {
    eq(column, value) {
      filters.push({ type: 'eq', column, value });
      return builder;
    },
    in(column, value) {
      filters.push({ type: 'in', column, value });
      return builder;
    },
    select() {
      returnRows = true;
      return builder;
    },
    then(resolve, reject) {
      recordMutation(table, 'delete', null, filters);
      const current = getTableRows(table);
      const toDelete = applyGenericFilters(current, filters);
      const remaining = current.filter((row) => !toDelete.some((candidate) => candidate.id === row.id));
      const exactId = filters.find((filter) => filter.column === 'id')?.value || null;
      const failure = takeMutationFailure(table, 'delete', { id: exactId });
      if (!failure || failure.afterWrite) setTableRows(table, remaining);
      if (table === 'blog_posts') {
        const remainingIds = new Set(remaining.map((row) => row.id));
        setTableRows(
          'blog_post_translations',
          getTableRows('blog_post_translations').filter((row) => remainingIds.has(row.blog_post_id))
        );
      }
      return Promise.resolve({
        data: failure || !returnRows ? null : clone(toDelete),
        error: failure ? clone(failure.error || { message: 'Delete failed' }) : null,
      }).then(resolve, reject);
    },
  };
  return builder;
}

function createStorageBucket(bucket) {
  return {
    async upload(path, _payload, _options = {}) {
      const key = `${bucket}/${path}`;
      state.storageObjects[key] = {
        bucket,
        path,
        uploaded_at: new Date().toISOString(),
      };
      persistState();
      return { data: { path }, error: null };
    },
    getPublicUrl(path) {
      return {
        data: {
          publicUrl: `https://stub.local/${bucket}/${path}`,
        },
      };
    },
    async remove(paths) {
      const removed = [];
      for (const path of Array.isArray(paths) ? paths : []) {
        const key = `${bucket}/${path}`;
        if (state.storageObjects[key]) {
          delete state.storageObjects[key];
          removed.push({ name: path });
        }
      }
      persistState();
      return { data: removed, error: null };
    },
  };
}

export function createClient() {
  return {
    channel(){return {on(){return this},subscribe(){return this},unsubscribe(){}}},removeChannel(){},
    auth: {
      async getSession() {
        return { data: { session: state.currentSession }, error: null };
      },
      async getUser() {
        const api = stubApi || globalThis.__supabaseStub || {};
        if (Array.isArray(api.getUserQueue) && api.getUserQueue.length > 0) {
          const next = api.getUserQueue.shift();
          if (typeof next === 'function') {
            return await next();
          }
          if (next && typeof next === 'object' && ('data' in next || 'error' in next)) {
            return next;
          }
          return { data: { user: next ?? null }, error: null };
        }
        return { data: { user: getCurrentUser() }, error: null };
      },
      async exchangeCodeForSession(_code) {
        const user = Object.values(state.users)[0] || null;
        if (!user) {
          return { data: null, error: { message: 'Invalid verification code' } };
        }
        state.currentSession = createStubSession({
          id: user.id,
          email: user.email,
          confirmed_at: user.confirmed_at || new Date().toISOString(),
          email_confirmed_at: user.confirmed_at || new Date().toISOString(),
          user_metadata: { ...(user.metadata || {}) },
        });
        broadcast('SIGNED_IN');
        persistState();
        return { data: { session: state.currentSession }, error: null };
      },
      async signInWithPassword({ email, password }) {
        const user = resolveUserByEmail(email);
        if (!user || (password && user.password && user.password !== password)) {
          return { data: null, error: { message: 'Invalid login credentials' } };
        }
        state.currentSession = createStubSession({
          id: user.id,
          email: user.email,
          confirmed_at: user.confirmed_at || null,
          email_confirmed_at: user.confirmed_at || null,
          user_metadata: { ...(user.metadata || {}) },
        });
        ensureProfile(user.id, { email: user.email });
        broadcast('SIGNED_IN');
        persistState();
        return { data: { session: state.currentSession }, error: null };
      },
      async signUp({ email, password, options }) {
        if (state.users[email]) {
          return { data: null, error: { message: 'User already registered' } };
        }
        const profileData = options?.data ?? {};
        const user = seedUser({ email, password, profile: { name: profileData.name || '', confirmed_at: null } });
        state.lastVerificationRequests.push({ type: 'signup', email, redirectTo: options?.emailRedirectTo ?? null, at: Date.now() });
        persistState();
        return { data: { user: { id: user.id, email: user.email } }, error: null };
      },
      async signOut() {
        state.currentSession = null;
        broadcast('SIGNED_OUT');
        persistState();
        return { error: null };
      },
      async resetPasswordForEmail(email, { redirectTo } = {}) {
        state.lastResetRequests.push({ email, redirectTo, at: Date.now() });
        persistState();
        return { data: {}, error: null };
      },
      async updateUser({ password, data } = {}) {
        const { user, error } = requireSession();
        if (error) {
          return { data: null, error };
        }
        const existing = resolveUserByEmail(user.email);
        if (existing) {
          if (typeof password === 'string') {
            existing.password = password;
          }
          if (data && typeof data === 'object') {
            existing.metadata = { ...(existing.metadata || {}), ...data };
          }
        }
        if (state.currentSession?.user) {
          if (data && typeof data === 'object') {
            state.currentSession.user.user_metadata = {
              ...(state.currentSession.user.user_metadata || {}),
              ...data,
            };
          }
        }
        persistState();
        return { data: { user: clone(state.currentSession?.user) }, error: null };
      },
      async resend({ type, email, options }) {
        state.lastVerificationRequests.push({ type, email, redirectTo: options?.emailRedirectTo ?? null, at: Date.now() });
        persistState();
        return { data: {}, error: null };
      },
      onAuthStateChange(callback) {
        AUTH_EVENTS.add(callback);
        let initialTimer = null;
        const triggerInitial = () => {
          initialTimer = null;
          try {
            callback('INITIAL_SESSION', state.currentSession);
          } catch (error) {
            console.error('supabase stub initial auth handler error', error);
          }
        };
        const api = stubApi || globalThis.__supabaseStub || {};
        if (typeof api.initialSessionEventDelay === 'number' && api.initialSessionEventDelay >= 0) {
          initialTimer = setTimeout(triggerInitial, api.initialSessionEventDelay);
        } else {
          triggerInitial();
        }
        return {
          data: {
            subscription: {
              unsubscribe: () => {
                AUTH_EVENTS.delete(callback);
                if (initialTimer) {
                  clearTimeout(initialTimer);
                  initialTimer = null;
                }
              },
            },
          },
          error: null,
        };
      },
    },
    async rpc(name, params = {}) {
      state.rpcCalls.push({ name, params: clone(params), created_at: new Date().toISOString() });
      persistState();
      const api = stubApi || globalThis.__supabaseStub || {};
      const handler = api.rpcHandlers?.[name];
      if (typeof handler === 'function') {
        try {
          return await handler(clone(params), {
            state,
            getTableRows: (tableName) => clone(getTableRows(tableName)),
            setTableRows,
          });
        } catch (error) {
          return { data: null, error: { message: error?.message || String(error || 'RPC handler failed') } };
        }
      }
      if (name === 'admin_get_user_details') {
        return getAdminUserDetails(params);
      }
      if (name === 'submit_car_booking_request') {
        const submissionKey = String(params?.p_submission_key || '').trim();
        const payload = clone(params?.p_booking || {});
        if (!submissionKey) {
          return { data: null, error: { message: 'car_booking_submission_key_required' } };
        }
        const existing = getTableRows('car_bookings')
          .find((row) => String(row?.public_submission_key || '') === submissionKey);
        if (existing) {
          return {
            data: [{
              booking_id: existing.id,
              booking_reference: existing.booking_reference,
              booking_status: existing.status,
              idempotent: true,
            }],
            error: null,
          };
        }

        const bookingId = globalThis.crypto?.randomUUID?.()
          || `00000000-0000-4000-8000-${Math.random().toString(16).slice(2, 14).padEnd(12, '0')}`;
        const bookingReference = `CAR-${bookingId.replace(/-/g, '').slice(0, 8).toLowerCase()}`;
        const row = {
          ...payload,
          id: bookingId,
          booking_reference: bookingReference,
          public_submission_key: submissionKey,
          status: 'pending',
          payment_status: 'unpaid',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        recordMutation('car_bookings', 'insert', payload, []);
        setTableRows('car_bookings', [...getTableRows('car_bookings'), row]);
        return {
          data: [{
            booking_id: bookingId,
            booking_reference: bookingReference,
            booking_status: 'pending',
            idempotent: false,
          }],
          error: null,
        };
      }
      return { data: null, error: { message: `RPC not implemented in Supabase stub: ${name}` } };
    },
    storage: {
      from(bucket) {
        return createStorageBucket(bucket);
      },
    },
    from(table) {
      if (table === 'profiles') {
        return {
          select() {
            return createGenericSelectBuilder('profiles');
          },
          update(values) {
            const filters = [];
            return {
              eq(column, value) {
                filters.push({ column, value });
                return {
                  select() {
                    return {
                      async single() {
                        return updateProfile(values, filters);
                      },
                    };
                  },
                };
              },
            };
          },
        };
      }
      if(table === 'xp_events')return {select(){return {eq(field,id){return {order(column,options){return {async limit(n){
          const result=selectXpEventsOrdered(column,options);
          if(field!=='user_id'||id!==state.currentSession?.user.id)return {data:[],error:null};
          return {...result,data:result.data.slice(0,n)};
        }}}}}}}};
      if (table === 'user_xp_events') {
        return {
          select() {
            return {
              async order(column, options) {
                return selectXpEventsOrdered(column, options);
              },
            };
          },
          async insert(rows) {
            return insertXpEvents(rows);
          },
        };
      }
      // Generic table handler with full chainable API
      return {
        select(_columns) {
          const api = stubApi || globalThis.__supabaseStub || {};
          const selectError = api.selectErrorsByTable?.[table];
          if (selectError) {
            return createGenericSelectErrorBuilder(selectError);
          }
          return createGenericSelectBuilder(table);
        },
        insert(rows) {
          const payloads = Array.isArray(rows) ? rows : [rows];
          const normalized = payloads.map((row) => {
            const next = clone(row);
            if (!next.id) {
              next.id = `${table}-${Math.random().toString(36).slice(2, 10)}`;
            }
            if (!next.created_at) next.created_at = new Date().toISOString();
            if (!next.updated_at) next.updated_at = new Date().toISOString();
            return next;
          });
          const failure = takeMutationFailure(table, 'insert');
          recordMutation(table, 'insert', payloads, []);
          if (!failure || failure.afterWrite) {
            setTableRows(table, [...getTableRows(table), ...normalized]);
          }
          return {
            select(_columns) {
              return {
                async single() {
                  return failure
                    ? { data: null, error: clone(failure.error || { message: 'Insert failed' }) }
                    : { data: clone(normalized[0] || null), error: null };
                },
              };
            },
            data: failure ? null : clone(normalized),
            error: failure ? clone(failure.error || { message: 'Insert failed' }) : null,
          };
        },
        upsert(rows, options = {}) {
          const payloads = Array.isArray(rows) ? rows : [rows];
          const failure = takeMutationFailure(table, 'upsert');
          recordMutation(table, 'upsert', payloads, [{ onConflict: options.onConflict || '' }]);
          const merged = (!failure || failure.afterWrite)
            ? upsertTableRows(table, payloads, options.onConflict || '')
            : null;
          return {
            data: failure ? null : clone(merged),
            error: failure ? clone(failure.error || { message: 'Upsert failed' }) : null,
          };
        },
        update(values) {
          return createGenericUpdateBuilder(table, values);
        },
        delete() {
          return createGenericDeleteBuilder(table);
        },
      };
    },
  };
}

stubApi =
  typeof globalThis.__supabaseStub === 'object' && globalThis.__supabaseStub !== null
    ? globalThis.__supabaseStub
    : {};
stubApi.state = state;
stubApi.reset = resetState;
stubApi.seedUser = seedUser;
stubApi.addXpEvent = function addXpEvent({ userId, xp_delta, reason, created_at }) {
  if (!userId) return;
  if (!Array.isArray(state.xpEvents[userId])) {
    state.xpEvents[userId] = [];
  }
  state.xpEvents[userId].unshift({
    xp_delta: Number(xp_delta) || 0,
    reason: reason || 'event',
    created_at: created_at || new Date().toISOString(),
  });
  persistState();
};
stubApi.setSession = function setSession(user) {
  if (!user) {
    state.currentSession = null;
    persistState();
    return;
  }
  const existing = user.email ? resolveUserByEmail(user.email) : null;
  const metadata =
    (user && typeof user.user_metadata === 'object' && user.user_metadata) || existing?.metadata || {};
  state.currentSession = createStubSession({
    id: user.id,
    email: user.email,
    confirmed_at: user.confirmed_at ?? existing?.confirmed_at ?? null,
    email_confirmed_at: user.email_confirmed_at ?? user.confirmed_at ?? existing?.confirmed_at ?? null,
    user_metadata: { ...metadata },
  });
  persistState();
};
stubApi.seedTable = function seedTable(table, rows) {
  setTableRows(table, rows);
};
stubApi.getTableRows = function getTableRowsPublic(table) {
  return clone(getTableRows(table));
};
stubApi.getRpcCalls = function getRpcCalls() {
  return clone(state.rpcCalls || []);
};
stubApi.getMutationCalls = function getMutationCalls() {
  return clone(state.mutationCalls || []);
};
stubApi.clearMutationCalls = function clearMutationCalls() {
  state.mutationCalls = [];
  persistState();
};
stubApi.getVerificationRequests = function getVerificationRequests() {
  return clone(state.lastVerificationRequests || []);
};
stubApi.clearRpcCalls = function clearRpcCalls() {
  state.rpcCalls = [];
  persistState();
};
if (!Array.isArray(stubApi.mutationFailureQueue)) {
  stubApi.mutationFailureQueue = [];
}
stubApi.failNextMutation = function failNextMutation(entry) {
  if (!entry || typeof entry !== 'object') return;
  stubApi.mutationFailureQueue.push(clone(entry));
};
if (!stubApi.rpcHandlers || typeof stubApi.rpcHandlers !== 'object') {
  stubApi.rpcHandlers = {};
}
stubApi.setRpcHandler = function setRpcHandler(name, handler) {
  if (typeof handler === 'function') {
    stubApi.rpcHandlers[name] = handler;
  } else {
    delete stubApi.rpcHandlers[name];
  }
};
stubApi.clearPersistence = clearPersistedStateStorage;

if (!Array.isArray(stubApi.getUserQueue)) {
  stubApi.getUserQueue = [];
}

globalThis.__supabaseStub = stubApi;

if (typeof stubApi.onReady === 'function') {
  try {
    stubApi.onReady(stubApi);
  } catch (error) {
    console.error('supabase stub onReady error', error);
  }
}
