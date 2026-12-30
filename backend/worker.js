/**
 * ==========================================================
 * MASEER SaaS v4.0 — Unified Hardened Worker (backend/worker.js)
 * UI + /admin Control Panel + Multi-Device Sync API + Telegram Bot
 * ==========================================================
 */

import { INDEX_HTML, STYLE_CSS, APP_JS, MANIFEST_JSON, ICON_SVG } from "./assets.js";
import { ADMIN_HTML, ADMIN_CSS, ADMIN_JS } from "./admin_assets.js";

const SCHEMA_VERSION = "4.0.0";
const ALL_PACKAGE_FEATURES = [
  { key: "qr_attendance", label: "التحضير بالباركود QR" },
  { key: "parent_portal", label: "بوابة أولياء الأمور" },
  { key: "automatic_debt_reminders", label: "تذكير الديون التلقائي" },
  { key: "monthly_pdf_reports", label: "تقارير PDF الشهرية" },
  { key: "scheduled_backup", label: "النسخ الاحتياطي المجدول" },
  { key: "multi_branch", label: "تعدد الفروع" }
];

let schemaChecked = false;
const etagCache = new Map();

function getAssetEtag(key, content) {
  if (etagCache.has(key)) return etagCache.get(key);
  let h = 2166136261;
  const s = String(content || "");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const tag = `"v4-${(h >>> 0).toString(16)}-${s.length}"`;
  etagCache.set(key, tag);
  return tag;
}

function serveStaticAsset(request, key, content, contentType, cacheControl, cspHeader) {
  const etag = getAssetEtag(key, content);
  const headers = {
    "Content-Type": contentType,
    "Cache-Control": cacheControl,
    "ETag": etag,
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(self), microphone=(), geolocation=()"
  };
  if (cspHeader) headers["Content-Security-Policy"] = cspHeader;
  const inm = request.headers.get("If-None-Match");
  if (inm && inm === etag) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(content, { status: 200, headers });
}

const APP_CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com",
  "font-src 'self' data: https://fonts.gstatic.com https://cdnjs.cloudflare.com",
  "img-src 'self' data: blob:",
  "connect-src 'self' https:",
  "media-src 'self' blob:",
  "frame-ancestors 'none'",
  "base-uri 'self'"
].join("; ");

const ADMIN_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com",
  "font-src 'self' data: https://fonts.gstatic.com https://cdnjs.cloudflare.com",
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'"
].join("; ");

function buildAllowedOrigins(url, env) {
  const set = new Set([
    url.origin,
    "http://tauri.localhost",
    "https://tauri.localhost",
    "tauri://localhost",
    "https://localhost",
    "http://localhost",
    "capacitor://localhost",
    "ionic://localhost"
  ]);
  if (env.PUBLIC_WEB_URL) {
    try { set.add(new URL(String(env.PUBLIC_WEB_URL).trim()).origin); } catch (e) {}
  }
  if (env.ALLOWED_ORIGINS) {
    String(env.ALLOWED_ORIGINS).split(",").forEach(item => {
      const clean = item.trim();
      if (clean) {
        try { set.add(new URL(clean).origin); } catch (e) {}
      }
    });
  }
  return set;
}

function buildCorsHeaders(request, url, env) {
  const reqOrigin = request.headers.get("Origin");
  const base = {
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With, X-Device-Fingerprint",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin"
  };
  if (reqOrigin) {
    const allowed = buildAllowedOrigins(url, env);
    if (allowed.has(reqOrigin)) {
      base["Access-Control-Allow-Origin"] = reqOrigin;
      base["Access-Control-Allow-Credentials"] = "true";
      base["Vary"] = "Origin";
    }
  }
  return base;
}

function isOriginAllowedForWrite(request, url, env) {
  const reqOrigin = request.headers.get("Origin");
  if (!reqOrigin) return true; // Non-browser clients (EXE/APK/curl/Telegram)
  return buildAllowedOrigins(url, env).has(reqOrigin);
}

// ================= Fast Idempotent Schema Upgrade =================
async function ensureSchemaUpgrades(env) {
  if (schemaChecked || !env.DB) return;

  try {
    const meta = await env.DB.prepare("SELECT value FROM schema_meta WHERE key = 'schema_version'").first();
    if (meta && meta.value === SCHEMA_VERSION) {
      schemaChecked = true;
      return;
    }
  } catch (e) {}

  const alterStatements = [
    "ALTER TABLE organizations ADD COLUMN logo_url TEXT",
    "ALTER TABLE organizations ADD COLUMN data_version INTEGER DEFAULT 1",
    "ALTER TABLE organizations ADD COLUMN org_telegram_bot_token TEXT DEFAULT ''",
    "ALTER TABLE organizations ADD COLUMN org_telegram_chat_id TEXT DEFAULT ''",
    "ALTER TABLE organizations ADD COLUMN currency_code TEXT DEFAULT 'DZD'",
    "ALTER TABLE organizations ADD COLUMN receipt_format TEXT DEFAULT 'a4'",
    "ALTER TABLE organizations ADD COLUMN timezone_offset INTEGER DEFAULT 60",
    "ALTER TABLE classes ADD COLUMN monthly_sessions INTEGER DEFAULT 4",
    "ALTER TABLE students ADD COLUMN public_token TEXT",
    "ALTER TABLE student_classes ADD COLUMN sessions_remaining INTEGER DEFAULT 4",
    "ALTER TABLE transactions ADD COLUMN class_id INTEGER",
    "ALTER TABLE transactions ADD COLUMN category TEXT DEFAULT 'general'",
    "ALTER TABLE sessions ADD COLUMN user_id INTEGER",
    "ALTER TABLE sessions ADD COLUMN user_role TEXT DEFAULT 'admin'",
    "ALTER TABLE sessions ADD COLUMN actor_name TEXT",
    "ALTER TABLE packages ADD COLUMN price_label TEXT",
    "ALTER TABLE packages ADD COLUMN description_ar TEXT",
    "ALTER TABLE staff ADD COLUMN pay_mode TEXT DEFAULT 'fixed'",
    "ALTER TABLE staff ADD COLUMN pay_rate REAL DEFAULT 0",
    "ALTER TABLE staff ADD COLUMN assigned_class_id INTEGER",
    "ALTER TABLE system_broadcasts ADD COLUMN target_org_id TEXT",
    "ALTER TABLE system_broadcasts ADD COLUMN target_package_id TEXT",
    "ALTER TABLE system_broadcasts ADD COLUMN expires_at TEXT"
  ];
  for (const sql of alterStatements) {
    try { await env.DB.prepare(sql).run(); } catch (e) {}
  }

  const createStatements = [
    `CREATE TABLE IF NOT EXISTS schema_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS remote_scanner_sessions (code TEXT PRIMARY KEY, organization_id TEXT NOT NULL, class_id INTEGER, status TEXT DEFAULT 'present', created_at TEXT NOT NULL, expires_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS remote_scanner_events (id INTEGER PRIMARY KEY AUTOINCREMENT, session_code TEXT NOT NULL, organization_id TEXT NOT NULL, qr_code TEXT NOT NULL, result_json TEXT NOT NULL, created_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS billing_cycles (id INTEGER PRIMARY KEY AUTOINCREMENT, organization_id TEXT NOT NULL, class_id INTEGER, month_label TEXT NOT NULL, actor_name TEXT, created_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS student_grades (id INTEGER PRIMARY KEY AUTOINCREMENT, organization_id TEXT NOT NULL, student_id INTEGER NOT NULL, class_id INTEGER, title TEXT NOT NULL, score TEXT NOT NULL, note TEXT, teacher_name TEXT, created_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS org_events (id INTEGER PRIMARY KEY AUTOINCREMENT, organization_id TEXT NOT NULL, event_type TEXT NOT NULL, title TEXT NOT NULL, event_date TEXT, default_price REAL DEFAULT 0, max_seats INTEGER, notes TEXT, created_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS event_participants (id INTEGER PRIMARY KEY AUTOINCREMENT, organization_id TEXT NOT NULL, event_id INTEGER NOT NULL, student_id INTEGER, student_name TEXT NOT NULL, father_name TEXT NOT NULL, mother_name TEXT NOT NULL, father_phone TEXT, price REAL DEFAULT 0, paid REAL DEFAULT 0, notes TEXT, created_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS event_supervisors (id INTEGER PRIMARY KEY AUTOINCREMENT, organization_id TEXT NOT NULL, event_id INTEGER NOT NULL, full_name TEXT NOT NULL, gender TEXT NOT NULL, phone TEXT, role_title TEXT, created_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS org_users (id INTEGER PRIMARY KEY AUTOINCREMENT, organization_id TEXT NOT NULL, full_name TEXT NOT NULL, username TEXT NOT NULL, password_hash TEXT NOT NULL, password_salt TEXT NOT NULL, role TEXT NOT NULL, assigned_class_ids TEXT, is_active INTEGER DEFAULT 1, created_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS audit_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, organization_id TEXT NOT NULL, actor_name TEXT, actor_role TEXT, action_type TEXT NOT NULL, details TEXT, created_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS class_schedules (id INTEGER PRIMARY KEY AUTOINCREMENT, organization_id TEXT NOT NULL, class_id INTEGER NOT NULL, teacher_name TEXT, room_name TEXT, day_of_week INTEGER NOT NULL, start_time TEXT NOT NULL, end_time TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS telegram_admin_state (chat_id TEXT PRIMARY KEY, pending_action TEXT, target_id TEXT, updated_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS activation_codes (code TEXT PRIMARY KEY, package_id TEXT NOT NULL, duration_days INTEGER NOT NULL, is_used INTEGER DEFAULT 0, used_by_org_id TEXT, used_at TEXT, created_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS system_broadcasts (id INTEGER PRIMARY KEY AUTOINCREMENT, message TEXT NOT NULL, kind TEXT DEFAULT 'info', target_org_id TEXT, target_package_id TEXT, expires_at TEXT, is_active INTEGER DEFAULT 1, created_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS registration_requests (id INTEGER PRIMARY KEY AUTOINCREMENT, organization_id TEXT NOT NULL, student_name TEXT NOT NULL, parent_name TEXT NOT NULL, phone TEXT NOT NULL, class_ids TEXT, notes TEXT, status TEXT DEFAULT 'pending', created_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS superadmin_sessions (id TEXT PRIMARY KEY, username TEXT NOT NULL, ip_address TEXT, user_agent TEXT, created_at TEXT NOT NULL, expires_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS superadmin_2fa_challenges (id TEXT PRIMARY KEY, username TEXT NOT NULL, otp_code TEXT NOT NULL, ip_address TEXT, user_agent TEXT, approved INTEGER DEFAULT 0, rejected INTEGER DEFAULT 0, consumed INTEGER DEFAULT 0, attempts INTEGER DEFAULT 0, created_at TEXT NOT NULL, expires_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS superadmin_audit_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, admin_user TEXT, source TEXT NOT NULL, action_type TEXT NOT NULL, target_org_id TEXT, details TEXT, ip_address TEXT, created_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS upgrade_requests (id INTEGER PRIMARY KEY AUTOINCREMENT, organization_id TEXT NOT NULL, org_name TEXT, current_package_id TEXT, target_package_id TEXT NOT NULL, contact_phone TEXT, note TEXT, status TEXT DEFAULT 'pending', resolved_by TEXT, resolved_at TEXT, created_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS rate_limits (rl_key TEXT PRIMARY KEY, hits INTEGER NOT NULL, window_start TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS app_releases (platform TEXT PRIMARY KEY, version TEXT NOT NULL, download_url TEXT NOT NULL, release_notes TEXT DEFAULT '', is_mandatory INTEGER DEFAULT 0, updated_at TEXT NOT NULL)`
  ];
  for (const sql of createStatements) {
    try { await env.DB.prepare(sql).run(); } catch (e) {}
  }

  try {
    await env.DB.prepare("UPDATE student_classes SET sessions_remaining = 4 WHERE sessions_remaining IS NULL").run();
    await env.DB.prepare("UPDATE organizations SET data_version = 1 WHERE data_version IS NULL").run();
  } catch (e) {}

  try {
    const missingTokens = (await env.DB.prepare("SELECT id FROM students WHERE public_token IS NULL OR public_token = '' LIMIT 500").all()).results || [];
    for (const s of missingTokens) {
      await env.DB.prepare("UPDATE students SET public_token = ? WHERE id = ?").bind(generateRandomHex(8).toUpperCase(), s.id).run();
    }
  } catch (e) {}

  const indexes = [
    "CREATE INDEX IF NOT EXISTS idx_students_org ON students(organization_id)",
    "CREATE INDEX IF NOT EXISTS idx_students_public_token ON students(public_token)",
    "CREATE INDEX IF NOT EXISTS idx_transactions_org ON transactions(organization_id, date)",
    "CREATE INDEX IF NOT EXISTS idx_attendance_org_date ON attendance(organization_id, date, class_id)",
    "CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at)",
    "CREATE INDEX IF NOT EXISTS idx_superadmin_sessions_expires ON superadmin_sessions(expires_at)",
    "CREATE INDEX IF NOT EXISTS idx_upgrade_requests_status ON upgrade_requests(status)"
  ];
  for (const sql of indexes) {
    try { await env.DB.prepare(sql).run(); } catch (e) {}
  }

  await healNullOrganizationIds(env);
  try {
    await env.DB.prepare("INSERT OR REPLACE INTO schema_meta (key, value) VALUES ('schema_version', ?)").bind(SCHEMA_VERSION).run();
  } catch (e) {}
  schemaChecked = true;
}

// ================= Core Helpers & Security Primitives =================
function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}

function withCors(response, corsHeaders) {
  const newHeaders = new Headers(response.headers);
  for (const [k, v] of Object.entries(corsHeaders)) newHeaders.set(k, v);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: newHeaders
  });
}

function bufferToHex(buf) {
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
}

function hexToBuffer(hex) {
  const bytes = new Uint8Array(Math.ceil(hex.length / 2));
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
  return bytes.buffer;
}

function generateRandomHex(length = 16) {
  const arr = new Uint8Array(length);
  crypto.getRandomValues(arr);
  return bufferToHex(arr);
}

function generateOtp6() {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(100000 + (arr[0] % 900000));
}

function timingSafeEqualStr(a, b) {
  const enc = new TextEncoder();
  const ba = enc.encode(String(a ?? ""));
  const bb = enc.encode(String(b ?? ""));
  if (ba.length !== bb.length) return false;
  if (crypto.subtle && typeof crypto.subtle.timingSafeEqual === "function") {
    try { return crypto.subtle.timingSafeEqual(ba, bb); } catch (e) {}
  }
  let diff = 0;
  for (let i = 0; i < ba.length; i++) diff |= ba[i] ^ bb[i];
  return diff === 0;
}

async function hashPassword(password, saltHex) {
  const enc = new TextEncoder();
  const salt = hexToBuffer(saltHex);
  const keyMaterial = await crypto.subtle.importKey("raw", enc.encode(password), { name: "PBKDF2" }, false, ["deriveBits", "deriveKey"]);
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt"]
  );
  const rawKey = await crypto.subtle.exportKey("raw", key);
  return bufferToHex(rawKey);
}

function getClientIp(request) {
  return request.headers.get("CF-Connecting-IP") || request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() || "127.0.0.1";
}

function getOrgTodayDate(org) {
  const offsetMin = (org && org.timezone_offset !== null && org.timezone_offset !== undefined && !Number.isNaN(Number(org.timezone_offset)))
    ? Number(org.timezone_offset)
    : 60;
  const local = new Date(Date.now() + offsetMin * 60000);
  return local.toISOString().slice(0, 10);
}

function getOrgDayOfWeek(dateStr) {
  return new Date(`${dateStr}T12:00:00Z`).getUTCDay();
}

function normalizePhoneDigits(raw) {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.length === 10 && digits.startsWith("0")) digits = "213" + digits.slice(1);
  return digits;
}

function makeStudentQrCode(orgId, studentId, publicToken) {
  const shortTok = String(publicToken || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 8).toUpperCase();
  return shortTok ? `MASEER-ORG${orgId}-STU${studentId}-${shortTok}` : `MASEER-ORG${orgId}-STU${studentId}`;
}

async function checkRateLimit(env, rlKey, maxHits, windowSeconds) {
  try {
    const row = await env.DB.prepare("SELECT hits, window_start FROM rate_limits WHERE rl_key = ?").bind(rlKey).first();
    const nowMs = Date.now();
    const windowMs = windowSeconds * 1000;
    if (!row || (nowMs - new Date(row.window_start).getTime()) > windowMs) {
      await env.DB.prepare(
        "INSERT OR REPLACE INTO rate_limits (rl_key, hits, window_start) VALUES (?, 1, ?)"
      ).bind(rlKey, new Date(nowMs).toISOString()).run();
      return true;
    }
    const nextHits = (Number(row.hits) || 0) + 1;
    if (nextHits > maxHits) return false;
    await env.DB.prepare("UPDATE rate_limits SET hits = ? WHERE rl_key = ?").bind(nextHits, rlKey).run();
    return true;
  } catch (e) {
    return true;
  }
}

async function bumpOrgDataVersion(env, orgId) {
  try {
    await env.DB.prepare("UPDATE organizations SET data_version = COALESCE(data_version, 1) + 1 WHERE id = ?").bind(orgId).run();
  } catch (e) {}
}

async function generateNextOrgId(env) {
  try {
    const rows = (await env.DB.prepare("SELECT id FROM organizations WHERE id IS NOT NULL").all()).results || [];
    if (rows.length === 0) return 1;
    const allNumeric = rows.every(r => /^\d+$/.test(String(r.id).trim()));
    if (allNumeric) {
      const maxId = rows.reduce((m, r) => Math.max(m, parseInt(r.id, 10) || 0), 0);
      return maxId + 1;
    }
    return "org_" + generateRandomHex(6).toLowerCase();
  } catch (e) {
    return "org_" + generateRandomHex(6).toLowerCase();
  }
}

async function healNullOrganizationIds(env) {
  try {
    if (!env.DB) return;
    const nullRows = (await env.DB.prepare("SELECT rowid FROM organizations WHERE id IS NULL").all()).results || [];
    for (const r of nullRows) {
      const nextId = await generateNextOrgId(env);
      await env.DB.prepare("UPDATE organizations SET id = ? WHERE rowid = ?").bind(nextId, r.rowid).run();
    }
  } catch (e) {}
}

async function logAudit(env, orgId, actor, actionType, details) {
  try {
    await env.DB.prepare(`
      INSERT INTO audit_logs (organization_id, actor_name, actor_role, action_type, details, created_at)
      VALUES (?, ?, ?, ?, ?, datetime('now'))
    `).bind(
      orgId,
      actor ? (actor.name || "System") : "System",
      actor ? (actor.role || "admin") : "system",
      actionType,
      String(details || "").slice(0, 500)
    ).run();
  } catch (e) {}
}

async function logSuperAdminAudit(env, adminUser, source, actionType, targetOrgId, details, ip = "") {
  try {
    await env.DB.prepare(`
      INSERT INTO superadmin_audit_logs (admin_user, source, action_type, target_org_id, details, ip_address, created_at)
      VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
    `).bind(
      String(adminUser || "superadmin"),
      String(source || "web_admin"),
      String(actionType || ""),
      targetOrgId !== null && targetOrgId !== undefined ? String(targetOrgId) : null,
      String(details || "").slice(0, 500),
      String(ip || "")
    ).run();
  } catch (e) {}
}

