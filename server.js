import http from 'http';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';
import { gzip } from 'node:zlib';
import { promisify } from 'node:util';
import nodemailer from 'nodemailer';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_CONFIG } from './js/config.js';
import {
  applySeoToHtml,
  buildSeoPayload,
  extractSeoFallbacksFromHtml,
  getSeoLanguage,
  resolveSeoRoute,
} from './functions/_utils/pageSeo.js';
import {
  getPublishedBlogListPage,
  getPublishedBlogPostBySlug,
  hasPublishedHebrewBlogContent,
} from './functions/_utils/blogData.js';
import {
  buildBlogListSeoPayload,
  buildBlogPostSeoPayload,
  createBlogPlaceholderHtml,
  injectWindowPayload,
} from './functions/_utils/blogSeo.js';
import {
  getPublishedServiceOfferBySlug,
  resolveServiceOfferRequest,
} from './functions/_utils/serviceOfferData.js';
import { buildLegacyCarRedirectLocation, isLegacyCarRedirectPath } from './functions/_utils/legacyRedirects.js';
import { buildServiceOfferSeoPayload } from './functions/_utils/serviceOfferSeo.js';
import {
  getSitemapEntries,
  getStaticSitemapEntries,
  renderSitemapXml,
} from './functions/_utils/sitemap.js';
import {
  applySpecialOfferSeoToHtml,
  getPublicSpecialOfferSeo,
} from './functions/_utils/specialOfferSeo.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR_PATH = path.join(__dirname, 'data');
const DATA_FILE_PATH = path.join(DATA_DIR_PATH, 'users.json');
const SPREADSHEET_FILE_PATH = path.join(DATA_DIR_PATH, 'users.csv');
const COMMUNITY_JOURNAL_FILE_PATH = path.join(DATA_DIR_PATH, 'community-journal.json');
const FORM_SUBMISSIONS_FILE_PATH = path.join(DATA_DIR_PATH, 'form-submissions.json');
const NOT_FOUND_PAGE_PATH = path.join(__dirname, '404.html');
const PASSWORD_RESET_URL = process.env.PASSWORD_RESET_URL || 'http://localhost:3000/reset-password';
const PASSWORD_RESET_TOKEN_TTL_MS = Number(process.env.PASSWORD_RESET_TOKEN_TTL_MS || 1000 * 60 * 60);
const BASE_PATH = normalizeBasePath(process.env.BASE_PATH || '/');
const CONTACT_EMAIL = process.env.CONTACT_EMAIL || 'kontakt@wakacjecypr.com';
const SMTP_FROM = process.env.SMTP_FROM || 'WakacjeCypr Quest <no-reply@wakacjecypr.com>';

let mailTransport = null;
let mailTransportInitialized = false;
let supabaseAdminClient = null;

let cachedNotFoundPage = null;
const translationCache = new Map();

function applySecurityHeaders(res) {
  res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://region1.google-analytics.com https://esm.sh https://*.esm.sh https://unpkg.com https://cdn.jsdelivr.net https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://unpkg.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https: blob:; connect-src 'self' https://daoohnbnnowmmcizgvrq.supabase.co https://*.supabase.co wss://daoohnbnnowmmcizgvrq.supabase.co wss://*.supabase.co https://www.google-analytics.com https://region1.google-analytics.com https://esm.sh https://*.esm.sh https://unpkg.com https://*.tile.openstreetmap.org; frame-src 'self' https://docs.google.com; object-src 'none'; base-uri 'self'; form-action 'self'"
  );
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
}

function jsonResponse(res, statusCode, data) {
  const body = JSON.stringify(data);
  applySecurityHeaders(res);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function redirectLegacyCarPage(res, requestUrl) {
  const location = buildLegacyCarRedirectLocation(requestUrl);
  const target = BASE_PATH === '/' ? location : `${BASE_PATH}${location}`;
  applySecurityHeaders(res);
  res.writeHead(301, {
    Location: target,
    'Cache-Control': 'public, max-age=3600',
  });
  res.end();
  return true;
}

function getMailTransport() {
  if (mailTransportInitialized) {
    return mailTransport;
  }
  mailTransportInitialized = true;

  const host = process.env.SMTP_HOST;
  if (!host) {
    console.warn('SMTP_HOST nie został ustawiony – powiadomienia e-mail będą logowane w konsoli.');
    mailTransport = null;
    return mailTransport;
  }

  const port = Number.parseInt(process.env.SMTP_PORT || '', 10);
  const secureEnv = process.env.SMTP_SECURE;
  const secure = secureEnv ? secureEnv === 'true' : port === 465;

  const transportConfig = {
    host,
    secure,
  };

  if (Number.isFinite(port)) {
    transportConfig.port = port;
  }

  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (user && pass) {
    transportConfig.auth = { user, pass };
  }

  mailTransport = nodemailer.createTransport(transportConfig);
  return mailTransport;
}

function escapeHtml(value) {
  if (typeof value !== 'string') {
    return '';
  }
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      case "'":
        return '&#39;';
      default:
        return character;
    }
  });
}

async function sendContactNotification(entry) {
  const isPartnerLead = entry.context === 'advertise-partner';
  const intro = isPartnerLead
    ? 'Otrzymaliśmy nowe zgłoszenie współpracy partnerskiej.'
    : 'Otrzymaliśmy nowe zgłoszenie z formularza kontaktowego.';
  const subject = isPartnerLead
    ? 'Nowe zgłoszenie współpracy partnerskiej'
    : 'Nowe zgłoszenie z formularza kontaktowego';

  const optionalFields = [
    ['Firma / marka / obiekt', entry.service],
    ['Typ partnera', entry.partnerType],
    ['Wybrany pakiet', entry.packageTier],
    ['Telefon / WhatsApp', entry.phone],
    ['Lokalizacja', entry.location],
    ['Strona / social media', entry.website],
    ['Opis usługi', entry.serviceDescription],
    ['Rodzaj wycieczek', entry.tourTypes],
    ['Języki obsługi', entry.tourLanguages],
    ['Obszar działania', entry.tourArea],
    ['Rodzaj obiektu', entry.accommodationType],
    ['Liczba miejsc / skala oferty', entry.accommodationCapacity],
    ['Kategoria miejsca / usługi', entry.localServiceCategory],
    ['Rabat / benefit / oferta', entry.localServiceOffer],
    ['Język interfejsu', entry.language],
  ].filter(([, value]) => typeof value === 'string' && value.trim());

  const textLines = [
    intro,
    `Imię i nazwisko: ${entry.name}`,
    `Adres e-mail: ${entry.email}`,
    `ID zgłoszenia: ${entry.id}`,
    `Data zgłoszenia: ${entry.createdAt}`,
  ];

  optionalFields.forEach(([label, value]) => {
    textLines.splice(textLines.length - 2, 0, `${label}: ${value}`);
  });

  textLines.push('');
  textLines.push('Dodatkowe informacje:');
  textLines.push(entry.message || 'nie podano');
  textLines.push('');

  if (entry.referer) {
    textLines.push(`Strona źródłowa: ${entry.referer}`);
  }
  if (entry.userAgent) {
    textLines.push(`Przeglądarka: ${entry.userAgent}`);
  }

  const text = textLines.join('\n');
  const htmlParts = [
    `<p>${escapeHtml(intro)}</p>`,
    '<ul>',
    `<li><strong>Imię i nazwisko:</strong> ${escapeHtml(entry.name)}</li>`,
    `<li><strong>Adres e-mail:</strong> ${escapeHtml(entry.email)}</li>`,
    `<li><strong>ID zgłoszenia:</strong> ${escapeHtml(entry.id)}</li>`,
    `<li><strong>Data zgłoszenia:</strong> ${escapeHtml(entry.createdAt)}</li>`,
    '</ul>',
  ];

  if (optionalFields.length) {
    htmlParts.push('<ul>');
    optionalFields.forEach(([label, value]) => {
      htmlParts.push(`<li><strong>${escapeHtml(label)}:</strong> ${escapeHtml(value)}</li>`);
    });
    htmlParts.push('</ul>');
  }

  htmlParts.push('<p><strong>Dodatkowe informacje:</strong></p>');
  htmlParts.push(`<p>${escapeHtml(entry.message || 'nie podano').replace(/\n/g, '<br />')}</p>`);

  if (entry.referer) {
    htmlParts.push(`<p><strong>Strona źródłowa:</strong> ${escapeHtml(entry.referer)}</p>`);
  }
  if (entry.userAgent) {
    htmlParts.push(`<p><strong>Przeglądarka:</strong> ${escapeHtml(entry.userAgent)}</p>`);
  }

  const html = htmlParts.join('');

  const transport = getMailTransport();
  if (!transport) {
    console.warn('Powiadomienie e-mail nie zostało wysłane – brak konfiguracji SMTP.');
    console.log(`\n===== Symulowana wiadomość e-mail =====\nDo: ${CONTACT_EMAIL}\nTemat: ${subject}\n\n${text}\n===== Koniec wiadomości =====\n`);
    return;
  }

  await transport.sendMail({
    from: SMTP_FROM,
    to: CONTACT_EMAIL,
    subject,
    text,
    html,
    replyTo: entry.email,
  });
}

