/* Maseer SaaS v4.0 — Developer Control Center (/admin/app.js)
 * Zero inline event handlers (strict CSP compliant) */
(function () {
  "use strict";

  const TOKEN_KEY = "maseer_sa_token";
  const THEME_KEY = "maseer_sa_theme";
  let currentSec = "overview";
  let cachedPackages = [];
  let cachedAllFeatures = [];
  let cachedCodes = [];
  let orgsPage = 1;
  let active2FA = null;
  let pollTimer = null;
  let timerInterval = null;
  let confirmResolve = null;

  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[m]));

  function toast(msg, kind = "info") {
    const wrap = $("toast-wrap");
    if (!wrap) return;
    const el = document.createElement("div");
    el.className = "toast " + kind;
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => el.remove(), 3800);
  }

  function askConfirm(title, message) {
    return new Promise((resolve) => {
      confirmResolve = resolve;
      $("confirm-title").textContent = title;
      $("confirm-msg").textContent = message;
      $("modal-confirm").classList.remove("hidden");
    });
  }

  function getToken() { return localStorage.getItem(TOKEN_KEY) || ""; }
  function setToken(t) { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); }

  async function api(path, opts = {}) {
    const headers = Object.assign({ "Content-Type": "application/json" }, opts.headers || {});
    const tok = getToken();
    if (tok) headers["Authorization"] = "Bearer " + tok;
    const resp = await fetch(path, Object.assign({}, opts, { headers, credentials: "include" }));
    if (resp.status === 401 && !path.includes("/auth/login") && !path.includes("/auth/verify-2fa")) {
      setToken("");
      showAuth();
      throw new Error("انتهت الجلسة");
    }
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || data.success === false) throw new Error(data.error || ("HTTP " + resp.status));
    return data;
  }

  function stop2FAPoll() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
    active2FA = null;
  }

  function showAuth() {
    stop2FAPoll();
    $("admin-shell").classList.add("hidden");
    $("auth-screen").classList.remove("hidden");
    $("sa-login-form").classList.remove("hidden");
    $("sa-2fa-panel").classList.add("hidden");
  }

  function showApp(username) {
    stop2FAPoll();
    $("sa-admin-name").textContent = username || "admin";
    $("auth-screen").classList.add("hidden");
    $("admin-shell").classList.remove("hidden");
    switchSec("overview");
  }

  const TITLES = {
    overview: "نظرة عامة على المنصة",
    orgs: "إدارة المؤسسات والمشتركين",
    upgrades: "صندوق طلبات الترقية",
    packages: "إدارة الباقات ومصفوفة الميزات",
    codes: "مصنع أكواد التفعيل",
    broadcasts: "الإعلانات والتنبيهات المستهدفة",
    releases: "إدارة إصدارات EXE و APK",
    security: "الأمان وبوت تيليجرام"
  };

  function switchSec(sec) {
    currentSec = sec;
    document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.sec === sec));
    document.querySelectorAll(".sec").forEach((s) => s.classList.toggle("active", s.id === "sec-" + sec));
    $("sa-page-title").textContent = TITLES[sec] || sec;
    $("admin-sidebar").classList.remove("open");
    loadCurrentSection();
  }

  async function loadCurrentSection() {
    try {
      if (currentSec === "overview") await loadOverview();
      else if (currentSec === "orgs") await loadOrgs();
      else if (currentSec === "upgrades") await loadUpgrades();
      else if (currentSec === "packages") await loadPackages();
      else if (currentSec === "codes") await loadCodes();
      else if (currentSec === "broadcasts") await loadBroadcasts();
      else if (currentSec === "releases") await loadReleases();
      else if (currentSec === "security") await loadSecurity();
    } catch (err) {
      toast(err.message, "err");
    }
  }

  function statusBadge(st) {
    const map = { active: ["b-ok", "نشطة"], trial: ["b-info", "تجريبية"], expired: ["b-warn", "منتهية"], blocked: ["b-err", "محظورة"], pending: ["b-warn", "معلّق"], approved: ["b-ok", "مقبول"], rejected: ["b-err", "مرفوض"] };
    const [cls, lbl] = map[st] || ["b-info", st];
    return `<span class="badge ${cls}">${esc(lbl)}</span>`;
  }

  async function loadOverview() {
    const data = await api("/api/superadmin/overview");
    const k = data.kpis;
    $("ov-kpi-grid").innerHTML = [
      ["إجمالي المؤسسات", k.totalOrgs, ""],
      ["المؤسسات النشطة", k.activeCount, "text-success"],
      ["الفترة التجريبية", k.trialCount, "text-accent"],
      ["منتهية / محظورة", `${k.expiredCount} / ${k.blockedCount}`, "text-danger"],
      ["إجمالي الطلاب", k.totalStudents, "text-purple"],
      ["طلبات ترقية معلّقة", k.pendingUpgrades, "text-warn"],
      ["أكواد غير مستخدمة", k.unusedCodes, ""],
      ["حضور عبر QR", k.qrAtt, "text-accent"]
    ].map(([l, v, c]) => `<div class="kpi-card"><span class="k-label">${esc(l)}</span><strong class="k-val ${c}">${esc(v)}</strong></div>`).join("");

    const badge = $("nav-upg-badge");
    badge.textContent = k.pendingUpgrades;
    badge.classList.toggle("hidden", k.pendingUpgrades <= 0);

    $("ov-expiring-wrap").innerHTML = data.expiringSoon.length === 0
      ? `<div class="empty">ممتاز — لا توجد اشتراكات تنتهي قريباً</div>`
      : `<table><thead><tr><th>المؤسسة</th><th>الباقة</th><th>ينتهي</th><th>المتبقي</th></tr></thead><tbody>` +
        data.expiringSoon.map((o) => `<tr><td><strong>${esc(o.name)}</strong></td><td>${esc(o.package_id)}</td><td dir="ltr">${esc((o.subscription_end || "").slice(0, 10))}</td><td><span class="badge b-warn">${o.daysLeft} يوم</span></td></tr>`).join("") + `</tbody></table>`;

    $("ov-capacity-wrap").innerHTML = data.nearCapacity.length === 0
      ? `<div class="empty">لا توجد مؤسسات قريبة من الامتلاء</div>`
      : `<table><thead><tr><th>المؤسسة</th><th>الاستخدام</th><th>النسبة</th></tr></thead><tbody>` +
        data.nearCapacity.map((o) => `<tr><td><strong>${esc(o.name)}</strong></td><td dir="ltr">${o.used} / ${o.max}</td><td><span class="badge ${o.pct >= 95 ? "b-err" : "b-warn"}">${o.pct}%</span></td></tr>`).join("") + `</tbody></table>`;

    renderAuditTable("ov-audit-wrap", data.recentAudit || []);
  }

  function renderAuditTable(targetId, rows) {
    $(targetId).innerHTML = rows.length === 0
      ? `<div class="empty">لا توجد سجلات</div>`
      : `<table><thead><tr><th>الوقت</th><th>المصدر</th><th>العملية</th><th>التفاصيل</th></tr></thead><tbody>` +
        rows.map((r) => `<tr><td dir="ltr">${esc((r.created_at || "").slice(0, 16).replace("T", " "))}</td><td><span class="badge ${r.source === "telegram" ? "b-purple" : "b-info"}">${r.source === "telegram" ? "تيليجرام" : "لوحة /admin"}</span></td><td>${esc(r.action_type)}</td><td>${esc(r.details)}</td></tr>`).join("") + `</tbody></table>`;
  }

  async function ensurePackagesLoaded() {
    if (cachedPackages.length > 0) return;
    const d = await api("/api/superadmin/packages");
    cachedPackages = d.packages || [];
    cachedAllFeatures = d.allFeatures || [];
    fillPackageSelects();
  }

  function fillPackageSelects() {
    const opts = cachedPackages.map((p) => `<option value="${esc(p.id)}">${esc(p.name_ar)} (${p.max_students})</option>`).join("");
    $("orgs-pkg-filter").innerHTML = `<option value="all">كل الباقات</option>` + opts;
    $("new-org-pkg").innerHTML = opts;
    $("code-gen-pkg").innerHTML = opts;
    $("bc-target-pkg").innerHTML = `<option value="">لكل الباقات</option>` + opts;
  }

  async function loadOrgs() {
    await ensurePackagesLoaded();
    const q = encodeURIComponent($("orgs-search").value.trim());
    const status = encodeURIComponent($("orgs-status-filter").value);
    const pkg = encodeURIComponent($("orgs-pkg-filter").value);
    const d = await api(`/api/superadmin/orgs?q=${q}&status=${status}&pkg=${pkg}&page=${orgsPage}`);
    const rows = d.orgs || [];
    $("orgs-table-wrap").innerHTML = rows.length === 0
      ? `<div class="empty">لا توجد مؤسسات مطابقة</div>`
      : `<table><thead><tr><th>المؤسسة</th><th>المستخدم</th><th>الباقة</th><th>الحالة</th><th>الطلاب</th><th>الجلسات</th><th>الانتهاء</th><th>إجراء</th></tr></thead><tbody>` +
        rows.map((o) => `<tr>
          <td><strong>${esc(o.name)}</strong></td>
          <td dir="ltr">${esc(o.username)}</td>
          <td><span class="badge b-purple">${esc(o.package_id)}</span></td>
          <td>${statusBadge(o.status)}</td>
          <td>${o.studentsCount}</td>
          <td>${o.activeSessionsCount}</td>
          <td dir="ltr">${esc((o.subscription_end || "").slice(0, 10))}</td>
          <td><button type="button" class="btn btn-ghost sm btn-view-org" data-id="${esc(o.id)}"><i class="fa-solid fa-sliders"></i> إدارة</button></td>
        </tr>`).join("") + `</tbody></table>`;

    const pages = Math.max(1, Math.ceil((d.total || 0) / (d.pageSize || 20)));
    let pgHtml = "";
    for (let i = 1; i <= pages; i++) {
      pgHtml += `<button type="button" class="btn ${i === orgsPage ? "btn-primary" : "btn-ghost"} sm pg-btn" data-page="${i}">${i}</button>`;
    }
    $("orgs-pagination").innerHTML = pages > 1 ? pgHtml : "";
  }

  async function openOrgDetail(orgId) {
    await ensurePackagesLoaded();
    const d = await api("/api/superadmin/orgs/" + encodeURIComponent(orgId));
    const o = d.org;
    $("od-title").textContent = `إدارة: ${o.name}`;
    const pkgOpts = cachedPackages.map((p) => `<option value="${esc(p.id)}" ${p.id === o.package_id ? "selected" : ""}>${esc(p.name_ar)} (${p.max_students})</option>`).join("");
    const featRows = (d.allFeatures || []).map((f) => {
      const ov = d.featureOverrides[f.key];
      const val = ov === undefined ? "inherit" : (ov ? "1" : "0");
      const inPkg = d.packageFeatures.includes(f.key);
      return `<div class="field"><label>${esc(f.label)} <small>(الباقة: ${inPkg ? "مفعّلة" : "معطّلة"})</small></label>
        <select class="od-feat" data-fkey="${esc(f.key)}">
          <option value="inherit" ${val === "inherit" ? "selected" : ""}>حسب الباقة</option>
          <option value="1" ${val === "1" ? "selected" : ""}>تفعيل إجباري</option>
          <option value="0" ${val === "0" ? "selected" : ""}>تعطيل إجباري</option>
        </select></div>`;
    }).join("");

    $("od-body").innerHTML = `
      <div class="health-grid">
        <div class="health-item"><strong>${d.stats.studentsCount}</strong><span>طالب</span></div>
        <div class="health-item"><strong>${d.stats.classesCount}</strong><span>فصل</span></div>
        <div class="health-item"><strong>${d.stats.txCount}</strong><span>معاملة</span></div>
        <div class="health-item"><strong>${d.sessions.length}</strong><span>جلسة نشطة</span></div>
      </div>
      <form id="od-update-form" class="stack-form mt-3" data-id="${esc(o.id)}">
        <div class="grid-2">
          <div class="field"><label>اسم المؤسسة</label><input id="od-name" value="${esc(o.name)}"></div>
          <div class="field"><label>الحالة</label>
            <select id="od-status">
              <option value="active" ${o.status === "active" ? "selected" : ""}>نشطة</option>
              <option value="trial" ${o.status === "trial" ? "selected" : ""}>تجريبية</option>
              <option value="expired" ${o.status === "expired" ? "selected" : ""}>منتهية</option>
              <option value="blocked" ${o.status === "blocked" ? "selected" : ""}>محظورة</option>
            </select>
          </div>
        </div>
        <div class="grid-2">
          <div class="field"><label>الباقة</label><select id="od-pkg">${pkgOpts}</select></div>
          <div class="field"><label>تمديد إضافي بالأيام</label><input id="od-extend" type="number" min="0" value="0"></div>
        </div>
        <div class="field"><label>إعادة تعيين كلمة مرور المدير (اختياري - 6+)</label><input id="od-pwd" dir="ltr" placeholder="اتركه فارغاً للإبقاء"></div>
        <div class="check-grid">${featRows}</div>
        <button type="submit" class="btn btn-primary">حفظ التعديلات</button>
      </form>
      <div class="btn-row mt-3">
        <button id="od-revoke-btn" type="button" class="btn btn-warn sm" data-id="${esc(o.id)}"><i class="fa-solid fa-right-from-bracket"></i> إنهاء كل الجلسات</button>
        <button id="od-delete-btn" type="button" class="btn btn-danger sm" data-id="${esc(o.id)}" data-name="${esc(o.name)}"><i class="fa-solid fa-trash"></i> حذف المؤسسة نهائياً</button>
      </div>
      <div class="mt-3">
        <strong class="muted">الأجهزة المسجّلة (${d.devices.length})</strong>
        <div class="table-wrap mt-2"><table><thead><tr><th>الجهاز</th><th>IP</th><th>الحالة</th><th>إجراء</th></tr></thead><tbody>
          ${d.devices.length === 0 ? `<tr><td colspan="4" class="empty">لا توجد أجهزة</td></tr>` : d.devices.map((dev) => `<tr>
            <td>${esc(dev.device_name)}</td><td dir="ltr">${esc(dev.ip_address)}</td>
            <td>${statusBadge(dev.status === "blocked" ? "blocked" : "active")}</td>
            <td><button type="button" class="btn btn-ghost sm btn-toggle-dev" data-org="${esc(o.id)}" data-dev="${esc(dev.id)}">${dev.status === "blocked" ? "فك الحظر" : "حظر"}</button></td>
          </tr>`).join("")}
        </tbody></table></div>
      </div>`;
    $("modal-org-detail").classList.remove("hidden");
  }

  async function loadUpgrades() {
    const d = await api("/api/superadmin/upgrade-requests");
    const rows = d.requests || [];
    $("upgrades-table-wrap").innerHTML = rows.length === 0
      ? `<div class="empty">لا توجد طلبات ترقية حالياً</div>`
      : `<table><thead><tr><th>#</th><th>المؤسسة</th><th>من</th><th>إلى</th><th>الهاتف</th><th>ملاحظة</th><th>الحالة</th><th>إجراء</th></tr></thead><tbody>` +
        rows.map((r) => `<tr>
          <td>#${r.id}</td><td><strong>${esc(r.org_name || r.organization_id)}</strong></td>
          <td>${esc(r.current_package_id)}</td><td><span class="badge b-purple">${esc(r.target_package_id)}</span></td>
          <td dir="ltr">${esc(r.contact_phone || "-")}</td><td>${esc(r.note || "-")}</td><td>${statusBadge(r.status)}</td>
          <td>${r.status === "pending" ? `<div class="btn-row">
            <button type="button" class="btn btn-success sm btn-upg-act" data-id="${r.id}" data-act="approve">موافقة</button>
            <button type="button" class="btn btn-danger sm btn-upg-act" data-id="${r.id}" data-act="reject">رفض</button>
          </div>` : esc(r.resolved_by || "-")}</td>
        </tr>`).join("") + `</tbody></table>`;
  }

  async function loadPackages() {
    const d = await api("/api/superadmin/packages");
    cachedPackages = d.packages || [];
    cachedAllFeatures = d.allFeatures || [];
    fillPackageSelects();
    $("packages-grid").innerHTML = cachedPackages.map((p) => {
      const fMap = {};
      cachedAllFeatures.forEach((f) => { fMap[f.key] = f.label; });
      const tags = (p.features || []).map((fk) => `<span class="badge b-ok">${esc(fMap[fk] || fk)}</span>`).join("");
      return `<div class="pkg-card">
        <div style="display:flex;justify-content:space-between;align-items:center;"><h4>${esc(p.name_ar)}</h4><span class="badge b-info">${p.orgsCount} مؤسسة</span></div>
        <div class="muted" dir="ltr">${esc(p.id)} • حتى ${p.max_students} طالب</div>
        <div style="font-weight:900;color:var(--accent);">${esc(p.price_label || "-")}</div>
        <div class="muted">${esc(p.description_ar || "")}</div>
        <div class="feat-tags">${tags || `<span class="muted">بدون ميزات إضافية</span>`}</div>
        <div class="btn-row mt-2">
          <button type="button" class="btn btn-ghost sm flex-1 btn-edit-pkg" data-id="${esc(p.id)}">تعديل</button>
          <button type="button" class="btn btn-danger-soft sm btn-del-pkg" data-id="${esc(p.id)}"><i class="fa-solid fa-trash"></i></button>
        </div>
      </div>`;
    }).join("");
  }

  function openPackageModal(pkgId = null) {
    const p = pkgId ? cachedPackages.find((x) => x.id === pkgId) : null;
    $("pkg-modal-title").textContent = p ? `تعديل باقة: ${p.name_ar}` : "إضافة باقة جديدة";
    $("pkg-id").value = p ? p.id : "";
    $("pkg-id").disabled = !!p;
    $("pkg-name").value = p ? p.name_ar : "";
    $("pkg-max").value = p ? p.max_students : 100;
    $("pkg-price").value = p ? (p.price_label || "") : "";
    $("pkg-desc").value = p ? (p.description_ar || "") : "";
    const cur = new Set(p ? (p.features || []) : []);
    $("pkg-feats-list").innerHTML = cachedAllFeatures.map((f) => `<label class="check-row"><input type="checkbox" class="pkg-feat-cb" value="${esc(f.key)}" ${cur.has(f.key) ? "checked" : ""}><span>${esc(f.label)}</span></label>`).join("");
    $("modal-package").classList.remove("hidden");
  }

  async function loadCodes() {
    await ensurePackagesLoaded();
    const d = await api("/api/superadmin/codes");
    cachedCodes = d.codes || [];
    $("codes-table-wrap").innerHTML = cachedCodes.length === 0
      ? `<div class="empty">لا توجد أكواد بعد</div>`
      : `<table><thead><tr><th>الكود</th><th>الباقة</th><th>المدة</th><th>الحالة</th><th>المستخدم</th><th>إجراء</th></tr></thead><tbody>` +
        cachedCodes.map((c) => `<tr>
          <td dir="ltr"><strong>${esc(c.code)}</strong></td>
          <td>${esc(c.package_id)}</td><td>${c.duration_days} يوم</td>
          <td>${c.is_used ? `<span class="badge b-err">مستخدم</span>` : `<span class="badge b-ok">جاهز</span>`}</td>
          <td>${esc(c.org_name || c.used_by_org_id || "-")}</td>
          <td>${!c.is_used ? `<button type="button" class="btn btn-danger-soft sm btn-del-code" data-code="${esc(c.code)}"><i class="fa-solid fa-trash"></i></button>` : "-"}</td>
        </tr>`).join("") + `</tbody></table>`;
  }

  async function loadBroadcasts() {
    await ensurePackagesLoaded();
    const d = await api("/api/superadmin/broadcasts");
    const rows = d.broadcasts || [];
    $("bc-table-wrap").innerHTML = rows.length === 0
      ? `<div class="empty">لا توجد إعلانات</div>`
      : `<table><thead><tr><th>الرسالة</th><th>النوع</th><th>الاستهداف</th><th>الحالة</th><th>إجراء</th></tr></thead><tbody>` +
        rows.map((b) => `<tr>
          <td>${esc(b.message)}</td><td>${esc(b.kind)}</td>
          <td>${esc(b.target_org_id ? "مؤسسة " + b.target_org_id : (b.target_package_id ? "باقة " + b.target_package_id : "الجميع"))}</td>
          <td>${b.is_active ? `<span class="badge b-ok">نشط</span>` : `<span class="badge b-err">متوقف</span>`}</td>
          <td>${b.is_active ? `<button type="button" class="btn btn-danger-soft sm btn-stop-bc" data-id="${b.id}">إيقاف</button>` : "-"}</td>
        </tr>`).join("") + `</tbody></table>`;
  }

  async function loadReleases() {
    const d = await api("/api/superadmin/releases");
    const w = d.releases?.windows;
    const a = d.releases?.android;
    if (w) { $("rel-win-ver").value = w.version; $("rel-win-url").value = w.download_url; $("rel-win-notes").value = w.release_notes || ""; $("rel-win-mandatory").checked = !!w.is_mandatory; }
    if (a) { $("rel-and-ver").value = a.version; $("rel-and-url").value = a.download_url; $("rel-and-notes").value = a.release_notes || ""; $("rel-and-mandatory").checked = !!a.is_mandatory; }
  }

  async function loadSecurity() {
    const d = await api("/api/superadmin/security");
    const tg = d.telegram || {};
    $("tg-health-box").innerHTML = [
      ["Bot Token", tg.hasBotToken ? "مضبوط ✓" : "مفقود ✕"],
      ["Admin ID", tg.hasAdminId ? "مضبوط ✓" : "مفقود ✕"],
      ["Webhook Secret", tg.hasWebhookSecret ? "مضبوط ✓" : "مفقود ✕"],
      ["Telegram 2FA", tg.twoFactorEnabled ? "مفعّل ✓" : "معطّل"]
    ].map(([k, v]) => `<div class="health-item"><strong>${esc(v)}</strong><span>${esc(k)}</span></div>`).join("");

    $("d1-stats-box").innerHTML = Object.entries(d.tableCounts || {}).map(([tb, c]) => `<div class="health-item"><strong>${c}</strong><span>${esc(tb)}</span></div>`).join("");

    $("lockouts-table-wrap").innerHTML = (d.lockouts || []).length === 0
      ? `<div class="empty">لا توجد محاولات دخول مقفولة</div>`
      : `<table><thead><tr><th>IP</th><th>المستخدم</th><th>المحاولات</th><th>القفل حتى</th></tr></thead><tbody>` +
        d.lockouts.map((l) => `<tr><td dir="ltr">${esc(l.ip_address)}</td><td dir="ltr">${esc(l.username)}</td><td>${l.attempts_count}</td><td dir="ltr">${esc((l.locked_until || "-").slice(0, 19).replace("T", " "))}</td></tr>`).join("") + `</tbody></table>`;

    renderAuditTable("sa-audit-table-wrap", d.auditLogs || []);
  }

  function start2FAPolling(challengeId, expiresInSeconds) {
    stop2FAPoll();
    active2FA = challengeId;
    let remaining = expiresInSeconds || 300;
    const draw = () => {
      const m = String(Math.floor(remaining / 60)).padStart(2, "0");
      const s = String(remaining % 60).padStart(2, "0");
      $("sa-2fa-timer").textContent = `${m}:${s}`;
    };
    draw();
    timerInterval = setInterval(() => {
      remaining = Math.max(0, remaining - 1);
      draw();
      if (remaining === 0) { stop2FAPoll(); showAuth(); toast("انتهت صلاحية رمز التحقق", "warn"); }
    }, 1000);
    pollTimer = setInterval(async () => {
      if (!active2FA) return;
      try {
        const res = await fetch("/api/superadmin/auth/2fa-status?challengeId=" + encodeURIComponent(active2FA), { credentials: "include" });
        const d = await res.json();
        if (d.token) { setToken(d.token); showApp(d.admin?.username); toast("تم تسجيل الدخول عبر موافقة تيليجرام", "ok"); }
        else if (d.status === "rejected") { stop2FAPoll(); showAuth(); toast("تم رفض الدخول من تيليجرام", "err"); }
        else if (d.status === "expired") { stop2FAPoll(); showAuth(); toast("انتهت صلاحية الطلب", "warn"); }
      } catch (e) {}
    }, 2000);
  }

  function bindEvents() {
    $("sa-theme-btn").addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem(THEME_KEY, next);
      $("sa-theme-btn").innerHTML = `<i class="fa-solid ${next === "dark" ? "fa-sun" : "fa-moon"}"></i>`;
    });
    $("sa-menu-toggle").addEventListener("click", () => $("admin-sidebar").classList.toggle("open"));
    $("sa-refresh-btn").addEventListener("click", loadCurrentSection);
    document.querySelectorAll(".nav-item").forEach((b) => b.addEventListener("click", () => switchSec(b.dataset.sec)));
    document.querySelectorAll(".modal-close").forEach((b) => b.addEventListener("click", () => $(b.dataset.close).classList.add("hidden")));

    $("confirm-ok").addEventListener("click", () => { $("modal-confirm").classList.add("hidden"); if (confirmResolve) confirmResolve(true); });
    $("confirm-cancel").addEventListener("click", () => { $("modal-confirm").classList.add("hidden"); if (confirmResolve) confirmResolve(false); });

    $("sa-login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      $("sa-login-error").classList.add("hidden");
      $("sa-login-btn").disabled = true;
      try {
        const d = await api("/api/superadmin/auth/login", { method: "POST", body: JSON.stringify({ username: $("sa-username").value.trim(), password: $("sa-password").value }) });
        if (d.requires2FA) {
          $("sa-login-form").classList.add("hidden");
          $("sa-2fa-panel").classList.remove("hidden");
          start2FAPolling(d.challengeId, d.expiresInSeconds);
        } else if (d.token) {
          setToken(d.token);
          showApp(d.admin?.username);
        }
      } catch (err) {
        $("sa-login-error").textContent = err.message;
        $("sa-login-error").classList.remove("hidden");
      } finally {
        $("sa-login-btn").disabled = false;
      }
    });

    $("sa-2fa-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      $("sa-2fa-error").classList.add("hidden");
      try {
        const d = await api("/api/superadmin/auth/verify-2fa", { method: "POST", body: JSON.stringify({ challengeId: active2FA, code: $("sa-otp-input").value.trim() }) });
        if (d.token) { setToken(d.token); showApp(d.admin?.username); }
      } catch (err) {
        $("sa-2fa-error").textContent = err.message;
        $("sa-2fa-error").classList.remove("hidden");
      }
    });
    $("sa-2fa-cancel").addEventListener("click", showAuth);
    $("sa-logout-btn").addEventListener("click", async () => {
      try { await api("/api/superadmin/auth/logout", { method: "POST" }); } catch (e) {}
      setToken(""); showAuth();
    });

    // Organizations filters & create
    $("orgs-search").addEventListener("input", () => { orgsPage = 1; loadOrgs(); });
    $("orgs-status-filter").addEventListener("change", () => { orgsPage = 1; loadOrgs(); });
    $("orgs-pkg-filter").addEventListener("change", () => { orgsPage = 1; loadOrgs(); });
    $("ov-btn-new-org").addEventListener("click", async () => { await ensurePackagesLoaded(); $("new-org-result").classList.add("hidden"); $("modal-create-org").classList.remove("hidden"); });
    $("btn-open-create-org").addEventListener("click", async () => { await ensurePackagesLoaded(); $("new-org-result").classList.add("hidden"); $("modal-create-org").classList.remove("hidden"); });

    $("create-org-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const d = await api("/api/superadmin/orgs", {
          method: "POST",
          body: JSON.stringify({
            name: $("new-org-name").value.trim(),
            adminName: $("new-org-admin").value.trim(),
            username: $("new-org-user").value.trim(),
            packageId: $("new-org-pkg").value,
            days: Number($("new-org-days").value) || 30,
            password: $("new-org-pwd").value
          })
        });
        const o = d.org;
        const msg = `مرحباً بكم في منصة مسير Maseer 🎓\nالمؤسسة: ${o.name}\nرابط الدخول: ${location.origin}\nاسم المستخدم: ${o.username}\nكلمة المرور: ${o.password}\nالباقة: ${o.packageId}\nصالح حتى: ${o.subscriptionEnd.slice(0, 10)}`;
        $("new-org-result").textContent = msg;
        $("new-org-result").classList.remove("hidden");
        if (navigator.clipboard) navigator.clipboard.writeText(msg).catch(() => {});
        toast("تم إنشاء المؤسسة ونسخ رسالة الترحيب", "ok");
        $("create-org-form").reset();
        loadOrgs();
      } catch (err) { toast(err.message, "err"); }
    });

    // Packages
    $("btn-open-create-pkg").addEventListener("click", () => openPackageModal(null));
    $("pkg-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const features = Array.from(document.querySelectorAll(".pkg-feat-cb:checked")).map((c) => c.value);
        await api("/api/superadmin/packages", {
          method: "POST",
          body: JSON.stringify({ id: $("pkg-id").value.trim(), name_ar: $("pkg-name").value.trim(), max_students: Number($("pkg-max").value), price_label: $("pkg-price").value.trim(), description_ar: $("pkg-desc").value.trim(), features })
        });
        $("modal-package").classList.add("hidden");
        toast("تم حفظ الباقة", "ok");
        cachedPackages = [];
        await loadPackages();
      } catch (err) { toast(err.message, "err"); }
    });

    // Codes
    $("btn-gen-codes").addEventListener("click", async () => {
      try {
        const d = await api("/api/superadmin/codes/generate", { method: "POST", body: JSON.stringify({ packageId: $("code-gen-pkg").value, days: Number($("code-gen-days").value), count: Number($("code-gen-count").value) }) });
        const txt = (d.codes || []).map((c) => c.code).join("\n");
        $("last-generated-codes").textContent = txt;
        $("last-generated-codes").classList.remove("hidden");
        if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
        toast(`تم توليد ${d.codes.length} كود ونسخها`, "ok");
        await loadCodes();
      } catch (err) { toast(err.message, "err"); }
    });
    $("btn-export-codes").addEventListener("click", () => {
      const csv = "code,package_id,duration_days,is_used,used_by_org_id\n" + cachedCodes.map((c) => `${c.code},${c.package_id},${c.duration_days},${c.is_used},${c.used_by_org_id || ""}`).join("\n");
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const a = document.createElement("a"); a.href = url; a.download = "maseer_activation_codes.csv"; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    // Broadcasts
    $("bc-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await api("/api/superadmin/broadcasts", { method: "POST", body: JSON.stringify({ message: $("bc-message").value.trim(), kind: $("bc-kind").value, targetPackageId: $("bc-target-pkg").value || null, targetOrgId: $("bc-target-org").value.trim() || null, expiresAt: $("bc-expires").value || null }) });
        $("bc-form").reset();
        toast("تم نشر الإعلان", "ok");
        await loadBroadcasts();
      } catch (err) { toast(err.message, "err"); }
    });

    // Releases
    $("rel-win-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await api("/api/superadmin/releases", { method: "POST", body: JSON.stringify({ platform: "windows", version: $("rel-win-ver").value.trim(), downloadUrl: $("rel-win-url").value.trim(), releaseNotes: $("rel-win-notes").value.trim(), isMandatory: $("rel-win-mandatory").checked }) });
        toast("تم حفظ إصدار Windows", "ok");
      } catch (err) { toast(err.message, "err"); }
    });
    $("rel-and-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await api("/api/superadmin/releases", { method: "POST", body: JSON.stringify({ platform: "android", version: $("rel-and-ver").value.trim(), downloadUrl: $("rel-and-url").value.trim(), releaseNotes: $("rel-and-notes").value.trim(), isMandatory: $("rel-and-mandatory").checked }) });
        toast("تم حفظ إصدار Android", "ok");
      } catch (err) { toast(err.message, "err"); }
    });

    // Security & Telegram
    $("btn-clear-lockouts").addEventListener("click", async () => {
      try { await api("/api/superadmin/security/clear-lockouts", { method: "POST" }); toast("تم مسح القيود", "ok"); await loadSecurity(); } catch (err) { toast(err.message, "err"); }
    });
    $("btn-tg-test").addEventListener("click", async () => {
      try { await api("/api/superadmin/telegram/test", { method: "POST" }); toast("وصلت رسالة الاختبار إلى تيليجرام ✓", "ok"); } catch (err) { toast(err.message, "err"); }
    });
    $("btn-tg-webhook").addEventListener("click", async () => {
      try { const d = await api("/api/superadmin/telegram/setup-webhook", { method: "POST" }); toast("تم ربط Webhook بنجاح: " + d.webhookUrl, "ok"); } catch (err) { toast(err.message, "err"); }
    });

    // Delegated clicks for dynamic tables
    document.addEventListener("click", async (e) => {
      const viewOrg = e.target.closest(".btn-view-org");
      if (viewOrg) return openOrgDetail(viewOrg.dataset.id).catch((err) => toast(err.message, "err"));

      const pgBtn = e.target.closest(".pg-btn");
      if (pgBtn) { orgsPage = Number(pgBtn.dataset.page); return loadOrgs(); }

      const upgBtn = e.target.closest(".btn-upg-act");
      if (upgBtn) {
        try {
          await api(`/api/superadmin/upgrade-requests/${upgBtn.dataset.id}/resolve`, { method: "POST", body: JSON.stringify({ action: upgBtn.dataset.act, extendDays: upgBtn.dataset.act === "approve" ? 30 : 0 }) });
          toast("تمت معالجة الطلب ومزامنته مع تيليجرام", "ok");
          await loadUpgrades();
        } catch (err) { toast(err.message, "err"); }
        return;
      }

      const editPkg = e.target.closest(".btn-edit-pkg");
      if (editPkg) return openPackageModal(editPkg.dataset.id);

      const delPkg = e.target.closest(".btn-del-pkg");
      if (delPkg) {
        if (!(await askConfirm("حذف الباقة", `هل أنت متأكد من حذف الباقة (${delPkg.dataset.id})؟`))) return;
        try { await api("/api/superadmin/packages/" + encodeURIComponent(delPkg.dataset.id), { method: "DELETE" }); cachedPackages = []; toast("تم حذف الباقة", "ok"); await loadPackages(); } catch (err) { toast(err.message, "err"); }
        return;
      }

      const delCode = e.target.closest(".btn-del-code");
      if (delCode) {
        if (!(await askConfirm("حذف كود", `حذف الكود ${delCode.dataset.code}؟`))) return;
        try { await api("/api/superadmin/codes/" + encodeURIComponent(delCode.dataset.code), { method: "DELETE" }); toast("تم حذف الكود", "ok"); await loadCodes(); } catch (err) { toast(err.message, "err"); }
        return;
      }

      const stopBc = e.target.closest(".btn-stop-bc");
      if (stopBc) {
        try { await api("/api/superadmin/broadcasts/" + stopBc.dataset.id, { method: "DELETE" }); toast("تم إيقاف الإعلان", "ok"); await loadBroadcasts(); } catch (err) { toast(err.message, "err"); }
        return;
      }

      const toggleDev = e.target.closest(".btn-toggle-dev");
      if (toggleDev) {
        try {
          await api(`/api/superadmin/orgs/${encodeURIComponent(toggleDev.dataset.org)}/devices/${encodeURIComponent(toggleDev.dataset.dev)}/toggle`, { method: "POST" });
          toast("تم تحديث حالة الجهاز", "ok");
          await openOrgDetail(toggleDev.dataset.org);
        } catch (err) { toast(err.message, "err"); }
        return;
      }

      const revokeBtn = e.target.closest("#od-revoke-btn");
      if (revokeBtn) {
        if (!(await askConfirm("إنهاء الجلسات", "تسجيل خروج إجباري لجميع أجهزة هذه المؤسسة؟"))) return;
        try { await api(`/api/superadmin/orgs/${encodeURIComponent(revokeBtn.dataset.id)}/revoke-sessions`, { method: "POST" }); toast("تم إنهاء الجلسات", "ok"); await openOrgDetail(revokeBtn.dataset.id); } catch (err) { toast(err.message, "err"); }
        return;
      }

      const delOrgBtn = e.target.closest("#od-delete-btn");
      if (delOrgBtn) {
        if (!(await askConfirm("حذف نهائي!", `تحذير: سيتم حذف المؤسسة (${delOrgBtn.dataset.name}) وكل بياناتها نهائياً!`))) return;
        try {
          await api(`/api/superadmin/orgs/${encodeURIComponent(delOrgBtn.dataset.id)}`, { method: "DELETE" });
          $("modal-org-detail").classList.add("hidden");
          toast("تم حذف المؤسسة", "ok");
          await loadOrgs();
        } catch (err) { toast(err.message, "err"); }
      }
    });

    document.addEventListener("submit", async (e) => {
      if (e.target.id === "od-update-form") {
        e.preventDefault();
        const orgId = e.target.dataset.id;
        const featureOverrides = {};
        document.querySelectorAll(".od-feat").forEach((sel) => {
          featureOverrides[sel.dataset.fkey] = sel.value === "inherit" ? "inherit" : sel.value === "1";
        });
        try {
          await api("/api/superadmin/orgs/" + encodeURIComponent(orgId), {
            method: "PUT",
            body: JSON.stringify({
              name: $("od-name").value.trim(),
              status: $("od-status").value,
              packageId: $("od-pkg").value,
              extendDays: Number($("od-extend").value) || 0,
              resetPassword: $("od-pwd").value || undefined,
              featureOverrides
            })
          });
          toast("تم تحديث بيانات المؤسسة", "ok");
          $("modal-org-detail").classList.add("hidden");
          await loadOrgs();
        } catch (err) { toast(err.message, "err"); }
      }
    });
  }

  async function init() {
    const savedTheme = localStorage.getItem(THEME_KEY) || "dark";
    document.documentElement.setAttribute("data-theme", savedTheme);
    $("sa-theme-btn").innerHTML = `<i class="fa-solid ${savedTheme === "dark" ? "fa-sun" : "fa-moon"}"></i>`;
    bindEvents();
    try {
      const d = await api("/api/superadmin/auth/me");
      if (d.admin) showApp(d.admin.username);
    } catch (e) {
      showAuth();
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
