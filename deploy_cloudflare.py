#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
MASEER SaaS v4.0 — Safe Cloudflare In-Place Deployer & Secret Setup Tool
- Reads credentials strictly from environment variables or interactive prompt (NEVER saves tokens by default).
- Bundles web/* into BOTH backend/assets.js and backend/admin_assets.js.
- Uploads worker.js + assets.js + admin_assets.js in-place while preserving ALL D1 bindings & secrets.
- Supports --setup-secrets (PBKDF2 hashed /admin password + random TELEGRAM_WEBHOOK_SECRET)
  and --setup-webhook (registers Telegram webhook with secret_token).
"""

import argparse
import getpass
import hashlib
import json
import os
import secrets
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
    except Exception:
        pass

BASE_DIR = Path(__file__).resolve().parent
BACKEND_DIR = BASE_DIR / "backend"
SCRIPTS_DIR = BASE_DIR / "scripts"
sys.path.insert(0, str(SCRIPTS_DIR))

from build_assets import build_all  # noqa: E402

CF_API_BASE = "https://api.cloudflare.com/client/v4"
DEFAULT_WORKER_NAME = "maseer-worker"


def require_requests():
    try:
        import requests
        return requests
    except ImportError:
        print("❌ مكتبة requests غير مثبتة. ثبّتها بالأمر: pip install requests")
        sys.exit(1)


def cf_request(requests, method: str, path: str, token: str, **kwargs) -> dict:
    url = path if path.startswith("http") else f"{CF_API_BASE}{path}"
    headers = {"Authorization": f"Bearer {token.strip()}"}
    if "headers" in kwargs:
        headers.update(kwargs.pop("headers"))
    resp = requests.request(method, url, headers=headers, timeout=60, **kwargs)
    try:
        data = resp.json()
    except Exception:
        raise RuntimeError(f"استجابة غير صالحة من Cloudflare (HTTP {resp.status_code}): {resp.text[:300]}")
    if not resp.ok or not data.get("success", False):
        errors = data.get("errors") or []
        err_msg = "; ".join(f"[{e.get('code')}] {e.get('message')}" for e in errors) or resp.text[:300]
        raise RuntimeError(f"خطأ من Cloudflare API (HTTP {resp.status_code}): {err_msg}")
    return data


def discover_account_id(requests, token: str) -> str:
    env_acc = os.environ.get("CLOUDFLARE_ACCOUNT_ID", "").strip()
    if env_acc:
        return env_acc
    data = cf_request(requests, "GET", "/accounts?page=1&per_page=20", token)
    accounts = data.get("result") or []
    if len(accounts) == 1:
        return accounts[0]["id"]
    if len(accounts) > 1:
        for i, acc in enumerate(accounts, 1):
            print(f"  [{i}] {acc.get('name')} ({acc.get('id')})")
        idx = int(input("اختر رقم الحساب [1]: ").strip() or "1") - 1
        return accounts[idx]["id"]
    return input("أدخل Cloudflare Account ID: ").strip()


def update_worker(requests, account_id: str, worker_name: str, token: str) -> None:
    stats = build_all()
    print(
        f"📦 تم حزم الواجهة ولوحة /admin: "
        f"worker={stats['worker_kb']:.1f}KB | assets={stats['assets_kb']:.1f}KB | admin={stats['admin_assets_kb']:.1f}KB "
        f"(gzipped={stats['total_gz_kb']:.1f}KB)"
    )

    worker_bytes = (BACKEND_DIR / "worker.js").read_bytes()
    assets_bytes = (BACKEND_DIR / "assets.js").read_bytes()
    admin_bytes = (BACKEND_DIR / "admin_assets.js").read_bytes()

    preserved_bindings = []
    keep_types = ["secret_text"]
    compat_date = "2024-09-23"
    compat_flags = []

    try:
        settings = (cf_request(requests, "GET", f"/accounts/{account_id}/workers/scripts/{worker_name}/settings", token).get("result") or {})
        compat_date = settings.get("compatibility_date") or compat_date
        compat_flags = settings.get("compatibility_flags") or []
        for b in settings.get("bindings") or []:
            if b.get("type") == "secret_text":
                continue
            preserved_bindings.append(b)
        print("🔒 تم قراءة الربط الحالي (D1 / Vars / Secrets) وسيتم الحفاظ عليه بالكامل.")
    except Exception as exc:
        print(f"ℹ️ تعذر قراءة /settings ({exc}) — سيتم تفعيل keep_bindings الشامل.")
        keep_types = ["secret_text", "plain_text", "d1", "kv_namespace", "r2_bucket", "service", "queue"]

    metadata = {
        "main_module": "worker.js",
        "compatibility_date": compat_date,
        "keep_bindings": keep_types,
    }
    if compat_flags:
        metadata["compatibility_flags"] = compat_flags
    if preserved_bindings:
        metadata["bindings"] = preserved_bindings

    files = {
        "metadata": (None, json.dumps(metadata), "application/json"),
        "worker.js": ("worker.js", worker_bytes, "application/javascript+module"),
        "assets.js": ("assets.js", assets_bytes, "application/javascript+module"),
        "admin_assets.js": ("admin_assets.js", admin_bytes, "application/javascript+module"),
    }

    print(f"🚀 جاري تحديث [{worker_name}] في مكانه...")
    cf_request(requests, "PUT", f"/accounts/{account_id}/workers/scripts/{worker_name}", token, files=files)
    print(f"✅ تم تحديث [{worker_name}] بنجاح!")


def put_secret(requests, account_id: str, worker_name: str, token: str, name: str, text: str) -> None:
    cf_request(
        requests,
        "PUT",
        f"/accounts/{account_id}/workers/scripts/{worker_name}/secrets",
        token,
        json={"name": name, "text": text, "type": "secret_text"},
    )
    print(f"  ✓ تم رفع السر: {name}")


def setup_secrets(requests, account_id: str, worker_name: str, token: str) -> str:
    print("\n🔐 إعداد أسرار الحماية للوحة المطور (/admin) وبوت تيليجرام:")
    sa_user = input("اسم مستخدم المطور لـ /admin [admin]: ").strip() or "admin"
    sa_pass = getpass.getpass("كلمة مرور المطور (8 أحرف على الأقل): ")
    if len(sa_pass) < 8:
        raise RuntimeError("كلمة مرور المطور يجب أن تكون 8 أحرف على الأقل.")

    salt_bytes = secrets.token_bytes(16)
    salt_hex = salt_bytes.hex()
    derived = hashlib.pbkdf2_hmac("sha256", sa_pass.encode("utf-8"), salt_bytes, 100000, dklen=32).hex()
    webhook_secret = secrets.token_urlsafe(32)

    put_secret(requests, account_id, worker_name, token, "SUPER_ADMIN_USERNAME", sa_user)
    put_secret(requests, account_id, worker_name, token, "SUPER_ADMIN_PASSWORD_SALT", salt_hex)
    put_secret(requests, account_id, worker_name, token, "SUPER_ADMIN_PASSWORD_HASH", derived)
    put_secret(requests, account_id, worker_name, token, "TELEGRAM_WEBHOOK_SECRET", webhook_secret)
    print("✅ تم إعداد جميع الأسرار بأمان! (لا تُحفظ هذه الأسرار محلياً)")
    return webhook_secret


def setup_webhook(requests, bot_token: str, webhook_url: str, webhook_secret: str) -> None:
    resp = requests.post(
        f"https://api.telegram.org/bot{bot_token}/setWebhook",
        json={"url": webhook_url, "secret_token": webhook_secret, "allowed_updates": ["message", "callback_query"]},
        timeout=30,
    )
    data = resp.json()
    if not data.get("ok"):
        raise RuntimeError(f"فشل تسجيل Webhook: {data}")
    print(f"✅ تم ربط Telegram Webhook مع Secret Token بنجاح: {webhook_url}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Safe Cloudflare Deployer for Maseer SaaS v4.0")
    parser.add_argument("--token", help="Cloudflare API Token (prefer CLOUDFLARE_API_TOKEN env var)")
    parser.add_argument("--account-id", help="Cloudflare Account ID")
    parser.add_argument("--worker", default=DEFAULT_WORKER_NAME)
    parser.add_argument("--worker-only", action="store_true")
    parser.add_argument("--check", action="store_true", help="Build assets & validate locally without uploading")
    parser.add_argument("--setup-secrets", action="store_true", help="Configure /admin PBKDF2 password & TELEGRAM_WEBHOOK_SECRET")
    parser.add_argument("--setup-webhook", action="store_true", help="Register Telegram webhook with secret_token")
    args = parser.parse_args()

    if args.check:
        stats = build_all()
        print("✅ الفحص المحلي ناجح 100%:")
        print(f"   • backend/worker.js:       {stats['worker_kb']:.1f} KB")
        print(f"   • backend/assets.js:       {stats['assets_kb']:.1f} KB")
        print(f"   • backend/admin_assets.js: {stats['admin_assets_kb']:.1f} KB")
        print(f"   • الإجمالي مضغوط (gzip):   {stats['total_gz_kb']:.1f} KB")
        return

    requests = require_requests()
    token = (args.token or os.environ.get("CLOUDFLARE_API_TOKEN", "")).strip() or getpass.getpass("أدخل Cloudflare API Token: ").strip()
    if not token:
        print("❌ Token مطلوب.")
        sys.exit(1)

    account_id = (args.account_id or "").strip() or discover_account_id(requests, token)

    if args.setup_secrets:
        wh_secret = setup_secrets(requests, account_id, args.worker, token)
        if args.setup_webhook:
            bot_token = os.environ.get("TELEGRAM_BOT_TOKEN") or getpass.getpass("أدخل TELEGRAM_BOT_TOKEN: ").strip()
            wh_url = input("رابط الـ Webhook [https://maseer-worker.sife12445.workers.dev/webhook/telegram]: ").strip() or "https://maseer-worker.sife12445.workers.dev/webhook/telegram"
            setup_webhook(requests, bot_token, wh_url, wh_secret)
        return

    if args.setup_webhook:
        bot_token = os.environ.get("TELEGRAM_BOT_TOKEN") or getpass.getpass("أدخل TELEGRAM_BOT_TOKEN: ").strip()
        wh_secret = os.environ.get("TELEGRAM_WEBHOOK_SECRET") or getpass.getpass("أدخل TELEGRAM_WEBHOOK_SECRET: ").strip()
        wh_url = input("رابط الـ Webhook [https://maseer-worker.sife12445.workers.dev/webhook/telegram]: ").strip() or "https://maseer-worker.sife12445.workers.dev/webhook/telegram"
        setup_webhook(requests, bot_token, wh_url, wh_secret)
        return

    update_worker(requests, account_id, args.worker, token)


if __name__ == "__main__":
    main()