async function sendAdminNotificationEmail(params) {
  const to = Array.isArray(params?.to) ? params.to : typeof params?.to === 'string' ? [params.to] : [];
  const subject = typeof params?.subject === 'string' ? params.subject : '';
  const text = typeof params?.text === 'string' ? params.text : '';
  const html = typeof params?.html === 'string' ? params.html : '';

  if (!to.length || !subject || (!text && !html)) {
    throw new Error('Invalid admin notification payload');
  }

  const transport = getMailTransport();
  if (!transport) {
    console.warn('Powiadomienie admina nie zostało wysłane – brak konfiguracji SMTP.');
    console.log(`\n===== Symulowana wiadomość e-mail (admin relay) =====\nDo: ${to.join(', ')}\nTemat: ${subject}\n\n${text}\n===== Koniec wiadomości =====\n`);
    return;
  }

  await transport.sendMail({
    from: SMTP_FROM,
    to: to.join(','),
    subject,
    text,
    html,
  });
}

function getSupabaseAdminClient() {
  if (supabaseAdminClient) return supabaseAdminClient;

  const supabaseUrl = process.env.SUPABASE_URL || SUPABASE_CONFIG.url;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!supabaseUrl || !serviceKey) {
    return null;
  }

  supabaseAdminClient = createClient(supabaseUrl, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  return supabaseAdminClient;
}

async function enqueuePartnerPlusAdminNotification(adminClient, application) {
  if (!adminClient || !application?.id) return false;

  const recordId = String(application.id || '').trim();
  const payload = {
    category: 'partners',
    event: 'partner_plus_application_created',
    record_id: recordId,
    table: 'partner_plus_applications',
    record: application,
  };

  try {
    const { error } = await adminClient.rpc('enqueue_admin_notification', {
      p_category: 'partners',
      p_event: 'partner_plus_application_created',
      p_record_id: recordId,
      p_table_name: 'partner_plus_applications',
      p_payload: payload,
      p_dedupe_key: `partner_plus_application_created:${recordId}`,
    });
    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Nie udało się dodać powiadomienia admina Partner+:', error);
    return false;
  }
}

async function persistPartnerPlusApplication(entry) {
  const adminClient = getSupabaseAdminClient();
  if (!adminClient) {
    throw new Error('Brak SUPABASE_SERVICE_ROLE_KEY dla zapisu zgłoszenia Partner+.');
  }

  const { data, error } = await adminClient
    .from('partner_plus_applications')
    .insert({
      source_context: entry.context || 'advertise-partner',
      workflow_status: 'pending',
      language: entry.language || null,
      partner_type: entry.partnerType || null,
      package_tier: entry.packageTier || null,
      service: entry.service || 'Partner application',
      name: entry.name,
      email: entry.email,
      phone: entry.phone || null,
      location: entry.location || null,
      website: entry.website || null,
      service_description: entry.serviceDescription || null,
      tour_types: entry.tourTypes || null,
      tour_languages: entry.tourLanguages || null,
      tour_area: entry.tourArea || null,
      accommodation_type: entry.accommodationType || null,
      accommodation_capacity: entry.accommodationCapacity || null,
      local_service_category: entry.localServiceCategory || null,
      local_service_offer: entry.localServiceOffer || null,
      message: entry.message || null,
      referer: entry.referer || null,
      user_agent: entry.userAgent || null,
    })
    .select('*')
    .single();

  if (error) throw error;

  if (data?.id) entry.id = data.id;
  if (data?.created_at) entry.createdAt = data.created_at;

  await enqueuePartnerPlusAdminNotification(adminClient, data || {
    ...entry,
    source_context: entry.context || 'advertise-partner',
    partner_type: entry.partnerType || null,
    package_tier: entry.packageTier || null,
    service_description: entry.serviceDescription || null,
    user_agent: entry.userAgent || null,
    created_at: entry.createdAt,
  });

  return data;
}

async function ensureSpreadsheetFile() {
  await fs.mkdir(DATA_DIR_PATH, { recursive: true });
  try {
    await fs.access(SPREADSHEET_FILE_PATH);
  } catch (error) {
    const header = 'id,email,name,createdAt,updatedAt\n';
    await fs.writeFile(SPREADSHEET_FILE_PATH, header, 'utf-8');
  }
}

async function handleAdminNotificationRelay(req, res) {
  try {
    const required = (process.env.ADMIN_NOTIFY_SECRET || '').trim();
    if (required) {
      const provided = (req.headers['x-admin-notify-secret'] || '').toString().trim();
      if (!provided || provided !== required) {
        return jsonResponse(res, 401, { error: 'Unauthorized' });
      }
    }

    const body = await parseRequestBody(req);
    await sendAdminNotificationEmail(body);
    return jsonResponse(res, 200, { ok: true });
  } catch (error) {
    console.error('Błąd podczas wysyłki powiadomienia admina:', error);
    return jsonResponse(res, 500, { error: error?.message || 'Email send failed' });
  }
}

