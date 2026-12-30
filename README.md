# نظام مسير Maseer SaaS v4.0 (نسخة مستقلة ومؤمّنة بالكامل)

هذه النسخة مبنية في **مجلد مستقل تماماً (`Maseer_v4`)** دون أي تعديل على ملفات السورس الأصلي، وتجمع:
- **الويب (Web SaaS)** + **لوحة المطور `/admin`** (محمية بـ PBKDF2 + تحقق ثنائي عبر تيليجرام 2FA)
- **بوت تيليجرام محصّن** (متزامن 100% مع `/admin` ونفس قاعدة بيانات Cloudflare D1)
- **تطبيق سطح مكتب Windows `.exe`** خفيف جداً عبر **Tauri v2** (بدون Electron — حجم ~6MB واستهلاك RAM قليل جداً)
- **تطبيق أندرويد `.apk`** عبر **Capacitor Hybrid Native** مع دعم كاميرا QR والوضع غير المتصل
- **3 Workflows جاهزة في GitHub Actions** لبناء `.exe` و`.apk` والنشر التلقائي على Cloudflare

---

## 🔒 1. خطوة الأمان الأولى (مهمة جداً قبل الرفع على GitHub)
1. **قم فوراً بإلغاء وتغيير (Revoke/Rotate)** الـ Cloudflare API Token القديم الذي كان محفوظاً في `.cf_deploy_config.json` داخل المجلد الأصلي.
2. لا ترفع `.cf_deploy_config.json` أبداً إلى GitHub (تم إضافته إلى `.gitignore` تلقائياً).

---

## ☁️ 2. رفع النسخة الجديدة على Cloudflare + تفعيل `/admin`
من داخل مجلد `Maseer_v4`:

```powershell
# 1) فحص محلي وتوليد assets.js و admin_assets.js
python deploy_cloudflare.py --check

# 2) رفع التحديث إلى maseer-worker (يحافظ 100% على قاعدة D1 والأسرار)
$env:CLOUDFLARE_API_TOKEN = "التوكن_الجديد_هنا"
python deploy_cloudflare.py --worker-only

# 3) إعداد كلمة مرور /admin (مشفرة PBKDF2) + TELEGRAM_WEBHOOK_SECRET + ربط Webhook تلقائياً
python deploy_cloudflare.py --setup-secrets --setup-webhook
```

بعد ذلك افتح لوحة المطور عبر:
`https://maseer-worker.sife12445.workers.dev/admin`
- عند إدخال اسم المستخدم وكلمة المرور سيصلك **كود 6 أرقام + زر موافقة فورية** على بوت تيليجرام.
- يمكنك أيضاً ربط Webhook لاحقاً من داخل قسم **الأمان وتيليجرام** في `/admin` بضغطة زر!

> **ملاحظة:** الجداول الجديدة (`superadmin_sessions`, `superadmin_2fa_challenges`, `upgrade_requests`, `rate_limits`, `app_releases`...) تُنشأ تلقائياً في أول طلب بفضل `ensureSchemaUpgrades`، وملف `schema.sql` متوفر أيضاً لإنشاء قاعدة D1 جديدة من الصفر.

---

## 🖥️ 3. بناء نسخة Windows (`.exe` — Tauri v2) عبر GitHub Actions
1. ارفع محتويات مجلد **`Maseer_v4`** إلى مستودع GitHub خاص (**Private Repo**).
2. ادخل إلى تبويب **Actions** -> اختر **Build Windows Desktop (.exe - Tauri v2)** -> اضغط **Run workflow**.
3. بعد ~3–5 دقائق ستجد ملف المثبّت **`Maseer-Windows-EXE`** جاهزاً للتحميل من قسم **Artifacts**.
4. إذا دفعت Git Tag مثل `v4.0.0`، يُنشئ GitHub Actions صفحة **Release** ويرفق فيها ملف `.exe` تلقائياً!

---

## 📱 4. بناء تطبيق Android (`.apk` — Capacitor) عبر GitHub Actions
1. من تبويب **Actions** -> اختر **Build Android APK (Capacitor Hybrid Native)** -> اضغط **Run workflow**.
2. بعد ~3 دقائق ستجد ملف **`Maseer-Android-APK`** جاهزاً للتحميل والتثبيت.
3. **(اختياري لتوقيع Release APK):** أضف الأسرار التالية في GitHub Repository Secrets:
   - `ANDROID_KEYSTORE_BASE64`
   - `ANDROID_KEYSTORE_PASSWORD`
   - `ANDROID_KEY_ALIAS`
   - `ANDROID_KEY_PASSWORD`

---

## 🤖 5. النشر التلقائي على Cloudflare من GitHub Actions
أضف هذين السرين في **GitHub Repository Secrets**:
- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

وسيتم تحديث `maseer-worker` تلقائياً عند كل `push` على فرع `main` أو يدوياً عبر `workflow_dispatch`.

---

## ✨ أبرز ما أُضيف وأُصلح في Maseer v4.0
- **الأمان:** إغلاق ثغرة تزييف Webhook تيليجرام (`X-Telegram-Bot-Api-Secret-Token` + `timingSafeEqual`)، إصلاح CORS+CSRF، منع سحب بيانات الطلاب من بوابة الأولياء (`public_token` + تحقق آخر 4 أرقام للبطاقات القديمة + Rate Limit)، فحص حد الباقة عند استيراد النسخة الاحتياطية مع **استيراد ذري لا يمسح البيانات عند الخطأ**، تشفير حقيقي للنسخ الاحتياطي بـ **`AES-256-GCM`**، CSP صارم على `/admin`، وفصل بوت تيليجرام كل مؤسسة عن بوت المطور!
- **الأخطاء البرمجية:** إصلاح خصم الحصص العشوائي في الحضور اليدوي، السماح لماسح QR بترقية "غائب" إلى "حاضر"، إصلاح حساب رواتب الأساتذة بالنسبة المئوية، إصلاح التوقيت المحلي للجزائر (`UTC+1`)، إصلاح صلاحية الجلسات ISO `T`، إصلاح روابط `org_xxx` في تيليجرام مع Pagination، الحفاظ على `classSessions` عند الاسترجاع، وإصلاح روابط الاقتران والتسجيل داخل EXE/APK.
- **التزامن الكامل:** فحص خفيف لرقم الإصدار `data_version` كل 25 ثانية عبر `/api/sync/version` للتحديث التلقائي بين الويب والـ EXE والـ APK + **طابور حضور Offline** يتزامن تلقائياً عند عودة الإنترنت!
- **التصميم وتجربة الاستخدام:** شريط تنقل سفلي للهاتف والأندرويد مع زر QR مركزي عائم، عرض بطاقات للطلاب على الشاشات الصغيرة، بحث سريع شامل **`Ctrl + K`** واختصار **`F2`** لماسح QR و**`Escape`** لإغلاق النوافذ، طباعة حرارية **`POS 80mm / 58mm`**، وإصلاح الوضع الليلي `color-scheme: dark`.