function parseCookieValue(request, name) {
  const cookieHeader = request.headers.get("Cookie") || "";
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${escaped}=([a-zA-Z0-9_-]+)`));
  return match ? match[1] : null;
}

function getBearerToken(request) {
  const auth = request.headers.get("Authorization") || "";
  return auth.startsWith("Bearer ") ? auth.substring(7).trim() : null;
}

async function getSession(request, env) {
  const sessionId = parseCookieValue(request, "maseer_session") || getBearerToken(request);
  if (!sessionId || !env.DB) return null;
  const row = await env.DB.prepare(
    "SELECT * FROM sessions WHERE id = ? AND datetime(expires_at) > datetime('now')"
  ).bind(sessionId).first();
  return row || null;
}

async function getSuperAdminSession(request, env) {
  const sessionId = parseCookieValue(request, "maseer_sa_session") || getBearerToken(request);
  if (!sessionId || !env.DB) return null;
  const row = await env.DB.prepare(
    "SELECT * FROM superadmin_sessions WHERE id = ? AND datetime(expires_at) > datetime('now')"
  ).bind(sessionId).first();
  return row || null;
}

async function getOrganization(orgId, env) {
  if (!env.DB) return null;
  return await env.DB.prepare("SELECT * FROM organizations WHERE id = ?").bind(orgId).first();
}

function isOrgExpiredOrBlocked(org) {
  if (!org) return true;
  if (org.status === "blocked" || org.status === "expired") return true;
  if (!org.subscription_end) return false;
  return Date.now() > new Date(org.subscription_end).getTime();
}

async function checkFeatureEnabled(orgId, packageId, featureKey, env) {
  if (!env.DB) return true;
  const override = await env.DB.prepare(
    "SELECT is_enabled FROM organization_features WHERE organization_id = ? AND feature_key = ?"
  ).bind(orgId, featureKey).first();
  if (override) return !!override.is_enabled;
  const pkgFeature = await env.DB.prepare(
    "SELECT 1 FROM package_features WHERE package_id = ? AND feature_key = ?"
  ).bind(packageId, featureKey).first();
  return !!pkgFeature;
}

async function getActiveBroadcastForOrg(env, org) {
  try {
    const rows = (await env.DB.prepare(`
      SELECT id, message, kind, target_org_id, target_package_id, expires_at, created_at
      FROM system_broadcasts
      WHERE is_active = 1
      AND (expires_at IS NULL OR expires_at = '' OR datetime(expires_at) > datetime('now'))
      ORDER BY id DESC LIMIT 10
    `).all()).results || [];
    for (const r of rows) {
      if (r.target_org_id && String(r.target_org_id) !== String(org.id)) continue;
      if (r.target_package_id && String(r.target_package_id) !== String(org.package_id)) continue;
      return { id: r.id, message: r.message, kind: r.kind || "info", created_at: r.created_at };
    }
    return null;
  } catch (e) {
    return null;
  }
}

async function getLatestReleases(env) {
  try {
    const rows = (await env.DB.prepare("SELECT * FROM app_releases").all()).results || [];
    const out = {};
    for (const r of rows) out[r.platform] = r;
    return out;
  } catch (e) {
    return {};
  }
}

async function buildActorContext(session, org, env) {
  const role = session.user_role || "admin";
  const userId = session.user_id ? Number(session.user_id) : null;
  let name = session.actor_name || org.admin_name || org.name;
  let assignedClassIds = [];

  if (userId) {
    const u = await env.DB.prepare(
      "SELECT id, full_name, role, assigned_class_ids, is_active FROM org_users WHERE id = ? AND organization_id = ?"
    ).bind(userId, org.id).first();
    if (!u || !u.is_active) return null;
    name = u.full_name || name;
    if (u.assigned_class_ids) {
      try {
        const parsed = JSON.parse(u.assigned_class_ids);
        if (Array.isArray(parsed)) assignedClassIds = parsed.map(Number).filter(n => !Number.isNaN(n));
      } catch (e) {}
    }
    return { userId: u.id, role: u.role || role, name, assignedClassIds };
  }
  return { userId: null, role: "admin", name, assignedClassIds: [] };
}

function isRoleAllowed(actor, allowedRoles) {
  return allowedRoles.includes(actor ? actor.role : "admin");
}

function isTeacherAllowedClass(actor, classId) {
  if (!actor || actor.role !== "teacher") return true;
  if (!actor.assignedClassIds || actor.assignedClassIds.length === 0) return false;
  return actor.assignedClassIds.includes(Number(classId));
}

function forbiddenResponse(msg = "ليست لديك صلاحية لتنفيذ هذا الإجراء") {
  return jsonResponse({ success: false, error: msg }, 403);
}

async function computeStudentFinancials(student, orgId, env) {
  const paid = (await env.DB.prepare(
    "SELECT SUM(amount) as s FROM transactions WHERE student_id = ? AND organization_id = ? AND type = 'income'"
  ).bind(student.id, orgId).first())?.s || 0;

  const classRows = (await env.DB.prepare(`
    SELECT c.id, c.name, c.price, c.monthly_sessions, sc.sessions_remaining
    FROM student_classes sc
    JOIN classes c ON sc.class_id = c.id
    WHERE sc.student_id = ? AND sc.organization_id = ?
  `).bind(student.id, orgId).all()).results || [];

  let totalFee = null;
  if (!student.is_fee_na) {
    if (student.manual_fee !== null && student.manual_fee !== undefined) {
      totalFee = Number(student.manual_fee);
    } else {
      totalFee = classRows.reduce((sum, r) => sum + (Number(r.price) || 0), 0);
    }
  }
  const remainingDebt = totalFee !== null ? Math.max(0, totalFee - paid) : 0;
  return { totalFee, totalPaid: paid, remainingDebt, classes: classRows };
}

// ================= Main Worker Router =================
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const corsHeaders = buildCorsHeaders(request, url, env);

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders, status: 204 });
    }

    try {
      if (request.method === "GET" || request.method === "HEAD") {
        if (url.pathname === "/" || url.pathname === "/index.html") {
          return serveStaticAsset(request, "index.html", INDEX_HTML, "text/html; charset=utf-8", "no-cache", APP_CSP);
        }
        if (url.pathname === "/style.css") {
          return serveStaticAsset(request, "style.css", STYLE_CSS, "text/css; charset=utf-8", "public, max-age=300");
        }
        if (url.pathname === "/app.js") {
          return serveStaticAsset(request, "app.js", APP_JS, "application/javascript; charset=utf-8", "public, max-age=300");
        }
        if (url.pathname === "/manifest.json") {
          return serveStaticAsset(request, "manifest.json", MANIFEST_JSON, "application/manifest+json; charset=utf-8", "public, max-age=3600");
        }
        if (url.pathname === "/icon.svg" || url.pathname === "/favicon.ico") {
          return serveStaticAsset(request, "icon.svg", ICON_SVG, "image/svg+xml", "public, max-age=86400");
        }
        if (url.pathname === "/admin" || url.pathname === "/admin/" || url.pathname === "/admin/index.html") {
          return serveStaticAsset(request, "admin.html", ADMIN_HTML, "text/html; charset=utf-8", "no-store", ADMIN_CSP);
        }
        if (url.pathname === "/admin/style.css") {
          return serveStaticAsset(request, "admin.css", ADMIN_CSS, "text/css; charset=utf-8", "public, max-age=300");
        }
        if (url.pathname === "/admin/app.js") {
          return serveStaticAsset(request, "admin.js", ADMIN_JS, "application/javascript; charset=utf-8", "public, max-age=300");
        }
      }

      if (url.pathname.startsWith("/api/") && !["GET", "HEAD", "OPTIONS"].includes(request.method)) {
        if (!isOriginAllowedForWrite(request, url, env)) {
          return withCors(jsonResponse({ success: false, error: "Forbidden origin" }, 403), corsHeaders);
        }
      }

      await ensureSchemaUpgrades(env);

      if (url.pathname === "/webhook/telegram") {
        if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
        return await handleTelegramWebhook(request, env, ctx);
      }

      if (url.pathname.startsWith("/api/superadmin/")) {
        return withCors(await handleSuperAdminRouter(request, url, env, ctx), corsHeaders);
      }

      if (url.pathname === "/api/auth/login" && request.method === "POST") {
        return withCors(await handleLogin(request, env, ctx), corsHeaders);
      }
      if (url.pathname === "/api/auth/logout" && request.method === "POST") {
        return withCors(await handleLogout(request, env), corsHeaders);
      }
      if (url.pathname === "/api/releases/latest" && request.method === "GET") {
        return withCors(jsonResponse({ success: true, releases: await getLatestReleases(env) }), corsHeaders);
      }
      if (url.pathname === "/api/parent/lookup" && request.method === "POST") {
        return withCors(await handleParentLookup(request, env), corsHeaders);
      }
      if (url.pathname === "/api/scanner/pair/verify" && request.method === "GET") {
        return withCors(await handleScannerPairVerify(request, url, env), corsHeaders);
      }
      if (url.pathname === "/api/scanner/pair/push" && request.method === "POST") {
        return withCors(await handleScannerPairPush(request, env), corsHeaders);
      }
      if (url.pathname === "/api/public/org-info" && request.method === "GET") {
        return withCors(await handlePublicOrgInfo(url, env), corsHeaders);
      }
      if (url.pathname === "/api/public/register" && request.method === "POST") {
        return withCors(await handlePublicRegister(request, env), corsHeaders);
      }

      const session = await getSession(request, env);
      if (!session) {
        return withCors(jsonResponse({ success: false, error: "Unauthorized session or session expired" }, 401), corsHeaders);
      }

      const orgId = session.organization_id;
      const org = await getOrganization(orgId, env);
      if (!org) {
        return withCors(jsonResponse({ success: false, error: "Organization not found" }, 404), corsHeaders);
      }

      const actor = await buildActorContext(session, org, env);
      if (!actor) {
        return withCors(jsonResponse({ success: false, error: "تم تعطيل حساب المستخدم. يرجى مراجعة المدير." }, 401), corsHeaders);
      }

      const isExpired = isOrgExpiredOrBlocked(org);
      if (isExpired && !url.pathname.startsWith("/api/auth/") && !["/api/me", "/api/sync/version", "/api/plan/upgrade-request", "/api/plan/redeem-code"].includes(url.pathname)) {
        return withCors(jsonResponse({
          success: false,
          error: org.status === "blocked" ? "تم حظر حساب المؤسسة. تواصل مع إدارة المنصة." : "انتهى اشتراك المؤسسة. يرجى التجديد أو إدخال كود تفعيل.",
          status: org.status,
          subscription_end: org.subscription_end
        }, 403), corsHeaders);
      }

      if (url.pathname === "/api/me") return withCors(await handleGetMe(org, actor, env), corsHeaders);
      if (url.pathname === "/api/sync/version" && request.method === "GET") {
        return withCors(await handleGetSyncVersion(org, env), corsHeaders);
      }
      if (url.pathname === "/api/plan/upgrade-request" && request.method === "POST") {
        if (!isRoleAllowed(actor, ["admin"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handlePlanUpgradeRequest(request, org, actor, env), corsHeaders);
      }
      if (url.pathname === "/api/plan/redeem-code" && request.method === "POST") {
        if (!isRoleAllowed(actor, ["admin"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handleRedeemActivationCode(request, org, actor, env), corsHeaders);
      }
      if (url.pathname === "/api/dashboard") return withCors(await handleGetDashboard(orgId, actor, env), corsHeaders);

      if (url.pathname === "/api/classes") {
        if (request.method === "GET") return withCors(await handleGetClasses(orgId, actor, env), corsHeaders);
        if (request.method === "POST") {
          if (!isRoleAllowed(actor, ["admin"])) return withCors(forbiddenResponse(), corsHeaders);
          return withCors(await handleSaveClass(request, orgId, actor, env), corsHeaders);
        }
      }
      if (url.pathname.match(/^\/api\/classes\/\d+$/) && request.method === "DELETE") {
        if (!isRoleAllowed(actor, ["admin"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handleDeleteClass(url.pathname.split("/")[3], orgId, actor, env), corsHeaders);
      }

      if (url.pathname === "/api/students") {
        if (request.method === "GET") return withCors(await handleGetStudents(orgId, actor, env), corsHeaders);
        if (request.method === "POST") {
          if (!isRoleAllowed(actor, ["admin", "secretary"])) return withCors(forbiddenResponse(), corsHeaders);
          return withCors(await handleSaveStudent(request, org, actor, env), corsHeaders);
        }
      }
      if (url.pathname.match(/^\/api\/students\/\d+\/renew-sessions$/) && request.method === "POST") {
        if (!isRoleAllowed(actor, ["admin", "secretary"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handleRenewStudentSessions(request, url.pathname.split("/")[3], orgId, actor, env), corsHeaders);
      }
      if (url.pathname.match(/^\/api\/students\/\d+\/quick-renew-pay$/) && request.method === "POST") {
        if (!isRoleAllowed(actor, ["admin", "secretary"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handleQuickRenewAndPay(request, url.pathname.split("/")[3], org, actor, env), corsHeaders);
      }
      if (url.pathname === "/api/students/bulk-import" && request.method === "POST") {
        if (!isRoleAllowed(actor, ["admin", "secretary"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handleBulkImportStudents(request, org, actor, env), corsHeaders);
      }
      if (url.pathname.match(/^\/api\/students\/\d+$/) && request.method === "DELETE") {
        if (!isRoleAllowed(actor, ["admin"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handleDeleteStudent(url.pathname.split("/")[3], org, actor, env), corsHeaders);
      }

      if (url.pathname === "/api/registrations" && request.method === "GET") {
        if (!isRoleAllowed(actor, ["admin", "secretary"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handleGetRegistrations(orgId, env), corsHeaders);
      }
      if (url.pathname.match(/^\/api\/registrations\/\d+\/approve$/) && request.method === "POST") {
        if (!isRoleAllowed(actor, ["admin", "secretary"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handleApproveRegistration(url.pathname.split("/")[3], org, actor, env), corsHeaders);
      }
      if (url.pathname.match(/^\/api\/registrations\/\d+$/) && request.method === "DELETE") {
        if (!isRoleAllowed(actor, ["admin", "secretary"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handleRejectRegistration(url.pathname.split("/")[3], orgId, actor, env), corsHeaders);
      }

      if (url.pathname === "/api/payroll/summary" && request.method === "GET") {
        if (!isRoleAllowed(actor, ["admin"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handleGetPayrollSummary(url, org, env), corsHeaders);
      }
      if (url.pathname === "/api/payroll/pay" && request.method === "POST") {
        if (!isRoleAllowed(actor, ["admin"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handlePayTeacherPayroll(request, org, actor, env), corsHeaders);
      }
      if (url.pathname === "/api/billing/new-month" && request.method === "POST") {
        if (!isRoleAllowed(actor, ["admin", "secretary"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handleStartNewMonth(request, org, actor, env), corsHeaders);
      }

      if (url.pathname === "/api/staff") {
        if (!isRoleAllowed(actor, ["admin", "secretary"])) return withCors(forbiddenResponse(), corsHeaders);
        if (request.method === "GET") return withCors(await handleGetStaff(orgId, env), corsHeaders);
        if (request.method === "POST") {
          if (!isRoleAllowed(actor, ["admin"])) return withCors(forbiddenResponse(), corsHeaders);
          return withCors(await handleSaveStaff(request, orgId, actor, env), corsHeaders);
        }
      }
      if (url.pathname.match(/^\/api\/staff\/\d+$/) && request.method === "DELETE") {
        if (!isRoleAllowed(actor, ["admin"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handleDeleteStaff(url.pathname.split("/")[3], orgId, actor, env), corsHeaders);
      }

      if (url.pathname === "/api/attendance") {
        if (request.method === "GET") return withCors(await handleGetAttendance(url, orgId, actor, env), corsHeaders);
        if (request.method === "POST") return withCors(await handleSaveAttendance(request, org, actor, env), corsHeaders);
      }
      if (url.pathname === "/api/attendance/notify-absences" && request.method === "POST") {
        return withCors(await handleNotifyAbsencesTelegram(request, org, actor, env), corsHeaders);
      }
      if (url.pathname === "/api/attendance/qr-scan" && request.method === "POST") {
        return withCors(await handleQRScanAttendance(request, org, actor, env), corsHeaders);
      }

      if (url.pathname === "/api/grades") {
        if (request.method === "GET") return withCors(await handleGetGrades(url, orgId, actor, env), corsHeaders);
        if (request.method === "POST") {
          if (!isRoleAllowed(actor, ["admin", "teacher"])) return withCors(forbiddenResponse(), corsHeaders);
          return withCors(await handleSaveGrade(request, orgId, actor, env), corsHeaders);
        }
      }
      if (url.pathname.match(/^\/api\/grades\/\d+$/) && request.method === "DELETE") {
        if (!isRoleAllowed(actor, ["admin", "teacher"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handleDeleteGrade(url.pathname.split("/")[3], orgId, actor, env), corsHeaders);
      }

      if (url.pathname === "/api/scanner/pair/create" && request.method === "POST") {
        return withCors(await handleScannerPairCreate(request, orgId, env), corsHeaders);
      }
      if (url.pathname === "/api/scanner/pair/update" && request.method === "POST") {
        return withCors(await handleScannerPairUpdate(request, orgId, env), corsHeaders);
      }
      if (url.pathname === "/api/scanner/pair/close" && request.method === "POST") {
        return withCors(await handleScannerPairClose(request, orgId, env), corsHeaders);
      }
      if (url.pathname === "/api/scanner/pair/active" && request.method === "GET") {
        return withCors(await handleScannerPairActive(orgId, env), corsHeaders);
      }
      if (url.pathname === "/api/scanner/pair/poll" && request.method === "GET") {
        return withCors(await handleScannerPairPoll(url, orgId, env), corsHeaders);
      }

      if (url.pathname === "/api/finance") {
        if (!isRoleAllowed(actor, ["admin", "secretary"])) return withCors(forbiddenResponse(), corsHeaders);
        if (request.method === "GET") return withCors(await handleGetFinance(orgId, actor, env), corsHeaders);
        if (request.method === "POST") return withCors(await handleSaveTransaction(request, org, actor, env), corsHeaders);
      }
      if (url.pathname.match(/^\/api\/finance\/\d+$/) && request.method === "DELETE") {
        if (!isRoleAllowed(actor, ["admin"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handleDeleteTransaction(url.pathname.split("/")[3], orgId, actor, env), corsHeaders);
      }

      if (url.pathname === "/api/deleted-debts" && request.method === "GET") {
        if (!isRoleAllowed(actor, ["admin", "secretary"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handleGetDeletedDebts(orgId, env), corsHeaders);
      }
      if (url.pathname.match(/^\/api\/deleted-debts\/\d+\/pay$/) && request.method === "POST") {
        if (!isRoleAllowed(actor, ["admin", "secretary"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handlePayDeletedDebt(request, url.pathname.split("/")[3], org, actor, env), corsHeaders);
      }
      if (url.pathname.match(/^\/api\/deleted-debts\/\d+\/restore$/) && request.method === "POST") {
        if (!isRoleAllowed(actor, ["admin"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handleRestoreDeletedStudent(url.pathname.split("/")[3], org, actor, env), corsHeaders);
      }
      if (url.pathname.match(/^\/api\/deleted-debts\/\d+$/) && request.method === "DELETE") {
        if (!isRoleAllowed(actor, ["admin"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handleDeletePermanentDebt(url.pathname.split("/")[3], orgId, actor, env), corsHeaders);
      }

      if (url.pathname === "/api/events") {
        if (!isRoleAllowed(actor, ["admin", "secretary"])) return withCors(forbiddenResponse(), corsHeaders);
        if (request.method === "GET") return withCors(await handleGetEvents(orgId, env), corsHeaders);
        if (request.method === "POST") return withCors(await handleSaveEvent(request, orgId, actor, env), corsHeaders);
      }
      if (url.pathname.match(/^\/api\/events\/\d+\/participants$/) && request.method === "POST") {
        if (!isRoleAllowed(actor, ["admin", "secretary"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handleSaveEventParticipant(request, url.pathname.split("/")[3], orgId, actor, env), corsHeaders);
      }
      if (url.pathname.match(/^\/api\/events\/\d+\/participants\/\d+$/) && request.method === "DELETE") {
        if (!isRoleAllowed(actor, ["admin", "secretary"])) return withCors(forbiddenResponse(), corsHeaders);
        const parts = url.pathname.split("/");
        return withCors(await handleDeleteEventParticipant(parts[3], parts[5], orgId, actor, env), corsHeaders);
      }
      if (url.pathname.match(/^\/api\/events\/\d+\/supervisors$/) && request.method === "POST") {
        if (!isRoleAllowed(actor, ["admin", "secretary"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handleSaveEventSupervisor(request, url.pathname.split("/")[3], orgId, actor, env), corsHeaders);
      }
      if (url.pathname.match(/^\/api\/events\/\d+\/supervisors\/\d+$/) && request.method === "DELETE") {
        if (!isRoleAllowed(actor, ["admin", "secretary"])) return withCors(forbiddenResponse(), corsHeaders);
        const parts = url.pathname.split("/");
        return withCors(await handleDeleteEventSupervisor(parts[3], parts[5], orgId, actor, env), corsHeaders);
      }
      if (url.pathname.match(/^\/api\/events\/\d+$/) && request.method === "DELETE") {
        if (!isRoleAllowed(actor, ["admin"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handleDeleteEvent(url.pathname.split("/")[3], orgId, actor, env), corsHeaders);
      }

      if (url.pathname === "/api/schedules") {
        if (request.method === "GET") return withCors(await handleGetSchedules(orgId, actor, env), corsHeaders);
        if (request.method === "POST") {
          if (!isRoleAllowed(actor, ["admin"])) return withCors(forbiddenResponse(), corsHeaders);
          return withCors(await handleSaveSchedule(request, orgId, actor, env), corsHeaders);
        }
      }
      if (url.pathname.match(/^\/api\/schedules\/\d+$/) && request.method === "DELETE") {
        if (!isRoleAllowed(actor, ["admin"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handleDeleteSchedule(url.pathname.split("/")[3], orgId, actor, env), corsHeaders);
      }

      if (url.pathname === "/api/users") {
        if (!isRoleAllowed(actor, ["admin"])) return withCors(forbiddenResponse(), corsHeaders);
        if (request.method === "GET") return withCors(await handleGetUsers(orgId, env), corsHeaders);
        if (request.method === "POST") return withCors(await handleSaveUser(request, org, actor, env), corsHeaders);
      }
      if (url.pathname.match(/^\/api\/users\/\d+$/) && request.method === "DELETE") {
        if (!isRoleAllowed(actor, ["admin"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handleDeleteUser(url.pathname.split("/")[3], orgId, actor, env), corsHeaders);
      }
      if (url.pathname === "/api/audit-logs" && request.method === "GET") {
        if (!isRoleAllowed(actor, ["admin"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handleGetAuditLogs(url, orgId, env), corsHeaders);
      }
      if (url.pathname === "/api/settings" && request.method === "POST") {
        if (!isRoleAllowed(actor, ["admin"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handleUpdateSettings(request, orgId, actor, env), corsHeaders);
      }
      if (url.pathname === "/api/backup/export" && request.method === "GET") {
        if (!isRoleAllowed(actor, ["admin"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handleExportBackup(orgId, env), corsHeaders);
      }
      if (url.pathname === "/api/backup/import" && request.method === "POST") {
        if (!isRoleAllowed(actor, ["admin"])) return withCors(forbiddenResponse(), corsHeaders);
        return withCors(await handleImportBackup(request, org, actor, env), corsHeaders);
      }

      return withCors(jsonResponse({ success: false, error: "Endpoint not found" }, 404), corsHeaders);
    } catch (err) {
      const refId = generateRandomHex(4).toUpperCase();
      console.error(`Worker Error [${refId}]:`, err);
      return withCors(jsonResponse({
        success: false,
        error: `حدث خطأ داخلي أثناء تنفيذ العملية (رمز المرجع: ${refId})`
      }, 500), corsHeaders);
    }
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(handleScheduledCron(env));
  }
};

// ================= Authentication & Login Rate Limiting =================
async function handleLogin(request, env, ctx) {
  const body = await request.json().catch(() => ({}));
  const cleanUser = String(body.username || "").trim();
  const userKey = cleanUser.toLowerCase();
  const password = String(body.password || "");
  const deviceFingerprint = String(body.deviceFingerprint || "browser").trim().slice(0, 120) || "browser";
  const deviceName = String(body.deviceName || "Web Browser").trim().slice(0, 120) || "Web Browser";
  const ip = getClientIp(request);

  if (!cleanUser || !password) {
    return jsonResponse({ success: false, error: "اسم المستخدم وكلمة المرور مطلوبان" }, 400);
  }

  const ipAllowed = await checkRateLimit(env, `login_ip:${ip}`, 30, 900);
  if (!ipAllowed) {
    return jsonResponse({ success: false, error: "تم تجاوز الحد المسموح لمحاولات الدخول. يرجى الانتظار 15 دقيقة." }, 429);
  }

  let attempt = null;
  try {
    attempt = await env.DB.prepare("SELECT * FROM login_attempts WHERE ip_address = ? AND username = ?").bind(ip, userKey).first();
  } catch (e) {}

  if (attempt && attempt.locked_until && new Date(attempt.locked_until).getTime() > Date.now()) {
    return jsonResponse({ success: false, error: "تم قفل تسجيل الدخول مؤقتاً بسبب تكرار المحاولات الخاطئة. يرجى المحاولة بعد 15 دقيقة." }, 429);
  }

  let org = await env.DB.prepare("SELECT * FROM organizations WHERE LOWER(username) = ?").bind(userKey).first();
  let userRole = "admin";
  let userId = null;
  let actorName = org ? (org.admin_name || org.name) : "";
  let authValid = false;

  if (org) {
    if (org.id === null || org.id === undefined) {
      await healNullOrganizationIds(env);
      org = await env.DB.prepare("SELECT * FROM organizations WHERE LOWER(username) = ?").bind(userKey).first();
    }
    const computedHash = await hashPassword(password, org.password_salt);
    authValid = timingSafeEqualStr(computedHash, org.password_hash);
  } else {
    try {
      const subUser = await env.DB.prepare("SELECT * FROM org_users WHERE LOWER(username) = ? AND is_active = 1").bind(userKey).first();
      if (subUser) {
        const computedHash = await hashPassword(password, subUser.password_salt);
        if (timingSafeEqualStr(computedHash, subUser.password_hash)) {
          org = await env.DB.prepare("SELECT * FROM organizations WHERE id = ?").bind(subUser.organization_id).first();
          if (org) {
            userRole = subUser.role || "secretary";
            userId = subUser.id;
            actorName = subUser.full_name || subUser.username;
            authValid = true;
          }
        }
      }
    } catch (e) {}
  }

  if (!org || !authValid) {
    await recordFailedAttempt(ip, userKey, attempt, env);
    return jsonResponse({ success: false, error: "بيانات الدخول غير صحيحة" }, 401);
  }

  if (org.status === "blocked") {
    return jsonResponse({ success: false, error: "تم حظر حساب المؤسسة. يرجى التواصل مع إدارة المنصة." }, 403);
  }

  try {
    await env.DB.prepare("DELETE FROM login_attempts WHERE ip_address = ? AND username = ?").bind(ip, userKey).run();
  } catch (e) {}

  let deviceId = generateRandomHex(12);
  const scopedFp = `${org.id}:${deviceFingerprint}`;
  let existingDevice = null;
  try {
    existingDevice = await env.DB.prepare("SELECT * FROM devices WHERE organization_id = ? AND device_fingerprint IN (?, ?)").bind(org.id, deviceFingerprint, scopedFp).first();
  } catch (e) {}

  if (existingDevice) {
    if (existingDevice.status === "blocked") {
      return jsonResponse({ success: false, error: "تم حظر هذا الجهاز من قبل الإدارة" }, 403);
    }
    deviceId = existingDevice.id;
  } else {
    try {
      await env.DB.prepare(
        "INSERT INTO devices (id, organization_id, device_fingerprint, device_name, ip_address, status, approved_at) VALUES (?, ?, ?, ?, ?, 'approved', datetime('now'))"
      ).bind(deviceId, org.id, deviceFingerprint, deviceName, ip).run();
    } catch (devErr) {
      try {
        await env.DB.prepare(
          "INSERT INTO devices (id, organization_id, device_fingerprint, device_name, ip_address, status, approved_at) VALUES (?, ?, ?, ?, ?, 'approved', datetime('now'))"
        ).bind(deviceId, org.id, scopedFp, deviceName, ip).run();
      } catch (e) {}
    }

    if (env.TELEGRAM_BOT_TOKEN && env.ADMIN_TELEGRAM_ID && ctx) {
      const msg = `📱 *تسجيل دخول جهاز جديد*\n\n🏢 المؤسسة: *${org.name}*\n👤 المستخدم: *${actorName}* (${userRole})\n🌐 الجهاز: ${deviceName}\n📍 IP: \`${ip}\`\n🕐 التاريخ: ${new Date().toLocaleString("ar-DZ")}`;
      ctx.waitUntil(sendTelegramMessage(env.TELEGRAM_BOT_TOKEN, env.ADMIN_TELEGRAM_ID, msg).catch(() => {}));
    }
  }

  const sessionId = generateRandomHex(24);
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const ua = (request.headers.get("User-Agent") || "").slice(0, 240);
  try {
    await env.DB.prepare(
      "INSERT INTO sessions (id, organization_id, device_id, ip_address, user_agent, expires_at, user_id, user_role, actor_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(sessionId, org.id, deviceId, ip, ua, expiresAt, userId, userRole, actorName).run();
  } catch (sessErr) {
    await env.DB.prepare(
      "INSERT INTO sessions (id, organization_id, device_id, ip_address, user_agent, expires_at) VALUES (?, ?, ?, ?, ?, ?)"
    ).bind(sessionId, org.id, deviceId, ip, ua, expiresAt).run();
  }

  await logAudit(env, org.id, { name: actorName, role: userRole }, "login", `تسجيل دخول (${cleanUser})`);

  const cookie = `maseer_session=${sessionId}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000`;
  const response = jsonResponse({
    success: true,
    token: sessionId,
    user: { id: userId, role: userRole, name: actorName },
    organization: {
      id: org.id,
      name: org.name,
      username: org.username,
      status: org.status,
      package_id: org.package_id,
      subscription_end: org.subscription_end
    }
  });
  response.headers.set("Set-Cookie", cookie);
  return response;
}

async function recordFailedAttempt(ip, userKey, attempt, env) {
  const count = (attempt ? Number(attempt.attempts_count) : 0) + 1;
  const lockedUntil = count >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null;
  try {
    await env.DB.prepare(`
      INSERT INTO login_attempts (ip_address, username, attempts_count, last_attempt, locked_until)
      VALUES (?, ?, ?, datetime('now'), ?)
      ON CONFLICT(ip_address, username) DO UPDATE SET
      attempts_count = ?, last_attempt = datetime('now'), locked_until = ?
    `).bind(ip, userKey, count, lockedUntil, count, lockedUntil).run();
  } catch (e) {}
}

async function handleLogout(request, env) {
  const session = await getSession(request, env);
  if (session) {
    await env.DB.prepare("DELETE FROM sessions WHERE id = ?").bind(session.id).run();
  }
  const response = jsonResponse({ success: true });
  response.headers.set("Set-Cookie", "maseer_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0");
  return response;
}

// ================= Org Profile, Sync & Licensing =================
async function handleGetMe(org, actor, env) {
  let pkgRows = [];
  try { pkgRows = (await env.DB.prepare("SELECT id, name_ar, max_students, price_label, description_ar FROM packages ORDER BY max_students ASC").all()).results || []; } catch (e) {}
  let pfRows = [];
  try { pfRows = (await env.DB.prepare("SELECT package_id, feature_key FROM package_features").all()).results || []; } catch (e) {}
  const featsByPkg = {};
  for (const row of pfRows) {
    if (!featsByPkg[row.package_id]) featsByPkg[row.package_id] = [];
    featsByPkg[row.package_id].push(row.feature_key);
  }
  const packages = pkgRows.map(p => ({
    id: p.id, name_ar: p.name_ar, max_students: Number(p.max_students) || 0,
    price_label: p.price_label || "", description_ar: p.description_ar || "",
    features: featsByPkg[p.id] || []
  }));
  const pkg = packages.find(p => String(p.id) === String(org.package_id)) || null;
  const studentsCount = (await env.DB.prepare("SELECT COUNT(*) as c FROM students WHERE organization_id = ?").bind(org.id).first().catch(() => null))?.c || 0;
  const pendingRegCount = (await env.DB.prepare("SELECT COUNT(*) as c FROM registration_requests WHERE organization_id = ? AND status = 'pending'").bind(org.id).first().catch(() => null))?.c || 0;
  const broadcast = await getActiveBroadcastForOrg(env, org);
  const releases = await getLatestReleases(env);

  const activeFeatures = {};
  for (const f of ALL_PACKAGE_FEATURES) {
    activeFeatures[f.key] = await checkFeatureEnabled(org.id, org.package_id, f.key, env).catch(() => true);
  }

  const rawTgTok = String(org.org_telegram_bot_token || "");
  return jsonResponse({
    success: true,
    currentUser: actor,
    broadcast,
    latestReleases: releases,
    pending_registrations_count: pendingRegCount,
    dataVersion: Number(org.data_version) || 1,
    organization: {
      id: org.id, name: org.name, admin_name: org.admin_name, username: org.username,
      status: org.status, logo_url: org.logo_url || "", package: pkg, packages,
      students_count: studentsCount, features: activeFeatures,
      subscription_start: org.subscription_start, subscription_end: org.subscription_end,
      debt_threshold: org.debt_threshold, receipt_terms: org.receipt_terms,
      receipt_format: org.receipt_format || "a4", timezone_offset: org.timezone_offset ?? 60,
      has_org_telegram: !!(rawTgTok && org.org_telegram_chat_id),
      org_telegram_chat_id: org.org_telegram_chat_id || "",
      org_telegram_token_hint: rawTgTok ? ("••••" + rawTgTok.slice(-6)) : ""
    }
  });
}

async function handleGetSyncVersion(org, env) {
  const pendingRegCount = (await env.DB.prepare(
    "SELECT COUNT(*) as c FROM registration_requests WHERE organization_id = ? AND status = 'pending'"
  ).bind(org.id).first().catch(() => null))?.c || 0;
  const broadcast = await getActiveBroadcastForOrg(env, org);
  const latestReleases = await getLatestReleases(env);
  return jsonResponse({
    success: true,
    dataVersion: Number(org.data_version) || 1,
    pendingRegCount,
    broadcast,
    latestReleases,
    orgStatus: org.status,
    subscriptionEnd: org.subscription_end
  });
}

async function handleRedeemActivationCode(request, org, actor, env) {
  const body = await request.json().catch(() => ({}));
  const rawCode = String(body.code || "").trim().toUpperCase();
  if (!rawCode) return jsonResponse({ success: false, error: "يرجى إدخال كود التفعيل" }, 400);

  const codeRow = await env.DB.prepare("SELECT * FROM activation_codes WHERE UPPER(code) = ? AND is_used = 0").bind(rawCode).first();
  if (!codeRow) return jsonResponse({ success: false, error: "كود التفعيل غير صالح أو تم استخدامه مسبقاً!" }, 404);

  const baseDate = (org.subscription_end && new Date(org.subscription_end).getTime() > Date.now()) ? new Date(org.subscription_end) : new Date();
  baseDate.setDate(baseDate.getDate() + (Number(codeRow.duration_days) || 30));
  const newEndIso = baseDate.toISOString();

  await env.DB.batch([
    env.DB.prepare("UPDATE organizations SET package_id = ?, subscription_end = ?, status = 'active', data_version = COALESCE(data_version,1)+1 WHERE id = ?").bind(codeRow.package_id, newEndIso, org.id),
    env.DB.prepare("UPDATE activation_codes SET is_used = 1, used_by_org_id = ?, used_at = datetime('now') WHERE code = ? AND is_used = 0").bind(String(org.id), codeRow.code)
  ]);

  const pkg = await env.DB.prepare("SELECT id, name_ar, max_students FROM packages WHERE id = ?").bind(codeRow.package_id).first();
  await logAudit(env, org.id, actor, "redeem_code", `تفعيل كود ${codeRow.code} (${codeRow.duration_days} يوم — ${codeRow.package_id})`);

  if (env.TELEGRAM_BOT_TOKEN && env.ADMIN_TELEGRAM_ID) {
    const msg = `🔑 *تم استخدام كود تفعيل!*\n\n🏢 المؤسسة: *${org.name}*\n🎟️ الكود: \`${codeRow.code}\`\n📦 الباقة: *${pkg ? pkg.name_ar : codeRow.package_id}*\n📅 ينتهي في: \`${newEndIso.slice(0, 10)}\``;
    try { await sendTelegramMessage(env.TELEGRAM_BOT_TOKEN, env.ADMIN_TELEGRAM_ID, msg); } catch (e) {}
  }

  return jsonResponse({ success: true, packageId: codeRow.package_id, packageName: pkg ? (pkg.name_ar || pkg.id) : codeRow.package_id, subscriptionEnd: newEndIso });
}

async function handlePlanUpgradeRequest(request, org, actor, env) {
  const body = await request.json().catch(() => ({}));
  const targetPackageId = String(body.targetPackageId || "").trim();
  const contactPhone = String(body.contactPhone || "").trim().slice(0, 40);
  const note = String(body.note || "").trim().slice(0, 300);
  if (!targetPackageId) return jsonResponse({ success: false, error: "يرجى اختيار الباقة المطلوبة" }, 400);

  const currentPkg = await env.DB.prepare("SELECT id, name_ar, max_students FROM packages WHERE id = ?").bind(org.package_id).first();
  const targetPkg = await env.DB.prepare("SELECT id, name_ar, max_students FROM packages WHERE id = ?").bind(targetPackageId).first();
  if (!targetPkg) return jsonResponse({ success: false, error: "الباقة المطلوبة غير موجودة" }, 404);

  const ins = await env.DB.prepare(`
    INSERT INTO upgrade_requests (organization_id, org_name, current_package_id, target_package_id, contact_phone, note, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 'pending', datetime('now'))
  `).bind(String(org.id), org.name, org.package_id, targetPackageId, contactPhone, note).run();
  const reqId = Number(ins.meta.last_row_id);

  const stuCount = (await env.DB.prepare("SELECT COUNT(*) as c FROM students WHERE organization_id = ?").bind(org.id).first())?.c || 0;
  const targetLabel = targetPkg.name_ar || targetPkg.id;
  const currentLabel = currentPkg ? (currentPkg.name_ar || currentPkg.id) : (org.package_id || "-");

  let telegramSent = false;
  if (env.TELEGRAM_BOT_TOKEN && env.ADMIN_TELEGRAM_ID) {
    const msg = `🚀 *طلب ترقية باقة جديد (#${reqId})*\n\n` +
      `🏢 المؤسسة: *${org.name}*\n🔑 اسم المستخدم: \`${org.username}\`\n` +
      `📦 الباقة الحالية: *${currentLabel}*\n⬆️ الباقة المطلوبة: *${targetLabel}* (${targetPkg.max_students} طالب)\n` +
      `👨‍🎓 عدد الطلاب الحالي: *${stuCount}*\n📞 هاتف التواصل: ${contactPhone || "غير محدد"}\n` +
      `📝 ملاحظة: ${note || "-"}\n🕐 التاريخ: ${new Date().toLocaleString("ar-DZ")}`;
    const keyboard = {
      inline_keyboard: [
        [{ text: `✅ موافقة وترقية فورية إلى ${targetLabel}`, callback_data: `upg_approve|${reqId}` }],
        [{ text: "❌ رفض الطلب", callback_data: `upg_reject|${reqId}` }, { text: "🏢 تفاصيل المؤسسة", callback_data: `org_view|${org.id}` }]
      ]
    };
    try { await sendTelegramMessage(env.TELEGRAM_BOT_TOKEN, env.ADMIN_TELEGRAM_ID, msg, keyboard); telegramSent = true; } catch (e) {}
  }

  await logAudit(env, org.id, actor, "plan_upgrade_request", `طلب ترقية من ${currentLabel} إلى ${targetLabel}`);
  return jsonResponse({ success: true, requestId: reqId, telegramSent });
}

// ================= Public Registration =================
async function handlePublicOrgInfo(url, env) {
  const orgUser = String(url.searchParams.get("org") || "").trim();
  if (!orgUser) return jsonResponse({ success: false, error: "معرّف المؤسسة مفقود" }, 400);
  const org = await env.DB.prepare("SELECT id, name, username, logo_url, status, subscription_end FROM organizations WHERE LOWER(username) = LOWER(?)").bind(orgUser).first();
  if (!org || isOrgExpiredOrBlocked(org)) return jsonResponse({ success: false, error: "المؤسسة غير متاحة للتسجيل حالياً" }, 404);
  const classes = (await env.DB.prepare("SELECT id, name, price, monthly_sessions FROM classes WHERE organization_id = ? ORDER BY id ASC").bind(org.id).all()).results || [];
  return jsonResponse({
    success: true,
    organization: { id: org.id, name: org.name, username: org.username, logo_url: org.logo_url || "" },
    classes: classes.map(c => ({ id: Number(c.id), name: c.name, price: Number(c.price) || 0, monthlySessions: Number(c.monthly_sessions) || 4 }))
  });
}

async function handlePublicRegister(request, env) {
  const ip = getClientIp(request);
  if (!(await checkRateLimit(env, `pub_reg:${ip}`, 8, 900))) {
    return jsonResponse({ success: false, error: "تم إرسال عدة طلبات متتالية. يرجى المحاولة بعد قليل." }, 429);
  }
  const body = await request.json().catch(() => ({}));
  if (body.website && String(body.website).trim() !== "") return jsonResponse({ success: true, id: 0 });

  const orgUsername = String(body.orgUsername || "").trim().slice(0, 80);
  const studentName = String(body.studentName || "").trim().slice(0, 120);
  const parentName = String(body.parentName || "").trim().slice(0, 120);
  const phone = String(body.phone || "").trim().slice(0, 30);
  const notes = String(body.notes || "").trim().slice(0, 400);
  const classIds = Array.isArray(body.classIds) ? body.classIds.map(Number).filter(n => !Number.isNaN(n)).slice(0, 20) : [];
  if (!orgUsername || !studentName || !parentName || !phone) return jsonResponse({ success: false, error: "يرجى ملء جميع الحقول المطلوبة" }, 400);

  const org = await env.DB.prepare("SELECT id, name, status, subscription_end FROM organizations WHERE LOWER(username) = LOWER(?)").bind(orgUsername).first();
  if (!org || isOrgExpiredOrBlocked(org)) return jsonResponse({ success: false, error: "المؤسسة غير متاحة للتسجيل حالياً" }, 404);

  const res = await env.DB.prepare(`
    INSERT INTO registration_requests (organization_id, student_name, parent_name, phone, class_ids, notes, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 'pending', datetime('now'))
  `).bind(org.id, studentName, parentName, phone, JSON.stringify(classIds), notes).run();
  await bumpOrgDataVersion(env, org.id);
  return jsonResponse({ success: true, id: Number(res.meta.last_row_id) });
}

async function handleGetRegistrations(orgId, env) {
  const rows = (await env.DB.prepare("SELECT * FROM registration_requests WHERE organization_id = ? AND status = 'pending' ORDER BY id DESC").bind(orgId).all()).results || [];
  const requests = rows.map(r => {
    let classIds = [];
    try { classIds = JSON.parse(r.class_ids || "[]"); } catch (e) {}
    return { id: Number(r.id), studentName: r.student_name, parentName: r.parent_name, phone: r.phone, classIds: Array.isArray(classIds) ? classIds.map(Number) : [], notes: r.notes || "", createdAt: r.created_at };
  });
  return jsonResponse({ success: true, requests });
}