function escapeCsvValue(value) {
  if (value === null || value === undefined) {
    return '';
  }
  const stringValue = String(value);
  if (/[",\n]/.test(stringValue)) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return stringValue;
}

async function appendUserToSpreadsheet(user) {
  const row = [
    user.id,
    user.email,
    user.name ?? '',
    user.createdAt,
    user.updatedAt,
  ]
    .map(escapeCsvValue)
    .join(',');
  await ensureSpreadsheetFile();
  await fs.appendFile(SPREADSHEET_FILE_PATH, `${row}\n`, 'utf-8');
}

async function ensureDataFile() {
  await fs.mkdir(DATA_DIR_PATH, { recursive: true });
  try {
    await fs.access(DATA_FILE_PATH);
  } catch (error) {
    const initialData = { users: [], resetTokens: [] };
    await fs.writeFile(DATA_FILE_PATH, JSON.stringify(initialData, null, 2), 'utf-8');
  }
}

async function ensureCommunityJournalFile() {
  await fs.mkdir(DATA_DIR_PATH, { recursive: true });
  try {
    await fs.access(COMMUNITY_JOURNAL_FILE_PATH);
  } catch (error) {
    const initialData = { entries: [] };
    await fs.writeFile(COMMUNITY_JOURNAL_FILE_PATH, JSON.stringify(initialData, null, 2), 'utf-8');
  }
}

async function ensureFormSubmissionsFile() {
  await fs.mkdir(DATA_DIR_PATH, { recursive: true });
  try {
    await fs.access(FORM_SUBMISSIONS_FILE_PATH);
  } catch (error) {
    await fs.writeFile(FORM_SUBMISSIONS_FILE_PATH, JSON.stringify([], null, 2), 'utf-8');
  }
}

async function readData() {
  await ensureDataFile();
  const file = await fs.readFile(DATA_FILE_PATH, 'utf-8');
  return JSON.parse(file);
}

async function writeData(data) {
  await fs.writeFile(DATA_FILE_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

async function readCommunityJournal() {
  await ensureCommunityJournalFile();
  try {
    const file = await fs.readFile(COMMUNITY_JOURNAL_FILE_PATH, 'utf-8');
    const parsed = JSON.parse(file);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.entries)) {
      return { entries: [] };
    }
    return { entries: parsed.entries };
  } catch (error) {
    console.error('Nie udało się wczytać dziennika podróży:', error);
    return { entries: [] };
  }
}

async function writeCommunityJournal(data) {
  const payload = {
    entries: Array.isArray(data?.entries) ? data.entries : [],
  };
  await fs.writeFile(COMMUNITY_JOURNAL_FILE_PATH, JSON.stringify(payload, null, 2), 'utf-8');
}

async function appendFormSubmission(entry) {
  await ensureFormSubmissionsFile();
  try {
    const raw = await fs.readFile(FORM_SUBMISSIONS_FILE_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    const submissions = Array.isArray(parsed) ? parsed : [];
    submissions.unshift(entry);
    const limited = submissions.slice(0, 500);
    await fs.writeFile(FORM_SUBMISSIONS_FILE_PATH, JSON.stringify(limited, null, 2), 'utf-8');
  } catch (error) {
    console.error('Nie udało się zapisać zgłoszenia formularza:', error);
  }
}

async function parseRequestBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  if (!chunks.length) {
    return {};
  }
  const raw = Buffer.concat(chunks).toString('utf-8');
  if (!raw) {
    return {};
  }
  const contentType = typeof req.headers['content-type'] === 'string' ? req.headers['content-type'] : '';

  if (contentType.includes('application/x-www-form-urlencoded')) {
    const params = new URLSearchParams(raw);
    return Object.fromEntries(params.entries());
  }

  if (!contentType || contentType.includes('application/json')) {
    try {
      return JSON.parse(raw);
    } catch (error) {
      throw new Error('INVALID_JSON');
    }
  }

  if (contentType.includes('text/plain')) {
    return { text: raw };
  }

  throw new Error('INVALID_JSON');
}

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function validatePassword(password) {
  return typeof password === 'string' && password.length >= 8;
}

function sanitizeUser(user) {
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

function createToken() {
  return crypto.randomBytes(32).toString('hex');
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  if (typeof storedHash !== 'string' || !storedHash.includes(':')) {
    return false;
  }
  const [salt, originalHash] = storedHash.split(':');
  const candidateHash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
  return crypto.timingSafeEqual(Buffer.from(originalHash, 'hex'), Buffer.from(candidateHash, 'hex'));
}

async function sendPasswordResetEmail(email, token) {
  const resetLink = `${PASSWORD_RESET_URL}?token=${token}`;
  const message = `\n===== Symulowana wiadomość e-mail =====\nDo: ${email}\nTemat: Resetowanie hasła - AppGPT\n\nKliknij w poniższy link, aby ustawić nowe hasło:\n${resetLink}\n\nJeśli to nie Ty zainicjowałeś reset, zignoruj tę wiadomość.\n===== Koniec wiadomości =====\n`;
  console.info(message);
}

async function handleRegister(req, res) {
  try {
    const body = await parseRequestBody(req);
    const { email, password, name } = body || {};

    if (!email || typeof email !== 'string') {
      return jsonResponse(res, 400, { error: 'Adres e-mail jest wymagany.' });
    }
    if (!validatePassword(password)) {
      return jsonResponse(res, 400, { error: 'Hasło musi składać się z co najmniej 8 znaków.' });
    }

    const normalizedEmail = normalizeEmail(email);
    const data = await readData();

    if (data.users.some((user) => user.email === normalizedEmail)) {
      return jsonResponse(res, 409, { error: 'Użytkownik z takim adresem e-mail już istnieje.' });
    }

    const passwordHash = hashPassword(password);
    const now = new Date().toISOString();
    const user = {
      id: crypto.randomUUID(),
      email: normalizedEmail,
      name: typeof name === 'string' && name.trim() ? name.trim() : null,
      passwordHash,
      createdAt: now,
      updatedAt: now,
    };

    data.users.push(user);
    await writeData(data);
    await appendUserToSpreadsheet(user);
    return jsonResponse(res, 201, { user: sanitizeUser(user) });
  } catch (error) {
    if (error.message === 'INVALID_JSON') {
      return jsonResponse(res, 400, { error: 'Niepoprawny format JSON.' });
    }
    console.error('Błąd rejestracji użytkownika:', error);
    return jsonResponse(res, 500, { error: 'Wystąpił błąd podczas rejestracji.' });
  }
}

async function handleLogin(req, res) {
  try {
    const body = await parseRequestBody(req);
    const { email, password } = body || {};

    if (!email || typeof email !== 'string' || typeof password !== 'string') {
      return jsonResponse(res, 400, { error: 'Adres e-mail i hasło są wymagane.' });
    }

    const normalizedEmail = normalizeEmail(email);
    const data = await readData();
    const user = data.users.find((candidate) => candidate.email === normalizedEmail);

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return jsonResponse(res, 401, { error: 'Nieprawidłowy e-mail lub hasło.' });
    }

    return jsonResponse(res, 200, { user: sanitizeUser(user) });
  } catch (error) {
    if (error.message === 'INVALID_JSON') {
      return jsonResponse(res, 400, { error: 'Niepoprawny format JSON.' });
    }
    console.error('Błąd logowania:', error);
    return jsonResponse(res, 500, { error: 'Wystąpił błąd podczas logowania.' });
  }
}

async function handlePasswordResetRequest(req, res) {
  try {
    const body = await parseRequestBody(req);
    const { email } = body || {};

    if (!email || typeof email !== 'string') {
      return jsonResponse(res, 400, { error: 'Adres e-mail jest wymagany.' });
    }

    const normalizedEmail = normalizeEmail(email);
    const data = await readData();
    const user = data.users.find((candidate) => candidate.email === normalizedEmail);

    if (user) {
      const token = createToken();
      const expiresAt = new Date(Date.now() + PASSWORD_RESET_TOKEN_TTL_MS).toISOString();

      data.resetTokens = data.resetTokens.filter((entry) => entry.userId !== user.id);
      data.resetTokens.push({ token, userId: user.id, expiresAt });
      await writeData(data);

      try {
        await sendPasswordResetEmail(user.email, token);
      } catch (emailError) {
        console.error('Nie udało się wysłać wiadomości resetującej hasło:', emailError);
      }
    }

    return jsonResponse(res, 200, {
      message: 'Jeśli konto istnieje, wiadomość z instrukcją resetu została wysłana.',
    });
  } catch (error) {
    if (error.message === 'INVALID_JSON') {
      return jsonResponse(res, 400, { error: 'Niepoprawny format JSON.' });
    }
    console.error('Błąd podczas inicjowania resetowania hasła:', error);
    return jsonResponse(res, 500, { error: 'Wystąpił błąd podczas przetwarzania prośby.' });
  }
}

async function handlePasswordResetConfirm(req, res) {
  try {
    const body = await parseRequestBody(req);
    const { token, password } = body || {};

    if (!token || typeof token !== 'string') {
      return jsonResponse(res, 400, { error: 'Token resetu jest wymagany.' });
    }
    if (!validatePassword(password)) {
      return jsonResponse(res, 400, { error: 'Hasło musi składać się z co najmniej 8 znaków.' });
    }

    const data = await readData();
    const tokenIndex = data.resetTokens.findIndex((entry) => entry.token === token);

    if (tokenIndex === -1) {
      return jsonResponse(res, 400, { error: 'Nieprawidłowy lub wygasły token.' });
    }

    const tokenEntry = data.resetTokens[tokenIndex];
    if (new Date(tokenEntry.expiresAt).getTime() < Date.now()) {
      data.resetTokens.splice(tokenIndex, 1);
      await writeData(data);
      return jsonResponse(res, 400, { error: 'Nieprawidłowy lub wygasły token.' });
    }

    const user = data.users.find((candidate) => candidate.id === tokenEntry.userId);
    if (!user) {
      data.resetTokens.splice(tokenIndex, 1);
      await writeData(data);
      return jsonResponse(res, 400, { error: 'Nieprawidłowy lub wygasły token.' });
    }

    user.passwordHash = hashPassword(password);
    user.updatedAt = new Date().toISOString();
    data.resetTokens.splice(tokenIndex, 1);
    await writeData(data);

    return jsonResponse(res, 200, { message: 'Hasło zostało zresetowane.' });
  } catch (error) {
    if (error.message === 'INVALID_JSON') {
      return jsonResponse(res, 400, { error: 'Niepoprawny format JSON.' });
    }
    console.error('Błąd podczas resetowania hasła:', error);
    return jsonResponse(res, 500, { error: 'Wystąpił błąd podczas resetowania hasła.' });
  }
}

const routes = {
  'POST /api/register': handleRegister,
  'POST /api/login': handleLogin,
  'POST /api/password-reset/request': handlePasswordResetRequest,
  'POST /api/password-reset/confirm': handlePasswordResetConfirm,
  'GET /api/community/journal': handleListCommunityJournal,
  'POST /api/community/journal': handleCreateCommunityJournal,
  'GET /api/community/journal/stream': handleCommunityJournalStream,
  'POST /api/forms/coupon-search': handleCouponSearchForm,
  'POST /api/forms/contact': handleContactForm,
  'POST /api/notifications/admin': handleAdminNotificationRelay,
};

const journalStreamClients = new Set();

function broadcastJournalEvent(event, data) {
  if (!journalStreamClients.size) {
    return;
  }

  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;

  for (const client of journalStreamClients) {
    const { res, heartbeat } = client;
    try {
      res.write(payload);
    } catch (error) {
      clearInterval(heartbeat);
      journalStreamClients.delete(client);
    }
  }
}

async function handleListCommunityJournal(req, res) {
  try {
    const data = await readCommunityJournal();
    return jsonResponse(res, 200, { entries: data.entries });
  } catch (error) {
    console.error('Błąd podczas odczytywania wpisów dziennika:', error);
    return jsonResponse(res, 500, { error: 'Nie udało się pobrać wpisów dziennika.' });
  }
}

function sanitizeJournalString(value, { maxLength } = {}) {
  if (typeof value !== 'string') {
    return '';
  }
  const trimmed = value.trim();
  if (!maxLength || trimmed.length <= maxLength) {
    return trimmed;
  }
  return trimmed.slice(0, maxLength);
}

async function handleCreateCommunityJournal(req, res) {
  try {
    const body = await parseRequestBody(req);
    const title = sanitizeJournalString(body?.title, { maxLength: 200 });
    const notes = sanitizeJournalString(body?.notes, { maxLength: 4000 });
    if (!notes) {
      return jsonResponse(res, 400, { error: 'Treść wpisu jest wymagana.' });
    }

    const photoDataUrl = typeof body?.photoDataUrl === 'string' ? body.photoDataUrl : null;
    const now = new Date().toISOString();
    const entry = {
      id: `journal-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`,
      title,
      notes,
      photoDataUrl,
      createdAt: now,
      updatedAt: now,
      userKey:
        typeof body?.userKey === 'string' && body.userKey.trim() ? body.userKey.trim() : null,
      username:
        typeof body?.username === 'string' && body.username.trim()
          ? body.username.trim()
          : 'Podróżnik',
      likedBy: [],
      comments: [],
    };

    const data = await readCommunityJournal();
    const entries = Array.isArray(data.entries) ? data.entries : [];
    await writeCommunityJournal({ entries: [entry, ...entries] });
    broadcastJournalEvent('journal-entry-created', { entry });

    return jsonResponse(res, 201, { entry });
  } catch (error) {
    if (error.message === 'INVALID_JSON') {
      return jsonResponse(res, 400, { error: 'Niepoprawny format JSON.' });
    }
    console.error('Błąd podczas zapisywania wpisu w dzienniku:', error);
    return jsonResponse(res, 500, { error: 'Nie udało się zapisać wpisu w dzienniku.' });
  }
}

function buildRedirectTarget(targetPath) {
  if (!targetPath) {
    return '/';
  }
  try {
    const url = new URL(targetPath, 'http://localhost');
    return `${url.pathname}${url.search}`;
  } catch (error) {
    return targetPath;
  }
}

async function handleCouponSearchForm(req, res) {
  try {
    const body = await parseRequestBody(req);
    const couponQuery = typeof body?.coupon === 'string' ? body.coupon.trim() : '';
    const language = typeof body?.lang === 'string' ? body.lang.trim() : null;
    const now = new Date().toISOString();

    await appendFormSubmission({
      id: `coupon-search-${Date.now()}`,
      type: 'coupon-search',
      coupon: couponQuery,
      language,
      userAgent: req.headers['user-agent'] || null,
      referer: req.headers.referer || null,
      createdAt: now,
    });

    const redirectUrl = couponQuery
      ? `/kupon.html?coupon=${encodeURIComponent(couponQuery)}`
      : '/kupon.html';

    if ((req.headers.accept || '').includes('application/json')) {
      return jsonResponse(res, 200, { redirectUrl });
    }

    applySecurityHeaders(res);
    res.writeHead(303, {
      Location: redirectUrl,
      'Cache-Control': 'no-cache',
    });
    res.end();
  } catch (error) {
    if (error.message === 'INVALID_JSON') {
      return jsonResponse(res, 400, { error: 'Niepoprawny format danych formularza.' });
    }
    console.error('Błąd podczas obsługi wyszukiwarki kuponów:', error);
    return jsonResponse(res, 500, { error: 'Nie udało się przekierować wyszukiwarki kuponów.' });
  }
}

function sanitizeContactField(value, { maxLength }) {
  if (typeof value !== 'string') {
    return '';
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return '';
  }
  if (maxLength && trimmed.length > maxLength) {
    return trimmed.slice(0, maxLength);
  }
  return trimmed;
}

async function handleContactForm(req, res) {
  try {
    const body = await parseRequestBody(req);
    const name = sanitizeContactField(body?.name, { maxLength: 120 });
    const email = normalizeEmail(body?.email || '');
    const message = sanitizeContactField(body?.message, { maxLength: 2000 });
    const service = sanitizeContactField(body?.service, { maxLength: 120 });
    const language = sanitizeContactField(body?.lang, { maxLength: 10 });
    const context = sanitizeContactField(body?.context, { maxLength: 60 });
    const partnerType = sanitizeContactField(body?.partner_type, { maxLength: 40 });
    const packageTier = sanitizeContactField(body?.package_tier, { maxLength: 40 });
    const phone = sanitizeContactField(body?.phone, { maxLength: 80 });
    const location = sanitizeContactField(body?.location, { maxLength: 140 });
    const website = sanitizeContactField(body?.website, { maxLength: 240 });
    const serviceDescription = sanitizeContactField(body?.service_description, { maxLength: 1500 });
    const tourTypes = sanitizeContactField(body?.tour_types, { maxLength: 240 });
    const tourLanguages = sanitizeContactField(body?.tour_languages, { maxLength: 240 });
    const tourArea = sanitizeContactField(body?.tour_area, { maxLength: 240 });
    const accommodationType = sanitizeContactField(body?.accommodation_type, { maxLength: 140 });
    const accommodationCapacity = sanitizeContactField(body?.accommodation_capacity, { maxLength: 140 });
    const localServiceCategory = sanitizeContactField(body?.local_service_category, { maxLength: 180 });
    const localServiceOffer = sanitizeContactField(body?.local_service_offer, { maxLength: 240 });

    if (!name || !email) {
      const acceptHeader = req.headers.accept || '';
      if (acceptHeader.includes('application/json')) {
        return jsonResponse(res, 422, { error: 'Wypełnij imię i adres e-mail.' });
      }
      const referer = req.headers.referer ? buildRedirectTarget(req.headers.referer) : null;
      const target = referer ? `${referer}${referer.includes('?') ? '&' : '?'}error=1` : '/index.html?error=1';
      applySecurityHeaders(res);
      res.writeHead(303, {
        Location: target,
        'Cache-Control': 'no-cache',
      });
      res.end();
      return;
    }

    const isPartnerLead = context === 'advertise-partner';
    if (isPartnerLead && (!partnerType || !packageTier || !service || !location || !serviceDescription)) {
      const acceptHeader = req.headers.accept || '';
      if (acceptHeader.includes('application/json')) {
        return jsonResponse(res, 422, { error: 'Wypełnij wymagane pola zgłoszenia partnera.' });
      }
      const referer = req.headers.referer ? buildRedirectTarget(req.headers.referer) : null;
      const target = referer ? `${referer}${referer.includes('?') ? '&' : '?'}error=1` : '/advertise.html?error=1';
      applySecurityHeaders(res);
      res.writeHead(303, {
        Location: target,
        'Cache-Control': 'no-cache',
      });
      res.end();
      return;
    }

    const entry = {
      id: `contact-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`,
      type: 'contact',
      name,
      email,
      message: message || null,
      service: service || null,
      language: language || null,
      context: context || null,
      partnerType: partnerType || null,
      packageTier: packageTier || null,
      phone: phone || null,
      location: location || null,
      website: website || null,
      serviceDescription: serviceDescription || null,
      tourTypes: tourTypes || null,
      tourLanguages: tourLanguages || null,
      tourArea: tourArea || null,
      accommodationType: accommodationType || null,
      accommodationCapacity: accommodationCapacity || null,
      localServiceCategory: localServiceCategory || null,
      localServiceOffer: localServiceOffer || null,
      userAgent: req.headers['user-agent'] || null,
      referer: req.headers.referer || null,
      createdAt: new Date().toISOString(),
    };

    if (isPartnerLead) {
      await persistPartnerPlusApplication(entry);
    } else {
      await appendFormSubmission(entry);
    }

    await sendContactNotification(entry);

    const acceptHeader = req.headers.accept || '';
    if (acceptHeader.includes('application/json')) {
      return jsonResponse(res, 200, {
        ok: true,
        message: 'Dziękujemy za zgłoszenie. Skontaktujemy się wkrótce.',
        application_id: isPartnerLead ? entry.id : null,
      });
    }

    const referer = req.headers.referer ? buildRedirectTarget(req.headers.referer) : null;
    const target = referer ? `${referer}${referer.includes('?') ? '&' : '?'}success=1` : '/index.html?success=1';
    applySecurityHeaders(res);
    res.writeHead(303, {
      Location: target,
      'Cache-Control': 'no-cache',
    });
    res.end();
  } catch (error) {
    if (error.message === 'INVALID_JSON') {
      const acceptHeader = req.headers.accept || '';
      if (acceptHeader.includes('application/json')) {
        return jsonResponse(res, 400, { error: 'Niepoprawny format danych formularza.' });
      }
      const referer = req.headers.referer ? buildRedirectTarget(req.headers.referer) : null;
      const target = referer ? `${referer}${referer.includes('?') ? '&' : '?'}error=1` : '/index.html?error=1';
      applySecurityHeaders(res);
      res.writeHead(303, {
        Location: target,
        'Cache-Control': 'no-cache',
      });
      res.end();
      return;
    }
    console.error('Błąd podczas wysyłania formularza kontaktowego:', error);
    if ((req.headers.accept || '').includes('application/json')) {
      return jsonResponse(res, 500, { error: 'Nie udało się wysłać formularza kontaktowego.' });
    }
    applySecurityHeaders(res);
    res.writeHead(303, {
      Location: '/index.html?error=1',
      'Cache-Control': 'no-cache',
    });
    res.end();
  }
}

function handleCommunityJournalStream(req, res) {
  applySecurityHeaders(res);
  if (req.httpVersionMajor < 2) {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    });
  } else {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
    });
  }

  res.write('retry: 5000\n\n');

  const heartbeat = setInterval(() => {
    try {
      res.write(`event: heartbeat\ndata: ${Date.now()}\n\n`);
    } catch (error) {
      clearInterval(heartbeat);
      res.end();
    }
  }, 30000);

  const client = { res, heartbeat };
  journalStreamClients.add(client);

  req.on('close', () => {
    clearInterval(heartbeat);
    journalStreamClients.delete(client);
  });
}

