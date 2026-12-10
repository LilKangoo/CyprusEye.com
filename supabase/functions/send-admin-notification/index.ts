import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";
import nodemailer from "npm:nodemailer@6.9.11";
import { deliverStayNotice, paidPendingNoticeDecision } from "./stay-notice-v1.mjs";
import * as webpush from "jsr:@negrel/webpush@0.5.0";

type Category = "shop" | "cars" | "hotels" | "trips" | "transport" | "partners";

type AdminEvent =
  | "created"
  | "paid"
  | "deposit_paid"
  | "partner_rejected"
  | "partner_sla"
  | "partner_accepted"
  | "partner_pending_acceptance"
  | "customer_received"
  | "hotel_request_decision"
  | "hotel_change_review_stage41"
  | "hotel_change_decision_stage41"
  | "hotel_stay_status_v1"
  | "customer_deposit_requested"
  | "customer_deposit_paid"
  | "partner_deposit_paid"
  | "trip_date_options_ready"
  | "trip_date_selected"
  | "affiliate_cashout_requested"
  | "partner_plus_application_created";

type AdminNotificationRequest = {
  category?: Category;
  record_id?: string;
  event?: AdminEvent;
  // Supabase Database Webhook payload shape
  type?: string;
  table?: string;
  record?: Record<string, unknown>;
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-admin-notify-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const CUSTOMER_HOMEPAGE_URL = "https://cypruseye.com";
const BRAND_LOGO_URL = "https://cypruseye.com/assets/cyprus_logo-1000x1054.png";
type BookingAccessType = "transport" | "cars" | "trips" | "hotels";

let webPushServerPromise: Promise<any | null> | null = null;

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(input: string): Uint8Array {
  const raw = String(input || "").trim();
  const b64 = raw.replace(/-/g, "+").replace(/_/g, "/");
  const padding = "=".repeat((4 - (b64.length % 4)) % 4);
  const str = atob(b64 + padding);
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) out[i] = str.charCodeAt(i);
  return out;
}

async function getWebPushApplicationServer(): Promise<any | null> {
  if (webPushServerPromise) return await webPushServerPromise;

  webPushServerPromise = (async () => {
    const publicKey = (Deno.env.get("VAPID_PUBLIC_KEY") || "").trim();
    const privateKey = (Deno.env.get("VAPID_PRIVATE_KEY") || "").trim();
    if (!publicKey || !privateKey) return null;

    const pub = base64UrlToBytes(publicKey);
    const priv = base64UrlToBytes(privateKey);

    if (pub.length !== 65 || pub[0] !== 4) {
      throw new Error("Invalid VAPID_PUBLIC_KEY format (expected uncompressed P-256 key)");
    }
    if (priv.length !== 32) {
      throw new Error("Invalid VAPID_PRIVATE_KEY format (expected 32 bytes)");
    }

    const x = pub.subarray(1, 33);
    const y = pub.subarray(33, 65);

    const exportedKeys: webpush.ExportedVapidKeys = {
      publicKey: {
        kty: "EC",
        crv: "P-256",
        x: bytesToBase64Url(x),
        y: bytesToBase64Url(y),
        ext: true,
      },
      privateKey: {
        kty: "EC",
        crv: "P-256",
        x: bytesToBase64Url(x),
        y: bytesToBase64Url(y),
        d: bytesToBase64Url(priv),
        ext: true,
      },
    };

    const vapidKeys = await webpush.importVapidKeys(exportedKeys);
    const contactEmail = (Deno.env.get("ADMIN_PUSH_CONTACT_EMAIL") || "admin@cypruseye.com").trim() || "admin@cypruseye.com";
    return await webpush.ApplicationServer.new({
      contactInformation: `mailto:${contactEmail}`,
      vapidKeys,
    });
  })();

  return await webPushServerPromise;
}

function getDefaultAdminPushUrl(): string {
  const base = getMailRelayBaseUrl();
  const normalized = base.endsWith("/") ? base.slice(0, -1) : base;
  return `${normalized}/admin/`;
}

function getDefaultPartnerPushUrl(): string {
  const base = getMailRelayBaseUrl();
  const normalized = base.endsWith("/") ? base.slice(0, -1) : base;
  return `${normalized}/partners/`;
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function createRawBookingAccessToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return bytesToBase64Url(bytes);
}

function normalizeBookingAccessType(value: unknown): BookingAccessType | null {
  const category = normalizeServiceCategory(value);
  if (category === "transport" || category === "cars" || category === "trips" || category === "hotels") {
    return category;
  }
  return null;
}

function buildYourBookingUrl(rawToken: string, langValue: unknown): string {
  const base = getMailRelayBaseUrl();
  const normalizedBase = base.endsWith("/") ? base.slice(0, -1) : base;
  const url = new URL(`${normalizedBase}/yourbooking.html`);
  url.searchParams.set("lang", normalizeDepositLang(langValue));
  url.searchParams.set("token", rawToken);
  return url.toString();
}

async function createBookingAccessTokenForDeposit(
  supabase: any,
  deposit: Record<string, unknown>,
): Promise<string> {
  const bookingType = normalizeBookingAccessType((deposit as any)?.resource_type);
  const bookingId = firstNonEmpty((deposit as any)?.booking_id);
  const customerEmail = firstNonEmpty((deposit as any)?.customer_email);
  if (!bookingType || !bookingId || !customerEmail) return "";

  const rawToken = createRawBookingAccessToken();
  const tokenHash = await sha256Hex(rawToken);
  const bookingReference = firstNonEmpty(
    getField(deposit, ["fulfillment_reference", "booking_reference", "reference", "id"]),
  );

  try {
    const { error } = await supabase
      .from("booking_access_tokens")
      .insert({
        booking_type: bookingType,
        booking_id: bookingId,
        booking_reference: bookingReference || null,
        customer_email: customerEmail,
        token_hash: tokenHash,
      });

    if (error) {
      console.warn("Failed to create booking access token for customer paid email:", error);
      return "";
    }
  } catch (error) {
    console.warn("Failed to create booking access token for customer paid email:", error);
    return "";
  }

  return buildYourBookingUrl(rawToken, (deposit as any)?.lang);
}

async function sendAdminWebPushNotifications(params: {
  supabase: any;
  title: string;
  body: string;
  url: string;
}): Promise<{ ok: boolean; sent: number; failed: number; deleted: number; skipped_reason?: string }> {
  const { supabase, title, body, url } = params;

  let server: any | null = null;
  try {
    server = await getWebPushApplicationServer();
  } catch (e) {
    console.warn("Failed to init Web Push server:", (e as any)?.message || String(e));
    return { ok: false, sent: 0, failed: 0, deleted: 0, skipped_reason: "invalid_vapid_keys" };
  }
  if (!server) {
    return { ok: false, sent: 0, failed: 0, deleted: 0, skipped_reason: "missing_vapid_keys" };
  }

  const { data: rows, error } = await supabase
    .from("admin_push_subscriptions")
    .select("id, endpoint, p256dh, auth, subscription");
  if (error) {
    console.warn("Failed to load admin push subscriptions:", error.message);
    return { ok: false, sent: 0, failed: 0, deleted: 0, skipped_reason: "db_error" };
  }

  const payload = JSON.stringify({ title, body, url });
  let sent = 0;
  let failed = 0;
  let deleted = 0;

  for (const row of rows || []) {
    const id = String((row as any)?.id || "").trim();
    const endpoint = String((row as any)?.endpoint || "").trim();
    const jsonSub = (row as any)?.subscription && typeof (row as any).subscription === "object" ? (row as any).subscription : null;
    const p256dh = String((row as any)?.p256dh || "").trim();
    const auth = String((row as any)?.auth || "").trim();

    const sub = jsonSub || {
      endpoint,
      keys: {
        p256dh,
        auth,
      },
    };

    try {
      const subscriber = server.subscribe(sub as any);
      await subscriber.pushTextMessage(payload, { ttl: 60 * 60 });
      sent++;
    } catch (e) {
      failed++;
      const isGone = e instanceof webpush.PushMessageError ? e.isGone() : false;
      if (isGone) {
        try {
          const delQuery = supabase.from("admin_push_subscriptions").delete();
          const { error: delErr } = id ? await delQuery.eq("id", id) : await delQuery.eq("endpoint", endpoint);
          if (!delErr) deleted++;
        } catch (_e2) {
        }
      }
    }
  }

  return { ok: true, sent, failed, deleted };
}

async function sendPartnerWebPushNotifications(params: {
  supabase: any;
  partnerId: string;
  title: string;
  body: string;
  url: string;
}): Promise<{ ok: boolean; sent: number; failed: number; deleted: number; skipped_reason?: string }> {
  const { supabase, partnerId, title, body, url } = params;

  const pid = String(partnerId || "").trim();
  if (!pid) {
    return { ok: false, sent: 0, failed: 0, deleted: 0, skipped_reason: "missing_partner_id" };
  }

  let server: any | null = null;
  try {
    server = await getWebPushApplicationServer();
  } catch (e) {
    console.warn("Failed to init Web Push server:", (e as any)?.message || String(e));
    return { ok: false, sent: 0, failed: 0, deleted: 0, skipped_reason: "invalid_vapid_keys" };
  }
  if (!server) {
    return { ok: false, sent: 0, failed: 0, deleted: 0, skipped_reason: "missing_vapid_keys" };
  }

  const { data: rows, error } = await supabase
    .from("partner_push_subscriptions")
    .select("id, endpoint, p256dh, auth, subscription")
    .eq("partner_id", pid)
    .limit(500);
  if (error) {
    console.warn("Failed to load partner push subscriptions:", error.message);
    return { ok: false, sent: 0, failed: 0, deleted: 0, skipped_reason: "db_error" };
  }

  const payload = JSON.stringify({ title, body, url });
  let sent = 0;
  let failed = 0;
  let deleted = 0;

  for (const row of rows || []) {
    const id = String((row as any)?.id || "").trim();
    const endpoint = String((row as any)?.endpoint || "").trim();
    const jsonSub = (row as any)?.subscription && typeof (row as any).subscription === "object" ? (row as any).subscription : null;
    const p256dh = String((row as any)?.p256dh || "").trim();
    const auth = String((row as any)?.auth || "").trim();

    const sub = jsonSub || {
      endpoint,
      keys: {
        p256dh,
        auth,
      },
    };

    try {
      const subscriber = server.subscribe(sub as any);
      await subscriber.pushTextMessage(payload, { ttl: 60 * 60 });
      sent++;
    } catch (e) {
      failed++;
      const isGone = e instanceof webpush.PushMessageError ? e.isGone() : false;
      if (isGone && endpoint) {
        try {
          const delQuery = supabase.from("partner_push_subscriptions").delete();
          const { error: delErr } = id
            ? await delQuery.eq("id", id)
            : await delQuery.eq("partner_id", pid).eq("endpoint", endpoint);
          if (!delErr) deleted++;
        } catch (_e2) {
        }
      }
    }
  }

  return { ok: true, sent, failed, deleted };
}

function parseRecipients(raw: string): string[] {
  const parts = (raw || "")
    .replace(/\r/g, "\n")
    .split(/[,\n;]+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const unique = Array.from(new Set(parts.map((p) => p.toLowerCase())));

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return unique.filter((email) => emailRegex.test(email));
}

function renderCustomerDepositPaidEmail(params: {
  deposit: Record<string, unknown>;
  yourBookingUrl?: string;
}): { subject: string; html: string; text: string } {
  const deposit = params.deposit;
  const lang = normalizeDepositLang((deposit as any)?.lang);
  const amount = Number((deposit as any)?.amount || 0) || 0;
  const currency = String((deposit as any)?.currency || "EUR").trim() || "EUR";
  const reference = String((deposit as any)?.fulfillment_reference || "").trim();
  const summary = String((deposit as any)?.fulfillment_summary || "").trim();
  const paidAtIso = String((deposit as any)?.paid_at || new Date().toISOString());
  const paidAt = formatDateTime(paidAtIso);
  const yourBookingUrl = String(params.yourBookingUrl || "").trim();
  const ctaText = lang === "pl" ? "Zobacz rezerwację" : "View booking";
  const selectedDate = formatDate(
    valueToString((deposit as any)?.selected_trip_date)
    || valueToString((deposit as any)?.selected_date)
    || valueToString((deposit as any)?.trip_date),
  );

  const subject = (() => {
    const cat = normalizeServiceCategory((deposit as any)?.resource_type);
    const label = cat ? cat.toUpperCase() : "SERVICE";
    const parts = [`[${label}] Deposit paid`];
    if (summary) parts.push(summary);
    if (reference) parts.push(reference);
    return parts.join(" — ");
  })();

  const intro = lang === "pl"
    ? "Dziękujemy. Płatność depozytu została potwierdzona. Partner skontaktuje się z Tobą na podany numer telefonu."
    : "Thank you. Your deposit payment has been confirmed. The partner will contact you using the phone number you provided.";

  const brandHeader = `
      <table role="presentation" style="width:100%; border-collapse:collapse; margin: 0 0 14px;">
        <tr>
          <td style="padding:0; vertical-align:middle;">
            <img src="${escapeHtml(BRAND_LOGO_URL)}" alt="CyprusEye.com" width="120" style="display:block; max-width:120px; height:auto; border:0; outline:none; text-decoration:none;" />
          </td>
          <td style="padding:0; text-align:right; vertical-align:middle; font-size:13px; color:#6b7280;">CyprusEye.com • Deposit</td>
        </tr>
      </table>`;

  const summaryRows = buildKeyValueRows(deposit, [
    { label: "Reference", value: reference },
    { label: "Service", value: summary },
    { label: "Selected date", value: selectedDate },
    { label: "Deposit", value: formatMoney(amount, currency) },
    { label: "Paid at", value: paidAt },
  ]);

  const summaryTable = summaryRows.length
    ? `
      <table style="width:100%; border-collapse:collapse; margin: 0;">
        ${summaryRows
          .map(
            (r) =>
              `<tr>
                <td style="padding:8px 10px; border:1px solid #e5e7eb; width: 34%; background:#f9fafb;"><strong>${escapeHtml(r.label)}</strong></td>
                <td style="padding:8px 10px; border:1px solid #e5e7eb;">${escapeHtml(r.value)}</td>
              </tr>`,
          )
          .join("")}
      </table>`
    : "";

  const html = `
    <div style="font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, \"Apple Color Emoji\", \"Segoe UI Emoji\"; color:#111827; line-height:1.45;">
      <div style="margin:0 0 14px;">
        ${brandHeader}
        <div style="font-size:20px; font-weight:800; margin:0;">${escapeHtml(lang === "pl" ? "Depozyt opłacony" : "Deposit paid")}</div>
        <div style="font-size:13px; color:#6b7280; margin-top:6px;">${escapeHtml(paidAt)}</div>
      </div>
      <div style="font-size:14px; margin: 14px 0 0;">${escapeHtml(intro)}</div>
      ${summaryTable ? `<h3 style="margin:18px 0 8px; font-size:16px;">${escapeHtml(lang === "pl" ? "Podsumowanie" : "Summary")}</h3>${summaryTable}` : ""}
      ${yourBookingUrl ? `<div style="margin-top:18px;"><a href="${escapeHtml(yourBookingUrl)}" style="display:inline-block; padding:10px 14px; background:#111827; color:#ffffff; text-decoration:none; border-radius:6px; font-weight:700;">${escapeHtml(ctaText)}</a></div>` : ""}
      <div style="font-size:12px; color:#6b7280; margin-top:14px;">${escapeHtml(lang === "pl" ? "W razie pytań odpowiadaj na tę wiadomość." : "If you have any questions, reply to this email.")}</div>
    </div>`;

  const textLines: string[] = [];
  textLines.push(lang === "pl" ? "Depozyt opłacony" : "Deposit paid");
  if (paidAt) textLines.push(`Paid at: ${paidAt}`);
  textLines.push("");
  textLines.push(intro);
  textLines.push("");
  if (summary) textLines.push(`Service: ${summary}`);
  if (reference) textLines.push(`Reference: ${reference}`);
  if (selectedDate) textLines.push(`Selected date: ${selectedDate}`);
  textLines.push(`Deposit: ${formatMoney(amount, currency)}`);
  if (yourBookingUrl) textLines.push("", `${ctaText}: ${yourBookingUrl}`);
  return { subject, html, text: textLines.join("\n") };
}

function renderCustomerDepositRequestedEmail(params: {
  deposit: Record<string, unknown>;
}): { subject: string; html: string; text: string } {
  const deposit = params.deposit;
  const lang = normalizeDepositLang((deposit as any)?.lang);
  const amount = Number((deposit as any)?.amount || 0) || 0;
  const currency = String((deposit as any)?.currency || "EUR").trim() || "EUR";
  const checkoutUrl = String((deposit as any)?.checkout_url || "").trim();
  const reference = String((deposit as any)?.fulfillment_reference || "").trim();
  const summary = String((deposit as any)?.fulfillment_summary || "").trim();
  const createdAtIso = String((deposit as any)?.created_at || new Date().toISOString());
  const createdAt = formatDateTime(createdAtIso);

  const subject = (() => {
    const cat = normalizeServiceCategory((deposit as any)?.resource_type);
    const label = cat ? cat.toUpperCase() : "SERVICE";
    const parts = [`[${label}] Deposit payment link`];
    if (summary) parts.push(summary);
    if (reference) parts.push(reference);
    return parts.join(" — ");
  })();

  const intro = lang === "pl"
    ? "Twoja rezerwacja została zaakceptowana. Aby ją potwierdzić, prosimy o opłacenie depozytu."
    : "Your booking has been accepted. To confirm it, please pay the deposit.";
  const ctaText = lang === "pl" ? "Opłać depozyt" : "Pay deposit";
  const note = lang === "pl"
    ? "Po zaksięgowaniu płatności partner otrzyma Twoje dane kontaktowe i skontaktuje się z Tobą na podany numer telefonu."
    : "After payment is confirmed, the partner will receive your contact details and will reach out to the phone number you provided.";

  const brandHeader = `
      <table role="presentation" style="width:100%; border-collapse:collapse; margin: 0 0 14px;">
        <tr>
          <td style="padding:0; vertical-align:middle;">
            <img src="${escapeHtml(BRAND_LOGO_URL)}" alt="CyprusEye.com" width="120" style="display:block; max-width:120px; height:auto; border:0; outline:none; text-decoration:none;" />
          </td>
          <td style="padding:0; text-align:right; vertical-align:middle; font-size:13px; color:#6b7280;">CyprusEye.com • Deposit</td>
        </tr>
      </table>`;

  const summaryRows = buildKeyValueRows(deposit, [
    { label: "Reference", value: reference },
    { label: "Service", value: summary },
    { label: "Deposit", value: formatMoney(amount, currency) },
  ]);

  const summaryTable = summaryRows.length
    ? `
      <table style="width:100%; border-collapse:collapse; margin: 0;">
        ${summaryRows
          .map(
            (r) =>
              `<tr>
                <td style="padding:8px 10px; border:1px solid #e5e7eb; width: 34%; background:#f9fafb;"><strong>${escapeHtml(r.label)}</strong></td>
                <td style="padding:8px 10px; border:1px solid #e5e7eb;">${escapeHtml(r.value)}</td>
              </tr>`,
          )
          .join("")}
      </table>`
    : "";

  const cta = checkoutUrl
    ? `<a href="${escapeHtml(checkoutUrl)}" style="display:inline-block; padding:10px 14px; background:#111827; color:#ffffff; text-decoration:none; border-radius:6px; font-weight:700;">${escapeHtml(ctaText)}</a>`
    : "";

  const html = `
    <div style="font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, \"Apple Color Emoji\", \"Segoe UI Emoji\"; color:#111827; line-height:1.45;">
      <div style="margin:0 0 14px;">
        ${brandHeader}
        <div style="font-size:20px; font-weight:800; margin:0;">${escapeHtml(lang === "pl" ? "Link do płatności depozytu" : "Deposit payment link")}</div>
        <div style="font-size:13px; color:#6b7280; margin-top:6px;">${escapeHtml(createdAt)}</div>
      </div>
      <div style="font-size:14px; margin: 14px 0 0;">${escapeHtml(intro)}</div>
      ${summaryTable ? `<h3 style="margin:18px 0 8px; font-size:16px;">${escapeHtml(lang === "pl" ? "Podsumowanie" : "Summary")}</h3>${summaryTable}` : ""}
      <div style="margin-top:18px;">${cta}</div>
      <div style="font-size:12px; color:#6b7280; margin-top:14px;">${escapeHtml(note)}</div>
    </div>`;

  const textLines: string[] = [];
  textLines.push(lang === "pl" ? "Link do płatności depozytu" : "Deposit payment link");
  if (createdAt) textLines.push(`Created: ${createdAt}`);
  textLines.push("");
  textLines.push(intro);
  textLines.push("");
  if (summary) textLines.push(`Service: ${summary}`);
  if (reference) textLines.push(`Reference: ${reference}`);
  textLines.push(`Deposit: ${formatMoney(amount, currency)}`);
  textLines.push("");
  if (checkoutUrl) textLines.push(`${ctaText}: ${checkoutUrl}`);
  textLines.push("");
  textLines.push(note);
  return { subject, html, text: textLines.join("\n") };
}

type RenderedEmail = { subject: string; html: string; text: string };

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function asStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item || "").trim()).filter(Boolean);
}

function replaceEmailTemplateVariables(
  value: unknown,
  variables: Record<string, string>,
  options: { escapeValues?: boolean } = {},
): string {
  const source = String(value || "");
  return source.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, rawKey) => {
    const key = String(rawKey || "").trim();
    const replacement = String(variables[key] ?? "");
    return options.escapeValues ? escapeHtml(replacement) : replacement;
  });
}

function renderSmallBrandHeader(): string {
  return `
    <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 18px;">
      <tr>
        <td style="padding:0 7px 0 0; vertical-align:middle;">
          <img src="${escapeHtml(BRAND_LOGO_URL)}" alt="" width="16" height="16" style="display:block; width:16px; height:16px; max-width:16px; border:0; outline:none; text-decoration:none;" />
        </td>
        <td style="padding:0; vertical-align:middle; font-size:12px; font-weight:900; letter-spacing:0.14em; text-transform:uppercase; color:#ef4444;">
          CyprusEye
        </td>
      </tr>
    </table>`;
}

function renderSimpleTemplateEmailHtml(params: {
  heading: string;
  intro: string;
  cta: string;
  paymentUrl?: string;
  actionUrl?: string;
}): string {
  const actionUrl = String(params.actionUrl || params.paymentUrl || "").trim();
  const button = actionUrl
    ? `<a href="${escapeHtml(actionUrl)}" style="display:inline-block; padding:12px 18px; background:#ef4444; color:#ffffff; text-decoration:none; border-radius:10px; font-weight:800;">${escapeHtml(params.cta)}</a>`
    : "";

  return `
    <div style="margin:0; padding:32px; background:#eef4ff; font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif; color:#0f172a;">
      <div style="max-width:560px; margin:0 auto; background:#ffffff; border-radius:18px; padding:32px; box-shadow:0 16px 40px rgba(15,23,42,0.10);">
        ${renderSmallBrandHeader()}
        <h1 style="margin:0 0 14px; font-size:26px; line-height:1.2; font-weight:900;">${escapeHtml(params.heading)}</h1>
        <p style="margin:0 0 22px; font-size:16px; line-height:1.55; color:#475569;">${escapeHtml(params.intro)}</p>
        ${button}
      </div>
    </div>`;
}