async function handleApproveRegistration(regId, org, actor, env) {
  const reqRow = await env.DB.prepare("SELECT * FROM registration_requests WHERE id = ? AND organization_id = ? AND status = 'pending'").bind(Number(regId), org.id).first();
  if (!reqRow) return jsonResponse({ success: false, error: "الطلب غير موجود" }, 404);

  const currentCount = (await env.DB.prepare("SELECT COUNT(*) as c FROM students WHERE organization_id = ?").bind(org.id).first())?.c || 0;
  const pkg = await env.DB.prepare("SELECT max_students FROM packages WHERE id = ?").bind(org.package_id).first();
  const maxAllowed = pkg ? Number(pkg.max_students) : 50;
  if (currentCount >= maxAllowed) return jsonResponse({ success: false, error: `تم الوصول للحد الأقصى للطلاب في باقتك (${maxAllowed}).` }, 403);

  let classIds = [];
  try { classIds = JSON.parse(reqRow.class_ids || "[]"); } catch (e) {}
  classIds = Array.isArray(classIds) ? [...new Set(classIds.map(Number).filter(n => !Number.isNaN(n)))] : [];

  const publicToken = generateRandomHex(8).toUpperCase();
  const tempQr = `MASEER-ORG${org.id}-TMP${generateRandomHex(4)}`;
  const ins = await env.DB.prepare(`
    INSERT INTO students (organization_id, name, parent, phone, is_phone_na, is_fee_na, manual_fee, qr_code, public_token)
    VALUES (?, ?, ?, ?, 0, 0, NULL, ?, ?)
  `).bind(org.id, reqRow.student_name, reqRow.parent_name, reqRow.phone, tempQr, publicToken).run();
  const studentId = Number(ins.meta.last_row_id);
  const qrCode = makeStudentQrCode(org.id, studentId, publicToken);
  await env.DB.prepare("UPDATE students SET qr_code = ? WHERE id = ? AND organization_id = ?").bind(qrCode, studentId, org.id).run();

  const clsRows = (await env.DB.prepare("SELECT id, monthly_sessions FROM classes WHERE organization_id = ?").bind(org.id).all()).results || [];
  const msMap = {};
  for (const c of clsRows) msMap[Number(c.id)] = Number(c.monthly_sessions) || 4;
  const classSessions = {};
  for (const cid of classIds) {
    if (msMap[cid] !== undefined) {
      await env.DB.prepare("INSERT INTO student_classes (student_id, class_id, organization_id, sessions_remaining) VALUES (?, ?, ?, ?)").bind(studentId, cid, org.id, msMap[cid]).run();
      classSessions[cid] = msMap[cid];
    }
  }

  await env.DB.prepare("UPDATE registration_requests SET status = 'approved' WHERE id = ? AND organization_id = ?").bind(Number(regId), org.id).run();
  await bumpOrgDataVersion(env, org.id);
  await logAudit(env, org.id, actor, "approve_registration", `قبول طلب تسجيل: ${reqRow.student_name}`);

  return jsonResponse({
    success: true,
    student: {
      id: studentId, name: reqRow.student_name, parent: reqRow.parent_name, phone: reqRow.phone,
      isPhoneNA: false, isFeeNA: false, manualFee: null, classIds: Object.keys(classSessions).map(Number),
      classSessions, qr_code: qrCode, public_token: publicToken, created_at: new Date().toISOString()
    }
  });
}

async function handleRejectRegistration(regId, orgId, actor, env) {
  await env.DB.prepare("DELETE FROM registration_requests WHERE id = ? AND organization_id = ?").bind(Number(regId), orgId).run();
  await bumpOrgDataVersion(env, orgId);
  await logAudit(env, orgId, actor, "reject_registration", `رفض/حذف طلب تسجيل #${regId}`);
  return jsonResponse({ success: true });
}

// ================= Dashboard, Classes & Students =================
async function handleGetDashboard(orgId, actor, env) {
  const studentsCount = (await env.DB.prepare("SELECT COUNT(*) as c FROM students WHERE organization_id = ?").bind(orgId).first())?.c || 0;
  const staffCount = (await env.DB.prepare("SELECT COUNT(*) as c FROM staff WHERE organization_id = ?").bind(orgId).first())?.c || 0;
  const classesCount = (await env.DB.prepare("SELECT COUNT(*) as c FROM classes WHERE organization_id = ?").bind(orgId).first())?.c || 0;
  let totalIncome = 0, totalExpense = 0;
  if (actor && actor.role === "admin") {
    totalIncome = (await env.DB.prepare("SELECT SUM(amount) as s FROM transactions WHERE organization_id = ? AND type = 'income'").bind(orgId).first())?.s || 0;
    totalExpense = (await env.DB.prepare("SELECT SUM(amount) as s FROM transactions WHERE organization_id = ? AND type = 'expense'").bind(orgId).first())?.s || 0;
  }
  const recentStudents = (await env.DB.prepare("SELECT * FROM students WHERE organization_id = ? ORDER BY id DESC LIMIT 5").bind(orgId).all()).results || [];
  return jsonResponse({ success: true, stats: { studentsCount, staffCount, classesCount, totalIncome, totalExpense }, recentStudents });
}

async function handleGetClasses(orgId, actor, env) {
  let classes = (await env.DB.prepare("SELECT * FROM classes WHERE organization_id = ? ORDER BY id ASC").bind(orgId).all()).results || [];
  if (actor && actor.role === "teacher") {
    classes = classes.filter(c => actor.assignedClassIds.includes(Number(c.id)));
  }
  return jsonResponse({ success: true, classes: classes.map(c => ({ ...c, monthly_sessions: Number(c.monthly_sessions) || 4 })) });
}

async function handleSaveClass(request, orgId, actor, env) {
  const { id, name, price, monthlySessions } = await request.json().catch(() => ({}));
  const cleanName = String(name || "").trim();
  if (!cleanName) return jsonResponse({ success: false, error: "اسم الفصل مطلوب" }, 400);
  const numPrice = Math.max(0, Number(price) || 0);
  const numSessions = Math.max(1, parseInt(monthlySessions, 10) || 4);
  let classId = id ? Number(id) : null;

  if (classId) {
    await env.DB.prepare("UPDATE classes SET name = ?, price = ?, monthly_sessions = ? WHERE id = ? AND organization_id = ?").bind(cleanName, numPrice, numSessions, classId, orgId).run();
    await logAudit(env, orgId, actor, "update_class", `تعديل فصل: ${cleanName} (${numSessions} حصص)`);
  } else {
    const insertRes = await env.DB.prepare("INSERT INTO classes (organization_id, name, price, monthly_sessions) VALUES (?, ?, ?, ?)").bind(orgId, cleanName, numPrice, numSessions).run();
    classId = Number(insertRes.meta.last_row_id);
    await logAudit(env, orgId, actor, "create_class", `إضافة فصل: ${cleanName} (${numSessions} حصص)`);
  }
  await bumpOrgDataVersion(env, orgId);
  return jsonResponse({ success: true, class: { id: classId, name: cleanName, price: numPrice, monthly_sessions: numSessions } });
}

async function handleDeleteClass(classId, orgId, actor, env) {
  const cls = await env.DB.prepare("SELECT name FROM classes WHERE id = ? AND organization_id = ?").bind(classId, orgId).first();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM student_classes WHERE class_id = ? AND organization_id = ?").bind(classId, orgId),
    env.DB.prepare("DELETE FROM class_schedules WHERE class_id = ? AND organization_id = ?").bind(classId, orgId),
    env.DB.prepare("DELETE FROM classes WHERE id = ? AND organization_id = ?").bind(classId, orgId)
  ]);
  await bumpOrgDataVersion(env, orgId);
  await logAudit(env, orgId, actor, "delete_class", `حذف فصل: ${cls ? cls.name : classId}`);
  return jsonResponse({ success: true });
}

async function handleGetStudents(orgId, actor, env) {
  const students = (await env.DB.prepare("SELECT * FROM students WHERE organization_id = ? ORDER BY id DESC").bind(orgId).all()).results || [];
  const junctions = (await env.DB.prepare("SELECT student_id, class_id, sessions_remaining FROM student_classes WHERE organization_id = ?").bind(orgId).all()).results || [];
  const studentClassesMap = {};
  const studentSessionsMap = {};
  for (const j of junctions) {
    if (!studentClassesMap[j.student_id]) studentClassesMap[j.student_id] = [];
    studentClassesMap[j.student_id].push(Number(j.class_id));
    if (!studentSessionsMap[j.student_id]) studentSessionsMap[j.student_id] = {};
    studentSessionsMap[j.student_id][Number(j.class_id)] = (j.sessions_remaining !== null && j.sessions_remaining !== undefined) ? Number(j.sessions_remaining) : 4;
  }

  let result = students.map(s => ({
    ...s,
    qr_code: s.qr_code || makeStudentQrCode(orgId, s.id, s.public_token),
    public_token: s.public_token || "",
    classIds: studentClassesMap[s.id] || [],
    classSessions: studentSessionsMap[s.id] || {},
    isPhoneNA: !!s.is_phone_na,
    isFeeNA: !!s.is_fee_na,
    manualFee: s.manual_fee
  }));
  if (actor && actor.role === "teacher") {
    result = result.filter(s => s.classIds.some(cid => actor.assignedClassIds.includes(cid)));
  }
  return jsonResponse({ success: true, students: result });
}