function resolveRoute(method, pathname) {
  const normalizedMethod = method.toUpperCase();
  const directKey = `${normalizedMethod} ${pathname}`;
  if (routes[directKey]) {
    return routes[directKey];
  }

  if (BASE_PATH !== '/' && pathname.startsWith(`${BASE_PATH}/`)) {
    const alternativeKey = `${normalizedMethod} ${pathname.slice(BASE_PATH.length)}`;
    if (routes[alternativeKey]) {
      return routes[alternativeKey];
    }
  }

  return null;
}

async function serveSitemap(req, res) {
  const runtimeEnv = getBlogRuntimeEnv();
  let body = '';
  try {
    body = renderSitemapXml(await getSitemapEntries(runtimeEnv));
  } catch (error) {
    console.error('Nie udało się wygenerować dynamicznego sitemap:', error);
    body = renderSitemapXml(getStaticSitemapEntries());
  }

  applySecurityHeaders(res);
  res.writeHead(200, {
    'Content-Type': 'application/xml; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'public, max-age=900',
  });

  if (req.method === 'HEAD') {
    res.end();
    return;
  }

  res.end(body);
}

function createServer() {
  return http.createServer(async (req, res) => {
    if (!req.url || !req.method) {
      return jsonResponse(res, 400, { error: 'Nieobsługiwane żądanie.' });
    }

    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

    const isHealthRequest =
      url.pathname === '/health' || (BASE_PATH !== '/' && url.pathname === `${BASE_PATH}/health`);
    const sitemapPath = BASE_PATH === '/' ? '/sitemap.xml' : `${BASE_PATH}/sitemap.xml`;

    if ((req.method === 'GET' || req.method === 'HEAD') && isHealthRequest) {
      if (req.method === 'HEAD') {
        const body = JSON.stringify({ status: 'ok' });
        applySecurityHeaders(res);
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Length': Buffer.byteLength(body),
        });
        res.end();
        return;
      }

      return jsonResponse(res, 200, { status: 'ok' });
    }

    if ((req.method === 'GET' || req.method === 'HEAD') && (url.pathname === '/sitemap.xml' || url.pathname === sitemapPath)) {
      await serveSitemap(req, res);
      return;
    }

    const faviconPath = BASE_PATH === '/' ? '/favicon.ico' : `${BASE_PATH}/favicon.ico`;
    if ((req.method === 'GET' || req.method === 'HEAD') && (url.pathname === '/favicon.ico' || url.pathname === faviconPath)) {
      applySecurityHeaders(res);
      res.writeHead(204, {
        'Cache-Control': 'public, max-age=86400',
      });
      res.end();
      return;
    }

    const relativeLegacyPath = extractPathRelativeToBase(url.pathname);
    const legacyPathname = relativeLegacyPath === null ? '' : `/${relativeLegacyPath}`;
    if ((req.method === 'GET' || req.method === 'HEAD') && (legacyPathname === '/he' || legacyPathname.startsWith('/he/'))) {
      const target = new URL('/', `${url.protocol}//${url.host}`);
      target.searchParams.set('lang', 'en');
      res.writeHead(302, {
        Location: `${target.pathname}${target.search}`,
        'Cache-Control': 'public, max-age=0, must-revalidate',
      });
      res.end();
      return;
    }
    if ((req.method === 'GET' || req.method === 'HEAD') && isLegacyCarRedirectPath(legacyPathname)) {
      redirectLegacyCarPage(res, url);
      return;
    }

    const handler = resolveRoute(req.method, url.pathname);

    if (handler) {
      return handler(req, res);
    }

    if (req.method === 'GET' || req.method === 'HEAD') {
      const servedBlog = await tryServeBlogPage(req, url, res);
      if (servedBlog) {
        return;
      }

      const servedServiceOffer = await tryServeServiceOfferPage(req, url, res);
      if (servedServiceOffer) {
        return;
      }

      const servedSpecialOfferLanding = await tryServeSpecialOfferLandingPage(req, url, res);
      if (servedSpecialOfferLanding) {
        return;
      }

      const served = await tryServeStaticFile(req, url, res);
      if (served) {
        return;
      }
      await serveNotFoundPage(req, res);
      return;
    }

    return jsonResponse(res, 404, { error: 'Endpoint nie istnieje.' });
  });
}