function buildCustomerDepositTemplateVariables(deposit: Record<string, unknown>): Record<string, string> {
  const lang = normalizeDepositLang((deposit as any)?.lang);
  const amount = Number((deposit as any)?.amount || 0) || 0;
  const currency = String((deposit as any)?.currency || "EUR").trim() || "EUR";
  const checkoutUrl = String((deposit as any)?.checkout_url || "").trim();
  const reference = getField(deposit, ["fulfillment_reference", "reference", "booking_reference", "id"]);
  const summary = getField(deposit, ["fulfillment_summary", "service_name", "booking_summary", "resource_name"]);
  const customerName = getField(deposit, ["customer_name", "name", "full_name"]) || (lang === "pl" ? "Klient" : "Customer");
  const depositAmount = formatMoney(amount, currency) || `${amount.toFixed(2)} ${currency}`;

  return {
    booking_reference: reference,
    customer_name: customerName,
    deposit_amount: depositAmount,
    currency,
    payment_url: checkoutUrl,
    service_name: summary,
    booking_summary: summary,
  };
}

function getCustomerReceivedTemplateLanguage(record: Record<string, unknown>): "pl" | "en" {
  const directLanguage = getField(record, ["lang", "language", "locale", "booking_language"]);
  if (directLanguage) return normalizeDepositLang(directLanguage);

  const bookingDetails = asRecord((record as any)?.booking_details);
  const detailsLanguage = bookingDetails
    ? getField(bookingDetails, ["booking_language", "lang", "language", "locale"])
    : "";
  return normalizeDepositLang(detailsLanguage);
}

function buildCustomerReceivedTemplateVariables(params: {
  category: Category;
  recordId: string;
  record: Record<string, unknown>;
}): Record<string, string> {
  const { category, record, recordId } = params;
  const lang = getCustomerReceivedTemplateLanguage(record);
  const reference = getField(record, ["booking_reference", "reference", "order_number", "id"]) || recordId;
  const customerName = getField(record, ["customer_name", "full_name", "name", "customerName"])
    || (lang === "pl" ? "Klient" : "Customer");

  const serviceName = (() => {
    if (category === "cars") return getField(record, ["car_model", "vehicle", "car"]);
    if (category === "trips") return getField(record, ["trip_name", "trip_title", "title", "trip_slug"]);
    if (category === "hotels") return getField(record, ["hotel_name", "hotel_slug", "hotel"]);
    if (category === "transport") return buildTransportRouteLabel(record);
    if (category === "shop") return getField(record, ["order_number"]) || (lang === "pl" ? "Zamowienie" : "Order");
    return category;
  })();

  const summaryParts = (() => {
    if (category === "cars") {
      return [
        serviceName,
        [
          formatDate(getField(record, ["pickup_date"])),
          formatTime(getField(record, ["pickup_time"])),
          getField(record, ["pickup_location", "pickup_address"]),
        ].filter(Boolean).join(" "),
        [
          formatDate(getField(record, ["return_date"])),
          formatTime(getField(record, ["return_time"])),
          getField(record, ["return_location", "return_address"]),
        ].filter(Boolean).join(" "),
      ];
    }

    if (category === "trips") {
      return [
        serviceName,
        formatDate(getField(record, ["trip_date", "preferred_trip_date"])),
        [
          getField(record, ["num_adults"]) ? `${getField(record, ["num_adults"])} adult(s)` : "",
          getField(record, ["num_children"]) ? `${getField(record, ["num_children"])} child(ren)` : "",
        ].filter(Boolean).join(", "),
      ];
    }

    if (category === "hotels") {
      return [
        serviceName,
        [
          formatDate(getField(record, ["arrival_date"])),
          formatDate(getField(record, ["departure_date"])),
        ].filter(Boolean).join(" -> "),
        [
          getField(record, ["num_adults"]) ? `${getField(record, ["num_adults"])} adult(s)` : "",
          getField(record, ["num_children"]) ? `${getField(record, ["num_children"])} child(ren)` : "",
        ].filter(Boolean).join(", "),
      ];
    }

    if (category === "transport") {
      return [
        serviceName,
        [
          formatDate(getField(record, ["travel_date"])),
          formatTime(getField(record, ["travel_time"])),
        ].filter(Boolean).join(" "),
        getField(record, ["num_passengers"]) ? `${getField(record, ["num_passengers"])} passenger(s)` : "",
      ];
    }

    if (category === "shop") {
      return [
        serviceName,
        formatMoney(getField(record, ["total", "amount_total", "grand_total", "total_amount", "price_total"]), getField(record, ["currency", "currency_code"]) || "EUR"),
      ];
    }

    return [serviceName];
  })();

  const bookingSummary = summaryParts.map((part) => String(part || "").trim()).filter(Boolean).join(" | ")
    || serviceName
    || reference;

  return {
    booking_reference: reference,
    customer_name: customerName,
    service_name: serviceName || bookingSummary,
    booking_summary: bookingSummary,
    action_url: CUSTOMER_HOMEPAGE_URL,
    homepage_url: CUSTOMER_HOMEPAGE_URL,
  };
}

function firstNonEmpty(...values: unknown[]): string {
  for (const value of values) {
    const text = valueToString(value);
    if (text) return text;
  }
  return "";
}

function getTemplateServiceName(category: Category, record: Record<string, unknown>): string {
  if (category === "cars") return firstNonEmpty(getField(record, ["car_model", "vehicle", "car"]));
  if (category === "trips") return firstNonEmpty(getField(record, ["trip_name", "trip_title", "title", "trip_slug", "summary"]));
  if (category === "hotels") return firstNonEmpty(getField(record, ["hotel_name", "hotel_slug", "hotel", "summary"]));
  if (category === "transport") return firstNonEmpty(buildTransportRouteLabel(record), getField(record, ["route_label", "route_name", "summary"]));
  if (category === "shop") return firstNonEmpty(getField(record, ["order_number", "summary"]), "Shop order");
  if (category === "partners") return firstNonEmpty(getField(record, ["business_name", "partner_name", "name"]), "Partner request");
  return toTitle(category);
}

function getTemplateBookingReference(record: Record<string, unknown>, recordId: string): string {
  return firstNonEmpty(
    getField(record, ["booking_reference", "fulfillment_reference", "reference", "order_number", "orderNumber", "id"]),
    recordId,
  );
}

function getTemplateCustomerName(record: Record<string, unknown>, lang: "pl" | "en" = "en"): string {
  return firstNonEmpty(
    getField(record, ["customer_name", "customerName", "full_name", "name", "shipping_name", "billing_name"]),
    lang === "pl" ? "Klient" : "Customer",
  );
}

function getTemplateBookingSummary(category: Category, record: Record<string, unknown>, fallback: string): string {
  const serviceName = fallback || getTemplateServiceName(category, record);
  const currency = getField(record, ["currency", "currency_code"]) || "EUR";

  if (category === "shop") {
    const total = formatMoney(
      getField(record, ["total", "amount_total", "grand_total", "total_amount", "price_total", "subtotal"]),
      currency,
    );
    return [serviceName, total].filter(Boolean).join(" | ") || serviceName;
  }

  if (category === "transport") {
    return [
      serviceName,
      [formatDate(getField(record, ["travel_date", "start_date"])), formatTime(getField(record, ["travel_time", "start_time"]))].filter(Boolean).join(" "),
      getField(record, ["num_passengers"]) ? `${getField(record, ["num_passengers"])} passenger(s)` : "",
    ].filter(Boolean).join(" | ") || serviceName;
  }

  if (category === "cars") {
    return [
      serviceName,
      [formatDate(getField(record, ["pickup_date"])), formatTime(getField(record, ["pickup_time"])), getField(record, ["pickup_location"])].filter(Boolean).join(" "),
      [formatDate(getField(record, ["return_date"])), formatTime(getField(record, ["return_time"])), getField(record, ["return_location"])].filter(Boolean).join(" "),
    ].filter(Boolean).join(" | ") || serviceName;
  }

  if (category === "trips") {
    return [
      serviceName,
      formatDate(getField(record, ["selected_trip_date", "trip_date", "preferred_trip_date"])),
      getField(record, ["num_adults"]) ? `${getField(record, ["num_adults"])} adult(s)` : "",
    ].filter(Boolean).join(" | ") || serviceName;
  }

  if (category === "hotels") {
    return [
      serviceName,
      [formatDate(getField(record, ["arrival_date", "check_in"])), formatDate(getField(record, ["departure_date", "check_out"]))].filter(Boolean).join(" -> "),
    ].filter(Boolean).join(" | ") || serviceName;
  }

  return firstNonEmpty(serviceName, getField(record, ["summary", "description"]), getTemplateBookingReference(record, ""));
}

function getTemplateLanguage(record: Record<string, unknown> | null | undefined): "pl" | "en" {
  if (!record) return "en";
  return getCustomerReceivedTemplateLanguage(record);
}

function buildAdminNotificationTemplateVariables(params: {
  category: Category;
  event: AdminEvent;
  recordId: string;
  record: Record<string, unknown>;
  actionUrl?: string;
}): Record<string, string> {
  const { category, event, record, recordId } = params;
  const lang = getTemplateLanguage(record);
  const serviceName = getTemplateServiceName(category, record);
  const bookingReference = getTemplateBookingReference(record, recordId);
  const adminUrl = buildAdminPanelLink(category, recordId) || getDefaultAdminPushUrl();
  const partnerUrl = buildPartnerPanelLink(getField(record, ["fulfillment_id", "fulfillmentId"]));
  const currency = getField(record, ["currency", "currency_code"]) || "EUR";
  const orderTotal = formatMoney(
    getField(record, ["total_price", "total", "amount_total", "grand_total", "total_amount", "price_total", "subtotal"]),
    currency,
  );
  const requestedAmount = formatMoney(
    getField(record, ["requested_amount", "amount", "requestedAmount"]),
    currency,
  );
  const businessName = firstNonEmpty(getField(record, ["business_name", "businessName", "company", "service", "brand"]), serviceName);
  const actionUrl = firstNonEmpty(params.actionUrl, adminUrl, partnerUrl, CUSTOMER_HOMEPAGE_URL);

  return {
    booking_reference: bookingReference,
    order_reference: firstNonEmpty(getField(record, ["order_number", "orderNumber"]), bookingReference),
    service_type: toTitle(category),
    service_name: serviceName,
    booking_summary: getTemplateBookingSummary(category, record, serviceName),
    customer_name: getTemplateCustomerName(record, lang),
    customer_email: firstNonEmpty(getField(record, ["customer_email", "email", "shipping_email", "billing_email"]), "unknown@cypruseye.com"),
    customer_phone: getField(record, ["customer_phone", "phone", "shipping_phone", "billing_phone"]),
    partner_name: firstNonEmpty(getField(record, ["partner_name", "partner", "partnerName", "name"]), "Partner"),
    reason: firstNonEmpty(getField(record, ["reason", "reject_reason", "rejection_reason", "note"]), "No reason provided"),
    admin_url: adminUrl,
    partner_url: partnerUrl,
    accept_url: actionUrl,
    reject_url: actionUrl,
    action_url: actionUrl,
    homepage_url: CUSTOMER_HOMEPAGE_URL,
    order_total: orderTotal,
    requested_amount: requestedAmount,
    currency,
    applicant_name: firstNonEmpty(getField(record, ["applicant_name", "customer_name", "name", "full_name"]), getTemplateCustomerName(record, lang)),
    business_name: businessName,
    package_tier: firstNonEmpty(getField(record, ["package_tier", "package", "plan", "tier"]), "Standard"),
    selected_date: formatDate(getField(record, ["selected_date", "selected_trip_date", "trip_date"])),
    trip_name: firstNonEmpty(getField(record, ["trip_name", "trip_title", "title", "trip_slug"]), serviceName),
    event: eventLabel(event),
  };
}

function buildTripDateOptionsTemplateVariables(params: {
  booking: Record<string, unknown>;
  request: Record<string, unknown>;
  bookingId: string;
  tripName: string;
  selectionUrl: string;
}): Record<string, string> {
  const lang = normalizeDepositLang((params.booking as any)?.lang);
  const reference = firstNonEmpty(
    getField(params.booking, ["booking_reference", "reference", "id"]),
    params.bookingId,
  );
  return {
    booking_reference: reference,
    customer_name: getTemplateCustomerName(params.booking, lang),
    trip_name: firstNonEmpty(params.tripName, getField(params.booking, ["trip_slug"]), "Trip booking"),
    date_options_url: params.selectionUrl,
    action_url: params.selectionUrl,
    homepage_url: CUSTOMER_HOMEPAGE_URL,
    selected_date: formatDate(getField(params.request, ["selected_date", "preferred_date"])),
    booking_summary: [
      firstNonEmpty(params.tripName, getField(params.booking, ["trip_slug"])),
      formatDate(getField(params.request, ["preferred_date"]) || getField(params.booking, ["preferred_trip_date", "trip_date"])),
    ].filter(Boolean).join(" | "),
  };
}

function buildTripDateSelectedTemplateVariables(params: {
  booking: Record<string, unknown>;
  bookingId: string;
  tripName: string;
  selectedDate: string;
  actionUrl: string;
}): Record<string, string> {
  const reference = firstNonEmpty(getField(params.booking, ["booking_reference", "reference", "id"]), params.bookingId);
  return {
    booking_reference: reference,
    customer_name: getTemplateCustomerName(params.booking, getTemplateLanguage(params.booking)),
    selected_date: params.selectedDate,
    trip_name: firstNonEmpty(params.tripName, getField(params.booking, ["trip_slug"]), "Trip booking"),
    action_url: params.actionUrl,
    admin_url: params.actionUrl,
    homepage_url: CUSTOMER_HOMEPAGE_URL,
  };
}

function buildDepositPaidTemplateVariables(params: {
  deposit: Record<string, unknown>;
  contact?: Record<string, unknown> | null;
  actionUrl?: string;
  yourBookingUrl?: string;
}): Record<string, string> {
  const deposit = params.deposit;
  const contact = params.contact || {};
  const lang = normalizeDepositLang((deposit as any)?.lang);
  const currency = firstNonEmpty((deposit as any)?.currency, "EUR");
  const amount = Number((deposit as any)?.amount || 0) || 0;
  const paidAmount = formatMoney(amount, currency) || `${amount.toFixed(2)} ${currency}`;
  const reference = firstNonEmpty(getField(deposit, ["fulfillment_reference", "reference", "booking_reference", "id"]));
  const summary = firstNonEmpty(getField(deposit, ["fulfillment_summary", "service_name", "booking_summary", "resource_name"]), "Service booking");
  const customerName = firstNonEmpty(getField(contact, ["customer_name", "name"]), getField(deposit, ["customer_name", "name"]), lang === "pl" ? "Klient" : "Customer");
  const partnerUrl = params.actionUrl || buildPartnerPanelLink(getField(deposit, ["fulfillment_id"]));
  const yourBookingUrl = firstNonEmpty(params.yourBookingUrl);
  const actionUrl = firstNonEmpty(yourBookingUrl, params.actionUrl, partnerUrl, CUSTOMER_HOMEPAGE_URL);

  return {
    booking_reference: reference,
    customer_name: customerName,
    customer_email: firstNonEmpty(getField(contact, ["customer_email"]), getField(deposit, ["customer_email"])),
    customer_phone: firstNonEmpty(getField(contact, ["customer_phone"]), getField(deposit, ["customer_phone"])),
    partner_name: firstNonEmpty(getField(deposit, ["partner_name", "partner"]), "Partner"),
    service_name: summary,
    booking_summary: summary,
    paid_amount: paidAmount,
    deposit_amount: paidAmount,
    currency,
    yourbooking_url: yourBookingUrl,
    booking_url: yourBookingUrl,
    action_url: actionUrl,
    partner_url: partnerUrl,
    homepage_url: CUSTOMER_HOMEPAGE_URL,
  };
}

function getAdminNotificationTemplateKey(category: Category, event: AdminEvent): string | null {
  if (category === "shop" && event === "paid") return "shop_paid_admin_notice";
  if (event === "partner_accepted") return "partner_accepted";
  if (event === "partner_rejected") return "partner_rejected";
  if (event === "partner_sla") return "partner_sla";
  if (event === "affiliate_cashout_requested") return "affiliate_cashout_requested";
  if (event === "partner_plus_application_created") return "partner_plus_application_created";
  if (event === "created") return "admin_generic_notification";
  return null;
}

async function renderEnabledDatabaseEmailTemplate(params: {
  supabase: any;
  templateKey: string;
  lang: "pl" | "en";
  variables: Record<string, string>;
}): Promise<RenderedEmail | null> {
  const templateKey = String(params.templateKey || "").trim();
  if (!templateKey) return null;

  try {
    const { data: catalog, error: catalogError } = await params.supabase
      .from("email_template_catalog")
      .select("key, active_version_id, production_enabled, required_variables")
      .eq("key", templateKey)
      .eq("is_active", true)
      .maybeSingle();

    if (catalogError) {
      console.warn("Email template catalog lookup failed:", catalogError);
      return null;
    }

    const activeVersionId = String((catalog as any)?.active_version_id || "").trim();
    if (!catalog || !(catalog as any).production_enabled || !activeVersionId) return null;

    const { data: version, error: versionError } = await params.supabase
      .from("email_template_versions")
      .select("id, version_number, status, content, required_variables")
      .eq("id", activeVersionId)
      .eq("template_key", templateKey)
      .eq("status", "published")
      .maybeSingle();

    if (versionError || !version) {
      console.warn("Email template active version lookup failed:", versionError);
      return null;
    }

    const requiredVariables = asStringList((version as any)?.required_variables);
    const fallbackRequiredVariables = asStringList((catalog as any)?.required_variables);
    const required = requiredVariables.length ? requiredVariables : fallbackRequiredVariables;
    const missing = required.filter((name) => !String(params.variables[name] || "").trim());
    if (missing.length) {
      console.warn(`Email template ${templateKey} skipped. Missing variables: ${missing.join(", ")}`);
      return null;
    }

    const contentRoot = asRecord((version as any)?.content);
    const localized = asRecord(contentRoot?.[params.lang])
      || asRecord(contentRoot?.en)
      || asRecord(contentRoot?.pl);
    if (!localized) return null;

    const subject = replaceEmailTemplateVariables(localized.subject, params.variables).trim();
    const heading = replaceEmailTemplateVariables(localized.heading, params.variables).trim();
    const intro = replaceEmailTemplateVariables(localized.intro, params.variables).trim();
    const cta = replaceEmailTemplateVariables(localized.cta, params.variables).trim();
    const customHtml = String(localized.html || "").trim();
    if (!subject || !heading || !intro || !cta) return null;

    const actionUrl = params.variables.yourbooking_url
      || params.variables.booking_url
      || params.variables.action_url
      || params.variables.payment_url
      || params.variables.date_options_url
      || params.variables.plan_url
      || params.variables.accept_url
      || params.variables.homepage_url
      || params.variables.admin_url
      || params.variables.partner_url
      || "";

    const html = customHtml
      ? replaceEmailTemplateVariables(customHtml, params.variables, { escapeValues: true })
      : renderSimpleTemplateEmailHtml({
        heading,
        intro,
        cta,
        actionUrl,
      });

    const textLines = [heading, "", intro];
    if (actionUrl) textLines.push("", `${cta}: ${actionUrl}`);
    return { subject, html, text: textLines.join("\n") };
  } catch (error) {
    console.warn("Email template DB render failed, falling back to hardcoded template:", error);
    return null;
  }
}

function formatDateOptionList(options: unknown): string[] {
  if (!Array.isArray(options)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of options) {
    const value = valueToString(raw);
    if (!value) continue;
    const d = formatDate(value);
    const normalized = d || value;
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    out.push(normalized);
    if (out.length >= 3) break;
  }
  return out;
}

function renderTripDateOptionsReadyEmail(params: {
  lang: "pl" | "en";
  tripName: string;
  preferredDate: string;
  options: string[];
  selectionUrl: string;
  expiresAt: string;
}): { subject: string; html: string; text: string } {
  const lang = params.lang;
  const tripName = String(params.tripName || "").trim() || "Trip booking";
  const preferredDate = String(params.preferredDate || "").trim();
  const options = Array.isArray(params.options) ? params.options : [];
  const selectionUrl = String(params.selectionUrl || "").trim();
  const expiresAt = String(params.expiresAt || "").trim();

  const heading = lang === "pl" ? "Wybierz datę wycieczki" : "Choose your trip date";
  const intro = lang === "pl"
    ? "Partner potwierdził dostępność i podał możliwe terminy. Wybierz jedną datę, aby przejść do płatności depozytu."
    : "The partner confirmed availability and shared possible dates. Choose one date to proceed to deposit payment.";
  const cta = lang === "pl" ? "Wybierz datę" : "Select date";
  const expiryText = expiresAt
    ? (lang === "pl" ? `Link ważny do: ${expiresAt}` : `Link valid until: ${expiresAt}`)
    : "";

  const subject = lang === "pl"
    ? `[TRIPS] Wybór terminu — ${tripName}`
    : `[TRIPS] Date selection — ${tripName}`;

  const optionsHtml = options.length
    ? `<ul style="margin:8px 0 0 18px; padding:0;">
        ${options.map((opt) => `<li style="margin:4px 0;">${escapeHtml(opt)}</li>`).join("")}
      </ul>`
    : "";

  const html = `
    <div style="font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial; color:#111827; line-height:1.45;">
      <div style="margin:0 0 14px;">
        <table role="presentation" style="width:100%; border-collapse:collapse; margin: 0 0 14px;">
          <tr>
            <td style="padding:0; vertical-align:middle;">
              <img src="${escapeHtml(BRAND_LOGO_URL)}" alt="CyprusEye.com" width="120" style="display:block; max-width:120px; height:auto; border:0;" />
            </td>
            <td style="padding:0; text-align:right; vertical-align:middle; font-size:13px; color:#6b7280;">CyprusEye.com • Trips</td>
          </tr>
        </table>
        <div style="font-size:20px; font-weight:800; margin:0;">${escapeHtml(heading)}</div>
      </div>
      <div style="font-size:14px; margin-top:8px;">${escapeHtml(intro)}</div>
      <div style="margin-top:12px; font-size:14px;"><strong>${escapeHtml(lang === "pl" ? "Wycieczka" : "Trip")}:</strong> ${escapeHtml(tripName)}</div>
      ${preferredDate ? `<div style="margin-top:8px; font-size:14px;"><strong>${escapeHtml(lang === "pl" ? "Preferowana data" : "Preferred date")}:</strong> ${escapeHtml(preferredDate)}</div>` : ""}
      ${optionsHtml ? `<div style="margin-top:8px; font-size:14px;"><strong>${escapeHtml(lang === "pl" ? "Dostępne daty" : "Available dates")}:</strong>${optionsHtml}</div>` : ""}
      ${selectionUrl ? `<div style="margin-top:16px;"><a href="${escapeHtml(selectionUrl)}" style="display:inline-block; padding:10px 14px; background:#111827; color:#ffffff; text-decoration:none; border-radius:6px; font-weight:700;">${escapeHtml(cta)}</a></div>` : ""}
      ${expiryText ? `<div style="font-size:12px; color:#6b7280; margin-top:12px;">${escapeHtml(expiryText)}</div>` : ""}
    </div>`;

  const textLines: string[] = [];
  textLines.push(heading);
  textLines.push("");
  textLines.push(intro);
  textLines.push("");
  textLines.push(`${lang === "pl" ? "Wycieczka" : "Trip"}: ${tripName}`);
  if (preferredDate) textLines.push(`${lang === "pl" ? "Preferowana data" : "Preferred date"}: ${preferredDate}`);
  if (options.length) textLines.push(`${lang === "pl" ? "Dostępne daty" : "Available dates"}: ${options.join(", ")}`);
  if (selectionUrl) textLines.push(`${lang === "pl" ? "Wybierz datę" : "Select date"}: ${selectionUrl}`);
  if (expiryText) textLines.push(expiryText);

  return { subject, html, text: textLines.join("\n") };
}