async function handleSaveStudent(request, org, actor, env) {
  const body = await request.json().catch(() => ({}));
  const { id, name, parent, phone, isPhoneNA, isFeeNA, manualFee, classIds } = body;
  const cleanName = String(name || "").trim();
  if (!cleanName) return jsonResponse({ success: false, error: "اسم الطالب مطلوب" }, 400);

  if (!id) {
    const currentCount = (await env.DB.prepare("SELECT COUNT(*) as c FROM students WHERE organization_id = ?").bind(org.id).first())?.c || 0;
    const pkg = await env.DB.prepare("SELECT max_students FROM packages WHERE id = ?").bind(org.package_id).first();
    const maxAllowed = pkg ? Number(pkg.max_students) : 50;
    if (currentCount >= maxAllowed) {
      return jsonResponse({ success: false, error: `تم الوصول إلى الحد الأقصى للطلاب المسموح به في باقتك (${maxAllowed} طالب). يرجى الترقية لإضافة المزيد.` }, 403);
    }
  }

  let studentId = id ? Number(id) : null;
  let qrCode = "";
  let publicToken = "";

  if (studentId) {
    const existing = await env.DB.prepare("SELECT qr_code, public_token FROM students WHERE id = ? AND organization_id = ?").bind(studentId, org.id).first();
    if (!existing) return jsonResponse({ success: false, error: "الطالب غير موجود" }, 404);
    publicToken = existing.public_token || generateRandomHex(8).toUpperCase();
    qrCode = existing.qr_code || makeStudentQrCode(org.id, studentId, publicToken);
    await env.DB.prepare(`
      UPDATE students SET name = ?, parent = ?, phone = ?, is_phone_na = ?, is_fee_na = ?, manual_fee = ?, qr_code = ?, public_token = ?
      WHERE id = ? AND organization_id = ?
    `).bind(cleanName, String(parent || "").trim(), String(phone || "").trim(), isPhoneNA ? 1 : 0, isFeeNA ? 1 : 0, manualFee !== undefined ? manualFee : null, qrCode, publicToken, studentId, org.id).run();
    await logAudit(env, org.id, actor, "update_student", `تعديل بيانات طالب: ${cleanName}`);
  } else {
    publicToken = generateRandomHex(8).toUpperCase();
    const tempQr = `MASEER-ORG${org.id}-TMP${generateRandomHex(4)}`;
    const insertRes = await env.DB.prepare(`
      INSERT INTO students (organization_id, name, parent, phone, is_phone_na, is_fee_na, manual_fee, qr_code, public_token)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(org.id, cleanName, String(parent || "").trim(), String(phone || "").trim(), isPhoneNA ? 1 : 0, isFeeNA ? 1 : 0, manualFee !== undefined ? manualFee : null, tempQr, publicToken).run();
    studentId = Number(insertRes.meta.last_row_id);
    qrCode = makeStudentQrCode(org.id, studentId, publicToken);
    await env.DB.prepare("UPDATE students SET qr_code = ? WHERE id = ? AND organization_id = ?").bind(qrCode, studentId, org.id).run();
    await logAudit(env, org.id, actor, "create_student", `إضافة طالب جديد: ${cleanName}`);
  }

  const existingSC = (await env.DB.prepare("SELECT class_id, sessions_remaining FROM student_classes WHERE student_id = ? AND organization_id = ?").bind(studentId, org.id).all()).results || [];
  const existingSessionsMap = {};
  for (const row of existingSC) existingSessionsMap[Number(row.class_id)] = (row.sessions_remaining !== null && row.sessions_remaining !== undefined) ? Number(row.sessions_remaining) : 4;

  const allClasses = (await env.DB.prepare("SELECT id, monthly_sessions FROM classes WHERE organization_id = ?").bind(org.id).all()).results || [];
  const defaultSessionsByClass = {};
  for (const c of allClasses) defaultSessionsByClass[Number(c.id)] = Number(c.monthly_sessions) || 4;

  const normalizedClassIds = Array.isArray(classIds)
    ? [...new Set(classIds.map(Number).filter(n => !Number.isNaN(n) && Object.prototype.hasOwnProperty.call(defaultSessionsByClass, n)))]
    : [];

  await env.DB.prepare("DELETE FROM student_classes WHERE student_id = ? AND organization_id = ?").bind(studentId, org.id).run();
  const updatedClassSessions = {};
  for (const cid of normalizedClassIds) {
    const rem = Object.prototype.hasOwnProperty.call(existingSessionsMap, cid) ? existingSessionsMap[cid] : (defaultSessionsByClass[cid] || 4);
    await env.DB.prepare("INSERT INTO student_classes (student_id, class_id, organization_id, sessions_remaining) VALUES (?, ?, ?, ?)").bind(studentId, cid, org.id, rem).run();
    updatedClassSessions[cid] = rem;
  }

  await bumpOrgDataVersion(env, org.id);
  return jsonResponse({
    success: true, id: studentId, qrCode,
    student: {
      id: studentId, name: cleanName, parent: String(parent || "").trim(), phone: String(phone || "").trim(),
      isPhoneNA: !!isPhoneNA, isFeeNA: !!isFeeNA, manualFee: (manualFee !== undefined && manualFee !== null) ? Number(manualFee) : null,
      classIds: normalizedClassIds, classSessions: updatedClassSessions, qr_code: qrCode, public_token: publicToken,
      created_at: new Date().toISOString()
    }
  });
}

async function handleBulkImportStudents(request, org, actor, env) {
  const body = await request.json().catch(() => ({}));
  const rows = Array.isArray(body.rows) ? body.rows : [];
  if (rows.length === 0) return jsonResponse({ success: false, error: "لا توجد صفوف للاستيراد" }, 400);

  const currentCount = (await env.DB.prepare("SELECT COUNT(*) as c FROM students WHERE organization_id = ?").bind(org.id).first())?.c || 0;
  const pkg = await env.DB.prepare("SELECT max_students FROM packages WHERE id = ?").bind(org.package_id).first();
  const maxAllowed = pkg ? Number(pkg.max_students) : 50;
  const available = Math.max(0, maxAllowed - currentCount);
  if (available === 0) return jsonResponse({ success: false, error: `تم الوصول للحد الأقصى للطلاب في باقتك (${maxAllowed}).` }, 403);

  const classes = (await env.DB.prepare("SELECT id, name, monthly_sessions FROM classes WHERE organization_id = ?").bind(org.id).all()).results || [];
  const classByName = {};
  for (const c of classes) classByName[String(c.name || "").trim().toLowerCase()] = c;

  let importedCount = 0, skippedCount = 0;
  for (const r of rows) {
    const name = String(r.name || "").trim().slice(0, 120);
    if (!name || importedCount >= available) { skippedCount++; continue; }
    const parent = String(r.parent || "").trim().slice(0, 120);
    const phone = String(r.phone || "").trim().slice(0, 30);
    const manualFee = (r.manualFee !== undefined && r.manualFee !== null && r.manualFee !== "") ? Number(r.manualFee) : null;
    const publicToken = generateRandomHex(8).toUpperCase();
    const tempQr = `MASEER-ORG${org.id}-TMP${generateRandomHex(4)}`;

    const ins = await env.DB.prepare(`
      INSERT INTO students (organization_id, name, parent, phone, is_phone_na, is_fee_na, manual_fee, qr_code, public_token)
      VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?)
    `).bind(org.id, name, parent, phone, phone ? 0 : 1, (manualFee !== null && !Number.isNaN(manualFee)) ? manualFee : null, tempQr, publicToken).run();
    const stuId = Number(ins.meta.last_row_id);
    const qrCode = makeStudentQrCode(org.id, stuId, publicToken);
    await env.DB.prepare("UPDATE students SET qr_code = ? WHERE id = ? AND organization_id = ?").bind(qrCode, stuId, org.id).run();

    const rawClassNames = Array.isArray(r.classNames) ? r.classNames : String(r.classNames || "").split(/[,،;|/]/).map(s => s.trim()).filter(Boolean);
    const matchedIds = new Set();
    for (const cn of rawClassNames) {
      const found = classByName[String(cn).trim().toLowerCase()];
      if (found && !matchedIds.has(Number(found.id))) {
        matchedIds.add(Number(found.id));
        await env.DB.prepare("INSERT INTO student_classes (student_id, class_id, organization_id, sessions_remaining) VALUES (?, ?, ?, ?)").bind(stuId, found.id, org.id, Number(found.monthly_sessions) || 4).run();
      }
    }
    importedCount++;
  }

  await bumpOrgDataVersion(env, org.id);
  await logAudit(env, org.id, actor, "bulk_import_students", `استيراد ${importedCount} طالب من Excel (تم تخطي ${skippedCount})`);
  return jsonResponse({ success: true, importedCount, skippedCount });
}

async function handleDeleteStudent(studentId, org, actor, env) {
  const orgId = org.id;
  const student = await env.DB.prepare("SELECT * FROM students WHERE id = ? AND organization_id = ?").bind(studentId, orgId).first();
  if (!student) return jsonResponse({ success: false, error: "الطالب غير موجود" }, 404);
  const fin = await computeStudentFinancials(student, orgId, env);
  const classNamesStr = fin.classes.map(c => c.name).join("، ");
  const debt = fin.remainingDebt;

  if (debt > 0) {
    await env.DB.prepare(`
      INSERT INTO deleted_debts (organization_id, student_original_id, name, class_names, parent, phone, fee, paid, debt, deleted_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(orgId, studentId, student.name, classNamesStr, student.parent || "", student.phone || "", fin.totalFee, fin.totalPaid, debt, getOrgTodayDate(org)).run();
  }
  await env.DB.batch([
    env.DB.prepare("DELETE FROM student_classes WHERE student_id = ? AND organization_id = ?").bind(studentId, orgId),
    env.DB.prepare("DELETE FROM student_grades WHERE student_id = ? AND organization_id = ?").bind(studentId, orgId),
    env.DB.prepare("DELETE FROM students WHERE id = ? AND organization_id = ?").bind(studentId, orgId)
  ]);
  await bumpOrgDataVersion(env, orgId);
  await logAudit(env, orgId, actor, "delete_student", `حذف طالب: ${student.name}${debt > 0 ? ` (دين: ${debt})` : ""}`);
  return jsonResponse({ success: true, movedToDebtArchive: debt > 0, debtAmount: debt });
}

async function handleStartNewMonth(request, org, actor, env) {
  const orgId = org.id;
  const body = await request.json().catch(() => ({}));
  const classId = body.classId ? Number(body.classId) : null;
  const monthLabel = String(body.monthLabel || getOrgTodayDate(org).slice(0, 7)).trim();
  await env.DB.prepare("INSERT INTO billing_cycles (organization_id, class_id, month_label, actor_name, created_at) VALUES (?, ?, ?, ?, datetime('now'))")
    .bind(orgId, classId, monthLabel, actor ? actor.name : "Admin").run();
  const updateRes = classId
    ? await env.DB.prepare("UPDATE student_classes SET sessions_remaining = COALESCE(sessions_remaining, 0) + COALESCE((SELECT monthly_sessions FROM classes WHERE classes.id = student_classes.class_id), 4) WHERE organization_id = ? AND class_id = ?").bind(orgId, classId).run()
    : await env.DB.prepare("UPDATE student_classes SET sessions_remaining = COALESCE(sessions_remaining, 0) + COALESCE((SELECT monthly_sessions FROM classes WHERE classes.id = student_classes.class_id), 4) WHERE organization_id = ?").bind(orgId).run();
  await bumpOrgDataVersion(env, orgId);
  const updatedRows = updateRes?.meta?.changes || 0;
  await logAudit(env, orgId, actor, "billing_new_month", `بداية شهر جديد (${monthLabel}) مع ترحيل الحصص (${updatedRows} تسجيل)`);
  return jsonResponse({ success: true, monthLabel, updatedRows });
}

async function handleRenewStudentSessions(request, studentId, orgId, actor, env) {
  const body = await request.json().catch(() => ({}));
  const sid = Number(studentId);
  const classId = body.classId ? Number(body.classId) : null;
  const customAdd = body.sessionsToAdd ? Math.max(1, parseInt(body.sessionsToAdd, 10)) : null;

  if (classId) {
    if (customAdd !== null) await env.DB.prepare("UPDATE student_classes SET sessions_remaining = COALESCE(sessions_remaining, 0) + ? WHERE organization_id = ? AND student_id = ? AND class_id = ?").bind(customAdd, orgId, sid, classId).run();
    else await env.DB.prepare("UPDATE student_classes SET sessions_remaining = COALESCE(sessions_remaining, 0) + COALESCE((SELECT monthly_sessions FROM classes WHERE classes.id = student_classes.class_id), 4) WHERE organization_id = ? AND student_id = ? AND class_id = ?").bind(orgId, sid, classId).run();
  } else {
    if (customAdd !== null) await env.DB.prepare("UPDATE student_classes SET sessions_remaining = COALESCE(sessions_remaining, 0) + ? WHERE organization_id = ? AND student_id = ?").bind(customAdd, orgId, sid).run();
    else await env.DB.prepare("UPDATE student_classes SET sessions_remaining = COALESCE(sessions_remaining, 0) + COALESCE((SELECT monthly_sessions FROM classes WHERE classes.id = student_classes.class_id), 4) WHERE organization_id = ? AND student_id = ?").bind(orgId, sid).run();
  }

  const rows = (await env.DB.prepare("SELECT class_id, sessions_remaining FROM student_classes WHERE organization_id = ? AND student_id = ?").bind(orgId, sid).all()).results || [];
  const classSessions = {};
  for (const r of rows) classSessions[Number(r.class_id)] = Number(r.sessions_remaining ?? 0);
  await bumpOrgDataVersion(env, orgId);
  await logAudit(env, orgId, actor, "renew_sessions", `تجديد حصص الطالب #${sid}${classId ? ` (فصل #${classId})` : ""}`);
  return jsonResponse({ success: true, classSessions });
}

async function handleQuickRenewAndPay(request, studentId, org, actor, env) {
  const orgId = org.id;
  const sid = Number(studentId);
  const body = await request.json().catch(() => ({}));
  const classId = body.classId ? Number(body.classId) : null;
  const amount = Math.max(0, Number(body.amount) || 0);
  const sessionsToAdd = body.sessionsToAdd ? Math.max(1, parseInt(body.sessionsToAdd, 10)) : null;
  const notes = String(body.notes || "").trim();

  const stu = await env.DB.prepare("SELECT name FROM students WHERE id = ? AND organization_id = ?").bind(sid, orgId).first();
  if (!stu) return jsonResponse({ success: false, error: "الطالب غير موجود" }, 404);

  let transaction = null;
  if (amount > 0) {
    const transDate = getOrgTodayDate(org);
    const finalNotes = notes || `تجديد اشتراك: ${stu.name}`;
    const ins = await env.DB.prepare("INSERT INTO transactions (organization_id, date, type, student_id, class_id, category, amount, notes) VALUES (?, ?, 'income', ?, ?, 'tuition', ?, ?)")
      .bind(orgId, transDate, sid, classId, amount, finalNotes).run();
    transaction = { id: Number(ins.meta.last_row_id), date: transDate, type: "income", student_id: sid, class_id: classId, category: "tuition", amount, notes: finalNotes };
  }
  if (classId) {
    if (sessionsToAdd !== null) await env.DB.prepare("UPDATE student_classes SET sessions_remaining = COALESCE(sessions_remaining, 0) + ? WHERE organization_id = ? AND student_id = ? AND class_id = ?").bind(sessionsToAdd, orgId, sid, classId).run();
    else await env.DB.prepare("UPDATE student_classes SET sessions_remaining = COALESCE(sessions_remaining, 0) + COALESCE((SELECT monthly_sessions FROM classes WHERE classes.id = student_classes.class_id), 4) WHERE organization_id = ? AND student_id = ? AND class_id = ?").bind(orgId, sid, classId).run();
  }
  const rows = (await env.DB.prepare("SELECT class_id, sessions_remaining FROM student_classes WHERE organization_id = ? AND student_id = ?").bind(orgId, sid).all()).results || [];
  const classSessions = {};
  for (const r of rows) classSessions[Number(r.class_id)] = Number(r.sessions_remaining ?? 0);
  await bumpOrgDataVersion(env, orgId);
  await logAudit(env, orgId, actor, "quick_renew_pay", `تجديد ودفع سريع للطالب ${stu.name} (${amount})`);
  return jsonResponse({ success: true, transaction, classSessions });
}

// ================= Staff & Pro-Rated Payroll =================
async function handleGetStaff(orgId, env) {
  const staff = (await env.DB.prepare("SELECT * FROM staff WHERE organization_id = ? ORDER BY id DESC").bind(orgId).all()).results || [];
  return jsonResponse({
    success: true,
    staff: staff.map(s => ({
      ...s, isPhoneNA: !!s.is_phone_na, isSalaryNA: !!s.is_salary_na,
      payMode: s.pay_mode || "fixed", payRate: Number(s.pay_rate) || 0,
      assignedClassId: s.assigned_class_id ? Number(s.assigned_class_id) : null
    }))
  });
}

async function handleSaveStaff(request, orgId, actor, env) {
  const { id, name, role, phone, isPhoneNA, salary, isSalaryNA, payMode, payRate, assignedClassId } = await request.json().catch(() => ({}));
  const cleanName = String(name || "").trim();
  if (!cleanName) return jsonResponse({ success: false, error: "اسم الموظف مطلوب" }, 400);
  const numSalary = Math.max(0, Number(salary) || 0);
  const mode = ["fixed", "percent", "per_session"].includes(payMode) ? payMode : "fixed";
  const rate = Math.max(0, Number(payRate) || 0);
  const clsId = assignedClassId ? Number(assignedClassId) : null;
  let staffId = id ? Number(id) : null;

  if (staffId) {
    await env.DB.prepare("UPDATE staff SET name=?, role=?, phone=?, is_phone_na=?, salary=?, is_salary_na=?, pay_mode=?, pay_rate=?, assigned_class_id=? WHERE id=? AND organization_id=?")
      .bind(cleanName, String(role || "").trim(), String(phone || "").trim(), isPhoneNA ? 1 : 0, numSalary, isSalaryNA ? 1 : 0, mode, rate, clsId, staffId, orgId).run();
    await logAudit(env, orgId, actor, "update_staff", `تعديل موظف: ${cleanName}`);
  } else {
    const ins = await env.DB.prepare("INSERT INTO staff (organization_id, name, role, phone, is_phone_na, salary, is_salary_na, pay_mode, pay_rate, assigned_class_id) VALUES (?,?,?,?,?,?,?,?,?,?)")
      .bind(orgId, cleanName, String(role || "").trim(), String(phone || "").trim(), isPhoneNA ? 1 : 0, numSalary, isSalaryNA ? 1 : 0, mode, rate, clsId).run();
    staffId = Number(ins.meta.last_row_id);
    await logAudit(env, orgId, actor, "create_staff", `إضافة موظف: ${cleanName}`);
  }
  await bumpOrgDataVersion(env, orgId);
  return jsonResponse({ success: true, staff: { id: staffId, name: cleanName, role: String(role || "").trim(), phone: String(phone || "").trim(), isPhoneNA: !!isPhoneNA, salary: numSalary, isSalaryNA: !!isSalaryNA, payMode: mode, payRate: rate, assignedClassId: clsId } });
}

async function handleDeleteStaff(staffId, orgId, actor, env) {
  const st = await env.DB.prepare("SELECT name FROM staff WHERE id = ? AND organization_id = ?").bind(staffId, orgId).first();
  await env.DB.prepare("DELETE FROM staff WHERE id = ? AND organization_id = ?").bind(staffId, orgId).run();
  await bumpOrgDataVersion(env, orgId);
  await logAudit(env, orgId, actor, "delete_staff", `حذف موظف: ${st ? st.name : staffId}`);
  return jsonResponse({ success: true });
}

async function handleGetPayrollSummary(url, org, env) {
  const orgId = org.id;
  const month = String(url.searchParams.get("month") || getOrgTodayDate(org).slice(0, 7)).slice(0, 7);
  const staffRows = (await env.DB.prepare("SELECT * FROM staff WHERE organization_id = ? ORDER BY id ASC").bind(orgId).all()).results || [];
  const classes = (await env.DB.prepare("SELECT id, name, price FROM classes WHERE organization_id = ?").bind(orgId).all()).results || [];
  const clsMap = {};
  for (const c of classes) clsMap[Number(c.id)] = { name: c.name, price: Number(c.price) || 0 };

  const monthIncome = (await env.DB.prepare("SELECT student_id, class_id, amount FROM transactions WHERE organization_id = ? AND type = 'income' AND date LIKE ?").bind(orgId, `${month}%`).all()).results || [];
  const scRows = (await env.DB.prepare("SELECT student_id, class_id FROM student_classes WHERE organization_id = ?").bind(orgId).all()).results || [];
  const stuClasses = {};
  for (const sc of scRows) {
    if (!stuClasses[sc.student_id]) stuClasses[sc.student_id] = [];
    stuClasses[sc.student_id].push(Number(sc.class_id));
  }

  const revenueByClass = {};
  for (const tx of monthIncome) {
    const amt = Number(tx.amount) || 0;
    if (amt <= 0) continue;
    if (tx.class_id) {
      const cid = Number(tx.class_id);
      revenueByClass[cid] = (revenueByClass[cid] || 0) + amt;
    } else if (tx.student_id && stuClasses[tx.student_id] && stuClasses[tx.student_id].length > 0) {
      const cids = stuClasses[tx.student_id];
      const totalPrice = cids.reduce((s, id) => s + (clsMap[id]?.price || 0), 0);
      for (const cid of cids) {
        const share = totalPrice > 0 ? (clsMap[cid]?.price || 0) / totalPrice : (1 / cids.length);
        revenueByClass[cid] = (revenueByClass[cid] || 0) + amt * share;
      }
    }
  }

  const summary = [];
  for (const st of staffRows) {
    const mode = st.pay_mode || "fixed";
    const rate = Number(st.pay_rate) || 0;
    const cid = st.assigned_class_id ? Number(st.assigned_class_id) : null;
    let calculatedAmount = Number(st.salary) || 0;
    let basisText = "راتب شهري ثابت";

    if (mode === "percent" && cid) {
      const classIncome = Math.round(revenueByClass[cid] || 0);
      calculatedAmount = Math.round((classIncome * rate) / 100);
      basisText = `${rate}% من مداخيل ${clsMap[cid]?.name || ""} (${classIncome})`;
    } else if (mode === "per_session" && cid) {
      const sessRow = await env.DB.prepare("SELECT COUNT(DISTINCT date) as cnt FROM attendance WHERE organization_id = ? AND class_id = ? AND date LIKE ? AND status IN ('present', 'late')").bind(orgId, cid, `${month}%`).first();
      const sessionsCount = Number(sessRow?.cnt) || 0;
      calculatedAmount = Math.round(sessionsCount * rate);
      basisText = `${sessionsCount} حصة × ${rate} (${clsMap[cid]?.name || ""})`;
    }

    summary.push({ staffId: Number(st.id), name: st.name, role: st.role || "", payMode: mode, payRate: rate, assignedClassId: cid, className: cid ? (clsMap[cid]?.name || "") : "", calculatedAmount, basisText });
  }
  return jsonResponse({ success: true, month, summary });
}

async function handlePayTeacherPayroll(request, org, actor, env) {
  const orgId = org.id;
  const body = await request.json().catch(() => ({}));
  const staffName = String(body.staffName || "").trim();
  const amount = Number(body.amount) || 0;
  const month = String(body.month || getOrgTodayDate(org).slice(0, 7));
  const notes = String(body.notes || `صرف مستحقات الأستاذ ${staffName} — شهر ${month}`).trim();
  if (amount <= 0) return jsonResponse({ success: false, error: "المبلغ يجب أن يكون أكبر من 0" }, 400);

  const transDate = getOrgTodayDate(org);
  const ins = await env.DB.prepare("INSERT INTO transactions (organization_id, date, type, student_id, class_id, category, amount, notes) VALUES (?, ?, 'expense', NULL, NULL, 'payroll', ?, ?)")
    .bind(orgId, transDate, amount, notes).run();
  await bumpOrgDataVersion(env, orgId);
  await logAudit(env, orgId, actor, "pay_payroll", `صرف راتب/مستحقات: ${staffName} (${amount})`);
  return jsonResponse({ success: true, transaction: { id: Number(ins.meta.last_row_id), date: transDate, type: "expense", student_id: null, class_id: null, category: "payroll", amount, notes } });
}

// ================= Attendance, Per-Org Telegram Alerts & Smart QR =================
async function handleGetAttendance(url, orgId, actor, env) {
  const date = url.searchParams.get("date");
  const classId = url.searchParams.get("classId");
  let query = "SELECT * FROM attendance WHERE organization_id = ?";
  const params = [orgId];
  if (date) { query += " AND date = ?"; params.push(date); }
  if (classId) { query += " AND class_id = ?"; params.push(Number(classId)); }
  let records = (await env.DB.prepare(query).bind(...params).all()).results || [];
  if (actor && actor.role === "teacher") {
    records = records.filter(r => actor.assignedClassIds.includes(Number(r.class_id)));
  }
  return jsonResponse({ success: true, records });
}

async function handleSaveAttendance(request, org, actor, env) {
  const orgId = org.id;
  const { date, classId, records } = await request.json().catch(() => ({}));
  if (!date || !classId || !records || typeof records !== "object") {
    return jsonResponse({ success: false, error: "بيانات الحضور غير مكتملة" }, 400);
  }
  const cid = Number(classId);
  const ownedClass = await env.DB.prepare("SELECT id FROM classes WHERE id = ? AND organization_id = ?").bind(cid, orgId).first();
  if (!ownedClass) return jsonResponse({ success: false, error: "الفصل غير موجود" }, 404);
  if (!isTeacherAllowedClass(actor, cid)) return forbiddenResponse("ليست لديك صلاحية لتعديل حضور هذا الفصل");

  const existingRows = (await env.DB.prepare(
    "SELECT student_id, status FROM attendance WHERE organization_id = ? AND date = ? AND class_id = ?"
  ).bind(orgId, date, cid).all()).results || [];
  const prevStatusMap = {};
  for (const r of existingRows) prevStatusMap[String(r.student_id)] = r.status;

  for (const [studentId, status] of Object.entries(records)) {
    if (!["present", "absent", "late"].includes(status)) continue;
    const sid = Number(studentId);
    const prev = prevStatusMap[String(sid)] || null;
    const wasCounted = prev === "present" || prev === "late";
    const willCount = status === "present" || status === "late";

    await env.DB.prepare(`
      INSERT INTO attendance (organization_id, date, class_id, student_id, status)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(organization_id, date, class_id, student_id) DO UPDATE SET
      status = excluded.status, recorded_at = datetime('now')
    `).bind(orgId, date, cid, sid, status).run();

    if (!wasCounted && willCount) {
      await env.DB.prepare("UPDATE student_classes SET sessions_remaining = COALESCE(sessions_remaining, 4) - 1 WHERE organization_id = ? AND student_id = ? AND class_id = ?").bind(orgId, sid, cid).run();
    } else if (wasCounted && !willCount) {
      await env.DB.prepare("UPDATE student_classes SET sessions_remaining = COALESCE(sessions_remaining, 0) + 1 WHERE organization_id = ? AND student_id = ? AND class_id = ?").bind(orgId, sid, cid).run();
    }
  }

  const scRows = (await env.DB.prepare("SELECT student_id, sessions_remaining FROM student_classes WHERE organization_id = ? AND class_id = ?").bind(orgId, cid).all()).results || [];
  const sessionsByStudent = {};
  for (const r of scRows) sessionsByStudent[Number(r.student_id)] = Number(r.sessions_remaining ?? 0);

  await bumpOrgDataVersion(env, orgId);
  await logAudit(env, orgId, actor, "save_attendance", `حفظ حضور فصل #${cid} بتاريخ ${date} (${Object.keys(records).length} طالب)`);
  return jsonResponse({ success: true, sessionsByStudent });
}

// FIXED: Sends absence summary STRICTLY to the organization's own Telegram bot (NEVER developer's bot!)
async function handleNotifyAbsencesTelegram(request, org, actor, env) {
  const { date, classId } = await request.json().catch(() => ({}));
  const targetDate = date || getOrgTodayDate(org);
  const cid = classId ? Number(classId) : null;

  let query = `
    SELECT a.student_id, a.class_id, s.name, s.parent, s.phone, c.name as class_name
    FROM attendance a
    JOIN students s ON s.id = a.student_id
    LEFT JOIN classes c ON c.id = a.class_id
    WHERE a.organization_id = ? AND a.date = ? AND a.status = 'absent'
  `;
  const params = [org.id, targetDate];
  if (cid) { query += " AND a.class_id = ?"; params.push(cid); }
  const absents = (await env.DB.prepare(query).bind(...params).all()).results || [];

  const orgBotToken = String(org.org_telegram_bot_token || "").trim();
  const orgChatId = String(org.org_telegram_chat_id || "").trim();
  if (!orgBotToken || !orgChatId) {
    return jsonResponse({
      success: true,
      count: absents.length,
      telegramSent: false,
      message: "يرجى ربط بوت تيليجرام الخاص بمؤسستك من الإعدادات أولاً لإرسال ملخصات الغياب."
    });
  }

  let telegramSent = false;
  if (absents.length > 0) {
    const lines = absents.map((a, i) => `${i + 1}. *${a.name}* (${a.class_name || "-"}) — ولي الأمر: ${a.parent || "-"} | ${a.phone || "-"}`).join("\n");
    const msg = `📋 *ملخص الغائبين — ${org.name}*\n📅 التاريخ: \`${targetDate}\`\n👥 العدد: *${absents.length}*\n\n${lines}`;
    const ok = await sendTelegramMessage(orgBotToken, orgChatId, msg);
    telegramSent = ok;
  }

  await logAudit(env, org.id, actor, "notify_absences", `ملخص غياب ${targetDate}: ${absents.length} غائبين`);
  return jsonResponse({ success: true, count: absents.length, telegramSent });
}

async function resolveStudentByQrOrLegacy(rawCode, orgId, env) {
  let student = await env.DB.prepare("SELECT * FROM students WHERE LOWER(qr_code) = LOWER(?) AND organization_id = ?").bind(rawCode, orgId).first();
  if (student) return student;

  // Support token suffix format MASEER-ORG<id>-STU<id>-<token>
  const tokenMatch = rawCode.match(/STU-?(\d+)(?:-([A-Za-z0-9]+))?$/i);
  if (tokenMatch) {
    const parsedId = Number(tokenMatch[1]);
    student = await env.DB.prepare("SELECT * FROM students WHERE id = ? AND organization_id = ?").bind(parsedId, orgId).first();
  }
  return student || null;
}

async function performQRScanCore(org, { qrCode, classId, date, status, confirmClassId }, env, actor = null, isPublicBridge = false) {
  const isEnabled = await checkFeatureEnabled(org.id, org.package_id, "qr_attendance", env);
  if (!isEnabled) {
    return { httpStatus: 403, payload: { success: false, error: "ميزة التحضير بالباركود والـ QR غير مفعلة في باقة المؤسسة." } };
  }

  const rawCode = String(qrCode || "").trim();
  const requestedClassId = classId ? Number(classId) : null;
  const confirmedClassId = confirmClassId ? Number(confirmClassId) : null;
  const targetDate = date || getOrgTodayDate(org);
  const scanStatus = ["present", "late"].includes(status) ? status : "present";
  if (!rawCode) return { httpStatus: 400, payload: { success: false, error: "رمز QR مفقود" } };

  const student = await resolveStudentByQrOrLegacy(rawCode, org.id, env);
  if (!student) return { httpStatus: 404, payload: { success: false, error: "رمز الطالب غير مسجل في هذه المؤسسة!" } };

  const fin = await computeStudentFinancials(student, org.id, env);
  const enrolledClasses = fin.classes.map(c => ({
    id: Number(c.id), name: c.name, monthlySessions: Number(c.monthly_sessions) || 4,
    sessionsRemaining: (c.sessions_remaining !== null && c.sessions_remaining !== undefined) ? Number(c.sessions_remaining) : 4
  }));
  const enrolledClassIds = enrolledClasses.map(c => c.id);
  const sessionsByClass = {};
  for (const c of enrolledClasses) sessionsByClass[c.id] = c.sessionsRemaining;

  const targetHint = confirmedClassId || requestedClassId;
  if (actor && actor.role === "teacher" && targetHint && !isTeacherAllowedClass(actor, targetHint)) {
    return { httpStatus: 403, payload: { success: false, error: "ليست لديك صلاحية لتحضير هذا الفصل" } };
  }

  const todayRows = (await env.DB.prepare(`
    SELECT a.class_id, a.status, a.recorded_at, c.name as class_name
    FROM attendance a LEFT JOIN classes c ON c.id = a.class_id
    WHERE a.organization_id = ? AND a.date = ? AND a.student_id = ?
  `).bind(org.id, targetDate, student.id).all()).results || [];

  // Only treat present/late rows as "already attended" (absent can be upgraded to present/late!)
  const presentTodayRows = todayRows.filter(r => r.status === "present" || r.status === "late");
  const attendedClassIdsToday = presentTodayRows.map(r => Number(r.class_id));
  const alreadyAttendedClasses = presentTodayRows.map(r => ({ id: Number(r.class_id), name: r.class_name || `#${r.class_id}`, status: r.status }));
  const remainingClassesToday = enrolledClasses.filter(c => !attendedClassIdsToday.includes(c.id));

  const financialPayload = isPublicBridge
    ? { hasDebt: fin.remainingDebt > 0 }
    : { totalFee: fin.totalFee, totalPaid: fin.totalPaid, remainingDebt: fin.remainingDebt };

  const safeStudent = isPublicBridge
    ? { id: student.id, name: student.name, classIds: enrolledClassIds, classNames: fin.classes.map(c => c.name), classSessions: sessionsByClass }
    : { ...student, classIds: enrolledClassIds, classNames: fin.classes.map(c => c.name), classSessions: sessionsByClass };

  let targetClassId = confirmedClassId || requestedClassId;

  // Check duplicates cleanly
  if (targetClassId && attendedClassIdsToday.includes(targetClassId)) {
    return {
      httpStatus: 200,
      payload: {
        success: true, duplicateBlocked: true, alreadyAttendedClasses, remainingClassesToday,
        sessionsByClass, qrCode: student.qr_code || rawCode, financial: financialPayload, student: safeStudent
      }
    };
  }

  // If operator did NOT pick an explicit class, prompt if already attended one class and more remain
  if (!targetClassId && presentTodayRows.length > 0) {
    if (remainingClassesToday.length > 0) {
      return {
        httpStatus: 200,
        payload: {
          success: true, needsConfirmation: true, alreadyAttendedClasses, remainingClassesToday,
          requestedClassId, sessionsByClass, qrCode: student.qr_code || rawCode, financial: financialPayload, student: safeStudent
        }
      };
    }
    return {
      httpStatus: 200,
      payload: {
        success: true, duplicateBlocked: true, alreadyAttendedClasses, remainingClassesToday: [],
        sessionsByClass, qrCode: student.qr_code || rawCode, financial: financialPayload, student: safeStudent
      }
    };
  }

  const dayOfWeek = getOrgDayOfWeek(targetDate);
  const todaySchedules = (await env.DB.prepare("SELECT class_id FROM class_schedules WHERE organization_id = ? AND day_of_week = ?").bind(org.id, dayOfWeek).all()).results || [];
  const scheduledClassIdsToday = todaySchedules.map(s => Number(s.class_id));

  let enrolledInSelectedClass = true;
  if (!targetClassId) {
    const scheduledMatch = enrolledClasses.find(c => scheduledClassIdsToday.includes(c.id));
    if (scheduledMatch) targetClassId = scheduledMatch.id;
    else targetClassId = enrolledClassIds[0] || (await env.DB.prepare("SELECT id FROM classes WHERE organization_id = ? ORDER BY id ASC LIMIT 1").bind(org.id).first())?.id || 1;
    enrolledInSelectedClass = enrolledClassIds.length > 0;
  } else if (!enrolledClassIds.includes(targetClassId)) {
    enrolledInSelectedClass = false;
  }

  if (actor && actor.role === "teacher" && !isTeacherAllowedClass(actor, targetClassId)) {
    return { httpStatus: 403, payload: { success: false, error: "ليست لديك صلاحية لتحضير هذا الفصل" } };
  }

  // Record/upgrade attendance (absent -> present/late safely deducts 1 session!)
  await env.DB.prepare(`
    INSERT INTO attendance (organization_id, date, class_id, student_id, status, recorded_by)
    VALUES (?, ?, ?, ?, ?, 'qr_scanner')
    ON CONFLICT(organization_id, date, class_id, student_id) DO UPDATE SET
    status = excluded.status, recorded_at = datetime('now'), recorded_by = 'qr_scanner'
  `).bind(org.id, targetDate, targetClassId, student.id, scanStatus).run();

  let sessionsRemaining = sessionsByClass[targetClassId] ?? 0;
  if (enrolledClassIds.includes(targetClassId) && (scanStatus === "present" || scanStatus === "late")) {
    await env.DB.prepare("UPDATE student_classes SET sessions_remaining = COALESCE(sessions_remaining, 4) - 1 WHERE organization_id = ? AND student_id = ? AND class_id = ?")
      .bind(org.id, student.id, targetClassId).run();
    const updatedRow = await env.DB.prepare("SELECT sessions_remaining FROM student_classes WHERE organization_id = ? AND student_id = ? AND class_id = ?")
      .bind(org.id, student.id, targetClassId).first();
    sessionsRemaining = updatedRow ? Number(updatedRow.sessions_remaining ?? 0) : sessionsRemaining - 1;
    sessionsByClass[targetClassId] = sessionsRemaining;
  }

  const targetClassObj = await env.DB.prepare("SELECT id, name FROM classes WHERE id = ? AND organization_id = ?").bind(targetClassId, org.id).first();
  await bumpOrgDataVersion(env, org.id);
  await logAudit(env, org.id, actor, "qr_attendance", `تحضير QR: ${student.name} — ${targetClassObj ? targetClassObj.name : targetClassId} (${sessionsRemaining} حصص متبقية)`);

  return {
    httpStatus: 200,
    payload: {
      success: true, alreadyScanned: false, needsConfirmation: false, duplicateBlocked: false,
      enrolledInSelectedClass, recordedClassId: targetClassId,
      recordedClassName: targetClassObj ? targetClassObj.name : "",
      recordedDate: targetDate, recordedStatus: scanStatus,
      sessionsRemaining, sessionsExpired: enrolledClassIds.includes(targetClassId) && sessionsRemaining <= 0,
      sessionsByClass, qrCode: student.qr_code || rawCode,
      financial: financialPayload, student: safeStudent
    }
  };
}

async function handleQRScanAttendance(request, org, actor, env) {
  const body = await request.json().catch(() => ({}));
  const { httpStatus, payload } = await performQRScanCore(org, body, env, actor, false);
  return jsonResponse(payload, httpStatus);
}

// ================= PC ↔ Phone Wireless Bridge =================
function generatePairingCode() {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(100000 + (arr[0] % 900000));
}

async function handleScannerPairCreate(request, orgId, env) {
  const body = await request.json().catch(() => ({}));
  const classId = body.classId ? Number(body.classId) : null;
  const status = ["present", "late"].includes(body.status) ? body.status : "present";

  try {
    await env.DB.prepare("DELETE FROM remote_scanner_sessions WHERE datetime(expires_at) <= datetime('now')").run();
    await env.DB.prepare("DELETE FROM remote_scanner_events WHERE datetime(created_at) <= datetime('now', '-1 day')").run();
  } catch (e) {}

  let code = generatePairingCode();
  for (let i = 0; i < 6; i++) {
    const exists = await env.DB.prepare("SELECT code FROM remote_scanner_sessions WHERE code = ?").bind(code).first();
    if (!exists) break;
    code = generatePairingCode();
  }

  await env.DB.prepare(`
    INSERT INTO remote_scanner_sessions (code, organization_id, class_id, status, created_at, expires_at)
    VALUES (?, ?, ?, ?, datetime('now'), datetime('now', '+2 hours'))
  `).bind(code, orgId, classId, status).run();

  return jsonResponse({ success: true, code, classId, status });
}

async function handleScannerPairUpdate(request, orgId, env) {
  const body = await request.json().catch(() => ({}));
  const code = String(body.code || "").trim();
  if (!code) return jsonResponse({ success: false, error: "رمز الربط مطلوب" }, 400);
  const classId = body.classId ? Number(body.classId) : null;
  const status = ["present", "late"].includes(body.status) ? body.status : "present";
  await env.DB.prepare("UPDATE remote_scanner_sessions SET class_id = ?, status = ? WHERE code = ? AND organization_id = ?").bind(classId, status, code, orgId).run();
  return jsonResponse({ success: true });
}

async function handleScannerPairClose(request, orgId, env) {
  const body = await request.json().catch(() => ({}));
  const code = String(body.code || "").trim();
  if (code) {
    await env.DB.prepare("DELETE FROM remote_scanner_sessions WHERE code = ? AND organization_id = ?").bind(code, orgId).run();
  } else {
    await env.DB.prepare("DELETE FROM remote_scanner_sessions WHERE organization_id = ?").bind(orgId).run();
  }
  return jsonResponse({ success: true });
}

async function handleScannerPairActive(orgId, env) {
  const row = await env.DB.prepare("SELECT * FROM remote_scanner_sessions WHERE organization_id = ? AND datetime(expires_at) > datetime('now') ORDER BY created_at DESC LIMIT 1").bind(orgId).first();
  if (!row) return jsonResponse({ success: true, active: false, session: null });
  let className = "";
  if (row.class_id) {
    const c = await env.DB.prepare("SELECT name FROM classes WHERE id = ? AND organization_id = ?").bind(row.class_id, orgId).first();
    if (c) className = c.name;
  }
  return jsonResponse({ success: true, active: true, session: { code: row.code, classId: row.class_id, className, status: row.status } });
}

async function handleScannerPairVerify(request, url, env) {
  const ip = getClientIp(request);
  if (!(await checkRateLimit(env, `pair_verify:${ip}`, 20, 300))) {
    return jsonResponse({ success: false, error: "محاولات كثيرة. يرجى الانتظار قليلاً." }, 429);
  }
  const code = String(url.searchParams.get("code") || "").trim();
  if (!/^\d{6}$/.test(code)) return jsonResponse({ success: false, error: "رمز الربط مفقود أو غير صالح" }, 400);

  const row = await env.DB.prepare("SELECT * FROM remote_scanner_sessions WHERE code = ? AND datetime(expires_at) > datetime('now')").bind(code).first();
  if (!row) return jsonResponse({ success: false, error: "رمز الربط غير صالح أو منتهي الصلاحية" }, 404);

  const org = await getOrganization(row.organization_id, env);
  if (!org || isOrgExpiredOrBlocked(org)) return jsonResponse({ success: false, error: "حساب المؤسسة غير نشط" }, 403);

  let className = "";
  if (row.class_id) {
    const c = await env.DB.prepare("SELECT name FROM classes WHERE id = ? AND organization_id = ?").bind(row.class_id, row.organization_id).first();
    if (c) className = c.name;
  }
  return jsonResponse({ success: true, code: row.code, organizationName: org.name, organizationLogo: org.logo_url || "", classId: row.class_id, className, status: row.status });
}

async function handleScannerPairPush(request, env) {
  const ip = getClientIp(request);
  if (!(await checkRateLimit(env, `pair_push:${ip}`, 90, 60))) {
    return jsonResponse({ success: false, error: "تجاوزت سرعة المسح المسموح بها مؤقتاً." }, 429);
  }
  const body = await request.json().catch(() => ({}));
  const code = String(body.code || "").trim();
  const qrCode = String(body.qrCode || "").trim();
  if (!/^\d{6}$/.test(code) || !qrCode) return jsonResponse({ success: false, error: "بيانات المسح غير مكتملة" }, 400);

  const pairSession = await env.DB.prepare("SELECT * FROM remote_scanner_sessions WHERE code = ? AND datetime(expires_at) > datetime('now')").bind(code).first();
  if (!pairSession) return jsonResponse({ success: false, error: "رمز الربط غير صالح أو منتهي الصلاحية" }, 404);

  const org = await getOrganization(pairSession.organization_id, env);
  if (!org || isOrgExpiredOrBlocked(org)) return jsonResponse({ success: false, error: "حساب المؤسسة غير نشط" }, 403);

  const date = body.date || getOrgTodayDate(org);
  const { httpStatus, payload } = await performQRScanCore(
    org,
    { qrCode, classId: pairSession.class_id, status: pairSession.status, date, confirmClassId: body.confirmClassId ? Number(body.confirmClassId) : null },
    env,
    { name: "Phone Bridge", role: "scanner" },
    true
  );

  await env.DB.prepare("INSERT INTO remote_scanner_events (session_code, organization_id, qr_code, result_json, created_at) VALUES (?, ?, ?, ?, datetime('now'))")
    .bind(code, org.id, qrCode, JSON.stringify(payload)).run();
  return jsonResponse(payload, httpStatus);
}

async function handleScannerPairPoll(url, orgId, env) {
  const code = String(url.searchParams.get("code") || "").trim();
  const afterId = Number(url.searchParams.get("afterId")) || 0;
  if (!code) return jsonResponse({ success: false, error: "رمز الربط مفقود" }, 400);
  const pairSession = await env.DB.prepare("SELECT code FROM remote_scanner_sessions WHERE code = ? AND organization_id = ?").bind(code, orgId).first();
  if (!pairSession) return jsonResponse({ success: false, error: "جلسة الربط غير موجودة" }, 404);

  const rows = (await env.DB.prepare("SELECT id, qr_code, result_json, created_at FROM remote_scanner_events WHERE session_code = ? AND organization_id = ? AND id > ? ORDER BY id ASC LIMIT 50")
    .bind(code, orgId, afterId).all()).results || [];
  const events = rows.map(r => {
    let parsed = {};
    try { parsed = JSON.parse(r.result_json); } catch (e) {}
    return { id: r.id, qrCode: r.qr_code, createdAt: r.created_at, result: parsed };
  });
  return jsonResponse({ success: true, events });
}

// ================= Finance & Deleted Debts =================
async function handleGetFinance(orgId, actor, env) {
  const query = (actor && actor.role === "secretary")
    ? "SELECT * FROM transactions WHERE organization_id = ? AND type = 'income' ORDER BY id DESC"
    : "SELECT * FROM transactions WHERE organization_id = ? ORDER BY id DESC";
  const transactions = (await env.DB.prepare(query).bind(orgId).all()).results || [];
  return jsonResponse({ success: true, transactions });
}

async function handleSaveTransaction(request, org, actor, env) {
  const orgId = org.id;
  const { type, studentId, classId, category, amount, notes, date } = await request.json().catch(() => ({}));
  if (!["income", "expense"].includes(type)) return jsonResponse({ success: false, error: "نوع المعاملة غير صالح" }, 400);
  const numAmount = Number(amount);
  if (!numAmount || numAmount <= 0) return jsonResponse({ success: false, error: "المبلغ يجب أن يكون أكبر من 0" }, 400);
  if (actor && actor.role === "secretary" && type !== "income") return forbiddenResponse("موظف الاستقبال يمكنه تسجيل المداخيل فقط");

  const transDate = date || getOrgTodayDate(org);
  const parsedStudentId = studentId ? Number(studentId) : null;
  const parsedClassId = classId ? Number(classId) : null;
  const cleanCategory = String(category || (type === "income" ? "tuition" : "general")).trim().slice(0, 40);

  if (parsedStudentId) {
    const ownedStu = await env.DB.prepare("SELECT id FROM students WHERE id = ? AND organization_id = ?").bind(parsedStudentId, orgId).first();
    if (!ownedStu) return jsonResponse({ success: false, error: "الطالب غير موجود في هذه المؤسسة" }, 404);
  }
  if (parsedClassId) {
    const ownedCls = await env.DB.prepare("SELECT id FROM classes WHERE id = ? AND organization_id = ?").bind(parsedClassId, orgId).first();
    if (!ownedCls) return jsonResponse({ success: false, error: "الفصل غير موجود في هذه المؤسسة" }, 404);
  }

  const res = await env.DB.prepare("INSERT INTO transactions (organization_id, date, type, student_id, class_id, category, amount, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(orgId, transDate, type, parsedStudentId, parsedClassId, cleanCategory, numAmount, String(notes || "").trim()).run();
  const transId = Number(res.meta.last_row_id);
  await bumpOrgDataVersion(env, orgId);
  await logAudit(env, orgId, actor, type === "income" ? "payment_income" : "payment_expense", `${type === "income" ? "قبض" : "مصروف"}: ${numAmount} (${notes || "-"})`);
  return jsonResponse({ success: true, id: transId, transaction: { id: transId, date: transDate, type, student_id: parsedStudentId, class_id: parsedClassId, category: cleanCategory, amount: numAmount, notes: String(notes || "").trim() } });
}

async function handleDeleteTransaction(transId, orgId, actor, env) {
  const tr = await env.DB.prepare("SELECT amount, type FROM transactions WHERE id = ? AND organization_id = ?").bind(transId, orgId).first();
  await env.DB.prepare("DELETE FROM transactions WHERE id = ? AND organization_id = ?").bind(transId, orgId).run();
  await bumpOrgDataVersion(env, orgId);
  await logAudit(env, orgId, actor, "delete_transaction", `حذف معاملة مالية #${transId} (${tr ? tr.amount : ""})`);
  return jsonResponse({ success: true });
}

async function handleGetDeletedDebts(orgId, env) {
  const debts = (await env.DB.prepare("SELECT * FROM deleted_debts WHERE organization_id = ? ORDER BY id DESC").bind(orgId).all()).results || [];
  return jsonResponse({ success: true, debts });
}

async function handlePayDeletedDebt(request, debtId, org, actor, env) {
  const orgId = org.id;
  const { amount, notes } = await request.json().catch(() => ({}));
  const payAmount = Number(amount) || 0;
  if (payAmount <= 0) return jsonResponse({ success: false, error: "يرجى إدخال مبلغ صحيح" }, 400);

  const debtRecord = await env.DB.prepare("SELECT * FROM deleted_debts WHERE id = ? AND organization_id = ?").bind(debtId, orgId).first();
  if (!debtRecord) return jsonResponse({ success: false, error: "السجل غير موجود" }, 404);

  const actualPay = Math.min(payAmount, Number(debtRecord.debt) || payAmount);
  const newPaid = (Number(debtRecord.paid) || 0) + actualPay;
  const newDebt = Math.max(0, (Number(debtRecord.debt) || 0) - actualPay);

  const transRes = await env.DB.prepare("INSERT INTO transactions (organization_id, date, type, student_id, category, amount, notes) VALUES (?, ?, 'income', ?, 'debt_recovery', ?, ?)")
    .bind(orgId, getOrgTodayDate(org), debtRecord.student_original_id || null, actualPay, notes || `تسديد دين من الأرشيف: ${debtRecord.name}`).run();

  if (newDebt <= 0) await env.DB.prepare("DELETE FROM deleted_debts WHERE id = ? AND organization_id = ?").bind(debtId, orgId).run();
  else await env.DB.prepare("UPDATE deleted_debts SET paid = ?, debt = ? WHERE id = ? AND organization_id = ?").bind(newPaid, newDebt, debtId, orgId).run();

  await bumpOrgDataVersion(env, orgId);
  await logAudit(env, orgId, actor, "pay_archived_debt", `تحصيل دين ${debtRecord.name}: ${actualPay}`);
  return jsonResponse({ success: true, transactionId: Number(transRes.meta.last_row_id), remainingDebt: newDebt, fullyPaid: newDebt <= 0 });
}

async function handleRestoreDeletedStudent(debtId, org, actor, env) {
  const debtRecord = await env.DB.prepare("SELECT * FROM deleted_debts WHERE id = ? AND organization_id = ?").bind(debtId, org.id).first();
  if (!debtRecord) return jsonResponse({ success: false, error: "السجل غير موجود" }, 404);
  const currentCount = (await env.DB.prepare("SELECT COUNT(*) as c FROM students WHERE organization_id = ?").bind(org.id).first())?.c || 0;
  const pkg = await env.DB.prepare("SELECT max_students FROM packages WHERE id = ?").bind(org.package_id).first();
  const maxAllowed = pkg ? Number(pkg.max_students) : 50;
  if (currentCount >= maxAllowed) return jsonResponse({ success: false, error: `تم الوصول للحد الأقصى للطلاب في باقتك (${maxAllowed}).` }, 403);

  const publicToken = generateRandomHex(8).toUpperCase();
  const tempQr = `MASEER-ORG${org.id}-TMP${generateRandomHex(4)}`;
  const insertRes = await env.DB.prepare("INSERT INTO students (organization_id, name, parent, phone, is_phone_na, is_fee_na, manual_fee, qr_code, public_token) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?)")
    .bind(org.id, debtRecord.name, debtRecord.parent || "", debtRecord.phone || "", (!debtRecord.phone || debtRecord.phone === "غير متوفر") ? 1 : 0, debtRecord.fee !== null ? debtRecord.fee : 0, tempQr, publicToken).run();

  const newStudentId = Number(insertRes.meta.last_row_id);
  const qrCode = makeStudentQrCode(org.id, newStudentId, publicToken);
  await env.DB.prepare("UPDATE students SET qr_code = ? WHERE id = ? AND organization_id = ?").bind(qrCode, newStudentId, org.id).run();
  if (debtRecord.student_original_id) {
    await env.DB.prepare("UPDATE transactions SET student_id = ? WHERE student_id = ? AND organization_id = ?").bind(newStudentId, debtRecord.student_original_id, org.id).run();
  }
  await env.DB.prepare("DELETE FROM deleted_debts WHERE id = ? AND organization_id = ?").bind(debtId, org.id).run();
  await bumpOrgDataVersion(env, org.id);
  await logAudit(env, org.id, actor, "restore_student", `استعادة طالب من الأرشيف: ${debtRecord.name}`);
  return jsonResponse({ success: true, studentId: newStudentId, qrCode });
}

async function handleDeletePermanentDebt(debtId, orgId, actor, env) {
  await env.DB.prepare("DELETE FROM deleted_debts WHERE id = ? AND organization_id = ?").bind(debtId, orgId).run();
  await bumpOrgDataVersion(env, orgId);
  await logAudit(env, orgId, actor, "delete_archived_debt", `حذف نهائي لسجل دين #${debtId}`);
  return jsonResponse({ success: true });
}

// ================= Hardened Settings =================
async function handleUpdateSettings(request, orgId, actor, env) {
  const body = await request.json().catch(() => ({}));
  const { name, debtThreshold, receiptTerms, logoUrl, receiptFormat, timezoneOffset, orgTelegramBotToken, orgTelegramChatId } = body;

  if (name !== undefined && String(name).trim()) {
    await env.DB.prepare("UPDATE organizations SET name = ? WHERE id = ?").bind(String(name).trim().slice(0, 120), orgId).run();
  }
  if (debtThreshold !== undefined) {
    await env.DB.prepare("UPDATE organizations SET debt_threshold = ? WHERE id = ?").bind(Math.max(0, Number(debtThreshold) || 0), orgId).run();
  }
  if (receiptTerms !== undefined) {
    await env.DB.prepare("UPDATE organizations SET receipt_terms = ? WHERE id = ?").bind(String(receiptTerms || "").slice(0, 2000), orgId).run();
  }
  if (receiptFormat !== undefined && ["a4", "thermal80", "thermal58"].includes(receiptFormat)) {
    await env.DB.prepare("UPDATE organizations SET receipt_format = ? WHERE id = ?").bind(receiptFormat, orgId).run();
  }
  if (timezoneOffset !== undefined) {
    const off = Math.max(-720, Math.min(840, parseInt(timezoneOffset, 10) || 60));
    await env.DB.prepare("UPDATE organizations SET timezone_offset = ? WHERE id = ?").bind(off, orgId).run();
  }
  if (orgTelegramBotToken !== undefined) {
    const cleanTok = String(orgTelegramBotToken || "").trim().slice(0, 120);
    if (cleanTok === "" || /^\d{5,15}:[A-Za-z0-9_-]{25,80}$/.test(cleanTok)) {
      await env.DB.prepare("UPDATE organizations SET org_telegram_bot_token = ? WHERE id = ?").bind(cleanTok, orgId).run();
    } else {
      return jsonResponse({ success: false, error: "صيغة Telegram Bot Token غير صحيحة" }, 400);
    }
  }
  if (orgTelegramChatId !== undefined) {
    const cleanChat = String(orgTelegramChatId || "").trim().slice(0, 40);
    if (cleanChat === "" || /^-?\d{4,20}$/.test(cleanChat)) {
      await env.DB.prepare("UPDATE organizations SET org_telegram_chat_id = ? WHERE id = ?").bind(cleanChat, orgId).run();
    } else {
      return jsonResponse({ success: false, error: "صيغة Chat ID غير صحيحة (يجب أن تكون رقماً)" }, 400);
    }
  }
  if (logoUrl !== undefined) {
    const cleanLogo = String(logoUrl || "").trim();
    if (cleanLogo !== "") {
      if (cleanLogo.length > 300000 || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(cleanLogo)) {
        return jsonResponse({ success: false, error: "صيغة الشعار غير مسموحة (PNG/JPEG/WEBP فقط وبحجم أصغر)." }, 400);
      }
    }
    await env.DB.prepare("UPDATE organizations SET logo_url = ? WHERE id = ?").bind(cleanLogo, orgId).run();
  }
  await bumpOrgDataVersion(env, orgId);
  await logAudit(env, orgId, actor, "update_settings", "تحديث إعدادات المؤسسة");
  return jsonResponse({ success: true });
}

// ================= Grades (with strict Teacher RBAC) =================
async function handleGetGrades(url, orgId, actor, env) {
  const studentId = url.searchParams.get("studentId");
  let query = `
    SELECT g.*, c.name as class_name, s.name as student_name
    FROM student_grades g LEFT JOIN classes c ON c.id = g.class_id LEFT JOIN students s ON s.id = g.student_id
    WHERE g.organization_id = ?
  `;
  const params = [orgId];
  if (studentId) { query += " AND g.student_id = ?"; params.push(Number(studentId)); }
  query += " ORDER BY g.id DESC LIMIT 200";
  let grades = (await env.DB.prepare(query).bind(...params).all()).results || [];
  if (actor && actor.role === "teacher") {
    grades = grades.filter(g => g.class_id && actor.assignedClassIds.includes(Number(g.class_id)));
  }
  return jsonResponse({ success: true, grades });
}

async function handleSaveGrade(request, orgId, actor, env) {
  const body = await request.json().catch(() => ({}));
  const studentId = Number(body.studentId);
  const classId = body.classId ? Number(body.classId) : null;
  const title = String(body.title || "").trim().slice(0, 120);
  const score = String(body.score || "").trim().slice(0, 40);
  const note = String(body.note || "").trim().slice(0, 400);
  const teacherName = String(body.teacherName || (actor ? actor.name : "")).trim().slice(0, 80);
  if (!studentId || !title || !score) return jsonResponse({ success: false, error: "الطالب والعنوان والنقطة حقول مطلوبة" }, 400);
  if (actor && actor.role === "teacher") {
    if (!classId || !isTeacherAllowedClass(actor, classId)) {
      return forbiddenResponse("ليست لديك صلاحية لإضافة تقييمات لهذا الفصل");
    }
  }
  const ownedStu = await env.DB.prepare("SELECT id FROM students WHERE id = ? AND organization_id = ?").bind(studentId, orgId).first();
  if (!ownedStu) return jsonResponse({ success: false, error: "الطالب غير موجود في هذه المؤسسة" }, 404);
  if (classId) {
    const ownedCls = await env.DB.prepare("SELECT id FROM classes WHERE id = ? AND organization_id = ?").bind(classId, orgId).first();
    if (!ownedCls) return jsonResponse({ success: false, error: "الفصل غير موجود" }, 404);
  }
  const res = await env.DB.prepare("INSERT INTO student_grades (organization_id, student_id, class_id, title, score, note, teacher_name, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))")
    .bind(orgId, studentId, classId, title, score, note, teacherName).run();
  const gradeId = Number(res.meta.last_row_id);
  const cls = classId ? await env.DB.prepare("SELECT name FROM classes WHERE id = ? AND organization_id = ?").bind(classId, orgId).first() : null;
  await bumpOrgDataVersion(env, orgId);
  await logAudit(env, orgId, actor, "add_grade", `تقييم للطالب #${studentId}: ${title} (${score})`);
  return jsonResponse({ success: true, grade: { id: gradeId, student_id: studentId, class_id: classId, class_name: cls ? cls.name : "", title, score, note, teacher_name: teacherName, created_at: new Date().toISOString() } });
}

async function handleDeleteGrade(gradeId, orgId, actor, env) {
  const existing = await env.DB.prepare("SELECT class_id FROM student_grades WHERE id = ? AND organization_id = ?").bind(gradeId, orgId).first();
  if (!existing) return jsonResponse({ success: false, error: "التقييم غير موجود" }, 404);
  if (actor && actor.role === "teacher" && !isTeacherAllowedClass(actor, existing.class_id)) {
    return forbiddenResponse("ليست لديك صلاحية لحذف هذا التقييم");
  }
  await env.DB.prepare("DELETE FROM student_grades WHERE id = ? AND organization_id = ?").bind(gradeId, orgId).run();
  await bumpOrgDataVersion(env, orgId);
  await logAudit(env, orgId, actor, "delete_grade", `حذف تقييم #${gradeId}`);
  return jsonResponse({ success: true });
}

// ================= Events, Supervisors & Schedules =================
async function handleGetEvents(orgId, env) {
  const events = (await env.DB.prepare("SELECT * FROM org_events WHERE organization_id = ? ORDER BY id DESC").bind(orgId).all()).results || [];
  const participants = (await env.DB.prepare("SELECT * FROM event_participants WHERE organization_id = ? ORDER BY id ASC").bind(orgId).all()).results || [];
  const supervisors = (await env.DB.prepare("SELECT * FROM event_supervisors WHERE organization_id = ? ORDER BY id ASC").bind(orgId).all()).results || [];
  return jsonResponse({ success: true, events, participants, supervisors });
}

async function handleSaveEvent(request, orgId, actor, env) {
  const body = await request.json().catch(() => ({}));
  const id = body.id ? Number(body.id) : null;
  const eventType = body.eventType === "course" ? "course" : "trip";
  const title = String(body.title || "").trim();
  const eventDate = String(body.eventDate || "").trim();
  const defaultPrice = Math.max(0, Number(body.defaultPrice) || 0);
  const maxSeats = body.maxSeats ? parseInt(body.maxSeats, 10) : null;
  const notes = String(body.notes || "").trim();
  if (!title) return jsonResponse({ success: false, error: "عنوان الدورة أو الرحلة مطلوب" }, 400);

  let eventId = id;
  if (eventId) {
    await env.DB.prepare("UPDATE org_events SET event_type=?, title=?, event_date=?, default_price=?, max_seats=?, notes=? WHERE id=? AND organization_id=?")
      .bind(eventType, title, eventDate, defaultPrice, maxSeats, notes, eventId, orgId).run();
  } else {
    const res = await env.DB.prepare("INSERT INTO org_events (organization_id, event_type, title, event_date, default_price, max_seats, notes, created_at) VALUES (?,?,?,?,?,?,?,datetime('now'))")
      .bind(orgId, eventType, title, eventDate, defaultPrice, maxSeats, notes).run();
    eventId = Number(res.meta.last_row_id);
  }
  await bumpOrgDataVersion(env, orgId);
  await logAudit(env, orgId, actor, id ? "update_event" : "create_event", `${eventType === "trip" ? "رحلة" : "دورة"}: ${title}`);
  return jsonResponse({ success: true, event: { id: eventId, event_type: eventType, title, event_date: eventDate, default_price: defaultPrice, max_seats: maxSeats, notes } });
}

async function handleDeleteEvent(eventId, orgId, actor, env) {
  const eid = Number(eventId);
  const ev = await env.DB.prepare("SELECT title FROM org_events WHERE id = ? AND organization_id = ?").bind(eid, orgId).first();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM event_participants WHERE event_id = ? AND organization_id = ?").bind(eid, orgId),
    env.DB.prepare("DELETE FROM event_supervisors WHERE event_id = ? AND organization_id = ?").bind(eid, orgId),
    env.DB.prepare("DELETE FROM org_events WHERE id = ? AND organization_id = ?").bind(eid, orgId)
  ]);
  await bumpOrgDataVersion(env, orgId);
  await logAudit(env, orgId, actor, "delete_event", `حذف فعالية: ${ev ? ev.title : eid}`);
  return jsonResponse({ success: true });
}

async function handleSaveEventParticipant(request, eventId, orgId, actor, env) {
  const eid = Number(eventId);
  const ownedEv = await env.DB.prepare("SELECT id FROM org_events WHERE id = ? AND organization_id = ?").bind(eid, orgId).first();
  if (!ownedEv) return jsonResponse({ success: false, error: "الفعالية غير موجودة" }, 404);
  const body = await request.json().catch(() => ({}));
  const id = body.id ? Number(body.id) : null;
  const studentId = body.studentId ? Number(body.studentId) : null;
  const studentName = String(body.studentName || "").trim();
  const fatherName = String(body.fatherName || "").trim();
  const motherName = String(body.motherName || "").trim();
  const fatherPhone = String(body.fatherPhone || "").trim();
  const price = Math.max(0, Number(body.price) || 0);
  const paid = Math.max(0, Number(body.paid) || 0);
  const notes = String(body.notes || "").trim();
  if (!studentName || !fatherName || !motherName) return jsonResponse({ success: false, error: "اسم التلميذ، الأب، والأم حقول مطلوبة" }, 400);

  let pid = id;
  if (pid) {
    await env.DB.prepare("UPDATE event_participants SET student_id=?, student_name=?, father_name=?, mother_name=?, father_phone=?, price=?, paid=?, notes=? WHERE id=? AND event_id=? AND organization_id=?")
      .bind(studentId, studentName, fatherName, motherName, fatherPhone, price, paid, notes, pid, eid, orgId).run();
  } else {
    const res = await env.DB.prepare("INSERT INTO event_participants (organization_id, event_id, student_id, student_name, father_name, mother_name, father_phone, price, paid, notes, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,datetime('now'))")
      .bind(orgId, eid, studentId, studentName, fatherName, motherName, fatherPhone, price, paid, notes).run();
    pid = Number(res.meta.last_row_id);
  }
  await bumpOrgDataVersion(env, orgId);
  await logAudit(env, orgId, actor, "save_event_participant", `تسجيل مشارك في فعالية #${eid}: ${studentName}`);
  return jsonResponse({ success: true, participant: { id: pid, event_id: eid, student_id: studentId, student_name: studentName, father_name: fatherName, mother_name: motherName, father_phone: fatherPhone, price, paid, notes } });
}

async function handleDeleteEventParticipant(eventId, pid, orgId, actor, env) {
  await env.DB.prepare("DELETE FROM event_participants WHERE id = ? AND event_id = ? AND organization_id = ?").bind(Number(pid), Number(eventId), orgId).run();
  await bumpOrgDataVersion(env, orgId);
  await logAudit(env, orgId, actor, "delete_event_participant", `حذف مشارك #${pid} من فعالية #${eventId}`);
  return jsonResponse({ success: true });
}

async function handleSaveEventSupervisor(request, eventId, orgId, actor, env) {
  const eid = Number(eventId);
  const ownedEv = await env.DB.prepare("SELECT id FROM org_events WHERE id = ? AND organization_id = ?").bind(eid, orgId).first();
  if (!ownedEv) return jsonResponse({ success: false, error: "الفعالية غير موجودة" }, 404);
  const body = await request.json().catch(() => ({}));
  const id = body.id ? Number(body.id) : null;
  const fullName = String(body.fullName || "").trim();
  const gender = body.gender === "female" ? "female" : "male";
  const phone = String(body.phone || "").trim();
  const roleTitle = String(body.roleTitle || "").trim();
  if (!fullName) return jsonResponse({ success: false, error: "اسم المؤطر/المؤطرة مطلوب" }, 400);

  let sid = id;
  if (sid) {
    await env.DB.prepare("UPDATE event_supervisors SET full_name=?, gender=?, phone=?, role_title=? WHERE id=? AND event_id=? AND organization_id=?")
      .bind(fullName, gender, phone, roleTitle, sid, eid, orgId).run();
  } else {
    const res = await env.DB.prepare("INSERT INTO event_supervisors (organization_id, event_id, full_name, gender, phone, role_title, created_at) VALUES (?,?,?,?,?,?,datetime('now'))")
      .bind(orgId, eid, fullName, gender, phone, roleTitle).run();
    sid = Number(res.meta.last_row_id);
  }
  await bumpOrgDataVersion(env, orgId);
  await logAudit(env, orgId, actor, "save_event_supervisor", `حفظ ${gender === "female" ? "مؤطرة" : "مؤطر"} في فعالية #${eid}: ${fullName}`);
  return jsonResponse({ success: true, supervisor: { id: sid, event_id: eid, full_name: fullName, gender, phone, role_title: roleTitle } });
}

async function handleDeleteEventSupervisor(eventId, sid, orgId, actor, env) {
  await env.DB.prepare("DELETE FROM event_supervisors WHERE id = ? AND event_id = ? AND organization_id = ?").bind(Number(sid), Number(eventId), orgId).run();
  await bumpOrgDataVersion(env, orgId);
  await logAudit(env, orgId, actor, "delete_event_supervisor", `حذف مؤطر #${sid} من فعالية #${eventId}`);
  return jsonResponse({ success: true });
}

async function handleGetSchedules(orgId, actor, env) {
  let rows = (await env.DB.prepare(`
    SELECT cs.*, c.name as class_name FROM class_schedules cs LEFT JOIN classes c ON c.id = cs.class_id
    WHERE cs.organization_id = ? ORDER BY cs.day_of_week ASC, cs.start_time ASC
  `).bind(orgId).all()).results || [];
  if (actor && actor.role === "teacher") {
    rows = rows.filter(r => actor.assignedClassIds.includes(Number(r.class_id)));
  }
  return jsonResponse({ success: true, schedules: rows });
}

async function handleSaveSchedule(request, orgId, actor, env) {
  const body = await request.json().catch(() => ({}));
  const id = body.id ? Number(body.id) : null;
  const classId = Number(body.classId);
  const teacherName = String(body.teacherName || "").trim();
  const roomName = String(body.roomName || "").trim();
  const dayOfWeek = parseInt(body.dayOfWeek, 10);
  const startTime = String(body.startTime || "").trim();
  const endTime = String(body.endTime || "").trim();
  if (!classId || Number.isNaN(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6 || !startTime || !endTime) {
    return jsonResponse({ success: false, error: "يرجى إدخال جميع بيانات الحصة الزمنية" }, 400);
  }
  if (startTime >= endTime) return jsonResponse({ success: false, error: "وقت البداية يجب أن يكون قبل وقت النهاية" }, 400);
  const ownedCls = await env.DB.prepare("SELECT id, name FROM classes WHERE id = ? AND organization_id = ?").bind(classId, orgId).first();
  if (!ownedCls) return jsonResponse({ success: false, error: "الفصل غير موجود" }, 404);

  const overlaps = (await env.DB.prepare(`
    SELECT cs.*, c.name as class_name FROM class_schedules cs LEFT JOIN classes c ON c.id = cs.class_id
    WHERE cs.organization_id = ? AND cs.day_of_week = ? AND cs.start_time < ? AND cs.end_time > ? ${id ? "AND cs.id != ?" : ""}
  `).bind(...(id ? [orgId, dayOfWeek, endTime, startTime, id] : [orgId, dayOfWeek, endTime, startTime])).all()).results || [];

  for (const ov of overlaps) {
    if (roomName && String(ov.room_name || "").trim().toLowerCase() === roomName.toLowerCase()) {
      return jsonResponse({ success: false, conflict: "room", error: `تعارض في القاعة (${roomName}): محجوزة لفصل "${ov.class_name || ov.class_id}" من ${ov.start_time} إلى ${ov.end_time}` }, 409);
    }
    if (teacherName && String(ov.teacher_name || "").trim().toLowerCase() === teacherName.toLowerCase()) {
      return jsonResponse({ success: false, conflict: "teacher", error: `تعارض للأستاذ (${teacherName}): لديه حصة "${ov.class_name || ov.class_id}" من ${ov.start_time} إلى ${ov.end_time}` }, 409);
    }
  }

  let scheduleId = id;
  if (scheduleId) {
    await env.DB.prepare("UPDATE class_schedules SET class_id=?, teacher_name=?, room_name=?, day_of_week=?, start_time=?, end_time=? WHERE id=? AND organization_id=?")
      .bind(classId, teacherName, roomName, dayOfWeek, startTime, endTime, scheduleId, orgId).run();
  } else {
    const res = await env.DB.prepare("INSERT INTO class_schedules (organization_id, class_id, teacher_name, room_name, day_of_week, start_time, end_time) VALUES (?,?,?,?,?,?,?)")
      .bind(orgId, classId, teacherName, roomName, dayOfWeek, startTime, endTime).run();
    scheduleId = Number(res.meta.last_row_id);
  }
  await bumpOrgDataVersion(env, orgId);
  await logAudit(env, orgId, actor, "save_schedule", `جدولة حصة: ${ownedCls.name} (${startTime}-${endTime})`);
  return jsonResponse({ success: true, schedule: { id: scheduleId, class_id: classId, class_name: ownedCls.name, teacher_name: teacherName, room_name: roomName, day_of_week: dayOfWeek, start_time: startTime, end_time: endTime } });
}

async function handleDeleteSchedule(scheduleId, orgId, actor, env) {
  await env.DB.prepare("DELETE FROM class_schedules WHERE id = ? AND organization_id = ?").bind(Number(scheduleId), orgId).run();
  await bumpOrgDataVersion(env, orgId);
  await logAudit(env, orgId, actor, "delete_schedule", `حذف حصة من الجدول #${scheduleId}`);
  return jsonResponse({ success: true });
}

// ================= Team Users & Audit Logs =================
async function handleGetUsers(orgId, env) {
  const rows = (await env.DB.prepare("SELECT id, full_name, username, role, assigned_class_ids, is_active, created_at FROM org_users WHERE organization_id = ? ORDER BY id DESC").bind(orgId).all()).results || [];
  const users = rows.map(u => {
    let assignedClassIds = [];
    if (u.assigned_class_ids) { try { assignedClassIds = JSON.parse(u.assigned_class_ids); } catch (e) {} }
    return { id: Number(u.id), fullName: u.full_name, username: u.username, role: u.role, assignedClassIds: Array.isArray(assignedClassIds) ? assignedClassIds.map(Number) : [], isActive: !!u.is_active, createdAt: u.created_at };
  });
  return jsonResponse({ success: true, users });
}

async function handleSaveUser(request, org, actor, env) {
  const body = await request.json().catch(() => ({}));
  const id = body.id ? Number(body.id) : null;
  const fullName = String(body.fullName || "").trim();
  const username = String(body.username || "").trim();
  const password = String(body.password || "");
  const role = body.role === "teacher" ? "teacher" : "secretary";
  const assignedClassIds = Array.isArray(body.assignedClassIds) ? body.assignedClassIds.map(Number).filter(n => !Number.isNaN(n)) : [];
  const isActive = body.isActive !== undefined ? (body.isActive ? 1 : 0) : 1;
  if (!fullName || !username) return jsonResponse({ success: false, error: "الاسم الكامل واسم المستخدم مطلوبان" }, 400);
  if (!id && password.length < 6) return jsonResponse({ success: false, error: "كلمة المرور مطلوبة (6 أحرف على الأقل)" }, 400);

  const orgConflict = await env.DB.prepare("SELECT id FROM organizations WHERE LOWER(username) = LOWER(?)").bind(username).first();
  if (orgConflict) return jsonResponse({ success: false, error: "اسم المستخدم محجوز لحساب مؤسسة. اختر اسماً آخر." }, 409);
  const userConflict = await env.DB.prepare(`SELECT id FROM org_users WHERE LOWER(username) = LOWER(?) ${id ? "AND id != ?" : ""}`).bind(...(id ? [username, id] : [username])).first();
  if (userConflict) return jsonResponse({ success: false, error: "اسم المستخدم مستخدم بالفعل!" }, 409);

  let uid = id;
  if (uid) {
    if (password.length >= 6) {
      const salt = generateRandomHex(16);
      const hash = await hashPassword(password, salt);
      await env.DB.prepare("UPDATE org_users SET full_name=?, username=?, password_hash=?, password_salt=?, role=?, assigned_class_ids=?, is_active=? WHERE id=? AND organization_id=?")
        .bind(fullName, username, hash, salt, role, JSON.stringify(assignedClassIds), isActive, uid, org.id).run();
    } else {
      await env.DB.prepare("UPDATE org_users SET full_name=?, username=?, role=?, assigned_class_ids=?, is_active=? WHERE id=? AND organization_id=?")
        .bind(fullName, username, role, JSON.stringify(assignedClassIds), isActive, uid, org.id).run();
    }
    if (!isActive) await env.DB.prepare("DELETE FROM sessions WHERE user_id = ? AND organization_id = ?").bind(uid, org.id).run();
    await logAudit(env, org.id, actor, "update_user", `تعديل حساب مستخدم: ${fullName} (${role})`);
  } else {
    const salt = generateRandomHex(16);
    const hash = await hashPassword(password, salt);
    const res = await env.DB.prepare("INSERT INTO org_users (organization_id, full_name, username, password_hash, password_salt, role, assigned_class_ids, is_active, created_at) VALUES (?,?,?,?,?,?,?,?,datetime('now'))")
      .bind(org.id, fullName, username, hash, salt, role, JSON.stringify(assignedClassIds), isActive).run();
    uid = Number(res.meta.last_row_id);
    await logAudit(env, org.id, actor, "create_user", `إنشاء حساب مستخدم: ${fullName} (${role})`);
  }
  await bumpOrgDataVersion(env, org.id);
  return jsonResponse({ success: true, user: { id: uid, fullName, username, role, assignedClassIds, isActive: !!isActive } });
}

async function handleDeleteUser(uid, orgId, actor, env) {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions WHERE user_id = ? AND organization_id = ?").bind(Number(uid), orgId),
    env.DB.prepare("DELETE FROM org_users WHERE id = ? AND organization_id = ?").bind(Number(uid), orgId)
  ]);
  await bumpOrgDataVersion(env, orgId);
  await logAudit(env, orgId, actor, "delete_user", `حذف حساب مستخدم #${uid}`);
  return jsonResponse({ success: true });
}

async function handleGetAuditLogs(url, orgId, env) {
  const action = (url.searchParams.get("action") || "").trim();
  let query = "SELECT * FROM audit_logs WHERE organization_id = ?";
  const params = [orgId];
  if (action) { query += " AND action_type = ?"; params.push(action); }
  query += " ORDER BY id DESC LIMIT 150";
  const logs = (await env.DB.prepare(query).bind(...params).all()).results || [];
  return jsonResponse({ success: true, logs });
}

// ================= Hardened Parent Portal (Anti-Enumeration + Feature Flag) =================
async function handleParentLookup(request, env) {
  const ip = getClientIp(request);
  if (!(await checkRateLimit(env, `parent_lookup:${ip}`, 15, 300))) {
    return jsonResponse({ success: false, error: "تجاوزت عدد المحاولات المسموح به. يرجى الانتظار 5 دقائق." }, 429);
  }

  const body = await request.json().catch(() => ({}));
  const query = String(body.query || "").trim();
  const orgUsername = String(body.orgUsername || "").trim();
  const phoneLast4 = String(body.phoneLast4 || "").replace(/\D/g, "").slice(-4);
  if (!query) return jsonResponse({ success: false, error: "يرجى إدخال رمز البطاقة أو رقم الهاتف" }, 400);

  let student = null;
  let orgId = null;

  // Mode 1: Exact QR code with secret token suffix (MASEER-ORG...-STU...-<TOKEN>)
  const hasTokenSuffix = /^MASEER-ORG[a-zA-Z0-9_-]+-STU\d+-[A-Za-z0-9]{6,}$/i.test(query);
  if (hasTokenSuffix) {
    student = await env.DB.prepare("SELECT * FROM students WHERE LOWER(qr_code) = LOWER(?) LIMIT 1").bind(query).first();
    if (student) orgId = student.organization_id;
  } else if (/^MASEER-ORG[a-zA-Z0-9_-]+-STU\d+$/i.test(query)) {
    // Mode 2: Legacy sequential QR (no random suffix) -> require last 4 digits of parent phone
    student = await env.DB.prepare("SELECT * FROM students WHERE LOWER(qr_code) = LOWER(?) LIMIT 1").bind(query).first();
    if (student) {
      const stuDigits = String(student.phone || "").replace(/\D/g, "");
      if (stuDigits.length >= 4) {
        if (phoneLast4.length !== 4) {
          return jsonResponse({
            success: false,
            requiresPhoneLast4: true,
            error: "لحماية الخصوصية، أدخل آخر 4 أرقام من رقم هاتف ولي الأمر المرتبط بهذه البطاقة القديمة."
          }, 403);
        }
        if (stuDigits.slice(-4) !== phoneLast4) {
          return jsonResponse({ success: false, error: "آخر 4 أرقام من رقم الهاتف غير مطابقة." }, 403);
        }
      }
      orgId = student.organization_id;
    }
  } else if (orgUsername) {
    // Mode 3: Org username + exact phone digits (NO fuzzy name LIKE!)
    const orgRow = await env.DB.prepare("SELECT id FROM organizations WHERE LOWER(username) = LOWER(?)").bind(orgUsername).first();
    if (orgRow) {
      const qDigits = normalizePhoneDigits(query);
      if (qDigits.length < 8) {
        return jsonResponse({ success: false, error: "للبحث بدون رمز QR، يرجى إدخال رقم هاتف ولي الأمر الكامل." }, 400);
      }
      const candidates = (await env.DB.prepare("SELECT * FROM students WHERE organization_id = ? AND phone != ''").bind(orgRow.id).all()).results || [];
      student = candidates.find(s => normalizePhoneDigits(s.phone) === qDigits) || null;
      if (student) orgId = orgRow.id;
    }
  } else {
    return jsonResponse({ success: false, error: "يرجى إدخال رمز QR الكامل أو معرّف المؤسسة مع رقم الهاتف الكامل." }, 400);
  }

  if (!student || !orgId) {
    return jsonResponse({ success: false, error: "لم يتم العثور على سجل مطابق. تأكد من رمز البطاقة أو رقم الهاتف." }, 404);
  }

  const org = await getOrganization(orgId, env);
  if (!org || isOrgExpiredOrBlocked(org)) {
    return jsonResponse({ success: false, error: "بوابة الاستعلام غير متاحة حالياً لهذه المؤسسة." }, 403);
  }
  const portalEnabled = await checkFeatureEnabled(org.id, org.package_id, "parent_portal", env);
  if (!portalEnabled) {
    return jsonResponse({ success: false, error: "ميزة بوابة أولياء الأمور غير مفعلة في باقة هذه المؤسسة." }, 403);
  }

  const fin = await computeStudentFinancials(student, orgId, env);
  const attendanceRecords = (await env.DB.prepare("SELECT date, status, class_id FROM attendance WHERE student_id = ? AND organization_id = ? ORDER BY date DESC LIMIT 30").bind(student.id, orgId).all()).results || [];
  let presentCount = 0, lateCount = 0, absentCount = 0;
  for (const r of attendanceRecords) {
    if (r.status === "present") presentCount++;
    else if (r.status === "late") lateCount++;
    else if (r.status === "absent") absentCount++;
  }
  const totalSessions = presentCount + lateCount + absentCount;
  const attendancePct = totalSessions > 0 ? Math.round(((presentCount + lateCount) / totalSessions) * 100) : null;
  const sessionsSummary = fin.classes.map(c => ({
    classId: Number(c.id), className: c.name, monthlySessions: Number(c.monthly_sessions) || 4,
    sessionsRemaining: (c.sessions_remaining !== null && c.sessions_remaining !== undefined) ? Number(c.sessions_remaining) : 4
  }));
  const grades = (await env.DB.prepare(`
    SELECT g.id, g.title, g.score, g.note, g.teacher_name, g.created_at, c.name as class_name
    FROM student_grades g LEFT JOIN classes c ON c.id = g.class_id
    WHERE g.student_id = ? AND g.organization_id = ? ORDER BY g.id DESC LIMIT 12
  `).bind(student.id, orgId).all()).results || [];

  return jsonResponse({
    success: true,
    organizationName: org.name,
    organizationLogo: org.logo_url || "",
    student: {
      id: student.id, name: student.name, parent: student.parent,
      qrCode: student.qr_code || makeStudentQrCode(orgId, student.id, student.public_token),
      classes: fin.classes.map(c => c.name),
      totalFee: fin.totalFee, totalPaid: fin.totalPaid, remainingDebt: fin.remainingDebt,
      attendancePct, attendanceStats: { present: presentCount, late: lateCount, absent: absentCount, total: totalSessions },
      attendanceRecords: attendanceRecords.slice(0, 15), sessionsSummary, grades
    }
  });
}

// ================= Atomic Backup Export & Safe Import (Enforces Plan Limits!) =================
async function handleExportBackup(orgId, env) {
  const org = await env.DB.prepare("SELECT * FROM organizations WHERE id = ?").bind(orgId).first();
  const [classes, students, studentClasses, staff, attendance, transactions, deletedDebts, studentGrades, orgEvents, eventParticipants, eventSupervisors, classSchedules] = await Promise.all([
    env.DB.prepare("SELECT * FROM classes WHERE organization_id = ?").bind(orgId).all(),
    env.DB.prepare("SELECT * FROM students WHERE organization_id = ?").bind(orgId).all(),
    env.DB.prepare("SELECT * FROM student_classes WHERE organization_id = ?").bind(orgId).all(),
    env.DB.prepare("SELECT * FROM staff WHERE organization_id = ?").bind(orgId).all(),
    env.DB.prepare("SELECT * FROM attendance WHERE organization_id = ?").bind(orgId).all(),
    env.DB.prepare("SELECT * FROM transactions WHERE organization_id = ?").bind(orgId).all(),
    env.DB.prepare("SELECT * FROM deleted_debts WHERE organization_id = ?").bind(orgId).all(),
    env.DB.prepare("SELECT * FROM student_grades WHERE organization_id = ?").bind(orgId).all(),
    env.DB.prepare("SELECT * FROM org_events WHERE organization_id = ?").bind(orgId).all(),
    env.DB.prepare("SELECT * FROM event_participants WHERE organization_id = ?").bind(orgId).all(),
    env.DB.prepare("SELECT * FROM event_supervisors WHERE organization_id = ?").bind(orgId).all(),
    env.DB.prepare("SELECT * FROM class_schedules WHERE organization_id = ?").bind(orgId).all()
  ]);

  return jsonResponse({
    success: true,
    backup: {
      version: "4.0-SaaS",
      exportedAt: new Date().toISOString(),
      orgName: org.name,
      settings: { debtThreshold: org.debt_threshold, receiptTerms: org.receipt_terms, logoUrl: org.logo_url || "", receiptFormat: org.receipt_format || "a4", timezoneOffset: org.timezone_offset ?? 60 },
      classes: classes.results || [],
      students: students.results || [],
      studentClasses: studentClasses.results || [],
      staff: staff.results || [],
      attendance: attendance.results || [],
      transactions: transactions.results || [],
      deletedDebts: deletedDebts.results || [],
      studentGrades: studentGrades.results || [],
      orgEvents: orgEvents.results || [],
      eventParticipants: eventParticipants.results || [],
      eventSupervisors: eventSupervisors.results || [],
      classSchedules: classSchedules.results || []
    }
  });
}

async function handleImportBackup(request, org, actor, env) {
  const orgId = org.id;
  const { backupData } = await request.json().catch(() => ({}));
  if (!backupData || !Array.isArray(backupData.classes) || !Array.isArray(backupData.students)) {
    return jsonResponse({ success: false, error: "ملف النسخة الاحتياطية غير صالح أو ناقص البنية" }, 400);
  }

  // Enforce package max_students limit BEFORE touching any existing rows!
  const pkg = await env.DB.prepare("SELECT max_students FROM packages WHERE id = ?").bind(org.package_id).first();
  const maxAllowed = pkg ? Number(pkg.max_students) : 50;
  if (backupData.students.length > maxAllowed) {
    return jsonResponse({
      success: false,
      error: `النسخة الاحتياطية تحتوي على ${backupData.students.length} طالباً بينما باقتك تسمح بـ ${maxAllowed} طالباً كحد أقصى.`
    }, 403);
  }

  // Validate logo if present
  if (backupData.settings && backupData.settings.logoUrl) {
    const l = String(backupData.settings.logoUrl);
    if (l.length > 300000 || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(l)) {
      backupData.settings.logoUrl = "";
    }
  }

  // Snapshot existing row IDs so we INSERT new data FIRST and ONLY delete old rows if every insert succeeds
  const oldTables = {
    student_classes: (await env.DB.prepare("SELECT student_id, class_id FROM student_classes WHERE organization_id = ?").bind(orgId).all()).results || [],
    attendance: (await env.DB.prepare("SELECT id FROM attendance WHERE organization_id = ?").bind(orgId).all()).results || [],
    transactions: (await env.DB.prepare("SELECT id FROM transactions WHERE organization_id = ?").bind(orgId).all()).results || [],
    deleted_debts: (await env.DB.prepare("SELECT id FROM deleted_debts WHERE organization_id = ?").bind(orgId).all()).results || [],
    student_grades: (await env.DB.prepare("SELECT id FROM student_grades WHERE organization_id = ?").bind(orgId).all()).results || [],
    event_participants: (await env.DB.prepare("SELECT id FROM event_participants WHERE organization_id = ?").bind(orgId).all()).results || [],
    event_supervisors: (await env.DB.prepare("SELECT id FROM event_supervisors WHERE organization_id = ?").bind(orgId).all()).results || [],
    org_events: (await env.DB.prepare("SELECT id FROM org_events WHERE organization_id = ?").bind(orgId).all()).results || [],
    class_schedules: (await env.DB.prepare("SELECT id FROM class_schedules WHERE organization_id = ?").bind(orgId).all()).results || [],
    students: (await env.DB.prepare("SELECT id FROM students WHERE organization_id = ?").bind(orgId).all()).results || [],
    classes: (await env.DB.prepare("SELECT id FROM classes WHERE organization_id = ?").bind(orgId).all()).results || [],
    staff: (await env.DB.prepare("SELECT id FROM staff WHERE organization_id = ?").bind(orgId).all()).results || []
  };

  const createdClasses = [], createdStudents = [], createdStaff = [], createdEvents = [];
  const createdAttendance = [], createdTx = [], createdDebts = [], createdGrades = [];
  const createdParticipants = [], createdSupervisors = [], createdSchedules = [], createdSC = [];

  try {
    const classIdMap = new Map();
    for (const c of backupData.classes) {
      const ins = await env.DB.prepare("INSERT INTO classes (organization_id, name, price, monthly_sessions) VALUES (?, ?, ?, ?)")
        .bind(orgId, String(c.name || ""), Number(c.price) || 0, Number(c.monthly_sessions) || 4).run();
      const newCid = Number(ins.meta.last_row_id);
      createdClasses.push(newCid);
      classIdMap.set(String(c.id), newCid);
    }

    const studentIdMap = new Map();
    for (const s of backupData.students) {
      const pubTok = s.public_token || generateRandomHex(8).toUpperCase();
      const tempQr = `MASEER-ORG${orgId}-TMP${generateRandomHex(4)}`;
      const ins = await env.DB.prepare("INSERT INTO students (organization_id, name, parent, phone, is_phone_na, is_fee_na, manual_fee, qr_code, public_token, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)")
        .bind(orgId, String(s.name || ""), s.parent || "", s.phone || "", s.is_phone_na ? 1 : 0, s.is_fee_na ? 1 : 0, s.manual_fee ?? null, tempQr, pubTok, s.created_at || new Date().toISOString()).run();
      const newSid = Number(ins.meta.last_row_id);
      createdStudents.push(newSid);
      studentIdMap.set(String(s.id), newSid);
      await env.DB.prepare("UPDATE students SET qr_code = ? WHERE id = ? AND organization_id = ?").bind(makeStudentQrCode(orgId, newSid, pubTok), newSid, orgId).run();
    }

    for (const sc of (backupData.studentClasses || [])) {
      const newSid = studentIdMap.get(String(sc.student_id));
      const newCid = classIdMap.get(String(sc.class_id));
      if (!newSid || !newCid) continue;
      await env.DB.prepare("INSERT OR IGNORE INTO student_classes (student_id, class_id, organization_id, sessions_remaining) VALUES (?, ?, ?, ?)")
        .bind(newSid, newCid, orgId, (sc.sessions_remaining !== null && sc.sessions_remaining !== undefined) ? Number(sc.sessions_remaining) : 4).run();
      createdSC.push([newSid, newCid]);
    }

    for (const st of (backupData.staff || [])) {
      const mappedCls = st.assigned_class_id ? (classIdMap.get(String(st.assigned_class_id)) || null) : null;
      const ins = await env.DB.prepare("INSERT INTO staff (organization_id, name, role, phone, is_phone_na, salary, is_salary_na, pay_mode, pay_rate, assigned_class_id, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
        .bind(orgId, String(st.name || ""), st.role || "", st.phone || "", st.is_phone_na ? 1 : 0, st.salary || 0, st.is_salary_na ? 1 : 0, st.pay_mode || "fixed", Number(st.pay_rate) || 0, mappedCls, st.created_at || new Date().toISOString()).run();
      createdStaff.push(Number(ins.meta.last_row_id));
    }

    for (const a of (backupData.attendance || [])) {
      const newSid = studentIdMap.get(String(a.student_id));
      const newCid = classIdMap.get(String(a.class_id));
      if (!newSid || !newCid) continue;
      const ins = await env.DB.prepare("INSERT OR IGNORE INTO attendance (organization_id, date, class_id, student_id, status, recorded_at, recorded_by) VALUES (?,?,?,?,?,?,?)")
        .bind(orgId, a.date, newCid, newSid, a.status, a.recorded_at || new Date().toISOString(), a.recorded_by || "restore").run();
      if (ins.meta.last_row_id) createdAttendance.push(Number(ins.meta.last_row_id));
    }

    for (const t of (backupData.transactions || [])) {
      const mappedSid = t.student_id ? (studentIdMap.get(String(t.student_id)) || null) : null;
      const mappedCid = t.class_id ? (classIdMap.get(String(t.class_id)) || null) : null;
      const ins = await env.DB.prepare("INSERT INTO transactions (organization_id, date, type, student_id, class_id, category, amount, notes, created_at) VALUES (?,?,?,?,?,?,?,?,?)")
        .bind(orgId, t.date, t.type, mappedSid, mappedCid, t.category || "general", t.amount, t.notes || "", t.created_at || new Date().toISOString()).run();
      createdTx.push(Number(ins.meta.last_row_id));
    }

    for (const d of (backupData.deletedDebts || [])) {
      const ins = await env.DB.prepare("INSERT INTO deleted_debts (organization_id, student_original_id, name, class_names, parent, phone, fee, paid, debt, deleted_at) VALUES (?,?,?,?,?,?,?,?,?,?)")
        .bind(orgId, d.student_original_id ?? null, d.name, d.class_names || "", d.parent || "", d.phone || "", d.fee ?? null, d.paid ?? null, d.debt, d.deleted_at).run();
      createdDebts.push(Number(ins.meta.last_row_id));
    }

    for (const g of (backupData.studentGrades || [])) {
      const newSid = studentIdMap.get(String(g.student_id));
      if (!newSid) continue;
      const newCid = g.class_id ? (classIdMap.get(String(g.class_id)) || null) : null;
      const ins = await env.DB.prepare("INSERT INTO student_grades (organization_id, student_id, class_id, title, score, note, teacher_name, created_at) VALUES (?,?,?,?,?,?,?,?)")
        .bind(orgId, newSid, newCid, g.title, g.score, g.note || "", g.teacher_name || "", g.created_at || new Date().toISOString()).run();
      createdGrades.push(Number(ins.meta.last_row_id));
    }

    const eventIdMap = new Map();
    for (const ev of (backupData.orgEvents || [])) {
      const ins = await env.DB.prepare("INSERT INTO org_events (organization_id, event_type, title, event_date, default_price, max_seats, notes, created_at) VALUES (?,?,?,?,?,?,?,?)")
        .bind(orgId, ev.event_type, ev.title, ev.event_date || "", ev.default_price || 0, ev.max_seats ?? null, ev.notes || "", ev.created_at || new Date().toISOString()).run();
      const newEid = Number(ins.meta.last_row_id);
      createdEvents.push(newEid);
      eventIdMap.set(String(ev.id), newEid);
    }

    for (const p of (backupData.eventParticipants || [])) {
      const newEid = eventIdMap.get(String(p.event_id));
      if (!newEid) continue;
      const mappedSid = p.student_id ? (studentIdMap.get(String(p.student_id)) || null) : null;
      const ins = await env.DB.prepare("INSERT INTO event_participants (organization_id, event_id, student_id, student_name, father_name, mother_name, father_phone, price, paid, notes, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
        .bind(orgId, newEid, mappedSid, p.student_name, p.father_name, p.mother_name, p.father_phone || "", p.price || 0, p.paid || 0, p.notes || "", p.created_at || new Date().toISOString()).run();
      createdParticipants.push(Number(ins.meta.last_row_id));
    }

    for (const sv of (backupData.eventSupervisors || [])) {
      const newEid = eventIdMap.get(String(sv.event_id));
      if (!newEid) continue;
      const ins = await env.DB.prepare("INSERT INTO event_supervisors (organization_id, event_id, full_name, gender, phone, role_title, created_at) VALUES (?,?,?,?,?,?,?)")
        .bind(orgId, newEid, sv.full_name, sv.gender || "male", sv.phone || "", sv.role_title || "", sv.created_at || new Date().toISOString()).run();
      createdSupervisors.push(Number(ins.meta.last_row_id));
    }

    for (const cs of (backupData.classSchedules || [])) {
      const newCid = classIdMap.get(String(cs.class_id));
      if (!newCid) continue;
      const ins = await env.DB.prepare("INSERT INTO class_schedules (organization_id, class_id, teacher_name, room_name, day_of_week, start_time, end_time) VALUES (?,?,?,?,?,?,?)")
        .bind(orgId, newCid, cs.teacher_name || "", cs.room_name || "", cs.day_of_week, cs.start_time, cs.end_time).run();
      createdSchedules.push(Number(ins.meta.last_row_id));
    }
  } catch (insertErr) {
    // Roll back ONLY newly inserted rows so the original database stays 100% intact!
    const rollbackStmts = [];
    for (const [s, c] of createdSC) rollbackStmts.push(env.DB.prepare("DELETE FROM student_classes WHERE student_id = ? AND class_id = ?").bind(s, c));
    for (const id of createdAttendance) rollbackStmts.push(env.DB.prepare("DELETE FROM attendance WHERE id = ?").bind(id));
    for (const id of createdTx) rollbackStmts.push(env.DB.prepare("DELETE FROM transactions WHERE id = ?").bind(id));
    for (const id of createdDebts) rollbackStmts.push(env.DB.prepare("DELETE FROM deleted_debts WHERE id = ?").bind(id));
    for (const id of createdGrades) rollbackStmts.push(env.DB.prepare("DELETE FROM student_grades WHERE id = ?").bind(id));
    for (const id of createdParticipants) rollbackStmts.push(env.DB.prepare("DELETE FROM event_participants WHERE id = ?").bind(id));
    for (const id of createdSupervisors) rollbackStmts.push(env.DB.prepare("DELETE FROM event_supervisors WHERE id = ?").bind(id));
    for (const id of createdEvents) rollbackStmts.push(env.DB.prepare("DELETE FROM org_events WHERE id = ?").bind(id));
    for (const id of createdSchedules) rollbackStmts.push(env.DB.prepare("DELETE FROM class_schedules WHERE id = ?").bind(id));
    for (const id of createdStudents) rollbackStmts.push(env.DB.prepare("DELETE FROM students WHERE id = ?").bind(id));
    for (const id of createdClasses) rollbackStmts.push(env.DB.prepare("DELETE FROM classes WHERE id = ?").bind(id));
    for (const id of createdStaff) rollbackStmts.push(env.DB.prepare("DELETE FROM staff WHERE id = ?").bind(id));
    if (rollbackStmts.length > 0) {
      try { await env.DB.batch(rollbackStmts); } catch (e) {}
    }
    throw insertErr;
  }

  // All new rows inserted cleanly — now remove old snapshot rows atomically
  const deleteStmts = [];
  for (const r of oldTables.student_classes) deleteStmts.push(env.DB.prepare("DELETE FROM student_classes WHERE student_id = ? AND class_id = ? AND organization_id = ?").bind(r.student_id, r.class_id, orgId));
  for (const r of oldTables.attendance) deleteStmts.push(env.DB.prepare("DELETE FROM attendance WHERE id = ? AND organization_id = ?").bind(r.id, orgId));
  for (const r of oldTables.transactions) deleteStmts.push(env.DB.prepare("DELETE FROM transactions WHERE id = ? AND organization_id = ?").bind(r.id, orgId));
  for (const r of oldTables.deleted_debts) deleteStmts.push(env.DB.prepare("DELETE FROM deleted_debts WHERE id = ? AND organization_id = ?").bind(r.id, orgId));
  for (const r of oldTables.student_grades) deleteStmts.push(env.DB.prepare("DELETE FROM student_grades WHERE id = ? AND organization_id = ?").bind(r.id, orgId));
  for (const r of oldTables.event_participants) deleteStmts.push(env.DB.prepare("DELETE FROM event_participants WHERE id = ? AND organization_id = ?").bind(r.id, orgId));
  for (const r of oldTables.event_supervisors) deleteStmts.push(env.DB.prepare("DELETE FROM event_supervisors WHERE id = ? AND organization_id = ?").bind(r.id, orgId));
  for (const r of oldTables.org_events) deleteStmts.push(env.DB.prepare("DELETE FROM org_events WHERE id = ? AND organization_id = ?").bind(r.id, orgId));
  for (const r of oldTables.class_schedules) deleteStmts.push(env.DB.prepare("DELETE FROM class_schedules WHERE id = ? AND organization_id = ?").bind(r.id, orgId));
  for (const r of oldTables.students) deleteStmts.push(env.DB.prepare("DELETE FROM students WHERE id = ? AND organization_id = ?").bind(r.id, orgId));
  for (const r of oldTables.classes) deleteStmts.push(env.DB.prepare("DELETE FROM classes WHERE id = ? AND organization_id = ?").bind(r.id, orgId));
  for (const r of oldTables.staff) deleteStmts.push(env.DB.prepare("DELETE FROM staff WHERE id = ? AND organization_id = ?").bind(r.id, orgId));

  // Batch deletes in chunks of 80 statements (D1 safe batch size)
  for (let i = 0; i < deleteStmts.length; i += 80) {
    await env.DB.batch(deleteStmts.slice(i, i + 80));
  }

  if (backupData.settings) {
    await env.DB.prepare("UPDATE organizations SET debt_threshold = ?, receipt_terms = ?, logo_url = COALESCE(?, logo_url) WHERE id = ?")
      .bind(backupData.settings.debtThreshold ?? 5000, backupData.settings.receiptTerms ?? "", backupData.settings.logoUrl !== undefined ? backupData.settings.logoUrl : null, orgId).run();
  }

  await bumpOrgDataVersion(env, orgId);
  await logAudit(env, orgId, actor, "restore_backup", "استرجاع نسخة احتياطية كاملة بأمان");
  return jsonResponse({ success: true, message: "تم استرجاع النسخة الاحتياطية بنجاح!" });
}

// ================= Super-Admin Developer Control Panel (/api/superadmin/*) =================
async function handleSuperAdminRouter(request, url, env, ctx) {
  const path = url.pathname;
  const method = request.method;
  const ip = getClientIp(request);

  // Public Super-Admin Auth endpoints
  if (path === "/api/superadmin/auth/login" && method === "POST") {
    return await handleSuperAdminLogin(request, env, ip);
  }
  if (path === "/api/superadmin/auth/verify-2fa" && method === "POST") {
    return await handleSuperAdminVerify2FA(request, env, ip);
  }
  if (path === "/api/superadmin/auth/2fa-status" && method === "GET") {
    return await handleSuperAdmin2FAStatus(request, url, env, ip);
  }
  if (path === "/api/superadmin/auth/logout" && method === "POST") {
    return await handleSuperAdminLogout(request, env);
  }

  // Protected Super-Admin Session Gate
  const saSession = await getSuperAdminSession(request, env);
  if (!saSession) {
    return jsonResponse({ success: false, error: "غير مصرح. يرجى تسجيل الدخول إلى لوحة المطور." }, 401);
  }
  const adminUser = saSession.username;

  if (path === "/api/superadmin/auth/me" && method === "GET") {
    return jsonResponse({ success: true, admin: { username: adminUser, expiresAt: saSession.expires_at } });
  }

  // Overview KPIs
  if (path === "/api/superadmin/overview" && method === "GET") {
    const orgs = (await env.DB.prepare("SELECT id, name, username, package_id, status, subscription_end, created_at FROM organizations").all()).results || [];
    const stuCountsRaw = (await env.DB.prepare("SELECT organization_id, COUNT(*) as c FROM students GROUP BY organization_id").all()).results || [];
    const stuCountMap = {};
    let totalStudents = 0;
    for (const r of stuCountsRaw) { stuCountMap[String(r.organization_id)] = Number(r.c); totalStudents += Number(r.c); }

    const pkgs = (await env.DB.prepare("SELECT * FROM packages ORDER BY max_students ASC").all()).results || [];
    const pkgMap = {};
    for (const p of pkgs) pkgMap[String(p.id)] = p;

    const nowMs = Date.now();
    const sevenDaysMs = 7 * 86400000;
    let activeCount = 0, trialCount = 0, expiredCount = 0, blockedCount = 0;
    const expiringSoon = [], nearCapacity = [];

    for (const o of orgs) {
      const endMs = o.subscription_end ? new Date(o.subscription_end).getTime() : 0;
      const isExp = o.status === "expired" || (endMs > 0 && endMs < nowMs && o.status !== "blocked");
      if (o.status === "blocked") blockedCount++;
      else if (isExp) expiredCount++;
      else if (o.status === "trial") trialCount++;
      else activeCount++;

      if (!isExp && o.status !== "blocked" && endMs > nowMs && (endMs - nowMs) <= sevenDaysMs) {
        expiringSoon.push({ id: o.id, name: o.name, username: o.username, package_id: o.package_id, subscription_end: o.subscription_end, daysLeft: Math.ceil((endMs - nowMs) / 86400000) });
      }
      const maxS = Number(pkgMap[String(o.package_id)]?.max_students) || 50;
      const usedS = stuCountMap[String(o.id)] || 0;
      if (maxS > 0 && (usedS / maxS) >= 0.85) {
        nearCapacity.push({ id: o.id, name: o.name, used: usedS, max: maxS, pct: Math.round((usedS / maxS) * 100) });
      }
    }

    const pendingUpgrades = (await env.DB.prepare("SELECT COUNT(*) as c FROM upgrade_requests WHERE status = 'pending'").first())?.c || 0;
    const unusedCodes = (await env.DB.prepare("SELECT COUNT(*) as c FROM activation_codes WHERE is_used = 0").first())?.c || 0;
    const totalTx = (await env.DB.prepare("SELECT COUNT(*) as c FROM transactions").first())?.c || 0;
    const totalAtt = (await env.DB.prepare("SELECT COUNT(*) as c FROM attendance").first())?.c || 0;
    const qrAtt = (await env.DB.prepare("SELECT COUNT(*) as c FROM attendance WHERE recorded_by = 'qr_scanner'").first())?.c || 0;
    const recentAudit = (await env.DB.prepare("SELECT * FROM superadmin_audit_logs ORDER BY id DESC LIMIT 12").all()).results || [];

    return jsonResponse({
      success: true,
      kpis: { totalOrgs: orgs.length, activeCount, trialCount, expiredCount, blockedCount, totalStudents, pendingUpgrades, unusedCodes, totalTx, totalAtt, qrAtt },
      expiringSoon: expiringSoon.sort((a, b) => a.daysLeft - b.daysLeft).slice(0, 10),
      nearCapacity: nearCapacity.sort((a, b) => b.pct - a.pct).slice(0, 10),
      recentAudit
    });
  }

  // Organizations List
  if (path === "/api/superadmin/orgs" && method === "GET") {
    const search = (url.searchParams.get("q") || "").trim().toLowerCase();
    const statusFilter = (url.searchParams.get("status") || "all").trim();
    const pkgFilter = (url.searchParams.get("pkg") || "all").trim();
    const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10));
    const pageSize = 20;

    const allOrgs = (await env.DB.prepare("SELECT id, name, admin_name, username, package_id, status, subscription_start, subscription_end, data_version, created_at FROM organizations ORDER BY id DESC").all()).results || [];
    const stuCountsRaw = (await env.DB.prepare("SELECT organization_id, COUNT(*) as c FROM students GROUP BY organization_id").all()).results || [];
    const sessCountsRaw = (await env.DB.prepare("SELECT organization_id, COUNT(*) as c FROM sessions WHERE datetime(expires_at) > datetime('now') GROUP BY organization_id").all()).results || [];
    const stuMap = {}, sessMap = {};
    for (const r of stuCountsRaw) stuMap[String(r.organization_id)] = Number(r.c);
    for (const r of sessCountsRaw) sessMap[String(r.organization_id)] = Number(r.c);

    const filtered = allOrgs.filter(o => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (pkgFilter !== "all" && String(o.package_id) !== pkgFilter) return false;
      if (search && !`${o.name || ""} ${o.username || ""} ${o.admin_name || ""} ${o.id}`.toLowerCase().includes(search)) return false;
      return true;
    }).map(o => ({
      ...o,
      studentsCount: stuMap[String(o.id)] || 0,
      activeSessionsCount: sessMap[String(o.id)] || 0
    }));

    const total = filtered.length;
    const start = (page - 1) * pageSize;
    return jsonResponse({ success: true, total, page, pageSize, orgs: filtered.slice(start, start + pageSize) });
  }

  // Create Organization
  if (path === "/api/superadmin/orgs" && method === "POST") {
    const body = await request.json().catch(() => ({}));
    const orgName = String(body.name || "").trim().slice(0, 100);
    const adminName = String(body.adminName || orgName).trim().slice(0, 100);
    const pkgId = String(body.packageId || "starter").trim();
    const days = Math.max(1, parseInt(body.days || "30", 10));
    const status = ["active", "trial"].includes(body.status) ? body.status : (days <= 14 ? "trial" : "active");
    const customUser = String(body.username || "").trim().toLowerCase().replace(/[^a-z0-9_.-]/g, "");
    const username = customUser || ("org_" + generateRandomHex(3).toLowerCase());
    const plainPwd = (body.password && String(body.password).length >= 6) ? String(body.password) : generateRandomHex(5);
    if (!orgName) return jsonResponse({ success: false, error: "اسم المؤسسة مطلوب" }, 400);

    const exists = await env.DB.prepare("SELECT id FROM organizations WHERE LOWER(username) = LOWER(?)").bind(username).first();
    if (exists) return jsonResponse({ success: false, error: "اسم المستخدم مستخدم مسبقاً" }, 409);

    const salt = generateRandomHex(16);
    const hash = await hashPassword(plainPwd, salt);
    const nowIso = new Date().toISOString();
    const endDate = new Date(Date.now() + days * 86400000).toISOString();
    const newOrgId = await generateNextOrgId(env);

    await env.DB.prepare(`
      INSERT INTO organizations (id, name, admin_name, username, password_hash, password_salt, package_id, status, subscription_start, subscription_end, debt_threshold, receipt_terms, data_version)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 5000, '', 1)
    `).bind(newOrgId, orgName, adminName, username, hash, salt, pkgId, status, nowIso, endDate).run();

    await logSuperAdminAudit(env, adminUser, "web_admin", "org_create", newOrgId, `إنشاء مؤسسة: ${orgName} (${pkgId}, ${days}d)`, ip);
    if (env.TELEGRAM_BOT_TOKEN && env.ADMIN_TELEGRAM_ID && ctx) {
      ctx.waitUntil(sendTelegramMessage(env.TELEGRAM_BOT_TOKEN, env.ADMIN_TELEGRAM_ID, `🏢 *تم إنشاء مؤسسة جديدة من لوحة /admin*\n\nالاسم: *${orgName}*\nالمستخدم: \`${username}\`\nالباقة: *${pkgId}*\nحتى: \`${endDate.slice(0, 10)}\``).catch(() => {}));
    }

    return jsonResponse({
      success: true,
      org: { id: newOrgId, name: orgName, adminName, username, password: plainPwd, packageId: pkgId, status, subscriptionEnd: endDate }
    });
  }

  // Organization Detail / Update / Delete / Devices / Sessions
  const orgDetailMatch = path.match(/^\/api\/superadmin\/orgs\/([^/]+)$/);
  if (orgDetailMatch) {
    const targetId = decodeURIComponent(orgDetailMatch[1]);
    if (method === "GET") {
      const org = await env.DB.prepare("SELECT id, name, admin_name, username, package_id, status, subscription_start, subscription_end, debt_threshold, logo_url, data_version FROM organizations WHERE id = ?").bind(targetId).first();
      if (!org) return jsonResponse({ success: false, error: "المؤسسة غير موجودة" }, 404);
      const studentsCount = (await env.DB.prepare("SELECT COUNT(*) as c FROM students WHERE organization_id = ?").bind(targetId).first())?.c || 0;
      const classesCount = (await env.DB.prepare("SELECT COUNT(*) as c FROM classes WHERE organization_id = ?").bind(targetId).first())?.c || 0;
      const txCount = (await env.DB.prepare("SELECT COUNT(*) as c FROM transactions WHERE organization_id = ?").bind(targetId).first())?.c || 0;
      const devices = (await env.DB.prepare("SELECT id, device_name, ip_address, status, approved_at FROM devices WHERE organization_id = ? ORDER BY approved_at DESC").bind(targetId).all()).results || [];
      const sessions = (await env.DB.prepare("SELECT id, device_id, actor_name, user_role, ip_address, expires_at FROM sessions WHERE organization_id = ? AND datetime(expires_at) > datetime('now') ORDER BY expires_at DESC").bind(targetId).all()).results || [];
      const overrides = (await env.DB.prepare("SELECT feature_key, is_enabled FROM organization_features WHERE organization_id = ?").bind(targetId).all()).results || [];
      const overrideMap = {};
      for (const ov of overrides) overrideMap[ov.feature_key] = !!ov.is_enabled;
      const pkgFeats = ((await env.DB.prepare("SELECT feature_key FROM package_features WHERE package_id = ?").bind(org.package_id).all()).results || []).map(r => r.feature_key);
      return jsonResponse({ success: true, org, stats: { studentsCount, classesCount, txCount }, devices, sessions, featureOverrides: overrideMap, packageFeatures: pkgFeats, allFeatures: ALL_PACKAGE_FEATURES });
    }
    if (method === "PUT") {
      const org = await env.DB.prepare("SELECT * FROM organizations WHERE id = ?").bind(targetId).first();
      if (!org) return jsonResponse({ success: false, error: "المؤسسة غير موجودة" }, 404);
      const body = await request.json().catch(() => ({}));
      const changes = [];

      let nextName = org.name, nextAdmin = org.admin_name, nextPkg = org.package_id, nextStatus = org.status, nextEnd = org.subscription_end;
      if (body.name) { nextName = String(body.name).trim().slice(0, 100); changes.push(`الاسم=${nextName}`); }
      if (body.adminName !== undefined) { nextAdmin = String(body.adminName).trim().slice(0, 100); }
      if (body.packageId) { nextPkg = String(body.packageId).trim(); changes.push(`الباقة=${nextPkg}`); }
      if (body.status && ["active", "trial", "expired", "blocked"].includes(body.status)) { nextStatus = body.status; changes.push(`الحالة=${nextStatus}`); }
      if (body.extendDays && Number(body.extendDays) > 0) {
        const base = (org.subscription_end && new Date(org.subscription_end).getTime() > Date.now()) ? new Date(org.subscription_end) : new Date();
        base.setDate(base.getDate() + parseInt(body.extendDays, 10));
        nextEnd = base.toISOString();
        if (nextStatus === "expired") nextStatus = "active";
        changes.push(`تمديد=${body.extendDays} يوم`);
      } else if (body.subscriptionEnd) {
        const d = new Date(body.subscriptionEnd);
        if (!Number.isNaN(d.getTime())) { nextEnd = d.toISOString(); changes.push(`انتهاء=${nextEnd.slice(0, 10)}`); }
      }

      await env.DB.prepare("UPDATE organizations SET name=?, admin_name=?, package_id=?, status=?, subscription_end=?, data_version=COALESCE(data_version,1)+1 WHERE id=?")
        .bind(nextName, nextAdmin, nextPkg, nextStatus, nextEnd, targetId).run();

      if (body.resetPassword && String(body.resetPassword).length >= 6) {
        const salt = generateRandomHex(16);
        const hash = await hashPassword(String(body.resetPassword), salt);
        await env.DB.prepare("UPDATE organizations SET password_hash=?, password_salt=? WHERE id=?").bind(hash, salt, targetId).run();
        await env.DB.prepare("DELETE FROM sessions WHERE organization_id = ?").bind(targetId).run();
        changes.push("إعادة تعيين كلمة المرور");
      }

      if (body.featureOverrides && typeof body.featureOverrides === "object") {
        for (const [fkey, val] of Object.entries(body.featureOverrides)) {
          if (!ALL_PACKAGE_FEATURES.some(f => f.key === fkey)) continue;
          if (val === null || val === "inherit") {
            await env.DB.prepare("DELETE FROM organization_features WHERE organization_id = ? AND feature_key = ?").bind(targetId, fkey).run();
          } else {
            await env.DB.prepare("INSERT OR REPLACE INTO organization_features (organization_id, feature_key, is_enabled) VALUES (?, ?, ?)").bind(targetId, fkey, val ? 1 : 0).run();
          }
        }
        changes.push("تحديث استثناءات الميزات");
      }

      if (nextStatus === "blocked") {
        await env.DB.prepare("DELETE FROM sessions WHERE organization_id = ?").bind(targetId).run();
      }
      await logSuperAdminAudit(env, adminUser, "web_admin", "org_update", targetId, changes.join(" | ") || "تحديث بيانات", ip);
      return jsonResponse({ success: true, subscriptionEnd: nextEnd, status: nextStatus, packageId: nextPkg });
    }
    if (method === "DELETE") {
      const org = await env.DB.prepare("SELECT name FROM organizations WHERE id = ?").bind(targetId).first();
      if (!org) return jsonResponse({ success: false, error: "المؤسسة غير موجودة" }, 404);
      const tables = [
        "student_classes", "attendance", "transactions", "deleted_debts", "student_grades",
        "event_participants", "event_supervisors", "org_events", "class_schedules",
        "students", "classes", "staff", "org_users", "audit_logs", "sessions", "devices",
        "organization_features", "registration_requests", "remote_scanner_events",
        "remote_scanner_sessions", "billing_cycles", "notification_logs", "upgrade_requests"
      ];
      const stmts = tables.map(t => env.DB.prepare(`DELETE FROM ${t} WHERE organization_id = ?`).bind(targetId));
      stmts.push(env.DB.prepare("DELETE FROM organizations WHERE id = ?").bind(targetId));
      await env.DB.batch(stmts);
      await logSuperAdminAudit(env, adminUser, "web_admin", "org_delete", targetId, `حذف نهائي للمؤسسة: ${org.name}`, ip);
      return jsonResponse({ success: true });
    }
  }

  const revokeMatch = path.match(/^\/api\/superadmin\/orgs\/([^/]+)\/revoke-sessions$/);
  if (revokeMatch && method === "POST") {
    const targetId = decodeURIComponent(revokeMatch[1]);
    await env.DB.prepare("DELETE FROM sessions WHERE organization_id = ?").bind(targetId).run();
    await logSuperAdminAudit(env, adminUser, "web_admin", "org_revoke_sessions", targetId, "تسجيل خروج إجباري لجميع الجلسات", ip);
    return jsonResponse({ success: true });
  }

  const devToggleMatch = path.match(/^\/api\/superadmin\/orgs\/([^/]+)\/devices\/([^/]+)\/toggle$/);
  if (devToggleMatch && method === "POST") {
    const targetId = decodeURIComponent(devToggleMatch[1]);
    const devId = decodeURIComponent(devToggleMatch[2]);
    const dev = await env.DB.prepare("SELECT status FROM devices WHERE id = ? AND organization_id = ?").bind(devId, targetId).first();
    if (!dev) return jsonResponse({ success: false, error: "الجهاز غير موجود" }, 404);
    const nextStatus = dev.status === "blocked" ? "approved" : "blocked";
    await env.DB.prepare("UPDATE devices SET status = ? WHERE id = ? AND organization_id = ?").bind(nextStatus, devId, targetId).run();
    if (nextStatus === "blocked") await env.DB.prepare("DELETE FROM sessions WHERE device_id = ? AND organization_id = ?").bind(devId, targetId).run();
    await logSuperAdminAudit(env, adminUser, "web_admin", "device_toggle", targetId, `${nextStatus === "blocked" ? "حظر" : "تفعيل"} جهاز ${devId}`, ip);
    return jsonResponse({ success: true, status: nextStatus });
  }

  // Upgrade Requests Inbox
  if (path === "/api/superadmin/upgrade-requests" && method === "GET") {
    const rows = (await env.DB.prepare("SELECT * FROM upgrade_requests ORDER BY CASE WHEN status='pending' THEN 0 ELSE 1 END, id DESC LIMIT 100").all()).results || [];
    return jsonResponse({ success: true, requests: rows });
  }

  const upgResolveMatch = path.match(/^\/api\/superadmin\/upgrade-requests\/(\d+)\/resolve$/);
  if (upgResolveMatch && method === "POST") {
    const reqId = Number(upgResolveMatch[1]);
    const body = await request.json().catch(() => ({}));
    const action = body.action === "reject" ? "reject" : "approve";
    const extendDays = Math.max(0, parseInt(body.extendDays || "0", 10));
    const result = await resolveUpgradeRequestCore(env, reqId, action, extendDays, adminUser, "web_admin", ip);
    if (!result.ok) return jsonResponse({ success: false, error: result.error }, result.status || 400);
    if (env.TELEGRAM_BOT_TOKEN && env.ADMIN_TELEGRAM_ID && ctx) {
      ctx.waitUntil(sendTelegramMessage(env.TELEGRAM_BOT_TOKEN, env.ADMIN_TELEGRAM_ID, `🌐 *تحديث من /admin:* ${result.summary}`).catch(() => {}));
    }
    return jsonResponse({ success: true, status: result.newStatus, summary: result.summary });
  }

  // Packages & Feature Matrix
  if (path === "/api/superadmin/packages") {
    if (method === "GET") {
      const pkgs = (await env.DB.prepare("SELECT * FROM packages ORDER BY max_students ASC").all()).results || [];
      const pf = (await env.DB.prepare("SELECT package_id, feature_key FROM package_features").all()).results || [];
      const orgCounts = (await env.DB.prepare("SELECT package_id, COUNT(*) as c FROM organizations GROUP BY package_id").all()).results || [];
      const countMap = {};
      for (const r of orgCounts) countMap[String(r.package_id)] = Number(r.c);
      const featMap = {};
      for (const r of pf) { if (!featMap[r.package_id]) featMap[r.package_id] = []; featMap[r.package_id].push(r.feature_key); }
      return jsonResponse({
        success: true,
        allFeatures: ALL_PACKAGE_FEATURES,
        packages: pkgs.map(p => ({ ...p, max_students: Number(p.max_students), orgsCount: countMap[String(p.id)] || 0, features: featMap[p.id] || [] }))
      });
    }
    if (method === "POST") {
      const body = await request.json().catch(() => ({}));
      const pkgId = String(body.id || "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
      const nameAr = String(body.name_ar || "").trim();
      const maxStudents = Math.max(1, parseInt(body.max_students || "50", 10));
      const priceLabel = String(body.price_label || "").trim().slice(0, 60);
      const descAr = String(body.description_ar || "").trim().slice(0, 240);
      const features = Array.isArray(body.features) ? body.features.filter(f => ALL_PACKAGE_FEATURES.some(x => x.key === f)) : null;
      if (!pkgId || !nameAr) return jsonResponse({ success: false, error: "معرّف الباقة واسمها مطلوبان" }, 400);

      await env.DB.prepare("INSERT INTO packages (id, name_ar, max_students, price_label, description_ar) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, max_students=excluded.max_students, price_label=excluded.price_label, description_ar=excluded.description_ar")
        .bind(pkgId, nameAr, maxStudents, priceLabel, descAr).run();
      if (features !== null) {
        await env.DB.prepare("DELETE FROM package_features WHERE package_id = ?").bind(pkgId).run();
        for (const fk of features) {
          await env.DB.prepare("INSERT OR IGNORE INTO package_features (package_id, feature_key) VALUES (?, ?)").bind(pkgId, fk).run();
        }
      }
      await logSuperAdminAudit(env, adminUser, "web_admin", "package_save", null, `حفظ باقة ${pkgId} (${nameAr} / ${maxStudents})`, ip);
      return jsonResponse({ success: true });
    }
  }

  const pkgDelMatch = path.match(/^\/api\/superadmin\/packages\/([^/]+)$/);
  if (pkgDelMatch && method === "DELETE") {
    const pkgId = decodeURIComponent(pkgDelMatch[1]);
    const used = (await env.DB.prepare("SELECT COUNT(*) as c FROM organizations WHERE package_id = ?").bind(pkgId).first())?.c || 0;
    if (used > 0) return jsonResponse({ success: false, error: `لا يمكن حذف الباقة لأنها مرتبطة بـ ${used} مؤسسات.` }, 409);
    await env.DB.batch([
      env.DB.prepare("DELETE FROM package_features WHERE package_id = ?").bind(pkgId),
      env.DB.prepare("DELETE FROM packages WHERE id = ?").bind(pkgId)
    ]);
    await logSuperAdminAudit(env, adminUser, "web_admin", "package_delete", null, `حذف باقة ${pkgId}`, ip);
    return jsonResponse({ success: true });
  }

  // Activation Codes Factory
  if (path === "/api/superadmin/codes" && method === "GET") {
    const rows = (await env.DB.prepare("SELECT c.*, o.name as org_name FROM activation_codes c LEFT JOIN organizations o ON CAST(o.id AS TEXT) = CAST(c.used_by_org_id AS TEXT) ORDER BY c.created_at DESC LIMIT 200").all()).results || [];
    return jsonResponse({ success: true, codes: rows });
  }

  if (path === "/api/superadmin/codes/generate" && method === "POST") {
    const body = await request.json().catch(() => ({}));
    const pkgId = String(body.packageId || "standard").trim();
    const days = Math.max(1, Math.min(3650, parseInt(body.days || "30", 10)));
    const count = Math.max(1, Math.min(50, parseInt(body.count || "1", 10)));
    const pkg = await env.DB.prepare("SELECT id FROM packages WHERE id = ?").bind(pkgId).first();
    if (!pkg) return jsonResponse({ success: false, error: "الباقة غير موجودة" }, 404);

    const shortPkg = pkgId.slice(0, 4).toUpperCase().replace(/[^A-Z0-9]/g, "X");
    const generated = [];
    const stmts = [];
    for (let i = 0; i < count; i++) {
      const code = `MASEER-${shortPkg}-${days}D-${generateRandomHex(3).toUpperCase()}`;
      generated.push({ code, package_id: pkgId, duration_days: days });
      stmts.push(env.DB.prepare("INSERT INTO activation_codes (code, package_id, duration_days, is_used, created_at) VALUES (?, ?, ?, 0, datetime('now'))").bind(code, pkgId, days));
    }
    await env.DB.batch(stmts);
    await logSuperAdminAudit(env, adminUser, "web_admin", "codes_generate", null, `توليد ${count} كود لباقة ${pkgId} (${days} يوم)`, ip);
    return jsonResponse({ success: true, codes: generated });
  }

  const codeDelMatch = path.match(/^\/api\/superadmin\/codes\/([^/]+)$/);
  if (codeDelMatch && method === "DELETE") {
    const code = decodeURIComponent(codeDelMatch[1]);
    await env.DB.prepare("DELETE FROM activation_codes WHERE code = ? AND is_used = 0").bind(code).run();
    await logSuperAdminAudit(env, adminUser, "web_admin", "code_delete", null, `حذف كود ${code}`, ip);
    return jsonResponse({ success: true });
  }

  // Targeted Broadcasts
  if (path === "/api/superadmin/broadcasts") {
    if (method === "GET") {
      const rows = (await env.DB.prepare("SELECT * FROM system_broadcasts ORDER BY id DESC LIMIT 50").all()).results || [];
      return jsonResponse({ success: true, broadcasts: rows });
    }
    if (method === "POST") {
      const body = await request.json().catch(() => ({}));
      const message = String(body.message || "").trim().slice(0, 400);
      const kind = ["info", "warning", "maintenance"].includes(body.kind) ? body.kind : "info";
      const targetOrgId = body.targetOrgId ? String(body.targetOrgId).trim() : null;
      const targetPkgId = body.targetPackageId ? String(body.targetPackageId).trim() : null;
      const expiresAt = body.expiresAt ? String(body.expiresAt).trim() : null;
      if (!message) return jsonResponse({ success: false, error: "نص الإعلان مطلوب" }, 400);

      if (!targetOrgId && !targetPkgId) {
        await env.DB.prepare("UPDATE system_broadcasts SET is_active = 0 WHERE target_org_id IS NULL AND target_package_id IS NULL").run();
      }
      const res = await env.DB.prepare("INSERT INTO system_broadcasts (message, kind, target_org_id, target_package_id, expires_at, is_active, created_at) VALUES (?, ?, ?, ?, ?, 1, datetime('now'))")
        .bind(message, kind, targetOrgId, targetPkgId, expiresAt).run();
      await logSuperAdminAudit(env, adminUser, "web_admin", "broadcast_create", targetOrgId, message.slice(0, 120), ip);
      return jsonResponse({ success: true, id: Number(res.meta.last_row_id) });
    }
  }

  const bcDelMatch = path.match(/^\/api\/superadmin\/broadcasts\/(\d+)$/);
  if (bcDelMatch && method === "DELETE") {
    await env.DB.prepare("UPDATE system_broadcasts SET is_active = 0 WHERE id = ?").bind(Number(bcDelMatch[1])).run();
    await logSuperAdminAudit(env, adminUser, "web_admin", "broadcast_disable", null, `إيقاف إعلان #${bcDelMatch[1]}`, ip);
    return jsonResponse({ success: true });
  }

  // App Releases (EXE / APK auto-update notices)
  if (path === "/api/superadmin/releases") {
    if (method === "GET") {
      return jsonResponse({ success: true, releases: await getLatestReleases(env) });
    }
    if (method === "POST") {
      const body = await request.json().catch(() => ({}));
      const platform = ["windows", "android"].includes(body.platform) ? body.platform : null;
      const version = String(body.version || "").trim().slice(0, 30);
      const downloadUrl = String(body.downloadUrl || "").trim().slice(0, 400);
      const notes = String(body.releaseNotes || "").trim().slice(0, 500);
      const isMandatory = body.isMandatory ? 1 : 0;
      if (!platform || !version || !/^https?:\/\//i.test(downloadUrl)) {
        return jsonResponse({ success: false, error: "المنصة والإصدار ورابط https صالح مطلوبة" }, 400);
      }
      await env.DB.prepare("INSERT OR REPLACE INTO app_releases (platform, version, download_url, release_notes, is_mandatory, updated_at) VALUES (?, ?, ?, ?, ?, datetime('now'))")
        .bind(platform, version, downloadUrl, notes, isMandatory).run();
      await logSuperAdminAudit(env, adminUser, "web_admin", "release_update", null, `${platform} v${version}`, ip);
      return jsonResponse({ success: true });
    }
  }

  // Security & Bot Health
  if (path === "/api/superadmin/security" && method === "GET") {
    const auditLogs = (await env.DB.prepare("SELECT * FROM superadmin_audit_logs ORDER BY id DESC LIMIT 120").all()).results || [];
    const lockouts = (await env.DB.prepare("SELECT * FROM login_attempts ORDER BY last_attempt DESC LIMIT 50").all()).results || [];
    const activeSessions = (await env.DB.prepare("SELECT id, username, ip_address, user_agent, created_at, expires_at FROM superadmin_sessions WHERE datetime(expires_at) > datetime('now') ORDER BY created_at DESC").all()).results || [];
    const tables = ["organizations", "students", "classes", "staff", "attendance", "transactions", "activation_codes", "upgrade_requests"];
    const tableCounts = {};
    for (const tb of tables) {
      try { tableCounts[tb] = (await env.DB.prepare(`SELECT COUNT(*) as c FROM ${tb}`).first())?.c || 0; } catch (e) { tableCounts[tb] = 0; }
    }
    return jsonResponse({
      success: true,
      auditLogs,
      lockouts,
      activeSessions,
      tableCounts,
      telegram: {
        hasBotToken: !!env.TELEGRAM_BOT_TOKEN,
        hasAdminId: !!env.ADMIN_TELEGRAM_ID,
        hasWebhookSecret: !!env.TELEGRAM_WEBHOOK_SECRET,
        twoFactorEnabled: String(env.SUPER_ADMIN_2FA || "true").toLowerCase() !== "false"
      }
    });
  }

  if (path === "/api/superadmin/security/clear-lockouts" && method === "POST") {
    await env.DB.prepare("DELETE FROM login_attempts").run();
    await logSuperAdminAudit(env, adminUser, "web_admin", "clear_lockouts", null, "مسح جميع محاولات القفل", ip);
    return jsonResponse({ success: true });
  }

  if (path === "/api/superadmin/telegram/test" && method === "POST") {
    if (!env.TELEGRAM_BOT_TOKEN || !env.ADMIN_TELEGRAM_ID) {
      return jsonResponse({ success: false, error: "TELEGRAM_BOT_TOKEN أو ADMIN_TELEGRAM_ID غير مضبوطين." }, 400);
    }
    const ok = await sendTelegramMessage(env.TELEGRAM_BOT_TOKEN, env.ADMIN_TELEGRAM_ID, `✅ *اختبار الاتصال ناجح!*\nتم إرسال هذه الرسالة من لوحة المطور \`/admin\` بتاريخ ${new Date().toLocaleString("ar-DZ")}.`);
    return jsonResponse({ success: ok, error: ok ? undefined : "تعذر الإرسال عبر Telegram API" }, ok ? 200 : 502);
  }

  if (path === "/api/superadmin/telegram/setup-webhook" && method === "POST") {
    if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_WEBHOOK_SECRET) {
      return jsonResponse({ success: false, error: "تأكد من ضبط TELEGRAM_BOT_TOKEN و TELEGRAM_WEBHOOK_SECRET في أسرار Cloudflare." }, 400);
    }
    const webhookUrl = `${url.origin}/webhook/telegram`;
    const resp = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/setWebhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: webhookUrl, secret_token: env.TELEGRAM_WEBHOOK_SECRET, allowed_updates: ["message", "callback_query"] })
    });
    const data = await resp.json().catch(() => ({}));
    if (!data.ok) return jsonResponse({ success: false, error: data.description || "فشل تسجيل Webhook" }, 502);
    await logSuperAdminAudit(env, adminUser, "web_admin", "telegram_webhook_setup", null, `Webhook -> ${webhookUrl}`, ip);
    return jsonResponse({ success: true, webhookUrl });
  }

  return jsonResponse({ success: false, error: "Super-admin endpoint not found" }, 404);
}