export async function start() {
  await ensureSpreadsheetFile();
  await ensureDataFile();
  await ensureCommunityJournalFile();
  await ensureFormSubmissionsFile();
  const port = process.env.PORT !== undefined ? Number(process.env.PORT) : 3001;
  const server = createServer();
  return new Promise((resolve) => {
    server.listen(port, () => {
      const address = server.address();
      const actualPort = typeof address === 'object' && address ? address.port : port;
      console.log(`Serwer API uruchomiony na porcie ${actualPort}`);
      resolve(server);
    });
  });
}

export { createServer, ensureDataFile };

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  start();
}
function normalizeBasePath(candidate) {
  if (!candidate) {
    return '/';
  }
  let basePath = candidate.trim();
  if (!basePath.startsWith('/')) {
    basePath = `/${basePath}`;
  }
  if (basePath.length > 1 && basePath.endsWith('/')) {
    basePath = basePath.slice(0, -1);
  }
  return basePath || '/';
}

function isWithinBasePath(pathname) {
  if (BASE_PATH === '/') {
    return true;
  }
  return pathname === BASE_PATH || pathname.startsWith(`${BASE_PATH}/`);
}

function extractPathRelativeToBase(pathname) {
  if (BASE_PATH === '/') {
    if (!pathname || pathname === '/') {
      return '';
    }
    return pathname.slice(1);
  }

  if (pathname === BASE_PATH || pathname === `${BASE_PATH}/`) {
    return '';
  }

  if (pathname.startsWith(`${BASE_PATH}/`)) {
    return pathname.slice(BASE_PATH.length + 1);
  }

  return null;
}