function renderTripDateSelectedNotice(params: {
  tripName: string;
  selectedDate: string;
  bookingId: string;
  customerName: string;
  customerEmail: string;
  partnerName: string;
}): { subject: string; html: string; text: string; pushTitle: string; pushBody: string } {
  const tripName = String(params.tripName || "").trim() || "Trip booking";
  const selectedDate = String(params.selectedDate || "").trim() || "—";
  const bookingId = String(params.bookingId || "").trim();
  const customerName = String(params.customerName || "").trim();
  const customerEmail = String(params.customerEmail || "").trim();
  const partnerName = String(params.partnerName || "").trim();

  const subject = `[TRIPS] Customer selected date — ${tripName}`;
  const heading = "Customer selected trip date";

  const html = `
    <div style="font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial; color:#111827; line-height:1.45;">
      <div style="margin:0 0 14px;">
        <table role="presentation" style="width:100%; border-collapse:collapse; margin: 0 0 14px;">
          <tr>
            <td style="padding:0; vertical-align:middle;">
              <img src="${escapeHtml(BRAND_LOGO_URL)}" alt="CyprusEye.com" width="120" style="display:block; max-width:120px; height:auto; border:0;" />
            </td>
            <td style="padding:0; text-align:right; vertical-align:middle; font-size:13px; color:#6b7280;">CyprusEye.com • Trips</td>
          </tr>
        </table>
        <div style="font-size:20px; font-weight:800; margin:0;">${escapeHtml(heading)}</div>
      </div>
      <table style="width:100%; border-collapse:collapse; margin:0;">
        <tr><td style="padding:8px 10px; border:1px solid #e5e7eb; width:34%; background:#f9fafb;"><strong>Trip</strong></td><td style="padding:8px 10px; border:1px solid #e5e7eb;">${escapeHtml(tripName)}</td></tr>
        <tr><td style="padding:8px 10px; border:1px solid #e5e7eb; width:34%; background:#f9fafb;"><strong>Selected date</strong></td><td style="padding:8px 10px; border:1px solid #e5e7eb;">${escapeHtml(selectedDate)}</td></tr>
        ${bookingId ? `<tr><td style="padding:8px 10px; border:1px solid #e5e7eb; width:34%; background:#f9fafb;"><strong>Booking ID</strong></td><td style="padding:8px 10px; border:1px solid #e5e7eb;">${escapeHtml(bookingId)}</td></tr>` : ""}
        ${customerName ? `<tr><td style="padding:8px 10px; border:1px solid #e5e7eb; width:34%; background:#f9fafb;"><strong>Customer</strong></td><td style="padding:8px 10px; border:1px solid #e5e7eb;">${escapeHtml(customerName)}</td></tr>` : ""}
        ${customerEmail ? `<tr><td style="padding:8px 10px; border:1px solid #e5e7eb; width:34%; background:#f9fafb;"><strong>Customer email</strong></td><td style="padding:8px 10px; border:1px solid #e5e7eb;">${escapeHtml(customerEmail)}</td></tr>` : ""}
        ${partnerName ? `<tr><td style="padding:8px 10px; border:1px solid #e5e7eb; width:34%; background:#f9fafb;"><strong>Partner</strong></td><td style="padding:8px 10px; border:1px solid #e5e7eb;">${escapeHtml(partnerName)}</td></tr>` : ""}
      </table>
    </div>`;

  const textLines: string[] = [];
  textLines.push(heading);
  textLines.push(`Trip: ${tripName}`);
  textLines.push(`Selected date: ${selectedDate}`);
  if (bookingId) textLines.push(`Booking ID: ${bookingId}`);
  if (customerName) textLines.push(`Customer: ${customerName}`);
  if (customerEmail) textLines.push(`Customer email: ${customerEmail}`);
  if (partnerName) textLines.push(`Partner: ${partnerName}`);

  const pushTitle = "Trip date selected";
  const pushBody = `${tripName} • ${selectedDate}`;
  return { subject, html, text: textLines.join("\n"), pushTitle, pushBody };
}

function renderPartnerDepositPaidEmail(params: {
  deposit: Record<string, unknown>;
  contact: Record<string, unknown> | null;
}): { subject: string; html: string; text: string } {
  const deposit = params.deposit;
  const contact = params.contact || {};
  const amount = Number((deposit as any)?.amount || 0) || 0;
  const currency = String((deposit as any)?.currency || "EUR").trim() || "EUR";
  const reference = String((deposit as any)?.fulfillment_reference || "").trim();
  const summary = String((deposit as any)?.fulfillment_summary || "").trim();
  const paidAtIso = String((deposit as any)?.paid_at || new Date().toISOString());
  const paidAt = formatDateTime(paidAtIso);
  const selectedDate = formatDate(
    valueToString((deposit as any)?.selected_trip_date)
    || valueToString((deposit as any)?.selected_date)
    || valueToString((deposit as any)?.trip_date),
  );

  const subject = (() => {
    const cat = normalizeServiceCategory((deposit as any)?.resource_type);
    const label = cat ? cat.toUpperCase() : "SERVICE";
    const parts = [`[${label}] Deposit paid`];
    if (summary) parts.push(summary);
    if (reference) parts.push(reference);
    return parts.join(" — ");
  })();

  const customerName = String((contact as any)?.customer_name || "").trim();
  const customerEmail = String((contact as any)?.customer_email || "").trim();
  const customerPhone = String((contact as any)?.customer_phone || "").trim();

  const brandHeader = `
      <table role="presentation" style="width:100%; border-collapse:collapse; margin: 0 0 14px;">
        <tr>
          <td style="padding:0; vertical-align:middle;">
            <img src="${escapeHtml(BRAND_LOGO_URL)}" alt="CyprusEye.com" width="120" style="display:block; max-width:120px; height:auto; border:0; outline:none; text-decoration:none;" />
          </td>
          <td style="padding:0; text-align:right; vertical-align:middle; font-size:13px; color:#6b7280;">CyprusEye.com • Deposit</td>
        </tr>
      </table>`;

  const summaryRows = buildKeyValueRows(deposit, [
    { label: "Reference", value: reference },
    { label: "Service", value: summary },
    { label: "Selected date", value: selectedDate },
    { label: "Deposit", value: formatMoney(amount, currency) },
    { label: "Paid at", value: paidAt },
  ]);

  const summaryTable = summaryRows.length
    ? `
      <table style="width:100%; border-collapse:collapse; margin: 0;">
        ${summaryRows
          .map(
            (r) =>
              `<tr>
                <td style="padding:8px 10px; border:1px solid #e5e7eb; width: 34%; background:#f9fafb;"><strong>${escapeHtml(r.label)}</strong></td>
                <td style="padding:8px 10px; border:1px solid #e5e7eb;">${escapeHtml(r.value)}</td>
              </tr>`,
          )
          .join("")}
      </table>`
    : "";

  const contactRows = buildKeyValueRows(contact, [
    { label: "Customer", value: customerName },
    { label: "Email", value: customerEmail },
    { label: "Phone", value: customerPhone },
  ]);

  const contactTable = contactRows.length
    ? `
      <table style="width:100%; border-collapse:collapse; margin: 0;">
        ${contactRows
          .map(
            (r) =>
              `<tr>
                <td style="padding:8px 10px; border:1px solid #e5e7eb; width: 34%; background:#f9fafb;"><strong>${escapeHtml(r.label)}</strong></td>
                <td style="padding:8px 10px; border:1px solid #e5e7eb;">${escapeHtml(r.value)}</td>
              </tr>`,
          )
          .join("")}
      </table>`
    : "";

  const html = `
    <div style="font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, \"Apple Color Emoji\", \"Segoe UI Emoji\"; color:#111827; line-height:1.45;">
      <div style="margin:0 0 14px;">
        ${brandHeader}
        <div style="font-size:20px; font-weight:800; margin:0;">Deposit paid</div>
        <div style="font-size:13px; color:#6b7280; margin-top:6px;">${escapeHtml(paidAt)}</div>
      </div>
      <div style="font-size:14px; margin: 14px 0 0;">Customer deposit has been paid. You can contact the customer now.</div>
      ${summaryTable ? `<h3 style="margin:18px 0 8px; font-size:16px;">Summary</h3>${summaryTable}` : ""}
      ${contactTable ? `<h3 style="margin:18px 0 8px; font-size:16px;">Customer contact</h3>${contactTable}` : ""}
    </div>`;

  const textLines: string[] = [];
  textLines.push("Deposit paid");
  if (paidAt) textLines.push(`Paid at: ${paidAt}`);
  textLines.push("");
  if (summary) textLines.push(`Service: ${summary}`);
  if (reference) textLines.push(`Reference: ${reference}`);
  if (selectedDate) textLines.push(`Selected date: ${selectedDate}`);
  textLines.push(`Deposit: ${formatMoney(amount, currency)}`);
  textLines.push("");
  textLines.push("Customer contact:");
  if (customerName) textLines.push(`- Name: ${customerName}`);
  if (customerEmail) textLines.push(`- Email: ${customerEmail}`);
  if (customerPhone) textLines.push(`- Phone: ${customerPhone}`);
  return { subject, html, text: textLines.join("\n") };
}

async function markDepositCustomerEmailSentAt(supabase: any, depositRequestId: string) {
  const id = String(depositRequestId || "").trim();
  if (!id) return;
  try {
    const { error } = await supabase
      .from("service_deposit_requests")
      .update({ email_sent_at: new Date().toISOString() })
      .eq("id", id)
      .is("email_sent_at", null);
    if (error) console.error("Failed to mark service_deposit_requests.email_sent_at:", error);
  } catch (e) {
    console.error("Failed to mark service_deposit_requests.email_sent_at:", e);
  }
}

async function markDepositPartnerEmailSentAt(supabase: any, depositRequestId: string) {
  const id = String(depositRequestId || "").trim();
  if (!id) return;
  try {
    const { error } = await supabase
      .from("service_deposit_requests")
      .update({ partner_email_sent_at: new Date().toISOString() })
      .eq("id", id)
      .is("partner_email_sent_at", null);
    if (error) console.error("Failed to mark service_deposit_requests.partner_email_sent_at:", error);
  } catch (e) {
    console.error("Failed to mark service_deposit_requests.partner_email_sent_at:", e);
  }
}

function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value).replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      case "'":
        return "&#39;";
      default:
        return character;
    }
  });
}

function valueToString(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object") {
    try {
      if (Array.isArray(value)) {
        return value.map((v) => valueToString(v)).filter(Boolean).join(", ").trim();
      }

      const obj = value as Record<string, unknown>;
      const pick = (keys: string[]): string => {
        for (const key of keys) {
          const v = obj?.[key];
          if (v === null || v === undefined) continue;
          if (key === "title") {
            if (typeof v === "string") {
              const s = v.trim();
              if (s) return s;
            }
            if (typeof v === "object") {
              const en = valueToString((v as any)?.en);
              if (en) return en;
              const pl = valueToString((v as any)?.pl);
              if (pl) return pl;
            }
          }
          const s = valueToString(v);
          if (s) return s;
        }
        return "";
      };

      const best = pick([
        "trip_name",
        "trip_title",
        "hotel_name",
        "car_model",
        "service_name",
        "name",
        "full_name",
        "title",
        "hotel_slug",
        "trip_slug",
        "slug",
        "reference",
        "order_number",
        "id",
      ]);
      if (best) return best;

      const raw = JSON.stringify(value);
      if (raw && raw !== "{}" && raw !== "[]") {
        return raw.length > 200 ? `${raw.slice(0, 197)}...` : raw;
      }
    } catch (_e) {
      return "";
    }
    return "";
  }
  return String(value).trim();
}

function getField(record: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const v = (record as any)?.[key];
    const s = valueToString(v);
    if (s) return s;
  }
  return "";
}

function buildFromHeader(rawFrom: string): string {
  const raw = String(rawFrom || "").trim();
  const match = raw.match(/^.*<([^>]+)>\s*$/);
  const email = String(match ? match[1] : raw).trim();
  const finalEmail = email || "no-reply@wakacjecypr.com";
  return `CyprusEye.com <${finalEmail}>`;
}

const CYPRUS_TIMEZONE = "Asia/Nicosia";

function formatInCyprus(value: unknown, mode: "date" | "datetime"): string {
  const raw = valueToString(value);
  if (!raw) return "";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;

  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: CYPRUS_TIMEZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      ...(mode === "datetime"
        ? {
          hour: "2-digit",
          minute: "2-digit",
          hourCycle: "h23" as const,
        }
        : {}),
    }).formatToParts(d);

    const byType: Record<string, string> = {};
    for (const p of parts) {
      if (p.type && p.value) byType[p.type] = p.value;
    }

    const y = byType.year || "";
    const m = byType.month || "";
    const day = byType.day || "";
    if (!y || !m || !day) return raw;

    if (mode === "date") {
      return `${y}-${m}-${day}`;
    }

    const hh = byType.hour || "00";
    const mm = byType.minute || "00";
    return `${y}-${m}-${day} ${hh}:${mm}`;
  } catch (_e) {
    return raw;
  }
}

function formatDateTime(value: unknown): string {
  return formatInCyprus(value, "datetime");
}

function formatDate(value: unknown): string {
  return formatInCyprus(value, "date");
}