async function verifySuperAdminCredentials(username, password, env) {
  const expectedUser = String(env.SUPER_ADMIN_USERNAME || "").trim();
  if (!expectedUser) return { ok: false, error: "لم يتم ضبط متغيرات دخول المطور (SUPER_ADMIN_USERNAME) في Cloudflare Secrets." };
  if (!timingSafeEqualStr(username.toLowerCase(), expectedUser.toLowerCase())) return { ok: false, error: "بيانات الدخول غير صحيحة" };

  if (env.SUPER_ADMIN_PASSWORD_HASH && env.SUPER_ADMIN_PASSWORD_SALT) {
    const computed = await hashPassword(password, String(env.SUPER_ADMIN_PASSWORD_SALT));
    return timingSafeEqualStr(computed, String(env.SUPER_ADMIN_PASSWORD_HASH))
      ? { ok: true, username: expectedUser }
      : { ok: false, error: "بيانات الدخول غير صحيحة" };
  }
  if (env.SUPER_ADMIN_PASSWORD) {
    return timingSafeEqualStr(password, String(env.SUPER_ADMIN_PASSWORD))
      ? { ok: true, username: expectedUser }
      : { ok: false, error: "بيانات الدخول غير صحيحة" };
  }
  return { ok: false, error: "لم يتم ضبط كلمة مرور المطور في Cloudflare Secrets." };
}