function getMimeType(filePath) {
  const extension = path.extname(filePath).toLowerCase();
  switch (extension) {
    case '.html':
      return 'text/html; charset=utf-8';
    case '.css':
      return 'text/css; charset=utf-8';
    case '.js':
      return 'application/javascript; charset=utf-8';
    case '.webmanifest':
      return 'application/manifest+json; charset=utf-8';
    case '.json':
      return 'application/json; charset=utf-8';
    case '.png':
      return 'image/png';
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.svg':
      return 'image/svg+xml';
    case '.ico':
      return 'image/x-icon';
    case '.woff':
      return 'font/woff';
    case '.woff2':
      return 'font/woff2';
    default:
      return 'application/octet-stream';
  }
}

const gzipStaticBody = promisify(gzip);

// Only public static, compressible responses are eligible. Auth/API responses
// and already-compressed binary assets keep their existing behavior.
function acceptsStaticGzip(header) {
  const qualities = new Map();
  for (const entry of String(header || '').split(',')) {
    const [encoding, ...parameters] = entry.trim().toLowerCase().split(';');
    if (!encoding) continue;
    const q = parameters.find(parameter => /^\s*q\s*=/.test(parameter));
    const value = q === undefined ? '1' : q.split('=')[1].trim();
    const quality = /^(?:0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.test(value) ? Number(value) : 0;
    qualities.set(encoding.trim(), quality);
  }
  return (qualities.get('gzip') ?? qualities.get('*') ?? 0) > 0;
}

async function serveStaticAsset(req, res, filePath, stats = null) {
  const fileStats = stats ?? (await fs.stat(filePath));
  if (fileStats.isDirectory()) {
    return false;
  }

  const mimeType = getMimeType(filePath);
  const shouldNoCache =
    mimeType.startsWith('text/html') ||
    filePath.endsWith(`${path.sep}sw.js`) ||
    filePath.endsWith('.webmanifest');
  let body = null;
  let contentLength = fileStats.size;

  if (mimeType.startsWith('text/html')) {
    const html = await fs.readFile(filePath, 'utf-8');
    body = await localizeHtmlForRequest(filePath, html, req.url);
    contentLength = Buffer.byteLength(body);
  }

  const headers = {
    'Content-Type': mimeType,
    'Content-Length': contentLength,
    'Cache-Control': shouldNoCache ? 'no-cache' : 'public, max-age=31536000, immutable',
  };

  const compressible = contentLength >= 1024
    && /^(?:text\/|application\/(?:javascript|json|manifest\+json)(?:;|$)|image\/svg\+xml(?:;|$))/.test(mimeType);
  if (compressible) {
    headers.Vary = 'Accept-Encoding';
    if (acceptsStaticGzip(req.headers['accept-encoding'])) {
      const original = body === null ? await fs.readFile(filePath) : Buffer.from(body, 'utf8');
      body = await gzipStaticBody(original);
      if (body.length < original.length) {
        headers['Content-Encoding'] = 'gzip';
        headers['Content-Length'] = body.length;
      } else {
        body = original;
      }
    }
  }

  applySecurityHeaders(res);
  res.writeHead(200, headers);

  if (req.method === 'HEAD') {
    res.end();
    return true;
  }

  if (body !== null) {
    res.end(body);
    return true;
  }

  const file = await fs.readFile(filePath);
  res.end(file);
  return true;
}

async function loadTranslationsFile(language) {
  const cacheKey = ['en', 'pl', 'he'].includes(language) ? language : 'en';
  if (translationCache.has(cacheKey)) {
    return translationCache.get(cacheKey);
  }

  try {
    const translationsPath = path.join(__dirname, 'translations', `${cacheKey}.json`);
    const raw = await fs.readFile(translationsPath, 'utf-8');
    const parsed = JSON.parse(raw);
    translationCache.set(cacheKey, parsed);
    return parsed;
  } catch (error) {
    console.warn(`Nie udało się wczytać tłumaczeń SEO dla języka ${cacheKey}:`, error);
    translationCache.set(cacheKey, {});
    return {};
  }
}

async function localizeHtmlForRequest(filePath, html, requestUrl) {
  let url = null;
  try {
    url = new URL(requestUrl || '/index.html', 'http://localhost');
  } catch (_) {
    url = new URL('/index.html', 'http://localhost');
  }

  let seoPathname = url.pathname;
  if (BASE_PATH !== '/' && seoPathname.startsWith(`${BASE_PATH}/`)) {
    seoPathname = seoPathname.slice(BASE_PATH.length) || '/';
  } else if (BASE_PATH !== '/' && seoPathname === BASE_PATH) {
    seoPathname = '/';
  }

  const route = resolveSeoRoute(seoPathname);
  if (!route) {
    return html;
  }

  const relativePath = `/${path.relative(__dirname, filePath).replace(/\\/g, '/')}`;
  if (relativePath !== route.htmlPath) {
    return html;
  }

  const heSeo = {
    pageKey: route.seoPage,
    pathname: seoPathname,
  };
  const language = getSeoLanguage(url, heSeo);
  const translations = await loadTranslationsFile(language);
  const seoPayload = buildSeoPayload({
    route,
    language,
    requestPathname: seoPathname,
    requestSearch: url.search,
    translations,
    fallbackSeo: extractSeoFallbacksFromHtml(html),
    heSeo,
  });

  return applySeoToHtml(html, seoPayload);
}

function getBlogRuntimeEnv() {
  const supabaseUrl = process.env.SUPABASE_URL || SUPABASE_CONFIG.url;
  const anonKey = process.env.SUPABASE_ANON_KEY || SUPABASE_CONFIG.anonKey;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || anonKey;

  return {
    SUPABASE_URL: supabaseUrl,
    SUPABASE_ANON_KEY: anonKey,
    SUPABASE_SERVICE_ROLE_KEY: serviceKey,
  };
}

function getServiceOfferRuntimeEnv() {
  return getBlogRuntimeEnv();
}

function getSpecialOfferPublicSeoRuntimeEnv() {
  return {
    SUPABASE_URL: process.env.SUPABASE_URL || SUPABASE_CONFIG.url,
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY || SUPABASE_CONFIG.anonKey,
  };
}

function resolveBlogRequest(pathname) {
  const relativePath = extractPathRelativeToBase(pathname);
  if (relativePath === null) {
    return null;
  }

  const normalized = String(relativePath || '').trim().replace(/^\/+|\/+$/g, '');
  if (normalized === 'blog' || normalized === 'blog.html' || normalized === 'blog/index.html') {
    return { kind: 'list' };
  }

  if (!normalized.startsWith('blog/')) {
    return null;
  }

  const slug = normalized.slice('blog/'.length).trim().replace(/^\/+|\/+$/g, '');
  if (!slug || slug === 'index.html' || slug.includes('/')) {
    return null;
  }

  return { kind: 'post', slug };
}

function resolveSpecialOfferRequest(pathname) {
  const relativePath = extractPathRelativeToBase(pathname);
  if (relativePath === null) {
    return null;
  }

  const normalized = String(relativePath || '').trim().replace(/^\/+|\/+$/g, '');
  if (!normalized.startsWith('special-offers/')) {
    return null;
  }

  const slug = normalized.slice('special-offers/'.length).trim().replace(/^\/+|\/+$/g, '');
  if (!slug || slug.includes('/')) {
    return null;
  }

  return { slug };
}

async function loadBlogTemplate(templateName, fallbackHtml) {
  try {
    const templatePath = path.join(__dirname, templateName);
    return await fs.readFile(templatePath, 'utf-8');
  } catch (error) {
    if (error?.code !== 'ENOENT') {
      console.error(`Nie udało się odczytać szablonu bloga ${templateName}:`, error);
    }
    return fallbackHtml;
  }
}

function addBodyAttributes(html, attributes = {}) {
  const entries = Object.entries(attributes)
    .map(([key, value]) => `${key}="${String(value).replace(/"/g, '&quot;')}"`)
    .join(' ');
  if (!entries) {
    return html;
  }
  return String(html || '').replace(/<body\b([^>]*)>/i, `<body$1 ${entries}>`);
}

async function serveBlogHtml(req, res, html, statusCode = 200) {
  const body = typeof html === 'string' ? html : '';
  applySecurityHeaders(res);
  res.writeHead(statusCode, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-cache',
  });

  if (req.method === 'HEAD') {
    res.end();
    return true;
  }

  res.end(body);
  return true;
}

