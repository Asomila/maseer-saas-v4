-- ==========================================================
-- MASEER SaaS v4.0 — Complete Idempotent Cloudflare D1 Schema
-- Compatible with existing v2/v3.x production databases
-- Run: wrangler d1 execute <DB_NAME> --file=schema.sql
-- ==========================================================

-- Meta table for fast cold-start schema version checks
CREATE TABLE IF NOT EXISTS schema_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Packages & Feature Flags
CREATE TABLE IF NOT EXISTS packages (
  id TEXT PRIMARY KEY,
  name_ar TEXT NOT NULL,
  max_students INTEGER NOT NULL DEFAULT 50,
  price_label TEXT DEFAULT '',
  description_ar TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS package_features (
  package_id TEXT NOT NULL,
  feature_key TEXT NOT NULL,
  PRIMARY KEY (package_id, feature_key)
);

-- Organizations (Tenants)
CREATE TABLE IF NOT EXISTS organizations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  admin_name TEXT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  package_id TEXT NOT NULL DEFAULT 'starter',
  status TEXT NOT NULL DEFAULT 'trial',
  subscription_start TEXT,
  subscription_end TEXT,
  debt_threshold REAL DEFAULT 5000,
  receipt_terms TEXT DEFAULT '',
  logo_url TEXT DEFAULT '',
  data_version INTEGER DEFAULT 1,
  org_telegram_bot_token TEXT DEFAULT '',
  org_telegram_chat_id TEXT DEFAULT '',
  currency_code TEXT DEFAULT 'DZD',
  receipt_format TEXT DEFAULT 'a4',
  timezone_offset INTEGER DEFAULT 60,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS organization_features (
  organization_id TEXT NOT NULL,
  feature_key TEXT NOT NULL,
  is_enabled INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (organization_id, feature_key)
);

-- Academic & Operations
CREATE TABLE IF NOT EXISTS classes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id TEXT NOT NULL,
  name TEXT NOT NULL,
  price REAL DEFAULT 0,
  monthly_sessions INTEGER DEFAULT 4,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id TEXT NOT NULL,
  name TEXT NOT NULL,
  parent TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  is_phone_na INTEGER DEFAULT 0,
  is_fee_na INTEGER DEFAULT 0,
  manual_fee REAL,
  qr_code TEXT,
  public_token TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS student_classes (
  student_id INTEGER NOT NULL,
  class_id INTEGER NOT NULL,
  organization_id TEXT NOT NULL,
  sessions_remaining INTEGER DEFAULT 4,
  PRIMARY KEY (student_id, class_id)
);

CREATE TABLE IF NOT EXISTS staff (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  is_phone_na INTEGER DEFAULT 0,
  salary REAL DEFAULT 0,
  is_salary_na INTEGER DEFAULT 0,
  pay_mode TEXT DEFAULT 'fixed',
  pay_rate REAL DEFAULT 0,
  assigned_class_id INTEGER,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS attendance (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id TEXT NOT NULL,
  date TEXT NOT NULL,
  class_id INTEGER NOT NULL,
  student_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'present',
  recorded_at TEXT DEFAULT (datetime('now')),
  recorded_by TEXT DEFAULT 'manual',
  UNIQUE(organization_id, date, class_id, student_id)
);

CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id TEXT NOT NULL,
  date TEXT NOT NULL,
  type TEXT NOT NULL,
  student_id INTEGER,
  class_id INTEGER,
  category TEXT DEFAULT 'general',
  amount REAL NOT NULL DEFAULT 0,
  notes TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS deleted_debts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id TEXT NOT NULL,
  student_original_id INTEGER,
  name TEXT NOT NULL,
  class_names TEXT DEFAULT '',
  parent TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  fee REAL,
  paid REAL DEFAULT 0,
  debt REAL NOT NULL DEFAULT 0,
  deleted_at TEXT NOT NULL
);

-- Organization Auth, Devices & Security
CREATE TABLE IF NOT EXISTS devices (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  device_fingerprint TEXT NOT NULL,
  device_name TEXT DEFAULT 'Web Browser',
  ip_address TEXT,
  status TEXT DEFAULT 'approved',
  approved_at TEXT,
  UNIQUE(organization_id, device_fingerprint)
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  device_id TEXT,
  ip_address TEXT,
  user_agent TEXT,
  expires_at TEXT NOT NULL,
  user_id INTEGER,
  user_role TEXT DEFAULT 'admin',
  actor_name TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS login_attempts (
  ip_address TEXT NOT NULL,
  username TEXT NOT NULL,
  attempts_count INTEGER NOT NULL DEFAULT 0,
  last_attempt TEXT,
  locked_until TEXT,
  PRIMARY KEY (ip_address, username)
);

CREATE TABLE IF NOT EXISTS notification_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id TEXT NOT NULL,
  notification_type TEXT NOT NULL,
  sent_date TEXT NOT NULL
);

-- v3.x Feature Tables
CREATE TABLE IF NOT EXISTS remote_scanner_sessions (
  code TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  class_id INTEGER,
  status TEXT DEFAULT 'present',
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS remote_scanner_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_code TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  qr_code TEXT NOT NULL,
  result_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS billing_cycles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id TEXT NOT NULL,
  class_id INTEGER,
  month_label TEXT NOT NULL,
  actor_name TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS student_grades (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id TEXT NOT NULL,
  student_id INTEGER NOT NULL,
  class_id INTEGER,
  title TEXT NOT NULL,
  score TEXT NOT NULL,
  note TEXT,
  teacher_name TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS org_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  title TEXT NOT NULL,
  event_date TEXT,
  default_price REAL DEFAULT 0,
  max_seats INTEGER,
  notes TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS event_participants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id TEXT NOT NULL,
  event_id INTEGER NOT NULL,
  student_id INTEGER,
  student_name TEXT NOT NULL,
  father_name TEXT NOT NULL,
  mother_name TEXT NOT NULL,
  father_phone TEXT,
  price REAL DEFAULT 0,
  paid REAL DEFAULT 0,
  notes TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS event_supervisors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id TEXT NOT NULL,
  event_id INTEGER NOT NULL,
  full_name TEXT NOT NULL,
  gender TEXT NOT NULL,
  phone TEXT,
  role_title TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS org_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id TEXT NOT NULL,
  full_name TEXT NOT NULL,
  username TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  role TEXT NOT NULL,
  assigned_class_ids TEXT,
  is_active INTEGER DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id TEXT NOT NULL,
  actor_name TEXT,
  actor_role TEXT,
  action_type TEXT NOT NULL,
  details TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS class_schedules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id TEXT NOT NULL,
  class_id INTEGER NOT NULL,
  teacher_name TEXT,
  room_name TEXT,
  day_of_week INTEGER NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS telegram_admin_state (
  chat_id TEXT PRIMARY KEY,
  pending_action TEXT,
  target_id TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS activation_codes (
  code TEXT PRIMARY KEY,
  package_id TEXT NOT NULL,
  duration_days INTEGER NOT NULL,
  is_used INTEGER DEFAULT 0,
  used_by_org_id TEXT,
  used_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS system_broadcasts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  message TEXT NOT NULL,
  kind TEXT DEFAULT 'info',
  target_org_id TEXT,
  target_package_id TEXT,
  expires_at TEXT,
  is_active INTEGER DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS registration_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id TEXT NOT NULL,
  student_name TEXT NOT NULL,
  parent_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  class_ids TEXT,
  notes TEXT,
  status TEXT DEFAULT 'pending',
  created_at TEXT NOT NULL
);

-- v4.0 Super-Admin Control Panel, 2FA, Rate Limits, Upgrades & App Releases
CREATE TABLE IF NOT EXISTS superadmin_sessions (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS superadmin_2fa_challenges (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  otp_code TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  approved INTEGER DEFAULT 0,
  rejected INTEGER DEFAULT 0,
  consumed INTEGER DEFAULT 0,
  attempts INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS superadmin_audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_user TEXT,
  source TEXT NOT NULL,
  action_type TEXT NOT NULL,
  target_org_id TEXT,
  details TEXT,
  ip_address TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS upgrade_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id TEXT NOT NULL,
  org_name TEXT,
  current_package_id TEXT,
  target_package_id TEXT NOT NULL,
  contact_phone TEXT,
  note TEXT,
  status TEXT DEFAULT 'pending',
  resolved_by TEXT,
  resolved_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS rate_limits (
  rl_key TEXT PRIMARY KEY,
  hits INTEGER NOT NULL,
  window_start TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS app_releases (
  platform TEXT PRIMARY KEY,
  version TEXT NOT NULL,
  download_url TEXT NOT NULL,
  release_notes TEXT DEFAULT '',
  is_mandatory INTEGER DEFAULT 0,
  updated_at TEXT NOT NULL
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_students_org ON students(organization_id);
CREATE INDEX IF NOT EXISTS idx_students_public_token ON students(public_token);
CREATE INDEX IF NOT EXISTS idx_classes_org ON classes(organization_id);
CREATE INDEX IF NOT EXISTS idx_student_classes_org ON student_classes(organization_id);
CREATE INDEX IF NOT EXISTS idx_staff_org ON staff(organization_id);
CREATE INDEX IF NOT EXISTS idx_transactions_org ON transactions(organization_id, date);
CREATE INDEX IF NOT EXISTS idx_attendance_org_date ON attendance(organization_id, date, class_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_superadmin_sessions_expires ON superadmin_sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_upgrade_requests_status ON upgrade_requests(status);
CREATE INDEX IF NOT EXISTS idx_audit_logs_org ON audit_logs(organization_id, id);

-- Default Seed Packages (idempotent)
INSERT OR IGNORE INTO packages (id, name_ar, max_students, price_label, description_ar) VALUES
  ('starter', 'الباقة الأساسية', 50, '2000 د.ج / شهرياً', 'مناسبة للمراكز الصغيرة والجمعيات الناشئة'),
  ('standard', 'الباقة المتوسطة', 200, '4000 د.ج / شهرياً', 'للمؤسسات المتوسطة مع بوابة أولياء الأمور وQR'),
  ('professional', 'الباقة الاحترافية', 1000, '7500 د.ج / شهرياً', 'جميع الميزات المتقدمة بلا قيود وتقارير شاملة');

INSERT OR IGNORE INTO package_features (package_id, feature_key) VALUES
  ('starter', 'qr_attendance'),
  ('standard', 'qr_attendance'),
  ('standard', 'parent_portal'),
  ('standard', 'monthly_pdf_reports'),
  ('professional', 'qr_attendance'),
  ('professional', 'parent_portal'),
  ('professional', 'automatic_debt_reminders'),
  ('professional', 'monthly_pdf_reports'),
  ('professional', 'scheduled_backup'),
  ('professional', 'multi_branch');

INSERT OR REPLACE INTO schema_meta (key, value) VALUES ('schema_version', '4.0.0');