async function issueSuperAdminSessionResponse(env, username, request, ip) {
  const sessionId = generateRandomHex(28);
  const expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(); // 12h admin session
  const ua = (request.headers.get("User-Agent") || "").slice(0, 240);
  await env.DB.prepare("INSERT INTO superadmin_sessions (id, username, ip_address, user_agent, created_at, expires_at) VALUES (?, ?, ?, ?, datetime('now'), ?)")
    .bind(sessionId, username, ip, ua, expiresAt).run();
  await logSuperAdminAudit(env, username, "web_admin", "sa_login", null, "تسجيل دخول ناجح إلى لوحة /admin", ip);
  const resp = jsonResponse({ success: true, token: sessionId, admin: { username, expiresAt } });
  resp.headers.set("Set-Cookie", `maseer_sa_session=${sessionId}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=43200`);
  return resp;
}

async function handleSuperAdminLogin(request, env, ip) {
  if (!(await checkRateLimit(env, `sa_login:${ip}`, 8, 900))) {
    return jsonResponse({ success: false, error: "تم قفل محاولات دخول المطور مؤقتاً (15 دقيقة)." }, 429);
  }
  const body = await request.json().catch(() => ({}));
  const username = String(body.username || "").trim();
  const password = String(body.password || "");
  if (!username || !password) return jsonResponse({ success: false, error: "اسم المستخدم وكلمة المرور مطلوبان" }, 400);

  const check = await verifySuperAdminCredentials(username, password, env);
  if (!check.ok) {
    await logSuperAdminAudit(env, username, "web_admin", "sa_login_failed", null, check.error, ip);
    return jsonResponse({ success: false, error: check.error }, check.error.includes("Secrets") ? 503 : 401);
  }

  const twoFactorEnabled = String(env.SUPER_ADMIN_2FA || "true").toLowerCase() !== "false";
  if (twoFactorEnabled && env.TELEGRAM_BOT_TOKEN && env.ADMIN_TELEGRAM_ID) {
    const challengeId = generateRandomHex(16);
    const otpCode = generateOtp6();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
    const ua = (request.headers.get("User-Agent") || "").slice(0, 120);
    await env.DB.prepare("INSERT INTO superadmin_2fa_challenges (id, username, otp_code, ip_address, user_agent, approved, rejected, consumed, attempts, created_at, expires_at) VALUES (?, ?, ?, ?, ?, 0, 0, 0, 0, datetime('now'), ?)")
      .bind(challengeId, check.username, otpCode, ip, ua, expiresAt).run();

    const msg = `🔐 *محاولة دخول إلى لوحة المطور /admin*\n\n` +
      `👤 المستخدم: \`${check.username}\`\n📍 IP: \`${ip}\`\n` +
      `🔢 رمز التحقق (OTP): \`${otpCode}\`\n⏳ صالح لمدة *5 دقائق*\n\n` +
      `يمكنك إدخال الرمز في الموقع أو الضغط على زر الموافقة أدناه:`;
    const kb = {
      inline_keyboard: [
        [{ text: "✅ موافقة فورية على الدخول", callback_data: `2fa_approve|${challengeId}` }],
        [{ text: "🚫 رفض (ليست أنا!)", callback_data: `2fa_reject|${challengeId}` }]
      ]
    };
    const sent = await sendTelegramMessage(env.TELEGRAM_BOT_TOKEN, env.ADMIN_TELEGRAM_ID, msg, kb);
    if (!sent) {
      return jsonResponse({ success: false, error: "تعذر إرسال رمز التحقق الثنائي إلى تيليجرام." }, 502);
    }
    return jsonResponse({ success: true, requires2FA: true, challengeId, expiresInSeconds: 300 });
  }

  return await issueSuperAdminSessionResponse(env, check.username, request, ip);
}