async function tryServeBlogPage(req, url, res) {
  const blogRoute = resolveBlogRequest(url.pathname);
  if (!blogRoute) {
    return false;
  }

  const fallbackSeoLanguage = getSeoLanguage(url, {
    pageKey: blogRoute.kind === 'list' ? 'blog' : 'blogPost',
    pathname: url.pathname,
  });
  const requestedLanguage = String(url.searchParams.get('lang') || fallbackSeoLanguage).trim().toLowerCase().split('-')[0];
  let language = requestedLanguage === 'he' ? 'he' : fallbackSeoLanguage;
  const runtimeEnv = getBlogRuntimeEnv();

  if (blogRoute.kind === 'list') {
    let hasHebrewBlogContent = false;
    try {
      hasHebrewBlogContent = await hasPublishedHebrewBlogContent(runtimeEnv);
    } catch (error) {
      console.error('Nie udało się sprawdzić dostępności hebrajskiego bloga:', error);
    }
    const seoLanguage = getSeoLanguage(url, {
      pageKey: 'blog',
      pathname: url.pathname,
      recordReady: hasHebrewBlogContent,
    });
    const forceEnglishFallback = requestedLanguage === 'he' && !hasHebrewBlogContent;
    if (forceEnglishFallback) {
      language = 'en';
    }

    const page = Math.max(1, Number.parseInt(url.searchParams.get('page') || '1', 10) || 1);
    const category = String(url.searchParams.get('category') || '').trim();
    const tag = String(url.searchParams.get('tag') || '').trim();
    const featured = String(url.searchParams.get('featured') || '').trim() === '1';
    const templateHtml = await loadBlogTemplate(
      'blog.html',
      createBlogPlaceholderHtml({ language, kind: 'list' })
    );

    let preload = {
      language,
      items: [],
      page,
      pageSize: 12,
      totalCount: 0,
      filter: {
        featured,
        category,
        tag,
      },
    };
    try {
      preload = {
        language,
        ...(await getPublishedBlogListPage(runtimeEnv, {
          language,
          page,
          category,
          tag,
          featured,
        })),
      };
    } catch (error) {
      console.error('Nie udało się wczytać listy bloga na lokalnym serwerze:', error);
    }

    let html = injectWindowPayload(templateHtml, '__BLOG_LIST__', preload);
    if (!hasHebrewBlogContent) {
      html = addBodyAttributes(html, {
        ...(forceEnglishFallback ? { 'data-force-language': 'en' } : {}),
        'data-disable-hidden-language': 'true',
      });
    }
    html = applySeoToHtml(
      html,
      buildBlogListSeoPayload({
        language: forceEnglishFallback ? 'en' : seoLanguage,
        requestPathname: url.pathname,
        requestSearch: url.search,
        heAvailable: hasHebrewBlogContent,
      })
    );

    return serveBlogHtml(req, res, html, 200);
  }

  const templateHtml = await loadBlogTemplate(
    'blog-post.html',
    createBlogPlaceholderHtml({ language, kind: 'post' })
  );

  let post = null;
  let statusCode = 200;
  let forcedEnglishFallback = false;

  try {
    post = await getPublishedBlogPostBySlug(runtimeEnv, {
      language,
      slug: blogRoute.slug,
    });
    if (!post && language === 'he') {
      language = 'en';
      forcedEnglishFallback = true;
      post = await getPublishedBlogPostBySlug(runtimeEnv, {
        language,
        slug: blogRoute.slug,
      });
    }
    if (!post) {
      statusCode = 404;
    }
  } catch (error) {
    console.error(`Nie udało się wczytać wpisu bloga "${blogRoute.slug}" na lokalnym serwerze:`, error);
    statusCode = 500;
  }

  let html = injectWindowPayload(templateHtml, '__BLOG_POST__', {
    language,
    slug: blogRoute.slug,
    post,
  });
  if (forcedEnglishFallback) {
    html = addBodyAttributes(html, {
      'data-force-language': 'en',
      'data-disable-hidden-language': 'true',
    });
  }
  const seoLanguage = getSeoLanguage(url, {
    pageKey: 'blogPost',
    pathname: url.pathname,
    recordReady: language === 'he' && Boolean(post),
  });
  html = applySeoToHtml(
    html,
    buildBlogPostSeoPayload({
      language: forcedEnglishFallback ? 'en' : seoLanguage,
      requestPathname: url.pathname,
      requestSearch: url.search,
      post,
    })
  );

  return serveBlogHtml(req, res, html, statusCode);
}