function normalizeMoney(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const s = valueToString(value);
  if (!s) return null;
  const n = Number(s.replace(/[^0-9.,-]/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

function formatMoney(amount: unknown, currency: unknown): string {
  const n = normalizeMoney(amount);
  if (n === null) return "";
  const cur = valueToString(currency) || "EUR";
  try {
    return new Intl.NumberFormat("en-GB", { style: "currency", currency: cur }).format(n);
  } catch (_e) {
    return `${n.toFixed(2)} ${cur}`;
  }
}

function clearTransportEmailFinancialFields(record: Record<string, unknown>): void {
  const keys = [
    "total_price",
    "total",
    "amount_total",
    "grand_total",
    "total_amount",
    "price_total",
    "confirmed_paid_gross",
    "paid_amount",
    "amount_paid",
    "balance_due",
    "remaining_amount",
    "remaining_due",
  ];
  for (const key of keys) {
    (record as any)[key] = null;
  }
}

function formatTime(value: unknown): string {
  const raw = valueToString(value);
  if (!raw) return "";
  const match = raw.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return raw;
  const hh = String(match[1] || "").padStart(2, "0");
  const mm = String(match[2] || "").padStart(2, "0");
  return `${hh}:${mm}`;
}

const NOISE_FIELDS = new Set([
  "updated_at",
  "updatedAt",
  "quoted_price",
  "quotedPrice",
  "notification_sent",
  "notificationSent",
  "customer_received_email_sent_at",
  "items",
]);

function isNoiseField(key: string): boolean {
  if (!key) return true;
  if (NOISE_FIELDS.has(key)) return true;
  const lower = key.toLowerCase();
  if (lower === "updated_at" || lower === "quoted_price") return true;
  return false;
}

function formatRecordValueForEmail(params: {
  key: string;
  value: unknown;
  record: Record<string, unknown>;
}): string {
  const { key, value, record } = params;
  if (value === null || value === undefined) return "";

  const currency = getField(record, ["currency", "currency_code"]);
  const lower = key.toLowerCase();

  if (
    lower === "total" ||
    lower === "total_price" ||
    lower === "amount_total" ||
    lower === "grand_total" ||
    lower === "total_amount" ||
    lower === "price_total" ||
    lower === "subtotal" ||
    lower === "unit_price"
  ) {
    return formatMoney(value, currency) || valueToString(value);
  }

  if (
    lower === "pickup_date" ||
    lower === "return_date" ||
    lower === "start_date" ||
    lower === "end_date" ||
    lower === "from_date" ||
    lower === "to_date" ||
    lower === "date_from" ||
    lower === "date_to" ||
    lower === "trip_date" ||
    lower === "check_in" ||
    lower === "check_out" ||
    lower === "checkin" ||
    lower === "checkout"
  ) {
    return formatDate(value) || valueToString(value);
  }

  if (lower === "pickup_time" || lower === "return_time" || lower === "checkin_time" || lower === "checkout_time") {
    return formatTime(value) || valueToString(value);
  }

  if (lower.endsWith("_at") || lower === "createdat" || lower === "created_at") {
    return formatDateTime(value) || valueToString(value);
  }

  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch (_e) {
      return valueToString(value);
    }
  }

  return valueToString(value);
}

function buildFormDataRows(category: Category, record: Record<string, unknown>): Array<{ label: string; value: string }> {
  const priorityKeysByCategory: Record<Category, string[]> = {
    cars: [
      "car_model",
      "car",
      "vehicle",
      "offer_id",
      "location",
      "pickup_location",
      "pick_up_location",
      "pickup_place",
      "return_location",
      "dropoff_location",
      "drop_off_location",
      "dropoff_place",
      "pickup_date",
      "start_date",
      "from_date",
      "date_from",
      "pickup_time",
      "return_date",
      "end_date",
      "to_date",
      "date_to",
      "return_time",
      "total_price",
      "total",
      "currency",
      "child_seats",
      "young_driver",
      "full_insurance",
      "num_passengers",
      "country",
      "source",
      "status",
    ],
    trips: [
      "trip_name",
      "trip_title",
      "title",
      "service_name",
      "trip_date",
      "date",
      "people",
      "guests",
      "adults",
      "participants",
      "persons",
      "pickup_location",
      "pick_up_location",
      "hotel",
      "pickup_place",
      "total_price",
      "total",
      "currency",
      "country",
      "source",
      "status",
    ],
    hotels: [
      "hotel_name",
      "hotel",
      "name_hotel",
      "property_name",
      "check_in",
      "checkin",
      "check_out",
      "checkout",
      "guests",
      "people",
      "adults",
      "persons",
      "rooms",
      "room_type",
      "meal_plan",
      "total_price",
      "total",
      "currency",
      "country",
      "source",
      "status",
    ],
    transport: [
      "route_label",
      "route_name",
      "route_id",
      "origin_location_name",
      "origin_location_id",
      "destination_location_name",
      "destination_location_id",
      "travel_date",
      "travel_time",
      "return_travel_date",
      "return_travel_time",
      "is_round_trip",
      "trip_mode",
      "num_passengers",
      "num_bags",
      "num_oversize_bags",
      "child_seats",
      "booster_seats",
      "waiting_minutes",
      "pickup_address",
      "dropoff_address",
      "flight_number",
      "return_flight_number",
      "total_price",
      "currency",
      "status",
      "payment_status",
    ],
    shop: [
      "order_number",
      "customer_name",
      "customer_email",
      "customer_phone",
      "payment_status",
      "total",
      "amount_total",
      "grand_total",
      "total_amount",
      "currency",
      "currency_code",
      "shipping_name",
      "shipping_email",
      "shipping_phone",
      "shipping_address",
      "shipping_city",
      "shipping_postal_code",
      "shipping_country",
      "billing_name",
      "billing_email",
      "billing_phone",
      "billing_address",
      "billing_city",
      "billing_postal_code",
      "billing_country",
      "source",
    ],
    partners: [
      "partner_name",
      "partner_id",
      "requested_amount",
      "currency",
      "threshold",
      "threshold_at_request",
      "payout_threshold",
      "requested_by",
      "status",
      "created_at",
    ],
  };

  const preferredLabels: Record<string, string> = {
    car_model: "Car",
    offer_id: "Offer ID",
    pickup_location: "Pick-up",
    pick_up_location: "Pick-up",
    pickup_place: "Pick-up",
    dropoff_location: "Drop-off",
    drop_off_location: "Drop-off",
    dropoff_place: "Drop-off",
    return_location: "Drop-off",
    start_date: "From",
    end_date: "To",
    pickup_date: "From",
    return_date: "To",
    total_price: "Total",
  };

  const used = new Set<string>();
  const usedLabels = new Set<string>();
  const rows: Array<{ label: string; value: string }> = [];

  const priorityKeys = priorityKeysByCategory[category] || [];
  for (const key of priorityKeys) {
    if (isNoiseField(key)) continue;
    if (!(key in record)) continue;
    const formatted = formatRecordValueForEmail({ key, value: (record as any)[key], record });
    const value = String(formatted || "").trim();
    if (!value) continue;
    const label = preferredLabels[key] || labelForField(key);
    if (label && usedLabels.has(label)) continue;
    used.add(key);
    if (label) usedLabels.add(label);
    rows.push({ label, value });
  }

  const otherKeys = Object.keys(record)
    .filter((k) => !used.has(k))
    .filter((k) => !isNoiseField(k))
    .filter((k) => {
      const v = (record as any)[k];
      const s = formatRecordValueForEmail({ key: k, value: v, record });
      return Boolean(String(s || "").trim());
    })
    .sort((a, b) => a.localeCompare(b));

  for (const key of otherKeys) {
    const value = String(formatRecordValueForEmail({ key, value: (record as any)[key], record }) || "").trim();
    if (!value) continue;
    const label = preferredLabels[key] || labelForField(key);
    if (label && usedLabels.has(label)) continue;
    if (label) usedLabels.add(label);
    rows.push({ label, value });
  }

  return rows;
}

function labelForField(key: string): string {
  const normalized = key
    .replace(/_+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!normalized) return "";
  return normalized
    .split(" ")
    .map((p) => (p ? p[0].toUpperCase() + p.slice(1) : p))
    .join(" ");
}

function toTitle(value: string): string {
  return String(value || "")
    .toLowerCase()
    .replace(/(^|\s|_)([a-z])/g, (_m, sep, chr) => `${sep}${String(chr).toUpperCase()}`)
    .replace(/_/g, " ")
    .trim();
}

function normalizeCategory(category: string | undefined | null): Category | null {
  const c = (category || "").toLowerCase();
  if (c === "shop" || c === "shop_orders" || c === "shop_order_history") return "shop";
  if (c === "car" || c === "cars" || c === "car_bookings") return "cars";
  if (c === "hotel" || c === "hotels" || c === "hotel_bookings") return "hotels";
  if (c === "trip" || c === "trips" || c === "trip_bookings") return "trips";
  if (c === "transport" || c === "transports" || c === "transport_booking" || c === "transport_bookings") return "transport";
  if (c === "partners" || c === "partner" || c === "affiliate_cashout_requests") return "partners";
  return null;
}

async function getAdminNotificationEmails(supabase: any): Promise<string> {
  const { data, error } = await supabase
    .from("shop_settings")
    .select("admin_notification_email")
    .eq("id", 1)
    .single();

  if (error) {
    console.error("Failed to load shop_settings.admin_notification_email:", error);
    const envFallback = ((
      Deno.env.get("ADMIN_NOTIFICATION_EMAILS") ||
      Deno.env.get("ADMIN_NOTIFICATION_EMAIL") ||
      ""
    ) as string).trim();
    return envFallback;
  }

  const dbValue = ((data as any)?.admin_notification_email || "") as string;
  const envFallback = ((
    Deno.env.get("ADMIN_NOTIFICATION_EMAILS") ||
    Deno.env.get("ADMIN_NOTIFICATION_EMAIL") ||
    ""
  ) as string).trim();

  return [dbValue, envFallback].filter(Boolean).join(",");
}

async function getAdminNotifySecret(supabase: any): Promise<string> {
  const { data, error } = await supabase
    .from("shop_settings")
    .select("admin_notify_secret")
    .eq("id", 1)
    .single();

  if (error) {
    console.error("Failed to load shop_settings.admin_notify_secret:", error);
    return "";
  }

  return String((data as any)?.admin_notify_secret || "").trim();
}

function resolveRecipients(category: Category, raw: string): string[] {
  const recipients = parseRecipients(raw);
  if (recipients.length) return recipients;
  if (category === "cars" || category === "transport") return ["kontakt@wakacjecypr.com"];
  return [];
}

function buildMailTransport() {
  const hostRaw = (Deno.env.get("SMTP_HOST") || "").trim();
  if (!hostRaw || hostRaw.toUpperCase().includes("WKLEJ_SMTP_HOST")) return null;
  const host = hostRaw;

  const portEnv = (Deno.env.get("SMTP_PORT") || "").trim();
  const portParsed = portEnv ? Number.parseInt(portEnv, 10) : Number.NaN;
  const secureEnv = Deno.env.get("SMTP_SECURE");
  const secure = secureEnv ? secureEnv === "true" : (Number.isFinite(portParsed) ? portParsed === 465 : true);

  const user = Deno.env.get("SMTP_USER") || "";
  const pass = Deno.env.get("SMTP_PASS") || "";

  const transportConfig: any = {
    host,
    secure,
  };

  if (Number.isFinite(portParsed)) {
    transportConfig.port = portParsed;
  } else {
    transportConfig.port = secure ? 465 : 587;
  }

  if (user && pass) {
    transportConfig.auth = { user, pass };
  }

  return nodemailer.createTransport(transportConfig);
}

function getMailRelayBaseUrl(): string {
  const explicit = (Deno.env.get("MAIL_RELAY_BASE_URL") || "").trim();
  const base = explicit || (Deno.env.get("ADMIN_PANEL_BASE_URL") || "").trim() || "https://cypruseye.com";
  const trimmed = base.endsWith("/") ? base.slice(0, -1) : base;
  try {
    return new URL(trimmed).origin;
  } catch (_e) {
    return trimmed;
  }
}

async function tryRelayEmail(params: {
  to: string[];
  subject: string;
  text: string;
  html: string;
  secret?: string;
}): Promise<{ ok: boolean; status?: number; error?: string }> {
  const base = getMailRelayBaseUrl();
  const secret = String(params.secret || (Deno.env.get("ADMIN_NOTIFY_SECRET") || "")).trim();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (secret) headers["x-admin-notify-secret"] = secret;

  try {
    const resp = await fetch(`${base}/api/notifications/admin`, {
      method: "POST",
      headers,
      body: JSON.stringify({ to: params.to, subject: params.subject, text: params.text, html: params.html }),
    });
    if (!resp.ok) {
      let errText = "";
      try {
        errText = await resp.text();
      } catch (_e) {
        errText = "";
      }
      return { ok: false, status: resp.status, error: errText || resp.statusText };
    }
    return { ok: true, status: resp.status };
  } catch (e) {
    return { ok: false, error: e?.message || String(e) };
  }
}

function buildAdminPanelLink(category: Category, recordId: string): string {
  const base = (Deno.env.get("ADMIN_PANEL_BASE_URL") || "").trim();
  if (!base) return "";

  const normalizedBase = base.endsWith("/") ? base.slice(0, -1) : base;

  if (category === "partners") {
    return `${normalizedBase}/admin/dashboard.html#partners`;
  }

  const view = category === "shop" ? "shop" : category;
  return `${normalizedBase}/admin/dashboard.html#${encodeURIComponent(view)}:${encodeURIComponent(recordId)}`;
}

function buildPartnerPanelLink(fulfillmentId?: string): string {
  const base = getMailRelayBaseUrl();
  const normalizedBase = base.endsWith("/") ? base.slice(0, -1) : base;
  const baseUrl = `${normalizedBase}/partners/`;
  const fid = String(fulfillmentId || "").trim();
  if (!fid) return baseUrl;
  return `${baseUrl}#fulfillments:${encodeURIComponent(fid)}`;
}

function eventLabel(event: AdminEvent): string {
  if (event === "paid") return "Paid";
  if (event === "deposit_paid") return "Deposit paid";
  if (event === "partner_rejected") return "Partner Rejected";
  if (event === "partner_sla") return "Partner SLA";
  if (event === "partner_accepted") return "Partner Accepted";
  if (event === "partner_pending_acceptance") return "Pending acceptance";
  if (event === "customer_received") return "Customer confirmation";
  if (event === "customer_deposit_requested") return "Deposit payment requested";
  if (event === "customer_deposit_paid") return "Deposit paid";
  if (event === "partner_deposit_paid") return "Deposit paid";
  if (event === "trip_date_options_ready") return "Date options sent to customer";
  if (event === "trip_date_selected") return "Customer selected trip date";
  if (event === "affiliate_cashout_requested") return "Affiliate cashout requested";
  if (event === "partner_plus_application_created") return "Partner+ application";
  return "New";
}

function normalizeDepositLang(value: unknown): "pl" | "en" {
  const v = String(value || "").trim().toLowerCase();
  return v === "pl" || v.startsWith("pl-") || v.startsWith("pl_") ? "pl" : "en";
}

function normalizeServiceCategory(value: unknown): Category | null {
  const v = String(value || "").trim().toLowerCase();
  if (v === "cars" || v === "car") return "cars";
  if (v === "trips" || v === "trip") return "trips";
  if (v === "hotels" || v === "hotel") return "hotels";
  if (v === "transport" || v === "transports" || v === "transfer" || v === "transfers") return "transport";
  return null;
}

function normalizeTransportRouteToken(value: unknown): string {
  const text = String(value || "").trim();
  if (!text) return "";
  if (text === "—") return "";
  if (/^unknown$/i.test(text)) return "";
  if (/^unknown location$/i.test(text)) return "";
  return text;
}

function buildTransportRouteLabel(record: Record<string, unknown>): string {
  const explicit = normalizeTransportRouteToken(getField(record, ["route_label", "route_name", "route_display_name", "summary"]));
  if (explicit && !/unknown location/i.test(explicit)) return explicit;

  const origin = normalizeTransportRouteToken(getField(record, [
    "origin_location_name",
    "origin_location_label",
    "origin_name",
    "pickup_location",
    "pickup_place",
  ]));
  const destination = normalizeTransportRouteToken(getField(record, [
    "destination_location_name",
    "destination_location_label",
    "destination_name",
    "dropoff_location",
    "dropoff_place",
  ]));
  const outboundLabel = origin && destination
    ? `${origin} → ${destination}`
    : (origin || destination || "");

  const returnOrigin = normalizeTransportRouteToken(getField(record, [
    "return_origin_location_name",
    "return_origin_location_label",
    "return_origin_name",
    "return_pickup_location",
    "return_pickup_place",
  ]));
  const returnDestination = normalizeTransportRouteToken(getField(record, [
    "return_destination_location_name",
    "return_destination_location_label",
    "return_destination_name",
    "return_dropoff_location",
    "return_dropoff_place",
  ]));
  const tripType = String(getField(record, ["trip_type"]) || "").trim().toLowerCase();
  const hasReturn = tripType === "round_trip" || Boolean(returnOrigin || returnDestination || getField(record, ["return_route_id", "return_travel_date"]));

  if (!hasReturn) return outboundLabel;
  if (!returnOrigin && !returnDestination) return outboundLabel ? `${outboundLabel} (Round trip)` : "Round trip";

  if (origin && destination && returnOrigin && returnDestination) {
    if (origin === returnDestination && destination === returnOrigin) {
      return `${origin} ↔ ${destination}`;
    }
    return `${origin} → ${destination} | ${returnOrigin} → ${returnDestination}`;
  }

  const returnLabel = `${returnOrigin || "Origin"} → ${returnDestination || "Destination"}`;
  if (!outboundLabel) return returnLabel;
  if (outboundLabel === returnLabel) return `${outboundLabel} (Round trip)`;
  return `${outboundLabel} | ${returnLabel}`;
}

function buildSubject(params: {
  category: Category;
  event: AdminEvent;
  recordId: string;
  record: Record<string, unknown>;
}): string {
  const label = params.category.toUpperCase();
  const displayReference = params.category === "cars"
    ? firstNonEmpty(getField(params.record, ["booking_reference", "reference"]), params.recordId)
    : params.recordId;

  if (params.event === "affiliate_cashout_requested") {
    const partnerName = getField(params.record, ["partner_name", "partner", "partnerName", "name"]);
    const amount = formatMoney(
      getField(params.record, ["requested_amount", "amount", "requestedAmount"]),
      getField(params.record, ["currency"]),
    );
    const parts = [`[${label}] Affiliate cashout requested`];
    if (partnerName) parts.push(String(partnerName));
    if (amount) parts.push(String(amount));
    return parts.join(" — ");
  }

  if (params.event === "partner_plus_application_created") {
    const service = getField(params.record, ["service", "company", "brand", "business_name"]);
    const applicant = getField(params.record, ["name", "customer_name", "full_name"]);
    const packageTier = getField(params.record, ["package_tier", "package", "plan"]);
    const parts = [`[${label}] New Partner+ application`];
    if (service) parts.push(service);
    if (applicant) parts.push(applicant);
    if (packageTier) parts.push(packageTier);
    return parts.join(" — ");
  }

  if (params.event === "partner_pending_acceptance") {
    const reference = getField(params.record, ["reference", "order_number", "orderNumber"]);
    const service = getField(params.record, [
      "route_label",
      "route_name",
      "summary",
      "car_model",
      "trip_name",
      "hotel_name",
    ]) || buildTransportRouteLabel(params.record);
    const parts = [`[${label}] Action required`];
    if (reference) parts.push(reference);
    if (service) parts.push(service);
    return parts.join(" — ");
  }

  if (params.event === "partner_accepted") {
    const parts = [`[${label}] Partner accepted #${displayReference}`];
    const service = getField(params.record, [
      "route_label",
      "route_name",
      "summary",
      "car_model",
      "trip_name",
      "trip_title",
      "hotel_name",
      "hotel",
      "order_number",
    ]) || buildTransportRouteLabel(params.record);
    if (service) parts.push(service);
    return parts.join(" — ");
  }

  if (params.event === "customer_received") {
    const parts = [`[${label}] Customer confirmation #${displayReference}`];
    const service = getField(params.record, [
      "car_model",
      "trip_name",
      "trip_title",
      "title",
      "trip_slug",
      "hotel_name",
      "hotel",
      "hotel_slug",
      "route_label",
      "route_name",
      "order_number",
    ]);
    if (service) parts.push(service);
    return parts.join(" — ");
  }

  if (params.event === "trip_date_options_ready") {
    const tripName = getField(params.record, ["trip_name", "trip_title", "title", "trip_slug", "summary"]);
    const parts = [`[${label}] Date options sent #${params.recordId}`];
    if (tripName) parts.push(tripName);
    return parts.join(" — ");
  }

  if (params.event === "trip_date_selected") {
    const selectedDate = formatDate(getField(params.record, ["selected_date", "selected_trip_date", "trip_date"]));
    const tripName = getField(params.record, ["trip_name", "trip_title", "title", "trip_slug", "summary"]);
    const parts = [`[${label}] Customer selected trip date #${params.recordId}`];
    if (tripName) parts.push(tripName);
    if (selectedDate) parts.push(selectedDate);
    return parts.join(" — ");
  }

  const customerName = getField(params.record, [
    "customer_name",
    "full_name",
    "name",
    "first_name",
    "last_name",
  ]);

  const categoryMeta = (() => {
    if (params.category === "cars") {
      const carName = getField(params.record, ["car_model", "car", "vehicle", "model"]);
      const from = formatDate(getField(params.record, ["start_date", "pickup_date", "from_date", "date_from"]));
      const to = formatDate(getField(params.record, ["end_date", "return_date", "to_date", "date_to"]));
      const datePart = [from, to].filter(Boolean).join(" → ");
      return { what: "booking", name: carName, date: datePart };
    }
    if (params.category === "trips") {
      const tripName = getField(params.record, ["trip_name", "trip_title", "title", "service_name"]);
      const date = formatDate(getField(params.record, ["trip_date", "date", "start_date"]));
      return { what: "booking", name: tripName, date };
    }
    if (params.category === "hotels") {
      const hotelName = getField(params.record, ["hotel_name", "hotel", "name_hotel", "property_name"]);
      const checkIn = formatDate(getField(params.record, ["check_in", "checkin", "start_date", "date_from"]));
      const checkOut = formatDate(getField(params.record, ["check_out", "checkout", "end_date", "date_to"]));
      const datePart = [checkIn, checkOut].filter(Boolean).join(" → ");
      return { what: "booking", name: hotelName, date: datePart };
    }
    if (params.category === "transport") {
      const routeName = buildTransportRouteLabel(params.record);
      const date = formatDate(getField(params.record, ["travel_date"]));
      const time = formatTime(getField(params.record, ["travel_time"]));
      const datePart = [date, time].filter(Boolean).join(" ");
      return { what: "booking", name: routeName, date: datePart };
    }
    return { what: params.category === "shop" ? "order" : "booking", name: "", date: "" };
  })();

  if (params.category === "shop" && params.event === "paid") {
    const amount =
      formatMoney(
        getField(params.record, ["total", "amount_total", "grand_total", "total_amount", "price_total"]),
        getField(params.record, ["currency", "currency_code"]),
      ) || "";
    const items = Array.isArray((params.record as any)?.items) ? ((params.record as any).items as any[]) : [];
    const firstItemName = items.length
      ? (valueToString(items[0]?.product_name) || valueToString(items[0]?.name) || "")
      : "";
    const parts = [`[${label}] Paid order #${params.recordId}`];
    if (amount) parts.push(amount);
    if (firstItemName) parts.push(firstItemName);
    if (customerName) parts.push(customerName);
    return parts.join(" — ");
  }

  if (params.event === "partner_rejected") {
    const parts = [`[${label}] Partner rejected #${displayReference}`];
    if (categoryMeta.name) parts.push(categoryMeta.name);
    if (categoryMeta.date) parts.push(categoryMeta.date);
    const rejectReason = getField(params.record, ["rejected_reason", "rejection_reason", "reason", "note"]);
    if (rejectReason) {
      const shortReason = rejectReason.length > 80 ? `${rejectReason.slice(0, 77)}...` : rejectReason;
      parts.push(shortReason);
    }
    return parts.join(" — ");
  }
  if (params.event === "partner_sla") {
    const parts = [`[${label}] SLA: no partner response #${displayReference}`];
    if (categoryMeta.name) parts.push(categoryMeta.name);
    if (categoryMeta.date) parts.push(categoryMeta.date);
    return parts.join(" — ");
  }

  const parts = [`[${label}] New ${categoryMeta.what} #${displayReference}`];
  if (categoryMeta.name) parts.push(categoryMeta.name);
  if (categoryMeta.date) parts.push(categoryMeta.date);
  if (customerName) parts.push(customerName);
  return parts.join(" — ");
}

function resolveCustomerRecipients(category: Category, record: Record<string, unknown>): string[] {
  if (category === "cars") return parseRecipients(getField(record, ["email"]));
  if (category === "shop") return parseRecipients(getField(record, ["customer_email"]));
  if (category === "trips") return parseRecipients(getField(record, ["customer_email"]));
  if (category === "hotels") return parseRecipients(getField(record, ["customer_email"]));
  if (category === "transport") return parseRecipients(getField(record, ["customer_email", "email"]));
  return [];
}

function buildCustomerReceivedSubject(params: {
  category: Category;
  recordId: string;
  record: Record<string, unknown>;
}): string {
  const label = params.category.toUpperCase();
  const displayReference = params.category === "cars"
    ? firstNonEmpty(getField(params.record, ["booking_reference", "reference"]), params.recordId)
    : params.recordId;
  const name = (() => {
    if (params.category === "cars") return getField(params.record, ["car_model", "vehicle", "car"]);
    if (params.category === "trips") return getField(params.record, ["trip_name", "trip_title", "title", "trip_slug"]);
    if (params.category === "hotels") return getField(params.record, ["hotel_name", "hotel_slug", "hotel"]);
    if (params.category === "transport") return buildTransportRouteLabel(params.record);
    if (params.category === "shop") return getField(params.record, ["order_number"]);
    return "";
  })();
  const parts = [`[${label}] We received your request`];
  if (name) parts.push(name);
  parts.push(`#${displayReference}`);
  return parts.join(" — ");
}

function renderCustomerReceivedEmail(params: {
  category: Category;
  recordId: string;
  record: Record<string, unknown>;
}): { subject: string; html: string; text: string } {
  const { category, recordId, record } = params;
  const bookingReference = firstNonEmpty(
    getField(record, ["booking_reference", "reference", "order_number", "orderNumber"]),
    recordId,
  );

  const createdAtIso = getField(record, ["created_at", "createdAt"]) || new Date().toISOString();
  const createdAt = formatDateTime(createdAtIso);
  const customerName = getField(record, ["customer_name", "full_name", "name", "customerName"]);

  const greeting = customerName ? `Hi ${customerName},` : "Hello,";
  const receivedWhat = category === "shop" ? "order" : "booking request";
  const receivedLinePrimary = "Thank you for your message. Your request has been received and is now in our system.";
  const receivedLineSecondary = category === "transport"
    ? "We are now checking driver availability. After a driver is confirmed, we will email you with the payment link and next steps."
    : "We will get back to you shortly with confirmation and next steps.";

  const currency = getField(record, ["currency", "currency_code"]) || "EUR";

  const summaryRows = (() => {
    if (category === "cars") {
      return buildKeyValueRows(record, [
        { label: "Reference", value: bookingReference },
        { label: "Vehicle", value: getField(record, ["car_model", "vehicle", "car"]) },
        {
          label: "Pick-up",
          value: [
            formatDate(getField(record, ["pickup_date"])),
            formatTime(getField(record, ["pickup_time"])),
            getField(record, ["pickup_location"]),
            getField(record, ["pickup_address"]),
          ]
            .filter(Boolean)
            .join(" • "),
        },
        {
          label: "Return",
          value: [
            formatDate(getField(record, ["return_date"])),
            formatTime(getField(record, ["return_time"])),
            getField(record, ["return_location"]),
            getField(record, ["return_address"]),
          ]
            .filter(Boolean)
            .join(" • "),
        },
        { label: "Passengers", value: getField(record, ["num_passengers"]) },
        { label: "Child seats", value: getField(record, ["child_seats"]) },
        { label: "Flight number", value: getField(record, ["flight_number"]) },
      ]);
    }

    if (category === "trips") {
      return buildKeyValueRows(record, [
        { label: "Reference", value: recordId },
        { label: "Trip", value: getField(record, ["trip_name", "trip_title", "title", "trip_slug"]) },
        { label: "Preferred date", value: formatDate(getField(record, ["trip_date"])) },
        {
          label: "Stay on Cyprus",
          value: [
            formatDate(getField(record, ["arrival_date"])),
            formatDate(getField(record, ["departure_date"])),
          ]
            .filter(Boolean)
            .join(" → "),
        },
        {
          label: "Participants",
          value: [
            getField(record, ["num_adults"]) ? `${getField(record, ["num_adults"]) } adult(s)` : "",
            getField(record, ["num_children"]) ? `${getField(record, ["num_children"]) } child(ren)` : "",
          ]
            .filter(Boolean)
            .join(", "),
        },
      ]);
    }

    if (category === "hotels") {
      return buildKeyValueRows(record, [
        { label: "Reference", value: recordId },
        { label: "Hotel", value: getField(record, ["hotel_name", "hotel_slug", "hotel"]) },
        { label: "Check-in", value: formatDate(getField(record, ["arrival_date"])) },
        { label: "Check-out", value: formatDate(getField(record, ["departure_date"])) },
        {
          label: "Guests",
          value: [
            getField(record, ["num_adults"]) ? `${getField(record, ["num_adults"]) } adult(s)` : "",
            getField(record, ["num_children"]) ? `${getField(record, ["num_children"]) } child(ren)` : "",
          ]
            .filter(Boolean)
            .join(", "),
        },
      ]);
    }

    if (category === "transport") {
      const travelLine = [
        formatDate(getField(record, ["travel_date"])),
        formatTime(getField(record, ["travel_time"])),
      ]
        .filter(Boolean)
        .join(" • ");
      const returnLine = [
        formatDate(getField(record, ["return_travel_date"])),
        formatTime(getField(record, ["return_travel_time"])),
      ]
        .filter(Boolean)
        .join(" • ");

      return buildKeyValueRows(record, [
        { label: "Reference", value: recordId },
        { label: "Route", value: buildTransportRouteLabel(record) },
        { label: "Outbound", value: travelLine },
        { label: "Return", value: returnLine },
        { label: "Passengers", value: getField(record, ["num_passengers"]) },
        { label: "Small backpacks", value: getField(record, ["num_bags"]) },
        { label: "Large bags (15kg+)", value: getField(record, ["num_oversize_bags"]) },
        { label: "Pick-up address", value: getField(record, ["pickup_address"]) },
        { label: "Drop-off address", value: getField(record, ["dropoff_address"]) },
        { label: "Flight number", value: getField(record, ["flight_number"]) },
        { label: "Return flight number", value: getField(record, ["return_flight_number"]) },
      ]);
    }

    const total =
      formatMoney(getField(record, ["total", "amount_total", "grand_total", "total_amount", "price_total"]), currency) || "";
    return buildKeyValueRows(record, [
      { label: "Order number", value: getField(record, ["order_number"]) || recordId },
      { label: "Total", value: total },
      { label: "Currency", value: currency },
    ]);
  })();

  const summaryTable = summaryRows.length
    ? `
      <table style="width:100%; border-collapse:collapse; margin: 0;">
        ${summaryRows
          .map(
            (r) =>
              `<tr>
                <td style="padding:8px 10px; border:1px solid #e5e7eb; width: 34%; background:#f9fafb;"><strong>${escapeHtml(r.label)}</strong></td>
                <td style="padding:8px 10px; border:1px solid #e5e7eb;">${escapeHtml(r.value)}</td>
              </tr>`,
          )
          .join("")}
      </table>`
    : "";

  const items = Array.isArray((record as any)?.items) ? ((record as any).items as any[]) : [];
  const itemsLines = items
    .map((item) => {
      const qty = valueToString(item?.quantity);
      const name = valueToString(item?.product_name) || valueToString(item?.name);
      const variant = valueToString(item?.variant_name);
      const line = [qty ? `${qty}×` : "", name, variant ? `(${variant})` : ""].filter(Boolean).join(" ").trim();
      return line;
    })
    .filter(Boolean);

  const itemsBlock = category === "shop" && itemsLines.length
    ? `
      <h3 style="margin:18px 0 8px; font-size:16px;">Items</h3>
      <table style="width:100%; border-collapse:collapse; margin: 0;">
        ${itemsLines
          .map(
            (line) =>
              `<tr>
                <td style="padding:8px 10px; border:1px solid #e5e7eb;">${escapeHtml(line)}</td>
              </tr>`,
          )
          .join("")}
      </table>`
    : "";

  const cta = `<a href="${escapeHtml(CUSTOMER_HOMEPAGE_URL)}" style="display:inline-block; padding:10px 14px; background:#111827; color:#ffffff; text-decoration:none; border-radius:6px; font-weight:600;">Return to CyprusEye.com</a>`;

  const subject = buildCustomerReceivedSubject({ category, recordId, record });

  const brandHeader = `
      <table role="presentation" style="width:100%; border-collapse:collapse; margin: 0 0 14px;">
        <tr>
          <td style="padding:0; vertical-align:middle;">
            <img src="${escapeHtml(BRAND_LOGO_URL)}" alt="CyprusEye.com" width="120" style="display:block; max-width:120px; height:auto; border:0; outline:none; text-decoration:none;" />
          </td>
          <td style="padding:0; text-align:right; vertical-align:middle; font-size:13px; color:#6b7280;">CyprusEye.com • Confirmation</td>
        </tr>
      </table>`;

  const html = `
    <div style="font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, \"Apple Color Emoji\", \"Segoe UI Emoji\"; color:#111827; line-height:1.45;">
      <div style="margin:0 0 14px;">
        ${brandHeader}
        <div style="font-size:20px; font-weight:800; margin:0;">We received your ${escapeHtml(receivedWhat)}</div>
        <div style="font-size:13px; color:#6b7280; margin-top:6px;">${escapeHtml(createdAt)}</div>
      </div>

      <div style="font-size:14px; margin: 14px 0 0;">
        <div style="margin:0 0 10px;">${escapeHtml(greeting)}</div>
        <div style="margin:0 0 10px;">${escapeHtml(receivedLinePrimary)}</div>
        <div style="margin:0 0 10px;">${escapeHtml(receivedLineSecondary)}</div>
      </div>

      ${summaryTable ? `<h3 style="margin:18px 0 8px; font-size:16px;">Summary</h3>${summaryTable}` : ""}
      ${itemsBlock}

      <div style="margin-top:18px;">${cta}</div>
      <div style="font-size:12px; color:#6b7280; margin-top:14px;">If you didn’t make this request, please ignore this email.</div>
    </div>`;

  const textLines: string[] = [];
  textLines.push(`We received your ${receivedWhat}`);
  if (createdAt) textLines.push(`Created: ${createdAt}`);
  textLines.push("");
  textLines.push(greeting);
  textLines.push(receivedLinePrimary);
  textLines.push(receivedLineSecondary);
  textLines.push("");
  if (summaryRows.length) {
    textLines.push("Summary:");
    for (const r of summaryRows) textLines.push(`- ${r.label}: ${r.value}`);
    textLines.push("");
  }
  if (category === "shop" && itemsLines.length) {
    textLines.push("Items:");
    for (const line of itemsLines) textLines.push(`- ${line}`);
    textLines.push("");
  }
  textLines.push(`Return to CyprusEye.com: ${CUSTOMER_HOMEPAGE_URL}`);

  return { subject, html, text: textLines.join("\n") };
}

async function markCustomerReceivedSentAt(supabase: any, category: Category, recordId: string) {
  const table = category === "cars"
    ? "car_bookings"
    : category === "trips"
    ? "trip_bookings"
    : category === "hotels"
    ? "hotel_bookings"
    : category === "transport"
    ? "transport_bookings"
    : "shop_orders";

  try {
    const { error } = await supabase
      .from(table)
      .update({ customer_received_email_sent_at: new Date().toISOString() })
      .eq("id", recordId)
      .is("customer_received_email_sent_at", null);
    if (error) console.error("Failed to mark customer_received_email_sent_at:", error);
  } catch (e) {
    console.error("Failed to mark customer_received_email_sent_at:", e);
  }
}

async function getPartnerNotificationEmails(supabase: any, partnerId: string): Promise<string[]> {
  const pid = String(partnerId || "").trim();
  if (!pid) return [];

  try {
    const { data, error } = await supabase
      .from("partners")
      .select("notification_email, email")
      .eq("id", pid)
      .maybeSingle();
    if (!error) {
      const fromPartner = parseRecipients(String((data as any)?.notification_email || ""));
      if (fromPartner.length) return fromPartner;

      const fromEmail = parseRecipients(String((data as any)?.email || ""));
      if (fromEmail.length) return fromEmail;
    }
  } catch (_e) {}

  try {
    const { data, error } = await supabase
      .from("partner_users")
      .select("user_id")
      .eq("partner_id", pid)
      .limit(50);
    if (error) throw error;
    const userIds = (Array.isArray(data) ? data : []).map((r: any) => r?.user_id).filter(Boolean);
    if (!userIds.length) return [];

    const { data: profs, error: pErr } = await supabase
      .from("profiles")
      .select("email")
      .in("id", userIds)
      .limit(50);
    if (pErr) throw pErr;

    const emails = (Array.isArray(profs) ? profs : []).map((r: any) => String(r?.email || "").trim()).filter(Boolean);
    return parseRecipients(emails.join(","));
  } catch (_e) {
    return [];
  }
}

function renderPartnerPendingEmail(params: {
  category: Category;
  fulfillmentId: string;
  record: Record<string, unknown>;
}): { html: string; text: string } {
  const { category, fulfillmentId, record } = params;

  const createdAtIso =
    getField(record, ["created_at", "createdAt", "inserted_at", "submitted_at", "timestamp"]) ||
    new Date().toISOString();
  const createdAt = formatDateTime(createdAtIso);
  const partnerLink = buildPartnerPanelLink(fulfillmentId);

  const reference = getField(record, ["reference", "order_number", "orderNumber"]);
  const summary = getField(record, ["summary", "route_label", "route_name"]) || buildTransportRouteLabel(record) || getField(record, ["resource_type"]);
  const currency = getField(record, ["currency", "currency_code"]) || "EUR";

  const dateBlock = (() => {
    if (category === "trips") {
      const details = (record as any)?.details && typeof (record as any)?.details === "object" ? ((record as any).details as any) : null;
      const preferred = details?.preferred_date || details?.preferredDate || details?.trip_date || details?.tripDate || null;
      const arrival = details?.arrival_date || details?.arrivalDate || null;
      const departure = details?.departure_date || details?.departureDate || null;
      const adults = details?.num_adults ?? details?.numAdults ?? null;
      const children = details?.num_children ?? details?.numChildren ?? null;

      const parts: Array<{ label: string; value: string }> = [];
      if (preferred) parts.push({ label: "Preferred date", value: formatDate(preferred) || valueToString(preferred) });
      if (arrival || departure) {
        parts.push({
          label: "Stay on Cyprus",
          value: [formatDate(arrival) || valueToString(arrival), formatDate(departure) || valueToString(departure)].filter(Boolean).join(" → "),
        });
      }
      if (adults != null || children != null) {
        parts.push({
          label: "Participants",
          value: `${Number(adults || 0)} adult(s), ${Number(children || 0)} child(ren)`,
        });
      }
      return parts;
    }

    if (category === "transport") {
      const details = (record as any)?.details && typeof (record as any)?.details === "object" ? ((record as any).details as any) : null;
      const outboundDate = details?.travel_date || details?.travelDate || details?.date || details?.start_date || getField(record, ["travel_date", "start_date"]) || null;
      const outboundTime = details?.travel_time || details?.travelTime || details?.time || getField(record, ["travel_time", "start_time"]) || null;
      const returnDate = details?.return_travel_date || details?.returnTravelDate || details?.return_date || details?.returnDate || getField(record, ["return_travel_date", "end_date"]) || null;
      const returnTime = details?.return_travel_time || details?.returnTravelTime || details?.return_time || details?.returnTime || getField(record, ["return_travel_time", "end_time"]) || null;
      const passengers = details?.num_passengers ?? details?.numPassengers ?? getField(record, ["num_passengers"]);
      const bagsSmall = details?.num_bags ?? details?.numBags ?? getField(record, ["num_bags"]);
      const bagsLarge = details?.num_oversize_bags ?? details?.numOversizeBags ?? getField(record, ["num_oversize_bags"]);
      const pickupAddress = details?.pickup_address ?? details?.pickupAddress ?? getField(record, ["pickup_address"]);
      const dropoffAddress = details?.dropoff_address ?? details?.dropoffAddress ?? getField(record, ["dropoff_address"]);
      const flightNumber = details?.flight_number ?? details?.flightNumber ?? getField(record, ["flight_number"]);
      const routeLabel = buildTransportRouteLabel(details || record);

      const parts: Array<{ label: string; value: string }> = [];
      if (routeLabel) parts.push({ label: "Route", value: routeLabel });
      if (outboundDate || outboundTime) {
        parts.push({
          label: "Outbound",
          value: [formatDate(outboundDate) || valueToString(outboundDate), formatTime(outboundTime) || valueToString(outboundTime)]
            .filter(Boolean)
            .join(" • "),
        });
      }
      if (returnDate || returnTime) {
        parts.push({
          label: "Return",
          value: [formatDate(returnDate) || valueToString(returnDate), formatTime(returnTime) || valueToString(returnTime)]
            .filter(Boolean)
            .join(" • "),
        });
      }
      if (passengers != null) parts.push({ label: "Passengers", value: valueToString(passengers) });
      if (bagsSmall != null || bagsLarge != null) {
        parts.push({
          label: "Baggage",
          value: [
            bagsSmall != null ? `${Number(bagsSmall || 0)} small` : "",
            bagsLarge != null ? `${Number(bagsLarge || 0)} large (15kg+)` : "",
          ]
            .filter(Boolean)
            .join(", "),
        });
      }
      if (pickupAddress) parts.push({ label: "Pick-up", value: valueToString(pickupAddress) });
      if (dropoffAddress) parts.push({ label: "Drop-off", value: valueToString(dropoffAddress) });
      if (flightNumber) parts.push({ label: "Flight number", value: valueToString(flightNumber) });
      return parts;
    }

    const from = formatDate(getField(record, ["start_date", "pickup_date", "from_date", "date_from"]));
    const to = formatDate(getField(record, ["end_date", "return_date", "to_date", "date_to"]));
    const datePart = [from, to].filter(Boolean).join(" → ");
    return datePart ? [{ label: "Dates", value: datePart }] : [];
  })();

  const price = (() => {
    if (category === "shop") {
      const allocated = getField(record, ["total_allocated"]);
      const subtotal = getField(record, ["subtotal"]);
      const value = allocated || subtotal;
      return value ? formatMoney(value, currency) || valueToString(value) : "";
    }
    const total = getField(record, ["total_price", "total", "amount_total", "grand_total", "total_amount", "price_total"]);
    return total ? formatMoney(total, currency) || valueToString(total) : "";
  })();

  const items = Array.isArray((record as any)?.items) ? ((record as any).items as any[]) : [];
  const itemsLines = items
    .map((it) => {
      const qty = valueToString(it?.quantity);
      const name = valueToString(it?.product_name) || valueToString(it?.name);
      const variant = valueToString(it?.variant_name);
      const line = [qty ? `${qty}×` : "", name, variant ? `(${variant})` : ""].filter(Boolean).join(" ").trim();
      return line;
    })
    .filter(Boolean);

  const rows: Array<{ label: string; value: string }> = [];
  rows.push({ label: "Category", value: toTitle(category) });
  if (reference) rows.push({ label: "Reference", value: reference });
  if (summary) rows.push({ label: "Details", value: summary });
  if (createdAt) rows.push({ label: "Created", value: createdAt });
  for (const r of dateBlock) rows.push(r);
  if (price) rows.push({ label: "Price", value: price });
  rows.push({ label: "Partner panel", value: partnerLink });
  rows.push({ label: "Fulfillment ID", value: fulfillmentId });

  const htmlTable = `
    <table style="width:100%; border-collapse:collapse; margin: 0;">
      ${rows
        .map(
          (r) =>
            `<tr>
              <td style="padding:8px 10px; border:1px solid #e5e7eb; width: 34%; background:#f9fafb;"><strong>${escapeHtml(r.label)}</strong></td>
              <td style="padding:8px 10px; border:1px solid #e5e7eb;">${r.label === "Partner panel" ? `<a href="${escapeHtml(r.value)}">${escapeHtml(r.value)}</a>` : escapeHtml(r.value)}</td>
            </tr>`,
        )
        .join("")}
    </table>`;

  const itemsHtml = itemsLines.length
    ? `
      <h3 style="margin:18px 0 8px; font-size:16px;">Items</h3>
      <table style="width:100%; border-collapse:collapse; margin: 0;">
        ${itemsLines
          .map(
            (line) =>
              `<tr>
                <td style="padding:8px 10px; border:1px solid #e5e7eb;">${escapeHtml(line)}</td>
              </tr>`,
          )
          .join("")}
      </table>`
    : "";

  const cta = `<a href="${escapeHtml(partnerLink)}" style="display:inline-block; padding:10px 14px; background:#111827; color:#ffffff; text-decoration:none; border-radius:6px; font-weight:600;">Open Partner Panel</a>`;
  const actionHeading = category === "transport"
    ? "You have been assigned a transport booking. Please confirm."
    : `New ${toTitle(category)} requires your confirmation`;

  const brandHeader = `
      <table role="presentation" style="width:100%; border-collapse:collapse; margin: 0 0 14px;">
        <tr>
          <td style="padding:0; vertical-align:middle;">
            <a href="${escapeHtml(CUSTOMER_HOMEPAGE_URL)}" style="text-decoration:none;">
              <img src="${escapeHtml(BRAND_LOGO_URL)}" alt="CyprusEye.com" width="120" style="display:block; max-width:120px; height:auto; border:0; outline:none; text-decoration:none;" />
            </a>
          </td>
          <td style="padding:0; text-align:right; vertical-align:middle; font-size:13px; color:#6b7280;">CyprusEye.com</td>
        </tr>
      </table>`;

  const html = `
    <div style="font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, \"Apple Color Emoji\", \"Segoe UI Emoji\"; color:#111827; line-height:1.45;">
      <div style="margin:0 0 14px;">
        ${brandHeader}
        <div style="font-size:13px; color:#6b7280; margin-bottom:6px;">${escapeHtml(toTitle(category))} • ${escapeHtml(eventLabel("partner_pending_acceptance"))}</div>
        <div style="font-size:20px; font-weight:800; margin:0;">${escapeHtml(actionHeading)}</div>
        <div style="font-size:13px; color:#6b7280; margin-top:6px;">${escapeHtml(createdAt)}</div>
        <div style="margin-top:12px;">${cta}</div>
      </div>

      <h3 style="margin:18px 0 8px; font-size:16px;">Summary</h3>
      ${htmlTable}
      ${itemsHtml}
    </div>`;

  const textLines: string[] = [];
  textLines.push(actionHeading);
  if (reference) textLines.push(`Reference: ${reference}`);
  if (summary) textLines.push(`Details: ${summary}`);
  if (createdAt) textLines.push(`Created: ${createdAt}`);
  for (const r of dateBlock) textLines.push(`${r.label}: ${r.value}`);
  if (price) textLines.push(`Price: ${price}`);
  if (itemsLines.length) {
    textLines.push("");
    textLines.push("Items:");
    for (const line of itemsLines) textLines.push(`- ${line}`);
  }
  textLines.push("");
  textLines.push(`Partner panel: ${partnerLink}`);
  textLines.push(`Fulfillment ID: ${fulfillmentId}`);
  return { html, text: textLines.join("\n") };
}

function buildKeyValueRows(record: Record<string, unknown>, items: Array<{ label: string; value: string }>) {
  const rows = items
    .map((it) => ({ label: String(it.label || "").trim(), value: String(it.value || "").trim() }))
    .filter((it) => it.label && it.value);
  return rows;
}

function renderHtmlEmail(params: {
  category: Category;
  event: AdminEvent;
  recordId: string;
  record: Record<string, unknown>;
  link: string;
  createdAtIso: string;
}): { html: string; text: string } {
  const { category, event, recordId, record, link } = params;

  const email = getField(record, ["email", "customer_email", "contact_email"]);
  const phone = getField(record, ["phone", "customer_phone", "contact_phone", "phone_number"]);
  const notes = getField(record, ["notes", "note", "message", "customer_notes", "special_requests", "additional_info"]);

  const currency = getField(record, ["currency", "currency_code"]);
  const total = formatMoney(getField(record, ["total", "amount_total", "grand_total", "total_amount", "price_total"]), currency);

  const createdAt = formatDateTime(params.createdAtIso);

  const summaryItemsByCategory: Record<Category, Array<{ label: string; value: string }>> = {
    cars: [
      { label: "Customer", value: getField(record, ["customer_name", "full_name", "name"]) },
      { label: "Email", value: email },
      { label: "Phone", value: phone },
      { label: "Car", value: getField(record, ["car_model", "car", "vehicle", "model"]) },
      { label: "Offer ID", value: getField(record, ["offer_id"]) },
      { label: "Pick-up", value: getField(record, ["pickup_location", "pick_up_location", "pickup_place"]) },
      { label: "Drop-off", value: getField(record, ["return_location", "dropoff_location", "drop_off_location", "dropoff_place"]) },
      { label: "From", value: formatDate(getField(record, ["start_date", "pickup_date", "from_date", "date_from"])) },
      { label: "To", value: formatDate(getField(record, ["end_date", "return_date", "to_date", "date_to"])) },
      { label: "Total", value: formatMoney(getField(record, ["total_price", "total", "amount_total", "grand_total", "total_amount", "price_total"]), currency) },
    ],
    trips: [
      { label: "Customer", value: getField(record, ["customer_name", "full_name", "name"]) },
      { label: "Email", value: email },
      { label: "Phone", value: phone },
      { label: "Trip", value: getField(record, ["trip_name", "trip_title", "title", "service_name"]) },
      { label: "Date", value: formatDate(getField(record, ["trip_date", "date", "start_date"])) },
      { label: "People", value: getField(record, ["people", "guests", "adults", "participants", "persons"]) },
      { label: "Pick-up", value: getField(record, ["pickup_location", "pick_up_location", "hotel", "pickup_place"]) },
      { label: "Total", value: formatMoney(getField(record, ["total_price", "total", "amount_total", "grand_total", "total_amount", "price_total"]), currency) },
    ],
    hotels: [
      { label: "Customer", value: getField(record, ["customer_name", "full_name", "name"]) },
      { label: "Email", value: email },
      { label: "Phone", value: phone },
      { label: "Hotel", value: getField(record, ["hotel_name", "hotel", "name_hotel", "property_name"]) },
      { label: "Check-in", value: formatDate(getField(record, ["check_in", "checkin", "start_date", "date_from"])) },
      { label: "Check-out", value: formatDate(getField(record, ["check_out", "checkout", "end_date", "date_to"])) },
      { label: "Guests", value: getField(record, ["guests", "people", "adults", "persons"]) },
      { label: "Total", value: formatMoney(getField(record, ["total_price", "total", "amount_total", "grand_total", "total_amount", "price_total"]), currency) },
    ],
    transport: [
      { label: "Customer", value: getField(record, ["customer_name", "full_name", "name"]) },
      { label: "Email", value: email },
      { label: "Phone", value: phone },
      { label: "Route", value: buildTransportRouteLabel(record) },
      {
        label: "Outbound",
        value: [
          formatDate(getField(record, ["travel_date"])),
          formatTime(getField(record, ["travel_time"])),
        ]
          .filter(Boolean)
          .join(" • "),
      },
      { label: "Passengers", value: getField(record, ["num_passengers"]) },
      {
        label: "Baggage",
        value: [
          getField(record, ["num_bags"]) ? `${getField(record, ["num_bags"])} small` : "",
          getField(record, ["num_oversize_bags"]) ? `${getField(record, ["num_oversize_bags"])} large (15kg+)` : "",
        ]
          .filter(Boolean)
          .join(", "),
      },
      { label: "Flight number", value: getField(record, ["flight_number"]) },
      { label: "Total", value: formatMoney(getField(record, ["total_price", "total", "amount_total", "grand_total", "total_amount", "price_total"]), currency) },
    ],
    shop: [
      { label: "Customer", value: getField(record, ["customer_name", "full_name", "name"]) },
      { label: "Email", value: email },
      { label: "Phone", value: phone },
      { label: "Order number", value: getField(record, ["order_number"]) },
      { label: "Total", value: total },
      { label: "Currency", value: currency },
    ],
    partners: [
      { label: "Partner", value: getField(record, ["partner_name", "partner", "partnerName", "name"]) },
      { label: "Partner ID", value: getField(record, ["partner_id", "partnerId"]) },
      { label: "Requested", value: formatMoney(getField(record, ["requested_amount", "amount", "requestedAmount"]), getField(record, ["currency"])) },
      { label: "Threshold", value: formatMoney(getField(record, ["threshold", "threshold_at_request", "payout_threshold"]), getField(record, ["currency"])) },
      { label: "Requested by", value: getField(record, ["requested_by", "requestedBy"]) },
    ],
  };

  const summaryRows = buildKeyValueRows(record, summaryItemsByCategory[category] || []);

  const items = Array.isArray((record as any)?.items) ? ((record as any).items as any[]) : [];
  const itemsRows = items
    .map((item) => {
      const qty = valueToString(item?.quantity);
      const name = valueToString(item?.product_name) || valueToString(item?.name);
      const variant = valueToString(item?.variant_name);
      const subtotal = valueToString(item?.subtotal);
      const line = [qty ? `${qty}×` : "", name, variant ? `(${variant})` : ""].filter(Boolean).join(" ").trim();
      return { line, subtotal };
    })
    .filter((r) => r.line);

  const extraDetails: Array<{ label: string; value: string }> = [];
  const eventInfo = eventLabel(event);
  extraDetails.push({ label: "Category", value: toTitle(category) });
  extraDetails.push({ label: "Event", value: eventInfo });
  extraDetails.push({ label: "Record ID", value: recordId });
  extraDetails.push({ label: "Created", value: createdAt });
  if (event === "partner_rejected") {
    const rejectedReason = getField(record, ["rejected_reason", "rejection_reason", "reason", "note"]);
    const rejectedCode = getField(record, ["rejection_code", "reason_code"]);
    if (rejectedReason) extraDetails.push({ label: "Rejected reason", value: rejectedReason });
    if (rejectedCode) extraDetails.push({ label: "Rejected code", value: rejectedCode });
  }

  if (link) extraDetails.push({ label: "Admin panel", value: link });
  if (notes) extraDetails.push({ label: "Notes", value: notes });

  const detailRows = buildKeyValueRows(record, extraDetails);

  const formDataRows = buildFormDataRows(category, record).filter((r) => {
    const labelLower = String(r.label || "").toLowerCase();
    if (!labelLower) return false;
    if (labelLower === "category" || labelLower === "event" || labelLower === "record id" || labelLower === "created") return false;
    if (labelLower === "id" || labelLower === "created at") return false;
    if (labelLower === "admin panel" || labelLower === "notes") return false;
    if (labelLower === "rejected reason" || labelLower === "rejected code") return false;
    return true;
  });

  const htmlFormDataTable = formDataRows.length
    ? `
      <table style="width:100%; border-collapse:collapse; margin: 0;">
        ${formDataRows
          .map(
            (r) =>
              `<tr>
                <td style="padding:8px 10px; border:1px solid #e5e7eb; width: 34%; background:#f9fafb;"><strong>${escapeHtml(r.label)}</strong></td>
                <td style="padding:8px 10px; border:1px solid #e5e7eb;">${escapeHtml(r.value)}</td>
              </tr>`,
          )
          .join("")}
      </table>`
    : "";

  const htmlSummaryTable = summaryRows.length
    ? `
      <table style="width:100%; border-collapse:collapse; margin: 0;">
        ${summaryRows
          .map(
            (r) =>
              `<tr>
                <td style="padding:8px 10px; border:1px solid #e5e7eb; width: 34%; background:#f9fafb;"><strong>${escapeHtml(r.label)}</strong></td>
                <td style="padding:8px 10px; border:1px solid #e5e7eb;">${escapeHtml(r.value)}</td>
              </tr>`,
          )
          .join("")}
      </table>`
    : "";

  const htmlDetailsTable = detailRows.length
    ? `
      <table style="width:100%; border-collapse:collapse; margin: 0;">
        ${detailRows
          .map(
            (r) =>
              `<tr>
                <td style="padding:8px 10px; border:1px solid #e5e7eb; width: 34%; background:#f9fafb;"><strong>${escapeHtml(r.label)}</strong></td>
                <td style="padding:8px 10px; border:1px solid #e5e7eb;">${r.label === "Admin panel" ? `<a href="${escapeHtml(r.value)}">${escapeHtml(r.value)}</a>` : escapeHtml(r.value)}</td>
              </tr>`,
          )
          .join("")}
      </table>`
    : "";

  const htmlItems = category === "shop" && itemsRows.length
    ? `
      <h3 style="margin:18px 0 8px; font-size:16px;">Items</h3>
      <table style="width:100%; border-collapse:collapse; margin: 0;">
        ${itemsRows
          .map(
            (r) =>
              `<tr>
                <td style="padding:8px 10px; border:1px solid #e5e7eb;">${escapeHtml(r.line)}</td>
                <td style="padding:8px 10px; border:1px solid #e5e7eb; width: 28%; text-align:right;">${escapeHtml(r.subtotal)}</td>
              </tr>`,
          )
          .join("")}
      </table>`
    : "";

  const cta = link
    ? `<a href="${escapeHtml(link)}" style="display:inline-block; padding:10px 14px; background:#111827; color:#ffffff; text-decoration:none; border-radius:6px; font-weight:600;">Open in admin</a>`
    : "";

  const brandHeader = `
      <table role="presentation" style="width:100%; border-collapse:collapse; margin: 0 0 14px;">
        <tr>
          <td style="padding:0; vertical-align:middle;">
            <a href="${escapeHtml(CUSTOMER_HOMEPAGE_URL)}" style="text-decoration:none;">
              <img src="${escapeHtml(BRAND_LOGO_URL)}" alt="CyprusEye.com" width="120" style="display:block; max-width:120px; height:auto; border:0; outline:none; text-decoration:none;" />
            </a>
          </td>
          <td style="padding:0; text-align:right; vertical-align:middle; font-size:13px; color:#6b7280;">CyprusEye.com</td>
        </tr>
      </table>`;

  const html = `
  <div style="font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, \"Apple Color Emoji\", \"Segoe UI Emoji\"; color:#111827; line-height:1.45;">
    <div style="margin:0 0 14px;">
      ${brandHeader}
      <div style="font-size:13px; color:#6b7280; margin-bottom:6px;">${escapeHtml(eventLabel(event))} • ${escapeHtml(toTitle(category))}</div>
      <div style="font-size:20px; font-weight:800; margin:0;">${escapeHtml(toTitle(category))} — ${escapeHtml(eventLabel(event))}</div>
      <div style="font-size:13px; color:#6b7280; margin-top:6px;">Record #${escapeHtml(recordId)} • ${escapeHtml(createdAt)}</div>
      ${cta ? `<div style="margin-top:12px;">${cta}</div>` : ""}
    </div>

    ${htmlSummaryTable ? `<h3 style="margin:18px 0 8px; font-size:16px;">Summary</h3>${htmlSummaryTable}` : ""}
    ${htmlItems}
    ${htmlFormDataTable ? `<h3 style="margin:18px 0 8px; font-size:16px;">Form data</h3>${htmlFormDataTable}` : ""}
    ${htmlDetailsTable ? `<h3 style="margin:18px 0 8px; font-size:16px;">Details</h3>${htmlDetailsTable}` : ""}
  </div>`;

  const textLines: string[] = [];
  textLines.push(`${toTitle(category)} — ${eventLabel(event)}`);
  textLines.push(`Record #${recordId}`);
  if (createdAt) textLines.push(`Created: ${createdAt}`);
  if (link) textLines.push(`Admin: ${link}`);
  textLines.push("");

  if (summaryRows.length) {
    textLines.push("Summary:");
    for (const r of summaryRows) textLines.push(`- ${r.label}: ${r.value}`);
    textLines.push("");
  }

  if (category === "shop" && itemsRows.length) {
    textLines.push("Items:");
    for (const r of itemsRows) textLines.push(`- ${r.line}${r.subtotal ? ` — ${r.subtotal}` : ""}`);
    textLines.push("");
  }

  if (formDataRows.length) {
    textLines.push("Form data:");
    for (const r of formDataRows) textLines.push(`- ${r.label}: ${r.value}`);
    textLines.push("");
  }

  if (detailRows.length) {
    textLines.push("Details:");
    for (const r of detailRows) textLines.push(`- ${r.label}: ${r.value}`);
    textLines.push("");
  }

  return { html, text: textLines.join("\n") };
}

function buildGenericEmail({
  category,
  event,
  recordId,
  record,
}: {
  category: Category;
  event: AdminEvent;
  recordId: string;
  record: Record<string, unknown>;
}): { subject: string; text: string; html: string } {
  const subject = buildSubject({ category, event, recordId, record });
  const link = buildAdminPanelLink(category, recordId);
  const createdAtIso =
    getField(record, ["created_at", "createdAt", "inserted_at", "submitted_at", "timestamp"]) ||
    new Date().toISOString();
  const rendered = renderHtmlEmail({
    category,
    event,
    recordId,
    record,
    link,
    createdAtIso,
  });
  return { subject, text: rendered.text, html: rendered.html };
}

async function loadCategoryRecord(
  supabase: any,
  category: Category,
  recordId: string,
): Promise<Record<string, unknown> | null> {
  if (category === "shop") {
    const { data, error } = await supabase
      .from("shop_orders")
      .select(`*, items:shop_order_items(id, product_name, variant_name, quantity, unit_price, subtotal)`)
      .eq("id", recordId)
      .single();
    if (error) {
      console.error("Failed to load shop order:", error);
      return null;
    }
    return data as any;
  }

  if (category === "cars") {
    const { data, error } = await supabase.from("car_bookings").select("*").eq("id", recordId).single();
    if (error) {
      console.error("Failed to load car booking:", error);
      return null;
    }
    return data as any;
  }

  if (category === "hotels") {
    const { data, error } = await supabase.from("hotel_bookings").select("*").eq("id", recordId).single();
    if (error) {
      console.error("Failed to load hotel booking:", error);
      return null;
    }
    return data as any;
  }

  if (category === "trips") {
    const { data, error } = await supabase.from("trip_bookings").select("*").eq("id", recordId).single();
    if (error) {
      console.error("Failed to load trip booking:", error);
      return null;
    }
    return data as any;
  }

  if (category === "transport") {
    const { data, error } = await supabase.from("transport_bookings").select("*").eq("id", recordId).single();
    if (error) {
      console.error("Failed to load transport booking:", error);
      return null;
    }
    return data as any;
  }

  if (category === "partners") {
    const { data, error } = await supabase
      .from("affiliate_cashout_requests")
      .select("*")
      .eq("id", recordId)
      .maybeSingle();
    if (error || !data) {
      if (error) console.error("Failed to load affiliate cashout request:", error);
      return null;
    }
    return data as any;
  }

  return null;
}

async function hydrateTripNameForEmail(supabase: any, record: Record<string, unknown>): Promise<void> {
  const tripId = getField(record, ["trip_id", "tripId"]);
  if (!tripId) return;

  try {
    const { data, error } = await supabase
      .from("trips")
      .select("id, slug, title")
      .eq("id", tripId)
      .maybeSingle();
    if (error || !data) return;

    const titleRaw = (data as any)?.title;
    const titleEn = (() => {
      if (titleRaw && typeof titleRaw === "object") {
        const en = String((titleRaw as any)?.en || "").trim();
        if (en) return en;
        const pl = String((titleRaw as any)?.pl || "").trim();
        if (pl) return pl;
      }
      return String(titleRaw || "").trim();
    })();

    const fallback = String((data as any)?.slug || "").trim();
    const finalName = titleEn || fallback;
    if (!finalName) return;

    (record as any).trip_name = finalName;
    (record as any).trip_title = finalName;
  } catch (_e) {
    return;
  }
}

function transportLocationLabel(row: any): string {
  const name = String(row?.name || "").trim();
  if (name) return name;
  const local = String(row?.name_local || "").trim();
  if (local) return local;
  const code = String(row?.code || "").trim();
  if (code) return code;
  return "";
}

async function hydrateTransportBookingForEmail(supabase: any, record: Record<string, unknown>): Promise<void> {
  try {
    let originId = String((record as any)?.origin_location_id || "").trim();
    let destinationId = String((record as any)?.destination_location_id || "").trim();
    const routeId = String((record as any)?.route_id || "").trim();
    let returnOriginId = String((record as any)?.return_origin_location_id || "").trim();
    let returnDestinationId = String((record as any)?.return_destination_location_id || "").trim();
    const returnRouteId = String((record as any)?.return_route_id || "").trim();

    if (routeId && (!originId || !destinationId)) {
      const { data: routeRow, error: routeErr } = await supabase
        .from("transport_routes")
        .select("origin_location_id, destination_location_id")
        .eq("id", routeId)
        .maybeSingle();
      if (!routeErr && routeRow) {
        if (!originId) originId = String((routeRow as any)?.origin_location_id || "").trim();
        if (!destinationId) destinationId = String((routeRow as any)?.destination_location_id || "").trim();
      }
    }

    if (returnRouteId && (!returnOriginId || !returnDestinationId)) {
      const { data: returnRouteRow, error: returnRouteErr } = await supabase
        .from("transport_routes")
        .select("origin_location_id, destination_location_id")
        .eq("id", returnRouteId)
        .maybeSingle();
      if (!returnRouteErr && returnRouteRow) {
        if (!returnOriginId) returnOriginId = String((returnRouteRow as any)?.origin_location_id || "").trim();
        if (!returnDestinationId) returnDestinationId = String((returnRouteRow as any)?.destination_location_id || "").trim();
      }
    }

    const ids = Array.from(new Set([originId, destinationId, returnOriginId, returnDestinationId].filter(Boolean)));
    if (!ids.length) return;

    const { data: locations, error: locErr } = await supabase
      .from("transport_locations")
      .select("id, name, name_local, code")
      .in("id", ids);
    if (locErr || !Array.isArray(locations)) return;

    const byId: Record<string, string> = {};
    for (const row of locations) {
      const id = String((row as any)?.id || "").trim();
      if (!id) continue;
      const label = transportLocationLabel(row);
      if (label) byId[id] = label;
    }

    const originName = byId[originId] || "";
    const destinationName = byId[destinationId] || "";
    const returnOriginName = byId[returnOriginId] || "";
    const returnDestinationName = byId[returnDestinationId] || "";
    if (originName) (record as any).origin_location_name = originName;
    if (destinationName) (record as any).destination_location_name = destinationName;
    if (returnOriginName) (record as any).return_origin_location_name = returnOriginName;
    if (returnDestinationName) (record as any).return_destination_location_name = returnDestinationName;

    const routeLabel = buildTransportRouteLabel(record);
    if (routeLabel) {
      (record as any).route_label = routeLabel;
      (record as any).route_name = routeLabel;
    }
  } catch (_e) {
    return;
  }
}

async function hydrateTransportFinancialSummaryForEmail(
  supabase: any,
  record: Record<string, unknown>,
): Promise<void> {
  const bookingId = firstNonEmpty(
    (record as any)?.booking_id,
    (record as any)?.resource_id,
    (record as any)?.transport_booking_id,
    (record as any)?.id,
  );
  if (!bookingId) {
    clearTransportEmailFinancialFields(record);
    return;
  }

  try {
    const { data, error } = await supabase
      .rpc("service_get_transport_booking_financial_summary", { p_booking_id: bookingId })
      .maybeSingle();

    if (error || !data) {
      console.warn("Transport financial summary unavailable for email render", {
        bookingId,
        hasData: Boolean(data),
      });
      clearTransportEmailFinancialFields(record);
      return;
    }

    const effectiveTotal = normalizeMoney((data as any)?.effective_total);
    const confirmedPaidGross = normalizeMoney((data as any)?.confirmed_paid_gross);
    const balanceDue = normalizeMoney((data as any)?.balance_due);
    const currency = firstNonEmpty((data as any)?.currency, (record as any)?.currency, "EUR");

    if (effectiveTotal === null) {
      clearTransportEmailFinancialFields(record);
      return;
    }

    (record as any).total_price = effectiveTotal;
    (record as any).total = effectiveTotal;
    (record as any).amount_total = effectiveTotal;
    (record as any).grand_total = effectiveTotal;
    (record as any).total_amount = effectiveTotal;
    (record as any).price_total = effectiveTotal;
    (record as any).currency = currency;
    if (confirmedPaidGross !== null) {
      (record as any).confirmed_paid_gross = confirmedPaidGross;
      (record as any).paid_amount = confirmedPaidGross;
      (record as any).amount_paid = confirmedPaidGross;
    }
    if (balanceDue !== null) {
      (record as any).balance_due = balanceDue;
      (record as any).remaining_amount = balanceDue;
      (record as any).remaining_due = balanceDue;
    }
  } catch (_e) {
    clearTransportEmailFinancialFields(record);
  }
}


/** Only the server-issued claim can select the recipient. No request-body fields. */
function renderHotelRequestDecision(claim: any, orderId: string): {to: string; subject: string; text: string; html: string} | null {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  const date = /^\d{4}-\d{2}-\d{2}$/;
  const mailbox = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
  if (!claim || claim.state !== "claimed" || claim.order_id !== orderId || !uuid.test(orderId)
    || typeof claim.attempt_id !== "string" || !uuid.test(claim.attempt_id)
    || !["confirmed","declined"].includes(claim.decision)
    || typeof claim.email !== "string" || claim.email.length > 254 || !mailbox.test(claim.email)
    || typeof claim.arrival_date !== "string" || !date.test(claim.arrival_date)
    || typeof claim.departure_date !== "string" || !date.test(claim.departure_date)
    || claim.departure_date <= claim.arrival_date
    || !["en","pl","he"].includes(claim.lang)) return null;
  const accepted = claim.decision === "confirmed";
  const copy = {
    en: {confirmed:"Your hotel stay is confirmed",declined:"Your hotel request was declined", dates:"Stay",ref:"Request reference",
      accepted:"The Hotel Partner has confirmed your requested stay at 7 Kamares. No online payment was taken for this request. Please contact the hotel for arrangements.",
      rejected:"The Hotel Partner has declined your requested stay at 7 Kamares. No online payment was taken. You can check other available dates on CyprusEye."},
    pl: {confirmed:"Twój pobyt został potwierdzony",declined:"Twoje zapytanie o pobyt zostało odrzucone", dates:"Termin pobytu",ref:"Numer zapytania",
      accepted:"Partner hotelu potwierdził Twój pobyt w 7 Kamares. Nie pobrano płatności online za to zapytanie. Ustal szczegóły pobytu bezpośrednio z obiektem.",
      rejected:"Partner hotelu odrzucił Twoje zapytanie o pobyt w 7 Kamares. Nie pobrano płatności online. Możesz sprawdzić inne terminy na CyprusEye."},
    he: {confirmed:"השהייה שלך אושרה",declined:"בקשת השהייה שלך נדחתה",dates:"תאריכי השהייה",ref:"מספר בקשה",
      accepted:"שותף המלון אישר את השהייה שביקשת ב-7 Kamares. לא נגבה תשלום מקוון עבור הבקשה. יש לתאם את פרטי השהייה עם המלון.",
      rejected:"שותף המלון דחה את בקשת השהייה ב-7 Kamares. לא נגבה תשלום מקוון. ניתן לבדוק תאריכים אחרים ב-CyprusEye."}
  }[claim.lang as "en"|"pl"|"he"];
  const heading = accepted ? copy.confirmed : copy.declined;
  const subject = heading + " — 7 Kamares";
  const dates = copy.dates + ": " + claim.arrival_date + " – " + claim.departure_date;
  const reference = copy.ref + ": " + orderId;
  const message = accepted ? copy.accepted : copy.rejected;
  return {to:claim.email,subject,text:[heading,message,dates,reference,"https://cypruseye.com"].join("\n\n"),
    html:"<div dir=\""+(claim.lang==="he"?"rtl":"ltr")+"\" lang=\""+claim.lang+"\"><h2>"+heading+"</h2><p>"+message+"</p><p>"+dates+"</p><p>"+reference+"</p><p><a href=\"https://cypruseye.com\">CyprusEye.com</a></p></div>"};
}

/** Pure orchestration: never reattempt an ambiguous transport call, never log PII. */
async function deliverHotelRequestDecision(params: {
  supabase: any; orderId: string;
  send: (mail: {to:string;subject:string;text:string;html:string}) => Promise<boolean>;
}): Promise<{ok:boolean;code:string}> {
  const {supabase,orderId,send}=params;
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(orderId))
    return {ok:false,code:"invalid_order"};
  try {
    const {data,error}=await supabase.rpc("hotel_v2_service_claim_request_decision_114497",{p_order_id:orderId});
    if(error||!data) return {ok:false,code:"claim_failed"};
    if(data.state==="sent") return {ok:true,code:"already_sent"};
    if(data.state==="review_required") return {ok:false,code:"review_required"};
    const mail=renderHotelRequestDecision(data,orderId);
    if(!mail) return {ok:false,code:"invalid_claim"};
    let sent=false;
    try{sent=(await send(mail))===true;}catch(_){sent=false;}
    const finished=await supabase.rpc("hotel_v2_service_finish_request_decision_114497",{
      p_order_id:orderId,p_attempt_id:data.attempt_id,p_sent:sent
    });
    if(finished.error||finished.data!==true) return {ok:false,code:"review_required"};
    return sent?{ok:true,code:"sent"}:{ok:false,code:"review_required"};
  } catch(_) {
    return {ok:false,code:"review_required"};
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  const providedSecret = (
    req.headers.get("x-admin-notify-secret") || new URL(req.url).searchParams.get("secret") || ""
  ).trim();
  const hasQuerySecret = Boolean(new URL(req.url).searchParams.get("secret"));

  const supabase = createClient(supabaseUrl, supabaseServiceKey);
  const dbSecret = await getAdminNotifySecret(supabase);
  const envSecret = (Deno.env.get("ADMIN_NOTIFY_SECRET") || "").trim();
  const secretRequired = (dbSecret || envSecret).trim();
  if (secretRequired) {
    if (!providedSecret || providedSecret !== secretRequired) {
      console.warn("Unauthorized admin notification request", {
        hasHeader: Boolean(req.headers.get("x-admin-notify-secret")),
        hasQuery: hasQuerySecret,
        providedLength: providedSecret.length,
        requiredLength: secretRequired.length,
        requiredSource: dbSecret ? "db" : envSecret ? "env" : "none",
        dbLength: dbSecret.length,
        envLength: envSecret.length,
      });
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  }

  let body: AdminNotificationRequest;
  try {
    body = (await req.json()) as AdminNotificationRequest;
  } catch (_e) {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const categoryFromBody = normalizeCategory(body.category || body.table || "");
  if (!categoryFromBody) {
    return new Response(JSON.stringify({ error: "Unsupported category/table" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const tableLower = String(body.table || "").toLowerCase();
  const historyRecordId =
    tableLower === "shop_order_history" && body.record && typeof (body.record as any).id === "string"
      ? ((body.record as any).id as string)
      : "";

  const recordIdFromBody = body.record_id || (body.record && typeof (body.record as any).id === "string" ? ((body.record as any).id as string) : "");
  const recordIdFromHistoryOrderId =
    tableLower === "shop_order_history" && body.record && typeof (body.record as any).order_id === "string"
      ? ((body.record as any).order_id as string)
      : "";

  const recordId = recordIdFromHistoryOrderId || recordIdFromBody;
  if (!recordId) {
    return new Response(JSON.stringify({ error: "Missing record_id" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  let event = body.event || (body.type && body.type.toUpperCase() === "INSERT" ? "created" : "created");

  if (event === "hotel_change_review_stage41" || event === "hotel_change_decision_stage41") {
    const isDecision = event === "hotel_change_decision_stage41";
    const reply = (ok: boolean, code: string, status = 200) =>
      new Response(JSON.stringify({ok, code}), {status, headers:{...corsHeaders,"Content-Type":"application/json"}});
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const pilot = "9b6d99a0-923a-4fbc-be54-c066e856e6ca";
    if (!secretRequired || hasQuerySecret || req.headers.get("x-admin-notify-secret")?.trim() !== secretRequired
      || body.category !== "hotels" || tableLower !== event || typeof recordId !== "string" || !uuid.test(recordId)) {
      return reply(false,"hotel_change_review_denied",403);
    }
    const claimed = await supabase.rpc(isDecision ? "hotel_v2_service_claim_decision_notice_stage41" : "hotel_v2_service_claim_review_notice_stage41",{p_notice_id:recordId});
    if (claimed.error) return reply(false,"notice_claim_failed",503);
    const claim = claimed.data;
    if (["sent","obsolete","unconfigured"].includes(claim?.state)) return reply(true,claim.state);
    if (claim?.state !== "claimed" || claim.id !== recordId || !uuid.test(claim.attempt_id || "")
      || claim.hotel_id !== pilot || !["email","push"].includes(claim.channel)
      || !["property","room_photos"].includes(claim.kind)) return reply(false,"review_required",409);
    if (!uuid.test(claim.proposal_id || "") || (isDecision && (!uuid.test(claim.partner_id || "") || !["accepted","rejected"].includes(claim.decision)))) return reply(false,"review_required",409);
    const accepted = isDecision && claim.decision === "accepted";
    const subject = isDecision
      ? (accepted ? "[HOTELS] Your change has been approved — 7 Kamares" : "[HOTELS] Your change has been rejected — 7 Kamares")
      : "[HOTELS] Zmiana partnera do akceptacji — 7 Kamares";
    const message = isDecision
      ? (accepted ? "Your submitted change has been approved and is now saved." : "Your submitted change was rejected. Open your Hotels workspace to review and submit a correction.")
      : (claim.kind === "room_photos"
        ? "Partner przesłał propozycję zmiany galerii pokoju. Porównaj zdjęcia i zaakceptuj lub odrzuć zmianę."
        : "Partner przesłał propozycję zmiany obiektu. Otwórz panel Hotels, aby ją sprawdzić.");
    const kind = claim.kind === "room_photos" ? "room" : "property";
    const url = isDecision ? "https://cypruseye.com/partners/"
      : "https://cypruseye.com/admin/dashboard.html?hotel_review=" + pilot
      + "&hotel_proposal=" + claim.proposal_id + "&hotel_review_kind=" + kind + "#hotels";
    let status: "sent" | "unconfigured" | "review_required" = "review_required";
    try {
      if (claim.channel === "push") {
        const pushed = isDecision
          ? await sendPartnerWebPushNotifications({supabase,partnerId:claim.partner_id,title:subject,body:message,url})
          : await sendAdminWebPushNotifications({supabase,title:subject,body:message,url});
        if (pushed.ok && pushed.sent > 0 && pushed.failed === 0) status = "sent";
        else if ((pushed.ok && pushed.sent === 0 && pushed.failed === 0)
          || ["missing_vapid_keys","invalid_vapid_keys"].includes(pushed.skipped_reason || "")) status = "unconfigured";
      } else {
        const recipients = isDecision ? await getPartnerNotificationEmails(supabase,claim.partner_id) : resolveRecipients("hotels", await getAdminNotificationEmails(supabase));
        if (!recipients.length) status = "unconfigured";
        else {
          const text = message + "\n\n" + url;
          const html = '<p>' + message + '</p><p><a href="' + url + '">' + (isDecision ? 'Open Partner panel' : 'Otwórz propozycję w Hotels') + '</a></p>';
          const transport = buildMailTransport();
          if (!transport) {
            const relayed = await tryRelayEmail({to:recipients,subject,text,html,secret:secretRequired});
            if (relayed.ok) status = "sent";
          } else {
            const info = await transport.sendMail({from:buildFromHeader(Deno.env.get("SMTP_FROM") || "no-reply@wakacjecypr.com"),to:recipients.join(","),subject,text,html});
            const accepted = new Set((info.accepted || []).map((v: unknown) => String(v).toLowerCase()));
            if (recipients.every(v => accepted.has(v.toLowerCase())) && !(info.rejected || []).length) status = "sent";
          }
        }
      }
    } catch (_) { /* An uncertain delivery must not be blindly repeated. */ }
    const finished = await supabase.rpc(isDecision ? "hotel_v2_service_finish_decision_notice_stage41" : "hotel_v2_service_finish_review_notice_stage41",{
      p_notice_id:recordId,p_attempt_id:claim.attempt_id,p_status:status
    });
    if (finished.error || finished.data !== true) return reply(false,"review_required",409);
    return reply(status !== "review_required",status,status === "review_required" ? 409 : 200);
  }

  if (event === "hotel_stay_status_v1") {
    // The queue chooses an opaque delivery id only. Never accept addresses from body.
    if (!secretRequired || hasQuerySecret || req.headers.get("x-admin-notify-secret")?.trim() !== secretRequired
      || categoryFromBody !== "hotels" || body.category !== "hotels" || tableLower !== "hotel_stay_notice_v1") {
      return new Response(JSON.stringify({ok:false,code:"hotel_notice_denied"}),{
        status:403,headers:{...corsHeaders,"Content-Type":"application/json"}
      });
    }
    const result=await deliverStayNotice({supabase,id:recordId,combined:true,send:async (mail: {to:string;subject:string;text:string;html:string})=>{
      const transport=buildMailTransport();
      if(!transport){
        const relayed=await tryRelayEmail({to:[mail.to],subject:mail.subject,text:mail.text,html:mail.html,secret:secretRequired});
        return relayed.ok===true;
      }
      const from=buildFromHeader(Deno.env.get("SMTP_FROM")||"no-reply@wakacjecypr.com");
      const info=await transport.sendMail({from,to:mail.to,subject:mail.subject,text:mail.text,html:mail.html});
      return Array.isArray(info.accepted)&&info.accepted.length===1
        && String(info.accepted[0]).toLowerCase()===mail.to.toLowerCase()
        && Array.isArray(info.rejected)&&info.rejected.length===0;
    }});
    return new Response(JSON.stringify(result),{status:result.ok?200:409,headers:{...corsHeaders,"Content-Type":"application/json"}});
  }

  if (event === "hotel_request_decision") {
    // No query-string secret or fallback to generic admin recipients for this event.
    if (!secretRequired || hasQuerySecret || req.headers.get("x-admin-notify-secret")?.trim() !== secretRequired
      || categoryFromBody !== "hotels" || body.category !== "hotels" || tableLower !== "hotel_request_decision_114497") {
      return new Response(JSON.stringify({ok:false,code:"hotel_decision_denied"}),{
        status:403,headers:{...corsHeaders,"Content-Type":"application/json"}
      });
    }
    const result=await deliverHotelRequestDecision({supabase,orderId:recordId,send:async mail=>{
      const transport=buildMailTransport();
      if(!transport){
        // Use the existing relay only if SMTP was never attempted.
        const relayed=await tryRelayEmail({to:[mail.to],subject:mail.subject,text:mail.text,html:mail.html,secret:secretRequired});
        return relayed.ok===true;
      }
      const from=buildFromHeader(Deno.env.get("SMTP_FROM")||"no-reply@wakacjecypr.com");
      const info=await transport.sendMail({from,to:mail.to,subject:mail.subject,text:mail.text,html:mail.html});
      return Array.isArray(info.accepted)&&info.accepted.length===1
        && String(info.accepted[0]).toLowerCase()===mail.to.toLowerCase()
        && Array.isArray(info.rejected)&&info.rejected.length===0;
    }});
    return new Response(JSON.stringify(result),{status:result.ok?200:409,headers:{...corsHeaders,"Content-Type":"application/json"}});
  }

  if (tableLower === "shop_order_history") {
    const toStatus = String((body.record as any)?.to_status || "").toLowerCase();
    const alreadySent = Boolean((body.record as any)?.notification_sent);

    if (alreadySent) {
      return new Response(JSON.stringify({ ok: true, skipped: true, reason: "already_sent" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    if (toStatus !== "confirmed") {
      return new Response(JSON.stringify({ ok: true, skipped: true, reason: "not_confirmed" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    event = "paid";
  }

  if (categoryFromBody === "shop" && event === "paid") {
    try {
      const { data: sentRow, error: sentErr } = await supabase
        .from("shop_order_history")
        .select("id")
        .eq("order_id", recordId)
        .eq("to_status", "confirmed")
        .eq("notification_sent", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (sentErr) {
        console.error("Failed to check shop_order_history.notification_sent:", sentErr);
      } else if (sentRow) {
        return new Response(JSON.stringify({ ok: true, skipped: true, reason: "already_sent" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      }
    } catch (e) {
      console.error("Failed to check shop notification idempotency:", e);
    }
  }

  let record: Record<string, unknown> | null = null;
  if (body.record && typeof body.record === "object" && body.record !== null) {
    record = body.record as Record<string, unknown>;
  }

  if (event === "partner_pending_acceptance") {
    if (categoryFromBody === "hotels" && tableLower === "partner_service_fulfillments") {
      const decision=await paidPendingNoticeDecision(supabase,recordId);
      if(decision!=="continue"){
        return new Response(JSON.stringify(decision==="skip"?{ok:true,skipped:true,reason:"native_paid_auto_confirmation"}:{ok:false,code:"hotel_notice_guard_unavailable"}),{
          status:decision==="skip"?200:503,headers:{...corsHeaders,"Content-Type":"application/json"}
        });
      }
    }
    if (!record) {
      if (tableLower === "partner_service_fulfillments") {
        const { data, error } = await supabase
          .from("partner_service_fulfillments")
          .select("*")
          .eq("id", recordId)
          .maybeSingle();
        if (!error && data) record = data as any;
      } else if (tableLower === "shop_order_fulfillments") {
        const { data, error } = await supabase
          .from("shop_order_fulfillments")
          .select("*")
          .eq("id", recordId)
          .maybeSingle();
        if (!error && data) record = data as any;
      }
    }

    if (!record) {
      return new Response(JSON.stringify({ error: "Record not found" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 404,
      });
    }

    if (categoryFromBody === "shop") {
      try {
        const { data: items, error: itemsErr } = await supabase
          .from("shop_order_fulfillment_items")
          .select("fulfillment_id, product_name, variant_name, quantity")
          .eq("fulfillment_id", recordId)
          .limit(200);
        if (!itemsErr && Array.isArray(items)) {
          (record as any).items = items;
        }
      } catch (_e) {}
    }

    if (categoryFromBody === "transport") {
      await hydrateTransportFinancialSummaryForEmail(supabase, record);
    }

    const partnerId = String(getField(record, ["partner_id", "partnerId"]) || "").trim();

    const { subject: fallbackSubject } = buildGenericEmail({
      category: categoryFromBody,
      event,
      recordId,
      record,
    });
    const fallbackRendered = renderPartnerPendingEmail({ category: categoryFromBody, fulfillmentId: recordId, record });
    const pushUrl = buildPartnerPanelLink(recordId) || getDefaultPartnerPushUrl();
    const databaseRendered = await renderEnabledDatabaseEmailTemplate({
      supabase,
      templateKey: "partner_pending_acceptance",
      lang: getTemplateLanguage(record),
      variables: buildAdminNotificationTemplateVariables({
        category: categoryFromBody,
        event,
        recordId,
        record,
        actionUrl: pushUrl,
      }),
    });
    const subject = databaseRendered?.subject || fallbackSubject;
    const html = databaseRendered?.html || fallbackRendered.html;
    const text = databaseRendered?.text || fallbackRendered.text;

    const pushBody = (() => {
      const lines = String(text || "")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      return lines.slice(0, 3).join(" • ");
    })();

    const pushResult = await sendPartnerWebPushNotifications({
      supabase,
      partnerId,
      title: subject,
      body: pushBody,
      url: pushUrl,
    });

    const recipients = await getPartnerNotificationEmails(supabase, partnerId);
    if (!recipients.length) {
      return new Response(JSON.stringify({ ok: true, skipped: true, reason: "no_partner_notification_email", push: pushResult }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const transport = buildMailTransport();
    if (!transport) {
      const relayed = await tryRelayEmail({ to: recipients, subject, text, html, secret: secretRequired });
      if (relayed.ok) {
        return new Response(JSON.stringify({ ok: true, relayed: true, push: pushResult }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      }
      console.warn("SMTP_HOST not set – email will be logged only.");
      console.log(`\n===== Simulated partner notification =====\nTo: ${recipients.join(", ")}\nSubject: ${subject}\n\n${text}\n===== End =====\n`);
      return new Response(JSON.stringify({ ok: false, simulated: true, relay_error: relayed.error || null, push: pushResult }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const from = buildFromHeader(Deno.env.get("SMTP_FROM") || "no-reply@wakacjecypr.com");

    try {
      await new Promise<void>((resolve, reject) => {
        transport.sendMail(
          {
            from,
            to: recipients.join(","),
            subject,
            text,
            html,
          },
          (error: any) => {
            if (error) return reject(error);
            resolve();
          },
        );
      });

      return new Response(JSON.stringify({ ok: true, push: pushResult }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    } catch (error) {
      console.error("Failed to send partner notification email:", error);
      const relayed = await tryRelayEmail({ to: recipients, subject, text, html, secret: secretRequired });
      if (relayed.ok) {
        return new Response(JSON.stringify({ ok: true, relayed: true, smtp_failed: true, push: pushResult }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      }
      return new Response(JSON.stringify({ ok: false, simulated: true, smtp_error: (error as any)?.message || "Email send failed", relay_error: relayed.error || null, push: pushResult }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }
  }

  if (event === "trip_date_options_ready") {
    const requestId = String((body as any)?.trip_date_selection_request_id || "").trim();
    const selectionUrl = String((body as any)?.selection_url || "").trim();
    if (!requestId) {
      return new Response(JSON.stringify({ error: "Missing trip_date_selection_request_id" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!selectionUrl) {
      return new Response(JSON.stringify({ error: "Missing selection_url" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: reqRow, error: reqErr } = await supabase
      .from("trip_date_selection_requests")
      .select("*")
      .eq("id", requestId)
      .maybeSingle();

    if (reqErr || !reqRow) {
      return new Response(JSON.stringify({ error: "Trip date selection request not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const reqStatus = String((reqRow as any)?.status || "").trim().toLowerCase();
    if (reqStatus !== "sent_to_customer") {
      return new Response(JSON.stringify({ ok: true, skipped: true, reason: `status_${reqStatus || "unknown"}` }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const alreadySent = Boolean((reqRow as any)?.customer_email_sent_at);
    if (alreadySent) {
      return new Response(JSON.stringify({ ok: true, skipped: true, reason: "already_sent" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const bookingId = String((reqRow as any)?.booking_id || recordId || "").trim();
    const { data: booking } = await supabase
      .from("trip_bookings")
      .select("id, trip_id, trip_slug, customer_name, customer_email, trip_date, preferred_trip_date, arrival_date, departure_date, lang")
      .eq("id", bookingId)
      .maybeSingle();

    if (!booking) {
      return new Response(JSON.stringify({ error: "Trip booking not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let tripName = valueToString((booking as any)?.trip_slug);
    const tripId = valueToString((booking as any)?.trip_id);
    if (tripId) {
      try {
        const { data: tripRow } = await supabase
          .from("trips")
          .select("name, title, slug")
          .eq("id", tripId)
          .maybeSingle();
        tripName = valueToString((tripRow as any)?.name) || valueToString((tripRow as any)?.title) || valueToString((tripRow as any)?.slug) || tripName;
      } catch (_e) {}
    }

    const recipients = parseRecipients(String((booking as any)?.customer_email || ""));
    if (!recipients.length) {
      return new Response(JSON.stringify({ ok: true, skipped: true, reason: "no_customer_email" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const lang = normalizeDepositLang((booking as any)?.lang);
    const preferredDate = formatDate((reqRow as any)?.preferred_date || (booking as any)?.preferred_trip_date || (booking as any)?.trip_date);
    const options = formatDateOptionList((reqRow as any)?.proposed_dates);
    const expiresAt = formatDateTime((reqRow as any)?.selection_token_expires_at);
    const fallbackRendered = renderTripDateOptionsReadyEmail({
      lang,
      tripName: tripName || "Trip booking",
      preferredDate,
      options,
      selectionUrl,
      expiresAt,
    });
    const databaseRendered = await renderEnabledDatabaseEmailTemplate({
      supabase,
      templateKey: "trip_date_options_ready",
      lang,
      variables: buildTripDateOptionsTemplateVariables({
        booking: booking as any,
        request: reqRow as any,
        bookingId,
        tripName: tripName || "Trip booking",
        selectionUrl,
      }),
    });
    const rendered = databaseRendered || fallbackRendered;

    const transport = buildMailTransport();
    if (!transport) {
      const relayed = await tryRelayEmail({
        to: recipients,
        subject: rendered.subject,
        text: rendered.text,
        html: rendered.html,
        secret: secretRequired,
      });
      if (relayed.ok) {
        await supabase
          .from("trip_date_selection_requests")
          .update({ customer_email_sent_at: new Date().toISOString() })
          .eq("id", requestId);
        return new Response(JSON.stringify({ ok: true, relayed: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      }
      return new Response(JSON.stringify({ ok: false, simulated: true, relay_error: relayed.error || null }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const from = buildFromHeader(Deno.env.get("SMTP_FROM") || "no-reply@wakacjecypr.com");
    try {
      await new Promise<void>((resolve, reject) => {
        transport.sendMail(
          {
            from,
            to: recipients.join(","),
            subject: rendered.subject,
            text: rendered.text,
            html: rendered.html,
          },
          (error: any) => {
            if (error) return reject(error);
            resolve();
          },
        );
      });

      await supabase
        .from("trip_date_selection_requests")
        .update({ customer_email_sent_at: new Date().toISOString() })
        .eq("id", requestId);

      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    } catch (error) {
      const relayed = await tryRelayEmail({
        to: recipients,
        subject: rendered.subject,
        text: rendered.text,
        html: rendered.html,
        secret: secretRequired,
      });
      if (relayed.ok) {
        await supabase
          .from("trip_date_selection_requests")
          .update({ customer_email_sent_at: new Date().toISOString() })
          .eq("id", requestId);
        return new Response(JSON.stringify({ ok: true, relayed: true, smtp_failed: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      }
      return new Response(JSON.stringify({ ok: false, simulated: true, smtp_error: (error as any)?.message || "Email send failed", relay_error: relayed.error || null }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }
  }

  if (event === "trip_date_selected") {
    const booking = await loadCategoryRecord(supabase, "trips", recordId);
    if (!booking) {
      return new Response(JSON.stringify({ error: "Trip booking not found" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 404,
      });
    }

    const selectedDate = formatDate(
      (body as any)?.selected_date
      || (body as any)?.selected_trip_date
      || (booking as any)?.selected_trip_date
      || (booking as any)?.trip_date,
    );
    const partnerId = String((body as any)?.partner_id || "").trim();
    let partnerName = "";
    if (partnerId) {
      try {
        const { data: p } = await supabase.from("partners").select("name, slug").eq("id", partnerId).maybeSingle();
        partnerName = valueToString((p as any)?.name) || valueToString((p as any)?.slug);
      } catch (_e) {}
    }

    let tripName = valueToString((booking as any)?.trip_slug);
    const tripId = valueToString((booking as any)?.trip_id);
    if (tripId) {
      try {
        const { data: tripRow } = await supabase
          .from("trips")
          .select("name, title, slug")
          .eq("id", tripId)
          .maybeSingle();
        tripName = valueToString((tripRow as any)?.name) || valueToString((tripRow as any)?.title) || valueToString((tripRow as any)?.slug) || tripName;
      } catch (_e) {}
    }

    const fallbackRendered = renderTripDateSelectedNotice({
      tripName: tripName || "Trip booking",
      selectedDate: selectedDate || "—",
      bookingId: String((booking as any)?.id || recordId),
      customerName: valueToString((booking as any)?.customer_name),
      customerEmail: valueToString((booking as any)?.customer_email),
      partnerName,
    });
    const actionUrl = buildAdminPanelLink("trips", String((booking as any)?.id || recordId)) || getDefaultAdminPushUrl();
    const databaseRendered = await renderEnabledDatabaseEmailTemplate({
      supabase,
      templateKey: "trip_date_selected",
      lang: getTemplateLanguage(booking as any),
      variables: buildTripDateSelectedTemplateVariables({
        booking: booking as any,
        bookingId: String((booking as any)?.id || recordId),
        tripName: tripName || "Trip booking",
        selectedDate: selectedDate || "—",
        actionUrl,
      }),
    });
    const rendered = databaseRendered
      ? {
        ...fallbackRendered,
        subject: databaseRendered.subject,
        html: databaseRendered.html,
        text: databaseRendered.text,
        pushTitle: databaseRendered.subject,
        pushBody: databaseRendered.text
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean)
          .slice(0, 3)
          .join(" • "),
      }
      : fallbackRendered;

    const adminRecipientsRaw = await getAdminNotificationEmails(supabase);
    const adminRecipients = resolveRecipients("trips", adminRecipientsRaw);
    const partnerRecipients = partnerId ? await getPartnerNotificationEmails(supabase, partnerId) : [];

    const adminPush = await sendAdminWebPushNotifications({
      supabase,
      title: rendered.pushTitle,
      body: rendered.pushBody,
      url: actionUrl,
    });

    let partnerPush: any = null;
    if (partnerId) {
      const fulfillmentId = String((body as any)?.fulfillment_id || "").trim();
      const partnerPushUrl = buildPartnerPanelLink(fulfillmentId) || getDefaultPartnerPushUrl();
      partnerPush = await sendPartnerWebPushNotifications({
        supabase,
        partnerId,
        title: rendered.pushTitle,
        body: rendered.pushBody,
        url: partnerPushUrl,
      });
    }

    const allRecipients = Array.from(new Set([...adminRecipients, ...partnerRecipients].map((r) => String(r || "").trim()).filter(Boolean)));
    if (!allRecipients.length) {
      return new Response(JSON.stringify({ ok: true, skipped: true, reason: "no_recipients", push: { admin: adminPush, partner: partnerPush } }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const transport = buildMailTransport();
    if (!transport) {
      const relayed = await tryRelayEmail({
        to: allRecipients,
        subject: rendered.subject,
        text: rendered.text,
        html: rendered.html,
        secret: secretRequired,
      });
      if (relayed.ok) {
        return new Response(JSON.stringify({ ok: true, relayed: true, push: { admin: adminPush, partner: partnerPush } }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      }
      return new Response(JSON.stringify({ ok: false, simulated: true, relay_error: relayed.error || null, push: { admin: adminPush, partner: partnerPush } }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const from = buildFromHeader(Deno.env.get("SMTP_FROM") || "no-reply@wakacjecypr.com");
    try {
      await new Promise<void>((resolve, reject) => {
        transport.sendMail(
          {
            from,
            to: allRecipients.join(","),
            subject: rendered.subject,
            text: rendered.text,
            html: rendered.html,
          },
          (error: any) => {
            if (error) return reject(error);
            resolve();
          },
        );
      });
      return new Response(JSON.stringify({ ok: true, push: { admin: adminPush, partner: partnerPush } }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    } catch (error) {
      const relayed = await tryRelayEmail({
        to: allRecipients,
        subject: rendered.subject,
        text: rendered.text,
        html: rendered.html,
        secret: secretRequired,
      });
      if (relayed.ok) {
        return new Response(JSON.stringify({ ok: true, relayed: true, smtp_failed: true, push: { admin: adminPush, partner: partnerPush } }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      }
      return new Response(JSON.stringify({ ok: false, simulated: true, smtp_error: (error as any)?.message || "Email send failed", relay_error: relayed.error || null, push: { admin: adminPush, partner: partnerPush } }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }
  }

  if (event === "customer_deposit_requested") {
    const depositRequestId = String((body as any)?.deposit_request_id || (body as any)?.depositRequestId || "").trim();
    const forceSend = Boolean((body as any)?.force_send || (body as any)?.forceSend);
    if (!depositRequestId) {
      return new Response(JSON.stringify({ error: "Missing deposit_request_id" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: dep, error: depErr } = await supabase
      .from("service_deposit_requests")
      .select("*")
      .eq("id", depositRequestId)
      .maybeSingle();

    if (depErr || !dep) {
      return new Response(JSON.stringify({ error: "Deposit request not found" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 404,
      });
    }

    const alreadySent = Boolean((dep as any)?.email_sent_at);
    if (alreadySent && !forceSend) {
      return new Response(JSON.stringify({ ok: true, skipped: true, reason: "already_sent" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const depStatus = String((dep as any)?.status || "").trim().toLowerCase();
    if (depStatus && depStatus !== "pending") {
      return new Response(JSON.stringify({ ok: true, skipped: true, reason: `status_${depStatus}` }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const depResourceType = String((dep as any)?.resource_type || "").trim().toLowerCase();
    if (depResourceType === "trips") {
      const fulfillmentId = String((dep as any)?.fulfillment_id || "").trim();
      if (!fulfillmentId) {
        return new Response(JSON.stringify({ ok: true, skipped: true, reason: "trip_fulfillment_missing" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      }

      const { data: tripFulfillment, error: tripFulfillmentErr } = await supabase
        .from("partner_service_fulfillments")
        .select("details")
        .eq("id", fulfillmentId)
        .maybeSingle();

      if (tripFulfillmentErr || !tripFulfillment) {
        return new Response(JSON.stringify({ ok: true, skipped: true, reason: "trip_fulfillment_not_found" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      }

      const details = (tripFulfillment as any)?.details && typeof (tripFulfillment as any).details === "object"
        ? ((tripFulfillment as any).details as Record<string, unknown>)
        : null;

      const selectionStatus = String((details as any)?.trip_date_selection_status || "").trim().toLowerCase();
      const selectedTripDateRaw = (details as any)?.selected_trip_date
        ?? (details as any)?.trip_date_selection_date
        ?? (details as any)?.selected_date
        ?? null;
      const selectedTripDate = typeof selectedTripDateRaw === "string" ? selectedTripDateRaw.trim() : "";
      const proposedDates = Array.isArray((details as any)?.partner_proposed_dates)
        ? (details as any)?.partner_proposed_dates
        : (Array.isArray((details as any)?.proposed_dates) ? (details as any)?.proposed_dates : []);
      const hasProposedDates = Array.isArray(proposedDates) && proposedDates.length > 0;

      const canSendTripPaymentLink = selectionStatus === "not_required"
        || (selectionStatus === "selected" && Boolean(selectedTripDate))
        || (!selectionStatus && Boolean(selectedTripDate) && !hasProposedDates);

      if (!canSendTripPaymentLink) {
        return new Response(JSON.stringify({ ok: true, skipped: true, reason: "trip_date_not_selected" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      }
    }

    const checkoutUrl = String((dep as any)?.checkout_url || "").trim();
    if (!checkoutUrl) {
      return new Response(JSON.stringify({ ok: true, skipped: true, reason: "missing_checkout_url" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const customerRecipients = parseRecipients(String((dep as any)?.customer_email || ""));
    if (!customerRecipients.length) {
      return new Response(JSON.stringify({ ok: true, skipped: true, reason: "no_customer_email" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const fallbackRendered = renderCustomerDepositRequestedEmail({ deposit: dep as any });
    const databaseRendered = await renderEnabledDatabaseEmailTemplate({
      supabase,
      templateKey: "customer_deposit_requested",
      lang: normalizeDepositLang((dep as any)?.lang),
      variables: buildCustomerDepositTemplateVariables(dep as any),
    });
    const rendered = databaseRendered || fallbackRendered;
    const subject = rendered.subject;
    const html = rendered.html;
    const text = rendered.text;

    const transport = buildMailTransport();
    if (!transport) {
      const relayed = await tryRelayEmail({ to: customerRecipients, subject, text, html, secret: secretRequired });
      if (relayed.ok) {
        await markDepositCustomerEmailSentAt(supabase, depositRequestId);
        return new Response(JSON.stringify({ ok: true, relayed: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      }
      console.warn("SMTP_HOST not set – email will be logged only.");
      console.log(
        `\n===== Simulated customer deposit request =====\nTo: ${customerRecipients.join(", ")}\nSubject: ${subject}\n\n${text}\n===== End =====\n`,
      );
      return new Response(JSON.stringify({ ok: false, simulated: true, relay_error: relayed.error || null }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const from = buildFromHeader(Deno.env.get("SMTP_FROM") || "no-reply@wakacjecypr.com");

    try {
      await new Promise<void>((resolve, reject) => {
        transport.sendMail(
          {
            from,
            to: customerRecipients.join(","),
            subject,
            text,
            html,
          },
          (error: any) => {
            if (error) return reject(error);
            resolve();
          },
        );
      });

      await markDepositCustomerEmailSentAt(supabase, depositRequestId);
      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    } catch (error) {
      console.error("Failed to send customer deposit request email:", error);
      const relayed = await tryRelayEmail({ to: customerRecipients, subject, text, html, secret: secretRequired });
      if (relayed.ok) {
        await markDepositCustomerEmailSentAt(supabase, depositRequestId);
        return new Response(JSON.stringify({ ok: true, relayed: true, smtp_failed: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      }
      return new Response(
        JSON.stringify({ ok: false, simulated: true, smtp_error: (error as any)?.message || "Email send failed", relay_error: relayed.error || null }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        },
      );
    }
  }

  if (event === "partner_deposit_paid") {
    const depositRequestId = String((body as any)?.deposit_request_id || (body as any)?.depositRequestId || "").trim();
    if (!depositRequestId) {
      return new Response(JSON.stringify({ error: "Missing deposit_request_id" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: dep, error: depErr } = await supabase
      .from("service_deposit_requests")
      .select("*")
      .eq("id", depositRequestId)
      .maybeSingle();

    if (depErr || !dep) {
      return new Response(JSON.stringify({ error: "Deposit request not found" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 404,
      });
    }

    const depResourceType = String((dep as any)?.resource_type || "").trim().toLowerCase();
    const depBookingId = String((dep as any)?.booking_id || "").trim();
    if (depResourceType === "trips" && depBookingId) {
      try {
        const { data: tripBooking } = await supabase
          .from("trip_bookings")
          .select("selected_trip_date, trip_date")
          .eq("id", depBookingId)
          .maybeSingle();
        const selected = valueToString((tripBooking as any)?.selected_trip_date)
          || valueToString((tripBooking as any)?.trip_date);
        if (selected) {
          (dep as any).selected_trip_date = selected;
          (dep as any).trip_date = selected;
        }
      } catch (_e) {
        // best effort
      }
    }

    const alreadySent = Boolean((dep as any)?.partner_email_sent_at);
    if (alreadySent) {
      return new Response(JSON.stringify({ ok: true, skipped: true, reason: "already_sent" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const depStatus = String((dep as any)?.status || "").trim().toLowerCase();
    if (depStatus !== "paid") {
      return new Response(JSON.stringify({ ok: true, skipped: true, reason: `status_${depStatus || "unknown"}` }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const partnerId = String((dep as any)?.partner_id || "").trim();
    const fulfillmentId = String((dep as any)?.fulfillment_id || "").trim();
    const pushUrl = buildPartnerPanelLink(fulfillmentId) || getDefaultPartnerPushUrl();

    let contact: Record<string, unknown> | null = null;
    if (fulfillmentId) {
      try {
        const { data: c, error: cErr } = await supabase
          .from("partner_service_fulfillment_contacts")
          .select("customer_name, customer_email, customer_phone")
          .eq("fulfillment_id", fulfillmentId)
          .maybeSingle();
        if (!cErr && c) contact = c as any;
      } catch (_e) {}
    }

    const fallbackRendered = renderPartnerDepositPaidEmail({ deposit: dep as any, contact });
    const databaseRendered = await renderEnabledDatabaseEmailTemplate({
      supabase,
      templateKey: "partner_deposit_paid",
      lang: getTemplateLanguage(dep as any),
      variables: buildDepositPaidTemplateVariables({
        deposit: dep as any,
        contact,
        actionUrl: pushUrl,
      }),
    });
    const rendered = databaseRendered || fallbackRendered;
    const pushBody = (() => {
      const lines = String(rendered.text || "")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      return lines.slice(0, 3).join(" • ");
    })();

    const pushResult = await sendPartnerWebPushNotifications({
      supabase,
      partnerId,
      title: rendered.subject,
      body: pushBody,
      url: pushUrl,
    });

    const recipients = await getPartnerNotificationEmails(supabase, partnerId);
    if (!recipients.length) {
      return new Response(JSON.stringify({ ok: true, skipped: true, reason: "no_partner_notification_email", push: pushResult }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const subject = rendered.subject;
    const html = rendered.html;
    const text = rendered.text;

    const transport = buildMailTransport();
    if (!transport) {
      const relayed = await tryRelayEmail({ to: recipients, subject, text, html, secret: secretRequired });
      if (relayed.ok) {
        await markDepositPartnerEmailSentAt(supabase, depositRequestId);
        return new Response(JSON.stringify({ ok: true, relayed: true, push: pushResult }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      }
      console.warn("SMTP_HOST not set – email will be logged only.");
      console.log(`\n===== Simulated partner deposit paid =====\nTo: ${recipients.join(", ")}\nSubject: ${subject}\n\n${text}\n===== End =====\n`);
      return new Response(JSON.stringify({ ok: false, simulated: true, relay_error: relayed.error || null, push: pushResult }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const from = buildFromHeader(Deno.env.get("SMTP_FROM") || "no-reply@wakacjecypr.com");

    try {
      await new Promise<void>((resolve, reject) => {
        transport.sendMail(
          {
            from,
            to: recipients.join(","),
            subject,
            text,
            html,
          },
          (error: any) => {
            if (error) return reject(error);
            resolve();
          },
        );
      });

      await markDepositPartnerEmailSentAt(supabase, depositRequestId);
      return new Response(JSON.stringify({ ok: true, push: pushResult }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    } catch (error) {
      console.error("Failed to send partner deposit paid email:", error);
      const relayed = await tryRelayEmail({ to: recipients, subject, text, html, secret: secretRequired });
      if (relayed.ok) {
        await markDepositPartnerEmailSentAt(supabase, depositRequestId);
        return new Response(JSON.stringify({ ok: true, relayed: true, smtp_failed: true, push: pushResult }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      }
      return new Response(
        JSON.stringify({ ok: false, simulated: true, smtp_error: (error as any)?.message || "Email send failed", relay_error: relayed.error || null, push: pushResult }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        },
      );
    }
  }

  if (event === "customer_deposit_paid") {
    const depositRequestId = String((body as any)?.deposit_request_id || (body as any)?.depositRequestId || "").trim();
    if (!depositRequestId) {
      return new Response(JSON.stringify({ error: "Missing deposit_request_id" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: dep, error: depErr } = await supabase
      .from("service_deposit_requests")
      .select("*")
      .eq("id", depositRequestId)
      .maybeSingle();

    if (depErr || !dep) {
      return new Response(JSON.stringify({ error: "Deposit request not found" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 404,
      });
    }

    const depResourceType = String((dep as any)?.resource_type || "").trim().toLowerCase();
    const depBookingId = String((dep as any)?.booking_id || "").trim();
    if (depResourceType === "trips" && depBookingId) {
      try {
        const { data: tripBooking } = await supabase
          .from("trip_bookings")
          .select("selected_trip_date, trip_date")
          .eq("id", depBookingId)
          .maybeSingle();
        const selected = valueToString((tripBooking as any)?.selected_trip_date)
          || valueToString((tripBooking as any)?.trip_date);
        if (selected) {
          (dep as any).selected_trip_date = selected;
          (dep as any).trip_date = selected;
        }
      } catch (_e) {
        // best effort
      }
    }

    const depStatus = String((dep as any)?.status || "").trim().toLowerCase();
    if (depStatus !== "paid") {
      return new Response(JSON.stringify({ ok: true, skipped: true, reason: `status_${depStatus || "unknown"}` }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const customerRecipients = parseRecipients(String((dep as any)?.customer_email || ""));
    if (!customerRecipients.length) {
      return new Response(JSON.stringify({ ok: true, skipped: true, reason: "no_customer_email" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const yourBookingUrl = await createBookingAccessTokenForDeposit(supabase, dep as any);
    const fallbackRendered = renderCustomerDepositPaidEmail({ deposit: dep as any, yourBookingUrl });
    const databaseRendered = await renderEnabledDatabaseEmailTemplate({
      supabase,
      templateKey: "customer_deposit_paid",
      lang: normalizeDepositLang((dep as any)?.lang),
      variables: buildDepositPaidTemplateVariables({
        deposit: dep as any,
        actionUrl: yourBookingUrl || CUSTOMER_HOMEPAGE_URL,
        yourBookingUrl,
      }),
    });
    const rendered = databaseRendered || fallbackRendered;
    const subject = rendered.subject;
    const html = rendered.html;
    const text = rendered.text;

    const transport = buildMailTransport();
    if (!transport) {
      const relayed = await tryRelayEmail({ to: customerRecipients, subject, text, html, secret: secretRequired });
      if (relayed.ok) {
        return new Response(JSON.stringify({ ok: true, relayed: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      }
      console.warn("SMTP_HOST not set – email will be logged only.");
      console.log(
        `\n===== Simulated customer deposit paid =====\nTo: ${customerRecipients.join(", ")}\nSubject: ${subject}\n\n${text}\n===== End =====\n`,
      );
      return new Response(JSON.stringify({ ok: false, simulated: true, relay_error: relayed.error || null }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const from = buildFromHeader(Deno.env.get("SMTP_FROM") || "no-reply@wakacjecypr.com");

    try {
      await new Promise<void>((resolve, reject) => {
        transport.sendMail(
          {
            from,
            to: customerRecipients.join(","),
            subject,
            text,
            html,
          },
          (error: any) => {
            if (error) return reject(error);
            resolve();
          },
        );
      });

      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    } catch (error) {
      console.error("Failed to send customer deposit paid email:", error);
      const relayed = await tryRelayEmail({ to: customerRecipients, subject, text, html, secret: secretRequired });
      if (relayed.ok) {
        return new Response(JSON.stringify({ ok: true, relayed: true, smtp_failed: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      }
      return new Response(
        JSON.stringify({ ok: false, simulated: true, smtp_error: (error as any)?.message || "Email send failed", relay_error: relayed.error || null }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        },
      );
    }
  }

  if (event === "customer_received") {
    record = await loadCategoryRecord(supabase, categoryFromBody, recordId);

    if (!record) {
      return new Response(JSON.stringify({ error: "Record not found" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 404,
      });
    }

    if (categoryFromBody === "trips") {
      await hydrateTripNameForEmail(supabase, record);
    } else if (categoryFromBody === "transport") {
      await hydrateTransportBookingForEmail(supabase, record);
      await hydrateTransportFinancialSummaryForEmail(supabase, record);
    }

    const alreadySent = Boolean((record as any)?.customer_received_email_sent_at);
    if (alreadySent) {
      return new Response(JSON.stringify({ ok: true, skipped: true, reason: "already_sent" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const customerRecipients = resolveCustomerRecipients(categoryFromBody, record);
    if (!customerRecipients.length) {
      return new Response(JSON.stringify({ ok: true, skipped: true, reason: "no_customer_email" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const fallbackRendered = renderCustomerReceivedEmail({ category: categoryFromBody, recordId, record });
    const databaseRendered = await renderEnabledDatabaseEmailTemplate({
      supabase,
      templateKey: "customer_received",
      lang: getCustomerReceivedTemplateLanguage(record),
      variables: buildCustomerReceivedTemplateVariables({ category: categoryFromBody, recordId, record }),
    });
    const rendered = databaseRendered || fallbackRendered;
    const subject = rendered.subject;
    const html = rendered.html;
    const text = rendered.text;

    const transport = buildMailTransport();
    if (!transport) {
      const relayed = await tryRelayEmail({ to: customerRecipients, subject, text, html, secret: secretRequired });
      if (relayed.ok) {
        await markCustomerReceivedSentAt(supabase, categoryFromBody, recordId);
        return new Response(JSON.stringify({ ok: true, relayed: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      }
      console.warn("SMTP_HOST not set – email will be logged only.");
      console.log(
        `\n===== Simulated customer confirmation =====\nTo: ${customerRecipients.join(", ")}\nSubject: ${subject}\n\n${text}\n===== End =====\n`,
      );
      return new Response(JSON.stringify({ ok: false, simulated: true, relay_error: relayed.error || null }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const from = buildFromHeader(Deno.env.get("SMTP_FROM") || "no-reply@wakacjecypr.com");

    try {
      await new Promise<void>((resolve, reject) => {
        transport.sendMail(
          {
            from,
            to: customerRecipients.join(","),
            subject,
            text,
            html,
          },
          (error: any) => {
            if (error) return reject(error);
            resolve();
          },
        );
      });

      await markCustomerReceivedSentAt(supabase, categoryFromBody, recordId);
      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    } catch (error) {
      console.error("Failed to send customer confirmation email:", error);
      const relayed = await tryRelayEmail({ to: customerRecipients, subject, text, html, secret: secretRequired });
      if (relayed.ok) {
        await markCustomerReceivedSentAt(supabase, categoryFromBody, recordId);
        return new Response(JSON.stringify({ ok: true, relayed: true, smtp_failed: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      }
      return new Response(
        JSON.stringify({ ok: false, simulated: true, smtp_error: (error as any)?.message || "Email send failed", relay_error: relayed.error || null }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        },
      );
    }
  }

  const adminNotificationEmailRaw = await getAdminNotificationEmails(supabase);
  const recipients = resolveRecipients(categoryFromBody, adminNotificationEmailRaw);

  if (!recipients.length) {
    console.warn(
      "Admin notification email skipped: no recipients configured",
      JSON.stringify({ category: categoryFromBody, record_id: recordId, admin_notification_email: adminNotificationEmailRaw || null }),
    );
  }

  if (!record) {
    record = await loadCategoryRecord(supabase, categoryFromBody, recordId);
  }

  if (!record) {
    return new Response(JSON.stringify({ error: "Record not found" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 404,
    });
  }

  if (categoryFromBody === "transport") {
    await hydrateTransportBookingForEmail(supabase, record);
    await hydrateTransportFinancialSummaryForEmail(supabase, record);
  }

  const extraFulfillmentId = typeof (body as any)?.fulfillment_id === "string" ? (body as any).fulfillment_id : "";
  const extraPartnerId = typeof (body as any)?.partner_id === "string" ? (body as any).partner_id : "";
  const extraAllAccepted = (body as any)?.all_accepted;
  const extraNote = typeof (body as any)?.note === "string" ? (body as any).note : "";
  if (extraFulfillmentId) (record as any).fulfillment_id = extraFulfillmentId;
  if (extraPartnerId) (record as any).partner_id = extraPartnerId;
  if (extraAllAccepted !== undefined) (record as any).all_accepted = extraAllAccepted;
  if (extraNote) (record as any).note = extraNote;

  const fallbackRendered = buildGenericEmail({
    category: categoryFromBody,
    event,
    recordId,
    record,
  });
  const databaseTemplateKey = getAdminNotificationTemplateKey(categoryFromBody, event);
  const databaseRendered = databaseTemplateKey
    ? await renderEnabledDatabaseEmailTemplate({
      supabase,
      templateKey: databaseTemplateKey,
      lang: getTemplateLanguage(record),
      variables: buildAdminNotificationTemplateVariables({
        category: categoryFromBody,
        event,
        recordId,
        record,
        actionUrl: buildAdminPanelLink(categoryFromBody, recordId) || getDefaultAdminPushUrl(),
      }),
    })
    : null;
  const { subject, text, html } = databaseRendered || fallbackRendered;

  const pushBody = (() => {
    const lines = String(text || "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    return lines.slice(0, 3).join(" • ");
  })();

  let partnerPushSummary: any = null;
  if (event === "partner_accepted" || event === "partner_rejected") {
    const partnerId = String(getField(record, ["partner_id", "partnerId"]) || "").trim();
    const fulfillmentId = String(getField(record, ["fulfillment_id", "fulfillmentId"]) || "").trim();
    const partnerPushUrl = buildPartnerPanelLink(fulfillmentId) || getDefaultPartnerPushUrl();
    partnerPushSummary = await sendPartnerWebPushNotifications({
      supabase,
      partnerId,
      title: subject,
      body: pushBody,
      url: partnerPushUrl,
    });
  }

  if (event === "partner_sla") {
    try {
      const { data: fulfillments, error: fErr } = await supabase
        .from("shop_order_fulfillments")
        .select("id, partner_id")
        .eq("order_id", recordId)
        .eq("status", "pending_acceptance")
        .not("partner_id", "is", null)
        .limit(200);

      if (fErr) throw fErr;

      const rows = Array.isArray(fulfillments) ? fulfillments : [];
      const results: any[] = [];
      for (const row of rows) {
        const pid = String((row as any)?.partner_id || "").trim();
        const fid = String((row as any)?.id || "").trim();
        if (!pid) continue;
        const partnerPushUrl = buildPartnerPanelLink(fid) || getDefaultPartnerPushUrl();
        const r = await sendPartnerWebPushNotifications({
          supabase,
          partnerId: pid,
          title: subject,
          body: pushBody,
          url: partnerPushUrl,
        });
        results.push({ partner_id: pid, fulfillment_id: fid || null, ...r });
      }
      partnerPushSummary = { ok: true, kind: "partner_sla", results };
    } catch (e) {
      partnerPushSummary = { ok: false, kind: "partner_sla", error: (e as any)?.message || String(e) };
    }
  }

  const pushUrl = buildAdminPanelLink(categoryFromBody, recordId) || getDefaultAdminPushUrl();
  const pushResult = await sendAdminWebPushNotifications({
    supabase,
    title: subject,
    body: pushBody,
    url: pushUrl,
  });
  const pushDelivered = Boolean(pushResult.ok && pushResult.sent > 0);

  const shouldMarkShopNotificationSent = pushDelivered;

  if (!recipients.length) {
    if (shouldMarkShopNotificationSent) {
      if (tableLower === "shop_order_history" && historyRecordId) {
        try {
          const { error: markErr } = await supabase
            .from("shop_order_history")
            .update({ notification_sent: true, notification_sent_at: new Date().toISOString() })
            .eq("id", historyRecordId);
          if (markErr) {
            console.error("Failed to mark shop_order_history.notification_sent (push):", markErr);
          }
        } catch (e) {
          console.error("Failed to mark shop_order_history.notification_sent (push):", e);
        }
      } else if (categoryFromBody === "shop" && event === "paid") {
        try {
          const { data: latestRow, error: latestErr } = await supabase
            .from("shop_order_history")
            .select("id, notification_sent")
            .eq("order_id", recordId)
            .eq("to_status", "confirmed")
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();

          if (latestErr) {
            console.error("Failed to load latest confirmed shop_order_history row (push):", latestErr);
          } else if (latestRow && !(latestRow as any).notification_sent) {
            const { error: markErr } = await supabase
              .from("shop_order_history")
              .update({ notification_sent: true, notification_sent_at: new Date().toISOString() })
              .eq("id", (latestRow as any).id);
            if (markErr) {
              console.error("Failed to mark latest shop_order_history.notification_sent (push):", markErr);
            }
          }
        } catch (e) {
          console.error("Failed to mark latest shop_order_history.notification_sent (push):", e);
        }
      }
    }

    return new Response(
      JSON.stringify({ ok: true, skipped: true, reason: "no_admin_notification_email", push: pushResult, partner_push: partnerPushSummary }),
      {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
      },
    );
  }

  const transport = buildMailTransport();
  if (!transport) {
    const relayed = await tryRelayEmail({ to: recipients, subject, text, html, secret: secretRequired });
    if (relayed.ok) {
      if (tableLower === "shop_order_history" && historyRecordId) {
        try {
          const { error: markErr } = await supabase
            .from("shop_order_history")
            .update({ notification_sent: true, notification_sent_at: new Date().toISOString() })
            .eq("id", historyRecordId);
          if (markErr) {
            console.error("Failed to mark shop_order_history.notification_sent (relay):", markErr);
          }
        } catch (e) {
          console.error("Failed to mark shop_order_history.notification_sent (relay):", e);
        }
      }
      return new Response(JSON.stringify({ ok: true, relayed: true, push: pushResult, partner_push: partnerPushSummary }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }
    console.warn("SMTP_HOST not set – email will be logged only.");
    console.log(`\n===== Simulated admin notification =====\nTo: ${recipients.join(", ")}\nSubject: ${subject}\n\n${text}\n===== End =====\n`);
    return new Response(
      JSON.stringify({ ok: false, simulated: true, relay_error: relayed.error || null, push: pushResult, partner_push: partnerPushSummary }),
      {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
      },
    );
  }

  const from = buildFromHeader(Deno.env.get("SMTP_FROM") || "no-reply@wakacjecypr.com");

  try {
    await new Promise<void>((resolve, reject) => {
      transport.sendMail(
        {
          from,
          to: recipients.join(","),
          subject,
          text,
          html,
        },
        (error: any) => {
          if (error) return reject(error);
          resolve();
        },
      );
    });

    if (tableLower === "shop_order_history" && historyRecordId) {
      try {
        const { error: markErr } = await supabase
          .from("shop_order_history")
          .update({ notification_sent: true, notification_sent_at: new Date().toISOString() })
          .eq("id", historyRecordId);
        if (markErr) {
          console.error("Failed to mark shop_order_history.notification_sent:", markErr);
        }
      } catch (e) {
        console.error("Failed to mark shop_order_history.notification_sent:", e);
      }
    } else if (categoryFromBody === "shop" && event === "paid") {
      try {
        const { data: latestRow, error: latestErr } = await supabase
          .from("shop_order_history")
          .select("id, notification_sent")
          .eq("order_id", recordId)
          .eq("to_status", "confirmed")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (latestErr) {
          console.error("Failed to load latest confirmed shop_order_history row:", latestErr);
        } else if (latestRow && !(latestRow as any).notification_sent) {
          const { error: markErr } = await supabase
            .from("shop_order_history")
            .update({ notification_sent: true, notification_sent_at: new Date().toISOString() })
            .eq("id", (latestRow as any).id);
          if (markErr) {
            console.error("Failed to mark latest shop_order_history.notification_sent:", markErr);
          }
        }
      } catch (e) {
        console.error("Failed to mark latest shop_order_history.notification_sent:", e);
      }
    }

    return new Response(JSON.stringify({ ok: true, push: pushResult, partner_push: partnerPushSummary }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    console.error("Failed to send admin notification email:", error);
    const relayed = await tryRelayEmail({ to: recipients, subject, text, html, secret: secretRequired });
    if (relayed.ok) {
      return new Response(
        JSON.stringify({ ok: true, relayed: true, smtp_failed: true, push: pushResult, partner_push: partnerPushSummary }),
        {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
        },
      );
    }
    return new Response(
      JSON.stringify({
        ok: false,
        simulated: true,
        smtp_error: (error as any)?.message || "Email send failed",
        relay_error: relayed.error || null,
        push: pushResult,
        partner_push: partnerPushSummary,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      },
    );
  }
});