async function handleSuperAdminVerify2FA(request, env, ip) {
  const body = await request.json().catch(() => ({}));
  const challengeId = String(body.challengeId || "").trim();
  const code = String(body.code || "").trim();
  if (!challengeId || !/^\d{6}$/.test(code)) return jsonResponse({ success: false, error: "رمز التحقق غير صالح" }, 400);

  const ch = await env.DB.prepare("SELECT * FROM superadmin_2fa_challenges WHERE id = ? AND consumed = 0 AND rejected = 0 AND datetime(expires_at) > datetime('now')").bind(challengeId).first();
  if (!ch) return jsonResponse({ success: false, error: "انتهت صلاحية جلسة التحقق. يرجى إعادة المحاولة." }, 404);
  if ((Number(ch.attempts) || 0) >= 5) {
    await env.DB.prepare("UPDATE superadmin_2fa_challenges SET rejected = 1 WHERE id = ?").bind(challengeId).run();
    return jsonResponse({ success: false, error: "تم تجاوز المحاولات المسموحة." }, 429);
  }
  if (!timingSafeEqualStr(code, ch.otp_code)) {
    await env.DB.prepare("UPDATE superadmin_2fa_challenges SET attempts = attempts + 1 WHERE id = ?").bind(challengeId).run();
    return jsonResponse({ success: false, error: "رمز التحقق غير صحيح" }, 401);
  }
  await env.DB.prepare("UPDATE superadmin_2fa_challenges SET consumed = 1, approved = 1 WHERE id = ?").bind(challengeId).run();
  return await issueSuperAdminSessionResponse(env, ch.username, request, ip);
}

async function handleSuperAdmin2FAStatus(request, url, env, ip) {
  const challengeId = String(url.searchParams.get("challengeId") || "").trim();
  if (!challengeId) return jsonResponse({ success: false, error: "challengeId missing" }, 400);
  const ch = await env.DB.prepare("SELECT * FROM superadmin_2fa_challenges WHERE id = ?").bind(challengeId).first();
  if (!ch) return jsonResponse({ success: true, status: "expired" });
  if (ch.rejected) return jsonResponse({ success: true, status: "rejected" });
  if (ch.consumed) return jsonResponse({ success: true, status: "consumed" });
  if (new Date(ch.expires_at).getTime() <= Date.now()) return jsonResponse({ success: true, status: "expired" });
  if (ch.approved) {
    await env.DB.prepare("UPDATE superadmin_2fa_challenges SET consumed = 1 WHERE id = ?").bind(challengeId).run();
    return await issueSuperAdminSessionResponse(env, ch.username, request, ip);
  }
  return jsonResponse({ success: true, status: "pending" });
}

async function handleSuperAdminLogout(request, env) {
  const sa = await getSuperAdminSession(request, env);
  if (sa) await env.DB.prepare("DELETE FROM superadmin_sessions WHERE id = ?").bind(sa.id).run();
  const resp = jsonResponse({ success: true });
  resp.headers.set("Set-Cookie", "maseer_sa_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0");
  return resp;
}

async function resolveUpgradeRequestCore(env, reqId, action, extendDays, actorName, source, ip = "") {
  const reqRow = await env.DB.prepare("SELECT * FROM upgrade_requests WHERE id = ?").bind(reqId).first();
  if (!reqRow) return { ok: false, status: 404, error: "الطلب غير موجود" };
  if (reqRow.status !== "pending") return { ok: false, status: 409, error: "تمت معالجة هذا الطلب مسبقاً" };

  if (action === "approve") {
    const org = await getOrganization(reqRow.organization_id, env);
    if (!org) return { ok: false, status: 404, error: "المؤسسة غير موجودة" };
    let nextEnd = org.subscription_end;
    if (extendDays > 0) {
      const base = (org.subscription_end && new Date(org.subscription_end).getTime() > Date.now()) ? new Date(org.subscription_end) : new Date();
      base.setDate(base.getDate() + extendDays);
      nextEnd = base.toISOString();
    }
    await env.DB.batch([
      env.DB.prepare("UPDATE organizations SET package_id = ?, subscription_end = ?, status = 'active', data_version = COALESCE(data_version,1)+1 WHERE id = ?").bind(reqRow.target_package_id, nextEnd, org.id),
      env.DB.prepare("UPDATE upgrade_requests SET status = 'approved', resolved_by = ?, resolved_at = datetime('now') WHERE id = ?").bind(actorName, reqId)
    ]);
    const summary = `تمت الموافقة على ترقية *${org.name}* إلى باقة \`${reqRow.target_package_id}\`${extendDays > 0 ? ` (+${extendDays} يوم)` : ""}`;
    await logSuperAdminAudit(env, actorName, source, "upgrade_approve", org.id, summary, ip);
    return { ok: true, newStatus: "approved", summary };
  }

  await env.DB.prepare("UPDATE upgrade_requests SET status = 'rejected', resolved_by = ?, resolved_at = datetime('now') WHERE id = ?").bind(actorName, reqId).run();
  const summary = `تم رفض طلب ترقية *${reqRow.org_name || reqRow.organization_id}* (#${reqId})`;
  await logSuperAdminAudit(env, actorName, source, "upgrade_reject", reqRow.organization_id, summary, ip);
  return { ok: true, newStatus: "rejected", summary };
}

// ================= Hardened Telegram Bot Webhook (Synced with /admin) =================
async function handleTelegramWebhook(request, env, ctx) {
  const botToken = env.TELEGRAM_BOT_TOKEN;
  const adminId = String(env.ADMIN_TELEGRAM_ID || "").trim();
  const webhookSecret = String(env.TELEGRAM_WEBHOOK_SECRET || "").trim();

  if (!botToken || !adminId || !webhookSecret) {
    return new Response("Telegram webhook is not securely configured", { status: 503 });
  }

  // CRITICAL FIX: Strictly validate X-Telegram-Bot-Api-Secret-Token using constant-time compare
  const headerSecret = String(request.headers.get("X-Telegram-Bot-Api-Secret-Token") || "");
  if (!timingSafeEqualStr(headerSecret, webhookSecret)) {
    return new Response("Forbidden", { status: 403 });
  }

  const update = await request.json().catch(() => ({}));
  const message = update.message;
  const callbackQuery = update.callback_query;
  const senderId = String(message ? message.from?.id : callbackQuery ? callbackQuery.from?.id : "");
  const chatId = message ? message.chat?.id : callbackQuery ? callbackQuery.message?.chat?.id : null;

  if (!senderId || !timingSafeEqualStr(senderId, adminId)) {
    if (chatId) await sendTelegramMessage(botToken, chatId, "⛔ *عذراً، الوصول مرفوض.*\nأنت لست مصرحاً كمدير للنظام.");
    return new Response("OK", { status: 200 });
  }

  if (callbackQuery) {
    await handleTelegramCallback(callbackQuery, botToken, env);
    return new Response("OK", { status: 200 });
  }

  if (message && message.text) {
    const txt = String(message.text).trim();
    const chatKey = String(chatId);
    if (txt === "/cancel") {
      await env.DB.prepare("DELETE FROM telegram_admin_state WHERE chat_id = ?").bind(chatKey).run();
      await sendTelegramMessage(botToken, chatId, "تم إلغاء العملية.");
      await sendTelegramDashboard(botToken, chatId, env);
      return new Response("OK", { status: 200 });
    }

    const pending = await env.DB.prepare("SELECT * FROM telegram_admin_state WHERE chat_id = ?").bind(chatKey).first();
    if (pending && pending.pending_action && !txt.startsWith("/start")) {
      const targetId = pending.target_id;
      const action = pending.pending_action;

      if (action === "pkg_edit_max") {
        const num = parseInt(txt.replace(/[^\d]/g, ""), 10);
        if (!num || num < 1 || num > 1000000) { await sendTelegramMessage(botToken, chatId, "⚠️ أرسل رقماً صحيحاً بين `1` و `1000000` (أو `/cancel`)."); return new Response("OK", { status: 200 }); }
        await env.DB.prepare("UPDATE packages SET max_students = ? WHERE id = ?").bind(num, targetId).run();
        await env.DB.prepare("DELETE FROM telegram_admin_state WHERE chat_id = ?").bind(chatKey).run();
        await logSuperAdminAudit(env, "telegram_admin", "telegram", "pkg_edit_max", null, `${targetId} -> ${num}`);
        await sendTelegramMessage(botToken, chatId, `✅ *تم تحديث الحد الأقصى إلى ${num} طالب*`);
        await sendTelegramPackageView(botToken, chatId, targetId, env);
        return new Response("OK", { status: 200 });
      }
      if (action === "pkg_edit_name") {
        if (txt.length < 2 || txt.length > 80) { await sendTelegramMessage(botToken, chatId, "⚠️ الاسم بين حرفين و80 حرفاً."); return new Response("OK", { status: 200 }); }
        await env.DB.prepare("UPDATE packages SET name_ar = ? WHERE id = ?").bind(txt, targetId).run();
        await env.DB.prepare("DELETE FROM telegram_admin_state WHERE chat_id = ?").bind(chatKey).run();
        await logSuperAdminAudit(env, "telegram_admin", "telegram", "pkg_edit_name", null, `${targetId} -> ${txt}`);
        await sendTelegramMessage(botToken, chatId, `✅ *تم تحديث اسم الباقة إلى:* ${txt}`);
        await sendTelegramPackageView(botToken, chatId, targetId, env);
        return new Response("OK", { status: 200 });
      }
      if (action === "pkg_edit_price") {
        const val = txt === "-" ? "" : txt.slice(0, 60);
        await env.DB.prepare("UPDATE packages SET price_label = ? WHERE id = ?").bind(val, targetId).run();
        await env.DB.prepare("DELETE FROM telegram_admin_state WHERE chat_id = ?").bind(chatKey).run();
        await logSuperAdminAudit(env, "telegram_admin", "telegram", "pkg_edit_price", null, `${targetId} -> ${val}`);
        await sendTelegramMessage(botToken, chatId, `✅ *تم تحديث السعر بنجاح!*`);
        await sendTelegramPackageView(botToken, chatId, targetId, env);
        return new Response("OK", { status: 200 });
      }
      if (action === "pkg_edit_desc") {
        const val = txt === "-" ? "" : txt.slice(0, 220);
        await env.DB.prepare("UPDATE packages SET description_ar = ? WHERE id = ?").bind(val, targetId).run();
        await env.DB.prepare("DELETE FROM telegram_admin_state WHERE chat_id = ?").bind(chatKey).run();
        await logSuperAdminAudit(env, "telegram_admin", "telegram", "pkg_edit_desc", null, `${targetId}`);
        await sendTelegramMessage(botToken, chatId, `✅ *تم تحديث وصف الباقة بنجاح!*`);
        await sendTelegramPackageView(botToken, chatId, targetId, env);
        return new Response("OK", { status: 200 });
      }
      if (action === "org_create_name") {
        const orgName = txt.slice(0, 80);
        if (orgName.length < 2) { await sendTelegramMessage(botToken, chatId, "⚠️ أدخل اسم مؤسسة صالح (أو /cancel)."); return new Response("OK", { status: 200 }); }
        await env.DB.prepare("INSERT INTO telegram_admin_state (chat_id, pending_action, target_id, updated_at) VALUES (?, 'org_create_pkg', ?, datetime('now')) ON CONFLICT(chat_id) DO UPDATE SET pending_action=excluded.pending_action, target_id=excluded.target_id, updated_at=excluded.updated_at")
          .bind(chatKey, orgName).run();
        const pkgs = (await env.DB.prepare("SELECT id, name_ar, max_students FROM packages ORDER BY max_students ASC").all()).results || [];
        const buttons = pkgs.map(p => ([{ text: `📦 ${p.name_ar || p.id} (${p.max_students} طالب)`, callback_data: `org_create_pkg|${p.id}` }]));
        buttons.push([{ text: "❌ إلغاء", callback_data: "refresh_dash" }]);
        await sendTelegramMessage(botToken, chatId, `🏢 اسم المؤسسة: *${orgName}*\n\nاختر الباقة الآن:`, { inline_keyboard: buttons });
        return new Response("OK", { status: 200 });
      }
      if (action === "broadcast_text") {
        const msgText = txt.slice(0, 350);
        await env.DB.prepare("UPDATE system_broadcasts SET is_active = 0 WHERE target_org_id IS NULL AND target_package_id IS NULL").run();
        await env.DB.prepare("INSERT INTO system_broadcasts (message, kind, is_active, created_at) VALUES (?, 'info', 1, datetime('now'))").bind(msgText).run();
        await env.DB.prepare("DELETE FROM telegram_admin_state WHERE chat_id = ?").bind(chatKey).run();
        await logSuperAdminAudit(env, "telegram_admin", "telegram", "broadcast_create", null, msgText.slice(0, 120));
        await sendTelegramMessage(botToken, chatId, `✅ *تم نشر الإعلان العام لجميع المؤسسات:*\n\n"${msgText}"`);
        await sendTelegramDashboard(botToken, chatId, env);
        return new Response("OK", { status: 200 });
      }
    }

    await env.DB.prepare("DELETE FROM telegram_admin_state WHERE chat_id = ?").bind(chatKey).run();
    await sendTelegramDashboard(botToken, chatId, env);
  }
  return new Response("OK", { status: 200 });
}

