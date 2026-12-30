#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Maseer SaaS v4.0 — All-in-One GitHub REST Auto-Builder (.exe + .apk)
يرفع جميع ملفات Maseer_v4 تلقائياً إلى GitHub في Commit واحد (دون الحاجة لتثبيت git أو Node أو Rust أو Android SDK)،
ويشغّل بناء نسخة Windows (.exe - Tauri v2) ونسخة Android (.apk - Capacitor Signed Release)،
ثم يراقب البناء ويحمّل الملفات الجاهزة ويفك ضغطها داخل Maseer_v4/releases_output/.
"""

import argparse
import base64
import io
import os
import sys
import time
import zipfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List, Optional, Tuple

try:
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
except Exception:
    pass

try:
    import requests
except ImportError:
    print("[!] مكتبة requests غير مثبّتة. شغّل: pip install requests")
    sys.exit(1)

BASE_DIR = Path(__file__).resolve().parent
OUTPUT_DIR = BASE_DIR / "releases_output"
DEFAULT_REPO = "maseer-saas-v4"

WORKFLOW_EXE = "build-windows-exe.yml"
WORKFLOW_APK = "build-android-apk.yml"

GLOBAL_IGNORE_DIRS = {
    "__pycache__",
    ".git",
    "node_modules",
    "releases_output",
    ".wrangler",
    ".venv",
    "venv",
    ".idea",
    ".vscode",
}

PREFIX_IGNORE_DIRS = (
    "desktop/dist",
    "desktop/src-tauri/target",
    "mobile/www",
    "mobile/android",
    "mobile/ios",
)

IGNORE_EXTS = {".pyc", ".pyo", ".keystore", ".jks", ".p12", ".pem"}
IGNORE_FILES = {
    ".DS_Store",
    "Thumbs.db",
    ".env",
    ".dev.vars",
    ".cf_deploy_config.json",
    "keystore_base64.txt",
    "key.properties",
}

REQUIRED_FILES = [
    ".github/workflows/build-windows-exe.yml",
    ".github/workflows/build-android-apk.yml",
    "web/index.html",
    "desktop/src-tauri/tauri.conf.json",
    "mobile/capacitor.config.json",
]

GITHUB_API = "https://api.github.com"


def _is_ignored(rel_posix: str, path: Path) -> bool:
    parts = rel_posix.split("/")
    if any(part in GLOBAL_IGNORE_DIRS for part in parts[:-1]):
        return True
    for prefix in PREFIX_IGNORE_DIRS:
        if rel_posix == prefix or rel_posix.startswith(prefix + "/"):
            return True
    name = path.name
    if name in IGNORE_FILES or name.startswith(".env.") or name.endswith(".env"):
        return True
    if path.suffix.lower() in IGNORE_EXTS:
        return True
    return False


def collect_project_files() -> List[Tuple[str, Path]]:
    collected: List[Tuple[str, Path]] = []
    for p in BASE_DIR.rglob("*"):
        if not p.is_file():
            continue
        rel_posix = p.relative_to(BASE_DIR).as_posix()
        if _is_ignored(rel_posix, p):
            continue
        collected.append((rel_posix, p))

    collected.sort(key=lambda item: item[0].lower())
    present = {rel for rel, _ in collected}
    missing = [req for req in REQUIRED_FILES if req not in present]
    if missing:
        raise RuntimeError(f"ملفات أساسية مفقودة داخل {BASE_DIR}:\n  - " + "\n  - ".join(missing))
    return collected


def _format_size(num_bytes: int) -> str:
    if num_bytes < 1024:
        return f"{num_bytes} B"
    if num_bytes < 1024 * 1024:
        return f"{num_bytes / 1024:.1f} KB"
    return f"{num_bytes / (1024 * 1024):.2f} MB"


def _format_elapsed(seconds: float) -> str:
    total = max(0, int(seconds))
    m, s = divmod(total, 60)
    return f"{m:02d}:{s:02d}"


def _parse_iso_epoch(ts: str) -> float:
    return datetime.fromisoformat(ts.replace("Z", "+00:00")).timestamp()


class GitHubClient:
    def __init__(self, token: str):
        self.token = token.strip()
        self.session = requests.Session()
        self.session.headers.update(
            {
                "Authorization": f"Bearer {self.token}",
                "Accept": "application/vnd.github+json",
                "X-GitHub-Api-Version": "2022-11-28",
                "User-Agent": "MaseerAutoBuilder/4.0",
            }
        )

    def _req(self, method: str, path: str, **kwargs) -> requests.Response:
        url = path if path.startswith("http") else f"{GITHUB_API}{path}"
        kwargs.setdefault("timeout", 30)
        return self.session.request(method, url, **kwargs)

    def verify_token(self) -> Tuple[str, List[str]]:
        r = self._req("GET", "/user")
        if r.status_code != 200:
            raise RuntimeError(f"فشل التحقق من GitHub Token (HTTP {r.status_code}). تأكد من نسخ التوكن بشكل صحيح.")
        username = r.json()["login"]
        scopes_hdr = r.headers.get("X-OAuth-Scopes", "")
        scopes = [s.strip() for s in scopes_hdr.split(",") if s.strip()]
        print(f"[+] تم تسجيل الدخول إلى GitHub باسم: {username}")
        if scopes:
            print(f"[i] صلاحيات التوكن: {', '.join(scopes)}")
            missing = [s for s in ("repo", "workflow") if s not in scopes]
            if "repo" in missing:
                print("[!] تحذير: صلاحية [repo] غير مفعّلة في هذا التوكن!")
            if "workflow" in missing:
                print("[!] تحذير: صلاحية [workflow] غير مفعّلة — قد يرفض GitHub رفع ملفات .github/workflows/!")
        return username, scopes

    def ensure_repo(self, owner: str, repo_name: str, private: bool = True) -> str:
        r_check = self._req("GET", f"/repos/{owner}/{repo_name}")
        if r_check.status_code == 404:
            print(f"[i] جاري إنشاء المستودع {'الخاص' if private else 'العام'}: {owner}/{repo_name} ...")
            r_create = self._req(
                "POST",
                "/user/repos",
                json={
                    "name": repo_name,
                    "private": private,
                    "auto_init": True,
                    "description": "Maseer SaaS v4.0 — Educational Institution Management System",
                },
            )
            if r_create.status_code not in (200, 201):
                raise RuntimeError(f"فشل إنشاء المستودع (HTTP {r_create.status_code}): {r_create.text[:300]}")
            default_branch = r_create.json().get("default_branch") or "main"
            print(f"[+] تم إنشاء المستودع: {owner}/{repo_name} (الفرع: {default_branch})")
            # انتظر قليلاً حتى يجهز GitHub أول commit تلقائي
            for _ in range(15):
                r_ref = self._req("GET", f"/repos/{owner}/{repo_name}/git/ref/heads/{default_branch}")
                if r_ref.status_code == 200:
                    return default_branch
                time.sleep(1.0)
            raise RuntimeError("تأخر تهيئة المستودع الجديد على GitHub. أعد المحاولة بعد ثوانٍ.")

        if r_check.status_code != 200:
            raise RuntimeError(f"تعذّر الوصول للمستودع {owner}/{repo_name} (HTTP {r_check.status_code}): {r_check.text[:300]}")

        default_branch = r_check.json().get("default_branch") or "main"
        print(f"[i] سيتم التحديث داخل المستودع الحالي: {owner}/{repo_name} (الفرع: {default_branch})")

        r_ref = self._req("GET", f"/repos/{owner}/{repo_name}/git/ref/heads/{default_branch}")
        if r_ref.status_code in (404, 409):
            print("[i] المستودع فارغ — جاري تهيئة الفرع الأساسي بملف README.md ...")
            seed_b64 = base64.b64encode(b"# Maseer SaaS v4.0\n").decode("ascii")
            r_seed = self._req(
                "PUT",
                f"/repos/{owner}/{repo_name}/contents/README.md",
                json={"message": "Initialize repository", "content": seed_b64, "branch": default_branch},
            )
            if r_seed.status_code not in (200, 201):
                raise RuntimeError(f"فشل تهيئة المستودع الفارغ (HTTP {r_seed.status_code}): {r_seed.text[:250]}")
            time.sleep(1.5)

        return default_branch

    def push_atomic_commit(
        self, owner: str, repo_name: str, branch: str, files: List[Tuple[str, Path]]
    ) -> str:
        r_ref = self._req("GET", f"/repos/{owner}/{repo_name}/git/ref/heads/{branch}")
        if r_ref.status_code != 200:
            raise RuntimeError(f"فشل قراءة HEAD للفرع {branch} (HTTP {r_ref.status_code}): {r_ref.text[:200]}")
        parent_sha = r_ref.json()["object"]["sha"]

        total = len(files)
        print(f"\n[i] جاري رفع {total} ملفاً في Commit واحد ذرّي (Atomic Commit)...")
        tree_entries = []
        for idx, (rel_posix, path) in enumerate(files, start=1):
            raw = path.read_bytes()
            b64 = base64.b64encode(raw).decode("ascii")
            r_blob = self._req(
                "POST",
                f"/repos/{owner}/{repo_name}/git/blobs",
                json={"content": b64, "encoding": "base64"},
                timeout=60,
            )
            if r_blob.status_code not in (200, 201):
                raise RuntimeError(f"فشل رفع الملف {rel_posix} (HTTP {r_blob.status_code}): {r_blob.text[:250]}")
            blob_sha = r_blob.json()["sha"]
            tree_entries.append(
                {"path": rel_posix, "mode": "100644", "type": "blob", "sha": blob_sha}
            )
            print(f"  [{idx:02d}/{total:02d}] {rel_posix} ({_format_size(len(raw))})")

        r_tree = self._req(
            "POST",
            f"/repos/{owner}/{repo_name}/git/trees",
            json={"tree": tree_entries},
            timeout=60,
        )
        if r_tree.status_code not in (200, 201):
            raise RuntimeError(f"فشل إنشاء شجرة الملفات (HTTP {r_tree.status_code}): {r_tree.text[:250]}")
        tree_sha = r_tree.json()["sha"]

        stamp = datetime.now().strftime("%Y-%m-%d %H:%M")
        r_commit = self._req(
            "POST",
            f"/repos/{owner}/{repo_name}/git/commits",
            json={
                "message": f"Maseer SaaS v4.0 — Auto Sync & Build ({stamp})",
                "tree": tree_sha,
                "parents": [parent_sha],
            },
        )
        if r_commit.status_code not in (200, 201):
            raise RuntimeError(f"فشل إنشاء الـ Commit (HTTP {r_commit.status_code}): {r_commit.text[:250]}")
        commit_sha = r_commit.json()["sha"]

        r_upd = self._req(
            "PATCH",
            f"/repos/{owner}/{repo_name}/git/refs/heads/{branch}",
            json={"sha": commit_sha, "force": True},
        )
        if r_upd.status_code in (403, 422):
            raise RuntimeError(
                "تأكد من تفعيل صلاحية [workflow] بجانب [repo] عند إنشاء GitHub Token!\n"
                f"تفاصيل GitHub (HTTP {r_upd.status_code}): {r_upd.text[:300]}"
            )
        if r_upd.status_code != 200:
            raise RuntimeError(f"فشل تحديث الفرع {branch} (HTTP {r_upd.status_code}): {r_upd.text[:250]}")

        print(f"[+] تم رفع كل الملفات بنجاح! Commit: {commit_sha[:7]}")
        return commit_sha

    def trigger_workflow(self, owner: str, repo_name: str, workflow_file: str, branch: str) -> float:
        dispatch_epoch = datetime.now(timezone.utc).timestamp()
        for attempt in range(1, 5):
            r = self._req(
                "POST",
                f"/repos/{owner}/{repo_name}/actions/workflows/{workflow_file}/dispatches",
                json={"ref": branch},
            )
            if r.status_code == 204:
                print(f"[+] تم تشغيل المهمة: {workflow_file}")
                return dispatch_epoch
            if r.status_code == 404 and attempt < 4:
                print(f"  [...] انتظار فهرسة {workflow_file} على GitHub (محاولة {attempt}/4)...")
                time.sleep(3.5)
                continue
            if r.status_code == 403:
                raise RuntimeError(
                    f"لا توجد صلاحية لتشغيل {workflow_file} — تأكد من تفعيل صلاحية [workflow] في التوكن."
                )
            raise RuntimeError(f"فشل تشغيل {workflow_file} (HTTP {r.status_code}): {r.text[:250]}")
        return dispatch_epoch

    def find_triggered_run(
        self, owner: str, repo_name: str, workflow_file: str, min_epoch: float
    ) -> Optional[dict]:
        for _ in range(10):
            r = self._req(
                "GET",
                f"/repos/{owner}/{repo_name}/actions/workflows/{workflow_file}/runs",
                params={"per_page": 5},
            )
            if r.status_code == 200:
                runs = r.json().get("workflow_runs", [])
                for run in runs:
                    created = _parse_iso_epoch(run["created_at"])
                    if created >= min_epoch - 15:
                        return run
            time.sleep(3.0)
        return None

    def _download_artifact_zip(self, url: str) -> bytes:
        # requests strips Authorization automatically on cross-host redirects to Azure Blob Storage
        r = self.session.get(url, allow_redirects=True, stream=True, timeout=120)
        if r.status_code != 200:
            raise RuntimeError(f"فشل تحميل الـ Artifact (HTTP {r.status_code})")
        buf = io.BytesIO()
        for chunk in r.iter_content(chunk_size=65536):
            if chunk:
                buf.write(chunk)
        return buf.getvalue()

    def wait_and_download(
        self, owner: str, repo_name: str, targets: Dict[str, dict]
    ) -> Tuple[List[Path], bool]:
        start_time = time.time()
        max_wait_sec = 25 * 60
        pending = dict(targets)
        downloaded_files: List[Path] = []
        keystore_downloaded = False

        status_ar = {
            "queued": "في الانتظار",
            "in_progress": "جاري البناء",
            "waiting": "بانتظار عامل بناء",
            "requested": "تم الطلب",
            "pending": "قيد التجهيز",
        }

        print("\n" + "═" * 64)
        print("  ⏳ مراقبة حالة البناء على GitHub Actions (تحديث كل 12 ثانية)...")
        print("═" * 64)

        while pending:
            elapsed = time.time() - start_time
            if elapsed > max_wait_sec:
                print("\n[!] انتهت مهلة الانتظار (25 دقيقة). يمكنك متابعة البناء من رابط Actions.")
                break

            finished_keys = []
            parts = []
            for key, run in pending.items():
                label = "Windows EXE" if key == "exe" else "Android APK"
                r = self._req("GET", f"/repos/{owner}/{repo_name}/actions/runs/{run['id']}")
                if r.status_code != 200:
                    parts.append(f"{label}: جاري التحقق")
                    continue
                data = r.json()
                status = data.get("status", "")
                conclusion = data.get("conclusion")
                if status != "completed":
                    parts.append(f"{label}: {status_ar.get(status, status)}")
                    continue

                finished_keys.append(key)
                if conclusion == "success":
                    print(f"\n[✓] اكتمل بناء {label} بنجاح! ({_format_elapsed(elapsed)})")
                    files, got_ks = self._fetch_run_artifacts(owner, repo_name, key, run["id"])
                    downloaded_files.extend(files)
                    if got_ks:
                        keystore_downloaded = True
                else:
                    print(f"\n[!] فشل بناء {label} ({conclusion}) — التفاصيل:")
                    print(f"    {data.get('html_url', '')}")

            if parts:
                print(f"  [{_format_elapsed(elapsed)}] " + " | ".join(parts), flush=True)

            for k in finished_keys:
                pending.pop(k, None)

            if pending:
                time.sleep(12)

        return downloaded_files, keystore_downloaded

    def _fetch_run_artifacts(
        self, owner: str, repo_name: str, key: str, run_id: int
    ) -> Tuple[List[Path], bool]:
        r = self._req("GET", f"/repos/{owner}/{repo_name}/actions/runs/{run_id}/artifacts")
        if r.status_code != 200:
            print(f"  [!] تعذّر جلب قائمة الـ Artifacts (HTTP {r.status_code})")
            return [], False

        artifacts = r.json().get("artifacts", [])
        if not artifacts:
            print("  [!] لم يتم العثور على أي Artifacts مرفوعة لهذه المهمة.")
            return [], False

        extracted: List[Path] = []
        got_keystore = False
        for art in artifacts:
            name = art["name"]
            if "KEYSTORE" in name.upper():
                dest_dir = OUTPUT_DIR / "android_keystore"
                is_ks = True
            elif key == "exe":
                dest_dir = OUTPUT_DIR / "windows"
                is_ks = False
            else:
                dest_dir = OUTPUT_DIR / "android"
                is_ks = False

            dest_dir.mkdir(parents=True, exist_ok=True)
            print(f"  [↓] جاري تحميل: {name} ({_format_size(art.get('size_in_bytes', 0))}) ...")
            zip_bytes = self._download_artifact_zip(art["archive_download_url"])
            with zipfile.ZipFile(io.BytesIO(zip_bytes)) as zf:
                for member in zf.namelist():
                    if member.endswith("/"):
                        continue
                    filename = Path(member).name
                    if not filename:
                        continue
                    out_path = dest_dir / filename
                    with zf.open(member) as src, open(out_path, "wb") as dst:
                        dst.write(src.read())
                    extracted.append(out_path)
                    print(f"      ✓ تم الاستخراج: {out_path.relative_to(BASE_DIR)} ({_format_size(out_path.stat().st_size)})")
                    if is_ks and "keystore" in filename.lower():
                        got_keystore = True

        return extracted, got_keystore


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Maseer SaaS v4.0 — رفع وبناء EXE و APK تلقائياً عبر GitHub Actions"
    )
    parser.add_argument("--dry-run", action="store_true", help="فحص الملفات فقط دون رفع أو اتصال بالشبكة")
    parser.add_argument("--token", help="GitHub Personal Access Token (repo + workflow)")
    parser.add_argument("--repo", help=f"اسم المستودع (الافتراضي: {DEFAULT_REPO})")
    vis = parser.add_mutually_exclusive_group()
    vis.add_argument("--private", dest="private", action="store_true", default=None, help="إنشاء مستودع خاص")
    vis.add_argument("--public", dest="private", action="store_false", default=None, help="إنشاء مستودع عام")
    parser.add_argument(
        "--target",
        choices=["all", "exe", "apk", "none"],
        default=None,
        help="ماذا تريد أن تبني بعد الرفع: all / exe / apk / none",
    )
    parser.add_argument("--no-wait", action="store_true", help="عدم انتظار التحميل التلقائي بعد تشغيل البناء")
    return parser.parse_args()


def _ask_yes_no(prompt: str, default: bool = True) -> bool:
    raw = input(prompt).strip().lower()
    if not raw:
        return default
    if raw in ("y", "yes", "ن", "نعم"):
        return True
    if raw in ("n", "no", "ل", "لا"):
        return False
    return default


def main() -> None:
    args = parse_args()
    interactive_launch = (len(sys.argv) == 1) and sys.stdin.isatty()

    print("═" * 64)
    print("  🚀 Maseer SaaS v4.0 — Auto Builder (Windows .exe + Android .apk)")
    print("═" * 64)

    files = collect_project_files()
    total_size = sum(p.stat().st_size for _, p in files)
    print(f"[+] تم فحص مجلد المشروع: {len(files)} ملفاً ({_format_size(total_size)}) جاهزة للرفع.")

    if args.dry_run:
        print("\n[DRY-RUN] قائمة الملفات التي سيتم رفعها إلى جذر المستودع:")
        for idx, (rel_posix, path) in enumerate(files, start=1):
            print(f"  {idx:02d}. {rel_posix} ({_format_size(path.stat().st_size)})")
        print(f"\n[OK] الفحص التجريبي نجح بالكامل ({len(files)} ملفاً — {_format_size(total_size)}). لم يتم تعديل أو رفع أي شيء.")
        return

    token = (args.token or os.environ.get("GITHUB_TOKEN") or "").strip()
    if not token:
        print("\n🔑 أنشئ GitHub Token بصلاحيتي [repo] و[workflow] من هذا الرابط:")
        print("   https://github.com/settings/tokens/new?scopes=repo,workflow&description=Maseer-Builder")
        token = input("\nألصق GitHub Token هنا: ").strip()
    if not token:
        print("[!] التوكن فارغ — تم الإلغاء.")
        sys.exit(1)

    repo_name = (args.repo or "").strip()
    if not repo_name:
        repo_name = input(f"📦 اسم المستودع على GitHub [Enter = {DEFAULT_REPO}]: ").strip() or DEFAULT_REPO

    if args.private is None:
        private = _ask_yes_no("🔒 هل تريد جعل المستودع خاصاً (Private)؟ [Y/n]: ", default=True)
    else:
        private = args.private

    target = args.target
    if target is None:
        print("\n🛠️ اختر ما تريد بناءه الآن:")
        print("  1) نسخة الكمبيوتر (.exe) + نسخة الهاتف (.apk)  [الافتراضي]")
        print("  2) نسخة الكمبيوتر فقط (Windows .exe)")
        print("  3) نسخة الهاتف فقط (Android .apk)")
        print("  4) رفع الملفات إلى GitHub فقط بدون بناء")
        choice = input("اختيارك [1-4]: ").strip() or "1"
        target = {"1": "all", "2": "exe", "3": "apk", "4": "none"}.get(choice, "all")

    wait_download = False
    if target != "none":
        if args.no_wait:
            wait_download = False
        elif args.target is not None:
            wait_download = True
        else:
            wait_download = _ask_yes_no(
                "📥 هل تريد انتظار البناء وتحميل الـ EXE/APK تلقائياً إلى المجلد؟ [Y/n]: ", default=True
            )

    gh = GitHubClient(token)
    owner, _ = gh.verify_token()
    branch = gh.ensure_repo(owner, repo_name, private=private)
    gh.push_atomic_commit(owner, repo_name, branch, files)

    actions_url = f"https://github.com/{owner}/{repo_name}/actions"
    triggered: Dict[str, dict] = {}
    if target in ("all", "exe"):
        t0 = gh.trigger_workflow(owner, repo_name, WORKFLOW_EXE, branch)
        run = gh.find_triggered_run(owner, repo_name, WORKFLOW_EXE, t0)
        if run:
            triggered["exe"] = run
    if target in ("all", "apk"):
        t0 = gh.trigger_workflow(owner, repo_name, WORKFLOW_APK, branch)
        run = gh.find_triggered_run(owner, repo_name, WORKFLOW_APK, t0)
        if run:
            triggered["apk"] = run

    if target == "none":
        print("\n✅ تم رفع جميع ملفات Maseer_v4 بنجاح!")
        print(f"🔗 المستودع: https://github.com/{owner}/{repo_name}")
        return

    if not wait_download or not triggered:
        print("\n" + "═" * 64)
        print("  ✅ تم رفع المشروع وبدء البناء على GitHub Actions!")
        print(f"  🔗 تابع التقدم وحمّل الملفات من: {actions_url}")
        print("═" * 64)
        return

    downloaded, got_ks = gh.wait_and_download(owner, repo_name, triggered)

    print("\n" + "═" * 64)
    if downloaded:
        print(f"  ✅ اكتمل! تم حفظ الملفات داخل: {OUTPUT_DIR}")
        for fp in downloaded:
            print(f"     • {fp.name} ({_format_size(fp.stat().st_size)})")
        if got_ks:
            print("\n  🔐 ملاحظة مهمة لتحديثات أندرويد المستقبلية:")
            print("     تم إنشاء مفتاح توقيع جديد في releases_output/android_keystore/keystore_base64.txt")
            print("     احفظ محتواه مرة واحدة داخل GitHub Secrets باسم ANDROID_KEYSTORE_BASE64")
            print("     حتى تتثبّت التحديثات القادمة فوق التطبيق القديم دون حذفه.")
        if sys.platform == "win32":
            try:
                os.startfile(str(OUTPUT_DIR))
            except Exception:
                pass
    else:
        print(f"  ℹ️ لم يتم تحميل ملفات. راجع تفاصيل البناء في: {actions_url}")
    print("═" * 64)

    if interactive_launch:
        try:
            input("\nاضغط Enter للخروج...")
        except EOFError:
            pass


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n[!] تم إيقاف السكربت بواسطة المستخدم.")
        sys.exit(130)
    except Exception as exc:
        print(f"\n[!] حدث خطأ: {exc}")
        sys.exit(1)