async function tryServeServiceOfferPage(req, url, res) {
  const relativePath = extractPathRelativeToBase(url.pathname);
  if (relativePath === null) {
    return false;
  }

  const serviceRoute = resolveServiceOfferRequest(`/${relativePath}`, url.search);
  if (!serviceRoute) {
    return false;
  }

  const runtimeEnv = getServiceOfferRuntimeEnv();
  let offer = null;
  let statusCode = 200;

  try {
    offer = await getPublishedServiceOfferBySlug(runtimeEnv, {
      kind: serviceRoute.kind,
      slug: serviceRoute.slug,
    });
    if (!offer) {
      statusCode = 404;
    }
  } catch (error) {
    console.error(`Nie udało się wczytać oferty ${serviceRoute.kind} "${serviceRoute.slug}" na lokalnym serwerze:`, error);
    statusCode = 500;
  }

  const heSeo = {
    pageKey: serviceRoute.kind,
    pathname: serviceRoute.requestPathname,
    recordReady: Boolean(offer?.title?.he && offer?.description?.he),
  };
  const language = getSeoLanguage(url, heSeo);
  const templateName = serviceRoute.kind === 'hotel' ? 'hotel.html' : 'trip.html';
  const templateHtml = await loadBlogTemplate(
    templateName,
    `<!doctype html><html lang="${language}"><head><meta charset="utf-8"><title>CyprusEye</title></head><body></body></html>`
  );

  const html = applySeoToHtml(
    templateHtml,
    buildServiceOfferSeoPayload({
      kind: serviceRoute.kind,
      language,
      requestPathname: serviceRoute.requestPathname,
      pathStyle: serviceRoute.pathStyle,
      offer,
      heSeo,
    })
  );

  return serveBlogHtml(req, res, html, statusCode);
}

async function tryServeSpecialOfferLandingPage(req, url, res) {
  const specialOfferRoute = resolveSpecialOfferRequest(url.pathname);
  if (!specialOfferRoute) {
    return false;
  }

  const templatePath = path.resolve(__dirname, 'special-offer.html');
  if (!templatePath.startsWith(__dirname)) {
    return false;
  }

  let templateHtml = '';
  try {
    templateHtml = await fs.readFile(templatePath, 'utf-8');
  } catch (error) {
    if (error?.code !== 'ENOENT') {
      console.error(`Nie udało się odczytać strony kampanii "${specialOfferRoute.slug}":`, error);
    }
    return false;
  }

  const requestedLang = String(url.searchParams.get('lang') || 'pl').trim().toLowerCase();
  let seoRow = null;
  try {
    seoRow = await getPublicSpecialOfferSeo(getSpecialOfferPublicSeoRuntimeEnv(), {
      slug: specialOfferRoute.slug,
      lang: requestedLang,
    });
  } catch (error) {
    console.warn('[special-offers] Public SEO RPC failed for clean route:', error?.code || error?.message || 'unknown_error');
  }

  const html = applySpecialOfferSeoToHtml(templateHtml, {
    slug: specialOfferRoute.slug,
    requestedLang,
    seoRow,
  });

  return serveBlogHtml(req, res, html, 200);
}

async function tryServeStaticFile(req, url, res) {
  const pathname = url.pathname;
  if (!isWithinBasePath(pathname)) {
    return false;
  }

  const relativePath = extractPathRelativeToBase(pathname);
  if (relativePath === null) {
    return false;
  }

  const targetPath = relativePath ? relativePath : 'index.html';

  if (targetPath.startsWith('data/')) {
    return false;
  }

  const absolutePath = path.resolve(__dirname, targetPath);
  if (!absolutePath.startsWith(__dirname)) {
    return false;
  }

  try {
    const stats = await fs.stat(absolutePath);
    if (stats.isDirectory()) {
        const indexPath = path.join(absolutePath, 'index.html');
        try {
        const servedIndex = await serveStaticAsset(req, res, indexPath);
        if (servedIndex) {
          return true;
        }
      } catch (indexError) {
        if (indexError.code !== 'ENOENT') {
          console.error('Nie udało się odczytać pliku indeksu katalogu:', indexError);
        }
      }
      return false;
    }

    const served = await serveStaticAsset(req, res, absolutePath, stats);
    if (served) {
      return true;
    }
  } catch (error) {
    if (error.code === 'ENOENT' && !targetPath.endsWith('.html')) {
      let seoPathname = url.pathname;
      if (BASE_PATH !== '/' && seoPathname.startsWith(`${BASE_PATH}/`)) {
        seoPathname = seoPathname.slice(BASE_PATH.length) || '/';
      } else if (BASE_PATH !== '/' && seoPathname === BASE_PATH) {
        seoPathname = '/';
      }

      const seoRoute = resolveSeoRoute(seoPathname);
      if (seoRoute) {
        const seoHtmlPath = path.resolve(__dirname, seoRoute.htmlPath.slice(1));
        if (seoHtmlPath.startsWith(__dirname)) {
          try {
            const servedSeoHtml = await serveStaticAsset(req, res, seoHtmlPath);
            if (servedSeoHtml) {
              return true;
            }
          } catch (seoError) {
            if (seoError.code !== 'ENOENT') {
              console.error('Nie udało się odczytać pliku SEO fallback:', seoError);
            }
          }
        }
      }

      // Retry HTML fallback for paths like /app/achievements
      const htmlCandidate = `${targetPath}.html`;
      const htmlPath = path.resolve(__dirname, htmlCandidate);
      if (htmlPath.startsWith(__dirname)) {
        try {
          const servedHtml = await serveStaticAsset(req, res, htmlPath);
          if (servedHtml) {
            return true;
          }
        } catch (htmlError) {
          if (htmlError.code !== 'ENOENT') {
            console.error('Nie udało się odczytać pliku statycznego:', htmlError);
          }
        }
      }
    } else if (error.code !== 'ENOENT') {
      console.error('Nie udało się odczytać pliku statycznego:', error);
    }
  }

  return false;
}

async function serveNotFoundPage(req, res) {
  try {
    if (!cachedNotFoundPage) {
      cachedNotFoundPage = await fs.readFile(NOT_FOUND_PAGE_PATH, 'utf-8');
    }
    const body = cachedNotFoundPage;
    applySecurityHeaders(res);
    const headers = {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': Buffer.byteLength(body, 'utf-8'),
      'Cache-Control': 'no-cache',
    };
    res.writeHead(404, headers);
    if (req.method === 'HEAD') {
      res.end();
    } else {
      res.end(body);
    }
  } catch (error) {
    const fallback = '404 Not Found';
    applySecurityHeaders(res);
    res.writeHead(404, {
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Length': Buffer.byteLength(fallback, 'utf-8'),
      'Cache-Control': 'no-cache',
    });
    res.end(req.method === 'HEAD' ? undefined : fallback);
  }
}