async function answerTelegramCallback(botToken, callbackQueryId, text = "") {
  try {
    await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ callback_query_id: callbackQueryId, text: text ? String(text).slice(0, 180) : undefined })
    });
  } catch (e) {}
}

async function sendTelegramPackagesList(botToken, chatId, env) {
  const pkgs = (await env.DB.prepare("SELECT id, name_ar, max_students, price_label FROM packages ORDER BY max_students ASC").all()).results || [];
  const lines = pkgs.map(p => `• *${p.name_ar || p.id}* (\`${p.id}\`) — حتى *${p.max_students}* طالب${p.price_label ? ` • ${p.price_label}` : ""}`).join("\n");
  const buttons = pkgs.map(p => ([{ text: `✏️ تعديل: ${p.name_ar || p.id} (${p.max_students})`, callback_data: `pkg_view|${p.id}` }]));
  buttons.push([{ text: "🔙 عودة للوحة الرئيسية", callback_data: "refresh_dash" }]);
  await sendTelegramMessage(botToken, chatId, `📦 *إدارة وتعديل باقات الاشتراك:*\n\n${lines || "لا توجد باقات"}`, { inline_keyboard: buttons });
}

async function sendTelegramPackageView(botToken, chatId, pkgId, env) {
  const pkg = await env.DB.prepare("SELECT id, name_ar, max_students, price_label, description_ar FROM packages WHERE id = ?").bind(pkgId).first();
  if (!pkg) { await sendTelegramMessage(botToken, chatId, "⚠️ الباقة غير موجودة."); return; }
  const pfRows = (await env.DB.prepare("SELECT feature_key FROM package_features WHERE package_id = ?").bind(pkgId).all()).results || [];
  const activeSet = new Set(pfRows.map(r => r.feature_key));
  const featLines = ALL_PACKAGE_FEATURES.map(f => `${activeSet.has(f.key) ? "✅" : "❌"} ${f.label}`).join("\n");
  const msg = `📦 *${pkg.name_ar || pkg.id}* (\`${pkg.id}\`)\n👥 الحد الأقصى: *${pkg.max_students}*\n💰 السعر: *${pkg.price_label || "غير محدد"}*\n📝 الوصف: ${pkg.description_ar || "غير محدد"}\n\n*الميزات:*\n${featLines}`;
  const featButtons = [];
  for (let i = 0; i < ALL_PACKAGE_FEATURES.length; i += 2) {
    const row = [];
    for (let j = i; j < Math.min(i + 2, ALL_PACKAGE_FEATURES.length); j++) {
      const f = ALL_PACKAGE_FEATURES[j];
      row.push({ text: `${activeSet.has(f.key) ? "✅" : "❌"} ${f.label}`, callback_data: `pkg_toggle|${pkg.id}|${f.key}` });
    }
    featButtons.push(row);
  }
  await sendTelegramMessage(botToken, chatId, msg, {
    inline_keyboard: [
      [{ text: "👥 تعديل الحد الأقصى", callback_data: `pkg_max|${pkg.id}` }, { text: "✏️ تعديل الاسم", callback_data: `pkg_name|${pkg.id}` }],
      [{ text: "💰 تعديل السعر", callback_data: `pkg_price|${pkg.id}` }, { text: "📝 تعديل الوصف", callback_data: `pkg_desc|${pkg.id}` }],
      ...featButtons,
      [{ text: "🔙 قائمة الباقات", callback_data: "packages_list" }]
    ]
  });
}

async function sendTelegramDashboard(botToken, chatId, env) {
  const totalOrgs = (await env.DB.prepare("SELECT COUNT(*) as c FROM organizations").first())?.c || 0;
  const activeOrgs = (await env.DB.prepare("SELECT COUNT(*) as c FROM organizations WHERE status = 'active'").first())?.c || 0;
  const trialOrgs = (await env.DB.prepare("SELECT COUNT(*) as c FROM organizations WHERE status = 'trial'").first())?.c || 0;
  const totalStudents = (await env.DB.prepare("SELECT COUNT(*) as c FROM students").first())?.c || 0;
  const pendingUpgrades = (await env.DB.prepare("SELECT COUNT(*) as c FROM upgrade_requests WHERE status = 'pending'").first())?.c || 0;
  const msg = `🌟 *نظام مسير Maseer SaaS v4.0 — لوحة المطور*\n\n` +
    `🏢 *المؤسسات:* ${totalOrgs} (نشطة: ${activeOrgs} | تجريبية: ${trialOrgs})\n` +
    `👨‍🎓 *إجمالي الطلاب:* ${totalStudents}\n` +
    `🚀 *طلبات ترقية معلّقة:* ${pendingUpgrades}\n` +
    `⚙️ *التزامن مع /admin:* فعّال ومؤمّن بـ 2FA 🟢`;
  await sendTelegramMessage(botToken, chatId, msg, {
    inline_keyboard: [
      [{ text: "🏢 قائمة المؤسسات", callback_data: "orgs_list|1" }, { text: "➕ مؤسسة جديدة", callback_data: "org_create_start" }],
      [{ text: "📦 باقات الاشتراك", callback_data: "packages_list" }, { text: "🔑 توليد كود تفعيل", callback_data: "code_gen_start" }],
      [{ text: "📢 إعلان عام", callback_data: "broadcast_menu" }, { text: "📊 إحصائيات عامة", callback_data: "stats_view" }],
      [{ text: "🔄 تحديث", callback_data: "refresh_dash" }]
    ]
  });
}

async function handleTelegramCallback(cb, botToken, env) {
  const data = String(cb.data || "");
  const parts = data.split("|");
  const cmd = parts[0];
  const chatId = cb.message.chat.id;
  const chatKey = String(chatId);
  await answerTelegramCallback(botToken, cb.id);

  // 2FA Approval / Rejection for /admin web panel
  if (cmd === "2fa_approve" && parts[1]) {
    const ch = await env.DB.prepare("SELECT * FROM superadmin_2fa_challenges WHERE id = ? AND consumed = 0 AND rejected = 0 AND datetime(expires_at) > datetime('now')").bind(parts[1]).first();
    if (!ch) { await sendTelegramMessage(botToken, chatId, "⚠️ انتهت صلاحية طلب الدخول هذا."); return; }
    await env.DB.prepare("UPDATE superadmin_2fa_challenges SET approved = 1 WHERE id = ?").bind(parts[1]).run();
    await logSuperAdminAudit(env, ch.username, "telegram", "2fa_approved", null, `الموافقة على دخول /admin من ${ch.ip_address}`);
    await sendTelegramMessage(botToken, chatId, "✅ *تمت الموافقة على تسجيل الدخول إلى لوحة /admin!* يمكنك العودة للمتصفح الآن.");
    return;
  }
  if (cmd === "2fa_reject" && parts[1]) {
    await env.DB.prepare("UPDATE superadmin_2fa_challenges SET rejected = 1 WHERE id = ?").bind(parts[1]).run();
    await logSuperAdminAudit(env, "telegram_admin", "telegram", "2fa_rejected", null, `رفض محاولة دخول /admin`);
    await sendTelegramMessage(botToken, chatId, "🚫 *تم رفض محاولة الدخول.* يُنصح بتغيير كلمة مرور المطور إذا لم تكن أنت.");
    return;
  }

  // Upgrade Requests Approval/Rejection (synced with /admin!)
  if ((cmd === "upg_approve" || cmd === "upg_reject") && parts[1]) {
    const action = cmd === "upg_approve" ? "approve" : "reject";
    const result = await resolveUpgradeRequestCore(env, Number(parts[1]), action, 0, "telegram_admin", "telegram", "");
    await sendTelegramMessage(botToken, chatId, result.ok ? `✅ ${result.summary}` : `⚠️ ${result.error}`);
    return;
  }

  if (cmd === "refresh_dash") {
    await env.DB.prepare("DELETE FROM telegram_admin_state WHERE chat_id = ?").bind(chatKey).run();
    await sendTelegramDashboard(botToken, chatId, env);
  } else if (cmd === "stats_view") {
    const totalTrans = (await env.DB.prepare("SELECT COUNT(*) as c FROM transactions").first())?.c || 0;
    const totalAtt = (await env.DB.prepare("SELECT COUNT(*) as c FROM attendance").first())?.c || 0;
    const qrAtt = (await env.DB.prepare("SELECT COUNT(*) as c FROM attendance WHERE recorded_by = 'qr_scanner'").first())?.c || 0;
    await sendTelegramMessage(botToken, chatId, `📊 *إحصائيات المنصة الشاملة:*\n\n💳 المعاملات المالية: *${totalTrans}*\n📅 سجلات الحضور: *${totalAtt}*\n📷 تحضير عبر QR: *${qrAtt}*`, { inline_keyboard: [[{ text: "🔙 عودة", callback_data: "refresh_dash" }]] });
  } else if (cmd === "packages_list") {
    await env.DB.prepare("DELETE FROM telegram_admin_state WHERE chat_id = ?").bind(chatKey).run();
    await sendTelegramPackagesList(botToken, chatId, env);
  } else if (cmd === "pkg_view" && parts[1]) {
    await sendTelegramPackageView(botToken, chatId, parts[1], env);
  } else if (cmd === "pkg_toggle" && parts[1] && parts[2]) {
    const [_, pkgId, featKey] = parts;
    const exists = await env.DB.prepare("SELECT 1 FROM package_features WHERE package_id = ? AND feature_key = ?").bind(pkgId, featKey).first();
    if (exists) await env.DB.prepare("DELETE FROM package_features WHERE package_id = ? AND feature_key = ?").bind(pkgId, featKey).run();
    else await env.DB.prepare("INSERT OR IGNORE INTO package_features (package_id, feature_key) VALUES (?, ?)").bind(pkgId, featKey).run();
    await logSuperAdminAudit(env, "telegram_admin", "telegram", "pkg_toggle_feat", null, `${pkgId}:${featKey}`);
    await sendTelegramPackageView(botToken, chatId, pkgId, env);
  } else if (["pkg_max", "pkg_name", "pkg_price", "pkg_desc"].includes(cmd) && parts[1]) {
    const map = { pkg_max: ["pkg_edit_max", "👥 أرسل الحد الأقصى الجديد للطلاب:"], pkg_name: ["pkg_edit_name", "✏️ أرسل الاسم الجديد للباقة:"], pkg_price: ["pkg_edit_price", "💰 أرسل السعر الجديد (أو `-` للمسح):"], pkg_desc: ["pkg_edit_desc", "📝 أرسل الوصف الجديد (أو `-` للمسح):"] };
    const [stateAct, promptTxt] = map[cmd];
    await env.DB.prepare("INSERT INTO telegram_admin_state (chat_id, pending_action, target_id, updated_at) VALUES (?, ?, ?, datetime('now')) ON CONFLICT(chat_id) DO UPDATE SET pending_action=excluded.pending_action, target_id=excluded.target_id, updated_at=excluded.updated_at")
      .bind(chatKey, stateAct, parts[1]).run();
    await sendTelegramMessage(botToken, chatId, `${promptTxt}\n(أو /cancel للإلغاء)`);
  } else if (cmd === "org_create_start") {
    await env.DB.prepare("INSERT INTO telegram_admin_state (chat_id, pending_action, target_id, updated_at) VALUES (?, 'org_create_name', '', datetime('now')) ON CONFLICT(chat_id) DO UPDATE SET pending_action=excluded.pending_action, target_id='', updated_at=excluded.updated_at").bind(chatKey).run();
    await sendTelegramMessage(botToken, chatId, "➕ *إنشاء مؤسسة جديدة*\n\nأرسل الآن *اسم المؤسسة* (أو /cancel).");
  } else if (cmd === "org_create_pkg" && parts[1]) {
    const pkgId = parts[1];
    const st = await env.DB.prepare("SELECT target_id FROM telegram_admin_state WHERE chat_id = ?").bind(chatKey).first();
    const orgName = st && st.target_id ? st.target_id : "مؤسسة جديدة";
    await sendTelegramMessage(botToken, chatId, `🏢 *${orgName}* — الباقة: \`${pkgId}\`\n\nاختر مدة الاشتراك:`, {
      inline_keyboard: [
        [{ text: "🆓 تجريبي 7 أيام", callback_data: `org_create_done|${pkgId}|7` }, { text: "🆓 تجريبي 14 يوم", callback_data: `org_create_done|${pkgId}|14` }],
        [{ text: "📅 شهر (30 يوم)", callback_data: `org_create_done|${pkgId}|30` }, { text: "📆 سنة (365 يوم)", callback_data: `org_create_done|${pkgId}|365` }],
        [{ text: "❌ إلغاء", callback_data: "refresh_dash" }]
      ]
    });
  } else if (cmd === "org_create_done" && parts[1]) {
    const pkgId = parts[1];
    const days = Math.max(1, parseInt(parts[2] || "30", 10));
    const st = await env.DB.prepare("SELECT target_id FROM telegram_admin_state WHERE chat_id = ?").bind(chatKey).first();
    const orgName = st && st.target_id ? st.target_id : "مؤسسة جديدة";
    const username = "org_" + generateRandomHex(3).toLowerCase();
    const plainPwd = generateRandomHex(5);
    const salt = generateRandomHex(16);
    const hash = await hashPassword(plainPwd, salt);
    const nowIso = new Date().toISOString();
    const endDate = new Date(Date.now() + days * 86400000).toISOString();
    const status = days <= 14 ? "trial" : "active";
    const newOrgId = await generateNextOrgId(env);
    await env.DB.prepare("INSERT INTO organizations (id, name, admin_name, username, password_hash, password_salt, package_id, status, subscription_start, subscription_end, debt_threshold, receipt_terms, data_version) VALUES (?,?,?,?,?,?,?,?,?,?,5000,'',1)")
      .bind(newOrgId, orgName, orgName, username, hash, salt, pkgId, status, nowIso, endDate).run();
    await env.DB.prepare("DELETE FROM telegram_admin_state WHERE chat_id = ?").bind(chatKey).run();
    await logSuperAdminAudit(env, "telegram_admin", "telegram", "org_create", newOrgId, `${orgName} (${pkgId}, ${days}d)`);
    await sendTelegramMessage(botToken, chatId, `✅ *تم إنشاء المؤسسة بنجاح!*\n\n🏢 *${orgName}*\n👤 المستخدم: \`${username}\`\n🔑 كلمة المرور: \`${plainPwd}\`\n📦 الباقة: *${pkgId}*\n📅 ينتهي في: \`${endDate.slice(0, 10)}\``, { inline_keyboard: [[{ text: "🏢 قائمة المؤسسات", callback_data: "orgs_list|1" }, { text: "🔙 الرئيسية", callback_data: "refresh_dash" }]] });
  } else if (cmd === "code_gen_start") {
    const unused = (await env.DB.prepare("SELECT code, package_id, duration_days FROM activation_codes WHERE is_used = 0 ORDER BY created_at DESC LIMIT 6").all()).results || [];
    const unusedLines = unused.length ? unused.map(c => `• \`${c.code}\` (${c.package_id} / ${c.duration_days}d)`).join("\n") : "لا توجد أكواد غير مستخدمة حالياً";
    const pkgs = (await env.DB.prepare("SELECT id, name_ar FROM packages ORDER BY max_students ASC").all()).results || [];
    const buttons = pkgs.map(p => ([{ text: `🔑 كود لباقة: ${p.name_ar || p.id}`, callback_data: `code_pkg|${p.id}` }]));
    buttons.push([{ text: "🔙 الرئيسية", callback_data: "refresh_dash" }]);
    await sendTelegramMessage(botToken, chatId, `🔑 *أكواد التفعيل*\n\n${unusedLines}\n\nاختر الباقة لتوليد كود جديد:`, { inline_keyboard: buttons });
  } else if (cmd === "code_pkg" && parts[1]) {
    const pkgId = parts[1];
    await sendTelegramMessage(botToken, chatId, `📦 الباقة: \`${pkgId}\`\nاختر المدة:`, {
      inline_keyboard: [
        [{ text: "30 يوم", callback_data: `code_make|${pkgId}|30` }, { text: "90 يوم", callback_data: `code_make|${pkgId}|90` }],
        [{ text: "180 يوم", callback_data: `code_make|${pkgId}|180` }, { text: "365 يوم", callback_data: `code_make|${pkgId}|365` }],
        [{ text: "🔙 رجوع", callback_data: "code_gen_start" }]
      ]
    });
  } else if (cmd === "code_make" && parts[1]) {
    const pkgId = parts[1];
    const days = Math.max(1, parseInt(parts[2] || "30", 10));
    const shortPkg = pkgId.slice(0, 4).toUpperCase().replace(/[^A-Z0-9]/g, "X");
    const code = `MASEER-${shortPkg}-${days}D-${generateRandomHex(3).toUpperCase()}`;
    await env.DB.prepare("INSERT INTO activation_codes (code, package_id, duration_days, is_used, created_at) VALUES (?, ?, ?, 0, datetime('now'))").bind(code, pkgId, days).run();
    await logSuperAdminAudit(env, "telegram_admin", "telegram", "code_generate", null, `${code} (${pkgId}/${days}d)`);
    await sendTelegramMessage(botToken, chatId, `🎟️ *تم توليد الكود:*\n\n\`${code}\`\n📦 الباقة: *${pkgId}* | ⏳ *${days} يوم*`, { inline_keyboard: [[{ text: "🔑 كود آخر", callback_data: "code_gen_start" }, { text: "🔙 الرئيسية", callback_data: "refresh_dash" }]] });
  } else if (cmd === "broadcast_menu") {
    const active = await env.DB.prepare("SELECT message FROM system_broadcasts WHERE is_active = 1 AND target_org_id IS NULL ORDER BY id DESC LIMIT 1").first();
    const curText = active ? `📢 *الإعلان النشط:*\n"${active.message}"` : "لا يوجد إعلان عام نشط.";
    await sendTelegramMessage(botToken, chatId, curText, {
      inline_keyboard: [
        [{ text: "✍️ نشر إعلان جديد", callback_data: "broadcast_new" }],
        ...(active ? [[{ text: "🗑️ إخفاء الإعلان الحالي", callback_data: "broadcast_clear" }]] : []),
        [{ text: "🔙 الرئيسية", callback_data: "refresh_dash" }]
      ]
    });
  } else if (cmd === "broadcast_new") {
    await env.DB.prepare("INSERT INTO telegram_admin_state (chat_id, pending_action, target_id, updated_at) VALUES (?, 'broadcast_text', '', datetime('now')) ON CONFLICT(chat_id) DO UPDATE SET pending_action=excluded.pending_action, target_id='', updated_at=excluded.updated_at").bind(chatKey).run();
    await sendTelegramMessage(botToken, chatId, "✍️ أرسل نص الإعلان العام الجديد (أو /cancel).");
  } else if (cmd === "broadcast_clear") {
    await env.DB.prepare("UPDATE system_broadcasts SET is_active = 0 WHERE target_org_id IS NULL").run();
    await logSuperAdminAudit(env, "telegram_admin", "telegram", "broadcast_clear", null, "إخفاء الإعلان العام");
    await sendTelegramMessage(botToken, chatId, "🗑️ تم إخفاء الإعلان العام.");
    await sendTelegramDashboard(botToken, chatId, env);
  } else if (cmd === "orgs_list") {
    const page = Math.max(1, parseInt(parts[1] || "1", 10));
    const pageSize = 10;
    const offset = (page - 1) * pageSize;
    const total = (await env.DB.prepare("SELECT COUNT(*) as c FROM organizations").first())?.c || 0;
    const orgs = (await env.DB.prepare("SELECT id, name, status, package_id, subscription_end FROM organizations ORDER BY id DESC LIMIT ? OFFSET ?").bind(pageSize, offset).all()).results || [];
    let msg = `📋 *قائمة المؤسسات (صفحة ${page} من ${Math.max(1, Math.ceil(total / pageSize))}):*\n\n`;
    const buttons = [];
    for (const o of orgs) {
      const icon = o.status === "active" ? "🟢" : o.status === "trial" ? "🆓" : "🔴";
      msg += `${icon} *${o.name}* (${o.package_id}) — \`${(o.subscription_end || "").slice(0, 10)}\`\n`;
      buttons.push([{ text: `🏢 ${o.name}`, callback_data: `org_view|${o.id}` }]);
    }
    const navRow = [];
    if (page > 1) navRow.push({ text: "◀️ السابق", callback_data: `orgs_list|${page - 1}` });
    if (offset + pageSize < total) navRow.push({ text: "التالي ▶️", callback_data: `orgs_list|${page + 1}` });
    if (navRow.length) buttons.push(navRow);
    buttons.push([{ text: "🔙 الرئيسية", callback_data: "refresh_dash" }]);
    await sendTelegramMessage(botToken, chatId, msg, { inline_keyboard: buttons });
  } else if (cmd === "org_view" && parts[1]) {
    const orgId = parts[1];
    const org = await env.DB.prepare("SELECT * FROM organizations WHERE id = ?").bind(orgId).first();
    if (!org) return;
    const stuCount = (await env.DB.prepare("SELECT COUNT(*) as c FROM students WHERE organization_id = ?").bind(orgId).first())?.c || 0;
    const msg = `🏫 *${org.name}*\n👤 المسؤول: ${org.admin_name || "-"}\n🔑 المستخدم: \`${org.username}\`\n📦 الباقة: *${org.package_id}*\n📊 الحالة: *${org.status}*\n👨‍🎓 الطلاب: *${stuCount}*\n📅 ينتهي: \`${(org.subscription_end || "").slice(0, 10)}\``;
    await sendTelegramMessage(botToken, chatId, msg, {
      inline_keyboard: [
        [{ text: "🔄 تمديد +30 يوم", callback_data: `org_renew|${org.id}|30` }, { text: "📦 تغيير الباقة", callback_data: `org_upgmenu|${org.id}` }],
        [{ text: org.status === "blocked" ? "🟢 إلغاء الحظر" : "🚫 حظر المؤسسة", callback_data: `org_block|${org.id}` }],
        [{ text: "🔙 قائمة المؤسسات", callback_data: "orgs_list|1" }]
      ]
    });
  } else if (cmd === "org_upgmenu" && parts[1]) {
    const orgId = parts[1];
    const pkgs = (await env.DB.prepare("SELECT id, name_ar, max_students FROM packages ORDER BY max_students ASC").all()).results || [];
    const btns = pkgs.map(p => ([{ text: `⬆️ ${p.name_ar || p.id} (${p.max_students})`, callback_data: `org_upgrade|${orgId}|${p.id}` }]));
    btns.push([{ text: "🔙 رجوع", callback_data: `org_view|${orgId}` }]);
    await sendTelegramMessage(botToken, chatId, "اختر الباقة الجديدة للمؤسسة:", { inline_keyboard: btns });
  } else if (cmd === "org_renew" && parts[1]) {
    const orgId = parts[1];
    const days = Math.max(1, parseInt(parts[2] || "30", 10));
    const org = await env.DB.prepare("SELECT subscription_end FROM organizations WHERE id = ?").bind(orgId).first();
    const baseDate = (org && org.subscription_end && new Date(org.subscription_end).getTime() > Date.now()) ? new Date(org.subscription_end) : new Date();
    baseDate.setDate(baseDate.getDate() + days);
    await env.DB.prepare("UPDATE organizations SET subscription_end = ?, status = 'active', data_version = COALESCE(data_version,1)+1 WHERE id = ?").bind(baseDate.toISOString(), orgId).run();
    await logSuperAdminAudit(env, "telegram_admin", "telegram", "org_renew", orgId, `+${days} يوم`);
    await sendTelegramMessage(botToken, chatId, `✅ تم تمديد الاشتراك حتى: \`${baseDate.toISOString().slice(0, 10)}\``);
  } else if (cmd === "org_upgrade" && parts[1] && parts[2]) {
    const [_, orgId, pkgId] = parts;
    await env.DB.prepare("UPDATE organizations SET package_id = ?, status = 'active', data_version = COALESCE(data_version,1)+1 WHERE id = ?").bind(pkgId, orgId).run();
    await logSuperAdminAudit(env, "telegram_admin", "telegram", "org_upgrade", orgId, `-> ${pkgId}`);
    await sendTelegramMessage(botToken, chatId, `✅ تم تغيير باقة المؤسسة إلى: *${pkgId}*`);
  } else if (cmd === "org_block" && parts[1]) {
    const orgId = parts[1];
    const org = await env.DB.prepare("SELECT status FROM organizations WHERE id = ?").bind(orgId).first();
    if (!org) return;
    const nextStatus = org.status === "blocked" ? "active" : "blocked";
    await env.DB.prepare("UPDATE organizations SET status = ?, data_version = COALESCE(data_version,1)+1 WHERE id = ?").bind(nextStatus, orgId).run();
    if (nextStatus === "blocked") await env.DB.prepare("DELETE FROM sessions WHERE organization_id = ?").bind(orgId).run();
    await logSuperAdminAudit(env, "telegram_admin", "telegram", "org_block_toggle", orgId, `-> ${nextStatus}`);
    await sendTelegramMessage(botToken, chatId, nextStatus === "blocked" ? "🚫 تم حظر المؤسسة وإنهاء جميع جلساتها." : "🟢 تم إلغاء حظر المؤسسة وتفعيلها.");
  }
}

async function sendTelegramMessage(token, chatId, text, replyMarkup = null) {
  try {
    const url = `https://api.telegram.org/bot${token}/sendMessage`;
    const payload = { chat_id: chatId, text, parse_mode: "Markdown" };
    if (replyMarkup) payload.reply_markup = replyMarkup;
    const resp = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    if (resp.ok) return true;
    const plainPayload = { chat_id: chatId, text: String(text).replace(/[*_`]/g, "") };
    if (replyMarkup) plainPayload.reply_markup = replyMarkup;
    const retryResp = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(plainPayload) });
    return retryResp.ok;
  } catch (e) {
    return false;
  }
}

// ================= Upgraded Daily Scheduled Cron =================
async function handleScheduledCron(env) {
  if (!env.DB) return;
  const todayStr = new Date().toISOString().slice(0, 10);

  // 1. Auto-expire overdue subscriptions
  try {
    await env.DB.prepare("UPDATE organizations SET status = 'expired' WHERE status IN ('active', 'trial') AND subscription_end IS NOT NULL AND datetime(subscription_end) < datetime('now')").run();
  } catch (e) {}

  // 2. Cleanup stale sessions, 2FA challenges, scanner sessions & rate limits
  try {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM sessions WHERE datetime(expires_at) <= datetime('now')"),
      env.DB.prepare("DELETE FROM superadmin_sessions WHERE datetime(expires_at) <= datetime('now')"),
      env.DB.prepare("DELETE FROM superadmin_2fa_challenges WHERE datetime(expires_at) <= datetime('now', '-1 day')"),
      env.DB.prepare("DELETE FROM remote_scanner_sessions WHERE datetime(expires_at) <= datetime('now')"),
      env.DB.prepare("DELETE FROM remote_scanner_events WHERE datetime(created_at) <= datetime('now', '-1 day')"),
      env.DB.prepare("DELETE FROM rate_limits WHERE datetime(window_start) <= datetime('now', '-1 day')")
    ]);
  } catch (e) {}

  if (!env.TELEGRAM_BOT_TOKEN || !env.ADMIN_TELEGRAM_ID) return;

  // 3. 3-day expiry alerts
  try {
    const expiringOrgs = (await env.DB.prepare(`
      SELECT id, name, package_id, subscription_end FROM organizations
      WHERE status IN ('active', 'trial')
      AND date(subscription_end) <= date('now', '+3 days')
      AND date(subscription_end) >= date('now')
    `).all()).results || [];

    for (const org of expiringOrgs) {
      const exists = await env.DB.prepare("SELECT 1 FROM notification_logs WHERE organization_id = ? AND notification_type = 'expiring_3days' AND sent_date = ?").bind(org.id, todayStr).first();
      if (!exists) {
        await sendTelegramMessage(env.TELEGRAM_BOT_TOKEN, env.ADMIN_TELEGRAM_ID, `⚠️ *تنبيه: اشتراك قريب من الانتهاء!*\n\n🏢 المؤسسة: *${org.name}*\n📦 الباقة: ${org.package_id}\n📅 الانتهاء: \`${(org.subscription_end || "").slice(0, 10)}\``);
        await env.DB.prepare("INSERT INTO notification_logs (organization_id, notification_type, sent_date) VALUES (?, 'expiring_3days', ?)").bind(org.id, todayStr).run();
      }
    }
  } catch (e) {}

  // 4. >=90% student capacity alerts
  try {
    const rows = (await env.DB.prepare(`
      SELECT o.id, o.name, p.max_students, COUNT(s.id) as used
      FROM organizations o
      JOIN packages p ON p.id = o.package_id
      LEFT JOIN students s ON s.organization_id = o.id
      WHERE o.status IN ('active', 'trial')
      GROUP BY o.id
      HAVING p.max_students > 0 AND (COUNT(s.id) * 100 / p.max_students) >= 90
    `).all()).results || [];
    for (const r of rows) {
      const exists = await env.DB.prepare("SELECT 1 FROM notification_logs WHERE organization_id = ? AND notification_type = 'capacity_90' AND sent_date = ?").bind(r.id, todayStr).first();
      if (!exists) {
        await sendTelegramMessage(env.TELEGRAM_BOT_TOKEN, env.ADMIN_TELEGRAM_ID, `📈 *تنبيه سعة طلاب!* المؤسسة *${r.name}* وصلت إلى *${r.used}/${r.max_students}* طالب — فرصة ممتازة للترقية.`);
        await env.DB.prepare("INSERT INTO notification_logs (organization_id, notification_type, sent_date) VALUES (?, 'capacity_90', ?)").bind(r.id, todayStr).run();
      }
    }
  } catch (e) {}
}
