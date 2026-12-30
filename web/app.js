/**
 * ==========================================================
 * MASEER SaaS - Frontend Logic (app.js) - v2.5
 * نظام مسير لإدارة المؤسسات التعليمية (Full i18n + Pro QR System)
 * ==========================================================
 */

// ================= 0. API Client Layer (Cloudflare Worker Backend) =================
const APP_VERSION = '4.0.0';
const PUBLIC_WEB_URL = 'https://maseer-worker.sife12445.workers.dev';
const IS_NATIVE_APP = !!(window.__TAURI_INTERNALS__ || window.__TAURI__ || (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()));
const API_BASE = (!IS_NATIVE_APP && window.location.protocol.startsWith('http') && window.location.hostname.endsWith('.workers.dev'))
  ? ''
  : PUBLIC_WEB_URL;
const TOKEN_KEY = 'maseer_session_token';
const DEVICE_KEY = 'maseer_device_fp';
const LANG_KEY = 'maseer_app_language_v2';
const THEME_KEY = 'maseer_theme_mode';
const QR_THEME_KEY = 'maseer_qr_card_theme';

// ================= 1. Complete Multi-Language i18n Dictionary (100% Coverage) =================
const I18N_DICTIONARY = {
  ar: {
    page_title: "Maseer - مسير | نظام الإدارة الشامل للمؤسسات التعليمية",
    app_subtitle: "نظام الإدارة الشامل والذكي",
    toggle_theme: "تبديل الوضع الليلي / النهاري",
    currency: "د.ج",
    or_label: "أو",

    // Login & Auth
    login_title: "تسجيل الدخول إلى مساحة المؤسسة",
    lbl_username: "اسم المستخدم",
    ph_username: "أدخل اسم المستخدم",
    lbl_password: "كلمة المرور",
    ph_password: "••••••••",
    btn_login: "دخول",
    btn_logging_in: "جاري الدخول...",
    btn_logout: "تسجيل الخروج",
    btn_public_parent_portal: "بوابة أولياء الأمور — استعلام عن طالب",
    err_network: "تعذر الاتصال بالخادم. تحقق من اتصال الإنترنت.",
    err_session_expired: "انتهت صلاحية الجلسة، يرجى تسجيل الدخول مرة أخرى.",
    err_server_code: "خطأ في الاتصال بالخادم ({status})",
    err_login_failed: "خطأ في تسجيل الدخول",
    err_load_org: "تعذر تحميل بيانات المؤسسة",

    // Sidebar & Header
    menu_dashboard: "لوحة القيادة",
    menu_classes: "إدارة الفصول",
    menu_students: "إدارة الطلاب",
    menu_staff: "الموظفون والمعلمون",
    menu_attendance: "الحضور والغياب",
    menu_finance: "المالية والرسوم",
    menu_archive: "أرشيف الديون المحذوفة",
    menu_reports: "التقارير والإعدادات",
    menu_qr_scan: "تحضير بالباركود (QR)",
    menu_parent_portal: "بوابة أولياء الأمور",
    btn_quick_qr: "ماسح QR",
    status_synced: "متزامن",
    status_saving: "جاري الحفظ...",
    status_saved: "تم الحفظ",

    // Section Titles
    sec_dashboard: "لوحة القيادة",
    sec_classes: "إدارة الفصول والدورات",
    sec_students: "إدارة الطلاب",
    sec_staff: "الموظفون والمعلمون",
    sec_attendance: "متابعة الحضور والغياب",
    sec_finance: "المالية والحسابات",
    sec_deleted_debts: "أرشيف الديون للطلاب المحذوفين",
    sec_reports: "التقارير والإعدادات",

    // Dashboard
    stat_active_students: "إجمالي الطلاب النشطين",
    stat_total_staff: "إجمالي الموظفين",
    stat_total_classes: "عدد الفصول المسجلة",
    stat_total_income: "إجمالي المداخيل",
    stat_total_expenses: "إجمالي المصروفات",
    stat_net_balance: "الرصيد الصافي",
    stat_pending_debts: "إجمالي الديون المتبقية",
    stat_late_students: "طلاب متأخرون عن السداد",
    dash_collection_title: "مؤشر التحصيل المالي للرسوم",
    dash_collection_desc: "نسبة الرسوم المحصّلة فعلياً من إجمالي رسوم الطلاب المسجلين",
    dash_recent_title: "أحدث الطلاب المسجلين",
    btn_view_all: "عرض الكل",

    // Common Table Headers & Actions
    th_student_name: "اسم الطالب",
    th_full_name: "الاسم الكامل",
    th_name: "الاسم",
    th_classes: "الفصول",
    th_parent_name: "ولي الأمر",
    th_phone: "الهاتف",
    th_total_fee: "إجمالي الرسوم",
    th_paid: "المسدد",
    th_financial_status: "الحالة المالية",
    th_attendance_pct: "نسبة الحضور",
    th_data_accuracy: "دقة البيانات",
    th_actions: "الإجراءات",
    th_action: "إجراء",
    btn_save: "حفظ",
    btn_confirm: "تأكيد",
    btn_cancel: "إلغاء",
    btn_close: "إغلاق",
    btn_search: "بحث",
    btn_edit: "تعديل",
    btn_delete: "حذف",

    // Classes
    classes_manage_title: "إدارة الفصول والدورات الدراسية",
    btn_add_class: "إضافة فصل جديد",
    modal_add_class: "إضافة فصل جديد",
    modal_edit_class: "تعديل الفصل",
    th_class_name: "اسم الفصل / المجموعة",
    th_default_price: "السعر الافتراضي",
    th_student_count: "عدد الطلاب",
    lbl_class_subject_name: "اسم الفصل / المادة",
    ph_class_name: "مثال: رياضيات - السنة الرابعة",
    lbl_class_default_price: "السعر الافتراضي للدورة",
    btn_save_class: "حفظ الفصل",
    badge_students_count: "{count} طالب",
    empty_classes: "لا توجد فصول مسجلة بعد",
    empty_classes_select: "لا توجد فصول متاحة حالياً.",
    confirm_delete_class_used: "هذا الفصل مرتبط بطلاب مسجلين، سيتم إزالته من قائمة فصولهم عند الحذف. هل تريد المتابعة؟",
    confirm_delete_class: "هل أنت متأكد من حذف هذا الفصل؟",
    toast_class_saved: "تم حفظ الفصل بنجاح",
    toast_class_deleted: "تم حذف الفصل",

    // Students
    ph_search_student: "بحث بالاسم أو ولي الأمر أو الرمز...",
    opt_all_classes: "جميع الفصول",
    filter_debt_only: "إظهار المتأخرين فقط",
    btn_add_student: "إضافة طالب جديد",
    btn_bulk_print_qr: "طباعة بطاقات QR",
    btn_bulk_print_all_qr: "طباعة جميع بطاقات QR",
    modal_add_student: "إضافة طالب جديد",
    modal_edit_student: "تعديل بيانات طالب",
    ph_student_name: "أدخل اسم الطالب الكامل",
    lbl_select_multi_classes: "الفصول / المواد (يمكن اختيار أكثر من فصل)",
    lbl_parent_name: "اسم ولي الأمر",
    lbl_phone_na: "الهاتف غير متوفر حالياً",
    lbl_phone_na_short: "الهاتف غير متوفر",
    lbl_computed_fee: "إجمالي الرسوم (محسوب تلقائياً من الفصول)",
    lbl_manual_fee_toggle: "تعديل المبلغ يدوياً (خصم / تسعيرة خاصة)",
    ph_manual_fee: "أدخل المبلغ الإجمالي المعدل",
    lbl_fee_na: "الرسوم غير معلومة حالياً (بيانات تقريبية)",
    btn_save_data: "حفظ البيانات",
    empty_students: "لا يوجد طلاب مطابقون للبحث",
    empty_recent_students: "لا يوجد طلاب مسجلون بعد",
    badge_unknown: "غير معلوم",
    badge_na: "غير متوفر",
    badge_unspecified: "غير محدد",
    badge_paid_full: "مسدد بالكامل",
    badge_completed: "مكتمل",
    badge_high_debt: "دين كبير: {amount}",
    badge_late_debt: "متأخر: {amount}",
    badge_remaining: "متبقي: {amount}",
    badge_no_class: "بدون فصل",
    badge_no_record: "لا يوجد سجل",
    badge_approx: "تقريبية",
    badge_accurate: "مكتملة",
    badge_absences_alert: "غياب ({count})",
    confirm_delete_student: "هل أنت متأكد من حذف الطالب ({name})؟",
    toast_student_saved: "تم حفظ بيانات الطالب بنجاح",
    toast_student_deleted: "تم حذف الطالب بنجاح",
    toast_moved_to_archive: "تم نقل الطالب إلى أرشيف الديون لوجود مبلغ متبقٍ قدره {amount}",
    tip_qr_card: "بطاقة الطالب ورمز QR",
    tip_whatsapp: "مراسلة ولي الأمر عبر واتساب",

    // Staff
    ph_search_staff: "بحث عن موظف...",
    btn_add_staff: "إضافة موظف جديد",
    modal_add_staff: "إضافة موظف",
    modal_edit_staff: "تعديل بيانات موظف",
    th_role: "الوظيفة / التخصص",
    ph_staff_role: "مثال: أستاذ رياضيات",
    th_monthly_salary: "الراتب الشهري",
    lbl_salary_na: "الراتب غير محدد",
    btn_save_staff: "حفظ الموظف",
    empty_staff: "لا يوجد موظفون مطابقون",
    confirm_delete_staff: "هل أنت متأكد من حذف هذا الموظف؟",
    toast_staff_saved: "تم حفظ بيانات الموظف بنجاح",
    toast_staff_deleted: "تم حذف الموظف",

    // Attendance
    lbl_session_date: "تاريخ الجلسة:",
    lbl_select_class: "اختر الفصل:",
    btn_mark_all_present: "تحديد الكل حاضر ✓",
    btn_save_attendance: "حفظ الحضور",
    th_student: "الطالب",
    th_total_attendance: "نسبة حضوره الإجمالية",
    th_today_status: "الحالة اليوم",
    status_present: "حاضر",
    status_absent: "غائب",
    status_late: "متأخر",
    empty_class_students: "لا يوجد طلاب مسجلون في هذا الفصل",
    toast_attendance_saved: "تم حفظ سجل الحضور بنجاح!",

    // Finance & Receipts
    finance_history_title: "سجل المعاملات المالية",
    btn_add_transaction: "تسجيل دفعة / مصروف",
    modal_add_transaction: "تسجيل عملية مالية",
    ph_search_finance: "بحث بالبيان أو الطالب...",
    opt_all_transactions: "كل المعاملات",
    opt_income_only: "المداخيل فقط",
    opt_expense_only: "المصروفات فقط",
    fin_pill_income: "المداخيل: {amount}",
    fin_pill_expense: "المصاريف: {amount}",
    fin_pill_net: "الصافي: {amount}",
    th_date: "التاريخ",
    th_type: "النوع",
    th_description: "البيان",
    th_amount: "المبلغ",
    th_notes: "ملاحظات",
    th_receipt: "وصل",
    th_delete: "حذف",
    lbl_trans_type: "نوع العملية",
    opt_trans_income: "قبض رسوم (مدخول)",
    opt_trans_expense: "مصروفات عامة / رواتب",
    lbl_choose_student: "اختر الطالب",
    opt_select_student_ph: "اختر الطالب...",
    lbl_notes_desc: "ملاحظات / البيان",
    ph_trans_notes: "شرح مختصر للعملية",
    btn_record_trans: "تسجيل العملية",
    type_income_badge: "قبض رسوم",
    type_expense_badge: "مصروفات",
    deleted_student_ref: "طالب سابق / محذوف",
    empty_finance: "لا توجد معاملات مالية مطابقة",
    err_select_student_income: "يرجى تحديد الطالب المدفوع منه المبلغ",
    confirm_print_receipt_now: "تم تسجيل الدفعة بنجاح! هل تريد طباعة وصل الاستلام الآن؟",
    confirm_delete_trans: "هل أنت متأكد من حذف هذه المعاملة المالية؟",
    toast_trans_deleted: "تم حذف المعاملة المالية",
    receipt_subtitle: "وصل استلام رسوم دراسية رسمي | Maseer SaaS",
    receipt_lbl_no: "رقم الوصل:",
    receipt_lbl_date: "التاريخ:",
    receipt_lbl_student: "اسم الطالب:",
    receipt_lbl_amount: "المبلغ المدفوع:",
    receipt_lbl_notes: "البيان / ملاحظات:",
    receipt_default_note: "تسديد رسوم دراسية",
    receipt_sig_parent: "توقيع الولي / الطالب",
    receipt_sig_admin: "توقيع وختم الإدارة",

    // Deleted Debts Archive
    archive_title: "أرشيف الديون للطلاب المحذوفين",
    th_remaining_debt: "المتبقي (دين)",
    th_delete_date: "تاريخ الحذف",
    empty_archive: "لا يوجد طلاب محذوفون يملكون ديوناً",
    btn_collect_debt: "تحصيل",
    btn_restore_student: "استرجاع",
    btn_perm_delete: "حذف نهائي",
    modal_collect_debt_title: "تحصيل دين من الأرشيف",
    btn_confirm_payment: "تأكيد التحصيل",
    confirm_perm_delete_debt: "هل أنت متأكد من مسح هذا السجل نهائياً من الأرشيف؟",
    confirm_restore_student: "هل تريد استرجاع الطالب ({name}) إلى قائمة الطلاب النشطين مع ربط مدفوعاته السابقة؟",
    toast_debt_collected: "تم تسجيل التحصيل وتحديث الأرشيف بنجاح",
    toast_student_restored: "تم استرجاع الطالب إلى القائمة النشطة بنجاح",

    // Settings & Reports
    settings_org_title: "إعدادات المؤسسة",
    lbl_org_name: "اسم الجمعية / المؤسسة",
    lbl_debt_threshold: "حد إنذار الديون",
    lbl_qr_card_theme: "تصميم ولون بطاقة الطالب (QR ID Card)",
    lbl_receipt_terms: "الشروط والأحكام القانونية (تظهر أسفل وصل الاستلام المطبوع)",
    btn_save_terms: "حفظ الشروط",
    settings_backup_title: "التقارير والتصدير والنسخ الاحتياطي المشفر",
    settings_backup_desc: "يمكنك تصدير البيانات أو طباعتها فوراً، أو أخذ / استرجاع نسخة احتياطية كاملة بصيغة JSON مشفرة.",
    btn_print_page: "طباعة الصفحة الحالية",
    btn_export_excel: "تصدير الطلاب إلى Excel (XLSX)",
    btn_export_backup: "تحميل نسخة احتياطية مشفرة (JSON)",
    btn_import_backup: "استرجاع نسخة احتياطية مشفرة",
    welcome_title: "مرحباً بك! إعداد النظام لأول مرة",
    welcome_lbl_org: "يرجى إدخال اسم الجمعية أو المؤسسة التعليمية:",
    welcome_ph_org: "مثال: نادي رؤى لدعم والتفوق",
    btn_start_using: "بدء الاستخدام",
    toast_org_updated: "تم تحديث اسم المؤسسة بنجاح!",
    toast_threshold_saved: "تم حفظ حد إنذار الديون.",
    toast_terms_saved: "تم حفظ الشروط والأحكام.",
    confirm_restore_backup: "هل أنت متأكد من استبدال البيانات الحالية ببيانات النسخة الاحتياطية؟ (سيتم استرجاع الفصول والطلاب والموظفين والحضور والمالية بالكامل)",
    toast_backup_restored: "تم استرجاع النسخة الاحتياطية بنجاح!",
    err_backup_invalid: "ملف النسخة الاحتياطية غير صالح أو ناقص البنية!",

    // QR ID Card & Themes
    qr_modal_title: "بطاقة الطالب الذكية (QR ID)",
    qr_badge_subtitle: "بطاقة طالب رسمية • STUDENT ID",
    qr_card_scan_hint: "امسح الرمز لتسجيل الحضور والاستعلام",
    theme_royal: "كحلي ملكي",
    theme_emerald: "زمردي",
    theme_violet: "بنفسجي عصري",
    theme_slate: "داكن ذهبي",
    btn_print_card: "طباعة البطاقة",
    btn_download_png: "تحميل صورة PNG",
    btn_send_whatsapp: "واتساب",
    toast_png_downloaded: "تم تحميل صورة بطاقة الطالب بدقة عالية!",
    err_no_students_to_print: "لا يوجد طلاب لطباعة بطاقاتهم حالياً",

    // Smart QR Scanner
    scanner_modal_title: "منظومة التحضير الذكي بالباركود (QR)",
    scanner_tab_camera: "مسح بالكاميرا",
    scanner_tab_hardware: "قارئ باركود USB / يدوي",
    opt_auto_class: "✨ تلقائي (حسب فصل الطالب)",
    lbl_scan_status_as: "تسجيل الحالة كـ:",
    btn_scan_image: "صورة",
    hardware_scanner_hint: "وجّه قارئ الباركود السلكي/اللاسلكي نحو بطاقة الطالب، أو اكتب الرمز واضغط Enter:",
    scanner_session_log: "سجل الممسوحين في هذه الجلسة",
    scanner_log_empty: "لم يتم مسح أي بطاقة في هذه الجلسة بعد",
    btn_close_scanner: "إغلاق الماسح",
    camera_default_label: "كاميرا الجهاز {index}",
    err_camera_access: "تعذر فتح الكاميرا. يمكنك استخدام تبويب قارئ الباركود / الإدخال اليدوي أو رفع صورة.",
    scan_ok_title: "تم تسجيل حضور: {name}",
    scan_already_badge: "مسجّل مسبقاً في هذه الجلسة",
    scan_unenrolled_warn: "تنبيه: الطالب غير مسجل في الفصل المختار ({className})",
    scan_debt_warn: "تنبيه مالي: متبقي {amount}",

    // Parent Portal
    parent_portal_title: "بوابة أولياء الأمور (استعلام)",
    lbl_parent_org_code: "معرّف المؤسسة (اختياري إذا أدخلت رمز QR الكامل):",
    ph_parent_org_code: "مثال: اسم مستخدم المؤسسة",
    lbl_parent_lookup: "أدخل رمز بطاقة QR أو رقم الهاتف أو اسم الطالب:",
    ph_parent_lookup: "مثال: MASEER-ORG1-STU1 أو 0555123456",
    parent_not_found: "لم يتم العثور على أي طالب مطابق للبيانات المدخلة.",
    parent_card_header: "بيانات الطالب: {name}",
    parent_recent_sessions: "آخر جلسات الحضور المسجلة:",

    // WhatsApp Templates & Excel
    err_phone_unavailable: "رقم هاتف ولي الأمر غير متوفر لهذا الطالب",
    wa_debt_msg: "السلام عليكم ولي أمر الطالب ({name}) المحترم،\nتذكير ودي من ({org}) بخصوص الرسوم الدراسية:\n• الإجمالي: {fee}\n• المسدد: {paid}\n• المتبقي: {debt}\nشكراً لتعاونكم.",
    wa_general_msg: "السلام عليكم ولي أمر الطالب ({name}) المحترم،\nنتواصل معكم من إدارة ({org}). رمز بطاقة الطالب للاستعلام هو: {code}",
    wa_qr_share_msg: "السلام عليكم ولي أمر الطالب ({name}) المحترم،\nهذه بيانات بطاقة الطالب في ({org}):\n• رقم البطاقة: {code}\n• الفصول: {classes}\n(مرفق لكم صورة البطاقة الذكية QR).",
    excel_sheet_name: "قائمة الطلاب",
    excel_total_row: "المجموع الإجمالي",
    excel_filename_prefix: "قائمة_الطلاب_Maseer",

    // v2.6: Redesigned Login, Logo, Parent QR Camera & PC↔Phone Bridge
    login_hero_title: "إدارة مؤسستك التعليمية بذكاء وسرعة فائقة",
    login_hero_desc: "منصة سحابية موحّدة تجمع الطلاب، المالية، بطاقات الـ QR، بوابة أولياء الأمور، وتحويل هاتفك إلى قارئ باركود لاسلكي.",
    login_feat_qr_title: "بطاقات QR احترافية",
    login_feat_qr_desc: "طباعة جماعية وتصدير PNG",
    login_feat_bridge_title: "ربط الهاتف بالكمبيوتر",
    login_feat_bridge_desc: "حوّل هاتفك لقارئ باركود فوري",
    login_feat_parent_title: "بوابة أولياء الأمور",
    login_feat_parent_desc: "استعلام مباشر بتصوير البطاقة",
    login_feat_lang_title: "ترجمة كلية 4 لغات",
    login_feat_lang_desc: "عربي، فرنسي، إنجليزي، إسباني",
    warn_capslock: "تنبيه: زر الحروف الكبيرة (Caps Lock) مفعّل",
    lbl_remember_username: "تذكّر اسم المستخدم",
    btn_login_phone_scanner: "فتح الهاتف كقارئ باركود لاسلكي (ربط بالكمبيوتر)",
    login_welcome_back: "مرحباً بعودتك: {org}",
    lbl_org_logo: "صورة / شعار المؤسسة",
    org_logo_desc: "يظهر الشعار في القائمة الجانبية، بطاقات الطلاب QR، وصولات الاستلام، وصفحة الدخول وبوابة الأولياء.",
    btn_upload_logo: "رفع شعار المؤسسة",
    btn_remove_logo: "حذف الشعار",
    toast_logo_saved: "تم حفظ شعار المؤسسة بنجاح!",
    toast_logo_removed: "تم حذف شعار المؤسسة",
    err_logo_too_large: "تعذر ضغط الصورة بما يكفي، يرجى اختيار صورة أصغر",
    settings_bridge_title: "الربط الذكي بين الهاتف والكمبيوتر (قارئ باركود لاسلكي)",
    settings_bridge_desc: "إذا لم تتوفر المؤسسة على قارئ باركود USB، حوّل أي هاتف إلى قارئ باركود فوري يرسل التحضير مباشرة لشاشة الكمبيوتر.",
    btn_turn_phone_scanner: "تفعيل هذا الهاتف كقارئ باركود",
    btn_pair_phone_to_pc: "ربط هاتف بهذا الكمبيوتر",
    scanner_tab_bridge: "ربط هاتف",
    bridge_waiting_phone: "في انتظار مسح البطاقات من الهاتف...",
    bridge_connected: "متصل! تم استقبال {count} مسحاً من الهاتف",
    bridge_code_label: "رمز الربط (6 أرقام):",
    bridge_pc_hint: "افتح المنصة على هاتفك واختر «قارئ باركود لاسلكي»، ثم امسح رمز الربط هذا أو أدخل الرقم المكوّن من 6 أرقام.",
    btn_new_pair_code: "رمز ربط جديد",
    btn_parent_scan_card: "تصوير بطاقة الطالب / QR",
    btn_stop_camera: "إيقاف الكاميرا",
    err_invalid_qr_image: "لم يتم اكتشاف رمز QR في الصورة",
    phone_scanner_title: "قارئ باركود لاسلكي",
    phone_not_paired: "غير مرتبط بالكمبيوتر",
    phone_paired_to: "مرتبط مع: {org}",
    btn_phone_autoconnect: "ربط تلقائي بالكمبيوتر المفتوح",
    btn_connect: "ربط",
    phone_pair_scan_qr_hint: "أو وجّه كاميرا الهاتف مباشرة نحو رمز الربط المعروض على شاشة الكمبيوتر.",
    ph_manual_qr_code: "MASEER-ORG1-STU1",
    phone_pair_invalid: "يرجى إدخال رمز ربط صحيح من 6 أرقام",
    toast_phone_paired: "تم ربط الهاتف بالكمبيوتر بنجاح!",
    toast_no_active_pair: "لا توجد جلسة ربط نشطة على الكمبيوتر. افتح ماسح QR > تبويب (ربط هاتف) على الكمبيوتر أولاً.",
    lbl_direct_scan_mode: "وضع مباشر (بدون ربط كمبيوتر)",
    lbl_saving_action: "جاري التنفيذ...",
    menu_timetable: "الجدول الأسبوعي",
    menu_events: "الدورات والرحلات",
    menu_admin_team: "الفريق وسجل التدقيق",
    sec_timetable: "الجدول الأسبوعي والقاعات",
    sec_events: "الدورات والرحلات",
    sec_admin_team: "الفريق وسجل التدقيق",
    stat_expired_sessions: "اشتراكات حصص منتهية",
    dash_today_sessions_title: "حصص اليوم المجدولة",
    btn_view_timetable: "عرض الجدول الكامل",
    empty_today_sessions: "لا توجد حصص مجدولة لليوم",
    th_monthly_sessions: "عدد حصص الشهر",
    lbl_class_monthly_sessions: "عدد حصص الشهر الافتراضي",
    th_sessions_remaining: "الحصص المتبقية",
    btn_new_month: "بداية شهر جديد",
    modal_new_month_title: "بداية شهر جديد (مع ترحيل الحصص)",
    new_month_carry_note: "سيتم إضافة عدد حصص الشهر لكل فصل فوق الرصيد المتبقي الحالي للطلاب دون مسح أي حصص غير مستهلكة.",
    lbl_new_month_label: "تسمية الشهر",
    lbl_new_month_scope: "النطاق",
    btn_confirm_new_month: "بدء الشهر الجديد وترحيل الحصص",
    toast_new_month_done: "تم بدء الشهر الجديد ({month}) مع ترحيل الحصص المتبقية بنجاح ({count} تسجيل)",
    toast_sessions_renewed: "تم تجديد الحصص وإضافتها فوق الرصيد المتبقي بنجاح",
    session_expired_alert: "انتهى اشتراكه — يجب التجديد ({count})",
    session_left_label: "{count} حصص متبقية",
    btn_renew_short: "+ تجديد",
    scan_dup_blocked_title: "تم تسجيل حضور الطالب مسبقاً اليوم!",
    scan_dup_blocked_desc: "الطالب ({name}) مسجّل بالفعل في: {classes}. لم يتم تكرار الحضور.",
    scan_confirm_multi_title: "الطالب ({name}) تم تحضيره اليوم في: {classes}",
    scan_confirm_multi_desc: "هل تريد تسجيل حضوره في مادة ثانية أم كان المسح بالخطأ؟",
    btn_mark_second_class: "تسجيل في: {className}",
    btn_cancel_accidental: "إلغاء (مسح بالخطأ)",
    tip_grades: "التقييمات وملاحظات الأستاذ",
    grades_modal_for: "تقييمات وملاحظات: {name}",
    lbl_grade_score: "النقطة / التقييم",
    lbl_grade_title: "عنوان التقييم",
    ph_grade_title: "مثال: فرض الرياضيات 1",
    lbl_grade_teacher: "اسم الأستاذ",
    lbl_grade_note: "ملاحظة الأستاذ (تظهر لولي الأمر)",
    ph_grade_note: "أداء ممتاز ومشاركة فعّالة",
    btn_add_grade: "حفظ التقييم",
    toast_grade_saved: "تم حفظ التقييم بنجاح",
    toast_grade_deleted: "تم حذف التقييم",
    empty_grades: "لا توجد تقييمات مسجلة بعد",
    parent_sessions_title: "رصيد الحصص المتبقية",
    parent_grades_title: "نقاط التقييم وملاحظات الأستاذ",
    plan_card_title: "باقتك الحالية واشتراك المؤسسة",
    btn_request_upgrade: "طلب ترقية الباقة",
    plan_usage_label: "استخدام سعة الطلاب",
    plan_expiry_label: "الباقة: {plan} • تنتهي في: {date}",
    plan_current_badge: "باقتك الحالية",
    plan_max_students: "حتى {max} طالب",
    modal_upgrade_title: "طلب ترقية الباقة",
    lbl_target_package: "اختر الباقة المطلوبة",
    lbl_contact_phone: "رقم هاتف للتواصل مع المطور",
    btn_send_upgrade_req: "إرسال الطلب للمطور",
    toast_upgrade_sent: "تم إرسال طلب الترقية إلى المطور بنجاح",
    btn_notify_absents: "إشعار الغائبين اليوم",
    modal_absent_title: "إشعار أولياء أمور الغائبين",
    absent_summary_text: "تاريخ {date} • الفصل: {className} • عدد الغائبين: {count}",
    empty_absents_today: "لا يوجد طلاب غائبون في هذه الحصة 🎉",
    btn_send_absences_telegram: "إرسال ملخص الغياب إلى تيليجرام الإدارة",
    toast_absences_sent_tg: "تم إرسال ملخص الغياب ({count}) إلى تيليجرام",
    toast_absences_no_tg: "لم يتم تفعيل بوت تيليجرام في الخادم",
    wa_absence_msg: "السلام عليكم ولي أمر الطالب {name}، نود إعلامكم بتغيب ابنكم/ابنتكم اليوم ({date}) عن حصة {className} في {org}. يرجى التواصل معنا للاستفسار.",
    timetable_title: "الجدول الأسبوعي للحصص والقاعات",
    btn_add_schedule: "إضافة حصة للجدول",
    modal_add_schedule: "إضافة حصة للجدول الأسبوعي",
    modal_edit_schedule: "تعديل حصة في الجدول",
    lbl_day_of_week: "اليوم",
    lbl_start_time: "من الساعة",
    lbl_end_time: "إلى الساعة",
    lbl_room_name: "اسم القاعة",
    ph_teacher_optional: "اختياري",
    ph_room_example: "مثال: قاعة 1",
    toast_schedule_saved: "تم حفظ الحصة في الجدول بنجاح",
    toast_schedule_deleted: "تم حذف الحصة",
    empty_day_slots: "لا توجد حصص",
    day_0: "الأحد",
    day_1: "الاثنين",
    day_2: "الثلاثاء",
    day_3: "الأربعاء",
    day_4: "الخميس",
    day_5: "الجمعة",
    day_6: "السبت",
    filter_all: "الكل",
    ev_type_courses: "الدورات",
    ev_type_trips: "الرحلات",
    ev_type_trip: "رحلة",
    ev_type_course: "دورة تدريبية",
    btn_add_event: "إضافة دورة / رحلة",
    modal_add_event: "إضافة دورة أو رحلة",
    modal_edit_event: "تعديل دورة أو رحلة",
    lbl_event_title: "العنوان (مثال: رحلة لمدينة الألعاب / دورة رياضيات)",
    lbl_event_price: "السعر الافتراضي",
    lbl_event_seats: "الحد الأقصى للمقاعد",
    btn_back: "رجوع",
    btn_open_event: "إدارة القائمة",
    empty_events: "لا توجد دورات أو رحلات مسجلة بعد",
    toast_event_saved: "تم حفظ الدورة/الرحلة بنجاح",
    toast_event_deleted: "تم حذف الدورة/الرحلة",
    ev_kpi_participants: "تلاميذ / مشاركون",
    ev_kpi_male_sup: "مؤطرون (ذكور)",
    ev_kpi_female_sup: "مؤطرات (إناث)",
    ev_kpi_collected: "إجمالي التحصيل",
    ev_tab_participants: "قائمة التلاميذ / المشاركين",
    ev_tab_supervisors: "المؤطرون والمؤطرات",
    btn_add_participant: "تسجيل تلميذ / مشارك",
    modal_add_participant: "تسجيل تلميذ / مشارك",
    lbl_prefill_student: "تعبئة سريعة من طلاب المؤسسة (اختياري)",
    opt_manual_entry: "— إدخال يدوي —",
    ev_th_student: "اسم التلميذ",
    ev_th_father: "اسم ولقب الأب",
    ev_th_mother: "اسم ولقب الأم",
    ev_th_father_phone: "رقم هاتف الأب",
    ev_th_price: "السعر",
    ev_th_paid: "المدفوع / المتبقي",
    empty_participants: "لا يوجد مشاركون مسجلون بعد",
    toast_participant_saved: "تم تسجيل المشارك بنجاح",
    toast_participant_deleted: "تم حذف المشارك",
    btn_add_supervisor: "إضافة مؤطر / مؤطرة",
    modal_add_supervisor: "إضافة مؤطر / مؤطرة",
    lbl_prefill_staff: "تعبئة سريعة من الموظفين (اختياري)",
    ev_th_gender: "الصفة",
    gender_male_sup: "مؤطر (ذكر)",
    gender_female_sup: "مؤطرة (أنثى)",
    ev_th_role_title: "المهمة / التخصص",
    ph_sup_role: "مثال: مسؤول الحافلة / مرافقة الفوج",
    empty_supervisors: "لا يوجد مؤطرون مسجلون بعد",
    toast_supervisor_saved: "تم حفظ المؤطر/المؤطرة بنجاح",
    toast_supervisor_deleted: "تم حذف المؤطر/المؤطرة",
    btn_custom_print: "طباعة وتخصيص الجدول",
    btn_export_event_excel: "تصدير Excel",
    modal_print_config_title: "تخصيص الأعمدة قبل الطباعة / التصدير",
    print_config_desc: "حدد الأعمدة التي ترغب في إظهارها أو إزالتها من الجدول المطبوع:",
    pcol_signature: "خانة توقيع / حضور",
    pcol_include_supervisors: "تضمين جدول المؤطرين والمؤطرات",
    btn_print_now: "طباعة الآن",
    tab_team_users: "حسابات الفريق والصلاحيات",
    tab_audit_logs: "سجل التدقيق والنشاطات",
    team_users_title: "إدارة حسابات الموظفين والأساتذة",
    btn_add_user: "إضافة حساب",
    modal_add_user: "إضافة حساب مستخدم",
    modal_edit_user: "تعديل حساب مستخدم",
    th_user_role: "الدور / الصلاحية",
    th_user_status: "الحالة",
    role_admin: "مدير",
    role_secretary: "سكرتير / استقبال",
    role_teacher: "أستاذ",
    lbl_assigned_classes: "الفصول المسندة للأستاذ",
    lbl_user_active: "حساب مفعّل",
    ph_user_pwd: "اتركه فارغاً للإبقاء عند التعديل",
    user_active_badge: "مفعّل",
    user_inactive_badge: "معطّل",
    empty_users: "لا توجد حسابات فرعية بعد",
    toast_user_saved: "تم حفظ حساب المستخدم بنجاح",
    toast_user_deleted: "تم حذف المستخدم",
    ph_search_audit: "بحث في سجل النشاطات...",
    btn_refresh: "تحديث",
    th_actor: "المستخدم",
    th_action_type: "العملية",
    th_details: "التفاصيل",
    empty_audit_logs: "لا توجد نشاطات مسجلة",
    feat_qr_attendance: "التحضير بالباركود QR",
    feat_parent_portal: "بوابة أولياء الأمور",
    feat_automatic_debt_reminders: "تذكير الديون التلقائي",
    feat_monthly_pdf_reports: "تقارير PDF الشهرية",
    feat_scheduled_backup: "النسخ الاحتياطي المجدول",
    feat_multi_branch: "تعدد الفروع",
    pub_reg_subtitle: "املأ بيانات الطالب لاختيار الفصول وإرسال طلب التسجيل مباشرة إلى المؤسسة",
    btn_submit_reg: "إرسال طلب التسجيل",
    pub_reg_success_msg: "تم إرسال طلب التسجيل بنجاح! سيتم التواصل معك قريباً من طرف الإدارة.",
    chart_income_vs_expense: "المداخيل مقابل المصروفات (آخر 6 أشهر)",
    chart_top_classes: "أكثر الفصول تحقيقاً للمداخيل",
    btn_quick_renewals: "التجديدات السريعة",
    btn_reg_requests: "طلبات التسجيل",
    btn_copy_reg_link: "رابط التسجيل",
    btn_import_excel: "استيراد Excel",
    btn_calc_payroll: "حساب رواتب الشهر",
    ph_license_code: "MASEER-PRO-30D-XXXX",
    btn_redeem_code: "تفعيل الكود",
    toast_code_redeemed: "تم تفعيل الكود بنجاح! الباقة: {plan} حتى {date}",
    toast_reg_link_copied: "تم نسخ رابط التسجيل الإلكتروني بنجاح!",
    btn_print_certs: "طباعة الشهادات",
    lbl_staff_pay_mode: "طريقة احتساب الأجر",
    pay_mode_fixed: "راتب شهري ثابت",
    pay_mode_percent: "نسبة مئوية من مداخيل الفصل (%)",
    pay_mode_session: "أجر لكل حصة",
    lbl_pay_rate: "النسبة (%) أو أجر الحصة",
    modal_quick_renewals_title: "التجديدات والمستحقات السريعة",
    quick_renewals_desc: "الطلاب الذين انتهى اشتراكهم أو بقيت لهم حصة واحدة — قبض الدفعة وتجديد الحصص بضغطة واحدة:",
    empty_quick_renewals: "ممتاز! لا توجد اشتراكات منتهية حالياً 🎉",
    btn_pay_and_renew: "قبض وتجديد",
    toast_quick_renew_done: "تم قبض الدفعة وتجديد الحصص بنجاح",
    modal_registrations_title: "طلبات التسجيل الأونلاين الجديدة",
    empty_registrations: "لا توجد طلبات تسجيل جديدة",
    btn_approve_reg: "قبول وإنشاء بطاقة",
    toast_reg_approved: "تم قبول الطالب وتوليد بطاقة QR له بنجاح",
    modal_bulk_import_title: "استيراد الطلاب من Excel (XLSX)",
    bulk_import_desc: "حمّل النموذج الجاهز ثم املأه بأسماء الطلاب وارفعه ليتم تسجيلهم وتوليد بطاقات QR لكل واحد تلقائياً.",
    btn_download_template: "تحميل نموذج Excel",
    btn_choose_excel: "اختيار ملف Excel",
    btn_confirm_import: "تأكيد الاستيراد",
    toast_bulk_imported: "تم استيراد {count} طالب بنجاح وتوليد بطاقات QR (تم تخطي: {skipped})",
    modal_cert_title: "توليد وطباعة الشهادات",
    lbl_cert_heading: "عنوان الشهادة",
    lbl_cert_subtitle: "مناسبة / اسم الدورة",
    lbl_cert_director: "توقيع المدير / الأستاذ",
    lbl_cert_theme: "التصميم",
    cert_theme_gold: "ذهبي ملكي",
    cert_theme_royal: "أزرق أكاديمي",
    cert_theme_emerald: "زمردي أنيق",
    cert_body_template: "تشهد إدارة {org} بأن الطالب/ة قد أتمّ بنجاح: {subtitle}",
    wa_receipt_msg: "السلام عليكم، تم استلام مبلغ {amount} بتاريخ {date} للطالب {name} في {org}. رقم الوصل: #{id}. شكراً لثقتكم.",
    payroll_title: "كشف حساب مستحقات الأساتذة لشهر {month}",
    btn_pay_salary: "تسجيل كمصروف",
    toast_salary_paid: "تم صرف المستحقات وتسجيلها كمصروف بنجاح",
    btn_download_update: "تحميل التحديث",
    lbl_receipt_format: "صيغة طباعة الوصل",
    lbl_timezone_offset: "المنطقة الزمنية",
    lbl_org_tg_title: "بوت تيليجرام الخاص بمؤسستك (اختياري)",
    lbl_org_tg_desc: "تصل إليه ملخصات الغياب اليومية لمؤسستك فقط (منفصل عن بوت المطور).",
    lbl_trans_class: "الفصل / المادة (اختياري لحساب دقيق لنسبة الأستاذ)",
    lbl_trans_category: "تصنيف المصروف",
    lbl_parent_phone4: "آخر 4 أرقام من هاتف ولي الأمر (للبطاقات القديمة):",
    ph_cmd_search: "ابحث عن طالب، فصل، أو قسم... (Esc للإغلاق)",
    modal_backup_pass_title: "تشفير النسخة الاحتياطية (AES-256)",
    backup_pass_desc: "أدخل كلمة سر قوية لتشفير/فك تشفير ملف النسخة الاحتياطية محلياً بتشفير حقيقي AES-256-GCM.",
    mob_home: "الرئيسية",
    mob_students: "الطلاب",
    mob_attendance: "الحضور",
    mob_more: "المزيد",
    toast_offline_queued: "لا يوجد إنترنت — تم حفظ المسح محلياً وسيتم رفعه تلقائياً عند عودة الاتصال.",
    toast_offline_synced: "تمت مزامنة {count} عملية حضور معلّقة بنجاح!",
    toast_sync_updated: "تم تحديث البيانات تلقائياً من جهاز آخر.",
    confirm_delete_generic: "هل أنت متأكد من الحذف؟ لا يمكن التراجع عن هذه العملية.",
    toast_extra_settings_saved: "تم حفظ الإعدادات الإضافية بنجاح",
    tg_connected_badge: "مرتبط ومفعّل",
    tg_disconnected_badge: "غير مرتبط",
    update_available_msg: "يتوفر إصدار جديد ({ver}) من تطبيق مسير!"
  },

  fr: {
    page_title: "Maseer SaaS | Système Complet de Gestion Scolaire",
    app_subtitle: "Système de Gestion Intelligent",
    toggle_theme: "Basculer le mode sombre / clair",
    currency: "DA",
    or_label: "OU",

    login_title: "Connexion à l'Espace Établissement",
    lbl_username: "Nom d'utilisateur",
    ph_username: "Entrez votre identifiant",
    lbl_password: "Mot de passe",
    ph_password: "••••••••",
    btn_login: "Se connecter",
    btn_logging_in: "Connexion...",
    btn_logout: "Déconnexion",
    btn_public_parent_portal: "Portail Parents — Consulter un Élève",
    err_network: "Impossible de joindre le serveur. Vérifiez votre connexion Internet.",
    err_session_expired: "Session expirée, veuillez vous reconnecter.",
    err_server_code: "Erreur de communication serveur ({status})",
    err_login_failed: "Échec de la connexion",
    err_load_org: "Impossible de charger les données de l'établissement",

    menu_dashboard: "Tableau de Bord",
    menu_classes: "Gestion des Cours",
    menu_students: "Gestion des Élèves",
    menu_staff: "Personnel & Profs",
    menu_attendance: "Présence & Absences",
    menu_finance: "Finances & Frais",
    menu_archive: "Archives des Dettes",
    menu_reports: "Rapports & Paramètres",
    menu_qr_scan: "Scanner QR Présence",
    menu_parent_portal: "Portail Parents",
    btn_quick_qr: "Scanner QR",
    status_synced: "Synchronisé",
    status_saving: "Sauvegarde...",
    status_saved: "Enregistré",

    sec_dashboard: "Tableau de Bord",
    sec_classes: "Gestion des Cours et Groupes",
    sec_students: "Gestion des Élèves",
    sec_staff: "Personnel & Enseignants",
    sec_attendance: "Suivi des Présences",
    sec_finance: "Finances & Comptabilité",
    sec_deleted_debts: "Archives des Dettes d'Élèves Supprimés",
    sec_reports: "Rapports & Paramètres",

    stat_active_students: "Total Élèves Actifs",
    stat_total_staff: "Total Personnel",
    stat_total_classes: "Cours Enregistrés",
    stat_total_income: "Revenus Totaux",
    stat_total_expenses: "Dépenses Totales",
    stat_net_balance: "Solde Net",
    stat_pending_debts: "Dettes Restantes",
    stat_late_students: "Élèves en Retard",
    dash_collection_title: "Taux de Recouvrement des Frais",
    dash_collection_desc: "Pourcentage des frais encaissés sur le total des frais de scolarité",
    dash_recent_title: "Derniers Élèves Inscrits",
    btn_view_all: "Voir Tout",

    th_student_name: "Nom de l'Élève",
    th_full_name: "Nom Complet",
    th_name: "Nom",
    th_classes: "Cours",
    th_parent_name: "Tuteur / Parent",
    th_phone: "Téléphone",
    th_total_fee: "Total Frais",
    th_paid: "Payé",
    th_financial_status: "Statut Financier",
    th_attendance_pct: "Présence %",
    th_data_accuracy: "Données",
    th_actions: "Actions",
    th_action: "Action",
    btn_save: "Enregistrer",
    btn_confirm: "Confirmer",
    btn_cancel: "Annuler",
    btn_close: "Fermer",
    btn_search: "Rechercher",
    btn_edit: "Modifier",
    btn_delete: "Supprimer",

    classes_manage_title: "Gestion des Classes et Formations",
    btn_add_class: "Ajouter un Cours",
    modal_add_class: "Ajouter un Nouveau Cours",
    modal_edit_class: "Modifier le Cours",
    th_class_name: "Nom de la Classe / Groupe",
    th_default_price: "Tarif par Défaut",
    th_student_count: "Nombre d'Élèves",
    lbl_class_subject_name: "Nom du Cours / Matière",
    ph_class_name: "Ex: Mathématiques - 4AM",
    lbl_class_default_price: "Prix par Défaut",
    btn_save_class: "Enregistrer le Cours",
    badge_students_count: "{count} élève(s)",
    empty_classes: "Aucun cours enregistré pour le moment",
    empty_classes_select: "Aucun cours disponible actuellement.",
    confirm_delete_class_used: "Ce cours contient des élèves inscrits. Il sera retiré de leurs fiches. Continuer ?",
    confirm_delete_class: "Voulez-vous vraiment supprimer ce cours ?",
    toast_class_saved: "Cours enregistré avec succès",
    toast_class_deleted: "Cours supprimé",

    ph_search_student: "Rechercher par nom, parent ou code...",
    opt_all_classes: "Tous les cours",
    filter_debt_only: "Débiteurs uniquement",
    btn_add_student: "Ajouter un Élève",
    btn_bulk_print_qr: "Imprimer Cartes QR",
    btn_bulk_print_all_qr: "Imprimer Toutes les Cartes QR",
    modal_add_student: "Inscrire un Nouvel Élève",
    modal_edit_student: "Modifier la Fiche Élève",
    ph_student_name: "Nom et prénom de l'élève",
    lbl_select_multi_classes: "Cours / Matières (sélection multiple possible)",
    lbl_parent_name: "Nom du Parent / Tuteur",
    lbl_phone_na: "Téléphone non disponible actuellement",
    lbl_phone_na_short: "Téléphone indisponible",
    lbl_computed_fee: "Total des Frais (calculé automatiquement)",
    lbl_manual_fee_toggle: "Modifier le montant manuellement (remise / tarif spécial)",
    ph_manual_fee: "Entrez le montant total ajusté",
    lbl_fee_na: "Frais non définis (données approximatives)",
    btn_save_data: "Enregistrer les Données",
    empty_students: "Aucun élève ne correspond à la recherche",
    empty_recent_students: "Aucun élève inscrit pour le moment",
    badge_unknown: "Inconnu",
    badge_na: "Indisponible",
    badge_unspecified: "Non défini",
    badge_paid_full: "Payé en totalité",
    badge_completed: "Complet",
    badge_high_debt: "Dette élevée : {amount}",
    badge_late_debt: "Reste : {amount}",
    badge_remaining: "Reste : {amount}",
    badge_no_class: "Sans cours",
    badge_no_record: "Aucun suivi",
    badge_approx: "Partielles",
    badge_accurate: "Complètes",
    badge_absences_alert: "Absences ({count})",
    confirm_delete_student: "Voulez-vous vraiment supprimer l'élève ({name}) ?",
    toast_student_saved: "Fiche élève enregistrée avec succès",
    toast_student_deleted: "Élève supprimé",
    toast_moved_to_archive: "Élève déplacé vers l'archive des dettes (reste : {amount})",
    tip_qr_card: "Carte d'identité QR",
    tip_whatsapp: "Contacter le parent sur WhatsApp",

    ph_search_staff: "Rechercher un employé...",
    btn_add_staff: "Ajouter un Employé",
    modal_add_staff: "Ajouter un Membre du Personnel",
    modal_edit_staff: "Modifier l'Employé",
    th_role: "Poste / Spécialité",
    ph_staff_role: "Ex: Professeur de Physique",
    th_monthly_salary: "Salaire Mensuel",
    lbl_salary_na: "Salaire non défini",
    btn_save_staff: "Enregistrer l'Employé",
    empty_staff: "Aucun employé trouvé",
    confirm_delete_staff: "Voulez-vous vraiment supprimer cet employé ?",
    toast_staff_saved: "Employé enregistré avec succès",
    toast_staff_deleted: "Employé supprimé",

    lbl_session_date: "Date de séance :",
    lbl_select_class: "Choisir le cours :",
    btn_mark_all_present: "Tous Présents ✓",
    btn_save_attendance: "Enregistrer Présence",
    th_student: "Élève",
    th_total_attendance: "Taux de Présence Global",
    th_today_status: "Statut du Jour",
    status_present: "Présent",
    status_absent: "Absent",
    status_late: "En retard",
    empty_class_students: "Aucun élève inscrit dans ce cours",
    toast_attendance_saved: "Présence enregistrée avec succès !",

    finance_history_title: "Historique des Transactions Financières",
    btn_add_transaction: "Nouveau Paiement / Dépense",
    modal_add_transaction: "Enregistrer une Transaction",
    ph_search_finance: "Rechercher par détail ou élève...",
    opt_all_transactions: "Toutes les transactions",
    opt_income_only: "Revenus uniquement",
    opt_expense_only: "Dépenses uniquement",
    fin_pill_income: "Revenus : {amount}",
    fin_pill_expense: "Dépenses : {amount}",
    fin_pill_net: "Net : {amount}",
    th_date: "Date",
    th_type: "Type",
    th_description: "Libellé",
    th_amount: "Montant",
    th_notes: "Notes",
    th_receipt: "Reçu",
    th_delete: "Suppr.",
    lbl_trans_type: "Type d'opération",
    opt_trans_income: "Encaissement Frais (Revenu)",
    opt_trans_expense: "Dépenses Générales / Salaires",
    lbl_choose_student: "Sélectionner l'élève",
    opt_select_student_ph: "Choisir un élève...",
    lbl_notes_desc: "Notes / Détail",
    ph_trans_notes: "Brève description de l'opération",
    btn_record_trans: "Enregistrer la Transaction",
    type_income_badge: "Encaissement",
    type_expense_badge: "Dépense",
    deleted_student_ref: "Ancien élève / Supprimé",
    empty_finance: "Aucune transaction correspondante",
    err_select_student_income: "Veuillez sélectionner l'élève concerné par le paiement",
    confirm_print_receipt_now: "Paiement enregistré ! Voulez-vous imprimer le reçu maintenant ?",
    confirm_delete_trans: "Voulez-vous vraiment supprimer cette transaction ?",
    toast_trans_deleted: "Transaction supprimée",
    receipt_subtitle: "Reçu Officiel de Frais de Scolarité | Maseer SaaS",
    receipt_lbl_no: "N° de Reçu :",
    receipt_lbl_date: "Date :",
    receipt_lbl_student: "Nom de l'Élève :",
    receipt_lbl_amount: "Montant Payé :",
    receipt_lbl_notes: "Détail / Notes :",
    receipt_default_note: "Règlement de frais de scolarité",
    receipt_sig_parent: "Signature Parent / Élève",
    receipt_sig_admin: "Cachet et Signature Administration",

    archive_title: "Archives des Dettes des Élèves Supprimés",
    th_remaining_debt: "Dette Restante",
    th_delete_date: "Date Suppr.",
    empty_archive: "Aucun élève supprimé avec des dettes impayées",
    btn_collect_debt: "Encaisser",
    btn_restore_student: "Restaurer",
    btn_perm_delete: "Supprimer",
    modal_collect_debt_title: "Recouvrement d'une Dette Archivée",
    btn_confirm_payment: "Confirmer l'Encaissement",
    confirm_perm_delete_debt: "Supprimer définitivement cette archive de dette ?",
    confirm_restore_student: "Restaurer l'élève ({name}) dans la liste active avec ses paiements précédents ?",
    toast_debt_collected: "Paiement encaissé et archive mise à jour",
    toast_student_restored: "Élève restauré avec succès",

    settings_org_title: "Paramètres de l'Établissement",
    lbl_org_name: "Nom de l'Établissement / Club",
    lbl_debt_threshold: "Seuil d'Alerte Dette",
    lbl_qr_card_theme: "Thème et Couleur de la Carte Élève (QR ID)",
    lbl_receipt_terms: "Conditions Légales (imprimées au bas du reçu)",
    btn_save_terms: "Enregistrer Conditions",
    settings_backup_title: "Rapports, Export & Sauvegarde Chiffrée",
    settings_backup_desc: "Exportez vos listes vers Excel, imprimez les cartes ou créez/restaurez une sauvegarde JSON.",
    btn_print_page: "Imprimer la Page",
    btn_export_excel: "Exporter vers Excel (XLSX)",
    btn_export_backup: "Télécharger Sauvegarde (JSON)",
    btn_import_backup: "Restaurer une Sauvegarde",
    welcome_title: "Bienvenue ! Configuration Initiale",
    welcome_lbl_org: "Veuillez saisir le nom de votre établissement :",
    welcome_ph_org: "Ex : Académie Roaa d'Excellence",
    btn_start_using: "Commencer",
    toast_org_updated: "Nom de l'établissement mis à jour !",
    toast_threshold_saved: "Seuil d'alerte dette enregistré.",
    toast_terms_saved: "Conditions légales enregistrées.",
    confirm_restore_backup: "Remplacer toutes les données actuelles par cette sauvegarde ? (Cours, élèves, personnel, présences et finances seront restaurés)",
    toast_backup_restored: "Sauvegarde restaurée avec succès !",
    err_backup_invalid: "Fichier de sauvegarde invalide ou incomplet !",

    qr_modal_title: "Carte d'Identité Élève (QR ID)",
    qr_badge_subtitle: "CARTE D'ÉLÈVE OFFICIELLE • STUDENT ID",
    qr_card_scan_hint: "Scannez le code pour la présence et le suivi",
    theme_royal: "Bleu Royal",
    theme_emerald: "Émeraude",
    theme_violet: "Violet Moderne",
    theme_slate: "Ardoise & Or",
    btn_print_card: "Imprimer Carte",
    btn_download_png: "Image PNG",
    btn_send_whatsapp: "WhatsApp",
    toast_png_downloaded: "Carte d'élève téléchargée en haute qualité (PNG) !",
    err_no_students_to_print: "Aucun élève à imprimer actuellement",

    scanner_modal_title: "Pointage Intelligent par Code QR / Barre",
    scanner_tab_camera: "Caméra Directe",
    scanner_tab_hardware: "Lecteur USB / Manuel",
    opt_auto_class: "✨ Automatique (selon cours de l'élève)",
    lbl_scan_status_as: "Marquer comme :",
    btn_scan_image: "Image",
    hardware_scanner_hint: "Scannez la carte avec votre lecteur USB/Bluetooth ou saisissez le code puis Entrée :",
    scanner_session_log: "Historique des scans de la séance",
    scanner_log_empty: "Aucun scan enregistré durant cette séance",
    btn_close_scanner: "Fermer le Scanner",
    camera_default_label: "Caméra {index}",
    err_camera_access: "Accès caméra impossible. Utilisez l'onglet Lecteur USB / Manuel ou importez une image.",
    scan_ok_title: "Présence validée : {name}",
    scan_already_badge: "Déjà pointé dans cette séance",
    scan_unenrolled_warn: "Attention : Élève non inscrit dans ({className})",
    scan_debt_warn: "Alerte dette : reste {amount}",

    parent_portal_title: "Portail Parents (Consultation)",
    lbl_parent_org_code: "Identifiant Établissement (optionnel avec code QR complet) :",
    ph_parent_org_code: "Ex: identifiant_ecole",
    lbl_parent_lookup: "Code QR de la carte, N° de téléphone ou nom de l'élève :",
    ph_parent_lookup: "Ex: MASEER-ORG1-STU1 ou 0555123456",
    parent_not_found: "Aucun dossier élève trouvé pour cette recherche.",
    parent_card_header: "Dossier de l'élève : {name}",
    parent_recent_sessions: "Dernières séances enregistrées :",

    err_phone_unavailable: "Numéro de téléphone non disponible pour cet élève",
    wa_debt_msg: "Bonjour cher parent de ({name}),\nRappel cordial de ({org}) concernant les frais de scolarité :\n• Total : {fee}\n• Payé : {paid}\n• Reste à payer : {debt}\nMerci de votre collaboration.",
    wa_general_msg: "Bonjour cher parent de ({name}),\nMessage de la direction de ({org}). Code carte élève : {code}",
    wa_qr_share_msg: "Bonjour cher parent de ({name}),\nVoici les informations de la carte élève à ({org}) :\n• Code : {code}\n• Cours : {classes}",
    excel_sheet_name: "Liste des Eleves",
    excel_total_row: "Total Général",
    excel_filename_prefix: "Liste_Eleves_Maseer",

    login_hero_title: "Gérez votre établissement avec rapidité et intelligence",
    login_hero_desc: "Plateforme cloud unifiée : élèves, finances, cartes QR, portail parents et lecteur code-barres sans fil via téléphone.",
    login_feat_qr_title: "Cartes QR Pros",
    login_feat_qr_desc: "Impression par lot & export PNG",
    login_feat_bridge_title: "Pont Téléphone ↔ PC",
    login_feat_bridge_desc: "Téléphone = scanner sans fil",
    login_feat_parent_title: "Portail Parents",
    login_feat_parent_desc: "Consultation par scan caméra",
    login_feat_lang_title: "Traduction 4 Langues",
    login_feat_lang_desc: "AR, FR, EN, ES (100%)",
    warn_capslock: "Attention : la touche Verr. Maj (Caps Lock) est active",
    lbl_remember_username: "Mémoriser le nom d'utilisateur",
    btn_login_phone_scanner: "Ouvrir le téléphone en scanner sans fil (Pont PC)",
    login_welcome_back: "Bon retour : {org}",
    lbl_org_logo: "Logo / Image de l'établissement",
    org_logo_desc: "Affiché dans le menu, les cartes élèves QR, les reçus, l'écran de connexion et le portail parents.",
    btn_upload_logo: "Importer le logo",
    btn_remove_logo: "Supprimer le logo",
    toast_logo_saved: "Logo de l'établissement enregistré !",
    toast_logo_removed: "Logo supprimé",
    err_logo_too_large: "Image trop volumineuse, veuillez choisir un fichier plus léger",
    settings_bridge_title: "Pont intelligent Téléphone ↔ PC (Scanner sans fil)",
    settings_bridge_desc: "Sans lecteur USB ? Transformez n'importe quel smartphone en lecteur code-barres envoyant la présence en direct au PC.",
    btn_turn_phone_scanner: "Utiliser ce téléphone comme scanner",
    btn_pair_phone_to_pc: "Associer un téléphone à ce PC",
    scanner_tab_bridge: "Pont Mobile",
    bridge_waiting_phone: "En attente de scans depuis le téléphone...",
    bridge_connected: "Connecté ! {count} scan(s) reçu(s) du téléphone",
    bridge_code_label: "Code d'association (6 chiffres) :",
    bridge_pc_hint: "Ouvrez Maseer sur votre téléphone, choisissez « Scanner sans fil » puis scannez ce QR ou saisissez le code à 6 chiffres.",
    btn_new_pair_code: "Nouveau code",
    btn_parent_scan_card: "Scanner la carte élève / QR",
    btn_stop_camera: "Arrêter la caméra",
    err_invalid_qr_image: "Aucun code QR détecté dans l'image",
    phone_scanner_title: "Scanner sans fil",
    phone_not_paired: "Non associé au PC",
    phone_paired_to: "Associé à : {org}",
    btn_phone_autoconnect: "Connexion auto au PC ouvert",
    btn_connect: "Associer",
    phone_pair_scan_qr_hint: "Ou pointez la caméra directement vers le QR d'association affiché sur l'écran du PC.",
    ph_manual_qr_code: "MASEER-ORG1-STU1",
    phone_pair_invalid: "Veuillez saisir un code valide à 6 chiffres",
    toast_phone_paired: "Téléphone associé au PC avec succès !",
    toast_no_active_pair: "Aucune session d'association active. Ouvrez Scanner QR > Pont Mobile sur le PC d'abord.",
    lbl_direct_scan_mode: "Mode direct (sans PC)",
    lbl_saving_action: "Traitement...",
    menu_timetable: "Emploi du temps",
    menu_events: "Stages & Sorties",
    menu_admin_team: "Équipe & Audit",
    sec_timetable: "Emploi du temps & Salles",
    sec_events: "Stages & Sorties",
    sec_admin_team: "Équipe & Journal d'audit",
    stat_expired_sessions: "Forfaits expirés",
    dash_today_sessions_title: "Séances d'aujourd'hui",
    btn_view_timetable: "Voir tout l'emploi",
    empty_today_sessions: "Aucune séance prévue aujourd'hui",
    th_monthly_sessions: "Séances/mois",
    lbl_class_monthly_sessions: "Séances par mois par défaut",
    th_sessions_remaining: "Séances restantes",
    btn_new_month: "Nouveau mois",
    modal_new_month_title: "Démarrer un nouveau mois (report)",
    new_month_carry_note: "Les séances du mois sont ajoutées AU-DESSUS du solde restant sans jamais effacer les séances non utilisées.",
    lbl_new_month_label: "Mois",
    lbl_new_month_scope: "Portée",
    btn_confirm_new_month: "Démarrer et reporter",
    toast_new_month_done: "Nouveau mois ({month}) démarré avec report ({count} inscriptions)",
    toast_sessions_renewed: "Séances renouvelées et ajoutées au solde existant",
    session_expired_alert: "Abonnement expiré — à renouveler ({count})",
    session_left_label: "{count} séances restantes",
    btn_renew_short: "+ Renouveler",
    scan_dup_blocked_title: "Présence déjà enregistrée aujourd'hui !",
    scan_dup_blocked_desc: "L'élève ({name}) est déjà enregistré dans : {classes}. Aucun doublon créé.",
    scan_confirm_multi_title: "L'élève ({name}) est déjà présent aujourd'hui dans : {classes}",
    scan_confirm_multi_desc: "Voulez-vous l'enregistrer dans une 2e matière ou était-ce une erreur ?",
    btn_mark_second_class: "Marquer dans : {className}",
    btn_cancel_accidental: "Annuler (scan accidentel)",
    tip_grades: "Notes & Remarques",
    grades_modal_for: "Notes & Remarques : {name}",
    lbl_grade_score: "Note / Score",
    lbl_grade_title: "Titre de l'évaluation",
    ph_grade_title: "Ex : Contrôle Maths 1",
    lbl_grade_teacher: "Enseignant",
    lbl_grade_note: "Remarque (visible aux parents)",
    ph_grade_note: "Excellent travail",
    btn_add_grade: "Enregistrer la note",
    toast_grade_saved: "Note enregistrée",
    toast_grade_deleted: "Note supprimée",
    empty_grades: "Aucune note enregistrée",
    parent_sessions_title: "Séances restantes",
    parent_grades_title: "Notes & Remarques du professeur",
    plan_card_title: "Votre forfait actuel",
    btn_request_upgrade: "Demander une mise à niveau",
    plan_usage_label: "Capacité élèves utilisée",
    plan_expiry_label: "Forfait : {plan} • Expire le : {date}",
    plan_current_badge: "Forfait actuel",
    plan_max_students: "Jusqu'à {max} élèves",
    modal_upgrade_title: "Demande de mise à niveau",
    lbl_target_package: "Choisir le forfait souhaité",
    lbl_contact_phone: "Téléphone de contact",
    btn_send_upgrade_req: "Envoyer la demande",
    toast_upgrade_sent: "Demande envoyée au développeur",
    btn_notify_absents: "Notifier les absents",
    modal_absent_title: "Notifier les parents des absents",
    absent_summary_text: "Date {date} • Classe : {className} • Absents : {count}",
    empty_absents_today: "Aucun élève absent aujourd'hui 🎉",
    btn_send_absences_telegram: "Envoyer le résumé sur Telegram",
    toast_absences_sent_tg: "Résumé envoyé sur Telegram ({count})",
    toast_absences_no_tg: "Bot Telegram non configuré",
    wa_absence_msg: "Bonjour, nous vous informons que votre enfant {name} a été absent(e) le {date} à la séance {className} ({org}).",
    timetable_title: "Emploi du temps hebdomadaire",
    btn_add_schedule: "Ajouter un créneau",
    modal_add_schedule: "Ajouter un créneau",
    modal_edit_schedule: "Modifier un créneau",
    lbl_day_of_week: "Jour",
    lbl_start_time: "Début",
    lbl_end_time: "Fin",
    lbl_room_name: "Salle",
    ph_teacher_optional: "Optionnel",
    ph_room_example: "Ex : Salle 1",
    toast_schedule_saved: "Créneau enregistré",
    toast_schedule_deleted: "Créneau supprimé",
    empty_day_slots: "Aucune séance",
    day_0: "Dimanche",
    day_1: "Lundi",
    day_2: "Mardi",
    day_3: "Mercredi",
    day_4: "Jeudi",
    day_5: "Vendredi",
    day_6: "Samedi",
    filter_all: "Tous",
    ev_type_courses: "Stages",
    ev_type_trips: "Sorties",
    ev_type_trip: "Sortie",
    ev_type_course: "Stage",
    btn_add_event: "Ajouter Stage / Sortie",
    modal_add_event: "Nouveau Stage / Sortie",
    modal_edit_event: "Modifier Stage / Sortie",
    lbl_event_title: "Titre (ex : Sortie parc / Stage Maths)",
    lbl_event_price: "Prix par défaut",
    lbl_event_seats: "Places max",
    btn_back: "Retour",
    btn_open_event: "Gérer la liste",
    empty_events: "Aucun stage ou sortie",
    toast_event_saved: "Événement enregistré",
    toast_event_deleted: "Événement supprimé",
    ev_kpi_participants: "Participants",
    ev_kpi_male_sup: "Encadrants (H)",
    ev_kpi_female_sup: "Encadrantes (F)",
    ev_kpi_collected: "Total encaissé",
    ev_tab_participants: "Liste des participants",
    ev_tab_supervisors: "Encadrants & Encadrantes",
    btn_add_participant: "Inscrire un élève",
    modal_add_participant: "Inscrire un participant",
    lbl_prefill_student: "Pré-remplir depuis les élèves (optionnel)",
    opt_manual_entry: "— Saisie manuelle —",
    ev_th_student: "Nom de l'élève",
    ev_th_father: "Nom du père",
    ev_th_mother: "Nom de la mère",
    ev_th_father_phone: "Tél. du père",
    ev_th_price: "Prix",
    ev_th_paid: "Payé / Reste",
    empty_participants: "Aucun participant inscrit",
    toast_participant_saved: "Participant enregistré",
    toast_participant_deleted: "Participant supprimé",
    btn_add_supervisor: "Ajouter encadrant(e)",
    modal_add_supervisor: "Ajouter encadrant(e)",
    lbl_prefill_staff: "Pré-remplir depuis le personnel (optionnel)",
    ev_th_gender: "Catégorie",
    gender_male_sup: "Encadrant (H)",
    gender_female_sup: "Encadrante (F)",
    ev_th_role_title: "Rôle / Mission",
    ph_sup_role: "Ex : Responsable bus",
    empty_supervisors: "Aucun encadrant ajouté",
    toast_supervisor_saved: "Encadrant enregistré",
    toast_supervisor_deleted: "Encadrant supprimé",
    btn_custom_print: "Imprimer (colonnes au choix)",
    btn_export_event_excel: "Exporter Excel",
    modal_print_config_title: "Personnaliser les colonnes",
    print_config_desc: "Cochez les colonnes à inclure dans l'impression :",
    pcol_signature: "Signature / Présence",
    pcol_include_supervisors: "Inclure le tableau des encadrants",
    btn_print_now: "Imprimer",
    tab_team_users: "Comptes & Rôles",
    tab_audit_logs: "Journal d'audit",
    team_users_title: "Comptes du personnel",
    btn_add_user: "Ajouter un compte",
    modal_add_user: "Nouveau compte",
    modal_edit_user: "Modifier le compte",
    th_user_role: "Rôle",
    th_user_status: "Statut",
    role_admin: "Admin",
    role_secretary: "Secrétaire / Accueil",
    role_teacher: "Enseignant",
    lbl_assigned_classes: "Classes assignées",
    lbl_user_active: "Compte actif",
    ph_user_pwd: "Laisser vide pour conserver",
    user_active_badge: "Actif",
    user_inactive_badge: "Désactivé",
    empty_users: "Aucun compte secondaire",
    toast_user_saved: "Compte enregistré",
    toast_user_deleted: "Compte supprimé",
    ph_search_audit: "Rechercher dans le journal...",
    btn_refresh: "Actualiser",
    th_actor: "Utilisateur",
    th_action_type: "Action",
    th_details: "Détails",
    empty_audit_logs: "Aucune activité",
    feat_qr_attendance: "Présence QR",
    feat_parent_portal: "Portail parents",
    feat_automatic_debt_reminders: "Rappels dettes auto",
    feat_monthly_pdf_reports: "Rapports PDF mensuels",
    feat_scheduled_backup: "Sauvegarde planifiée",
    feat_multi_branch: "Multi-branches",
    pub_reg_subtitle: "Remplissez les informations de l'élève pour envoyer votre demande",
    btn_submit_reg: "Envoyer la demande",
    pub_reg_success_msg: "Demande envoyée avec succès ! L'administration vous contactera bientôt.",
    chart_income_vs_expense: "Revenus vs Dépenses (6 derniers mois)",
    chart_top_classes: "Meilleures classes par revenus",
    btn_quick_renewals: "Renouvellements rapides",
    btn_reg_requests: "Demandes d'inscription",
    btn_copy_reg_link: "Lien d'inscription",
    btn_import_excel: "Importer Excel",
    btn_calc_payroll: "Calculer paie",
    ph_license_code: "MASEER-PRO-30D-XXXX",
    btn_redeem_code: "Activer le code",
    toast_code_redeemed: "Code activé ! Forfait : {plan} jusqu'au {date}",
    toast_reg_link_copied: "Lien d'inscription copié !",
    btn_print_certs: "Imprimer certificats",
    lbl_staff_pay_mode: "Mode de rémunération",
    pay_mode_fixed: "Salaire fixe mensuel",
    pay_mode_percent: "Pourcentage des revenus (%)",
    pay_mode_session: "Par séance",
    lbl_pay_rate: "Taux (%) ou tarif/séance",
    modal_quick_renewals_title: "Renouvellements & paiements rapides",
    quick_renewals_desc: "Élèves expirés ou avec 1 séance restante — payer et renouveler en un clic :",
    empty_quick_renewals: "Aucun abonnement expiré 🎉",
    btn_pay_and_renew: "Payer & Renouveler",
    toast_quick_renew_done: "Paiement et renouvellement effectués",
    modal_registrations_title: "Nouvelles demandes en ligne",
    empty_registrations: "Aucune demande en attente",
    btn_approve_reg: "Accepter & créer QR",
    toast_reg_approved: "Élève accepté avec carte QR créée",
    modal_bulk_import_title: "Importer élèves depuis Excel",
    bulk_import_desc: "Téléchargez le modèle, remplissez-le puis importez-le pour créer tous les QR.",
    btn_download_template: "Télécharger modèle",
    btn_choose_excel: "Choisir fichier Excel",
    btn_confirm_import: "Confirmer l'import",
    toast_bulk_imported: "{count} élèves importés ({skipped} ignorés)",
    modal_cert_title: "Générateur de certificats",
    lbl_cert_heading: "Titre du certificat",
    lbl_cert_subtitle: "Événement / Stage",
    lbl_cert_director: "Directeur / Enseignant",
    lbl_cert_theme: "Thème",
    cert_theme_gold: "Or Royal",
    cert_theme_royal: "Bleu Académique",
    cert_theme_emerald: "Émeraude",
    cert_body_template: "La direction de {org} atteste que l'élève a complété : {subtitle}",
    wa_receipt_msg: "Bonjour, paiement reçu de {amount} le {date} pour {name} ({org}). Reçu #{id}.",
    payroll_title: "Paie des enseignants — {month}",
    btn_pay_salary: "Payer (dépense)",
    toast_salary_paid: "Paiement enregistré comme dépense",
    btn_download_update: "Télécharger la mise à jour",
    lbl_receipt_format: "Format du reçu",
    lbl_timezone_offset: "Fuseau horaire",
    lbl_org_tg_title: "Bot Telegram de l'établissement (optionnel)",
    lbl_org_tg_desc: "Reçoit uniquement les résumés d'absence de votre établissement.",
    lbl_trans_class: "Classe (optionnel pour calcul précis des professeurs)",
    lbl_trans_category: "Catégorie de dépense",
    lbl_parent_phone4: "4 derniers chiffres du téléphone du parent (anciennes cartes) :",
    ph_cmd_search: "Rechercher élève, classe ou section... (Esc)",
    modal_backup_pass_title: "Chiffrement sauvegarde (AES-256)",
    backup_pass_desc: "Entrez un mot de passe fort pour chiffrer/déchiffrer localement (AES-256-GCM).",
    mob_home: "Accueil",
    mob_students: "Élèves",
    mob_attendance: "Présence",
    mob_more: "Plus",
    toast_offline_queued: "Hors ligne — scan mis en file d'attente pour synchronisation auto.",
    toast_offline_synced: "{count} présences synchronisées avec succès !",
    toast_sync_updated: "Données actualisées automatiquement depuis un autre appareil.",
    confirm_delete_generic: "Confirmer la suppression ? Action irréversible.",
    toast_extra_settings_saved: "Paramètres enregistrés avec succès",
    tg_connected_badge: "Connecté",
    tg_disconnected_badge: "Non connecté",
    update_available_msg: "Nouvelle version ({ver}) de Maseer disponible !"
  },

  en: {
    page_title: "Maseer SaaS | Complete Educational Institution Management",
    app_subtitle: "Smart & Comprehensive Management System",
    toggle_theme: "Toggle Dark / Light Theme",
    currency: "DZD",
    or_label: "OR",

    login_title: "Sign In to Institution Workspace",
    lbl_username: "Username",
    ph_username: "Enter your username",
    lbl_password: "Password",
    ph_password: "••••••••",
    btn_login: "Sign In",
    btn_logging_in: "Signing in...",
    btn_logout: "Sign Out",
    btn_public_parent_portal: "Parent Portal — Student Lookup",
    err_network: "Cannot reach server. Please check your internet connection.",
    err_session_expired: "Session expired, please sign in again.",
    err_server_code: "Server connection error ({status})",
    err_login_failed: "Sign in failed",
    err_load_org: "Unable to load organization data",

    menu_dashboard: "Dashboard",
    menu_classes: "Classes Manager",
    menu_students: "Students Manager",
    menu_staff: "Staff & Teachers",
    menu_attendance: "Attendance",
    menu_finance: "Finance & Fees",
    menu_archive: "Deleted Debts Archive",
    menu_reports: "Reports & Settings",
    menu_qr_scan: "QR Attendance Scanner",
    menu_parent_portal: "Parent Portal",
    btn_quick_qr: "QR Scanner",
    status_synced: "Synced",
    status_saving: "Saving...",
    status_saved: "Saved",

    sec_dashboard: "Dashboard",
    sec_classes: "Classes & Courses Manager",
    sec_students: "Students Manager",
    sec_staff: "Staff & Teachers",
    sec_attendance: "Attendance Tracking",
    sec_finance: "Finance & Accounting",
    sec_deleted_debts: "Deleted Students Debts Archive",
    sec_reports: "Reports & Settings",

    stat_active_students: "Active Students",
    stat_total_staff: "Total Staff",
    stat_total_classes: "Total Classes",
    stat_total_income: "Total Income",
    stat_total_expenses: "Total Expenses",
    stat_net_balance: "Net Balance",
    stat_pending_debts: "Pending Debts",
    stat_late_students: "Students with Dues",
    dash_collection_title: "Fee Collection Rate",
    dash_collection_desc: "Percentage of tuition fees collected out of total billed student fees",
    dash_recent_title: "Recently Registered Students",
    btn_view_all: "View All",

    th_student_name: "Student Name",
    th_full_name: "Full Name",
    th_name: "Name",
    th_classes: "Classes",
    th_parent_name: "Parent / Guardian",
    th_phone: "Phone",
    th_total_fee: "Total Fee",
    th_paid: "Paid",
    th_financial_status: "Financial Status",
    th_attendance_pct: "Attendance %",
    th_data_accuracy: "Data Status",
    th_actions: "Actions",
    th_action: "Action",
    btn_save: "Save",
    btn_confirm: "Confirm",
    btn_cancel: "Cancel",
    btn_close: "Close",
    btn_search: "Search",
    btn_edit: "Edit",
    btn_delete: "Delete",

    classes_manage_title: "Manage Classes & Courses",
    btn_add_class: "Add New Class",
    modal_add_class: "Add New Class",
    modal_edit_class: "Edit Class",
    th_class_name: "Class / Group Name",
    th_default_price: "Default Price",
    th_student_count: "Students Count",
    lbl_class_subject_name: "Class / Subject Name",
    ph_class_name: "e.g. Mathematics - Grade 10",
    lbl_class_default_price: "Default Course Price",
    btn_save_class: "Save Class",
    badge_students_count: "{count} student(s)",
    empty_classes: "No classes registered yet",
    empty_classes_select: "No classes available currently.",
    confirm_delete_class_used: "This class has enrolled students and will be removed from their profiles. Continue?",
    confirm_delete_class: "Are you sure you want to delete this class?",
    toast_class_saved: "Class saved successfully",
    toast_class_deleted: "Class deleted",

    ph_search_student: "Search by name, parent, or QR code...",
    opt_all_classes: "All Classes",
    filter_debt_only: "Show Debtors Only",
    btn_add_student: "Add New Student",
    btn_bulk_print_qr: "Print QR Cards",
    btn_bulk_print_all_qr: "Print All QR ID Cards",
    modal_add_student: "Register New Student",
    modal_edit_student: "Edit Student Details",
    ph_student_name: "Enter student full name",
    lbl_select_multi_classes: "Classes / Subjects (multiple selection allowed)",
    lbl_parent_name: "Parent / Guardian Name",
    lbl_phone_na: "Phone currently unavailable",
    lbl_phone_na_short: "Phone unavailable",
    lbl_computed_fee: "Total Fee (auto-calculated from classes)",
    lbl_manual_fee_toggle: "Override fee manually (discount / custom rate)",
    ph_manual_fee: "Enter adjusted total amount",
    lbl_fee_na: "Fee currently unknown (approximate data)",
    btn_save_data: "Save Data",
    empty_students: "No matching students found",
    empty_recent_students: "No students registered yet",
    badge_unknown: "Unknown",
    badge_na: "N/A",
    badge_unspecified: "Not set",
    badge_paid_full: "Paid in Full",
    badge_completed: "Settled",
    badge_high_debt: "High Debt: {amount}",
    badge_late_debt: "Due: {amount}",
    badge_remaining: "Due: {amount}",
    badge_no_class: "No class",
    badge_no_record: "No record",
    badge_approx: "Approximate",
    badge_accurate: "Complete",
    badge_absences_alert: "Absent ({count})",
    confirm_delete_student: "Are you sure you want to delete student ({name})?",
    toast_student_saved: "Student saved successfully",
    toast_student_deleted: "Student deleted",
    toast_moved_to_archive: "Student archived in Deleted Debts due to remaining balance of {amount}",
    tip_qr_card: "Student ID Card & QR",
    tip_whatsapp: "Message Parent on WhatsApp",

    ph_search_staff: "Search staff member...",
    btn_add_staff: "Add Staff Member",
    modal_add_staff: "Add Staff Member",
    modal_edit_staff: "Edit Staff Member",
    th_role: "Role / Specialty",
    ph_staff_role: "e.g. Math Teacher",
    th_monthly_salary: "Monthly Salary",
    lbl_salary_na: "Salary unspecified",
    btn_save_staff: "Save Staff Member",
    empty_staff: "No matching staff members",
    confirm_delete_staff: "Are you sure you want to delete this staff member?",
    toast_staff_saved: "Staff member saved successfully",
    toast_staff_deleted: "Staff member deleted",

    lbl_session_date: "Session Date:",
    lbl_select_class: "Select Class:",
    btn_mark_all_present: "Mark All Present ✓",
    btn_save_attendance: "Save Attendance",
    th_student: "Student",
    th_total_attendance: "Overall Attendance",
    th_today_status: "Today's Status",
    status_present: "Present",
    status_absent: "Absent",
    status_late: "Late",
    empty_class_students: "No students enrolled in this class",
    toast_attendance_saved: "Attendance record saved successfully!",

    finance_history_title: "Financial Transactions History",
    btn_add_transaction: "Record Payment / Expense",
    modal_add_transaction: "Record Financial Transaction",
    ph_search_finance: "Search by student or note...",
    opt_all_transactions: "All Transactions",
    opt_income_only: "Income Only",
    opt_expense_only: "Expenses Only",
    fin_pill_income: "Income: {amount}",
    fin_pill_expense: "Expenses: {amount}",
    fin_pill_net: "Net: {amount}",
    th_date: "Date",
    th_type: "Type",
    th_description: "Description",
    th_amount: "Amount",
    th_notes: "Notes",
    th_receipt: "Receipt",
    th_delete: "Delete",
    lbl_trans_type: "Transaction Type",
    opt_trans_income: "Fee Payment (Income)",
    opt_trans_expense: "General Expense / Payroll",
    lbl_choose_student: "Select Student",
    opt_select_student_ph: "Choose student...",
    lbl_notes_desc: "Notes / Reference",
    ph_trans_notes: "Short description of transaction",
    btn_record_trans: "Save Transaction",
    type_income_badge: "Fee Income",
    type_expense_badge: "Expense",
    deleted_student_ref: "Former / Deleted Student",
    empty_finance: "No matching financial transactions",
    err_select_student_income: "Please select the student making the payment",
    confirm_print_receipt_now: "Payment recorded! Would you like to print the official receipt now?",
    confirm_delete_trans: "Are you sure you want to delete this financial transaction?",
    toast_trans_deleted: "Transaction deleted",
    receipt_subtitle: "Official Tuition Payment Receipt | Maseer SaaS",
    receipt_lbl_no: "Receipt No:",
    receipt_lbl_date: "Date:",
    receipt_lbl_student: "Student Name:",
    receipt_lbl_amount: "Amount Paid:",
    receipt_lbl_notes: "Description / Notes:",
    receipt_default_note: "Tuition fee payment",
    receipt_sig_parent: "Parent / Student Signature",
    receipt_sig_admin: "Authorized Stamp & Signature",

    archive_title: "Deleted Students Debts Archive",
    th_remaining_debt: "Remaining Debt",
    th_delete_date: "Deleted Date",
    empty_archive: "No deleted students with outstanding debts",
    btn_collect_debt: "Collect",
    btn_restore_student: "Restore",
    btn_perm_delete: "Delete",
    modal_collect_debt_title: "Collect Archived Debt",
    btn_confirm_payment: "Confirm Collection",
    confirm_perm_delete_debt: "Permanently remove this debt record from the archive?",
    confirm_restore_student: "Restore student ({name}) back to active students with previous payment records?",
    toast_debt_collected: "Debt payment collected and archive updated",
    toast_student_restored: "Student restored to active list",

    settings_org_title: "Organization Settings",
    lbl_org_name: "Organization / Academy Name",
    lbl_debt_threshold: "High Debt Warning Threshold",
    lbl_qr_card_theme: "Student QR ID Card Color Theme",
    lbl_receipt_terms: "Legal Terms & Conditions (Printed at bottom of receipt)",
    btn_save_terms: "Save Terms",
    settings_backup_title: "Reports, Export & Encrypted Backup",
    settings_backup_desc: "Export data to Excel, print ID badges, or download/restore full JSON backups.",
    btn_print_page: "Print Current Page",
    btn_export_excel: "Export Students to Excel (XLSX)",
    btn_export_backup: "Download Encrypted Backup (JSON)",
    btn_import_backup: "Restore Encrypted Backup",
    welcome_title: "Welcome! First-Time Setup",
    welcome_lbl_org: "Please enter your school or institution name:",
    welcome_ph_org: "e.g. Roaa Academy for Excellence",
    btn_start_using: "Get Started",
    toast_org_updated: "Organization name updated successfully!",
    toast_threshold_saved: "Debt warning threshold saved.",
    toast_terms_saved: "Receipt terms saved.",
    confirm_restore_backup: "Replace current data with this backup? (All classes, students, staff, attendance, and transactions will be restored)",
    toast_backup_restored: "Backup restored successfully!",
    err_backup_invalid: "Invalid or incomplete backup file!",

    qr_modal_title: "Smart Student ID Card (QR ID)",
    qr_badge_subtitle: "OFFICIAL STUDENT ID CARD",
    qr_card_scan_hint: "Scan QR code for attendance & portal lookup",
    theme_royal: "Royal Blue",
    theme_emerald: "Emerald",
    theme_violet: "Modern Violet",
    theme_slate: "Slate & Gold",
    btn_print_card: "Print Card",
    btn_download_png: "Download PNG",
    btn_send_whatsapp: "WhatsApp",
    toast_png_downloaded: "High-resolution student ID card PNG downloaded!",
    err_no_students_to_print: "No students available to print cards",

    scanner_modal_title: "Smart QR & Barcode Attendance",
    scanner_tab_camera: "Camera Scan",
    scanner_tab_hardware: "USB Scanner / Manual",
    opt_auto_class: "✨ Auto-detect Student's Class",
    lbl_scan_status_as: "Record status as:",
    btn_scan_image: "Image",
    hardware_scanner_hint: "Point your USB/Bluetooth barcode scanner at the card, or type code and press Enter:",
    scanner_session_log: "Scanned in this session",
    scanner_log_empty: "No cards scanned in this session yet",
    btn_close_scanner: "Close Scanner",
    camera_default_label: "Camera {index}",
    err_camera_access: "Unable to start camera. Switch to USB / Manual tab or upload an image.",
    scan_ok_title: "Attendance recorded: {name}",
    scan_already_badge: "Already scanned today",
    scan_unenrolled_warn: "Note: Student not enrolled in ({className})",
    scan_debt_warn: "Balance due: {amount}",

    parent_portal_title: "Parent Portal (Student Lookup)",
    lbl_parent_org_code: "Institution Username (optional if entering full QR code):",
    ph_parent_org_code: "e.g. academy_username",
    lbl_parent_lookup: "Enter Student QR Code, Phone Number, or Name:",
    ph_parent_lookup: "e.g. MASEER-ORG1-STU1 or 0555123456",
    parent_not_found: "No matching student record found.",
    parent_card_header: "Student Profile: {name}",
    parent_recent_sessions: "Recent Attendance Sessions:",

    err_phone_unavailable: "Parent phone number is unavailable for this student",
    wa_debt_msg: "Hello Parent/Guardian of ({name}),\nKind reminder from ({org}) regarding tuition fees:\n• Total Fee: {fee}\n• Paid: {paid}\n• Remaining Balance: {debt}\nThank you for your cooperation.",
    wa_general_msg: "Hello Parent/Guardian of ({name}),\nGreetings from ({org}). Student ID Code: {code}",
    wa_qr_share_msg: "Hello Parent/Guardian of ({name}),\nStudent ID Card details at ({org}):\n• Card Code: {code}\n• Classes: {classes}",
    excel_sheet_name: "Students List",
    excel_total_row: "Grand Total",
    excel_filename_prefix: "Maseer_Students",

    login_hero_title: "Run Your Educational Institution Faster & Smarter",
    login_hero_desc: "One unified cloud platform for students, finance, QR ID badges, parent portal, and wireless phone-to-PC barcode scanning.",
    login_feat_qr_title: "Pro QR ID Cards",
    login_feat_qr_desc: "Bulk A4 print & Retina PNG",
    login_feat_bridge_title: "Phone ↔ PC Bridge",
    login_feat_bridge_desc: "Use any phone as a live scanner",
    login_feat_parent_title: "Parent Portal",
    login_feat_parent_desc: "Lookup by scanning QR card",
    login_feat_lang_title: "Full 4-Language UI",
    login_feat_lang_desc: "AR, FR, EN, ES (100%)",
    warn_capslock: "Warning: Caps Lock is turned ON",
    lbl_remember_username: "Remember username",
    btn_login_phone_scanner: "Open Phone as Wireless Barcode Scanner (Pair PC)",
    login_welcome_back: "Welcome back: {org}",
    lbl_org_logo: "Institution Logo / Image",
    org_logo_desc: "Displayed in the sidebar, student QR ID cards, printed receipts, login screen, and parent portal.",
    btn_upload_logo: "Upload Logo",
    btn_remove_logo: "Remove Logo",
    toast_logo_saved: "Institution logo saved successfully!",
    toast_logo_removed: "Institution logo removed",
    err_logo_too_large: "Image is too large, please select a smaller logo",
    settings_bridge_title: "Smart Phone ↔ PC Bridge (Wireless Barcode Scanner)",
    settings_bridge_desc: "No USB scanner? Turn any smartphone into a live barcode reader that pushes attendance straight to your PC screen.",
    btn_turn_phone_scanner: "Turn this phone into a scanner",
    btn_pair_phone_to_pc: "Pair a phone to this PC",
    scanner_tab_bridge: "Phone Bridge",
    bridge_waiting_phone: "Waiting for scans from paired phone...",
    bridge_connected: "Live! {count} scan(s) received from phone",
    bridge_code_label: "Pairing Code (6 digits):",
    bridge_pc_hint: "Open Maseer on your phone, tap Wireless Scanner, then scan this pairing QR or enter the 6-digit code.",
    btn_new_pair_code: "New Pairing Code",
    btn_parent_scan_card: "Scan Student Card / QR",
    btn_stop_camera: "Stop Camera",
    err_invalid_qr_image: "No QR code detected in this image",
    phone_scanner_title: "Wireless Barcode Scanner",
    phone_not_paired: "Not paired to PC",
    phone_paired_to: "Paired with: {org}",
    btn_phone_autoconnect: "Auto-Connect to Active PC",
    btn_connect: "Pair",
    phone_pair_scan_qr_hint: "Or simply point your phone camera at the Pairing QR displayed on the PC screen.",
    ph_manual_qr_code: "MASEER-ORG1-STU1",
    phone_pair_invalid: "Please enter a valid 6-digit pairing code",
    toast_phone_paired: "Phone paired with PC successfully!",
    toast_no_active_pair: "No active PC pairing session found. Open QR Scanner > Phone Bridge on your PC first.",
    lbl_direct_scan_mode: "Direct mode (no PC paired)",
    lbl_saving_action: "Processing...",
    menu_timetable: "Weekly Timetable",
    menu_events: "Courses & Trips",
    menu_admin_team: "Team & Audit",
    sec_timetable: "Weekly Timetable & Rooms",
    sec_events: "Courses & Trips",
    sec_admin_team: "Team & Audit Log",
    stat_expired_sessions: "Expired Subscriptions",
    dash_today_sessions_title: "Today's Scheduled Sessions",
    btn_view_timetable: "View Full Timetable",
    empty_today_sessions: "No sessions scheduled today",
    th_monthly_sessions: "Sessions/mo",
    lbl_class_monthly_sessions: "Default Monthly Sessions",
    th_sessions_remaining: "Sessions Left",
    btn_new_month: "Start New Month",
    modal_new_month_title: "Start New Month (Carry-Over)",
    new_month_carry_note: "Monthly sessions are added ON TOP of remaining balances without wiping unused sessions.",
    lbl_new_month_label: "Month",
    lbl_new_month_scope: "Scope",
    btn_confirm_new_month: "Start & Carry Over",
    toast_new_month_done: "New month ({month}) started with carry-over ({count} records)",
    toast_sessions_renewed: "Sessions renewed and added to existing balance",
    session_expired_alert: "Subscription expired — renew ({count})",
    session_left_label: "{count} sessions left",
    btn_renew_short: "+ Renew",
    scan_dup_blocked_title: "Already marked present today!",
    scan_dup_blocked_desc: "Student ({name}) is already recorded in: {classes}. Duplicate blocked.",
    scan_confirm_multi_title: "Student ({name}) was already scanned today in: {classes}",
    scan_confirm_multi_desc: "Mark attendance for a second subject or cancel accidental scan?",
    btn_mark_second_class: "Mark in: {className}",
    btn_cancel_accidental: "Cancel (accidental scan)",
    tip_grades: "Grades & Teacher Notes",
    grades_modal_for: "Grades & Notes: {name}",
    lbl_grade_score: "Score / Grade",
    lbl_grade_title: "Evaluation Title",
    ph_grade_title: "e.g. Math Quiz 1",
    lbl_grade_teacher: "Teacher Name",
    lbl_grade_note: "Teacher Note (visible to parent)",
    ph_grade_note: "Great participation",
    btn_add_grade: "Save Grade",
    toast_grade_saved: "Grade saved",
    toast_grade_deleted: "Grade deleted",
    empty_grades: "No grades recorded yet",
    parent_sessions_title: "Remaining Sessions",
    parent_grades_title: "Grades & Teacher Remarks",
    plan_card_title: "Current Subscription Plan",
    btn_request_upgrade: "Request Upgrade",
    plan_usage_label: "Student Capacity Usage",
    plan_expiry_label: "Plan: {plan} • Expires: {date}",
    plan_current_badge: "Current Plan",
    plan_max_students: "Up to {max} students",
    modal_upgrade_title: "Request Plan Upgrade",
    lbl_target_package: "Select Desired Plan",
    lbl_contact_phone: "Contact Phone",
    btn_send_upgrade_req: "Send Request",
    toast_upgrade_sent: "Upgrade request sent to developer",
    btn_notify_absents: "Notify Absents",
    modal_absent_title: "Notify Parents of Absents",
    absent_summary_text: "Date {date} • Class: {className} • Absent: {count}",
    empty_absents_today: "No absent students today 🎉",
    btn_send_absences_telegram: "Send Summary to Telegram",
    toast_absences_sent_tg: "Absence summary sent to Telegram ({count})",
    toast_absences_no_tg: "Telegram bot is not configured",
    wa_absence_msg: "Hello, we would like to inform you that {name} was absent on {date} from {className} at {org}.",
    timetable_title: "Weekly Timetable & Rooms",
    btn_add_schedule: "Add Session",
    modal_add_schedule: "Add Timetable Slot",
    modal_edit_schedule: "Edit Timetable Slot",
    lbl_day_of_week: "Day",
    lbl_start_time: "Start Time",
    lbl_end_time: "End Time",
    lbl_room_name: "Room Name",
    ph_teacher_optional: "Optional",
    ph_room_example: "e.g. Room 1",
    toast_schedule_saved: "Schedule saved",
    toast_schedule_deleted: "Schedule deleted",
    empty_day_slots: "No sessions",
    day_0: "Sunday",
    day_1: "Monday",
    day_2: "Tuesday",
    day_3: "Wednesday",
    day_4: "Thursday",
    day_5: "Friday",
    day_6: "Saturday",
    filter_all: "All",
    ev_type_courses: "Courses",
    ev_type_trips: "Trips",
    ev_type_trip: "Trip",
    ev_type_course: "Course",
    btn_add_event: "Add Course / Trip",
    modal_add_event: "New Course / Trip",
    modal_edit_event: "Edit Course / Trip",
    lbl_event_title: "Title (e.g. Park Trip / Math Course)",
    lbl_event_price: "Default Price",
    lbl_event_seats: "Max Seats",
    btn_back: "Back",
    btn_open_event: "Manage List",
    empty_events: "No courses or trips yet",
    toast_event_saved: "Event saved",
    toast_event_deleted: "Event deleted",
    ev_kpi_participants: "Participants",
    ev_kpi_male_sup: "Male Supervisors",
    ev_kpi_female_sup: "Female Supervisors",
    ev_kpi_collected: "Total Collected",
    ev_tab_participants: "Participants List",
    ev_tab_supervisors: "Supervisors",
    btn_add_participant: "Register Student",
    modal_add_participant: "Register Participant",
    lbl_prefill_student: "Quick fill from students (optional)",
    opt_manual_entry: "— Manual entry —",
    ev_th_student: "Student Name",
    ev_th_father: "Father Full Name",
    ev_th_mother: "Mother Full Name",
    ev_th_father_phone: "Father Phone",
    ev_th_price: "Price",
    ev_th_paid: "Paid / Remaining",
    empty_participants: "No participants yet",
    toast_participant_saved: "Participant saved",
    toast_participant_deleted: "Participant deleted",
    btn_add_supervisor: "Add Supervisor",
    modal_add_supervisor: "Add Supervisor",
    lbl_prefill_staff: "Quick fill from staff (optional)",
    ev_th_gender: "Gender/Role",
    gender_male_sup: "Supervisor (M)",
    gender_female_sup: "Supervisor (F)",
    ev_th_role_title: "Duty / Role",
    ph_sup_role: "e.g. Bus lead",
    empty_supervisors: "No supervisors yet",
    toast_supervisor_saved: "Supervisor saved",
    toast_supervisor_deleted: "Supervisor deleted",
    btn_custom_print: "Custom Print Table",
    btn_export_event_excel: "Export Excel",
    modal_print_config_title: "Customize Columns Before Printing",
    print_config_desc: "Select which columns to include or hide:",
    pcol_signature: "Signature / Attendance",
    pcol_include_supervisors: "Include supervisors table",
    btn_print_now: "Print Now",
    tab_team_users: "Team Accounts",
    tab_audit_logs: "Audit Log",
    team_users_title: "Staff & Teacher Accounts",
    btn_add_user: "Add Account",
    modal_add_user: "Add User Account",
    modal_edit_user: "Edit User Account",
    th_user_role: "Role",
    th_user_status: "Status",
    role_admin: "Admin",
    role_secretary: "Secretary / Reception",
    role_teacher: "Teacher",
    lbl_assigned_classes: "Assigned Classes",
    lbl_user_active: "Account Active",
    ph_user_pwd: "Leave blank to keep unchanged",
    user_active_badge: "Active",
    user_inactive_badge: "Disabled",
    empty_users: "No team accounts yet",
    toast_user_saved: "Account saved",
    toast_user_deleted: "Account deleted",
    ph_search_audit: "Search audit logs...",
    btn_refresh: "Refresh",
    th_actor: "User",
    th_action_type: "Action",
    th_details: "Details",
    empty_audit_logs: "No activities yet",
    feat_qr_attendance: "QR Attendance",
    feat_parent_portal: "Parent Portal",
    feat_automatic_debt_reminders: "Auto Debt Reminders",
    feat_monthly_pdf_reports: "Monthly PDF Reports",
    feat_scheduled_backup: "Scheduled Backup",
    feat_multi_branch: "Multi-Branch",
    pub_reg_subtitle: "Fill in student details to submit your registration request online",
    btn_submit_reg: "Submit Registration",
    pub_reg_success_msg: "Registration request sent! The school will contact you soon.",
    chart_income_vs_expense: "Income vs Expenses (Last 6 Months)",
    chart_top_classes: "Top Classes by Revenue",
    btn_quick_renewals: "Quick Renewals",
    btn_reg_requests: "Registrations",
    btn_copy_reg_link: "Reg Link",
    btn_import_excel: "Import Excel",
    btn_calc_payroll: "Monthly Payroll",
    ph_license_code: "MASEER-PRO-30D-XXXX",
    btn_redeem_code: "Activate Code",
    toast_code_redeemed: "Code activated! Plan: {plan} until {date}",
    toast_reg_link_copied: "Registration link copied!",
    btn_print_certs: "Print Certificates",
    lbl_staff_pay_mode: "Pay Calculation Mode",
    pay_mode_fixed: "Fixed Monthly Salary",
    pay_mode_percent: "Percentage of Class Revenue (%)",
    pay_mode_session: "Per Session Rate",
    lbl_pay_rate: "Rate (%) or Per-Session Pay",
    modal_quick_renewals_title: "Quick Renewals & Payments",
    quick_renewals_desc: "Students with 0 or 1 session left — collect & renew in one click:",
    empty_quick_renewals: "No expired subscriptions 🎉",
    btn_pay_and_renew: "Pay & Renew",
    toast_quick_renew_done: "Payment collected and sessions renewed",
    modal_registrations_title: "Online Registration Requests",
    empty_registrations: "No pending requests",
    btn_approve_reg: "Approve & Create QR",
    toast_reg_approved: "Student approved and QR card generated",
    modal_bulk_import_title: "Bulk Import Students from Excel",
    bulk_import_desc: "Download the template, fill student rows, and upload to auto-create QR cards.",
    btn_download_template: "Download Template",
    btn_choose_excel: "Choose Excel File",
    btn_confirm_import: "Confirm Import",
    toast_bulk_imported: "{count} students imported ({skipped} skipped)",
    modal_cert_title: "Certificates Generator",
    lbl_cert_heading: "Certificate Title",
    lbl_cert_subtitle: "Course / Event Name",
    lbl_cert_director: "Director / Teacher",
    lbl_cert_theme: "Theme",
    cert_theme_gold: "Royal Gold",
    cert_theme_royal: "Academic Blue",
    cert_theme_emerald: "Emerald",
    cert_body_template: "{org} certifies that the student successfully completed: {subtitle}",
    wa_receipt_msg: "Hello, payment of {amount} received on {date} for {name} ({org}). Receipt #{id}.",
    payroll_title: "Teacher Payroll Summary — {month}",
    btn_pay_salary: "Pay (Expense)",
    toast_salary_paid: "Payment recorded as expense",
    btn_download_update: "Download Update",
    lbl_receipt_format: "Receipt Print Format",
    lbl_timezone_offset: "Timezone",
    lbl_org_tg_title: "Organization Telegram Bot (Optional)",
    lbl_org_tg_desc: "Receives your own school's absence summaries (separate from developer bot).",
    lbl_trans_class: "Class / Subject (optional for exact teacher commission)",
    lbl_trans_category: "Expense Category",
    lbl_parent_phone4: "Last 4 digits of parent phone (legacy QR cards):",
    ph_cmd_search: "Search student, class, or section... (Esc)",
    modal_backup_pass_title: "Encrypt Backup (AES-256)",
    backup_pass_desc: "Enter a strong passphrase to encrypt/decrypt locally using AES-256-GCM.",
    mob_home: "Home",
    mob_students: "Students",
    mob_attendance: "Attendance",
    mob_more: "More",
    toast_offline_queued: "Offline — scan queued locally and will auto-sync when online.",
    toast_offline_synced: "Synced {count} queued attendance scans!",
    toast_sync_updated: "Data auto-synced from another device.",
    confirm_delete_generic: "Are you sure you want to delete this item?",
    toast_extra_settings_saved: "Settings saved successfully",
    tg_connected_badge: "Connected",
    tg_disconnected_badge: "Not connected",
    update_available_msg: "New Maseer version ({ver}) available!"
  },

  es: {
    page_title: "Maseer SaaS | Sistema Integral de Gestión Educativa",
    app_subtitle: "Sistema Inteligente de Gestión",
    toggle_theme: "Cambiar modo oscuro / claro",
    currency: "DZD",
    or_label: "O",

    login_title: "Iniciar Sesión en la Institución",
    lbl_username: "Usuario",
    ph_username: "Ingrese su usuario",
    lbl_password: "Contraseña",
    ph_password: "••••••••",
    btn_login: "Entrar",
    btn_logging_in: "Entrando...",
    btn_logout: "Cerrar Sesión",
    btn_public_parent_portal: "Portal de Padres — Consultar Alumno",
    err_network: "No se pudo conectar con el servidor. Verifique su conexión.",
    err_session_expired: "La sesión expiró, inicie sesión nuevamente.",
    err_server_code: "Error del servidor ({status})",
    err_login_failed: "Error al iniciar sesión",
    err_load_org: "No se pudieron cargar los datos del centro",

    menu_dashboard: "Panel Principal",
    menu_classes: "Gestión de Clases",
    menu_students: "Gestión de Estudiantes",
    menu_staff: "Personal y Profesores",
    menu_attendance: "Asistencia",
    menu_finance: "Finanzas y Cuotas",
    menu_archive: "Archivo de Deudas",
    menu_reports: "Reportes y Ajustes",
    menu_qr_scan: "Escáner QR Asistencia",
    menu_parent_portal: "Portal de Padres",
    btn_quick_qr: "Escáner QR",
    status_synced: "Sincronizado",
    status_saving: "Guardando...",
    status_saved: "Guardado",

    sec_dashboard: "Panel Principal",
    sec_classes: "Gestión de Clases y Cursos",
    sec_students: "Gestión de Estudiantes",
    sec_staff: "Personal y Profesores",
    sec_attendance: "Control de Asistencia",
    sec_finance: "Finanzas y Contabilidad",
    sec_deleted_debts: "Archivo de Deudas de Alumnos Eliminados",
    sec_reports: "Reportes y Configuración",

    stat_active_students: "Estudiantes Activos",
    stat_total_staff: "Total Empleados",
    stat_total_classes: "Clases Registradas",
    stat_total_income: "Ingresos Totales",
    stat_total_expenses: "Gastos Totales",
    stat_net_balance: "Balance Neto",
    stat_pending_debts: "Deudas Pendientes",
    stat_late_students: "Alumnos con Deuda",
    dash_collection_title: "Índice de Recaudación de Cuotas",
    dash_collection_desc: "Porcentaje de cuotas cobradas respecto al total facturado",
    dash_recent_title: "Estudiantes Recientes",
    btn_view_all: "Ver Todo",

    th_student_name: "Nombre del Alumno",
    th_full_name: "Nombre Completo",
    th_name: "Nombre",
    th_classes: "Clases",
    th_parent_name: "Padre / Tutor",
    th_phone: "Teléfono",
    th_total_fee: "Cuota Total",
    th_paid: "Pagado",
    th_financial_status: "Estado Financiero",
    th_attendance_pct: "Asistencia %",
    th_data_accuracy: "Datos",
    th_actions: "Acciones",
    th_action: "Acción",
    btn_save: "Guardar",
    btn_confirm: "Confirmar",
    btn_cancel: "Cancelar",
    btn_close: "Cerrar",
    btn_search: "Buscar",
    btn_edit: "Editar",
    btn_delete: "Eliminar",

    classes_manage_title: "Administrar Clases y Cursos",
    btn_add_class: "Añadir Clase",
    modal_add_class: "Añadir Nueva Clase",
    modal_edit_class: "Editar Clase",
    th_class_name: "Nombre de Clase / Grupo",
    th_default_price: "Precio Base",
    th_student_count: "N° de Alumnos",
    lbl_class_subject_name: "Nombre de Clase / Materia",
    ph_class_name: "Ej: Matemáticas - Nivel 4",
    lbl_class_default_price: "Precio del Curso",
    btn_save_class: "Guardar Clase",
    badge_students_count: "{count} alumno(s)",
    empty_classes: "No hay clases registradas aún",
    empty_classes_select: "No hay clases disponibles actualmente.",
    confirm_delete_class_used: "Esta clase tiene alumnos inscritos y se quitará de sus perfiles. ¿Continuar?",
    confirm_delete_class: "¿Está seguro de eliminar esta clase?",
    toast_class_saved: "Clase guardada correctamente",
    toast_class_deleted: "Clase eliminada",

    ph_search_student: "Buscar por nombre, tutor o código QR...",
    opt_all_classes: "Todas las clases",
    filter_debt_only: "Solo deudores",
    btn_add_student: "Añadir Estudiante",
    btn_bulk_print_qr: "Imprimir Carnets QR",
    btn_bulk_print_all_qr: "Imprimir Todos los Carnets QR",
    modal_add_student: "Registrar Nuevo Estudiante",
    modal_edit_student: "Editar Estudiante",
    ph_student_name: "Nombre completo del estudiante",
    lbl_select_multi_classes: "Clases / Materias (selección múltiple)",
    lbl_parent_name: "Nombre del Padre / Tutor",
    lbl_phone_na: "Teléfono no disponible actualmente",
    lbl_phone_na_short: "Teléfono no disponible",
    lbl_computed_fee: "Cuota Total (calculada automáticamente)",
    lbl_manual_fee_toggle: "Modificar monto manualmente (descuento / tarifa especial)",
    ph_manual_fee: "Ingrese el monto total ajustado",
    lbl_fee_na: "Cuota desconocida actualmente (datos aproximados)",
    btn_save_data: "Guardar Datos",
    empty_students: "No se encontraron estudiantes",
    empty_recent_students: "Aún no hay estudiantes registrados",
    badge_unknown: "Desconocido",
    badge_na: "No disp.",
    badge_unspecified: "Sin definir",
    badge_paid_full: "Pagado total",
    badge_completed: "Completo",
    badge_high_debt: "Deuda alta: {amount}",
    badge_late_debt: "Pendiente: {amount}",
    badge_remaining: "Pendiente: {amount}",
    badge_no_class: "Sin clase",
    badge_no_record: "Sin registro",
    badge_approx: "Incompletos",
    badge_accurate: "Completos",
    badge_absences_alert: "Faltas ({count})",
    confirm_delete_student: "¿Seguro que desea eliminar al alumno ({name})?",
    toast_student_saved: "Estudiante guardado correctamente",
    toast_student_deleted: "Estudiante eliminado",
    toast_moved_to_archive: "Alumno movido al archivo de deudas por saldo pendiente de {amount}",
    tip_qr_card: "Carnet QR del Estudiante",
    tip_whatsapp: "Enviar WhatsApp al tutor",

    ph_search_staff: "Buscar empleado...",
    btn_add_staff: "Añadir Empleado",
    modal_add_staff: "Añadir Empleado",
    modal_edit_staff: "Editar Empleado",
    th_role: "Puesto / Especialidad",
    ph_staff_role: "Ej: Profesor de Matemáticas",
    th_monthly_salary: "Salario Mensual",
    lbl_salary_na: "Salario sin definir",
    btn_save_staff: "Guardar Empleado",
    empty_staff: "No se encontraron empleados",
    confirm_delete_staff: "¿Seguro que desea eliminar a este empleado?",
    toast_staff_saved: "Empleado guardado correctamente",
    toast_staff_deleted: "Empleado eliminado",

    lbl_session_date: "Fecha de sesión:",
    lbl_select_class: "Elegir clase:",
    btn_mark_all_present: "Todos Presentes ✓",
    btn_save_attendance: "Guardar Asistencia",
    th_student: "Estudiante",
    th_total_attendance: "Asistencia Global",
    th_today_status: "Estado Hoy",
    status_present: "Presente",
    status_absent: "Ausente",
    status_late: "Tarde",
    empty_class_students: "No hay estudiantes inscritos en esta clase",
    toast_attendance_saved: "¡Asistencia guardada correctamente!",

    finance_history_title: "Historial de Transacciones Financieras",
    btn_add_transaction: "Registrar Pago / Gasto",
    modal_add_transaction: "Registrar Transacción",
    ph_search_finance: "Buscar por alumno o nota...",
    opt_all_transactions: "Todas las transacciones",
    opt_income_only: "Solo ingresos",
    opt_expense_only: "Solo gastos",
    fin_pill_income: "Ingresos: {amount}",
    fin_pill_expense: "Gastos: {amount}",
    fin_pill_net: "Neto: {amount}",
    th_date: "Fecha",
    th_type: "Tipo",
    th_description: "Concepto",
    th_amount: "Monto",
    th_notes: "Notas",
    th_receipt: "Recibo",
    th_delete: "Eliminar",
    lbl_trans_type: "Tipo de Operación",
    opt_trans_income: "Cobro de Cuota (Ingreso)",
    opt_trans_expense: "Gastos Generales / Nómina",
    lbl_choose_student: "Seleccionar Estudiante",
    opt_select_student_ph: "Elegir estudiante...",
    lbl_notes_desc: "Notas / Concepto",
    ph_trans_notes: "Breve explicación de la operación",
    btn_record_trans: "Guardar Transacción",
    type_income_badge: "Cobro Cuota",
    type_expense_badge: "Gasto",
    deleted_student_ref: "Exalumno / Eliminado",
    empty_finance: "No hay transacciones coincidentes",
    err_select_student_income: "Seleccione el estudiante que realiza el pago",
    confirm_print_receipt_now: "¡Pago registrado! ¿Desea imprimir el recibo ahora?",
    confirm_delete_trans: "¿Está seguro de eliminar esta transacción?",
    toast_trans_deleted: "Transacción eliminada",
    receipt_subtitle: "Recibo Oficial de Pago Escolar | Maseer SaaS",
    receipt_lbl_no: "N° de Recibo:",
    receipt_lbl_date: "Fecha:",
    receipt_lbl_student: "Estudiante:",
    receipt_lbl_amount: "Monto Pagado:",
    receipt_lbl_notes: "Concepto / Notas:",
    receipt_default_note: "Pago de cuota escolar",
    receipt_sig_parent: "Firma del Tutor / Alumno",
    receipt_sig_admin: "Firma y Sello de Dirección",

    archive_title: "Archivo de Deudas de Alumnos Eliminados",
    th_remaining_debt: "Deuda Restante",
    th_delete_date: "Fecha Baja",
    empty_archive: "No hay alumnos eliminados con deudas pendientes",
    btn_collect_debt: "Cobrar",
    btn_restore_student: "Restaurar",
    btn_perm_delete: "Eliminar",
    modal_collect_debt_title: "Cobrar Deuda Archivada",
    btn_confirm_payment: "Confirmar Cobro",
    confirm_perm_delete_debt: "¿Eliminar definitivamente este registro del archivo?",
    confirm_restore_student: "¿Restaurar al alumno ({name}) a la lista activa conservando sus pagos?",
    toast_debt_collected: "Cobro registrado y archivo actualizado",
    toast_student_restored: "Alumno restaurado correctamente",

    settings_org_title: "Configuración del Centro",
    lbl_org_name: "Nombre del Centro / Academia",
    lbl_debt_threshold: "Umbral de Alerta de Deuda",
    lbl_qr_card_theme: "Diseño y Color del Carnet QR del Alumno",
    lbl_receipt_terms: "Términos Legales (impresos al pie del recibo)",
    btn_save_terms: "Guardar Términos",
    settings_backup_title: "Reportes, Exportación y Copia de Seguridad",
    settings_backup_desc: "Exporte a Excel, imprima carnets QR o descargue/restaure copias de seguridad JSON.",
    btn_print_page: "Imprimir Página Actual",
    btn_export_excel: "Exportar Alumnos a Excel (XLSX)",
    btn_export_backup: "Descargar Copia Encriptada (JSON)",
    btn_import_backup: "Restaurar Copia Encriptada",
    welcome_title: "¡Bienvenido! Configuración Inicial",
    welcome_lbl_org: "Ingrese el nombre de su institución educativa:",
    welcome_ph_org: "Ej: Academia Roaa de Excelencia",
    btn_start_using: "Comenzar",
    toast_org_updated: "¡Nombre del centro actualizado!",
    toast_threshold_saved: "Umbral de deuda guardado.",
    toast_terms_saved: "Términos del recibo guardados.",
    confirm_restore_backup: "¿Reemplazar los datos actuales con esta copia? (Se restaurarán clases, alumnos, personal, asistencia y finanzas)",
    toast_backup_restored: "¡Copia de seguridad restaurada!",
    err_backup_invalid: "¡Archivo de respaldo inválido o incompleto!",

    qr_modal_title: "Carnet Inteligente del Estudiante (QR ID)",
    qr_badge_subtitle: "CARNET OFICIAL DE ESTUDIANTE",
    qr_card_scan_hint: "Escanee el código QR para asistencia y consulta",
    theme_royal: "Azul Real",
    theme_emerald: "Esmeralda",
    theme_violet: "Violeta Moderno",
    theme_slate: "Pizarra y Oro",
    btn_print_card: "Imprimir Carnet",
    btn_download_png: "Descargar PNG",
    btn_send_whatsapp: "WhatsApp",
    toast_png_downloaded: "¡Imagen PNG del carnet descargada en alta calidad!",
    err_no_students_to_print: "No hay estudiantes para imprimir carnets",

    scanner_modal_title: "Control Inteligente por Código QR",
    scanner_tab_camera: "Cámara en Vivo",
    scanner_tab_hardware: "Lector USB / Manual",
    opt_auto_class: "✨ Automático (según clase del alumno)",
    lbl_scan_status_as: "Registrar como:",
    btn_scan_image: "Imagen",
    hardware_scanner_hint: "Apunte el lector de códigos USB/Bluetooth al carnet o escriba el código y pulse Enter:",
    scanner_session_log: "Escaneados en esta sesión",
    scanner_log_empty: "Aún no se han escaneado carnets en esta sesión",
    btn_close_scanner: "Cerrar Escáner",
    camera_default_label: "Cámara {index}",
    err_camera_access: "No se pudo abrir la cámara. Use la pestaña Lector USB / Manual o suba una imagen.",
    scan_ok_title: "Asistencia registrada: {name}",
    scan_already_badge: "Ya registrado en esta sesión",
    scan_unenrolled_warn: "Aviso: Alumno no inscrito en ({className})",
    scan_debt_warn: "Saldo pendiente: {amount}",

    parent_portal_title: "Portal de Padres (Consulta)",
    lbl_parent_org_code: "Usuario de la Institución (opcional si usa código QR completo):",
    ph_parent_org_code: "Ej: usuario_academia",
    lbl_parent_lookup: "Ingrese código QR, teléfono o nombre del alumno:",
    ph_parent_lookup: "Ej: MASEER-ORG1-STU1 o 0555123456",
    parent_not_found: "No se encontró ningún alumno con esos datos.",
    parent_card_header: "Ficha del Alumno: {name}",
    parent_recent_sessions: "Últimas sesiones de asistencia:",

    err_phone_unavailable: "El teléfono del tutor no está disponible",
    wa_debt_msg: "Estimado tutor de ({name}),\nRecordatorio cordial de ({org}) sobre las cuotas escolares:\n• Total: {fee}\n• Pagado: {paid}\n• Pendiente: {debt}\nGracias por su colaboración.",
    wa_general_msg: "Estimado tutor de ({name}),\nSaludos de ({org}). Código de carnet del alumno: {code}",
    wa_qr_share_msg: "Estimado tutor de ({name}),\nDatos del carnet escolar en ({org}):\n• Código: {code}\n• Clases: {classes}",
    excel_sheet_name: "Lista de Estudiantes",
    excel_total_row: "Total General",
    excel_filename_prefix: "Estudiantes_Maseer",

    login_hero_title: "Gestiona tu institución educativa con velocidad e inteligencia",
    login_hero_desc: "Plataforma en la nube unificada: alumnos, finanzas, carnets QR, portal de padres y lector de códigos inalámbrico desde el móvil.",
    login_feat_qr_title: "Carnets QR Pro",
    login_feat_qr_desc: "Impresión A4 y PNG HD",
    login_feat_bridge_title: "Puente Móvil ↔ PC",
    login_feat_bridge_desc: "Móvil como lector inalámbrico",
    login_feat_parent_title: "Portal de Padres",
    login_feat_parent_desc: "Consulta escaneando el carnet",
    login_feat_lang_title: "Traducción 4 Idiomas",
    login_feat_lang_desc: "AR, FR, EN, ES (100%)",
    warn_capslock: "Aviso: Bloq Mayús (Caps Lock) está activado",
    lbl_remember_username: "Recordar usuario",
    btn_login_phone_scanner: "Usar móvil como lector de códigos inalámbrico (PC)",
    login_welcome_back: "Bienvenido de nuevo: {org}",
    lbl_org_logo: "Logo / Imagen de la Institución",
    org_logo_desc: "Se muestra en el menú lateral, carnets QR, recibos, inicio de sesión y portal de padres.",
    btn_upload_logo: "Subir Logo",
    btn_remove_logo: "Eliminar Logo",
    toast_logo_saved: "¡Logo de la institución guardado!",
    toast_logo_removed: "Logo eliminado",
    err_logo_too_large: "Imagen demasiado grande, elija un archivo más pequeño",
    settings_bridge_title: "Puente inteligente Móvil ↔ PC (Lector inalámbrico)",
    settings_bridge_desc: "¿Sin lector USB? Convierte cualquier móvil en un lector que envía la asistencia al instante a la pantalla del PC.",
    btn_turn_phone_scanner: "Convertir este móvil en lector",
    btn_pair_phone_to_pc: "Vincular un móvil a este PC",
    scanner_tab_bridge: "Puente Móvil",
    bridge_waiting_phone: "Esperando escaneos desde el móvil...",
    bridge_connected: "¡En vivo! {count} escaneo(s) del móvil",
    bridge_code_label: "Código de enlace (6 dígitos):",
    bridge_pc_hint: "Abre Maseer en tu móvil, elige Lector inalámbrico y escanea este QR o ingresa el código de 6 dígitos.",
    btn_new_pair_code: "Nuevo Código",
    btn_parent_scan_card: "Escanear Carnet / QR",
    btn_stop_camera: "Detener Cámara",
    err_invalid_qr_image: "No se detectó ningún código QR en la imagen",
    phone_scanner_title: "Lector Inalámbrico",
    phone_not_paired: "No vinculado al PC",
    phone_paired_to: "Vinculado con: {org}",
    btn_phone_autoconnect: "Conexión automática al PC abierto",
    btn_connect: "Vincular",
    phone_pair_scan_qr_hint: "O apunta la cámara directamente al QR de enlace mostrado en la pantalla del PC.",
    ph_manual_qr_code: "MASEER-ORG1-STU1",
    phone_pair_invalid: "Ingrese un código válido de 6 dígitos",
    toast_phone_paired: "¡Móvil vinculado al PC con éxito!",
    toast_no_active_pair: "No hay sesión activa en el PC. Abre Escáner QR > Puente Móvil en el PC primero.",
    lbl_direct_scan_mode: "Modo directo (sin PC)",
    lbl_saving_action: "Procesando...",
    menu_timetable: "Horario semanal",
    menu_events: "Cursos y Viajes",
    menu_admin_team: "Equipo y Auditoría",
    sec_timetable: "Horario semanal y Aulas",
    sec_events: "Cursos y Viajes",
    sec_admin_team: "Equipo y Auditoría",
    stat_expired_sessions: "Suscripciones vencidas",
    dash_today_sessions_title: "Clases de hoy",
    btn_view_timetable: "Ver horario completo",
    empty_today_sessions: "No hay clases hoy",
    th_monthly_sessions: "Clases/mes",
    lbl_class_monthly_sessions: "Clases mensuales por defecto",
    th_sessions_remaining: "Clases restantes",
    btn_new_month: "Nuevo mes",
    modal_new_month_title: "Iniciar nuevo mes (acumulado)",
    new_month_carry_note: "Las clases del mes se suman AL SALDO actual sin borrar ninguna clase no usada.",
    lbl_new_month_label: "Mes",
    lbl_new_month_scope: "Alcance",
    btn_confirm_new_month: "Iniciar y acumular",
    toast_new_month_done: "Nuevo mes ({month}) iniciado ({count} registros)",
    toast_sessions_renewed: "Clases renovadas y acumuladas",
    session_expired_alert: "Suscripción vencida — renovar ({count})",
    session_left_label: "{count} clases restantes",
    btn_renew_short: "+ Renovar",
    scan_dup_blocked_title: "¡Asistencia ya registrada hoy!",
    scan_dup_blocked_desc: "El alumno ({name}) ya está registrado en: {classes}. Sin duplicados.",
    scan_confirm_multi_title: "El alumno ({name}) ya asistió hoy a: {classes}",
    scan_confirm_multi_desc: "¿Registrar en una segunda materia o fue un error?",
    btn_mark_second_class: "Registrar en: {className}",
    btn_cancel_accidental: "Cancelar (error)",
    tip_grades: "Notas y Observaciones",
    grades_modal_for: "Notas y Observaciones: {name}",
    lbl_grade_score: "Nota / Puntaje",
    lbl_grade_title: "Título",
    ph_grade_title: "Ej: Examen Matemáticas 1",
    lbl_grade_teacher: "Profesor",
    lbl_grade_note: "Nota del profesor (visible al padre)",
    ph_grade_note: "Buen desempeño",
    btn_add_grade: "Guardar nota",
    toast_grade_saved: "Nota guardada",
    toast_grade_deleted: "Nota eliminada",
    empty_grades: "Sin notas aún",
    parent_sessions_title: "Clases restantes",
    parent_grades_title: "Notas y observaciones",
    plan_card_title: "Tu plan actual",
    btn_request_upgrade: "Solicitar mejora",
    plan_usage_label: "Uso de capacidad",
    plan_expiry_label: "Plan: {plan} • Vence: {date}",
    plan_current_badge: "Plan actual",
    plan_max_students: "Hasta {max} alumnos",
    modal_upgrade_title: "Solicitar mejora de plan",
    lbl_target_package: "Elegir plan deseado",
    lbl_contact_phone: "Teléfono de contacto",
    btn_send_upgrade_req: "Enviar solicitud",
    toast_upgrade_sent: "Solicitud enviada al desarrollador",
    btn_notify_absents: "Notificar ausentes",
    modal_absent_title: "Notificar padres de ausentes",
    absent_summary_text: "Fecha {date} • Clase: {className} • Ausentes: {count}",
    empty_absents_today: "Sin ausentes hoy 🎉",
    btn_send_absences_telegram: "Enviar resumen por Telegram",
    toast_absences_sent_tg: "Resumen enviado a Telegram ({count})",
    toast_absences_no_tg: "Bot de Telegram no configurado",
    wa_absence_msg: "Hola, le informamos que {name} estuvo ausente el {date} en {className} ({org}).",
    timetable_title: "Horario semanal y Aulas",
    btn_add_schedule: "Añadir clase",
    modal_add_schedule: "Añadir al horario",
    modal_edit_schedule: "Editar horario",
    lbl_day_of_week: "Día",
    lbl_start_time: "Inicio",
    lbl_end_time: "Fin",
    lbl_room_name: "Aula",
    ph_teacher_optional: "Opcional",
    ph_room_example: "Ej: Aula 1",
    toast_schedule_saved: "Horario guardado",
    toast_schedule_deleted: "Horario eliminado",
    empty_day_slots: "Sin clases",
    day_0: "Domingo",
    day_1: "Lunes",
    day_2: "Martes",
    day_3: "Miércoles",
    day_4: "Jueves",
    day_5: "Viernes",
    day_6: "Sábado",
    filter_all: "Todos",
    ev_type_courses: "Cursos",
    ev_type_trips: "Viajes",
    ev_type_trip: "Viaje",
    ev_type_course: "Curso",
    btn_add_event: "Añadir Curso / Viaje",
    modal_add_event: "Nuevo Curso / Viaje",
    modal_edit_event: "Editar Curso / Viaje",
    lbl_event_title: "Título (ej: Viaje parque / Curso Mates)",
    lbl_event_price: "Precio por defecto",
    lbl_event_seats: "Cupos máx",
    btn_back: "Volver",
    btn_open_event: "Gestionar lista",
    empty_events: "Sin cursos ni viajes",
    toast_event_saved: "Evento guardado",
    toast_event_deleted: "Evento eliminado",
    ev_kpi_participants: "Participantes",
    ev_kpi_male_sup: "Monitores (H)",
    ev_kpi_female_sup: "Monitoras (M)",
    ev_kpi_collected: "Total recaudado",
    ev_tab_participants: "Participantes",
    ev_tab_supervisors: "Monitores/as",
    btn_add_participant: "Registrar alumno",
    modal_add_participant: "Registrar participante",
    lbl_prefill_student: "Rellenar desde alumnos (opcional)",
    opt_manual_entry: "— Manual —",
    ev_th_student: "Alumno",
    ev_th_father: "Nombre del padre",
    ev_th_mother: "Nombre de la madre",
    ev_th_father_phone: "Tel. padre",
    ev_th_price: "Precio",
    ev_th_paid: "Pagado / Resta",
    empty_participants: "Sin participantes",
    toast_participant_saved: "Participante guardado",
    toast_participant_deleted: "Participante eliminado",
    btn_add_supervisor: "Añadir monitor(a)",
    modal_add_supervisor: "Añadir monitor(a)",
    lbl_prefill_staff: "Rellenar desde personal (opcional)",
    ev_th_gender: "Tipo",
    gender_male_sup: "Monitor (H)",
    gender_female_sup: "Monitora (M)",
    ev_th_role_title: "Función",
    ph_sup_role: "Ej: Responsable autobús",
    empty_supervisors: "Sin monitores",
    toast_supervisor_saved: "Monitor guardado",
    toast_supervisor_deleted: "Monitor eliminado",
    btn_custom_print: "Imprimir personalizado",
    btn_export_event_excel: "Exportar Excel",
    modal_print_config_title: "Personalizar columnas",
    print_config_desc: "Selecciona las columnas a mostrar:",
    pcol_signature: "Firma / Asistencia",
    pcol_include_supervisors: "Incluir tabla de monitores",
    btn_print_now: "Imprimir ahora",
    tab_team_users: "Cuentas y Roles",
    tab_audit_logs: "Auditoría",
    team_users_title: "Cuentas del equipo",
    btn_add_user: "Añadir cuenta",
    modal_add_user: "Nueva cuenta",
    modal_edit_user: "Editar cuenta",
    th_user_role: "Rol",
    th_user_status: "Estado",
    role_admin: "Admin",
    role_secretary: "Secretaría",
    role_teacher: "Profesor",
    lbl_assigned_classes: "Clases asignadas",
    lbl_user_active: "Cuenta activa",
    ph_user_pwd: "Vacío para mantener",
    user_active_badge: "Activa",
    user_inactive_badge: "Inactiva",
    empty_users: "Sin cuentas aún",
    toast_user_saved: "Cuenta guardada",
    toast_user_deleted: "Cuenta eliminada",
    ph_search_audit: "Buscar en auditoría...",
    btn_refresh: "Actualizar",
    th_actor: "Usuario",
    th_action_type: "Acción",
    th_details: "Detalles",
    empty_audit_logs: "Sin actividades",
    feat_qr_attendance: "Asistencia QR",
    feat_parent_portal: "Portal de padres",
    feat_automatic_debt_reminders: "Recordatorios auto",
    feat_monthly_pdf_reports: "Informes PDF mensuales",
    feat_scheduled_backup: "Copia programada",
    feat_multi_branch: "Multisede",
    pub_reg_subtitle: "Completa los datos para enviar tu solicitud de inscripción",
    btn_submit_reg: "Enviar solicitud",
    pub_reg_success_msg: "¡Solicitud enviada! La administración te contactará pronto.",
    chart_income_vs_expense: "Ingresos vs Gastos (últimos 6 meses)",
    chart_top_classes: "Clases con mayores ingresos",
    btn_quick_renewals: "Renovaciones rápidas",
    btn_reg_requests: "Solicitudes",
    btn_copy_reg_link: "Enlace registro",
    btn_import_excel: "Importar Excel",
    btn_calc_payroll: "Nómina mensual",
    ph_license_code: "MASEER-PRO-30D-XXXX",
    btn_redeem_code: "Activar código",
    toast_code_redeemed: "¡Código activado! Plan: {plan} hasta {date}",
    toast_reg_link_copied: "¡Enlace de registro copiado!",
    btn_print_certs: "Imprimir certificados",
    lbl_staff_pay_mode: "Modo de pago",
    pay_mode_fixed: "Salario mensual fijo",
    pay_mode_percent: "Porcentaje de ingresos (%)",
    pay_mode_session: "Por clase",
    lbl_pay_rate: "Tasa (%) o pago por clase",
    modal_quick_renewals_title: "Renovaciones y cobros rápidos",
    quick_renewals_desc: "Alumnos con 0 o 1 clase restante — cobrar y renovar en un clic:",
    empty_quick_renewals: "Sin suscripciones vencidas 🎉",
    btn_pay_and_renew: "Cobrar y renovar",
    toast_quick_renew_done: "Pago y renovación completados",
    modal_registrations_title: "Solicitudes en línea",
    empty_registrations: "Sin solicitudes pendientes",
    btn_approve_reg: "Aprobar y crear QR",
    toast_reg_approved: "Alumno aprobado con tarjeta QR",
    modal_bulk_import_title: "Importar alumnos desde Excel",
    bulk_import_desc: "Descarga la plantilla, complétala y súbela para crear los QR.",
    btn_download_template: "Descargar plantilla",
    btn_choose_excel: "Elegir archivo Excel",
    btn_confirm_import: "Confirmar importación",
    toast_bulk_imported: "{count} alumnos importados ({skipped} omitidos)",
    modal_cert_title: "Generador de certificados",
    lbl_cert_heading: "Título del certificado",
    lbl_cert_subtitle: "Curso / Evento",
    lbl_cert_director: "Director / Profesor",
    lbl_cert_theme: "Diseño",
    cert_theme_gold: "Oro Real",
    cert_theme_royal: "Azul Académico",
    cert_theme_emerald: "Esmeralda",
    cert_body_template: "{org} certifica que el alumno completó con éxito: {subtitle}",
    wa_receipt_msg: "Hola, pago recibido de {amount} el {date} para {name} ({org}). Recibo #{id}.",
    payroll_title: "Nómina docente — {month}",
    btn_pay_salary: "Pagar (Gasto)",
    toast_salary_paid: "Pago registrado como gasto",
    btn_download_update: "Descargar actualización",
    lbl_receipt_format: "Formato de recibo",
    lbl_timezone_offset: "Zona horaria",
    lbl_org_tg_title: "Bot Telegram del centro (opcional)",
    lbl_org_tg_desc: "Recibe solo los resúmenes de ausencias de tu centro.",
    lbl_trans_class: "Clase (opcional para comisión exacta del profesor)",
    lbl_trans_category: "Categoría de gasto",
    lbl_parent_phone4: "Últimos 4 dígitos del teléfono del padre (tarjetas antiguas):",
    ph_cmd_search: "Buscar alumno, clase o sección... (Esc)",
    modal_backup_pass_title: "Cifrar copia (AES-256)",
    backup_pass_desc: "Introduce una contraseña segura para cifrar/descifrar localmente (AES-256-GCM).",
    mob_home: "Inicio",
    mob_students: "Alumnos",
    mob_attendance: "Asistencia",
    mob_more: "Más",
    toast_offline_queued: "Sin conexión — escaneo en cola para sincronización automática.",
    toast_offline_synced: "¡{count} asistencias sincronizadas!",
    toast_sync_updated: "Datos sincronizados desde otro dispositivo.",
    confirm_delete_generic: "¿Confirmar eliminación? Acción irreversible.",
    toast_extra_settings_saved: "Ajustes guardados con éxito",
    tg_connected_badge: "Conectado",
    tg_disconnected_badge: "No conectado",
    update_available_msg: "¡Nueva versión ({ver}) de Maseer disponible!"
  }
};

let currentLang = localStorage.getItem(LANG_KEY) || 'ar';
let currentTheme = localStorage.getItem(THEME_KEY) || 'light';
let currentQRTheme = localStorage.getItem(QR_THEME_KEY) || 'royal';
let currentSectionId = 'dashboard';
let currentSyncState = 'synced';
let isAppBooted = false;

// Central translation helper with variable interpolation
function t(key, vars = {}) {
  const dict = I18N_DICTIONARY[currentLang] || I18N_DICTIONARY.ar;
  let str = (dict[key] !== undefined) ? dict[key] : (I18N_DICTIONARY.ar[key] !== undefined ? I18N_DICTIONARY.ar[key] : key);
  for (const [k, v] of Object.entries(vars)) {
    str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), v);
  }
  return str;
}

function getLocaleCode() {
  const map = { ar: 'ar-DZ', fr: 'fr-FR', en: 'en-GB', es: 'es-ES' };
  return map[currentLang] || 'ar-DZ';
}

function formatMoney(amount) {
  const num = Number(amount) || 0;
  const formatted = num.toLocaleString(currentLang === 'ar' ? 'ar-DZ' : 'fr-FR', { maximumFractionDigits: 2 });
  return `${formatted} ${t('currency')}`;
}

function updateHeaderDate() {
  const dateEl = document.getElementById('current-date');
  if (dateEl) {
    dateEl.innerText = new Date().toLocaleDateString(getLocaleCode(), {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });
  }
}

// ================= 1b. Theme Mode & Language Switching =================
function applyThemeMode(mode) {
  currentTheme = mode === 'dark' ? 'dark' : 'light';
  localStorage.setItem(THEME_KEY, currentTheme);
  document.documentElement.setAttribute('data-theme', currentTheme);
  document.querySelectorAll('.theme-icon-indicator').forEach(icon => {
    icon.className = currentTheme === 'dark'
      ? 'fa-solid fa-sun theme-icon-indicator'
      : 'fa-solid fa-moon theme-icon-indicator';
  });
}

function toggleThemeMode() {
  applyThemeMode(currentTheme === 'dark' ? 'light' : 'dark');
}

function toggleLanguageDropdown() {
  const menu = document.getElementById('lang-dropdown-menu');
  if (menu) menu.classList.toggle('show');
}

function selectLanguage(langCode) {
  if (!I18N_DICTIONARY[langCode]) langCode = 'ar';
  currentLang = langCode;
  localStorage.setItem(LANG_KEY, langCode);

  const labels = {
    ar: '🇩🇿 العربية (AR)',
    fr: '🇫🇷 Français (FR)',
    en: '🇬🇧 English (EN)',
    es: '🇪🇸 Español (ES)'
  };
  const currentLabel = document.getElementById('current-lang-label');
  if (currentLabel) currentLabel.innerText = labels[langCode] || labels.ar;

  document.querySelectorAll('.lang-pill[data-lang-btn]').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-lang-btn') === langCode);
  });

  document.documentElement.setAttribute('lang', langCode);
  document.documentElement.setAttribute('dir', langCode === 'ar' ? 'rtl' : 'ltr');
  document.title = t('page_title');

  // Translate all static DOM nodes
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    el.textContent = t(key);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    el.placeholder = t(key);
  });
  document.querySelectorAll('[data-i18n-title]').forEach(el => {
    const key = el.getAttribute('data-i18n-title');
    el.title = t(key);
  });

  updateHeaderDate();
  updateSectionHeaderTitle(currentSectionId);
  showAutoSaveIndicator(currentSyncState);

  const menu = document.getElementById('lang-dropdown-menu');
  if (menu) menu.classList.remove('show');

  // Re-render all dynamic views immediately so 100% of data badges & currencies switch language
  if (isAppBooted) {
    populateClassSelects();
    updateDashboard();
    renderClasses();
    renderStudents();
    renderStaff();
    renderFinance();
    renderDeletedDebts();
    if (currentSectionId === 'attendance') loadAttendance();
    if (activeQRStudentId && document.getElementById('modal-student-qr')?.classList.contains('active')) {
      showStudentQRModal(activeQRStudentId);
    }
    applyRolePermissions();
    renderDashboardTodaySessions();
    renderDashboardAnalyticsCharts();
    renderTimetable();
    renderEvents();
    if (activeEventId) renderEventDetailView();
    renderSettingsPlanCard();
    renderTeamUsers();
    renderAuditLogs();
    renderScannerSessionLog();
  }
}

window.addEventListener('click', (e) => {
  const wrap = document.getElementById('lang-dropdown-wrap');
  if (wrap && !wrap.contains(e.target)) {
    const menu = document.getElementById('lang-dropdown-menu');
    if (menu) menu.classList.remove('show');
  }
});

// ================= 1c. Toast Notifications & Styled Confirm Dialog =================
function showToast(message, type = 'info', duration = 3500) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const icons = {
    success: 'fa-circle-check',
    error: 'fa-circle-xmark',
    warning: 'fa-triangle-exclamation',
    info: 'fa-circle-info'
  };
  const toast = document.createElement('div');
  toast.className = `toast-item toast-${type}`;
  toast.innerHTML = `<i class="fa-solid ${icons[type] || icons.info}"></i><span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-8px)';
    toast.style.transition = '0.25s ease';
    setTimeout(() => toast.remove(), 260);
  }, duration);
}

function askConfirm({ title, message, danger = false }) {
  return new Promise((resolve) => {
    const modal = document.getElementById('modal-confirm');
    const titleEl = document.getElementById('confirm-modal-title');
    const msgEl = document.getElementById('confirm-modal-message');
    const iconWrap = document.getElementById('confirm-modal-icon');
    const okBtn = document.getElementById('confirm-modal-ok');
    const cancelBtn = document.getElementById('confirm-modal-cancel');

    if (!modal || !okBtn || !cancelBtn) {
      resolve(window.confirm(message));
      return;
    }

    titleEl.textContent = title || t('btn_confirm');
    msgEl.textContent = message || '';
    iconWrap.className = danger ? 'confirm-icon-circle danger' : 'confirm-icon-circle';
    iconWrap.innerHTML = danger
      ? '<i class="fa-solid fa-triangle-exclamation"></i>'
      : '<i class="fa-solid fa-circle-question"></i>';
    okBtn.className = danger ? 'btn btn-danger' : 'btn btn-primary';
    okBtn.style.flex = '1';
    okBtn.style.justifyContent = 'center';
    okBtn.textContent = t('btn_confirm');
    cancelBtn.textContent = t('btn_cancel');

    const cleanup = (result) => {
      modal.classList.remove('active');
      okBtn.onclick = null;
      cancelBtn.onclick = null;
      resolve(result);
    };

    okBtn.onclick = () => cleanup(true);
    cancelBtn.onclick = () => cleanup(false);
    modal.classList.add('active');
  });
}

// ================= 1d. Network & Auth Helpers =================
function getDeviceFingerprint() {
  let fp = localStorage.getItem(DEVICE_KEY);
  if (!fp) {
    fp = 'dev-' + (crypto.randomUUID ? crypto.randomUUID() : (Date.now() + '-' + Math.random().toString(16).slice(2)));
    localStorage.setItem(DEVICE_KEY, fp);
  }
  return fp;
}

function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function setAuthToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function apiFetch(path, options = {}) {
  const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
  const token = getAuthToken();
  if (token) headers['Authorization'] = 'Bearer ' + token;

  let res;
  try {
    res = await fetch(API_BASE + path, Object.assign({}, options, { headers, credentials: 'include' }));
  } catch (netErr) {
    throw new Error(t('err_network'));
  }

  if (res.status === 401 && !path.startsWith('/api/auth/login') && !path.startsWith('/api/parent/')) {
    setAuthToken(null);
    isAppBooted = false;
    showLoginScreen(t('err_session_expired'));
    throw new Error('Unauthorized');
  }

  let data;
  try { data = await res.json(); } catch (e) { data = null; }

  if (!res.ok || (data && data.success === false)) {
    const msg = (data && data.error) ? data.error : t('err_server_code', { status: res.status });
    throw new Error(msg);
  }
  return data;
}

function apiGet(path) { return apiFetch(path, { method: 'GET' }); }
function apiPost(path, body) { return apiFetch(path, { method: 'POST', body: JSON.stringify(body || {}) }); }
function apiDelete(path) { return apiFetch(path, { method: 'DELETE' }); }

// ================= Submission Lock Helper (Prevents Duplicate Saves & Lag) =================
const activeLocks = new Set();

async function runLocked(lockKey, btnEl, fn) {
  if (activeLocks.has(lockKey)) return;
  activeLocks.add(lockKey);

  let origHtml = null;
  if (btnEl) {
    origHtml = btnEl.innerHTML;
    btnEl.disabled = true;
    btnEl.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> <span>${escapeHtml(t('lbl_saving_action'))}</span>`;
  }

  try {
    return await fn();
  } finally {
    activeLocks.delete(lockKey);
    if (btnEl) {
      btnEl.disabled = false;
      if (origHtml !== null) btnEl.innerHTML = origHtml;
    }
  }
}

const SAVED_USER_KEY = 'maseer_saved_username';
const LAST_ORG_BRAND_KEY = 'maseer_last_org_brand';

function toggleLoginPasswordVisibility() {
  const input = document.getElementById('login-password');
  const icon = document.getElementById('login-eye-icon');
  if (!input || !icon) return;
  const isPwd = input.type === 'password';
  input.type = isPwd ? 'text' : 'password';
  icon.className = isPwd ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye';
}

function renderLoginBrandPreview() {
  const avatar = document.getElementById('login-org-avatar');
  const badge = document.getElementById('login-welcome-org-name');
  const userInput = document.getElementById('login-username');
  const remCheck = document.getElementById('login-remember-user');

  const savedUser = localStorage.getItem(SAVED_USER_KEY);
  if (savedUser && userInput && !userInput.value) {
    userInput.value = savedUser;
    if (remCheck) remCheck.checked = true;
  }

  let brand = null;
  try { brand = JSON.parse(localStorage.getItem(LAST_ORG_BRAND_KEY) || 'null'); } catch (e) {}

  if (avatar) {
    if (brand && brand.logo) {
      avatar.innerHTML = `<img src="${escapeHtml(brand.logo)}" alt="Logo">`;
    } else {
      avatar.innerHTML = '<i class="fa-solid fa-graduation-cap"></i>';
    }
  }
  if (badge) {
    if (brand && brand.name) {
      badge.innerText = t('login_welcome_back', { org: brand.name });
      badge.style.display = 'inline-block';
    } else {
      badge.style.display = 'none';
    }
  }
}

function cacheOrgBrandForLogin() {
  try {
    localStorage.setItem(LAST_ORG_BRAND_KEY, JSON.stringify({
      name: db.orgName || '',
      logo: db.orgLogo || ''
    }));
  } catch (e) {}
}

function showLoginScreen(errorMsg) {
  const loginScreen = document.getElementById('login-screen');
  const sidebar = document.querySelector('.sidebar');
  const mainWrapper = document.querySelector('.main-wrapper');
  const mobileToggle = document.querySelector('.mobile-toggle');
  if (loginScreen) loginScreen.style.display = 'flex';
  if (sidebar) sidebar.style.display = 'none';
  if (mainWrapper) mainWrapper.style.display = 'none';
  if (mobileToggle) mobileToggle.style.display = 'none';
  const mobNav = document.getElementById('mobile-bottom-nav');
  if (mobNav) mobNav.style.display = 'none';
  renderLoginBrandPreview();
  const errEl = document.getElementById('login-error');
  if (errEl) {
    if (errorMsg) { errEl.innerText = errorMsg; errEl.style.display = 'block'; }
    else { errEl.style.display = 'none'; }
  }
}

function showAppScreen() {
  const loginScreen = document.getElementById('login-screen');
  const sidebar = document.querySelector('.sidebar');
  const mainWrapper = document.querySelector('.main-wrapper');
  const mobileToggle = document.querySelector('.mobile-toggle');
  if (loginScreen) loginScreen.style.display = 'none';
  if (sidebar) sidebar.style.display = '';
  if (mainWrapper) mainWrapper.style.display = '';
  if (mobileToggle) mobileToggle.style.display = '';
  const mobNav = document.getElementById('mobile-bottom-nav');
  if (mobNav) mobNav.style.display = '';
}

async function handleLoginSubmit(e) {
  e.preventDefault();
  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;
  const btn = document.getElementById('login-submit-btn');
  const errEl = document.getElementById('login-error');
  if (errEl) errEl.style.display = 'none';
  if (!username || !password) return;

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> <span>${escapeHtml(t('btn_logging_in'))}</span>`;
  }
  try {
    const data = await apiPost('/api/auth/login', {
      username,
      password,
      deviceFingerprint: getDeviceFingerprint(),
      deviceName: navigator.userAgent.slice(0, 80)
    });
    setAuthToken(data.token);
    const remCheck = document.getElementById('login-remember-user');
    if (remCheck && remCheck.checked) localStorage.setItem(SAVED_USER_KEY, username);
    else localStorage.removeItem(SAVED_USER_KEY);
    await bootApp();
  } catch (err) {
    if (errEl) {
      errEl.innerText = err.message || t('err_login_failed');
      errEl.style.display = 'block';
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = `<i class="fa-solid fa-right-to-bracket"></i> <span data-i18n="btn_login">${escapeHtml(t('btn_login'))}</span>`;
    }
  }
}

async function handleLogout() {
  try { await apiPost('/api/auth/logout', {}); } catch (e) {}
  setAuthToken(null);
  isAppBooted = false;
  activeEventId = null;
  db.students = [];
  db.classes = [];
  db.staff = [];
  db.transactions = [];
  db.deletedDebts = [];
  db.grades = [];
  db.events = [];
  db.eventParticipants = [];
  db.eventSupervisors = [];
  db.schedules = [];
  db.users = [];
  db.auditLogs = [];
  db.attendance = {};
  db.broadcast = null;
  qrSessionLogs = [];
  if (typeof stopSyncPoller === 'function') stopSyncPoller();
  if (typeof stopPCPairPolling === 'function') stopPCPairPolling();
  if (pcPairCode) {
    try { apiPost('/api/scanner/pair/close', { code: pcPairCode }).catch(() => {}); } catch (e) {}
    pcPairCode = null;
  }
  phonePairCode = '';
  const banner = document.getElementById('global-broadcast-banner');
  if (banner) banner.style.display = 'none';
  showLoginScreen();
}

// ================= 2. Database & In-Memory Cache State =================
let db = {
  orgId: null,
  orgUsername: '',
  orgName: '',
  orgLogo: '',
  orgStatus: 'active',
  subscriptionEnd: '',
  packageId: '',
  plan: '',
  packages: [],
  studentsCount: 0,
  currentUser: { role: 'admin', name: '', userId: null, assignedClassIds: [] },
  features: {
    qr_attendance: true,
    parent_portal: true,
    automatic_debt_reminders: false,
    monthly_pdf_reports: false,
    scheduled_backup: false,
    multi_branch: false
  },
  settings: {
    debtThreshold: 5000,
    receiptTerms: '',
    adminWhatsapp: '213555000000'
  },
  classes: [],
  students: [],
  staff: [],
  attendance: {},
  transactions: [],
  deletedDebts: [],
  grades: [],
  events: [],
  eventParticipants: [],
  eventSupervisors: [],
  schedules: [],
  users: [],
  auditLogs: []
};

let studentsMap = new Map();
let classesMap = new Map();
let paidByStudent = new Map();
let attendanceStatsByStudent = new Map();

function getRole() {
  return (db.currentUser && db.currentUser.role) || 'admin';
}

function applyRolePermissions() {
  const role = getRole();
  const isAdmin = role === 'admin';
  const isSecretary = role === 'secretary';
  const isTeacher = role === 'teacher';

  const roleBadge = document.getElementById('sidebar-user-role-badge');
  if (roleBadge) {
    const roleLabelKey = isAdmin ? 'role_admin' : (isSecretary ? 'role_secretary' : 'role_teacher');
    const nm = (db.currentUser && db.currentUser.name) ? `${db.currentUser.name} • ` : '';
    roleBadge.innerText = nm + t(roleLabelKey);
    roleBadge.style.display = 'inline-block';
  }

  const toggleEl = (id, show) => {
    const el = document.getElementById(id);
    if (el) el.style.display = show ? '' : 'none';
  };

  toggleEl('nav-staff', isAdmin || isSecretary);
  toggleEl('nav-finance', isAdmin || isSecretary);
  toggleEl('nav-deleted-debts', isAdmin || isSecretary);
  toggleEl('nav-events', isAdmin || isSecretary);
  toggleEl('nav-admin-team', isAdmin);
  toggleEl('nav-reports', isAdmin);
  toggleEl('btn-add-student', isAdmin || isSecretary);
  toggleEl('btn-add-class', isAdmin);
  toggleEl('btn-add-staff', isAdmin);
  toggleEl('btn-start-new-month', isAdmin || isSecretary);
  toggleEl('btn-add-schedule', isAdmin);
  toggleEl('fin-sum-expense', isAdmin);
  toggleEl('fin-sum-net', isAdmin);
  const expOpt = document.querySelector('#trans-type option[value="expense"]');
  if (expOpt) expOpt.style.display = isAdmin ? '' : 'none';

  // Hide profit/expenses/income KPI cards for non-admins
  ['dash-income', 'dash-expenses', 'dash-net'].forEach(id => {
    const card = document.getElementById(id)?.closest('.stat-card');
    if (card) card.style.display = isAdmin ? '' : 'none';
  });
  const colCard = document.querySelector('.collection-overview-card');
  if (colCard) colCard.style.display = isAdmin ? '' : 'none';
  const anCard = document.getElementById('dash-analytics-card');
  if (anCard) anCard.style.display = isAdmin ? '' : 'none';
  const payrollBtn = document.getElementById('btn-calc-payroll');
  if (payrollBtn) payrollBtn.style.display = isAdmin ? '' : 'none';
  const payrollMonth = document.getElementById('payroll-month');
  if (payrollMonth) payrollMonth.style.display = isAdmin ? '' : 'none';
  const regBtn = document.getElementById('btn-reg-requests');
  if (regBtn) regBtn.style.display = (isAdmin || isSecretary) ? '' : 'none';
  const impBtn = document.getElementById('btn-bulk-import');
  if (impBtn) impBtn.style.display = (isAdmin || isSecretary) ? '' : 'none';
  const quickRenBtn = document.getElementById('btn-quick-renewals');
  if (quickRenBtn) quickRenBtn.style.display = (isAdmin || isSecretary) ? '' : 'none';

  // Hide teacher delete/add buttons in classes if teacher
  if (isTeacher && (currentSectionId === 'finance' || currentSectionId === 'staff' || currentSectionId === 'reports' || currentSectionId === 'admin-team' || currentSectionId === 'events' || currentSectionId === 'deleted-debts')) {
    switchSection('dashboard');
  }
}

async function loadAllData() {
  const me = await apiGet('/api/me');
  const org = me.organization;
  db.orgId = org.id;
  db.orgUsername = org.username || '';
  db.orgName = org.name;
  db.orgLogo = org.logo_url || '';
  db.orgStatus = org.status || 'active';
  db.subscriptionEnd = org.subscription_end || '';
  db.packageId = org.package ? org.package.id : '';
  db.plan = org.package ? (org.package.name_ar || org.package.id) : '';
  db.packages = org.packages || [];
  db.studentsCount = org.students_count || 0;
  db.pendingRegCount = me.pending_registrations_count || 0;
  db.broadcast = me.broadcast || null;
  db.currentUser = me.currentUser || { role: 'admin', name: org.admin_name || org.name, userId: null, assignedClassIds: [] };
  renderGlobalBroadcast(db.broadcast);
  updatePendingRegBadge();
  db.features = Object.assign({}, db.features, org.features || {});
  db.settings.debtThreshold = org.debt_threshold ?? 5000;
  db.settings.receiptTerms = org.receipt_terms ?? '';
  db.settings.receiptFormat = org.receipt_format || 'a4';
  db.settings.timezoneOffset = org.timezone_offset ?? 60;
  db.settings.hasOrgTelegram = !!org.has_org_telegram;
  db.settings.orgTelegramChatId = org.org_telegram_chat_id || '';
  db.settings.orgTelegramTokenHint = org.org_telegram_token_hint || '';
  db.dataVersion = Number(me.dataVersion) || 1;
  db.latestReleases = me.latestReleases || {};
  cacheOrgBrandForLogin();
  if (typeof checkAppUpdateBanner === 'function') checkAppUpdateBanner(db.latestReleases);

  const role = getRole();
  const safeGet = async (path) => {
    try { return await apiGet(path); } catch (e) { return {}; }
  };

  const [classesRes, studentsRes, attendanceRes, schedulesRes, gradesRes, staffRes, financeRes, debtsRes, eventsRes, usersRes, auditRes] = await Promise.all([
    apiGet('/api/classes'),
    apiGet('/api/students'),
    apiGet('/api/attendance'),
    safeGet('/api/schedules'),
    safeGet('/api/grades'),
    (role === 'admin' || role === 'secretary') ? safeGet('/api/staff') : Promise.resolve({ staff: [] }),
    (role === 'admin' || role === 'secretary') ? safeGet('/api/finance') : Promise.resolve({ transactions: [] }),
    (role === 'admin' || role === 'secretary') ? safeGet('/api/deleted-debts') : Promise.resolve({ debts: [] }),
    (role === 'admin' || role === 'secretary') ? safeGet('/api/events') : Promise.resolve({ events: [], participants: [], supervisors: [] }),
    role === 'admin' ? safeGet('/api/users') : Promise.resolve({ users: [] }),
    role === 'admin' ? safeGet('/api/audit-logs') : Promise.resolve({ logs: [] })
  ]);

  db.classes = (classesRes.classes || []).map(c => ({
    id: Number(c.id),
    name: c.name,
    price: Number(c.price) || 0,
    monthlySessions: Number(c.monthly_sessions) || 4
  }));
  db.students = (studentsRes.students || []).map(s => ({
    id: Number(s.id),
    name: s.name,
    classIds: (s.classIds || []).map(Number),
    classSessions: s.classSessions || {},
    parent: s.parent || '',
    phone: s.phone || '',
    isPhoneNA: !!s.isPhoneNA,
    isFeeNA: !!s.isFeeNA,
    manualFee: (s.manualFee !== null && s.manualFee !== undefined) ? Number(s.manualFee) : null,
    qrCode: s.qr_code || `MASEER-ORG${org.id}-STU${s.id}`,
    createdAt: s.created_at
  }));
  db.staff = (staffRes.staff || []).map(st => ({
    id: Number(st.id),
    name: st.name,
    role: st.role || '',
    phone: st.phone || '',
    isPhoneNA: !!st.isPhoneNA,
    salary: Number(st.salary) || 0,
    isSalaryNA: !!st.isSalaryNA,
    payMode: st.payMode || 'fixed',
    payRate: Number(st.payRate) || 0,
    assignedClassId: st.assignedClassId ? Number(st.assignedClassId) : null
  }));
  db.transactions = (financeRes.transactions || []).map(t => ({
    id: Number(t.id),
    date: t.date,
    type: t.type,
    studentId: t.student_id ? Number(t.student_id) : null,
    amount: Number(t.amount) || 0,
    notes: t.notes || ''
  }));
  db.deletedDebts = (debtsRes.debts || []).map(d => ({
    id: Number(d.id),
    name: d.name,
    classNames: d.class_names || '',
    parent: d.parent || '',
    phone: d.phone || '',
    fee: d.fee !== null && d.fee !== undefined ? Number(d.fee) : null,
    paid: Number(d.paid) || 0,
    debt: Number(d.debt) || 0,
    deletedAt: d.deleted_at || ''
  }));

  db.attendance = {};
  for (const r of (attendanceRes.records || [])) {
    if (!db.attendance[r.date]) db.attendance[r.date] = {};
    if (!db.attendance[r.date][r.class_id]) db.attendance[r.date][r.class_id] = {};
    db.attendance[r.date][r.class_id][r.student_id] = r.status;
  }

  db.grades = gradesRes.grades || [];
  db.schedules = schedulesRes.schedules || [];
  db.events = eventsRes.events || [];
  db.eventParticipants = eventsRes.participants || [];
  db.eventSupervisors = eventsRes.supervisors || [];
  db.users = usersRes.users || [];
  db.auditLogs = auditRes.logs || [];
}

function rebuildCaches() {
  studentsMap = new Map(db.students.map(s => [s.id, s]));
  classesMap = new Map(db.classes.map(c => [c.id, c]));

  paidByStudent = new Map();
  for (const tItem of db.transactions) {
    if (tItem.type === 'income' && tItem.studentId) {
      paidByStudent.set(tItem.studentId, (paidByStudent.get(tItem.studentId) || 0) + tItem.amount);
    }
  }

  attendanceStatsByStudent = new Map();
  const sortedDates = Object.keys(db.attendance).sort();
  for (const date of sortedDates) {
    const classesOnDate = db.attendance[date];
    for (const classId in classesOnDate) {
      const records = classesOnDate[classId];
      for (const sid in records) {
        const status = records[sid];
        if (!attendanceStatsByStudent.has(String(sid))) {
          attendanceStatsByStudent.set(String(sid), { present: 0, absent: 0, late: 0, history: [] });
        }
        const stat = attendanceStatsByStudent.get(String(sid));
        if (status === 'present') stat.present++;
        else if (status === 'absent') stat.absent++;
        else if (status === 'late') stat.late++;
        stat.history.push({ date, status, classId: Number(classId) });
      }
    }
  }
}

let autoSaveTimer = null;
function showAutoSaveIndicator(status) {
  currentSyncState = status || 'synced';
  const el = document.getElementById('autosave-indicator');
  if (!el) return;
  if (status === 'saving') {
    el.className = 'auto-save-indicator saving';
    el.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> <span>${escapeHtml(t('status_saving'))}</span>`;
  } else if (status === 'saved') {
    el.className = 'auto-save-indicator saved';
    el.innerHTML = `<i class="fa-solid fa-check"></i> <span>${escapeHtml(t('status_saved'))}</span>`;
    setTimeout(() => {
      if (currentSyncState === 'saved') showAutoSaveIndicator('synced');
    }, 2400);
  } else {
    el.className = 'auto-save-indicator';
    el.innerHTML = `<i class="fa-solid fa-cloud"></i> <span>${escapeHtml(t('status_synced'))}</span>`;
  }
}

function saveDB() {
  rebuildCaches();
  updateDashboard();
  showAutoSaveIndicator('saved');
}

function escapeHtml(text) {
  if (text === null || text === undefined) return '';
  return String(text).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m]));
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('active');
}

window.addEventListener('click', (e) => {
  if (e.target.classList && e.target.classList.contains('modal') && e.target.id !== 'modal-welcome' && e.target.id !== 'modal-confirm') {
    if (e.target.id === 'modal-qr-scanner') {
      closeQRScannerModal();
    } else if (e.target.id === 'modal-parent-portal') {
      closeParentPortalModal();
    } else {
      e.target.classList.remove('active');
    }
  }
  // Auto-close mobile sidebar when tapping outside it
  if (window.innerWidth <= 900) {
    const sb = document.querySelector('.sidebar');
    if (sb && sb.classList.contains('open') && !e.target.closest('.sidebar') && !e.target.closest('.mobile-toggle')) {
      sb.classList.remove('open');
    }
  }
});

// ================= 3. Initial App Boot & Navigation =================
async function bootApp() {
  try {
    await loadAllData();
  } catch (err) {
    showLoginScreen(err.message || t('err_load_org'));
    return;
  }

  isAppBooted = true;
  showAppScreen();
  rebuildCaches();
  applyOrgName();
  setQRCardTheme(currentQRTheme, false);

  const setDebt = document.getElementById('setting-debt-threshold');
  if (setDebt) setDebt.value = db.settings.debtThreshold;
  const setTerms = document.getElementById('setting-receipt-terms');
  if (setTerms) setTerms.value = db.settings.receiptTerms;
  if (typeof syncExtraSettingsUI === 'function') syncExtraSettingsUI();

  populateClassSelects();
  applyRolePermissions();
  renderSettingsPlanCard();
  updateDashboard();
  renderDashboardTodaySessions();
  renderClasses();
  renderStudents();
  renderStaff();
  renderFinance();
  renderDeletedDebts();
  renderTimetable();
  renderEvents();
  renderTeamUsers();
  renderAuditLogs();
  if (typeof startSyncPoller === 'function') startSyncPoller();
  if (typeof updateOfflineQueueBadge === 'function') updateOfflineQueueBadge();
  if (typeof flushOfflineScanQueue === 'function') flushOfflineScanQueue();
}

document.addEventListener('DOMContentLoaded', async () => {
  applyThemeMode(currentTheme);
  selectLanguage(currentLang);
  setQRCardTheme(currentQRTheme, false);

  const attDate = document.getElementById('attendance-date');
  if (attDate) attDate.valueAsDate = new Date();

  const loginForm = document.getElementById('form-login');
  if (loginForm) loginForm.addEventListener('submit', handleLoginSubmit);

  const pwdInput = document.getElementById('login-password');
  if (pwdInput) {
    const checkCaps = (ev) => {
      const warn = document.getElementById('login-capslock-warn');
      if (!warn || !ev.getModifierState) return;
      warn.style.display = ev.getModifierState('CapsLock') ? 'flex' : 'none';
    };
    pwdInput.addEventListener('keydown', checkCaps);
    pwdInput.addEventListener('keyup', checkCaps);
  }

  const urlParams = new URLSearchParams(window.location.search);
  const presetRegisterOrg = (urlParams.get('register') || '').trim();
  if (presetRegisterOrg) {
    openPublicRegistrationPage(presetRegisterOrg);
    return;
  }

  // Auto-launch Wireless Phone Barcode Scanner if opened via PC Pairing QR (?scanner_pair=XXXXXX)
  const presetPairCode = (urlParams.get('scanner_pair') || '').trim();

  if (getAuthToken()) {
    showLoginScreen();
    await bootApp();
  } else {
    showLoginScreen();
  }

  if (presetPairCode) {
    openPhoneScannerMode(!isAppBooted, presetPairCode);
  }
});

function updateSectionHeaderTitle(id) {
  const keyMap = {
    dashboard: 'sec_dashboard',
    classes: 'sec_classes',
    students: 'sec_students',
    staff: 'sec_staff',
    attendance: 'sec_attendance',
    timetable: 'sec_timetable',
    events: 'sec_events',
    finance: 'sec_finance',
    'deleted-debts': 'sec_deleted_debts',
    'admin-team': 'sec_admin_team',
    reports: 'sec_reports'
  };
  const secTitle = document.getElementById('current-section-title');
  if (secTitle) secTitle.innerText = t(keyMap[id] || 'sec_dashboard');
}

function switchSection(id) {
  currentSectionId = id;
  document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.sidebar-menu a').forEach(a => a.classList.remove('active'));

  const target = document.getElementById(id);
  if (target) target.classList.add('active');
  const nav = document.getElementById('nav-' + id);
  if (nav) nav.classList.add('active');
  document.querySelectorAll('.mob-nav-btn[data-mob-sec]').forEach(b => b.classList.toggle('active', b.getAttribute('data-mob-sec') === id));

  updateSectionHeaderTitle(id);
  if (id === 'attendance') loadAttendance();
  if (id === 'timetable') renderTimetable();
  if (id === 'events') renderEvents();
  if (id === 'reports') { renderSettingsPlanCard(); refreshPlanFromServer(); }
  if (id === 'admin-team') { renderTeamUsers(); renderAuditLogs(); }

  if (window.innerWidth <= 900) {
    const sb = document.querySelector('.sidebar');
    if (sb) sb.classList.remove('open');
  }
}

async function saveInitialOrgName(e) {
  e.preventDefault();
  const val = document.getElementById('welcome-org-name').value.trim();
  if (!val) return;
  try {
    await apiPost('/api/settings', { name: val });
    db.orgName = val;
    saveDB();
    applyOrgName();
    closeModal('modal-welcome');
    showToast(t('toast_org_updated'), 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function updateOrgName() {
  const val = document.getElementById('setting-org-name').value.trim();
  if (!val) return;
  const btn = document.getElementById('btn-save-org-name');
  await runLocked('org-name', btn, async () => {
    try {
      await apiPost('/api/settings', { name: val });
      db.orgName = val;
      cacheOrgBrandForLogin();
      saveDB();
      applyOrgName();
      showToast(t('toast_org_updated'), 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

function applyOrgName() {
  const name = db.orgName || 'Maseer Academy';
  const sidebar = document.getElementById('org-display-sidebar');
  if (sidebar) sidebar.innerText = name;
  const setOrg = document.getElementById('setting-org-name');
  if (setOrg) setOrg.value = name;
  const receiptTitle = document.getElementById('receipt-org-title');
  if (receiptTitle) receiptTitle.innerText = name;

  // Apply Institution Logo across Sidebar, Settings, Receipt, QR Preview & Login cache
  const hasLogo = !!db.orgLogo;
  const sbWrap = document.getElementById('sidebar-org-logo-wrap');
  const sbImg = document.getElementById('sidebar-org-logo');
  if (sbWrap && sbImg) {
    if (hasLogo) { sbImg.src = db.orgLogo; sbWrap.style.display = 'block'; }
    else { sbWrap.style.display = 'none'; }
  }

  const prevBox = document.getElementById('setting-org-logo-preview');
  const rmBtn = document.getElementById('btn-remove-org-logo');
  if (prevBox) {
    prevBox.innerHTML = hasLogo
      ? `<img src="${escapeHtml(db.orgLogo)}" alt="Logo">`
      : '<i class="fa-solid fa-school"></i>';
  }
  if (rmBtn) rmBtn.style.display = hasLogo ? 'inline-flex' : 'none';

  const recLogo = document.getElementById('receipt-org-logo');
  if (recLogo) {
    if (hasLogo) { recLogo.src = db.orgLogo; recLogo.style.display = 'block'; }
    else { recLogo.style.display = 'none'; }
  }

  const qrSlot = document.getElementById('qr-card-logo-slot');
  if (qrSlot) {
    qrSlot.innerHTML = hasLogo
      ? `<img src="${escapeHtml(db.orgLogo)}" alt="Logo">`
      : '<i class="fa-solid fa-graduation-cap"></i>';
  }
}

function compressImageToDataURL(file, maxSize = 256) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/webp', 0.85);
        resolve(dataUrl.length <= 280000 ? dataUrl : canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function handleOrgLogoUpload(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  try {
    const dataUrl = await compressImageToDataURL(file, 256);
    if (dataUrl.length > 295000) {
      showToast(t('err_logo_too_large'), 'error');
      return;
    }
    await runLocked('org-logo', null, async () => {
      showAutoSaveIndicator('saving');
      await apiPost('/api/settings', { logoUrl: dataUrl });
      db.orgLogo = dataUrl;
      cacheOrgBrandForLogin();
      applyOrgName();
      showAutoSaveIndicator('saved');
      showToast(t('toast_logo_saved'), 'success');
    });
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    event.target.value = '';
  }
}

async function removeOrgLogo() {
  const btn = document.getElementById('btn-remove-org-logo');
  await runLocked('org-logo-rm', btn, async () => {
    try {
      await apiPost('/api/settings', { logoUrl: '' });
      db.orgLogo = '';
      cacheOrgBrandForLogin();
      applyOrgName();
      showToast(t('toast_logo_removed'), 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

async function saveDebtThreshold() {
  const v = parseFloat(document.getElementById('setting-debt-threshold').value) || 0;
  const btn = document.getElementById('btn-save-debt-threshold');
  await runLocked('debt-threshold', btn, async () => {
    try {
      await apiPost('/api/settings', { debtThreshold: v });
      db.settings.debtThreshold = v;
      saveDB();
      renderStudents();
      showToast(t('toast_threshold_saved'), 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

async function saveReceiptTerms() {
  const v = document.getElementById('setting-receipt-terms').value;
  const btn = document.getElementById('btn-save-terms');
  await runLocked('receipt-terms', btn, async () => {
    try {
      await apiPost('/api/settings', { receiptTerms: v });
      db.settings.receiptTerms = v;
      saveDB();
      showToast(t('toast_terms_saved'), 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

function printCurrentSection() {
  document.body.classList.remove('printing-receipt', 'printing-qr-cards', 'printing-event', 'printing-certificate', 'printing-thermal-80', 'printing-thermal-58');
  window.print();
}

// ================= 4. Classes Manager =================
function renderClasses() {
  const tbody = document.getElementById('classes-table-body');
  if (!tbody) return;
  if (db.classes.length === 0) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="6">${escapeHtml(t('empty_classes'))}</td></tr>`;
    return;
  }
  const isAdmin = getRole() === 'admin';
  tbody.innerHTML = db.classes.map((c, i) => {
    const count = db.students.filter(s => (s.classIds || []).includes(c.id)).length;
    const ms = Number(c.monthlySessions) || 4;
    return `<tr>
      <td>${i + 1}</td>
      <td><strong>${escapeHtml(c.name)}</strong></td>
      <td>${escapeHtml(formatMoney(c.price))}</td>
      <td><span class="badge badge-purple">${ms}</span></td>
      <td><span class="badge badge-info">${escapeHtml(t('badge_students_count', { count }))}</span></td>
      <td class="actions-cell">
        ${isAdmin ? `
          <button class="btn btn-warning btn-sm" onclick="editClass(${c.id})" title="${escapeHtml(t('btn_edit'))}"><i class="fa-solid fa-pen"></i></button>
          <button class="btn btn-danger btn-sm" onclick="deleteClass(${c.id})" title="${escapeHtml(t('btn_delete'))}"><i class="fa-solid fa-trash"></i></button>
        ` : '-'}
      </td>
    </tr>`;
  }).join('');
}

function populateClassSelects() {
  const filterSel = document.getElementById('filter-class');
  if (filterSel) {
    const current = filterSel.value;
    filterSel.innerHTML = `<option value="">${escapeHtml(t('opt_all_classes'))}</option>` +
      db.classes.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
    filterSel.value = current;
  }

  const attSel = document.getElementById('attendance-class');
  if (attSel) {
    const currentAtt = attSel.value;
    attSel.innerHTML = db.classes.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
    if (currentAtt && db.classes.some(c => String(c.id) === String(currentAtt))) {
      attSel.value = currentAtt;
    }
  }

  const qrSel = document.getElementById('qr-scan-class');
  if (qrSel) {
    const currentQr = qrSel.value;
    qrSel.innerHTML = `<option value="">${escapeHtml(t('opt_auto_class'))}</option>` +
      db.classes.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
    if (currentQr !== undefined) qrSel.value = currentQr;
  }
}

function openClassModal() {
  document.getElementById('form-class').reset();
  document.getElementById('class-id').value = '';
  const msEl = document.getElementById('class-monthly-sessions');
  if (msEl) msEl.value = 4;
  document.getElementById('class-modal-title').innerText = t('modal_add_class');
  document.getElementById('modal-class').classList.add('active');
}

async function saveClass(e) {
  e.preventDefault();
  const id = document.getElementById('class-id').value;
  const name = document.getElementById('class-name').value.trim();
  const price = parseFloat(document.getElementById('class-price').value) || 0;
  const monthlySessions = Math.max(1, parseInt(document.getElementById('class-monthly-sessions')?.value) || 4);
  if (!name) return;

  const btn = e.target.querySelector('button[type="submit"]');
  await runLocked('save-class', btn, async () => {
    try {
      const payload = id ? { id: parseInt(id), name, price, monthlySessions } : { name, price, monthlySessions };
      const res = await apiPost('/api/classes', payload);
      if (res && res.class) {
        const saved = {
          id: Number(res.class.id),
          name: res.class.name,
          price: Number(res.class.price) || 0,
          monthlySessions: Number(res.class.monthly_sessions) || monthlySessions
        };
        const idx = db.classes.findIndex(c => c.id === saved.id);
        if (idx >= 0) db.classes[idx] = saved;
        else db.classes.push(saved);
      }
      saveDB();
      renderClasses();
      populateClassSelects();
      renderStudents();
      closeModal('modal-class');
      showToast(t('toast_class_saved'), 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

function editClass(id) {
  const c = classesMap.get(id);
  if (!c) return;
  document.getElementById('class-id').value = c.id;
  document.getElementById('class-name').value = c.name;
  document.getElementById('class-price').value = c.price;
  const msEl = document.getElementById('class-monthly-sessions');
  if (msEl) msEl.value = Number(c.monthlySessions) || 4;
  document.getElementById('class-modal-title').innerText = t('modal_edit_class');
  document.getElementById('modal-class').classList.add('active');
}

async function deleteClass(id) {
  const inUse = db.students.some(s => (s.classIds || []).includes(id));
  const confirmed = await askConfirm({
    title: t('btn_delete'),
    message: inUse ? t('confirm_delete_class_used') : t('confirm_delete_class'),
    danger: true
  });
  if (!confirmed) return;

  await runLocked(`del-class-${id}`, null, async () => {
    try {
      await apiDelete('/api/classes/' + id);
      db.classes = db.classes.filter(c => c.id !== Number(id));
      db.students.forEach(s => { s.classIds = (s.classIds || []).filter(cid => cid !== Number(id)); });
      saveDB();
      renderClasses();
      populateClassSelects();
      renderStudents();
      showToast(t('toast_class_deleted'), 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

// ================= 5. Students Manager & WhatsApp Smart Actions =================
function getStudentTotalFee(s) {
  if (s.isFeeNA) return null;
  if (s.manualFee !== null && s.manualFee !== undefined) return Number(s.manualFee);
  return (s.classIds || []).reduce((sum, cid) => {
    const c = classesMap.get(cid);
    return sum + (c ? c.price : 0);
  }, 0);
}

function getStudentPaidTotal(studentId) {
  return paidByStudent.get(studentId) || 0;
}

function getAttendancePct(studentId) {
  const stat = attendanceStatsByStudent.get(String(studentId));
  if (!stat) return null;
  const total = stat.present + stat.absent + stat.late;
  if (total === 0) return null;
  return Math.round(((stat.present + stat.late) / total) * 100);
}

function getConsecutiveAbsences(studentId) {
  const stat = attendanceStatsByStudent.get(String(studentId));
  if (!stat || !stat.history || stat.history.length === 0) return 0;
  let count = 0;
  for (let i = stat.history.length - 1; i >= 0; i--) {
    if (stat.history[i].status === 'absent') count++;
    else break;
  }
  return count;
}

function getClassNames(classIds) {
  return (classIds || []).map(cid => {
    const c = classesMap.get(cid);
    return c ? c.name : null;
  }).filter(Boolean);
}

function getFilteredStudentsList() {
  const searchEl = document.getElementById('search-student');
  const search = searchEl ? searchEl.value.trim().toLowerCase() : '';
  const filterClassEl = document.getElementById('filter-class');
  const filterClass = filterClassEl ? filterClassEl.value : '';
  const debtOnlyEl = document.getElementById('filter-debt-only');
  const debtOnly = debtOnlyEl ? debtOnlyEl.checked : false;

  return db.students.filter(s => {
    const matchText = !search ||
      s.name.toLowerCase().includes(search) ||
      (s.parent || '').toLowerCase().includes(search) ||
      (s.phone || '').toLowerCase().includes(search) ||
      (s.qrCode || '').toLowerCase().includes(search);
    const matchClass = filterClass === '' || (s.classIds || []).includes(parseInt(filterClass));
    if (!matchText || !matchClass) return false;
    if (debtOnly) {
      const fee = getStudentTotalFee(s);
      const paid = getStudentPaidTotal(s.id);
      const remaining = (fee === null) ? 0 : Math.max(0, fee - paid);
      if (remaining <= 0) return false;
    }
    return true;
  });
}

function normalizeWhatsAppPhone(rawPhone) {
  if (!rawPhone) return null;
  let digits = String(rawPhone).replace(/\D/g, '');
  if (!digits || digits.length < 8) return null;
  if (digits.startsWith('00')) digits = digits.slice(2);
  // Algerian local mobile format 05/06/07XXXXXXXX -> 213...
  if (digits.length === 10 && digits.startsWith('0')) {
    digits = '213' + digits.slice(1);
  }
  return digits;
}

function contactParentWhatsApp(studentId) {
  const s = studentsMap.get(studentId);
  if (!s || s.isPhoneNA) {
    showToast(t('err_phone_unavailable'), 'warning');
    return;
  }
  const phone = normalizeWhatsAppPhone(s.phone);
  if (!phone) {
    showToast(t('err_phone_unavailable'), 'warning');
    return;
  }

  const fee = getStudentTotalFee(s);
  const paid = getStudentPaidTotal(s.id);
  const debt = fee === null ? 0 : Math.max(0, fee - paid);
  const org = db.orgName || 'Maseer';

  const msg = debt > 0
    ? t('wa_debt_msg', {
        name: s.name,
        org,
        fee: formatMoney(fee),
        paid: formatMoney(paid),
        debt: formatMoney(debt)
      })
    : t('wa_general_msg', {
        name: s.name,
        org,
        code: s.qrCode || `MASEER-STU-${s.id}`
      });

  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank');
}

function renderStudentClassesCheckboxes(selectedIds = []) {
  const wrap = document.getElementById('student-classes-list');
  if (!wrap) return;
  if (db.classes.length === 0) {
    wrap.innerHTML = `<p style="font-size:12px;color:var(--text-muted);">${escapeHtml(t('empty_classes_select'))}</p>`;
    return;
  }
  wrap.innerHTML = db.classes.map(c => `
    <label class="class-checkbox-item">
      <input type="checkbox" value="${c.id}" ${selectedIds.includes(c.id) ? 'checked' : ''} onchange="updateComputedFee()">
      <span class="cname">${escapeHtml(c.name)}</span>
      <span class="cprice">${escapeHtml(formatMoney(c.price))}</span>
    </label>
  `).join('');
}

function getSelectedClassIds() {
  return Array.from(document.querySelectorAll('#student-classes-list input[type="checkbox"]:checked')).map(cb => parseInt(cb.value));
}

function updateComputedFee() {
  const ids = getSelectedClassIds();
  const total = ids.reduce((sum, cid) => {
    const c = classesMap.get(cid);
    return sum + (c ? c.price : 0);
  }, 0);
  const compFee = document.getElementById('student-fee-computed');
  if (compFee) compFee.value = formatMoney(total);
}

function toggleManualFee() {
  const checked = document.getElementById('student-fee-manual-toggle').checked;
  const manualInput = document.getElementById('student-fee-manual');
  if (manualInput) manualInput.style.display = checked ? 'block' : 'none';
}

function toggleFeeNA() {
  const naChecked = document.getElementById('student-fee-na').checked;
  const manualToggle = document.getElementById('student-fee-manual-toggle');
  if (manualToggle) {
    manualToggle.disabled = naChecked;
    if (naChecked) {
      manualToggle.checked = false;
      const manualInput = document.getElementById('student-fee-manual');
      if (manualInput) manualInput.style.display = 'none';
    }
  }
}

function toggleNA(inputId, checkboxId) {
  const input = document.getElementById(inputId);
  const checkbox = document.getElementById(checkboxId);
  if (!input || !checkbox) return;
  if (checkbox.checked) {
    input.dataset.oldValue = input.value;
    input.value = '';
    input.disabled = true;
    input.placeholder = t('badge_na');
  } else {
    input.disabled = false;
    input.value = input.dataset.oldValue || '';
    input.placeholder = '';
  }
}

function renderSessionBadgeHTML(student, classId) {
  const sessions = student.classSessions || {};
  const rem = Object.prototype.hasOwnProperty.call(sessions, classId)
    ? Number(sessions[classId])
    : (Object.prototype.hasOwnProperty.call(sessions, String(classId)) ? Number(sessions[String(classId)]) : 4);
  const canRenew = getRole() !== 'teacher';
  const renewBtn = canRenew
    ? `<button type="button" class="session-renew-mini-btn" onclick="renewStudentSessions(${student.id}, ${classId})">${escapeHtml(t('btn_renew_short'))}</button>`
    : '';
  if (rem <= 0) {
    return `<span class="session-expired-badge"><i class="fa-solid fa-circle-exclamation"></i> ${escapeHtml(t('session_expired_alert', { count: rem }))}</span>${renewBtn}`;
  }
  if (rem === 1) {
    return `<span class="session-low-badge">${escapeHtml(t('session_left_label', { count: rem }))}</span>${renewBtn}`;
  }
  return `<span class="session-ok-badge">${escapeHtml(t('session_left_label', { count: rem }))}</span>`;
}

function renderStudents() {
  const tbody = document.getElementById('students-table-body');
  if (!tbody) return;

  const rows = getFilteredStudentsList();
  if (rows.length === 0) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="12">${escapeHtml(t('empty_students'))}</td></tr>`;
    return;
  }

  const sep = currentLang === 'ar' ? '، ' : ', ';
  const role = getRole();
  const isAdmin = role === 'admin';
  const canEdit = role === 'admin' || role === 'secretary';

  tbody.innerHTML = rows.map((s, i) => {
    const fee = getStudentTotalFee(s);
    const paid = getStudentPaidTotal(s.id);
    const isApprox = s.isPhoneNA || s.isFeeNA;
    const classNames = getClassNames(s.classIds);
    const pct = getAttendancePct(s.id);
    const consAbs = getConsecutiveAbsences(s.id);

    let financeBadge, rowClass = '';
    if (fee === null) {
      financeBadge = `<span class="badge badge-warning">${escapeHtml(t('badge_unknown'))}</span>`;
    } else {
      const remaining = Math.max(0, fee - paid);
      if (remaining <= 0) {
        financeBadge = `<span class="badge badge-success">${escapeHtml(t('badge_paid_full'))}</span>`;
      } else if (remaining > db.settings.debtThreshold) {
        financeBadge = `<span class="badge badge-danger">${escapeHtml(t('badge_high_debt', { amount: formatMoney(remaining) }))}</span>`;
        rowClass = 'debt-danger';
      } else {
        financeBadge = `<span class="badge badge-warning">${escapeHtml(t('badge_late_debt', { amount: formatMoney(remaining) }))}</span>`;
        rowClass = 'debt-warning';
      }
    }

    const sessionsCell = (s.classIds || []).length === 0
      ? `<span style="color:var(--text-muted);font-size:12px;">-</span>`
      : (s.classIds || []).map(cid => {
          const cname = classesMap.get(cid)?.name || '';
          return `<div style="margin-bottom:4px;white-space:nowrap;">${s.classIds.length > 1 ? `<small style="color:var(--text-muted);font-weight:700;">${escapeHtml(cname)}: </small>` : ''}${renderSessionBadgeHTML(s, cid)}</div>`;
        }).join('');

    const attendanceCell = pct === null
      ? `<span style="color:var(--text-muted);font-size:12px;">${escapeHtml(t('badge_no_record'))}</span>`
      : `<div class="progress-wrap"><div class="progress-bar" style="width:${pct}%;background:${pct >= 75 ? 'var(--success)' : pct >= 50 ? 'var(--warning)' : 'var(--danger)'};"></div></div> ${pct}%`;

    const absAlert = consAbs >= 3
      ? `<span class="consecutive-absence-badge"><i class="fa-solid fa-triangle-exclamation"></i> ${escapeHtml(t('badge_absences_alert', { count: consAbs }))}</span>`
      : '';

    const hasValidPhone = !s.isPhoneNA && normalizeWhatsAppPhone(s.phone);

    return `<tr class="${rowClass}">
      <td>${i + 1}</td>
      <td><strong>${escapeHtml(s.name)}</strong> ${absAlert}</td>
      <td>${classNames.length ? classNames.map(escapeHtml).join(sep) : `<span style="color:var(--text-muted);">${escapeHtml(t('badge_no_class'))}</span>`}</td>
      <td>${sessionsCell}</td>
      <td>${escapeHtml(s.parent)}</td>
      <td dir="ltr">${s.isPhoneNA ? `<span class="badge badge-warning">${escapeHtml(t('badge_na'))}</span>` : escapeHtml(s.phone)}</td>
      <td>${fee === null ? `<span class="badge badge-warning">${escapeHtml(t('badge_unknown'))}</span>` : escapeHtml(formatMoney(fee))}</td>
      <td style="color:var(--success);font-weight:bold;">${escapeHtml(formatMoney(paid))}</td>
      <td>${financeBadge}</td>
      <td>${attendanceCell}</td>
      <td>${isApprox ? `<span class="badge badge-warning">${escapeHtml(t('badge_approx'))}</span>` : `<span class="badge badge-success">${escapeHtml(t('badge_accurate'))}</span>`}</td>
      <td class="actions-cell">
        <button class="btn btn-purple btn-sm" onclick="showStudentQRModal(${s.id})" title="${escapeHtml(t('tip_qr_card'))}"><i class="fa-solid fa-qrcode"></i></button>
        <button class="btn btn-secondary btn-sm" onclick="openStudentGradesModal(${s.id})" title="${escapeHtml(t('tip_grades'))}"><i class="fa-solid fa-star" style="color:#f59e0b;"></i></button>
        <button class="btn btn-secondary btn-sm" onclick="openCertificateModalForStudent(${s.id})" title="${escapeHtml(t('btn_print_certs'))}"><i class="fa-solid fa-award" style="color:var(--primary);"></i></button>
        ${hasValidPhone ? `<button class="btn btn-whatsapp btn-sm" onclick="contactParentWhatsApp(${s.id})" title="${escapeHtml(t('tip_whatsapp'))}"><i class="fa-brands fa-whatsapp"></i></button>` : ''}
        ${canEdit ? `<button class="btn btn-warning btn-sm" onclick="editStudent(${s.id})" title="${escapeHtml(t('btn_edit'))}"><i class="fa-solid fa-pen"></i></button>` : ''}
        ${isAdmin ? `<button class="btn btn-danger btn-sm" onclick="deleteStudent(${s.id})" title="${escapeHtml(t('btn_delete'))}"><i class="fa-solid fa-trash"></i></button>` : ''}
      </td>
    </tr>`;
  }).join('');
}

function openStudentModal() {
  document.getElementById('form-student').reset();
  document.getElementById('student-id').value = '';
  const phoneInput = document.getElementById('student-phone');
  phoneInput.disabled = false;
  phoneInput.placeholder = '';
  document.getElementById('student-modal-title').innerText = t('modal_add_student');

  const manualToggle = document.getElementById('student-fee-manual-toggle');
  if (manualToggle) { manualToggle.checked = false; manualToggle.disabled = false; }
  const manualInput = document.getElementById('student-fee-manual');
  if (manualInput) { manualInput.style.display = 'none'; manualInput.value = ''; }
  const feeNa = document.getElementById('student-fee-na');
  if (feeNa) feeNa.checked = false;

  renderStudentClassesCheckboxes([]);
  updateComputedFee();
  document.getElementById('modal-student').classList.add('active');
}

async function saveStudent(e) {
  e.preventDefault();
  const id = document.getElementById('student-id').value;
  const isPhoneNA = document.getElementById('student-phone-na').checked;
  const isFeeNA = document.getElementById('student-fee-na').checked;
  const manualToggle = document.getElementById('student-fee-manual-toggle').checked;
  const classIds = getSelectedClassIds();

  let manualFee = null;
  if (!isFeeNA && manualToggle) {
    manualFee = parseFloat(document.getElementById('student-fee-manual').value) || 0;
  }

  const name = document.getElementById('student-name').value.trim();
  if (!name) return;

  const payload = {
    name,
    classIds,
    parent: document.getElementById('student-parent').value.trim(),
    phone: isPhoneNA ? '' : document.getElementById('student-phone').value.trim(),
    isPhoneNA,
    isFeeNA,
    manualFee
  };
  if (id) payload.id = parseInt(id);

  const btn = e.target.querySelector('button[type="submit"]');
  await runLocked('save-student', btn, async () => {
    try {
      const res = await apiPost('/api/students', payload);
      if (res && res.student) {
        const s = res.student;
        const saved = {
          id: Number(s.id), name: s.name, classIds: (s.classIds || []).map(Number),
          classSessions: s.classSessions || {},
          parent: s.parent || '', phone: s.phone || '',
          isPhoneNA: !!s.isPhoneNA, isFeeNA: !!s.isFeeNA,
          manualFee: (s.manualFee !== null && s.manualFee !== undefined) ? Number(s.manualFee) : null,
          qrCode: s.qr_code || res.qrCode || `MASEER-ORG${db.orgId || 1}-STU${s.id}`,
          createdAt: s.created_at
        };
        const idx = db.students.findIndex(x => x.id === saved.id);
        if (idx >= 0) db.students[idx] = saved;
        else db.students.unshift(saved);
      }
      saveDB();
      renderStudents();
      renderClasses();
      closeModal('modal-student');
      showToast(t('toast_student_saved'), 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

function editStudent(id) {
  const s = studentsMap.get(id);
  if (!s) return;
  document.getElementById('student-id').value = s.id;
  document.getElementById('student-name').value = s.name;
  document.getElementById('student-parent').value = s.parent;

  const phoneNa = document.getElementById('student-phone-na');
  phoneNa.checked = !!s.isPhoneNA;
  const phoneInput = document.getElementById('student-phone');
  phoneInput.value = s.isPhoneNA ? '' : s.phone;
  phoneInput.disabled = !!s.isPhoneNA;

  renderStudentClassesCheckboxes(s.classIds || []);
  updateComputedFee();

  const feeNa = document.getElementById('student-fee-na');
  if (feeNa) feeNa.checked = !!s.isFeeNA;

  const manualToggle = document.getElementById('student-fee-manual-toggle');
  const manualInput = document.getElementById('student-fee-manual');
  if (manualToggle && manualInput) {
    manualToggle.disabled = !!s.isFeeNA;
    if (!s.isFeeNA && s.manualFee !== null && s.manualFee !== undefined) {
      manualToggle.checked = true;
      manualInput.style.display = 'block';
      manualInput.value = s.manualFee;
    } else {
      manualToggle.checked = false;
      manualInput.style.display = 'none';
      manualInput.value = '';
    }
  }

  document.getElementById('student-modal-title').innerText = t('modal_edit_student');
  document.getElementById('modal-student').classList.add('active');
}

async function deleteStudent(id) {
  const student = studentsMap.get(id);
  if (!student) return;

  const confirmed = await askConfirm({
    title: t('btn_delete'),
    message: t('confirm_delete_student', { name: student.name }),
    danger: true
  });
  if (!confirmed) return;

  await runLocked(`del-student-${id}`, null, async () => {
    try {
      const res = await apiDelete('/api/students/' + id);
      db.students = db.students.filter(s => s.id !== Number(id));
      if (res && res.movedToDebtArchive) {
        showToast(t('toast_moved_to_archive', { amount: formatMoney(res.debtAmount) }), 'warning', 4800);
        const debtsRes = await apiGet('/api/deleted-debts');
        db.deletedDebts = (debtsRes.debts || []).map(d => ({
          id: Number(d.id), name: d.name, classNames: d.class_names || '', parent: d.parent || '', phone: d.phone || '',
          fee: d.fee !== null ? Number(d.fee) : null, paid: Number(d.paid) || 0, debt: Number(d.debt) || 0, deletedAt: d.deleted_at || ''
        }));
      } else {
        showToast(t('toast_student_deleted'), 'info');
      }
      saveDB();
      renderStudents();
      renderClasses();
      renderDeletedDebts();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

// ================= 5b. Professional Student QR ID Card System (Preview, Print, Bulk Print, Retina PNG) =================
let activeQRStudentId = null;

const QR_CARD_THEMES = {
  royal: { gradStart: '#0f172a', gradEnd: '#2563eb', accent: '#1d4ed8', soft: '#eff6ff', qrDark: '#0f172a' },
  emerald: { gradStart: '#064e3b', gradEnd: '#059669', accent: '#047857', soft: '#ecfdf5', qrDark: '#064e3b' },
  violet: { gradStart: '#2e1065', gradEnd: '#7c3aed', accent: '#6d28d9', soft: '#f5f3ff', qrDark: '#2e1065' },
  slate: { gradStart: '#0f172a', gradEnd: '#334155', accent: '#b45309', soft: '#fffbeb', qrDark: '#0f172a' }
};

function getStudentInitials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return Array.from(parts[0])[0].toUpperCase();
  return (Array.from(parts[0])[0] + '.' + Array.from(parts[1])[0]).toUpperCase();
}

function setQRCardTheme(themeName, refreshPreview = true) {
  if (!QR_CARD_THEMES[themeName]) themeName = 'royal';
  currentQRTheme = themeName;
  localStorage.setItem(QR_THEME_KEY, themeName);

  document.querySelectorAll('.qr-theme-chip[data-qr-theme]').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-qr-theme') === themeName);
  });

  const badge = document.getElementById('id-badge-preview');
  if (badge) {
    badge.className = `pro-id-card theme-${themeName}`;
  }

  if (refreshPreview && activeQRStudentId && document.getElementById('modal-student-qr')?.classList.contains('active')) {
    showStudentQRModal(activeQRStudentId);
  }
}

function generateQRCodeDataURL(text, size = 240, darkColor = '#000000') {
  return new Promise((resolve) => {
    if (typeof QRCode === 'undefined') {
      resolve('');
      return;
    }
    const tempDiv = document.createElement('div');
    tempDiv.style.position = 'fixed';
    tempDiv.style.left = '-9999px';
    tempDiv.style.top = '-9999px';
    document.body.appendChild(tempDiv);

    new QRCode(tempDiv, {
      text,
      width: size,
      height: size,
      colorDark: '#000000',
      colorLight: '#ffffff',
      correctLevel: QRCode.CorrectLevel.M
    });

    requestAnimationFrame(() => {
      const canvas = tempDiv.querySelector('canvas');
      const img = tempDiv.querySelector('img');
      let dataUrl = '';
      try {
        // Draw with generous pure-white Quiet Zone for ultra-fast scanning
        const pad = Math.max(12, Math.round(size * 0.06));
        const outCanvas = document.createElement('canvas');
        outCanvas.width = size + pad * 2;
        outCanvas.height = size + pad * 2;
        const ctx = outCanvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);
        ctx.imageSmoothingEnabled = false;
        if (canvas) {
          ctx.drawImage(canvas, pad, pad, size, size);
          dataUrl = outCanvas.toDataURL('image/png');
        } else if (img && img.src) {
          dataUrl = img.src;
        }
      } catch (e) {
        if (canvas) dataUrl = canvas.toDataURL('image/png');
        else if (img && img.src) dataUrl = img.src;
      }
      document.body.removeChild(tempDiv);
      resolve(dataUrl);
    });
  });
}

async function renderCrispQRInto(containerEl, text, size = 160) {
  if (!containerEl) return;
  const dataUrl = await generateQRCodeDataURL(text, Math.max(size * 2, 260), '#000000');
  if (!dataUrl) {
    containerEl.innerHTML = '';
    return;
  }
  containerEl.innerHTML = `<img src="${dataUrl}" width="${size}" height="${size}" alt="QR" style="display:block;width:${size}px;height:${size}px;image-rendering:pixelated;background:#fff;">`;
}

function showStudentQRModal(studentId) {
  const student = studentsMap.get(studentId);
  if (!student) return;
  activeQRStudentId = studentId;

  const code = student.qrCode || `MASEER-ORG${db.orgId || 1}-STU${student.id}`;
  const classNames = getClassNames(student.classIds);

  const badge = document.getElementById('id-badge-preview');
  if (badge) badge.className = `pro-id-card theme-${currentQRTheme}`;

  document.getElementById('qr-org-name').innerText = db.orgName || 'Maseer Academy';
  const qrLogoSlot = document.getElementById('qr-card-logo-slot');
  if (qrLogoSlot) {
    qrLogoSlot.innerHTML = db.orgLogo
      ? `<img src="${escapeHtml(db.orgLogo)}" alt="Logo">`
      : '<i class="fa-solid fa-graduation-cap"></i>';
  }
  document.getElementById('qr-student-initials').innerText = getStudentInitials(student.name);
  document.getElementById('qr-student-name').innerText = student.name;
  document.getElementById('qr-student-id-pill').innerText = `#STU-${String(student.id).padStart(3, '0')}`;
  document.getElementById('qr-student-code').innerText = code;
  document.getElementById('qr-student-parent').innerText = student.parent || '-';
  document.getElementById('qr-student-phone').innerText = student.isPhoneNA ? t('badge_na') : (student.phone || '-');

  const classesEl = document.getElementById('qr-student-classes');
  if (classesEl) {
    if (classNames.length === 0) {
      classesEl.innerHTML = `<span class="id-card-class-pill">${escapeHtml(t('badge_no_class'))}</span>`;
    } else {
      const visible = classNames.slice(0, 3).map(cn => `<span class="id-card-class-pill">${escapeHtml(cn)}</span>`).join('');
      const extra = classNames.length > 3 ? `<span class="id-card-class-pill">+${classNames.length - 3}</span>` : '';
      classesEl.innerHTML = visible + extra;
    }
  }

  const qrContainer = document.getElementById('student-qr-display');
  renderCrispQRInto(qrContainer, code, 156);

  document.getElementById('modal-student-qr').classList.add('active');
}

function buildPrintableCardHTML(student, qrDataUrl) {
  const code = student.qrCode || `MASEER-ORG${db.orgId || 1}-STU${student.id}`;
  const classNames = getClassNames(student.classIds);
  const pillsHtml = classNames.length === 0
    ? `<span class="id-card-class-pill">${escapeHtml(t('badge_no_class'))}</span>`
    : classNames.slice(0, 3).map(cn => `<span class="id-card-class-pill">${escapeHtml(cn)}</span>`).join('') +
      (classNames.length > 3 ? `<span class="id-card-class-pill">+${classNames.length - 3}</span>` : '');

  return `
    <div class="qr-print-item">
      <div class="pro-id-card theme-${escapeHtml(currentQRTheme)}">
        <div class="id-card-lanyard-slot"></div>
        <div class="id-card-header">
          <div class="id-card-brand-row">
            <div class="id-card-logo-circle">${db.orgLogo ? `<img src="${escapeHtml(db.orgLogo)}" alt="Logo">` : '<i class="fa-solid fa-graduation-cap"></i>'}</div>
            <div class="id-card-org-text">
              <h4>${escapeHtml(db.orgName || 'Maseer Academy')}</h4>
              <span>${escapeHtml(t('qr_badge_subtitle'))}</span>
            </div>
          </div>
        </div>
        <div class="id-card-body">
          <div class="id-card-profile-row">
            <div class="id-card-avatar">${escapeHtml(getStudentInitials(student.name))}</div>
            <div class="id-card-student-main">
              <h3>${escapeHtml(student.name)}</h3>
              <span class="id-card-stu-num">#STU-${String(student.id).padStart(3, '0')}</span>
            </div>
          </div>
          <div class="id-card-classes-pills">${pillsHtml}</div>
          <div class="id-card-qr-frame">
            <span class="qr-corner tl"></span><span class="qr-corner tr"></span>
            <span class="qr-corner bl"></span><span class="qr-corner br"></span>
            <div class="qr-container"><img src="${qrDataUrl}" width="144" height="144" alt="QR"></div>
          </div>
          <div class="id-card-code-text">${escapeHtml(code)}</div>
          <div class="id-card-meta-grid">
            <div class="meta-box">
              <span class="meta-label">${escapeHtml(t('th_parent_name'))}</span>
              <strong>${escapeHtml(student.parent || '-')}</strong>
            </div>
            <div class="meta-box">
              <span class="meta-label">${escapeHtml(t('th_phone'))}</span>
              <strong dir="ltr">${escapeHtml(student.isPhoneNA ? t('badge_na') : (student.phone || '-'))}</strong>
            </div>
          </div>
        </div>
        <div class="id-card-footer">
          <i class="fa-solid fa-qrcode"></i>
          <span>${escapeHtml(t('qr_card_scan_hint'))}</span>
        </div>
      </div>
    </div>
  `;
}

async function printSingleQRCard() {
  const student = studentsMap.get(activeQRStudentId);
  if (!student) return;
  const code = student.qrCode || `MASEER-ORG${db.orgId || 1}-STU${student.id}`;
  const qrDataUrl = await generateQRCodeDataURL(code, 260, '#000000');

  const area = document.getElementById('print-qr-cards-area');
  area.innerHTML = `<div class="qr-print-sheet single-card-mode">${buildPrintableCardHTML(student, qrDataUrl)}</div>`;

  document.body.classList.remove('printing-receipt', 'printing-event', 'printing-certificate', 'printing-thermal-80', 'printing-thermal-58');
  document.body.classList.add('printing-qr-cards');
  setTimeout(() => window.print(), 80);
}

async function printBulkQRCards() {
  const targetList = currentSectionId === 'students' ? getFilteredStudentsList() : db.students;
  if (!targetList || targetList.length === 0) {
    showToast(t('err_no_students_to_print'), 'warning');
    return;
  }

  const themeCfg = QR_CARD_THEMES[currentQRTheme] || QR_CARD_THEMES.royal;
  const cardsHtml = [];
  for (const stu of targetList) {
    const code = stu.qrCode || `MASEER-ORG${db.orgId || 1}-STU${stu.id}`;
    const qrDataUrl = await generateQRCodeDataURL(code, 200, themeCfg.qrDark);
    cardsHtml.push(buildPrintableCardHTML(stu, qrDataUrl));
  }

  const area = document.getElementById('print-qr-cards-area');
  area.innerHTML = `<div class="qr-print-sheet">${cardsHtml.join('')}</div>`;

  document.body.classList.remove('printing-receipt', 'printing-event', 'printing-certificate', 'printing-thermal-80', 'printing-thermal-58');
  document.body.classList.add('printing-qr-cards');
  setTimeout(() => window.print(), 120);
}

// High-Resolution Retina PNG Card Exporter (Pure Canvas 2D — Zero External Dependency)
function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

async function downloadStudentQRCardPNG() {
  const student = studentsMap.get(activeQRStudentId);
  if (!student) return;

  const themeCfg = QR_CARD_THEMES[currentQRTheme] || QR_CARD_THEMES.royal;
  const code = student.qrCode || `MASEER-ORG${db.orgId || 1}-STU${student.id}`;
  const qrDataUrl = await generateQRCodeDataURL(code, 340, '#000000');

  const W = 720, H = 1040;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Outer card background
  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, 0, 0, W, H, 38);
  ctx.fill();

  // Header Gradient
  ctx.save();
  drawRoundedRect(ctx, 0, 0, W, H, 38);
  ctx.clip();

  const headerGrad = ctx.createLinearGradient(0, 0, W, 190);
  headerGrad.addColorStop(0, themeCfg.gradStart);
  headerGrad.addColorStop(1, themeCfg.gradEnd);
  ctx.fillStyle = headerGrad;
  ctx.fillRect(0, 0, W, 195);

  // Decorative subtle circles in header
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.beginPath(); ctx.arc(W - 60, 40, 110, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(70, 180, 75, 0, Math.PI * 2); ctx.fill();

  // Lanyard punch slot
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  drawRoundedRect(ctx, (W - 110) / 2, 20, 110, 14, 7);
  ctx.fill();

  // Optional Institution Logo in Canvas Header
  if (db.orgLogo) {
    const logoImg = new Image();
    await new Promise((res) => { logoImg.onload = res; logoImg.onerror = res; logoImg.src = db.orgLogo; });
    if (logoImg.naturalWidth > 0) {
      ctx.save();
      drawRoundedRect(ctx, (W - 70) / 2, 42, 70, 70, 18);
      ctx.clip();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect((W - 70) / 2, 42, 70, 70);
      ctx.drawImage(logoImg, (W - 70) / 2, 42, 70, 70);
      ctx.restore();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = '900 28px Cairo, sans-serif';
      ctx.fillText((db.orgName || 'Maseer Academy').slice(0, 34), W / 2, 146);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '700 18px Cairo, sans-serif';
      ctx.fillText(t('qr_badge_subtitle'), W / 2, 178);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = '900 32px Cairo, sans-serif';
      ctx.fillText((db.orgName || 'Maseer Academy').slice(0, 34), W / 2, 102);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '700 20px Cairo, sans-serif';
      ctx.fillText(t('qr_badge_subtitle'), W / 2, 145);
    }
  } else {
    // Organization Name & Subtitle
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '900 32px Cairo, sans-serif';
    ctx.fillText((db.orgName || 'Maseer Academy').slice(0, 34), W / 2, 102);

    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '700 20px Cairo, sans-serif';
    ctx.fillText(t('qr_badge_subtitle'), W / 2, 145);
  }

  // Student Profile Box
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 44, 224, W - 88, 126, 24);
  ctx.fill();
  ctx.stroke();

  // Student Name & ID Pill
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 31px Cairo, sans-serif';
  ctx.fillText(student.name.slice(0, 28), W / 2, 278);

  const idLabel = `#STU-${String(student.id).padStart(3, '0')}`;
  ctx.fillStyle = themeCfg.soft;
  drawRoundedRect(ctx, (W - 180) / 2, 296, 180, 36, 18);
  ctx.fill();
  ctx.fillStyle = themeCfg.accent;
  ctx.font = '800 20px Cairo, sans-serif';
  ctx.fillText(idLabel, W / 2, 321);

  // Classes Text
  const classNames = getClassNames(student.classIds);
  const classStr = classNames.length ? classNames.slice(0, 3).join(' • ') : t('badge_no_class');
  ctx.fillStyle = '#475569';
  ctx.font = '700 21px Cairo, sans-serif';
  ctx.fillText(classStr.slice(0, 42), W / 2, 392);

  // Framed QR Box
  const qrBoxSize = 356;
  const qrBoxX = (W - qrBoxSize) / 2;
  const qrBoxY = 418;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 28);
  ctx.fill();
  ctx.stroke();

  // QR Corner Accents
  ctx.strokeStyle = themeCfg.accent;
  ctx.lineWidth = 6;
  const cl = 32;
  // Top-left
  ctx.beginPath(); ctx.moveTo(qrBoxX, qrBoxY + cl); ctx.lineTo(qrBoxX, qrBoxY); ctx.lineTo(qrBoxX + cl, qrBoxY); ctx.stroke();
  // Top-right
  ctx.beginPath(); ctx.moveTo(qrBoxX + qrBoxSize - cl, qrBoxY); ctx.lineTo(qrBoxX + qrBoxSize, qrBoxY); ctx.lineTo(qrBoxX + qrBoxSize, qrBoxY + cl); ctx.stroke();
  // Bottom-left
  ctx.beginPath(); ctx.moveTo(qrBoxX, qrBoxY + qrBoxSize - cl); ctx.lineTo(qrBoxX, qrBoxY + qrBoxSize); ctx.lineTo(qrBoxX + cl, qrBoxY + qrBoxSize); ctx.stroke();
  // Bottom-right
  ctx.beginPath(); ctx.moveTo(qrBoxX + qrBoxSize - cl, qrBoxY + qrBoxSize); ctx.lineTo(qrBoxX + qrBoxSize, qrBoxY + qrBoxSize); ctx.lineTo(qrBoxX + qrBoxSize, qrBoxY + qrBoxSize - cl); ctx.stroke();

  // Draw QR Image inside frame
  if (qrDataUrl) {
    const qrImg = new Image();
    await new Promise((res) => {
      qrImg.onload = res;
      qrImg.onerror = res;
      qrImg.src = qrDataUrl;
    });
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(qrImg, qrBoxX + 28, qrBoxY + 28, qrBoxSize - 56, qrBoxSize - 56);
    ctx.imageSmoothingEnabled = true;
  }

  // Monospace Code Text
  ctx.fillStyle = '#475569';
  ctx.font = 'bold 22px "Courier New", monospace';
  ctx.fillText(code, W / 2, 814);

  // Meta Info Boxes (Parent & Phone)
  const boxW = (W - 108) / 2;
  // Left Box: Phone
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 44, 842, boxW, 100, 18);
  ctx.fill(); ctx.stroke();

  // Right Box: Parent
  drawRoundedRect(ctx, 64 + boxW, 842, boxW, 100, 18);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#64748b';
  ctx.font = '700 18px Cairo, sans-serif';
  ctx.fillText(t('th_phone'), 44 + boxW / 2, 876);
  ctx.fillText(t('th_parent_name'), 64 + boxW + boxW / 2, 876);

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 22px Cairo, sans-serif';
  const phoneTxt = student.isPhoneNA ? t('badge_na') : (student.phone || '-');
  ctx.fillText(phoneTxt.slice(0, 18), 44 + boxW / 2, 916);
  ctx.fillText((student.parent || '-').slice(0, 18), 64 + boxW + boxW / 2, 916);

  // Bottom Footer Bar
  const footGrad = ctx.createLinearGradient(0, H - 68, W, H);
  footGrad.addColorStop(0, themeCfg.gradStart);
  footGrad.addColorStop(1, themeCfg.gradEnd);
  ctx.fillStyle = footGrad;
  ctx.fillRect(0, H - 68, W, 68);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 20px Cairo, sans-serif';
  ctx.fillText(t('qr_card_scan_hint'), W / 2, H - 26);

  // Card Border
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 2, 2, W - 4, H - 4, 38);
  ctx.stroke();
  ctx.restore();

  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = student.name.replace(/[^\w\u0600-\u06FF-]+/g, '_');
    a.download = `Maseer_ID_${safeName}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(t('toast_png_downloaded'), 'success');
  }, 'image/png');
}

function shareStudentQRWhatsApp() {
  const s = studentsMap.get(activeQRStudentId);
  if (!s) return;
  if (s.isPhoneNA || !normalizeWhatsAppPhone(s.phone)) {
    showToast(t('err_phone_unavailable'), 'warning');
    return;
  }
  const phone = normalizeWhatsAppPhone(s.phone);
  const classesStr = getClassNames(s.classIds).join(' - ') || t('badge_no_class');
  const msg = t('wa_qr_share_msg', {
    name: s.name,
    org: db.orgName || 'Maseer',
    code: s.qrCode || `MASEER-STU-${s.id}`,
    classes: classesStr
  });
  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank');
}

// ================= 6. Staff Manager =================
function renderStaff() {
  const tbody = document.getElementById('staff-table-body');
  if (!tbody) return;
  const searchEl = document.getElementById('search-staff');
  const search = searchEl ? searchEl.value.trim().toLowerCase() : '';
  const rows = db.staff.filter(st =>
    st.name.toLowerCase().includes(search) || (st.role || '').toLowerCase().includes(search)
  );

  if (rows.length === 0) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="7">${escapeHtml(t('empty_staff'))}</td></tr>`;
    return;
  }

  const isAdmin = getRole() === 'admin';
  tbody.innerHTML = rows.map((st, i) => {
    const isApprox = st.isPhoneNA || st.isSalaryNA;
    return `<tr>
      <td>${i + 1}</td>
      <td><strong>${escapeHtml(st.name)}</strong></td>
      <td>${escapeHtml(st.role)}</td>
      <td dir="ltr">${st.isPhoneNA ? `<span class="badge badge-warning">${escapeHtml(t('badge_na'))}</span>` : escapeHtml(st.phone)}</td>
      <td>${st.isSalaryNA ? `<span class="badge badge-warning">${escapeHtml(t('badge_unspecified'))}</span>` : escapeHtml(formatMoney(st.salary))}</td>
      <td>${isApprox ? `<span class="badge badge-warning">${escapeHtml(t('badge_approx'))}</span>` : `<span class="badge badge-success">${escapeHtml(t('badge_accurate'))}</span>`}</td>
      <td class="actions-cell">
        ${isAdmin ? `
          <button class="btn btn-warning btn-sm" onclick="editStaff(${st.id})" title="${escapeHtml(t('btn_edit'))}"><i class="fa-solid fa-pen"></i></button>
          <button class="btn btn-danger btn-sm" onclick="deleteStaff(${st.id})" title="${escapeHtml(t('btn_delete'))}"><i class="fa-solid fa-trash"></i></button>
        ` : '-'}
      </td>
    </tr>`;
  }).join('');
}

function toggleStaffPayModeFields() {
  const mode = document.getElementById('staff-pay-mode')?.value || 'fixed';
  const salGroup = document.getElementById('staff-salary-group');
  const varGroup = document.getElementById('staff-variable-pay-group');
  if (salGroup) salGroup.style.display = mode === 'fixed' ? 'block' : 'none';
  if (varGroup) varGroup.style.display = mode === 'fixed' ? 'none' : 'grid';
}

function populateStaffAssignedClassSelect(selectedId = null) {
  const sel = document.getElementById('staff-assigned-class');
  if (!sel) return;
  sel.innerHTML = `<option value="">—</option>` + db.classes.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
  if (selectedId) sel.value = String(selectedId);
}

function openStaffModal() {
  document.getElementById('form-staff').reset();
  document.getElementById('staff-id').value = '';
  document.getElementById('staff-phone').disabled = false;
  document.getElementById('staff-phone').placeholder = '';
  document.getElementById('staff-salary').disabled = false;
  const pm = document.getElementById('staff-pay-mode');
  if (pm) pm.value = 'fixed';
  const pr = document.getElementById('staff-pay-rate');
  if (pr) pr.value = 0;
  populateStaffAssignedClassSelect(null);
  toggleStaffPayModeFields();
  document.getElementById('staff-modal-title').innerText = t('modal_add_staff');
  document.getElementById('modal-staff').classList.add('active');
}

async function saveStaff(e) {
  e.preventDefault();
  const id = document.getElementById('staff-id').value;
  const isPhoneNA = document.getElementById('staff-phone-na').checked;
  const isSalaryNA = document.getElementById('staff-salary-na').checked;
  const name = document.getElementById('staff-name').value.trim();
  if (!name) return;

  const payMode = document.getElementById('staff-pay-mode')?.value || 'fixed';
  const payRate = parseFloat(document.getElementById('staff-pay-rate')?.value) || 0;
  const assignedClassVal = document.getElementById('staff-assigned-class')?.value || '';

  const payload = {
    name,
    role: document.getElementById('staff-role').value.trim(),
    phone: isPhoneNA ? '' : document.getElementById('staff-phone').value.trim(),
    isPhoneNA,
    salary: isSalaryNA ? 0 : (parseFloat(document.getElementById('staff-salary').value) || 0),
    isSalaryNA,
    payMode,
    payRate,
    assignedClassId: assignedClassVal ? parseInt(assignedClassVal) : null
  };
  if (id) payload.id = parseInt(id);

  const btn = e.target.querySelector('button[type="submit"]');
  await runLocked('save-staff', btn, async () => {
    try {
      const res = await apiPost('/api/staff', payload);
      if (res && res.staff) {
        const st = res.staff;
        const saved = {
          id: Number(st.id), name: st.name, role: st.role || '', phone: st.phone || '',
          isPhoneNA: !!st.isPhoneNA, salary: Number(st.salary) || 0, isSalaryNA: !!st.isSalaryNA,
          payMode: st.payMode || 'fixed', payRate: Number(st.payRate) || 0,
          assignedClassId: st.assignedClassId ? Number(st.assignedClassId) : null
        };
        const idx = db.staff.findIndex(x => x.id === saved.id);
        if (idx >= 0) db.staff[idx] = saved;
        else db.staff.unshift(saved);
      }
      saveDB();
      renderStaff();
      closeModal('modal-staff');
      showToast(t('toast_staff_saved'), 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

function editStaff(id) {
  const st = db.staff.find(s => s.id === id);
  if (!st) return;
  document.getElementById('staff-id').value = st.id;
  document.getElementById('staff-name').value = st.name;
  document.getElementById('staff-role').value = st.role;

  const phoneNa = document.getElementById('staff-phone-na');
  phoneNa.checked = !!st.isPhoneNA;
  const phoneInput = document.getElementById('staff-phone');
  phoneInput.value = st.isPhoneNA ? '' : st.phone;
  phoneInput.disabled = !!st.isPhoneNA;

  const salaryNa = document.getElementById('staff-salary-na');
  salaryNa.checked = !!st.isSalaryNA;
  const salaryInput = document.getElementById('staff-salary');
  salaryInput.value = st.isSalaryNA ? 0 : st.salary;
  salaryInput.disabled = !!st.isSalaryNA;

  const pm = document.getElementById('staff-pay-mode');
  if (pm) pm.value = st.payMode || 'fixed';
  const pr = document.getElementById('staff-pay-rate');
  if (pr) pr.value = Number(st.payRate) || 0;
  populateStaffAssignedClassSelect(st.assignedClassId || null);
  toggleStaffPayModeFields();

  document.getElementById('staff-modal-title').innerText = t('modal_edit_staff');
  document.getElementById('modal-staff').classList.add('active');
}

async function deleteStaff(id) {
  const confirmed = await askConfirm({
    title: t('btn_delete'),
    message: t('confirm_delete_staff'),
    danger: true
  });
  if (!confirmed) return;

  await runLocked(`del-staff-${id}`, null, async () => {
    try {
      await apiDelete('/api/staff/' + id);
      db.staff = db.staff.filter(s => s.id !== Number(id));
      saveDB();
      renderStaff();
      showToast(t('toast_staff_deleted'), 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

// ================= 7. Smart Attendance Manager =================
function loadAttendance() {
  const dateEl = document.getElementById('attendance-date');
  const classEl = document.getElementById('attendance-class');
  const tbody = document.getElementById('attendance-table-body');
  if (!dateEl || !classEl || !tbody) return;

  const date = dateEl.value;
  const classId = classEl.value;
  if (!date || !classId) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="4">${escapeHtml(t('empty_class_students'))}</td></tr>`;
    return;
  }

  const filteredStudents = db.students.filter(s => (s.classIds || []).includes(parseInt(classId)));
  const savedRecords = (db.attendance[date] && db.attendance[date][classId]) ? db.attendance[date][classId] : {};

  if (filteredStudents.length === 0) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="4">${escapeHtml(t('empty_class_students'))}</td></tr>`;
    return;
  }

  tbody.innerHTML = filteredStudents.map(s => {
    const status = savedRecords[s.id] || '';
    const pct = getAttendancePct(s.id);
    const consAbs = getConsecutiveAbsences(s.id);
    const absAlert = consAbs >= 3
      ? `<span class="consecutive-absence-badge"><i class="fa-solid fa-triangle-exclamation"></i> ${escapeHtml(t('badge_absences_alert', { count: consAbs }))}</span>`
      : '';

    return `<tr class="${status ? '' : 'att-unmarked-row'}">
      <td><strong>${escapeHtml(s.name)}</strong> ${absAlert}</td>
      <td>${renderSessionBadgeHTML(s, parseInt(classId))}</td>
      <td>${pct === null ? `<span style="color:var(--text-muted);font-size:12px;">${escapeHtml(t('badge_no_record'))}</span>` : pct + '%'}</td>
      <td class="attendance-radio-group">
        <label><input type="radio" name="att_${s.id}" value="present" ${status === 'present' ? 'checked' : ''} onchange="autoSaveAttendance()"> ${escapeHtml(t('status_present'))}</label>
        <label><input type="radio" name="att_${s.id}" value="absent" ${status === 'absent' ? 'checked' : ''} onchange="autoSaveAttendance()"> ${escapeHtml(t('status_absent'))}</label>
        <label><input type="radio" name="att_${s.id}" value="late" ${status === 'late' ? 'checked' : ''} onchange="autoSaveAttendance()"> ${escapeHtml(t('status_late'))}</label>
      </td>
    </tr>`;
  }).join('');
}

function markAllPresent() {
  const date = document.getElementById('attendance-date').value;
  const classId = document.getElementById('attendance-class').value;
  if (!date || !classId) return;

  const filteredStudents = db.students.filter(s => (s.classIds || []).includes(parseInt(classId)));
  filteredStudents.forEach(s => {
    const radio = document.querySelector(`input[name="att_${s.id}"][value="present"]`);
    if (radio) radio.checked = true;
  });

  autoSaveAttendance();
}

let attendanceSaveTimer = null;
function autoSaveAttendance() {
  const date = document.getElementById('attendance-date').value;
  const classId = document.getElementById('attendance-class').value;
  if (!date || !classId) return;

  if (!db.attendance[date]) db.attendance[date] = {};
  db.attendance[date][classId] = {};

  const records = {};
  const filteredStudents = db.students.filter(s => (s.classIds || []).includes(parseInt(classId)));
  filteredStudents.forEach(s => {
    const radios = document.getElementsByName(`att_${s.id}`);
    radios.forEach(r => {
      if (r.checked) {
        db.attendance[date][classId][s.id] = r.value;
        records[s.id] = r.value;
      }
    });
  });

  showAutoSaveIndicator('saving');
  if (attendanceSaveTimer) clearTimeout(attendanceSaveTimer);
  attendanceSaveTimer = setTimeout(async () => {
    try {
      const res = await apiPost('/api/attendance', { date, classId: parseInt(classId), records });
      if (res && res.sessionsByStudent) {
        for (const [sid, rem] of Object.entries(res.sessionsByStudent)) {
          const stu = studentsMap.get(Number(sid));
          if (stu) {
            if (!stu.classSessions) stu.classSessions = {};
            stu.classSessions[parseInt(classId)] = Number(rem);
          }
        }
      }
      rebuildCaches();
      renderStudents();
      loadAttendance();
      updateDashboard();
      showAutoSaveIndicator('saved');
    } catch (err) {
      showAutoSaveIndicator('synced');
      showToast(err.message, 'error');
    }
  }, 400);
}

async function saveAttendance() {
  const date = document.getElementById('attendance-date').value;
  const classId = document.getElementById('attendance-class').value;
  if (!date || !classId) return;

  const records = {};
  const filteredStudents = db.students.filter(s => (s.classIds || []).includes(parseInt(classId)));
  filteredStudents.forEach(s => {
    const radios = document.getElementsByName(`att_${s.id}`);
    radios.forEach(r => { if (r.checked) records[s.id] = r.value; });
  });

  if (attendanceSaveTimer) clearTimeout(attendanceSaveTimer);
  try {
    const res = await apiPost('/api/attendance', { date, classId: parseInt(classId), records });
    if (!db.attendance[date]) db.attendance[date] = {};
    db.attendance[date][classId] = records;
    if (res && res.sessionsByStudent) {
      for (const [sid, rem] of Object.entries(res.sessionsByStudent)) {
        const stu = studentsMap.get(Number(sid));
        if (stu) {
          if (!stu.classSessions) stu.classSessions = {};
          stu.classSessions[parseInt(classId)] = Number(rem);
        }
      }
    }
    rebuildCaches();
    renderStudents();
    loadAttendance();
    updateDashboard();
    showAutoSaveIndicator('saved');
    showToast(t('toast_attendance_saved'), 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ================= 8. Smart Multi-Mode QR & Barcode Attendance Scanner =================
let html5QrInstance = null;
let scannerActiveMode = 'camera';
let scannerSoundEnabled = true;
let torchActive = false;
let lastScanLock = { code: '', time: 0 };
let qrSessionLogs = [];
let audioCtx = null;

function playScanSound(kind = 'success') {
  if (!scannerSoundEnabled) return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    const now = audioCtx.currentTime;
    if (kind === 'success') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.setValueAtTime(1174, now + 0.08);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.22);
    } else if (kind === 'warn') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(580, now);
      osc.frequency.setValueAtTime(480, now + 0.12);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.28);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240, now);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    }
  } catch (e) {}
}

function toggleScannerSound() {
  scannerSoundEnabled = !scannerSoundEnabled;
  const cls = scannerSoundEnabled ? 'fa-solid fa-volume-high' : 'fa-solid fa-volume-xmark';
  const icon = document.getElementById('qr-sound-icon');
  if (icon) icon.className = cls;
  const pIcon = document.getElementById('phone-sound-icon');
  if (pIcon) pIcon.className = cls;
}

function renderScannerSessionLog() {
  const countEl = document.getElementById('qr-session-counter');
  const listEl = document.getElementById('qr-session-log-list');
  if (countEl) countEl.innerText = qrSessionLogs.length;
  if (!listEl) return;

  if (qrSessionLogs.length === 0) {
    listEl.innerHTML = `<div style="text-align:center;color:var(--text-muted);padding:10px;">${escapeHtml(t('scanner_log_empty'))}</div>`;
    return;
  }

  listEl.innerHTML = qrSessionLogs.map(item => `
    <div class="qr-log-row">
      <div>
        <strong>${escapeHtml(item.name)}</strong>
        <span style="color:var(--text-muted);font-size:11.5px;margin-inline-start:6px;">(${escapeHtml(item.className)})</span>
      </div>
      <div style="display:flex;align-items:center;gap:6px;">
        ${item.debt > 0 ? `<span class="badge badge-warning">${escapeHtml(formatMoney(item.debt))}</span>` : `<span class="badge badge-success">✓</span>`}
        <span style="font-size:11px;color:var(--text-muted);" dir="ltr">${escapeHtml(item.time)}</span>
      </div>
    </div>
  `).join('');
}

function createSmartHtml5Qrcode(elementId) {
  return new Html5Qrcode(elementId, {
    experimentalFeatures: { useBarCodeDetectorIfSupported: true },
    verbose: false
  });
}

function getResponsiveQrConfig(fps = 14) {
  return {
    fps,
    qrbox: (vw, vh) => {
      const s = Math.max(120, Math.min(200, Math.floor(Math.min(vw, vh) * 0.68)));
      return { width: s, height: s };
    }
  };
}

async function resizeImageToJpegFile(file, maxDim = 1400) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('img_failed'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        canvas.toBlob((blob) => {
          if (!blob) return reject(new Error('blob_failed'));
          resolve(new File([blob], 'qr_scan.jpg', { type: 'image/jpeg' }));
        }, 'image/jpeg', 0.92);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function decodeQRFromImageFileSmart(file) {
  // 1. Try native BarcodeDetector first (ultra fast on Android Chrome)
  if (typeof window.BarcodeDetector !== 'undefined' && typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      const detector = new window.BarcodeDetector({
        formats: ['qr_code', 'code_128', 'code_39', 'ean_13', 'ean_8']
      });
      const codes = await detector.detect(bitmap);
      if (bitmap.close) bitmap.close();
      if (codes && codes.length > 0 && codes[0].rawValue) {
        return String(codes[0].rawValue).trim();
      }
    } catch (e) {}
  }

  // 2. Fallback: resize high-res photo & decode via Html5Qrcode in hidden temp node
  let targetFile = file;
  try {
    targetFile = await resizeImageToJpegFile(file, 1400);
  } catch (e) {}

  let tempEl = document.getElementById('qr-temp-file-decoder');
  if (tempEl) tempEl.remove();
  tempEl = document.createElement('div');
  tempEl.id = 'qr-temp-file-decoder';
  tempEl.style.position = 'fixed';
  tempEl.style.left = '-9999px';
  tempEl.style.top = '-9999px';
  tempEl.style.width = '300px';
  tempEl.style.height = '300px';
  document.body.appendChild(tempEl);

  try {
    const tempScanner = createSmartHtml5Qrcode('qr-temp-file-decoder');
    const decoded = await tempScanner.scanFile(targetFile, false);
    try { tempScanner.clear(); } catch (e) {}
    return String(decoded || '').trim();
  } finally {
    if (tempEl && tempEl.parentNode) tempEl.parentNode.removeChild(tempEl);
  }
}

async function stopActiveCameraStream() {
  torchActive = false;
  const torchBtn = document.getElementById('qr-torch-btn');
  if (torchBtn) torchBtn.style.display = 'none';

  if (html5QrInstance) {
    try {
      if (html5QrInstance.isScanning) {
        await html5QrInstance.stop();
      }
      html5QrInstance.clear();
    } catch (e) {}
  }
}

async function startCameraWithId(cameraId) {
  await stopActiveCameraStream();
  if (typeof Html5Qrcode === 'undefined') return;

  const container = document.getElementById('qr-reader-container');
  if (container) container.innerHTML = '';

  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

  html5QrInstance = createSmartHtml5Qrcode('qr-reader-container');
  const config = getResponsiveQrConfig(14);

  try {
    const constraint = cameraId ? { deviceId: { exact: cameraId } } : { facingMode: 'environment' };
    try {
      await html5QrInstance.start(constraint, config, onQRCodeDecoded, () => {});
    } catch (firstErr) {
      if (cameraId) throw firstErr;
      await html5QrInstance.start({ facingMode: 'user' }, config, onQRCodeDecoded, () => {});
    }
    const laser = document.getElementById('qr-laser-overlay');
    if (laser) laser.style.display = 'block';

    // Check Torch capability
    try {
      const caps = html5QrInstance.getRunningTrackCameraCapabilities();
      const hasTorch = caps && caps.torchFeature && caps.torchFeature().isSupported();
      const torchBtn = document.getElementById('qr-torch-btn');
      if (torchBtn) torchBtn.style.display = hasTorch ? 'inline-flex' : 'none';
    } catch (e) {}
  } catch (err) {
    const laser = document.getElementById('qr-laser-overlay');
    if (laser) laser.style.display = 'none';
    const resBox = document.getElementById('qr-scan-result-box');
    if (resBox) {
      resBox.style.display = 'block';
      resBox.innerHTML = `<div class="scan-feedback-card warn"><i class="fa-solid fa-video-slash"></i> ${escapeHtml(t('err_camera_access'))}</div>`;
    }
  }
}

async function initScannerCameras() {
  if (typeof Html5Qrcode === 'undefined') return;
  const camSelect = document.getElementById('qr-camera-select');
  // Start with primary rear camera immediately (avoids picking ultrawide/macro lens on Android)
  await startCameraWithId(null);
  try {
    const devices = await Html5Qrcode.getCameras();
    if (devices && devices.length > 0 && camSelect) {
      camSelect.innerHTML = `<option value="">${escapeHtml(t('camera_default_label', { index: 1 }))}</option>` +
        devices.map((d, idx) =>
          `<option value="${escapeHtml(d.id)}">${escapeHtml(d.label || t('camera_default_label', { index: idx + 1 }))}</option>`
        ).join('');
    }
  } catch (err) {}
}

async function changeScannerCamera(cameraId) {
  if (scannerActiveMode === 'camera' && cameraId) {
    await startCameraWithId(cameraId);
  }
}

async function toggleCameraTorch() {
  if (!html5QrInstance || !html5QrInstance.isScanning) return;
  try {
    const caps = html5QrInstance.getRunningTrackCameraCapabilities();
    if (caps && caps.torchFeature && caps.torchFeature().isSupported()) {
      torchActive = !torchActive;
      await caps.torchFeature().apply(torchActive);
    }
  } catch (e) {}
}

async function scanQRFromImageFile(event) {
  const file = event.target.files && event.target.files[0];
  if (!file || typeof Html5Qrcode === 'undefined') return;

  try {
    await stopActiveCameraStream();
    const decoded = await decodeQRFromImageFileSmart(file);
    await processScannedQRCode(decoded, true);
  } catch (err) {
    playScanSound('error');
    showToast(t('err_invalid_qr_image'), 'error');
  } finally {
    event.target.value = '';
    if (scannerActiveMode === 'camera') {
      const camId = document.getElementById('qr-camera-select')?.value;
      await startCameraWithId(camId || null);
    }
  }
}

// PC ↔ Phone Pairing Bridge State
let pcPairCode = null;
let pcPairPollTimer = null;
let pcPairLastEventId = 0;
let pcPairReceivedCount = 0;

function stopPCPairPolling() {
  if (pcPairPollTimer) {
    clearInterval(pcPairPollTimer);
    pcPairPollTimer = null;
  }
}

async function onScannerSettingsChanged() {
  if (!pcPairCode) return;
  const clsVal = document.getElementById('qr-scan-class').value;
  const statusVal = document.getElementById('qr-scan-status').value || 'present';
  try {
    await apiPost('/api/scanner/pair/update', {
      code: pcPairCode,
      classId: clsVal ? parseInt(clsVal) : null,
      status: statusVal
    });
  } catch (e) {}
}

async function createPCPairingSession() {
  stopPCPairPolling();
  const btn = document.getElementById('btn-new-pair-code');
  await runLocked('pc-pair-create', btn, async () => {
    try {
      const clsVal = document.getElementById('qr-scan-class').value;
      const statusVal = document.getElementById('qr-scan-status').value || 'present';
      const res = await apiPost('/api/scanner/pair/create', {
        classId: clsVal ? parseInt(clsVal) : null,
        status: statusVal
      });
      pcPairCode = res.code;
      pcPairLastEventId = 0;
      pcPairReceivedCount = 0;

      const codeEl = document.getElementById('pc-pair-code-display');
      if (codeEl) codeEl.innerText = pcPairCode;

      const badge = document.getElementById('pc-pair-status-badge');
      if (badge) {
        badge.innerHTML = `<span class="live-pulse-dot"></span><span>${escapeHtml(t('bridge_waiting_phone'))}</span>`;
      }

      const qrBox = document.getElementById('pc-pair-qr-box');
      if (qrBox) {
        const pairUrl = `${PUBLIC_WEB_URL}/?scanner_pair=${pcPairCode}`;
        renderCrispQRInto(qrBox, pairUrl, 140);
      }

      pcPairPollTimer = setInterval(pollPCPairEvents, 1300);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

async function pollPCPairEvents() {
  if (!pcPairCode || !isAppBooted) return;
  try {
    const res = await apiGet(`/api/scanner/pair/poll?code=${encodeURIComponent(pcPairCode)}&afterId=${pcPairLastEventId}`);
    const events = res.events || [];
    for (const ev of events) {
      if (ev.id > pcPairLastEventId) pcPairLastEventId = ev.id;
      pcPairReceivedCount++;
      if (ev.result && ev.result.success) {
        handleScanResultUI(ev.result, true);
      } else {
        playScanSound('error');
        const resBox = document.getElementById('qr-scan-result-box');
        if (resBox) {
          resBox.style.display = 'block';
          resBox.innerHTML = `<div class="scan-feedback-card err"><strong style="color:var(--danger-text);"><i class="fa-solid fa-circle-xmark"></i> ${escapeHtml((ev.result && ev.result.error) || 'Scan error')}</strong></div>`;
        }
      }
      const badge = document.getElementById('pc-pair-status-badge');
      if (badge) {
        badge.innerHTML = `<span class="live-pulse-dot"></span><span>${escapeHtml(t('bridge_connected', { count: pcPairReceivedCount }))}</span>`;
      }
    }
  } catch (e) {}
}

async function switchScannerMode(mode) {
  scannerActiveMode = mode;
  document.getElementById('tab-qr-camera').classList.toggle('active', mode === 'camera');
  document.getElementById('tab-qr-hardware').classList.toggle('active', mode === 'hardware');
  const bridgeTab = document.getElementById('tab-qr-bridge');
  if (bridgeTab) bridgeTab.classList.toggle('active', mode === 'phone_bridge');

  const camPanel = document.getElementById('qr-camera-panel');
  const hwPanel = document.getElementById('qr-hardware-panel');
  const bridgePanel = document.getElementById('qr-bridge-panel');

  if (mode === 'camera') {
    stopPCPairPolling();
    camPanel.style.display = 'block';
    hwPanel.style.display = 'none';
    if (bridgePanel) bridgePanel.style.display = 'none';
    await initScannerCameras();
  } else if (mode === 'hardware') {
    stopPCPairPolling();
    await stopActiveCameraStream();
    camPanel.style.display = 'none';
    hwPanel.style.display = 'block';
    if (bridgePanel) bridgePanel.style.display = 'none';
    setTimeout(() => document.getElementById('qr-hardware-input')?.focus(), 60);
  } else {
    await stopActiveCameraStream();
    camPanel.style.display = 'none';
    hwPanel.style.display = 'none';
    if (bridgePanel) bridgePanel.style.display = 'block';
    if (!pcPairCode) {
      await createPCPairingSession();
    } else if (!pcPairPollTimer) {
      pcPairPollTimer = setInterval(pollPCPairEvents, 1300);
    }
  }
}

function openQRScannerModal(initialMode = 'camera') {
  populateClassSelects();
  document.getElementById('qr-scan-result-box').style.display = 'none';
  renderScannerSessionLog();
  document.getElementById('modal-qr-scanner').classList.add('active');
  switchScannerMode(initialMode);
}

async function closeQRScannerModal() {
  await stopActiveCameraStream();
  stopPCPairPolling();
  closeModal('modal-qr-scanner');
}

function submitManualQRCode(e) {
  e.preventDefault();
  const input = document.getElementById('qr-hardware-input');
  if (!input) return;
  const code = input.value.trim();
  if (!code) return;
  input.value = '';
  processScannedQRCode(code, true);
  input.focus();
}

function onQRCodeDecoded(decodedText) {
  processScannedQRCode(decodedText, false);
}

function handleScanResultUI(res, fromRemotePhone = false) {
  const resBox = document.getElementById('qr-scan-result-box');
  if (resBox) resBox.style.display = 'block';

  const stu = res.student;

  // Case 1: Duplicate blocked (student already scanned in all classes / requested class today)
  const sepList = currentLang === 'ar' ? '، ' : ', ';
  if (res.duplicateBlocked) {
    playScanSound('warn');
    const names = (res.alreadyAttendedClasses || []).map(c => c.name).join(sepList) || '-';
    if (resBox) {
      resBox.innerHTML = `
        <div class="scan-feedback-card warn">
          <div style="font-size:14.5px;font-weight:900;color:var(--warning-text);margin-bottom:4px;">
            <i class="fa-solid fa-ban"></i> ${escapeHtml(t('scan_dup_blocked_title'))}
          </div>
          <div style="font-size:12.5px;">${escapeHtml(t('scan_dup_blocked_desc', { name: stu.name, classes: names }))}</div>
        </div>
      `;
    }
    return;
  }

  // Case 2: Multi-subject prompt (already attended 1st subject today, has remaining enrolled subjects)
  if (res.needsConfirmation) {
    playScanSound('warn');
    const attendedStr = (res.alreadyAttendedClasses || []).map(c => c.name).join(sepList) || '-';
    const safeQr = escapeHtml(res.qrCode || stu.qr_code || '');
    const btns = (res.remainingClassesToday || []).map(c => `
      <button type="button" class="qr-confirm-class-btn" data-qr="${safeQr}" data-cid="${c.id}" data-remote="${fromRemotePhone ? '1' : '0'}" onclick="confirmSecondSubjectScan(this.dataset.qr, Number(this.dataset.cid), this.dataset.remote === '1')">
        <i class="fa-solid fa-check"></i> ${escapeHtml(t('btn_mark_second_class', { className: c.name }))}
      </button>
    `).join('');
    if (resBox) {
      resBox.innerHTML = `
        <div class="qr-confirm-card">
          <div style="font-size:14px;font-weight:900;margin-bottom:4px;">
            <i class="fa-solid fa-circle-question"></i> ${escapeHtml(t('scan_confirm_multi_title', { name: stu.name, classes: attendedStr }))}
          </div>
          <div style="font-size:12.5px;">${escapeHtml(t('scan_confirm_multi_desc'))}</div>
          <div class="qr-confirm-actions">
            ${btns}
            <button type="button" class="btn btn-secondary btn-sm" onclick="dismissScanConfirmBox()">
              <i class="fa-solid fa-xmark"></i> ${escapeHtml(t('btn_cancel_accidental'))}
            </button>
          </div>
        </div>
      `;
    }
    return;
  }

  // Case 3: Normal recorded attendance
  const recClassId = res.recordedClassId;
  const recClassName = res.recordedClassName || classesMap.get(Number(recClassId))?.name || '-';
  const recDate = res.recordedDate || new Date().toISOString().slice(0, 10);
  const recStatus = res.recordedStatus || 'present';
  const remainingDebt = res.financial ? res.financial.remainingDebt : 0;

  if (!db.attendance[recDate]) db.attendance[recDate] = {};
  if (!db.attendance[recDate][recClassId]) db.attendance[recDate][recClassId] = {};
  db.attendance[recDate][recClassId][stu.id] = recStatus;

  const localStu = studentsMap.get(Number(stu.id));
  if (localStu && res.sessionsByClass) {
    localStu.classSessions = Object.assign({}, localStu.classSessions || {}, res.sessionsByClass);
  }

  rebuildCaches();
  renderStudents();
  updateDashboard();
  if (currentSectionId === 'attendance') loadAttendance();

  playScanSound(res.sessionsExpired || !res.enrolledInSelectedClass ? 'warn' : 'success');

  const badges = [];
  if (fromRemotePhone) {
    badges.push(`<span class="badge badge-info"><i class="fa-solid fa-mobile-screen-button"></i> Phone</span>`);
  }
  if (!res.enrolledInSelectedClass) {
    badges.push(`<span class="badge badge-warning"><i class="fa-solid fa-triangle-exclamation"></i> ${escapeHtml(t('scan_unenrolled_warn', { className: recClassName }))}</span>`);
  }
  if (res.sessionsRemaining !== undefined && res.enrolledInSelectedClass) {
    if (res.sessionsExpired) {
      badges.push(`<span class="session-expired-badge"><i class="fa-solid fa-circle-exclamation"></i> ${escapeHtml(t('session_expired_alert', { count: res.sessionsRemaining }))}</span>`);
    } else {
      badges.push(`<span class="session-ok-badge">${escapeHtml(t('session_left_label', { count: res.sessionsRemaining }))}</span>`);
    }
  }
  if (remainingDebt > 0) {
    badges.push(`<span class="badge badge-danger"><i class="fa-solid fa-coins"></i> ${escapeHtml(t('scan_debt_warn', { amount: formatMoney(remainingDebt) }))}</span>`);
  } else {
    badges.push(`<span class="badge badge-success"><i class="fa-solid fa-check"></i> ${escapeHtml(t('badge_paid_full'))}</span>`);
  }

  const expiredBanner = res.sessionsExpired
    ? `<div class="session-expired-banner"><i class="fa-solid fa-triangle-exclamation"></i> ${escapeHtml(t('session_expired_alert', { count: res.sessionsRemaining }))}</div>`
    : '';

  if (resBox) {
    resBox.innerHTML = `
      <div class="scan-feedback-card ${res.sessionsExpired ? 'err' : (!res.enrolledInSelectedClass ? 'warn' : 'ok')}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
          <strong style="font-size:15px;"><i class="fa-solid fa-circle-check" style="color:var(--success);"></i> ${escapeHtml(t('scan_ok_title', { name: stu.name }))}</strong>
          <span class="badge badge-purple">${escapeHtml(recClassName)}</span>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">${badges.join('')}</div>
        ${expiredBanner}
      </div>
    `;
  }

  const timeStr = new Date().toLocaleTimeString(getLocaleCode(), { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  qrSessionLogs.unshift({
    id: stu.id,
    name: stu.name,
    className: recClassName,
    debt: remainingDebt,
    time: timeStr
  });
  if (qrSessionLogs.length > 30) qrSessionLogs.pop();
  renderScannerSessionLog();
}

function dismissScanConfirmBox() {
  const resBox = document.getElementById('qr-scan-result-box');
  if (resBox) resBox.style.display = 'none';
}

async function confirmSecondSubjectScan(qrCode, classId, fromRemotePhone = false) {
  const scanStatus = document.getElementById('qr-scan-status')?.value || 'present';
  const date = new Date().toISOString().slice(0, 10);
  try {
    const res = await apiPost('/api/attendance/qr-scan', {
      qrCode,
      classId,
      confirmClassId: classId,
      date,
      status: scanStatus
    });
    handleScanResultUI(res, fromRemotePhone);
  } catch (err) {
    playScanSound('error');
    showToast(err.message, 'error');
  }
}

async function processScannedQRCode(decodedText, bypassCooldown = false) {
  const cleanCode = String(decodedText || '').trim();
  if (!cleanCode) return;

  const now = Date.now();
  if (!bypassCooldown && lastScanLock.code === cleanCode && (now - lastScanLock.time) < 3500) {
    return;
  }
  lastScanLock = { code: cleanCode, time: now };

  const selectedClassVal = document.getElementById('qr-scan-class').value;
  const scanStatus = document.getElementById('qr-scan-status').value || 'present';
  const date = getLocalTodayStr();
  const resBox = document.getElementById('qr-scan-result-box');
  if (resBox) resBox.style.display = 'block';

  try {
    const payload = { qrCode: cleanCode, date, status: scanStatus };
    if (selectedClassVal) payload.classId = parseInt(selectedClassVal);
    const res = await apiPost('/api/attendance/qr-scan', payload);
    handleScanResultUI(res, false);
  } catch (err) {
    if (!navigator.onLine || (err && err.message === t('err_network'))) {
      queueOfflineQRScan(payload);
      playScanSound('warn');
      if (resBox) {
        resBox.innerHTML = `<div class="scan-feedback-card warn"><strong><i class="fa-solid fa-cloud-arrow-up"></i> ${escapeHtml(t('toast_offline_queued'))}</strong></div>`;
      }
      return;
    }
    playScanSound('error');
    if (resBox) {
      resBox.innerHTML = `<div class="scan-feedback-card err"><strong style="color:var(--danger-text);"><i class="fa-solid fa-circle-xmark"></i> ${escapeHtml(err.message)}</strong></div>`;
    }
  }
}

// ================= 8b. Full-Screen Handheld Phone Wireless Barcode Scanner Mode =================
let phoneQrInstance = null;
let phonePairCode = '';
let phoneScanCount = 0;
let phoneTorchActive = false;
let phoneLastLock = { code: '', time: 0 };

function updatePhonePairBadge(text, isPaired = false) {
  const badge = document.getElementById('phone-pair-badge');
  if (!badge) return;
  badge.innerText = text;
  badge.classList.toggle('paired', isPaired);
}

function showPhoneFeedback(html, kind = 'ok') {
  const box = document.getElementById('phone-scan-feedback');
  if (!box) return;
  box.style.display = 'block';
  box.className = `phone-scan-feedback ${kind}`;
  box.innerHTML = html;
}

async function stopPhoneCameraStream() {
  phoneTorchActive = false;
  const torchBtn = document.getElementById('phone-torch-btn');
  if (torchBtn) torchBtn.style.display = 'none';
  if (phoneQrInstance) {
    try {
      if (phoneQrInstance.isScanning) await phoneQrInstance.stop();
      phoneQrInstance.clear();
    } catch (e) {}
  }
}

async function startPhoneCameraWithId(cameraId) {
  await stopPhoneCameraStream();
  if (typeof Html5Qrcode === 'undefined') return;
  const container = document.getElementById('phone-scanner-reader');
  if (container) container.innerHTML = '';

  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

  phoneQrInstance = createSmartHtml5Qrcode('phone-scanner-reader');
  const config = getResponsiveQrConfig(15);

  try {
    const constraint = cameraId ? { deviceId: { exact: cameraId } } : { facingMode: 'environment' };
    try {
      await phoneQrInstance.start(constraint, config, onPhoneQRDecoded, () => {});
    } catch (firstErr) {
      if (cameraId) throw firstErr;
      await phoneQrInstance.start({ facingMode: 'user' }, config, onPhoneQRDecoded, () => {});
    }
    const laser = document.getElementById('phone-laser-overlay');
    if (laser) laser.style.display = 'block';
    try {
      const caps = phoneQrInstance.getRunningTrackCameraCapabilities();
      const hasTorch = caps && caps.torchFeature && caps.torchFeature().isSupported();
      const torchBtn = document.getElementById('phone-torch-btn');
      if (torchBtn) torchBtn.style.display = hasTorch ? 'inline-flex' : 'none';
    } catch (e) {}
  } catch (err) {
    const laser = document.getElementById('phone-laser-overlay');
    if (laser) laser.style.display = 'none';
    showPhoneFeedback(`<i class="fa-solid fa-video-slash"></i> ${escapeHtml(t('err_camera_access'))}`, 'warn');
  }
}

async function initPhoneCameras() {
  if (typeof Html5Qrcode === 'undefined') return;
  const camSel = document.getElementById('phone-camera-select');
  // Start immediately with primary rear camera (prevents picking ultrawide/macro lens on Android)
  await startPhoneCameraWithId(null);
  try {
    const devices = await Html5Qrcode.getCameras();
    if (devices && devices.length > 0 && camSel) {
      camSel.innerHTML = `<option value="">${escapeHtml(t('camera_default_label', { index: 1 }))}</option>` +
        devices.map((d, i) => `<option value="${escapeHtml(d.id)}">${escapeHtml(d.label || t('camera_default_label', { index: i + 1 }))}</option>`).join('');
    }
  } catch (e) {}
}

async function changePhoneScannerCamera(camId) {
  if (camId) await startPhoneCameraWithId(camId);
}

async function togglePhoneScannerTorch() {
  if (!phoneQrInstance || !phoneQrInstance.isScanning) return;
  try {
    const caps = phoneQrInstance.getRunningTrackCameraCapabilities();
    if (caps && caps.torchFeature && caps.torchFeature().isSupported()) {
      phoneTorchActive = !phoneTorchActive;
      await caps.torchFeature().apply(phoneTorchActive);
    }
  } catch (e) {}
}

async function openPhoneScannerMode(isPublic = false, presetCode = '') {
  const overlay = document.getElementById('phone-scanner-overlay');
  if (!overlay) return;
  overlay.style.display = 'flex';
  phoneScanCount = 0;
  const countEl = document.getElementById('phone-scan-count');
  if (countEl) countEl.innerText = '0';
  document.getElementById('phone-scan-feedback').style.display = 'none';

  const autoBtn = document.getElementById('btn-phone-autoconnect');
  if (autoBtn) autoBtn.style.display = (!isPublic && isAppBooted) ? 'inline-flex' : 'none';

  if (presetCode) {
    const input = document.getElementById('phone-pair-code-input');
    if (input) input.value = presetCode;
    await connectPhoneWithCode(presetCode);
  } else if (!phonePairCode) {
    updatePhonePairBadge((!isPublic && isAppBooted) ? t('lbl_direct_scan_mode') : t('phone_not_paired'), false);
  }

  await initPhoneCameras();
}

async function closePhoneScannerMode() {
  await stopPhoneCameraStream();
  const overlay = document.getElementById('phone-scanner-overlay');
  if (overlay) overlay.style.display = 'none';
}

async function autoConnectPhoneToPC() {
  const btn = document.getElementById('btn-phone-autoconnect');
  await runLocked('phone-autoconnect', btn, async () => {
    try {
      const res = await apiGet('/api/scanner/pair/active');
      if (res && res.active && res.session && res.session.code) {
        const input = document.getElementById('phone-pair-code-input');
        if (input) input.value = res.session.code;
        await connectPhoneWithCode(res.session.code);
      } else {
        showToast(t('toast_no_active_pair'), 'warning', 4500);
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

async function connectPhoneWithCode(forcedCode = '') {
  const raw = String(forcedCode || document.getElementById('phone-pair-code-input')?.value || '').trim();
  if (!/^\d{6}$/.test(raw)) {
    showToast(t('phone_pair_invalid'), 'warning');
    return;
  }

  const btn = document.getElementById('btn-phone-pair-submit');
  await runLocked('phone-pair-verify', btn, async () => {
    try {
      const res = await apiGet(`/api/scanner/pair/verify?code=${encodeURIComponent(raw)}`);
      phonePairCode = res.code;
      const label = res.className ? `${res.organizationName} • ${res.className}` : res.organizationName;
      updatePhonePairBadge(t('phone_paired_to', { org: label }), true);
      showPhoneFeedback(`<i class="fa-solid fa-link"></i> ${escapeHtml(t('toast_phone_paired'))}`, 'ok');
      playScanSound('success');
      if (navigator.vibrate) navigator.vibrate([70, 40, 70]);
    } catch (err) {
      playScanSound('error');
      showPhoneFeedback(`<i class="fa-solid fa-circle-xmark"></i> ${escapeHtml(err.message)}`, 'err');
    }
  });
}

function submitPhoneManualCode(e) {
  e.preventDefault();
  const input = document.getElementById('phone-manual-code-input');
  if (!input) return;
  const val = input.value.trim();
  if (!val) return;
  input.value = '';
  processPhoneDecodedCode(val, true);
}

function onPhoneQRDecoded(decodedText) {
  processPhoneDecodedCode(decodedText, false);
}

async function confirmPhoneSecondSubject(qrCode, classId) {
  const date = new Date().toISOString().slice(0, 10);
  try {
    let res;
    if (phonePairCode) {
      res = await apiPost('/api/scanner/pair/push', { code: phonePairCode, qrCode, confirmClassId: classId, date });
    } else if (isAppBooted) {
      res = await apiPost('/api/attendance/qr-scan', { qrCode, classId, confirmClassId: classId, date, status: 'present' });
    } else {
      return;
    }
    renderPhoneScanResponse(res);
  } catch (err) {
    playScanSound('error');
    showPhoneFeedback(`<i class="fa-solid fa-circle-xmark"></i> ${escapeHtml(err.message)}`, 'err');
  }
}

function dismissPhoneConfirm() {
  const box = document.getElementById('phone-scan-feedback');
  if (box) box.style.display = 'none';
}

function renderPhoneScanResponse(res) {
  const stu = res.student;
  const sepList = currentLang === 'ar' ? '، ' : ', ';
  if (res.duplicateBlocked) {
    playScanSound('warn');
    if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
    const names = (res.alreadyAttendedClasses || []).map(c => c.name).join(sepList) || '-';
    showPhoneFeedback(
      `<div><i class="fa-solid fa-ban"></i> ${escapeHtml(t('scan_dup_blocked_title'))}</div><div style="font-size:12px;margin-top:4px;">${escapeHtml(t('scan_dup_blocked_desc', { name: stu.name, classes: names }))}</div>`,
      'warn'
    );
    return;
  }

  if (res.needsConfirmation) {
    playScanSound('warn');
    if (navigator.vibrate) navigator.vibrate([90, 50, 90]);
    const attendedStr = (res.alreadyAttendedClasses || []).map(c => c.name).join(sepList) || '-';
    const safeQr = escapeHtml(res.qrCode || stu.qr_code || '');
    const btns = (res.remainingClassesToday || []).map(c => `
      <button type="button" class="qr-confirm-class-btn" style="margin:4px;" data-qr="${safeQr}" data-cid="${c.id}" onclick="confirmPhoneSecondSubject(this.dataset.qr, Number(this.dataset.cid))">
        ${escapeHtml(t('btn_mark_second_class', { className: c.name }))}
      </button>
    `).join('');
    showPhoneFeedback(
      `<div>${escapeHtml(t('scan_confirm_multi_title', { name: stu.name, classes: attendedStr }))}</div>` +
      `<div style="font-size:12px;margin:4px 0 8px;">${escapeHtml(t('scan_confirm_multi_desc'))}</div>` +
      `<div>${btns}<button type="button" class="btn btn-secondary btn-sm" style="margin:4px;" onclick="dismissPhoneConfirm()">${escapeHtml(t('btn_cancel_accidental'))}</button></div>`,
      'warn'
    );
    return;
  }

  phoneScanCount++;
  const countEl = document.getElementById('phone-scan-count');
  if (countEl) countEl.innerText = String(phoneScanCount);

  const debt = res.financial ? res.financial.remainingDebt : 0;
  const warnFlag = res.sessionsExpired || !res.enrolledInSelectedClass;

  playScanSound(warnFlag ? 'warn' : 'success');
  if (navigator.vibrate) navigator.vibrate(warnFlag ? [120, 60, 120] : 80);

  const extra = [];
  if (res.recordedClassName) extra.push(escapeHtml(res.recordedClassName));
  if (res.sessionsRemaining !== undefined && res.enrolledInSelectedClass) {
    extra.push(res.sessionsExpired
      ? `<span style="color:#fecaca;font-weight:900;">${escapeHtml(t('session_expired_alert', { count: res.sessionsRemaining }))}</span>`
      : escapeHtml(t('session_left_label', { count: res.sessionsRemaining })));
  }
  if (debt > 0) extra.push(`⚠️ ${escapeHtml(formatMoney(debt))}`);

  showPhoneFeedback(
    `<div>${escapeHtml(t('scan_ok_title', { name: stu.name }))}</div><div style="font-size:12px;margin-top:4px;">${extra.join(' • ')}</div>`,
    res.sessionsExpired ? 'err' : (warnFlag ? 'warn' : 'ok')
  );
}

async function processPhoneDecodedCode(decodedText, bypassCooldown = false) {
  const clean = String(decodedText || '').trim();
  if (!clean) return;

  const now = Date.now();
  if (!bypassCooldown && phoneLastLock.code === clean && (now - phoneLastLock.time) < 3000) return;
  phoneLastLock = { code: clean, time: now };

  const pairMatch = clean.match(/[?&]scanner_pair=(\d{6})/);
  if (pairMatch) {
    document.getElementById('phone-pair-code-input').value = pairMatch[1];
    await connectPhoneWithCode(pairMatch[1]);
    return;
  }
  if (/^\d{6}$/.test(clean)) {
    document.getElementById('phone-pair-code-input').value = clean;
    await connectPhoneWithCode(clean);
    return;
  }

  const date = new Date().toISOString().slice(0, 10);
  try {
    let res;
    if (phonePairCode) {
      res = await apiPost('/api/scanner/pair/push', { code: phonePairCode, qrCode: clean, date });
    } else if (isAppBooted) {
      res = await apiPost('/api/attendance/qr-scan', { qrCode: clean, date, status: 'present' });
    } else {
      showPhoneFeedback(`<i class="fa-solid fa-link-slash"></i> ${escapeHtml(t('phone_pair_invalid'))}`, 'warn');
      playScanSound('warn');
      return;
    }
    renderPhoneScanResponse(res);
  } catch (err) {
    playScanSound('error');
    if (navigator.vibrate) navigator.vibrate([180, 60, 180]);
    showPhoneFeedback(`<i class="fa-solid fa-circle-xmark"></i> ${escapeHtml(err.message)}`, 'err');
  }
}

// ================= 9. Parent Portal Lookup (Inside Dashboard & Public Login Screen + Live Camera Scan) =================
let parentPortalPublicMode = false;
let parentQrScanner = null;

async function stopParentPortalCamera() {
  const wrap = document.getElementById('parent-qr-camera-wrap');
  if (wrap) wrap.style.display = 'none';
  if (parentQrScanner) {
    try {
      if (parentQrScanner.isScanning) await parentQrScanner.stop();
      parentQrScanner.clear();
    } catch (e) {}
    parentQrScanner = null;
  }
}

async function toggleParentPortalCamera() {
  const wrap = document.getElementById('parent-qr-camera-wrap');
  if (!wrap) return;
  if (wrap.style.display === 'block') {
    await stopParentPortalCamera();
    return;
  }
  if (typeof Html5Qrcode === 'undefined') {
    showToast(t('err_camera_access'), 'error');
    return;
  }

  wrap.style.display = 'block';
  const container = document.getElementById('parent-qr-reader');
  if (container) container.innerHTML = '';

  // Wait for browser layout so #parent-qr-reader has real rendered width
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

  parentQrScanner = createSmartHtml5Qrcode('parent-qr-reader');
  const config = getResponsiveQrConfig(14);
  const onSuccess = async (decodedText) => {
    playScanSound('success');
    if (navigator.vibrate) navigator.vibrate(70);
    await stopParentPortalCamera();
    const input = document.getElementById('parent-lookup-input');
    if (input) input.value = String(decodedText || '').trim();
    await executeParentLookup();
  };

  try {
    try {
      await parentQrScanner.start({ facingMode: 'environment' }, config, onSuccess, () => {});
    } catch (firstErr) {
      await parentQrScanner.start({ facingMode: 'user' }, config, onSuccess, () => {});
    }
  } catch (err) {
    await stopParentPortalCamera();
    showToast(t('err_camera_access'), 'warning', 4500);
  }
}

async function scanParentQRFromImage(event) {
  const file = event.target.files && event.target.files[0];
  if (!file || typeof Html5Qrcode === 'undefined') return;
  try {
    await stopParentPortalCamera();
    const decoded = await decodeQRFromImageFileSmart(file);
    playScanSound('success');
    const input = document.getElementById('parent-lookup-input');
    if (input) input.value = String(decoded || '').trim();
    await executeParentLookup();
  } catch (err) {
    playScanSound('error');
    showToast(t('err_invalid_qr_image'), 'error');
  } finally {
    event.target.value = '';
  }
}

function openParentPortalModal(isPublic = false) {
  parentPortalPublicMode = !!isPublic;
  const orgGroup = document.getElementById('parent-org-username-group');
  if (orgGroup) {
    orgGroup.style.display = isPublic ? 'block' : 'none';
  }
  stopParentPortalCamera();
  document.getElementById('parent-lookup-input').value = '';
  document.getElementById('parent-portal-results').style.display = 'none';
  document.getElementById('modal-parent-portal').classList.add('active');
}

async function closeParentPortalModal() {
  await stopParentPortalCamera();
  closeModal('modal-parent-portal');
}

async function executeParentLookup() {
  const rawQuery = document.getElementById('parent-lookup-input').value.trim();
  const resBox = document.getElementById('parent-portal-results');
  if (!rawQuery) return;

  resBox.style.display = 'block';

  if (!parentPortalPublicMode && isAppBooted) {
    const q = rawQuery.toLowerCase();
    const student = db.students.find(s =>
      s.name.toLowerCase().includes(q) ||
      (s.phone && s.phone.includes(q)) ||
      (s.qrCode && s.qrCode.toLowerCase() === q) ||
      String(s.id) === q
    );

    if (!student) {
      resBox.innerHTML = `<p style="color:var(--danger);font-weight:bold;text-align:center;padding:18px;">${escapeHtml(t('parent_not_found'))}</p>`;
      return;
    }

    const fee = getStudentTotalFee(student);
    const paid = getStudentPaidTotal(student.id);
    const debt = fee === null ? 0 : Math.max(0, fee - paid);
    const pct = getAttendancePct(student.id);
    const stat = attendanceStatsByStudent.get(String(student.id));
    const recentHistory = stat ? stat.history.slice(-8).reverse() : [];

    const sessionsSummary = (student.classIds || []).map(cid => ({
      classId: cid,
      className: classesMap.get(cid)?.name || `#${cid}`,
      sessionsRemaining: (student.classSessions && student.classSessions[cid] !== undefined) ? Number(student.classSessions[cid]) : 4
    }));
    const stuGrades = (db.grades || []).filter(g => Number(g.student_id) === Number(student.id)).slice(0, 10);

    renderParentPortalCard(resBox, {
      orgName: db.orgName,
      orgLogo: db.orgLogo,
      name: student.name,
      parent: student.parent,
      classes: getClassNames(student.classIds),
      totalFee: fee,
      totalPaid: paid,
      remainingDebt: debt,
      attendancePct: pct,
      attendanceRecords: recentHistory,
      sessionsSummary,
      grades: stuGrades
    });
    return;
  }

  const orgUsername = document.getElementById('parent-org-username')?.value.trim() || '';
  const phoneLast4 = document.getElementById('parent-phone4-input')?.value.trim() || '';
  const btn = document.getElementById('parent-lookup-btn');
  await runLocked('parent-lookup', btn, async () => {
    try {
      const headers = { 'Content-Type': 'application/json' };
      const resp = await fetch(API_BASE + '/api/parent/lookup', {
        method: 'POST', headers, credentials: 'include',
        body: JSON.stringify({ query: rawQuery, orgUsername, phoneLast4 })
      });
      const data = await resp.json().catch(() => ({}));
      if (data && data.requiresPhoneLast4) {
        const g = document.getElementById('parent-phone4-group');
        if (g) g.style.display = 'block';
        document.getElementById('parent-phone4-input')?.focus();
        resBox.innerHTML = `<p style="color:var(--warning-text);font-weight:bold;text-align:center;padding:14px;">${escapeHtml(data.error)}</p>`;
        return;
      }
      if (!resp.ok || data.success === false) throw new Error(data.error || t('parent_not_found'));
      const g = document.getElementById('parent-phone4-group');
      if (g) g.style.display = 'none';
      const st = data.student;
      renderParentPortalCard(resBox, {
        orgName: data.organizationName,
        orgLogo: data.organizationLogo || '',
        name: st.name,
        parent: st.parent,
        classes: st.classes || [],
        totalFee: st.totalFee,
        totalPaid: st.totalPaid,
        remainingDebt: st.remainingDebt,
        attendancePct: st.attendancePct,
        attendanceRecords: st.attendanceRecords || [],
        sessionsSummary: st.sessionsSummary || [],
        grades: st.grades || []
      });
    } catch (err) {
      resBox.innerHTML = `<p style="color:var(--danger);font-weight:bold;text-align:center;padding:18px;">${escapeHtml(err.message || t('parent_not_found'))}</p>`;
    }
  });
}

function renderParentPortalCard(container, info) {
  const sep = currentLang === 'ar' ? '، ' : ', ';
  const statusMap = {
    present: `<span class="badge badge-success">${escapeHtml(t('status_present'))}</span>`,
    late: `<span class="badge badge-warning">${escapeHtml(t('status_late'))}</span>`,
    absent: `<span class="badge badge-danger">${escapeHtml(t('status_absent'))}</span>`
  };

  const historyHtml = (info.attendanceRecords && info.attendanceRecords.length > 0)
    ? `<div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border-color);">
        <strong style="font-size:12.5px;color:var(--text-muted);display:block;margin-bottom:8px;">${escapeHtml(t('parent_recent_sessions'))}</strong>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${info.attendanceRecords.slice(0, 10).map(r => `
            <div style="background:var(--card-bg);border:1px solid var(--border-color);border-radius:8px;padding:4px 9px;font-size:12px;display:inline-flex;align-items:center;gap:6px;">
              <span dir="ltr">${escapeHtml(r.date)}</span> ${statusMap[r.status] || ''}
            </div>
          `).join('')}
        </div>
      </div>`
    : '';

  const sessionsHtml = (info.sessionsSummary && info.sessionsSummary.length > 0)
    ? `<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border-color);">
        <strong style="font-size:12.5px;color:var(--text-muted);display:block;margin-bottom:6px;">${escapeHtml(t('parent_sessions_title'))}</strong>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${info.sessionsSummary.map(ss => ss.sessionsRemaining <= 0
            ? `<span class="session-expired-badge">${escapeHtml(ss.className)}: ${escapeHtml(t('session_expired_alert', { count: ss.sessionsRemaining }))}</span>`
            : `<span class="session-ok-badge">${escapeHtml(ss.className)}: ${escapeHtml(t('session_left_label', { count: ss.sessionsRemaining }))}</span>`
          ).join('')}
        </div>
      </div>`
    : '';

  const gradesHtml = (info.grades && info.grades.length > 0)
    ? `<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border-color);">
        <strong style="font-size:12.5px;color:var(--text-muted);display:block;margin-bottom:6px;">${escapeHtml(t('parent_grades_title'))}</strong>
        ${info.grades.slice(0, 6).map(g => `
          <div class="grade-item-card">
            <div>
              <strong style="font-size:13px;">${escapeHtml(g.title)} ${g.class_name ? `<small style="color:var(--text-muted);">(${escapeHtml(g.class_name)})</small>` : ''}</strong>
              ${g.note ? `<div style="font-size:12px;color:var(--text-muted);margin-top:2px;">${escapeHtml(g.note)}</div>` : ''}
            </div>
            <span class="badge badge-purple" style="font-size:12.5px;">${escapeHtml(g.score)}</span>
          </div>
        `).join('')}
      </div>`
    : '';

  const logoBadge = info.orgLogo
    ? `<img src="${escapeHtml(info.orgLogo)}" alt="Logo" style="width:32px;height:32px;border-radius:8px;object-fit:cover;border:1px solid var(--border-color);">`
    : '';

  container.innerHTML = `
    <div style="background:var(--card-subtle);border:1px solid var(--border-color);border-radius:12px;padding:18px;margin-top:10px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
        <div style="display:flex;align-items:center;gap:9px;">
          ${logoBadge}
          <h4 style="color:var(--primary);font-size:16px;">${escapeHtml(t('parent_card_header', { name: info.name }))}</h4>
        </div>
        ${info.orgName ? `<span class="badge badge-purple">${escapeHtml(info.orgName)}</span>` : ''}
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:10px;font-size:13.5px;">
        <p><strong>${escapeHtml(t('th_parent_name'))}:</strong> ${escapeHtml(info.parent || '-')}</p>
        <p><strong>${escapeHtml(t('th_classes'))}:</strong> ${escapeHtml((info.classes || []).join(sep) || t('badge_no_class'))}</p>
        <p><strong>${escapeHtml(t('th_attendance_pct'))}:</strong> <span class="badge ${info.attendancePct >= 75 ? 'badge-success' : 'badge-warning'}">${info.attendancePct !== null && info.attendancePct !== undefined ? info.attendancePct + '%' : escapeHtml(t('badge_no_record'))}</span></p>
        <p><strong>${escapeHtml(t('th_total_fee'))}:</strong> ${info.totalFee !== null && info.totalFee !== undefined ? escapeHtml(formatMoney(info.totalFee)) : escapeHtml(t('badge_unknown'))}</p>
        <p><strong>${escapeHtml(t('th_paid'))}:</strong> <span style="color:var(--success);font-weight:bold;">${escapeHtml(formatMoney(info.totalPaid || 0))}</span></p>
        <p><strong>${escapeHtml(t('th_remaining_debt'))}:</strong> <span style="color:${(info.remainingDebt || 0) > 0 ? 'var(--danger)' : 'var(--success)'};font-weight:bold;">${escapeHtml(formatMoney(info.remainingDebt || 0))}</span></p>
      </div>
      ${sessionsHtml}
      ${gradesHtml}
      ${historyHtml}
    </div>
  `;
}

// ================= 10. Finance & Official Receipts =================
function renderFinance() {
  const tbody = document.getElementById('finance-table-body');
  if (!tbody) return;

  const search = (document.getElementById('finance-search')?.value || '').trim().toLowerCase();
  const typeFilter = document.getElementById('finance-filter-type')?.value || 'all';

  const sorted = db.transactions.slice().sort((a, b) => b.id - a.id);
  const filtered = sorted.filter(tr => {
    if (typeFilter !== 'all' && tr.type !== typeFilter) return false;
    if (search) {
      const stuName = tr.studentId ? (studentsMap.get(tr.studentId)?.name || '') : '';
      const hay = `${stuName} ${tr.notes || ''} ${tr.date || ''}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  let sumInc = 0, sumExp = 0;
  filtered.forEach(tr => {
    if (tr.type === 'income') sumInc += tr.amount;
    else sumExp += tr.amount;
  });

  const incPill = document.getElementById('fin-sum-income');
  const expPill = document.getElementById('fin-sum-expense');
  const netPill = document.getElementById('fin-sum-net');
  if (incPill) incPill.innerText = t('fin_pill_income', { amount: formatMoney(sumInc) });
  if (expPill) expPill.innerText = t('fin_pill_expense', { amount: formatMoney(sumExp) });
  if (netPill) netPill.innerText = t('fin_pill_net', { amount: formatMoney(sumInc - sumExp) });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="7">${escapeHtml(t('empty_finance'))}</td></tr>`;
    return;
  }

  const isAdmin = getRole() === 'admin';
  tbody.innerHTML = filtered.map(tr => {
    const studentName = tr.studentId ? (studentsMap.get(tr.studentId)?.name || t('deleted_student_ref')) : '-';
    return `<tr>
      <td dir="ltr">${escapeHtml(tr.date)}</td>
      <td><span class="badge ${tr.type === 'income' ? 'badge-success' : 'badge-danger'}">${escapeHtml(tr.type === 'income' ? t('type_income_badge') : t('type_expense_badge'))}</span></td>
      <td>${tr.type === 'income' ? escapeHtml(studentName) : escapeHtml(tr.notes || '-')}</td>
      <td><strong>${escapeHtml(formatMoney(tr.amount))}</strong></td>
      <td>${escapeHtml(tr.notes || '-')}</td>
      <td class="actions-cell">${tr.type === 'income' ? `<button class="btn btn-secondary btn-sm" onclick="printReceipt(${tr.id})"><i class="fa-solid fa-print"></i> ${escapeHtml(t('th_receipt'))}</button> <button class="btn btn-whatsapp btn-sm" onclick="sendReceiptWhatsApp(${tr.id})" title="WhatsApp"><i class="fa-brands fa-whatsapp"></i></button>` : '-'}</td>
      <td>${isAdmin ? `<button class="btn btn-danger btn-sm" onclick="deleteTransaction(${tr.id})" title="${escapeHtml(t('btn_delete'))}"><i class="fa-solid fa-trash"></i></button>` : '-'}</td>
    </tr>`;
  }).join('');
}

function openTransactionModal() {
  const select = document.getElementById('trans-student');
  select.innerHTML = `<option value="">${escapeHtml(t('opt_select_student_ph'))}</option>` +
    db.students.map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join('');
  const clsSel = document.getElementById('trans-class');
  if (clsSel) {
    clsSel.innerHTML = `<option value="">—</option>` + db.classes.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
  }
  document.getElementById('form-transaction').reset();
  toggleTransStudentSelect();
  document.getElementById('modal-transaction').classList.add('active');
}

function toggleTransStudentSelect() {
  const type = document.getElementById('trans-type').value;
  document.getElementById('trans-student-group').style.display = type === 'income' ? 'block' : 'none';
  const cg = document.getElementById('trans-class-group');
  if (cg) cg.style.display = type === 'income' ? 'block' : 'none';
  const catg = document.getElementById('trans-category-group');
  if (catg) catg.style.display = type === 'expense' ? 'block' : 'none';
}

async function saveTransaction(e) {
  e.preventDefault();
  const type = document.getElementById('trans-type').value;
  const amount = parseFloat(document.getElementById('trans-amount').value) || 0;
  const studentId = type === 'income' ? (parseInt(document.getElementById('trans-student').value) || null) : null;

  if (type === 'income' && !studentId) {
    showToast(t('err_select_student_income'), 'warning');
    return;
  }

  const classIdVal = type === 'income' ? (document.getElementById('trans-class')?.value || '') : '';
  const category = type === 'expense' ? (document.getElementById('trans-category')?.value || 'general') : 'tuition';
  const payload = {
    date: getLocalTodayStr(),
    type,
    studentId,
    classId: classIdVal ? parseInt(classIdVal) : null,
    category,
    amount,
    notes: document.getElementById('trans-notes').value.trim()
  };

  const btn = e.target.querySelector('button[type="submit"]');
  await runLocked('save-trans', btn, async () => {
    try {
      const saveRes = await apiPost('/api/finance', payload);
      if (saveRes && saveRes.transaction) {
        const tr = saveRes.transaction;
        db.transactions.unshift({
          id: Number(tr.id), date: tr.date, type: tr.type,
          studentId: tr.student_id ? Number(tr.student_id) : null,
          amount: Number(tr.amount) || 0, notes: tr.notes || ''
        });
      }
      saveDB();
      renderFinance();
      renderStudents();
      closeModal('modal-transaction');

      if (type === 'income') {
        const wantPrint = await askConfirm({
          title: t('th_receipt'),
          message: t('confirm_print_receipt_now'),
          danger: false
        });
        if (wantPrint) printReceipt(saveRes.id);
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

async function printReceipt(transId) {
  const tr = db.transactions.find(x => x.id === transId);
  if (!tr) return;
  const student = tr.studentId ? studentsMap.get(tr.studentId) : null;

  document.getElementById('receipt-id').innerText = `#${tr.id}`;
  document.getElementById('receipt-date').innerText = tr.date;
  document.getElementById('receipt-student').innerText = student ? student.name : (tr.notes || t('deleted_student_ref'));
  document.getElementById('receipt-amount').innerText = formatMoney(tr.amount);
  document.getElementById('receipt-notes').innerText = tr.notes || t('receipt_default_note');
  document.getElementById('receipt-terms').innerHTML = escapeHtml(db.settings.receiptTerms).replace(/\n/g, '<br>');

  const qrSlot = document.getElementById('receipt-verify-qr');
  if (qrSlot) {
    const verifyText = `MASEER-REC-${db.orgId || 0}-${tr.id}-${tr.date}-${tr.amount}`;
    const dataUrl = await generateQRCodeDataURL(verifyText, 140, '#000000');
    qrSlot.innerHTML = dataUrl
      ? `<img src="${dataUrl}" width="78" height="78" alt="QR" style="image-rendering:pixelated;"><span>${escapeHtml(verifyText)}</span>`
      : '';
  }

  document.body.classList.remove('printing-qr-cards', 'printing-event', 'printing-certificate', 'printing-thermal-80', 'printing-thermal-58');
  document.body.classList.add('printing-receipt');
  if (db.settings.receiptFormat === 'thermal80') document.body.classList.add('printing-thermal-80');
  else if (db.settings.receiptFormat === 'thermal58') document.body.classList.add('printing-thermal-58');
  window.print();
}

function sendReceiptWhatsApp(transId) {
  const tr = db.transactions.find(x => x.id === transId);
  if (!tr) return;
  const stu = tr.studentId ? studentsMap.get(tr.studentId) : null;
  const phone = stu && !stu.isPhoneNA ? normalizeWhatsAppPhone(stu.phone) : null;
  const msg = t('wa_receipt_msg', {
    amount: formatMoney(tr.amount),
    date: tr.date,
    name: stu ? stu.name : '-',
    org: db.orgName || 'Maseer',
    id: tr.id
  });
  const url = phone
    ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
    : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  window.open(url, '_blank');
}

window.addEventListener('afterprint', () => {
  document.body.classList.remove('printing-receipt', 'printing-qr-cards', 'printing-event', 'printing-certificate', 'printing-thermal-80', 'printing-thermal-58');
});

async function deleteTransaction(id) {
  const confirmed = await askConfirm({
    title: t('btn_delete'),
    message: t('confirm_delete_trans'),
    danger: true
  });
  if (!confirmed) return;

  await runLocked(`del-trans-${id}`, null, async () => {
    try {
      await apiDelete('/api/finance/' + id);
      db.transactions = db.transactions.filter(tr => tr.id !== Number(id));
      saveDB();
      renderFinance();
      renderStudents();
      showToast(t('toast_trans_deleted'), 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

// ================= 11. Deleted Debts Archive (Collect, Restore, WhatsApp, Delete) =================
function renderDeletedDebts() {
  const tbody = document.getElementById('deleted-debts-table-body');
  if (!tbody) return;
  if (db.deletedDebts.length === 0) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="9">${escapeHtml(t('empty_archive'))}</td></tr>`;
    return;
  }
  const isAdmin = getRole() === 'admin';
  tbody.innerHTML = db.deletedDebts.map(d => {
    const waPhone = normalizeWhatsAppPhone(d.phone);
    return `
      <tr>
        <td><strong>${escapeHtml(d.name)}</strong></td>
        <td>${escapeHtml(d.classNames || '-')}</td>
        <td>${escapeHtml(d.parent || '-')}</td>
        <td dir="ltr">${escapeHtml(d.phone || '-')}</td>
        <td>${d.fee === null ? escapeHtml(t('badge_unknown')) : escapeHtml(formatMoney(d.fee))}</td>
        <td style="color:var(--success);">${escapeHtml(formatMoney(d.paid))}</td>
        <td style="color:var(--danger);font-weight:bold;">${escapeHtml(formatMoney(d.debt))}</td>
        <td dir="ltr">${escapeHtml(d.deletedAt)}</td>
        <td class="actions-cell">
          <button class="btn btn-success btn-sm" onclick="openCollectArchivedDebtModal(${d.id})"><i class="fa-solid fa-hand-holding-dollar"></i> ${escapeHtml(t('btn_collect_debt'))}</button>
          ${isAdmin ? `<button class="btn btn-primary btn-sm" onclick="restoreArchivedStudent(${d.id})"><i class="fa-solid fa-rotate-left"></i> ${escapeHtml(t('btn_restore_student'))}</button>` : ''}
          ${waPhone ? `<button class="btn btn-whatsapp btn-sm" onclick="whatsappArchivedDebtor(${d.id})"><i class="fa-brands fa-whatsapp"></i></button>` : ''}
          ${isAdmin ? `<button class="btn btn-danger btn-sm" onclick="permanentlyDeleteDebt(${d.id})" title="${escapeHtml(t('btn_perm_delete'))}"><i class="fa-solid fa-trash"></i></button>` : ''}
        </td>
      </tr>
    `;
  }).join('');
}

function openCollectArchivedDebtModal(debtId) {
  const rec = db.deletedDebts.find(x => x.id === debtId);
  if (!rec) return;
  document.getElementById('debt-pay-id').value = rec.id;
  document.getElementById('debt-pay-student-label').innerText = `${rec.name} — ${t('th_remaining_debt')}: ${formatMoney(rec.debt)}`;
  document.getElementById('debt-pay-amount').value = rec.debt;
  document.getElementById('debt-pay-amount').max = rec.debt;
  document.getElementById('debt-pay-notes').value = '';
  document.getElementById('modal-debt-pay').classList.add('active');
}

async function submitArchivedDebtPayment(e) {
  e.preventDefault();
  const debtId = document.getElementById('debt-pay-id').value;
  const amount = parseFloat(document.getElementById('debt-pay-amount').value) || 0;
  const notes = document.getElementById('debt-pay-notes').value.trim();
  if (!debtId || amount <= 0) return;

  const btn = e.target.querySelector('button[type="submit"]');
  await runLocked('debt-pay', btn, async () => {
    try {
      await apiPost(`/api/deleted-debts/${debtId}/pay`, { amount, notes });
      const [debtsRes, finRes] = await Promise.all([apiGet('/api/deleted-debts'), apiGet('/api/finance')]);
      db.deletedDebts = (debtsRes.debts || []).map(d => ({
        id: Number(d.id), name: d.name, classNames: d.class_names || '', parent: d.parent || '', phone: d.phone || '',
        fee: d.fee !== null ? Number(d.fee) : null, paid: Number(d.paid) || 0, debt: Number(d.debt) || 0, deletedAt: d.deleted_at || ''
      }));
      db.transactions = (finRes.transactions || []).map(tr => ({
        id: Number(tr.id), date: tr.date, type: tr.type,
        studentId: tr.student_id ? Number(tr.student_id) : null,
        amount: Number(tr.amount) || 0, notes: tr.notes || ''
      }));
      saveDB();
      renderDeletedDebts();
      renderFinance();
      closeModal('modal-debt-pay');
      showToast(t('toast_debt_collected'), 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

async function restoreArchivedStudent(debtId) {
  const rec = db.deletedDebts.find(x => x.id === debtId);
  if (!rec) return;
  const confirmed = await askConfirm({
    title: t('btn_restore_student'),
    message: t('confirm_restore_student', { name: rec.name }),
    danger: false
  });
  if (!confirmed) return;

  try {
    await apiPost(`/api/deleted-debts/${debtId}/restore`, {});
    const [studentsRes, debtsRes, finRes] = await Promise.all([
      apiGet('/api/students'),
      apiGet('/api/deleted-debts'),
      apiGet('/api/finance')
    ]);
    db.students = (studentsRes.students || []).map(s => ({
      id: Number(s.id), name: s.name, classIds: (s.classIds || []).map(Number),
      classSessions: s.classSessions || {}, parent: s.parent || '', phone: s.phone || '',
      isPhoneNA: !!s.isPhoneNA, isFeeNA: !!s.isFeeNA, manualFee: s.manualFee !== null ? Number(s.manualFee) : null,
      qrCode: s.qr_code || `MASEER-ORG${db.orgId || 1}-STU${s.id}`, createdAt: s.created_at
    }));
    db.deletedDebts = (debtsRes.debts || []).map(d => ({
      id: Number(d.id), name: d.name, classNames: d.class_names || '', parent: d.parent || '', phone: d.phone || '',
      fee: d.fee !== null ? Number(d.fee) : null, paid: Number(d.paid) || 0, debt: Number(d.debt) || 0, deletedAt: d.deleted_at || ''
    }));
    db.transactions = (finRes.transactions || []).map(tr => ({
      id: Number(tr.id), date: tr.date, type: tr.type,
      studentId: tr.student_id ? Number(tr.student_id) : null,
      amount: Number(tr.amount) || 0, notes: tr.notes || ''
    }));
    saveDB();
    renderStudents();
    renderDeletedDebts();
    renderFinance();
    showToast(t('toast_student_restored'), 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function whatsappArchivedDebtor(debtId) {
  const rec = db.deletedDebts.find(x => x.id === debtId);
  if (!rec) return;
  const phone = normalizeWhatsAppPhone(rec.phone);
  if (!phone) return;
  const msg = t('wa_debt_msg', {
    name: rec.name,
    org: db.orgName || 'Maseer',
    fee: formatMoney(rec.fee || rec.debt),
    paid: formatMoney(rec.paid || 0),
    debt: formatMoney(rec.debt)
  });
  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank');
}

async function permanentlyDeleteDebt(id) {
  const confirmed = await askConfirm({
    title: t('btn_perm_delete'),
    message: t('confirm_perm_delete_debt'),
    danger: true
  });
  if (!confirmed) return;

  try {
    await apiDelete('/api/deleted-debts/' + id);
    const res = await apiGet('/api/deleted-debts');
    db.deletedDebts = (res.debts || []).map(d => ({
      id: Number(d.id), name: d.name, classNames: d.class_names || '', parent: d.parent || '', phone: d.phone || '',
      fee: d.fee !== null ? Number(d.fee) : null, paid: Number(d.paid) || 0, debt: Number(d.debt) || 0, deletedAt: d.deleted_at || ''
    }));
    saveDB();
    renderDeletedDebts();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ================= 12. Dashboard Overview =================
function updateDashboard() {
  const ds = document.getElementById('dash-students');
  if (ds) ds.innerText = db.students.length;
  const dst = document.getElementById('dash-staff');
  if (dst) dst.innerText = db.staff.length;
  const dc = document.getElementById('dash-classes');
  if (dc) dc.innerText = db.classes.length;

  const totalIncome = db.transactions.filter(tr => tr.type === 'income').reduce((s, tr) => s + tr.amount, 0);
  const totalExpenses = db.transactions.filter(tr => tr.type === 'expense').reduce((s, tr) => s + tr.amount, 0);
  const netBalance = totalIncome - totalExpenses;

  let totalBilled = 0, totalCollectedFromActive = 0, totalPending = 0, debtorsCount = 0;
  db.students.forEach(s => {
    const fee = getStudentTotalFee(s);
    if (fee === null) return;
    const paid = getStudentPaidTotal(s.id);
    const remaining = Math.max(0, fee - paid);
    totalBilled += fee;
    totalCollectedFromActive += Math.min(fee, paid);
    totalPending += remaining;
    if (remaining > 0) debtorsCount++;
  });

  const di = document.getElementById('dash-income');
  if (di) di.innerText = formatMoney(totalIncome);
  const de = document.getElementById('dash-expenses');
  if (de) de.innerText = formatMoney(totalExpenses);
  const dn = document.getElementById('dash-net');
  if (dn) {
    dn.innerText = formatMoney(netBalance);
    dn.style.color = netBalance < 0 ? 'var(--danger)' : '';
  }
  const dp = document.getElementById('dash-pending');
  if (dp) dp.innerText = formatMoney(totalPending);
  const dd = document.getElementById('dash-debtors');
  if (dd) dd.innerText = debtorsCount;

  let expiredSessionsCount = 0;
  db.students.forEach(s => {
    const cs = s.classSessions || {};
    (s.classIds || []).forEach(cid => {
      const rem = cs[cid] !== undefined ? Number(cs[cid]) : (cs[String(cid)] !== undefined ? Number(cs[String(cid)]) : 4);
      if (rem <= 0) expiredSessionsCount++;
    });
  });
  const dex = document.getElementById('dash-expired-sessions');
  if (dex) dex.innerText = expiredSessionsCount;

  const collectionPct = totalBilled > 0 ? Math.min(100, Math.round((totalCollectedFromActive / totalBilled) * 100)) : 0;
  const colPctEl = document.getElementById('dash-collection-pct');
  const colBarEl = document.getElementById('dash-collection-bar');
  if (colPctEl) colPctEl.innerText = `${collectionPct}%`;
  if (colBarEl) colBarEl.style.width = `${collectionPct}%`;

  renderDashboardAnalyticsCharts();

  const recentTbody = document.getElementById('dash-recent-students');
  if (!recentTbody) return;
  const recent = db.students.slice(0, 5);
  if (recent.length === 0) {
    recentTbody.innerHTML = `<tr class="empty-row"><td colspan="5">${escapeHtml(t('empty_recent_students'))}</td></tr>`;
    return;
  }

  const sep = currentLang === 'ar' ? '، ' : ', ';
  recentTbody.innerHTML = recent.map(s => {
    const fee = getStudentTotalFee(s);
    const paid = getStudentPaidTotal(s.id);
    const remaining = fee === null ? 0 : Math.max(0, fee - paid);
    const classNames = getClassNames(s.classIds);
    return `<tr>
      <td><strong>${escapeHtml(s.name)}</strong></td>
      <td>${classNames.length ? classNames.map(escapeHtml).join(sep) : '-'}</td>
      <td>${fee === null ? escapeHtml(t('badge_unknown')) : escapeHtml(formatMoney(fee))}</td>
      <td style="color:var(--success);font-weight:bold;">${escapeHtml(formatMoney(paid))}</td>
      <td><span class="badge ${remaining > 0 ? 'badge-danger' : 'badge-success'}">${escapeHtml(remaining > 0 ? t('badge_remaining', { amount: formatMoney(remaining) }) : t('badge_completed'))}</span></td>
    </tr>`;
  }).join('');
}

// ================= 13. Real AES-256-GCM Encrypted Backup & Restore =================
async function exportBackup() {
  const pass = await askBackupPassphrase('encrypt');
  if (!pass) return;
  let backupData;
  try {
    const res = await apiGet('/api/backup/export');
    backupData = res.backup;
  } catch (err) {
    showToast(err.message, 'error');
    return;
  }
  try {
    const finalPayload = await encryptBackupAESGCM(JSON.stringify(backupData), pass);
    const blob = new Blob([finalPayload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const timestamp = getLocalTodayStr();
    a.download = `Maseer_AES_Backup_${(db.orgName || 'Club').replace(/\s+/g, '_')}_${timestamp}.backup`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function importBackup(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async function (e) {
    const fileContent = String(e.target.result || '');
    let decodedJsonStr;
    try {
      if (fileContent.startsWith('MASEER-AES-V4:')) {
        const pass = await askBackupPassphrase('decrypt');
        if (!pass) return;
        decodedJsonStr = await decryptBackupAESGCM(fileContent, pass);
      } else if (fileContent.startsWith('MASEER-SECURE-BACKUP-V2:')) {
        const b64 = fileContent.substring('MASEER-SECURE-BACKUP-V2:'.length);
        decodedJsonStr = decodeURIComponent(escape(atob(b64)));
      } else {
        decodedJsonStr = fileContent;
      }
      const importedDB = JSON.parse(decodedJsonStr);
      if (!importedDB.students || !importedDB.classes) {
        throw new Error(t('err_backup_invalid'));
      }
      const confirmed = await askConfirm({
        title: t('btn_import_backup'),
        message: t('confirm_restore_backup'),
        danger: true
      });
      if (confirmed) {
        await apiPost('/api/backup/import', { backupData: importedDB });
        await loadAllData();
        rebuildCaches();
        applyOrgName();
        populateClassSelects();
        updateDashboard();
        renderDashboardTodaySessions();
        renderClasses();
        renderStudents();
        renderStaff();
        renderFinance();
        renderDeletedDebts();
        renderTimetable();
        renderEvents();
        renderSettingsPlanCard();
        renderTeamUsers();
        renderAuditLogs();
        showToast(t('toast_backup_restored'), 'success');
      }
    } catch (err) {
      showToast(err.message || t('err_backup_invalid'), 'error');
    } finally {
      event.target.value = '';
    }
  };
  reader.readAsText(file);
}

// ================= 14. Localized Excel Export with ExcelJS =================
async function exportToCSV() {
  if (typeof ExcelJS === 'undefined') {
    showToast('ExcelJS library not loaded', 'error');
    return;
  }

  try {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(t('excel_sheet_name'));
    worksheet.views = [{ rightToLeft: currentLang === 'ar' }];

    const curSymbol = t('currency');
    const moneyFmt = `#,##0 "${curSymbol}"`;

    worksheet.columns = [
      { header: t('th_full_name'), key: 'name', width: 26 },
      { header: t('th_classes'), key: 'classes', width: 26 },
      { header: t('th_parent_name'), key: 'parent', width: 22 },
      { header: t('th_phone'), key: 'phone', width: 18 },
      { header: 'QR Code', key: 'qrcode', width: 24 },
      { header: t('th_total_fee'), key: 'fee', width: 18 },
      { header: t('th_paid'), key: 'paid', width: 18 },
      { header: t('th_remaining_debt'), key: 'remaining', width: 18 },
      { header: t('th_attendance_pct'), key: 'attendance', width: 16 }
    ];

    const headerRow = worksheet.getRow(1);
    headerRow.height = 30;
    headerRow.eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '1E3A8A' } };
      cell.font = { name: 'Cairo', bold: true, color: { argb: 'FFFFFF' }, size: 11 };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    });

    db.students.forEach((s) => {
      const fee = getStudentTotalFee(s);
      const paid = getStudentPaidTotal(s.id);
      const remaining = fee === null ? 0 : Math.max(0, fee - paid);
      const pct = getAttendancePct(s.id);

      const row = worksheet.addRow({
        name: s.name,
        classes: getClassNames(s.classIds).join(' - '),
        parent: s.parent,
        phone: s.isPhoneNA ? t('badge_na') : s.phone,
        qrcode: s.qrCode || `MASEER-STU-${s.id}`,
        fee: fee === null ? 0 : fee,
        paid: paid || 0,
        remaining,
        attendance: pct === null ? 0 : (pct / 100)
      });

      row.getCell('phone').numFmt = '@';
      row.getCell('fee').numFmt = moneyFmt;
      row.getCell('paid').numFmt = moneyFmt;
      row.getCell('remaining').numFmt = moneyFmt;
      row.getCell('attendance').numFmt = '0.0%';

      if (remaining > 0) {
        row.getCell('remaining').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FEE2E2' } };
        row.getCell('remaining').font = { color: { argb: '991B1B' }, bold: true };
      }

      row.eachCell((cell, colNumber) => {
        cell.border = {
          top: { style: 'thin', color: { argb: 'E2E8F0' } },
          left: { style: 'thin', color: { argb: 'E2E8F0' } },
          bottom: { style: 'thin', color: { argb: 'E2E8F0' } },
          right: { style: 'thin', color: { argb: 'E2E8F0' } }
        };
        const textAlign = currentLang === 'ar' ? 'right' : 'left';
        cell.alignment = { vertical: 'middle', horizontal: [1, 3].includes(colNumber) ? textAlign : 'center' };
      });
    });

    const lastRowIndex = worksheet.rowCount + 1;
    if (lastRowIndex > 2) {
      const totalRow = worksheet.addRow([
        t('excel_total_row'), '', '', '', '',
        `=SUM(F2:F${lastRowIndex - 1})`,
        `=SUM(G2:G${lastRowIndex - 1})`,
        `=SUM(H2:H${lastRowIndex - 1})`,
        `=AVERAGE(I2:I${lastRowIndex - 1})`
      ]);

      worksheet.mergeCells(`A${lastRowIndex}:E${lastRowIndex}`);
      totalRow.height = 28;
      totalRow.eachCell((cell, colNumber) => {
        cell.font = { name: 'Cairo', bold: true, size: 11 };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F1F5F9' } };
        cell.border = {
          top: { style: 'thin', color: { argb: '1E3A8A' } },
          bottom: { style: 'double', color: { argb: '1E3A8A' } }
        };
        if (colNumber >= 6 && colNumber <= 8) cell.numFmt = moneyFmt;
        if (colNumber === 9) cell.numFmt = '0.0%';
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      });
    }

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const link = document.createElement('a');
    const xlsxUrl = URL.createObjectURL(blob);
    link.href = xlsxUrl;
    link.download = `${t('excel_filename_prefix')}_${getLocalTodayStr()}.xlsx`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(xlsxUrl), 1500);
  } catch (err) {
    console.error('Excel export error:', err);
    showToast(err.message || 'Excel export failed', 'error');
  }
}

// ================= 15. Sessions Renewal & Carry-Over New Month =================
function openNewMonthModal() {
  const monthInput = document.getElementById('new-month-label');
  if (monthInput) monthInput.value = new Date().toISOString().slice(0, 7);
  const scopeSel = document.getElementById('new-month-class');
  if (scopeSel) {
    scopeSel.innerHTML = `<option value="">${escapeHtml(t('opt_all_classes'))}</option>` +
      db.classes.map(c => `<option value="${c.id}">${escapeHtml(c.name)} (+${Number(c.monthlySessions) || 4})</option>`).join('');
  }
  document.getElementById('modal-new-month').classList.add('active');
}

async function submitNewMonth(e) {
  e.preventDefault();
  const monthLabel = document.getElementById('new-month-label')?.value || new Date().toISOString().slice(0, 7);
  const classVal = document.getElementById('new-month-class')?.value || '';
  const btn = document.getElementById('btn-submit-new-month');

  await runLocked('new-month', btn, async () => {
    try {
      const payload = { monthLabel };
      if (classVal) payload.classId = parseInt(classVal);
      const res = await apiPost('/api/billing/new-month', payload);
      const studentsRes = await apiGet('/api/students');
      db.students = (studentsRes.students || []).map(s => ({
        id: Number(s.id), name: s.name, classIds: (s.classIds || []).map(Number),
        classSessions: s.classSessions || {}, parent: s.parent || '', phone: s.phone || '',
        isPhoneNA: !!s.isPhoneNA, isFeeNA: !!s.isFeeNA,
        manualFee: (s.manualFee !== null && s.manualFee !== undefined) ? Number(s.manualFee) : null,
        qrCode: s.qr_code || `MASEER-ORG${db.orgId || 1}-STU${s.id}`, createdAt: s.created_at
      }));
      rebuildCaches();
      renderStudents();
      updateDashboard();
      if (currentSectionId === 'attendance') loadAttendance();
      closeModal('modal-new-month');
      showToast(t('toast_new_month_done', { month: monthLabel, count: res.updatedRows || 0 }), 'success', 4800);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

async function renewStudentSessions(studentId, classId) {
  await runLocked(`renew-${studentId}-${classId}`, null, async () => {
    try {
      const res = await apiPost(`/api/students/${studentId}/renew-sessions`, { classId });
      const stu = studentsMap.get(Number(studentId));
      if (stu && res && res.classSessions) {
        stu.classSessions = res.classSessions;
      }
      renderStudents();
      updateDashboard();
      if (currentSectionId === 'attendance') loadAttendance();
      showToast(t('toast_sessions_renewed'), 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

// ================= 16. Student Grades & Teacher Remarks =================
let activeGradesStudentId = null;

function renderStudentGradesList(studentId) {
  const container = document.getElementById('student-grades-list');
  if (!container) return;
  const list = (db.grades || []).filter(g => Number(g.student_id) === Number(studentId));
  if (list.length === 0) {
    container.innerHTML = `<p style="text-align:center;color:var(--text-muted);padding:14px;">${escapeHtml(t('empty_grades'))}</p>`;
    return;
  }
  const canDelete = getRole() === 'admin' || getRole() === 'teacher';
  container.innerHTML = list.map(g => `
    <div class="grade-item-card">
      <div style="flex:1;">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <strong>${escapeHtml(g.title)}</strong>
          ${g.class_name ? `<span class="badge badge-info">${escapeHtml(g.class_name)}</span>` : ''}
          <span class="badge badge-purple">${escapeHtml(g.score)}</span>
        </div>
        ${g.note ? `<p style="font-size:12.5px;color:var(--text-muted);margin-top:4px;">${escapeHtml(g.note)}</p>` : ''}
        <small style="color:var(--text-muted);font-size:11px;">${escapeHtml(g.teacher_name || '')} ${g.created_at ? '• ' + escapeHtml(String(g.created_at).slice(0, 10)) : ''}</small>
      </div>
      ${canDelete ? `<button type="button" class="btn btn-danger btn-sm" onclick="deleteStudentGrade(${g.id})"><i class="fa-solid fa-trash"></i></button>` : ''}
    </div>
  `).join('');
}

function openStudentGradesModal(studentId) {
  const stu = studentsMap.get(Number(studentId));
  if (!stu) return;
  activeGradesStudentId = Number(studentId);
  document.getElementById('grade-student-id').value = stu.id;
  document.getElementById('grades-modal-title').innerText = t('grades_modal_for', { name: stu.name });

  const clsSel = document.getElementById('grade-class-id');
  if (clsSel) {
    const enrolled = (stu.classIds || []).map(cid => classesMap.get(cid)).filter(Boolean);
    const list = enrolled.length > 0 ? enrolled : db.classes;
    clsSel.innerHTML = list.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
  }
  const teacherEl = document.getElementById('grade-teacher');
  if (teacherEl && db.currentUser && db.currentUser.name) teacherEl.value = db.currentUser.name;
  document.getElementById('grade-title').value = '';
  document.getElementById('grade-score').value = '';
  document.getElementById('grade-note').value = '';

  const formEl = document.getElementById('form-student-grade');
  if (formEl) formEl.style.display = (getRole() === 'secretary') ? 'none' : 'block';

  renderStudentGradesList(stu.id);
  document.getElementById('modal-student-grades').classList.add('active');
}

async function saveStudentGrade(e) {
  e.preventDefault();
  const studentId = parseInt(document.getElementById('grade-student-id').value);
  const classId = document.getElementById('grade-class-id').value;
  const title = document.getElementById('grade-title').value.trim();
  const score = document.getElementById('grade-score').value.trim();
  const teacherName = document.getElementById('grade-teacher').value.trim();
  const note = document.getElementById('grade-note').value.trim();
  if (!studentId || !title || !score) return;

  const btn = e.target.querySelector('button[type="submit"]');
  await runLocked('save-grade', btn, async () => {
    try {
      const res = await apiPost('/api/grades', {
        studentId,
        classId: classId ? parseInt(classId) : null,
        title,
        score,
        teacherName,
        note
      });
      if (res && res.grade) db.grades.unshift(res.grade);
      document.getElementById('grade-title').value = '';
      document.getElementById('grade-score').value = '';
      document.getElementById('grade-note').value = '';
      renderStudentGradesList(studentId);
      showToast(t('toast_grade_saved'), 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

async function deleteStudentGrade(gradeId) {
  if (!(await askConfirm({ title: t('btn_delete'), message: t('confirm_delete_generic'), danger: true }))) return;
  try {
    await apiDelete('/api/grades/' + gradeId);
    db.grades = (db.grades || []).filter(g => Number(g.id) !== Number(gradeId));
    if (activeGradesStudentId) renderStudentGradesList(activeGradesStudentId);
    showToast(t('toast_grade_deleted'), 'info');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ================= 17. Current Plan Card & Telegram Upgrade Request =================
async function refreshPlanFromServer() {
  if (!isAppBooted) return;
  try {
    const me = await apiGet('/api/me');
    if (me && me.organization) {
      const org = me.organization;
      db.packageId = org.package ? org.package.id : db.packageId;
      db.plan = org.package ? (org.package.name_ar || org.package.id) : db.plan;
      db.packages = org.packages || db.packages;
      db.subscriptionEnd = org.subscription_end || db.subscriptionEnd;
      db.studentsCount = org.students_count ?? db.studentsCount;
      db.features = Object.assign({}, db.features, org.features || {});
      renderSettingsPlanCard();
    }
  } catch (e) {}
}

function renderSettingsPlanCard() {
  const expiryEl = document.getElementById('plan-expiry-text');
  const usageText = document.getElementById('plan-usage-text');
  const usageBar = document.getElementById('plan-usage-bar');
  const grid = document.getElementById('plan-packages-grid');
  if (!grid) return;

  const pkgs = db.packages || [];
  const currentPkg = pkgs.find(p => String(p.id) === String(db.packageId));
  const maxStudents = currentPkg ? Number(currentPkg.max_students) : 50;
  const used = db.students.length;
  const pct = maxStudents > 0 ? Math.min(100, Math.round((used / maxStudents) * 100)) : 0;

  if (expiryEl) {
    expiryEl.innerText = t('plan_expiry_label', {
      plan: db.plan || db.packageId || '-',
      date: (db.subscriptionEnd || '-').slice(0, 10)
    });
  }
  if (usageText) usageText.innerText = `${used} / ${maxStudents}`;
  if (usageBar) {
    usageBar.style.width = `${pct}%`;
    usageBar.style.background = pct >= 90 ? 'var(--danger)' : '';
  }

  grid.innerHTML = pkgs.map(p => {
    const isCurrent = String(p.id) === String(db.packageId);
    const feats = Array.isArray(p.features) ? p.features : [];
    const featsHtml = feats.length > 0
      ? `<div class="plan-tier-features">${feats.map(fk => `<span class="plan-feat-chip"><i class="fa-solid fa-check"></i> ${escapeHtml(t('feat_' + fk))}</span>`).join('')}</div>`
      : '';
    return `
      <div class="plan-tier-card ${isCurrent ? 'current' : ''}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <h4>${escapeHtml(p.name_ar || p.id)}</h4>
          ${isCurrent ? `<span class="badge badge-info">${escapeHtml(t('plan_current_badge'))}</span>` : ''}
        </div>
        ${p.price_label ? `<div class="plan-tier-price">${escapeHtml(p.price_label)}</div>` : ''}
        <p>${escapeHtml(t('plan_max_students', { max: p.max_students }))}</p>
        ${p.description_ar ? `<div class="plan-tier-desc">${escapeHtml(p.description_ar)}</div>` : ''}
        ${featsHtml}
      </div>
    `;
  }).join('');
}

function openPlanUpgradeModal() {
  const sel = document.getElementById('upgrade-target-package');
  if (sel) {
    const pkgs = db.packages || [];
    sel.innerHTML = pkgs.map(p => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name_ar || p.id)} (${escapeHtml(t('plan_max_students', { max: p.max_students }))})</option>`).join('');
  }
  document.getElementById('modal-plan-upgrade').classList.add('active');
}

async function submitPlanUpgradeRequest(e) {
  e.preventDefault();
  const targetPackageId = document.getElementById('upgrade-target-package').value;
  const contactPhone = document.getElementById('upgrade-contact-phone').value.trim();
  const note = document.getElementById('upgrade-note').value.trim();
  const btn = document.getElementById('btn-submit-upgrade');

  await runLocked('upgrade-req', btn, async () => {
    try {
      await apiPost('/api/plan/upgrade-request', { targetPackageId, contactPhone, note });
      closeModal('modal-plan-upgrade');
      showToast(t('toast_upgrade_sent'), 'success', 4800);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

// ================= 18. One-Click Absent Students Notifications =================
function openAbsentNotifyModal() {
  const date = document.getElementById('attendance-date')?.value || new Date().toISOString().slice(0, 10);
  const classId = document.getElementById('attendance-class')?.value || '';
  const className = classId ? (classesMap.get(parseInt(classId))?.name || '-') : t('opt_all_classes');

  const records = (date && classId && db.attendance[date] && db.attendance[date][classId])
    ? db.attendance[date][classId]
    : {};
  const absents = db.students.filter(s => {
    if (classId && !(s.classIds || []).includes(parseInt(classId))) return false;
    return records[s.id] === 'absent';
  });

  const sumEl = document.getElementById('absent-notify-summary');
  if (sumEl) sumEl.innerText = t('absent_summary_text', { date, className, count: absents.length });

  const listEl = document.getElementById('absent-notify-list');
  if (listEl) {
    if (absents.length === 0) {
      listEl.innerHTML = `<p style="text-align:center;padding:18px;color:var(--success);font-weight:700;">${escapeHtml(t('empty_absents_today'))}</p>`;
    } else {
      listEl.innerHTML = absents.map(s => {
        const hasPhone = !s.isPhoneNA && normalizeWhatsAppPhone(s.phone);
        return `
          <div class="absent-notify-row">
            <div>
              <strong>${escapeHtml(s.name)}</strong>
              <div class="muted-small">${escapeHtml(s.parent || '-')} • <span dir="ltr">${escapeHtml(s.isPhoneNA ? t('badge_na') : (s.phone || '-'))}</span></div>
            </div>
            ${hasPhone ? `<button type="button" class="btn btn-whatsapp btn-sm" data-sid="${s.id}" data-date="${escapeHtml(date)}" data-cname="${escapeHtml(className)}" onclick="whatsappAbsentStudent(Number(this.dataset.sid), this.dataset.date, this.dataset.cname)"><i class="fa-brands fa-whatsapp"></i> WhatsApp</button>` : `<span class="badge badge-warning">${escapeHtml(t('badge_na'))}</span>`}
          </div>
        `;
      }).join('');
    }
  }
  document.getElementById('modal-absent-notify').classList.add('active');
}

function whatsappAbsentStudent(studentId, date, className) {
  const s = studentsMap.get(Number(studentId));
  if (!s) return;
  const phone = normalizeWhatsAppPhone(s.phone);
  if (!phone) { showToast(t('err_phone_unavailable'), 'warning'); return; }
  const msg = t('wa_absence_msg', { name: s.name, date, className, org: db.orgName || 'Maseer' });
  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank');
}

async function sendAbsencesToTelegram() {
  const date = document.getElementById('attendance-date')?.value || new Date().toISOString().slice(0, 10);
  const classId = document.getElementById('attendance-class')?.value || '';
  const btn = document.getElementById('btn-send-absences-tg');

  await runLocked('absences-tg', btn, async () => {
    try {
      const res = await apiPost('/api/attendance/notify-absences', { date, classId: classId ? parseInt(classId) : null });
      if (res.telegramSent) {
        showToast(t('toast_absences_sent_tg', { count: res.count }), 'success');
      } else {
        showToast(t('toast_absences_no_tg'), 'warning');
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

// ================= 19. Weekly Timetable & Conflict Detection =================
function renderDashboardTodaySessions() {
  const wrap = document.getElementById('dash-today-sessions');
  if (!wrap) return;
  const todayDow = new Date().getDay();
  const todaySlots = (db.schedules || [])
    .filter(cs => Number(cs.day_of_week) === todayDow)
    .sort((a, b) => String(a.start_time).localeCompare(String(b.start_time)));

  if (todaySlots.length === 0) {
    wrap.innerHTML = `<span class="muted-small">${escapeHtml(t('empty_today_sessions'))}</span>`;
    return;
  }
  wrap.innerHTML = todaySlots.map(cs => `
    <div class="today-session-chip">
      <strong style="color:var(--purple);font-size:12px;" dir="ltr">${escapeHtml(cs.start_time)} - ${escapeHtml(cs.end_time)}</strong>
      <strong>${escapeHtml(cs.class_name || classesMap.get(Number(cs.class_id))?.name || '-')}</strong>
      <span class="muted-small">${escapeHtml(cs.teacher_name || '')} ${cs.room_name ? '• ' + escapeHtml(cs.room_name) : ''}</span>
    </div>
  `).join('');
}

function renderTimetable() {
  const grid = document.getElementById('timetable-grid');
  if (!grid) return;
  const isAdmin = getRole() === 'admin';
  const daysOrder = [6, 0, 1, 2, 3, 4, 5]; // Sat..Fri (Algerian school week)

  grid.innerHTML = daysOrder.map(dow => {
    const slots = (db.schedules || [])
      .filter(s => Number(s.day_of_week) === dow)
      .sort((a, b) => String(a.start_time).localeCompare(String(b.start_time)));
    const slotsHtml = slots.length === 0
      ? `<p class="muted-small">${escapeHtml(t('empty_day_slots'))}</p>`
      : slots.map(s => `
        <div class="timetable-slot-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <span class="timetable-slot-time" dir="ltr">${escapeHtml(s.start_time)} - ${escapeHtml(s.end_time)}</span>
            ${isAdmin ? `
              <div style="display:flex;gap:4px;">
                <button type="button" class="session-renew-mini-btn" style="background:var(--warning);" onclick="openScheduleModal(${s.id})"><i class="fa-solid fa-pen"></i></button>
                <button type="button" class="session-renew-mini-btn" style="background:var(--danger);" onclick="deleteSchedule(${s.id})"><i class="fa-solid fa-trash"></i></button>
              </div>
            ` : ''}
          </div>
          <div style="font-weight:800;margin-top:2px;">${escapeHtml(s.class_name || classesMap.get(Number(s.class_id))?.name || '-')}</div>
          ${s.teacher_name ? `<div class="muted-small"><i class="fa-solid fa-user-tie"></i> ${escapeHtml(s.teacher_name)}</div>` : ''}
          ${s.room_name ? `<div class="muted-small"><i class="fa-solid fa-door-open"></i> ${escapeHtml(s.room_name)}</div>` : ''}
        </div>
      `).join('');

    return `
      <div class="timetable-day-col">
        <div class="timetable-day-header">
          <span>${escapeHtml(t('day_' + dow))}</span>
          <span class="badge badge-info">${slots.length}</span>
        </div>
        ${slotsHtml}
      </div>
    `;
  }).join('');
}

function openScheduleModal(editId = null) {
  const clsSel = document.getElementById('schedule-class-id');
  if (clsSel) clsSel.innerHTML = db.classes.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
  const daySel = document.getElementById('schedule-day');
  if (daySel) daySel.innerHTML = [6, 0, 1, 2, 3, 4, 5].map(d => `<option value="${d}">${escapeHtml(t('day_' + d))}</option>`).join('');
  const conflictBox = document.getElementById('schedule-conflict-box');
  if (conflictBox) conflictBox.style.display = 'none';

  if (editId) {
    const s = (db.schedules || []).find(x => Number(x.id) === Number(editId));
    if (s) {
      document.getElementById('schedule-id').value = s.id;
      document.getElementById('schedule-class-id').value = s.class_id;
      document.getElementById('schedule-day').value = s.day_of_week;
      document.getElementById('schedule-start').value = s.start_time;
      document.getElementById('schedule-end').value = s.end_time;
      document.getElementById('schedule-teacher').value = s.teacher_name || '';
      document.getElementById('schedule-room').value = s.room_name || '';
      document.getElementById('schedule-modal-title').innerText = t('modal_edit_schedule');
    }
  } else {
    document.getElementById('schedule-id').value = '';
    document.getElementById('schedule-start').value = '09:00';
    document.getElementById('schedule-end').value = '11:00';
    document.getElementById('schedule-teacher').value = '';
    document.getElementById('schedule-room').value = '';
    document.getElementById('schedule-modal-title').innerText = t('modal_add_schedule');
  }
  document.getElementById('modal-schedule').classList.add('active');
}

async function saveSchedule(e) {
  e.preventDefault();
  const conflictBox = document.getElementById('schedule-conflict-box');
  if (conflictBox) conflictBox.style.display = 'none';

  const payload = {
    id: document.getElementById('schedule-id').value ? parseInt(document.getElementById('schedule-id').value) : null,
    classId: parseInt(document.getElementById('schedule-class-id').value),
    dayOfWeek: parseInt(document.getElementById('schedule-day').value),
    startTime: document.getElementById('schedule-start').value,
    endTime: document.getElementById('schedule-end').value,
    teacherName: document.getElementById('schedule-teacher').value.trim(),
    roomName: document.getElementById('schedule-room').value.trim()
  };

  const btn = e.target.querySelector('button[type="submit"]');
  await runLocked('save-schedule', btn, async () => {
    try {
      const res = await apiPost('/api/schedules', payload);
      if (res && res.schedule) {
        const idx = db.schedules.findIndex(x => Number(x.id) === Number(res.schedule.id));
        if (idx >= 0) db.schedules[idx] = res.schedule;
        else db.schedules.push(res.schedule);
      }
      renderTimetable();
      renderDashboardTodaySessions();
      closeModal('modal-schedule');
      showToast(t('toast_schedule_saved'), 'success');
    } catch (err) {
      if (conflictBox) {
        conflictBox.innerText = err.message;
        conflictBox.style.display = 'block';
      } else {
        showToast(err.message, 'error');
      }
    }
  });
}

async function deleteSchedule(id) {
  if (!(await askConfirm({ title: t('btn_delete'), message: t('confirm_delete_generic'), danger: true }))) return;
  try {
    await apiDelete('/api/schedules/' + id);
    db.schedules = (db.schedules || []).filter(s => Number(s.id) !== Number(id));
    renderTimetable();
    renderDashboardTodaySessions();
    showToast(t('toast_schedule_deleted'), 'info');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ================= 20. Courses, Trips & Events + Supervisors + Custom Print =================
let eventsFilterType = 'all';
let activeEventId = null;

function filterEventsList(type) {
  eventsFilterType = type;
  ['all', 'course', 'trip'].forEach(k => {
    const btn = document.getElementById('ev-filter-' + k);
    if (btn) btn.className = `btn btn-sm ${k === type ? 'btn-primary' : 'btn-secondary'}`;
  });
  renderEvents();
}

function renderEvents() {
  const grid = document.getElementById('events-list-grid');
  if (!grid) return;

  const list = (db.events || []).filter(ev => eventsFilterType === 'all' || ev.event_type === eventsFilterType);
  if (list.length === 0) {
    grid.innerHTML = `<p style="color:var(--text-muted);text-align:center;grid-column:1/-1;padding:24px;">${escapeHtml(t('empty_events'))}</p>`;
    return;
  }

  const isAdmin = getRole() === 'admin';
  grid.innerHTML = list.map(ev => {
    const partsCount = (db.eventParticipants || []).filter(p => Number(p.event_id) === Number(ev.id)).length;
    const sups = (db.eventSupervisors || []).filter(s => Number(s.event_id) === Number(ev.id));
    const maleCount = sups.filter(s => s.gender !== 'female').length;
    const femaleCount = sups.filter(s => s.gender === 'female').length;
    const isTrip = ev.event_type === 'trip';

    return `
      <div class="event-card">
        <div class="event-card-top">
          <span class="badge ${isTrip ? 'badge-purple' : 'badge-info'}">
            <i class="fa-solid ${isTrip ? 'fa-bus' : 'fa-chalkboard-user'}"></i> ${escapeHtml(t(isTrip ? 'ev_type_trip' : 'ev_type_course'))}
          </span>
          <span class="muted-small" dir="ltr">${escapeHtml(ev.event_date || '-')}</span>
        </div>
        <h4 style="font-size:15.5px;font-weight:800;">${escapeHtml(ev.title)}</h4>
        <div style="display:flex;gap:8px;flex-wrap:wrap;font-size:12px;">
          <span class="badge badge-success"><i class="fa-solid fa-users"></i> ${partsCount}${ev.max_seats ? '/' + ev.max_seats : ''}</span>
          <span class="badge badge-info"><i class="fa-solid fa-person"></i> ${maleCount}</span>
          <span class="badge badge-warning"><i class="fa-solid fa-person-dress"></i> ${femaleCount}</span>
          <span class="badge badge-purple">${escapeHtml(formatMoney(ev.default_price || 0))}</span>
        </div>
        <div style="display:flex;gap:6px;margin-top:6px;">
          <button type="button" class="btn btn-primary btn-sm" style="flex:1;justify-content:center;" onclick="openEventDetail(${ev.id})">
            <i class="fa-solid fa-list-check"></i> ${escapeHtml(t('btn_open_event'))}
          </button>
          <button type="button" class="btn btn-warning btn-sm" onclick="openEventModal(${ev.id})"><i class="fa-solid fa-pen"></i></button>
          ${isAdmin ? `<button type="button" class="btn btn-danger btn-sm" onclick="deleteEvent(${ev.id})"><i class="fa-solid fa-trash"></i></button>` : ''}
        </div>
      </div>
    `;
  }).join('');
}

function openEventModal(editId = null) {
  if (editId) {
    const ev = (db.events || []).find(x => Number(x.id) === Number(editId));
    if (ev) {
      document.getElementById('event-id').value = ev.id;
      document.getElementById('event-type').value = ev.event_type;
      document.getElementById('event-date').value = ev.event_date || '';
      document.getElementById('event-title').value = ev.title;
      document.getElementById('event-default-price').value = ev.default_price || 0;
      document.getElementById('event-max-seats').value = ev.max_seats || '';
      document.getElementById('event-notes').value = ev.notes || '';
      document.getElementById('event-modal-title').innerText = t('modal_edit_event');
    }
  } else {
    document.getElementById('event-id').value = '';
    document.getElementById('event-type').value = 'trip';
    document.getElementById('event-date').value = new Date().toISOString().slice(0, 10);
    document.getElementById('event-title').value = '';
    document.getElementById('event-default-price').value = 0;
    document.getElementById('event-max-seats').value = '';
    document.getElementById('event-notes').value = '';
    document.getElementById('event-modal-title').innerText = t('modal_add_event');
  }
  document.getElementById('modal-event').classList.add('active');
}

async function saveEvent(e) {
  e.preventDefault();
  const payload = {
    id: document.getElementById('event-id').value ? parseInt(document.getElementById('event-id').value) : null,
    eventType: document.getElementById('event-type').value,
    eventDate: document.getElementById('event-date').value,
    title: document.getElementById('event-title').value.trim(),
    defaultPrice: parseFloat(document.getElementById('event-default-price').value) || 0,
    maxSeats: document.getElementById('event-max-seats').value ? parseInt(document.getElementById('event-max-seats').value) : null,
    notes: document.getElementById('event-notes').value.trim()
  };

  const btn = e.target.querySelector('button[type="submit"]');
  await runLocked('save-event', btn, async () => {
    try {
      const res = await apiPost('/api/events', payload);
      if (res && res.event) {
        const idx = db.events.findIndex(x => Number(x.id) === Number(res.event.id));
        if (idx >= 0) db.events[idx] = res.event;
        else db.events.unshift(res.event);
      }
      renderEvents();
      closeModal('modal-event');
      showToast(t('toast_event_saved'), 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

async function deleteEvent(id) {
  const confirmed = await askConfirm({ title: t('btn_delete'), message: t('toast_event_deleted') + '?', danger: true });
  if (!confirmed) return;
  try {
    await apiDelete('/api/events/' + id);
    db.events = db.events.filter(x => Number(x.id) !== Number(id));
    db.eventParticipants = db.eventParticipants.filter(x => Number(x.event_id) !== Number(id));
    db.eventSupervisors = db.eventSupervisors.filter(x => Number(x.event_id) !== Number(id));
    if (activeEventId === Number(id)) closeEventDetail();
    renderEvents();
    showToast(t('toast_event_deleted'), 'info');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function openEventDetail(eventId) {
  activeEventId = Number(eventId);
  document.getElementById('events-list-panel').style.display = 'none';
  document.getElementById('event-detail-panel').style.display = 'block';
  renderEventDetailView();
  switchEventSubTab('participants');
}

function closeEventDetail() {
  activeEventId = null;
  document.getElementById('event-detail-panel').style.display = 'none';
  document.getElementById('events-list-panel').style.display = 'block';
  renderEvents();
}

function switchEventSubTab(tab) {
  document.getElementById('ev-subtab-participants').classList.toggle('active', tab === 'participants');
  document.getElementById('ev-subtab-supervisors').classList.toggle('active', tab === 'supervisors');
  document.getElementById('ev-panel-participants').style.display = tab === 'participants' ? 'block' : 'none';
  document.getElementById('ev-panel-supervisors').style.display = tab === 'supervisors' ? 'block' : 'none';
}

function renderEventDetailView() {
  const ev = (db.events || []).find(x => Number(x.id) === Number(activeEventId));
  if (!ev) return;

  document.getElementById('event-detail-title').innerText = ev.title;
  document.getElementById('event-detail-meta').innerText = `${t(ev.event_type === 'trip' ? 'ev_type_trip' : 'ev_type_course')} • ${ev.event_date || '-'} • ${formatMoney(ev.default_price || 0)}`;

  const parts = (db.eventParticipants || []).filter(p => Number(p.event_id) === Number(activeEventId));
  const sups = (db.eventSupervisors || []).filter(s => Number(s.event_id) === Number(activeEventId));
  const maleCount = sups.filter(s => s.gender !== 'female').length;
  const femaleCount = sups.filter(s => s.gender === 'female').length;
  const collected = parts.reduce((sum, p) => sum + (Number(p.paid) || 0), 0);

  document.getElementById('ev-kpi-participants').innerText = parts.length;
  document.getElementById('ev-kpi-male-sup').innerText = maleCount;
  document.getElementById('ev-kpi-female-sup').innerText = femaleCount;
  document.getElementById('ev-kpi-collected').innerText = formatMoney(collected);

  const pTbody = document.getElementById('event-participants-tbody');
  if (parts.length === 0) {
    pTbody.innerHTML = `<tr class="empty-row"><td colspan="8">${escapeHtml(t('empty_participants'))}</td></tr>`;
  } else {
    pTbody.innerHTML = parts.map((p, i) => `
      <tr>
        <td>${i + 1}</td>
        <td><strong>${escapeHtml(p.student_name)}</strong></td>
        <td>${escapeHtml(p.father_name)}</td>
        <td>${escapeHtml(p.mother_name)}</td>
        <td dir="ltr">${escapeHtml(p.father_phone || '-')}</td>
        <td>${escapeHtml(formatMoney(p.price || 0))}</td>
        <td><span class="badge ${(Number(p.paid) || 0) >= (Number(p.price) || 0) ? 'badge-success' : 'badge-warning'}">${escapeHtml(formatMoney(p.paid || 0))}</span></td>
        <td class="actions-cell">
          <button type="button" class="btn btn-warning btn-sm" onclick="openEventParticipantModal(${p.id})"><i class="fa-solid fa-pen"></i></button>
          <button type="button" class="btn btn-danger btn-sm" onclick="deleteEventParticipant(${p.id})"><i class="fa-solid fa-trash"></i></button>
        </td>
      </tr>
    `).join('');
  }

  const sTbody = document.getElementById('event-supervisors-tbody');
  if (sups.length === 0) {
    sTbody.innerHTML = `<tr class="empty-row"><td colspan="6">${escapeHtml(t('empty_supervisors'))}</td></tr>`;
  } else {
    sTbody.innerHTML = sups.map((s, i) => `
      <tr>
        <td>${i + 1}</td>
        <td><strong>${escapeHtml(s.full_name)}</strong></td>
        <td><span class="badge ${s.gender === 'female' ? 'badge-purple' : 'badge-info'}">${escapeHtml(t(s.gender === 'female' ? 'gender_female_sup' : 'gender_male_sup'))}</span></td>
        <td dir="ltr">${escapeHtml(s.phone || '-')}</td>
        <td>${escapeHtml(s.role_title || '-')}</td>
        <td class="actions-cell">
          <button type="button" class="btn btn-warning btn-sm" onclick="openEventSupervisorModal(${s.id})"><i class="fa-solid fa-pen"></i></button>
          <button type="button" class="btn btn-danger btn-sm" onclick="deleteEventSupervisor(${s.id})"><i class="fa-solid fa-trash"></i></button>
        </td>
      </tr>
    `).join('');
  }
}

function openEventParticipantModal(editId = null) {
  const ev = (db.events || []).find(x => Number(x.id) === Number(activeEventId));
  const sel = document.getElementById('ev-part-prefill');
  if (sel) {
    sel.innerHTML = `<option value="">${escapeHtml(t('opt_manual_entry'))}</option>` +
      db.students.map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join('');
  }

  if (editId) {
    const p = (db.eventParticipants || []).find(x => Number(x.id) === Number(editId));
    if (p) {
      document.getElementById('ev-part-id').value = p.id;
      document.getElementById('ev-part-student-name').value = p.student_name;
      document.getElementById('ev-part-father-name').value = p.father_name;
      document.getElementById('ev-part-mother-name').value = p.mother_name;
      document.getElementById('ev-part-father-phone').value = p.father_phone || '';
      document.getElementById('ev-part-price').value = p.price || 0;
      document.getElementById('ev-part-paid').value = p.paid || 0;
      document.getElementById('ev-part-notes').value = p.notes || '';
    }
  } else {
    document.getElementById('ev-part-id').value = '';
    document.getElementById('ev-part-student-name').value = '';
    document.getElementById('ev-part-father-name').value = '';
    document.getElementById('ev-part-mother-name').value = '';
    document.getElementById('ev-part-father-phone').value = '';
    document.getElementById('ev-part-price').value = ev ? (ev.default_price || 0) : 0;
    document.getElementById('ev-part-paid').value = 0;
    document.getElementById('ev-part-notes').value = '';
  }
  document.getElementById('modal-event-participant').classList.add('active');
}

function prefillParticipantFromStudent() {
  const sid = document.getElementById('ev-part-prefill')?.value;
  if (!sid) return;
  const stu = studentsMap.get(parseInt(sid));
  if (!stu) return;
  document.getElementById('ev-part-student-name').value = stu.name;
  document.getElementById('ev-part-father-name').value = stu.parent || '';
  document.getElementById('ev-part-father-phone').value = stu.isPhoneNA ? '' : (stu.phone || '');
}

async function saveEventParticipant(e) {
  e.preventDefault();
  if (!activeEventId) return;
  const prefillId = document.getElementById('ev-part-prefill')?.value;
  const payload = {
    id: document.getElementById('ev-part-id').value ? parseInt(document.getElementById('ev-part-id').value) : null,
    studentId: prefillId ? parseInt(prefillId) : null,
    studentName: document.getElementById('ev-part-student-name').value.trim(),
    fatherName: document.getElementById('ev-part-father-name').value.trim(),
    motherName: document.getElementById('ev-part-mother-name').value.trim(),
    fatherPhone: document.getElementById('ev-part-father-phone').value.trim(),
    price: parseFloat(document.getElementById('ev-part-price').value) || 0,
    paid: parseFloat(document.getElementById('ev-part-paid').value) || 0,
    notes: document.getElementById('ev-part-notes').value.trim()
  };

  const btn = e.target.querySelector('button[type="submit"]');
  await runLocked('save-ev-part', btn, async () => {
    try {
      const res = await apiPost(`/api/events/${activeEventId}/participants`, payload);
      if (res && res.participant) {
        const idx = db.eventParticipants.findIndex(x => Number(x.id) === Number(res.participant.id));
        if (idx >= 0) db.eventParticipants[idx] = res.participant;
        else db.eventParticipants.push(res.participant);
      }
      renderEventDetailView();
      closeModal('modal-event-participant');
      showToast(t('toast_participant_saved'), 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

async function deleteEventParticipant(pid) {
  if (!(await askConfirm({ title: t('btn_delete'), message: t('confirm_delete_generic'), danger: true }))) return;
  if (!activeEventId) return;
  try {
    await apiDelete(`/api/events/${activeEventId}/participants/${pid}`);
    db.eventParticipants = db.eventParticipants.filter(x => Number(x.id) !== Number(pid));
    renderEventDetailView();
    showToast(t('toast_participant_deleted'), 'info');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function openEventSupervisorModal(editId = null) {
  const sel = document.getElementById('ev-sup-prefill');
  if (sel) {
    sel.innerHTML = `<option value="">${escapeHtml(t('opt_manual_entry'))}</option>` +
      db.staff.map(st => `<option value="${st.id}">${escapeHtml(st.name)} (${escapeHtml(st.role)})</option>`).join('');
  }
  if (editId) {
    const s = (db.eventSupervisors || []).find(x => Number(x.id) === Number(editId));
    if (s) {
      document.getElementById('ev-sup-id').value = s.id;
      document.getElementById('ev-sup-name').value = s.full_name;
      document.getElementById('ev-sup-gender').value = s.gender || 'male';
      document.getElementById('ev-sup-phone').value = s.phone || '';
      document.getElementById('ev-sup-role').value = s.role_title || '';
    }
  } else {
    document.getElementById('ev-sup-id').value = '';
    document.getElementById('ev-sup-name').value = '';
    document.getElementById('ev-sup-gender').value = 'male';
    document.getElementById('ev-sup-phone').value = '';
    document.getElementById('ev-sup-role').value = '';
  }
  document.getElementById('modal-event-supervisor').classList.add('active');
}

function prefillSupervisorFromStaff() {
  const sid = document.getElementById('ev-sup-prefill')?.value;
  if (!sid) return;
  const st = db.staff.find(x => Number(x.id) === parseInt(sid));
  if (!st) return;
  document.getElementById('ev-sup-name').value = st.name;
  document.getElementById('ev-sup-phone').value = st.isPhoneNA ? '' : (st.phone || '');
  document.getElementById('ev-sup-role').value = st.role || '';
}

async function saveEventSupervisor(e) {
  e.preventDefault();
  if (!activeEventId) return;
  const payload = {
    id: document.getElementById('ev-sup-id').value ? parseInt(document.getElementById('ev-sup-id').value) : null,
    fullName: document.getElementById('ev-sup-name').value.trim(),
    gender: document.getElementById('ev-sup-gender').value,
    phone: document.getElementById('ev-sup-phone').value.trim(),
    roleTitle: document.getElementById('ev-sup-role').value.trim()
  };

  const btn = e.target.querySelector('button[type="submit"]');
  await runLocked('save-ev-sup', btn, async () => {
    try {
      const res = await apiPost(`/api/events/${activeEventId}/supervisors`, payload);
      if (res && res.supervisor) {
        const idx = db.eventSupervisors.findIndex(x => Number(x.id) === Number(res.supervisor.id));
        if (idx >= 0) db.eventSupervisors[idx] = res.supervisor;
        else db.eventSupervisors.push(res.supervisor);
      }
      renderEventDetailView();
      closeModal('modal-event-supervisor');
      showToast(t('toast_supervisor_saved'), 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

async function deleteEventSupervisor(sid) {
  if (!(await askConfirm({ title: t('btn_delete'), message: t('confirm_delete_generic'), danger: true }))) return;
  if (!activeEventId) return;
  try {
    await apiDelete(`/api/events/${activeEventId}/supervisors/${sid}`);
    db.eventSupervisors = db.eventSupervisors.filter(x => Number(x.id) !== Number(sid));
    renderEventDetailView();
    showToast(t('toast_supervisor_deleted'), 'info');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function openEventPrintModal(mode) {
  document.getElementById('modal-event-print-config').classList.add('active');
}

function getEventPrintSelectedCols() {
  return {
    idx: !!document.getElementById('pcol-index')?.checked,
    student: !!document.getElementById('pcol-student')?.checked,
    father: !!document.getElementById('pcol-father')?.checked,
    mother: !!document.getElementById('pcol-mother')?.checked,
    phone: !!document.getElementById('pcol-phone')?.checked,
    price: !!document.getElementById('pcol-price')?.checked,
    paid: !!document.getElementById('pcol-paid')?.checked,
    notes: !!document.getElementById('pcol-notes')?.checked,
    sig: !!document.getElementById('pcol-sig')?.checked,
    includeSups: !!document.getElementById('pcol-include-sups')?.checked,
    supPhone: !!document.getElementById('pcol-sup-phone')?.checked,
    supRole: !!document.getElementById('pcol-sup-role')?.checked
  };
}

function executeCustomEventPrint() {
  const ev = (db.events || []).find(x => Number(x.id) === Number(activeEventId));
  if (!ev) return;
  const cols = getEventPrintSelectedCols();
  const parts = (db.eventParticipants || []).filter(p => Number(p.event_id) === Number(activeEventId));
  const sups = (db.eventSupervisors || []).filter(s => Number(s.event_id) === Number(activeEventId));

  const headers = [];
  if (cols.idx) headers.push('#');
  if (cols.student) headers.push(t('ev_th_student'));
  if (cols.father) headers.push(t('ev_th_father'));
  if (cols.mother) headers.push(t('ev_th_mother'));
  if (cols.phone) headers.push(t('ev_th_father_phone'));
  if (cols.price) headers.push(t('ev_th_price'));
  if (cols.paid) headers.push(t('ev_th_paid'));
  if (cols.notes) headers.push(t('th_notes'));
  if (cols.sig) headers.push(t('pcol_signature'));

  const bodyRows = parts.map((p, i) => {
    const cells = [];
    if (cols.idx) cells.push(`<td>${i + 1}</td>`);
    if (cols.student) cells.push(`<td><strong>${escapeHtml(p.student_name)}</strong></td>`);
    if (cols.father) cells.push(`<td>${escapeHtml(p.father_name)}</td>`);
    if (cols.mother) cells.push(`<td>${escapeHtml(p.mother_name)}</td>`);
    if (cols.phone) cells.push(`<td dir="ltr">${escapeHtml(p.father_phone || '-')}</td>`);
    if (cols.price) cells.push(`<td>${escapeHtml(formatMoney(p.price || 0))}</td>`);
    if (cols.paid) {
      const rem = Math.max(0, (Number(p.price) || 0) - (Number(p.paid) || 0));
      cells.push(`<td>${escapeHtml(formatMoney(p.paid || 0))} / ${escapeHtml(formatMoney(rem))}</td>`);
    }
    if (cols.notes) cells.push(`<td>${escapeHtml(p.notes || '')}</td>`);
    if (cols.sig) cells.push(`<td style="min-width:85px;"></td>`);
    return `<tr>${cells.join('')}</tr>`;
  }).join('');

  let supsHtml = '';
  if (cols.includeSups && sups.length > 0) {
    const sHeaders = ['#', t('th_full_name'), t('ev_th_gender')];
    if (cols.supPhone) sHeaders.push(t('th_phone'));
    if (cols.supRole) sHeaders.push(t('ev_th_role_title'));

    const sRows = sups.map((s, i) => {
      const sc = [`<td>${i + 1}</td>`, `<td><strong>${escapeHtml(s.full_name)}</strong></td>`, `<td>${escapeHtml(t(s.gender === 'female' ? 'gender_female_sup' : 'gender_male_sup'))}</td>`];
      if (cols.supPhone) sc.push(`<td dir="ltr">${escapeHtml(s.phone || '-')}</td>`);
      if (cols.supRole) sc.push(`<td>${escapeHtml(s.role_title || '-')}</td>`);
      return `<tr>${sc.join('')}</tr>`;
    }).join('');

    supsHtml = `
      <h4 class="print-event-section-title">${escapeHtml(t('ev_tab_supervisors'))} (${sups.length})</h4>
      <table class="print-event-table">
        <thead><tr>${sHeaders.map(h => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>
        <tbody>${sRows}</tbody>
      </table>
    `;
  }

  const area = document.getElementById('print-event-area');
  area.innerHTML = `
    <div class="print-event-sheet">
      <div class="print-event-header">
        <div style="display:flex;align-items:center;gap:12px;">
          ${db.orgLogo ? `<img src="${escapeHtml(db.orgLogo)}" alt="Logo">` : ''}
          <div>
            <h2 style="margin:0;font-size:18px;">${escapeHtml(db.orgName)}</h2>
            <div style="font-size:13px;font-weight:700;color:#475569;">${escapeHtml(ev.title)} (${escapeHtml(t(ev.event_type === 'trip' ? 'ev_type_trip' : 'ev_type_course'))})</div>
          </div>
        </div>
        <div style="text-align:end;font-size:12px;">
          <div><strong>${escapeHtml(t('th_date'))}:</strong> ${escapeHtml(ev.event_date || '-')}</div>
          <div><strong>${escapeHtml(t('ev_kpi_participants'))}:</strong> ${parts.length}</div>
        </div>
      </div>
      <table class="print-event-table">
        <thead><tr>${headers.map(h => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>
        <tbody>${bodyRows}</tbody>
      </table>
      ${supsHtml}
    </div>
  `;

  closeModal('modal-event-print-config');
  document.body.classList.remove('printing-receipt', 'printing-qr-cards');
  document.body.classList.add('printing-event');
  setTimeout(() => {
    window.print();
    setTimeout(() => document.body.classList.remove('printing-event'), 500);
  }, 150);
}

async function executeCustomEventExcel() {
  const ev = (db.events || []).find(x => Number(x.id) === Number(activeEventId));
  if (!ev || typeof ExcelJS === 'undefined') return;
  const cols = getEventPrintSelectedCols();
  const parts = (db.eventParticipants || []).filter(p => Number(p.event_id) === Number(activeEventId));
  const sups = (db.eventSupervisors || []).filter(s => Number(s.event_id) === Number(activeEventId));

  try {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(ev.title.slice(0, 28) || 'Event');
    sheet.views = [{ rightToLeft: currentLang === 'ar' }];

    const headers = [];
    if (cols.idx) headers.push('#');
    if (cols.student) headers.push(t('ev_th_student'));
    if (cols.father) headers.push(t('ev_th_father'));
    if (cols.mother) headers.push(t('ev_th_mother'));
    if (cols.phone) headers.push(t('ev_th_father_phone'));
    if (cols.price) headers.push(t('ev_th_price'));
    if (cols.paid) headers.push(t('ev_th_paid'));
    if (cols.notes) headers.push(t('th_notes'));
    if (cols.sig) headers.push(t('pcol_signature'));
    sheet.addRow(headers);

    parts.forEach((p, i) => {
      const row = [];
      if (cols.idx) row.push(i + 1);
      if (cols.student) row.push(p.student_name);
      if (cols.father) row.push(p.father_name);
      if (cols.mother) row.push(p.mother_name);
      if (cols.phone) row.push(p.father_phone || '');
      if (cols.price) row.push(Number(p.price) || 0);
      if (cols.paid) row.push(`${Number(p.paid) || 0} / ${Math.max(0, (Number(p.price) || 0) - (Number(p.paid) || 0))}`);
      if (cols.notes) row.push(p.notes || '');
      if (cols.sig) row.push('');
      sheet.addRow(row);
    });

    if (cols.includeSups && sups.length > 0) {
      sheet.addRow([]);
      const sHeaders = ['#', t('th_full_name'), t('ev_th_gender')];
      if (cols.supPhone) sHeaders.push(t('th_phone'));
      if (cols.supRole) sHeaders.push(t('ev_th_role_title'));
      sheet.addRow(sHeaders);
      sups.forEach((s, i) => {
        const sr = [i + 1, s.full_name, t(s.gender === 'female' ? 'gender_female_sup' : 'gender_male_sup')];
        if (cols.supPhone) sr.push(s.phone || '');
        if (cols.supRole) sr.push(s.role_title || '');
        sheet.addRow(sr);
      });
    }

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const link = document.createElement('a');
    const evUrl = URL.createObjectURL(blob);
    link.href = evUrl;
    link.download = `${ev.title.replace(/\s+/g, '_')}_${ev.event_date || 'list'}.xlsx`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(evUrl), 1500);
    closeModal('modal-event-print-config');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ================= 21. Team Users (RBAC) & Audit Log =================
function switchAdminTeamTab(tab) {
  document.getElementById('tab-admin-users').classList.toggle('active', tab === 'users');
  document.getElementById('tab-admin-audit').classList.toggle('active', tab === 'audit');
  document.getElementById('team-users-panel').style.display = tab === 'users' ? 'block' : 'none';
  document.getElementById('audit-log-panel').style.display = tab === 'audit' ? 'block' : 'none';
  if (tab === 'audit') refreshAuditLogs();
}

function renderTeamUsers() {
  const tbody = document.getElementById('team-users-tbody');
  if (!tbody) return;
  const users = db.users || [];
  if (users.length === 0) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="5">${escapeHtml(t('empty_users'))}</td></tr>`;
    return;
  }
  tbody.innerHTML = users.map(u => `
    <tr>
      <td><strong>${escapeHtml(u.fullName)}</strong></td>
      <td dir="ltr">${escapeHtml(u.username)}</td>
      <td><span class="badge ${u.role === 'teacher' ? 'badge-purple' : 'badge-info'}">${escapeHtml(t(u.role === 'teacher' ? 'role_teacher' : 'role_secretary'))}</span></td>
      <td><span class="badge ${u.isActive ? 'badge-success' : 'badge-danger'}">${escapeHtml(t(u.isActive ? 'user_active_badge' : 'user_inactive_badge'))}</span></td>
      <td class="actions-cell">
        <button type="button" class="btn btn-warning btn-sm" onclick="openUserModal(${u.id})"><i class="fa-solid fa-pen"></i></button>
        <button type="button" class="btn btn-danger btn-sm" onclick="deleteTeamUser(${u.id})"><i class="fa-solid fa-trash"></i></button>
      </td>
    </tr>
  `).join('');
}

function toggleUserClassesChecklist() {
  const role = document.getElementById('user-role')?.value;
  const group = document.getElementById('user-assigned-classes-group');
  if (group) group.style.display = role === 'teacher' ? 'block' : 'none';
}

function openUserModal(editId = null) {
  const wrap = document.getElementById('user-classes-checklist');
  let assigned = [];

  if (editId) {
    const u = (db.users || []).find(x => Number(x.id) === Number(editId));
    if (u) {
      document.getElementById('user-edit-id').value = u.id;
      document.getElementById('user-fullname').value = u.fullName;
      document.getElementById('user-username').value = u.username;
      document.getElementById('user-password').value = '';
      document.getElementById('user-role').value = u.role;
      document.getElementById('user-is-active').checked = !!u.isActive;
      document.getElementById('user-modal-title').innerText = t('modal_edit_user');
      assigned = u.assignedClassIds || [];
    }
  } else {
    document.getElementById('user-edit-id').value = '';
    document.getElementById('user-fullname').value = '';
    document.getElementById('user-username').value = '';
    document.getElementById('user-password').value = '';
    document.getElementById('user-role').value = 'secretary';
    document.getElementById('user-is-active').checked = true;
    document.getElementById('user-modal-title').innerText = t('modal_add_user');
  }

  if (wrap) {
    wrap.innerHTML = db.classes.map(c => `
      <label class="class-checkbox-item">
        <input type="checkbox" value="${c.id}" ${assigned.includes(c.id) ? 'checked' : ''}>
        <span class="cname">${escapeHtml(c.name)}</span>
      </label>
    `).join('');
  }
  toggleUserClassesChecklist();
  document.getElementById('modal-user').classList.add('active');
}

async function saveTeamUser(e) {
  e.preventDefault();
  const assignedClassIds = Array.from(document.querySelectorAll('#user-classes-checklist input[type="checkbox"]:checked')).map(cb => parseInt(cb.value));
  const payload = {
    id: document.getElementById('user-edit-id').value ? parseInt(document.getElementById('user-edit-id').value) : null,
    fullName: document.getElementById('user-fullname').value.trim(),
    username: document.getElementById('user-username').value.trim(),
    password: document.getElementById('user-password').value,
    role: document.getElementById('user-role').value,
    assignedClassIds,
    isActive: !!document.getElementById('user-is-active').checked
  };

  const btn = e.target.querySelector('button[type="submit"]');
  await runLocked('save-user', btn, async () => {
    try {
      const res = await apiPost('/api/users', payload);
      if (res && res.user) {
        const idx = db.users.findIndex(x => Number(x.id) === Number(res.user.id));
        if (idx >= 0) db.users[idx] = res.user;
        else db.users.unshift(res.user);
      }
      renderTeamUsers();
      closeModal('modal-user');
      showToast(t('toast_user_saved'), 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

async function deleteTeamUser(uid) {
  if (!(await askConfirm({ title: t('btn_delete'), message: t('confirm_delete_generic'), danger: true }))) return;
  try {
    await apiDelete('/api/users/' + uid);
    db.users = (db.users || []).filter(u => Number(u.id) !== Number(uid));
    renderTeamUsers();
    showToast(t('toast_user_deleted'), 'info');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function refreshAuditLogs() {
  try {
    const res = await apiGet('/api/audit-logs');
    db.auditLogs = res.logs || [];
    renderAuditLogs();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function renderAuditLogs() {
  const tbody = document.getElementById('audit-logs-tbody');
  if (!tbody) return;
  const q = (document.getElementById('audit-search-input')?.value || '').trim().toLowerCase();
  const list = (db.auditLogs || []).filter(l => {
    if (!q) return true;
    return `${l.actor_name || ''} ${l.action_type || ''} ${l.details || ''} ${l.created_at || ''}`.toLowerCase().includes(q);
  });
  if (list.length === 0) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="4">${escapeHtml(t('empty_audit_logs'))}</td></tr>`;
    return;
  }
  tbody.innerHTML = list.map(l => `
    <tr>
      <td dir="ltr" style="font-size:12px;">${escapeHtml(String(l.created_at || '').slice(0, 16).replace('T', ' '))}</td>
      <td><strong>${escapeHtml(l.actor_name || '-')}</strong> <small class="muted-small">(${escapeHtml(l.actor_role || '-')})</small></td>
      <td><span class="badge badge-info">${escapeHtml(l.action_type)}</span></td>
      <td>${escapeHtml(l.details || '-')}</td>
    </tr>
  `).join('');
}

// ================= 22. Global Broadcast Banner (Managed from Telegram) =================
function renderGlobalBroadcast(broadcast) {
  const banner = document.getElementById('global-broadcast-banner');
  const txt = document.getElementById('global-broadcast-text');
  if (!banner || !txt) return;
  if (!broadcast || !broadcast.message) {
    banner.style.display = 'none';
    return;
  }
  const dismissedId = localStorage.getItem('maseer_dismissed_broadcast');
  if (String(dismissedId) === String(broadcast.id)) {
    banner.style.display = 'none';
    return;
  }
  txt.innerText = broadcast.message;
  banner.dataset.bid = String(broadcast.id);
  banner.style.display = 'flex';
}

function dismissGlobalBroadcast() {
  const banner = document.getElementById('global-broadcast-banner');
  if (!banner) return;
  if (banner.dataset.bid) localStorage.setItem('maseer_dismissed_broadcast', banner.dataset.bid);
  banner.style.display = 'none';
}

// ================= 23. Activation / License Code Redemption =================
async function redeemLicenseCode() {
  const input = document.getElementById('redeem-license-input');
  const btn = document.getElementById('btn-redeem-license');
  const code = (input?.value || '').trim().toUpperCase();
  if (!code) return;

  await runLocked('redeem-code', btn, async () => {
    try {
      const res = await apiPost('/api/plan/redeem-code', { code });
      if (input) input.value = '';
      showToast(t('toast_code_redeemed', {
        plan: res.packageName || res.packageId,
        date: String(res.subscriptionEnd || '').slice(0, 10)
      }), 'success', 5200);
      await refreshPlanFromServer();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

// ================= 24. Monthly Financial Analytics Charts =================
function renderDashboardAnalyticsCharts() {
  const finChart = document.getElementById('dash-finance-chart');
  const clsChart = document.getElementById('dash-classes-chart');
  if (!finChart || !clsChart || getRole() !== 'admin') return;

  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }

  const totals = months.map(m => {
    const inc = db.transactions.filter(tr => tr.type === 'income' && String(tr.date || '').startsWith(m)).reduce((s, tr) => s + tr.amount, 0);
    const exp = db.transactions.filter(tr => tr.type === 'expense' && String(tr.date || '').startsWith(m)).reduce((s, tr) => s + tr.amount, 0);
    return { month: m, label: m.slice(5), inc, exp };
  });
  const maxVal = Math.max(100, ...totals.map(x => Math.max(x.inc, x.exp)));

  finChart.innerHTML = totals.map(x => {
    const incH = Math.max(4, Math.round((x.inc / maxVal) * 125));
    const expH = Math.max(4, Math.round((x.exp / maxVal) * 125));
    return `
      <div class="bar-month-group" title="${x.month}: +${formatMoney(x.inc)} / -${formatMoney(x.exp)}">
        <div class="bar-pair">
          <div class="bar-col inc" style="height:${x.inc > 0 ? incH : 3}px;"></div>
          <div class="bar-col exp" style="height:${x.exp > 0 ? expH : 3}px;"></div>
        </div>
        <span class="bar-month-lbl">${escapeHtml(x.label)}</span>
      </div>
    `;
  }).join('');

  // Top classes by revenue (from enrolled students' paid total divided equally across enrolled classes)
  const revByClass = new Map();
  db.classes.forEach(c => revByClass.set(c.id, { name: c.name, revenue: 0 }));
  db.students.forEach(s => {
    const paid = getStudentPaidTotal(s.id);
    if (paid <= 0 || !s.classIds || s.classIds.length === 0) return;
    const share = paid / s.classIds.length;
    s.classIds.forEach(cid => {
      if (revByClass.has(cid)) revByClass.get(cid).revenue += share;
    });
  });

  const ranked = Array.from(revByClass.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 5);
  const topMax = Math.max(1, ...ranked.map(r => r.revenue));
  if (ranked.length === 0) {
    clsChart.innerHTML = `<p class="muted-small" style="padding:14px;text-align:center;">${escapeHtml(t('empty_classes'))}</p>`;
    return;
  }
  clsChart.innerHTML = ranked.map(r => {
    const pct = Math.min(100, Math.round((r.revenue / topMax) * 100));
    return `
      <div class="class-rev-row">
        <div class="class-rev-top">
          <span>${escapeHtml(r.name)}</span>
          <span style="color:var(--primary);">${escapeHtml(formatMoney(Math.round(r.revenue)))}</span>
        </div>
        <div class="collection-track">
          <div class="collection-fill" style="width:${pct}%;"></div>
        </div>
      </div>
    `;
  }).join('');
}

// ================= 25. Quick Renewals & One-Click Pay =================
function openQuickRenewalsModal() {
  const container = document.getElementById('quick-renewals-list');
  if (!container) return;

  const urgent = [];
  db.students.forEach(s => {
    const cs = s.classSessions || {};
    (s.classIds || []).forEach(cid => {
      const rem = cs[cid] !== undefined ? Number(cs[cid]) : (cs[String(cid)] !== undefined ? Number(cs[String(cid)]) : 4);
      if (rem <= 1) {
        const cls = classesMap.get(cid);
        urgent.push({ student: s, classId: cid, className: cls ? cls.name : '-', price: cls ? cls.price : 0, monthlySessions: cls ? (cls.monthlySessions || 4) : 4, rem });
      }
    });
  });
  urgent.sort((a, b) => a.rem - b.rem);

  if (urgent.length === 0) {
    container.innerHTML = `<p style="text-align:center;color:var(--success);font-weight:800;padding:24px;">${escapeHtml(t('empty_quick_renewals'))}</p>`;
  } else {
    container.innerHTML = urgent.map(item => `
      <div class="absent-notify-row" style="flex-wrap:wrap;">
        <div style="flex:1;min-width:170px;">
          <strong>${escapeHtml(item.student.name)}</strong>
          <div class="muted-small">${escapeHtml(item.className)} • ${item.rem <= 0
            ? `<span style="color:var(--danger);font-weight:900;">${escapeHtml(t('session_expired_alert', { count: item.rem }))}</span>`
            : escapeHtml(t('session_left_label', { count: item.rem }))}</div>
        </div>
        <div style="display:flex;gap:6px;align-items:center;">
          <input type="number" id="qrn-amt-${item.student.id}-${item.classId}" class="form-control" style="margin-top:0;width:95px;padding:6px 8px;" value="${item.price}">
          <button type="button" class="btn btn-success btn-sm" onclick="executeQuickRenewAndPay(${item.student.id}, ${item.classId}, ${item.monthlySessions})">
            <i class="fa-solid fa-bolt"></i> ${escapeHtml(t('btn_pay_and_renew'))}
          </button>
        </div>
      </div>
    `).join('');
  }
  document.getElementById('modal-quick-renewals').classList.add('active');
}

async function executeQuickRenewAndPay(studentId, classId, sessionsToAdd) {
  const amtInput = document.getElementById(`qrn-amt-${studentId}-${classId}`);
  const amount = parseFloat(amtInput?.value) || 0;
  await runLocked(`qrn-${studentId}-${classId}`, null, async () => {
    try {
      const res = await apiPost(`/api/students/${studentId}/quick-renew-pay`, { classId, amount, sessionsToAdd });
      const stu = studentsMap.get(Number(studentId));
      if (stu && res.classSessions) stu.classSessions = res.classSessions;
      if (res.transaction) {
        const tr = res.transaction;
        db.transactions.unshift({
          id: Number(tr.id), date: tr.date, type: tr.type,
          studentId: tr.student_id ? Number(tr.student_id) : null,
          amount: Number(tr.amount) || 0, notes: tr.notes || ''
        });
      }
      saveDB();
      renderStudents();
      renderFinance();
      openQuickRenewalsModal();
      showToast(t('toast_quick_renew_done'), 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

// ================= 26. Teacher Payroll Calculator (% or Per-Session) =================
async function loadTeacherPayroll() {
  const monthInput = document.getElementById('payroll-month');
  const month = (monthInput && monthInput.value) ? monthInput.value : new Date().toISOString().slice(0, 7);
  if (monthInput && !monthInput.value) monthInput.value = month;
  const panel = document.getElementById('payroll-summary-panel');
  if (!panel) return;

  try {
    const res = await apiGet(`/api/payroll/summary?month=${encodeURIComponent(month)}`);
    const rows = res.summary || [];
    panel.style.display = 'block';
    panel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px;">
        <h4 style="margin:0;">${escapeHtml(t('payroll_title', { month }))}</h4>
        <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('payroll-summary-panel').style.display='none'">✕</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>${escapeHtml(t('th_name'))}</th>
              <th>${escapeHtml(t('th_role'))}</th>
              <th>${escapeHtml(t('lbl_staff_pay_mode'))}</th>
              <th>${escapeHtml(t('th_amount'))}</th>
              <th>${escapeHtml(t('th_actions'))}</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(r => `
              <tr>
                <td><strong>${escapeHtml(r.name)}</strong></td>
                <td>${escapeHtml(r.role)}</td>
                <td><span class="muted-small">${escapeHtml(r.basisText)}</span></td>
                <td><strong style="color:var(--primary);">${escapeHtml(formatMoney(r.calculatedAmount))}</strong></td>
                <td>${r.calculatedAmount > 0 ? `<button type="button" class="btn btn-success btn-sm" data-sname="${escapeHtml(r.name)}" data-amt="${r.calculatedAmount}" data-month="${escapeHtml(month)}" onclick="payTeacherSalary(this.dataset.sname, Number(this.dataset.amt), this.dataset.month)">${escapeHtml(t('btn_pay_salary'))}</button>` : '-'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function payTeacherSalary(staffName, amount, month) {
  await runLocked(`pay-${staffName}-${month}`, null, async () => {
    try {
      const res = await apiPost('/api/payroll/pay', { staffName, amount, month });
      if (res.transaction) {
        const tr = res.transaction;
        db.transactions.unshift({
          id: Number(tr.id), date: tr.date, type: tr.type,
          studentId: null, amount: Number(tr.amount) || 0, notes: tr.notes || ''
        });
      }
      saveDB();
      renderFinance();
      showToast(t('toast_salary_paid'), 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

// ================= 27. Public Online Student Registration Form =================
let activePublicRegOrg = '';

async function openPublicRegistrationPage(orgUsername) {
  activePublicRegOrg = orgUsername;
  const loginScreen = document.getElementById('login-screen');
  const regScreen = document.getElementById('public-register-screen');
  const sidebar = document.querySelector('.sidebar');
  const mainWrapper = document.querySelector('.main-wrapper');
  if (loginScreen) loginScreen.style.display = 'none';
  if (sidebar) sidebar.style.display = 'none';
  if (mainWrapper) mainWrapper.style.display = 'none';
  if (regScreen) regScreen.style.display = 'flex';

  try {
    const res = await apiGet(`/api/public/org-info?org=${encodeURIComponent(orgUsername)}`);
    const org = res.organization;
    document.getElementById('pub-reg-org-name').innerText = org.name;
    const logoSlot = document.getElementById('pub-reg-org-logo');
    if (logoSlot && org.logo_url) {
      logoSlot.innerHTML = `<img src="${escapeHtml(org.logo_url)}" alt="Logo">`;
    }
    const listWrap = document.getElementById('pub-reg-classes-list');
    if (listWrap) {
      listWrap.innerHTML = (res.classes || []).map(c => `
        <label class="class-checkbox-item">
          <input type="checkbox" value="${c.id}">
          <span class="cname">${escapeHtml(c.name)}</span>
          <span class="cprice">${escapeHtml(formatMoney(c.price || 0))}</span>
        </label>
      `).join('');
    }
  } catch (err) {
    document.getElementById('pub-reg-org-name').innerText = err.message || 'Not Found';
    const form = document.getElementById('form-public-register');
    if (form) form.style.display = 'none';
  }
}

async function submitPublicRegistration(e) {
  e.preventDefault();
  const classIds = Array.from(document.querySelectorAll('#pub-reg-classes-list input[type="checkbox"]:checked')).map(cb => parseInt(cb.value));
  const btn = document.getElementById('btn-pub-reg-submit');

  await runLocked('pub-reg', btn, async () => {
    try {
      await apiPost('/api/public/register', {
        orgUsername: activePublicRegOrg,
        studentName: document.getElementById('pub-reg-student-name').value.trim(),
        parentName: document.getElementById('pub-reg-parent-name').value.trim(),
        phone: document.getElementById('pub-reg-phone').value.trim(),
        notes: document.getElementById('pub-reg-notes').value.trim(),
        website: document.getElementById('pub-reg-website')?.value || '',
        classIds
      });
      document.getElementById('form-public-register').style.display = 'none';
      document.getElementById('pub-reg-success').style.display = 'flex';
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

function copyPublicRegisterLink() {
  const url = `${PUBLIC_WEB_URL}/?register=${encodeURIComponent(db.orgUsername || '')}`;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(() => showToast(t('toast_reg_link_copied'), 'success'));
  } else {
    prompt(t('btn_copy_reg_link'), url);
  }
}

function updatePendingRegBadge() {
  const badge = document.getElementById('pending-reg-badge');
  if (!badge) return;
  const cnt = Number(db.pendingRegCount) || 0;
  badge.innerText = String(cnt);
  badge.style.display = cnt > 0 ? 'inline-block' : 'none';
}

async function openRegistrationsModal() {
  const container = document.getElementById('registrations-list');
  if (!container) return;
  document.getElementById('modal-registrations').classList.add('active');
  container.innerHTML = `<p style="text-align:center;padding:16px;"><i class="fa-solid fa-spinner fa-spin"></i></p>`;
  try {
    const res = await apiGet('/api/registrations');
    const reqs = res.requests || [];
    db.pendingRegCount = reqs.length;
    updatePendingRegBadge();
    if (reqs.length === 0) {
      container.innerHTML = `<p style="text-align:center;color:var(--text-muted);padding:20px;">${escapeHtml(t('empty_registrations'))}</p>`;
      return;
    }
    container.innerHTML = reqs.map(r => {
      const sepList = currentLang === 'ar' ? '، ' : ', ';
      const cNames = (r.classIds || []).map(cid => classesMap.get(cid)?.name).filter(Boolean).join(sepList);
      return `
        <div class="absent-notify-row" style="flex-wrap:wrap;">
          <div style="flex:1;min-width:190px;">
            <strong>${escapeHtml(r.studentName)}</strong>
            <div class="muted-small">${escapeHtml(r.parentName)} • <span dir="ltr">${escapeHtml(r.phone)}</span></div>
            ${cNames ? `<div style="margin-top:3px;"><span class="badge badge-info">${escapeHtml(cNames)}</span></div>` : ''}
            ${r.notes ? `<div class="muted-small">${escapeHtml(r.notes)}</div>` : ''}
          </div>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-success btn-sm" onclick="approveRegistrationRequest(${r.id})">
              <i class="fa-solid fa-check"></i> ${escapeHtml(t('btn_approve_reg'))}
            </button>
            <button type="button" class="btn btn-danger btn-sm" onclick="rejectRegistrationRequest(${r.id})">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        </div>
      `;
    }).join('');
  } catch (err) {
    container.innerHTML = `<p style="color:var(--danger);text-align:center;padding:16px;">${escapeHtml(err.message)}</p>`;
  }
}

async function approveRegistrationRequest(regId) {
  try {
    const res = await apiPost(`/api/registrations/${regId}/approve`, {});
    if (res && res.student) {
      const s = res.student;
      db.students.unshift({
        id: Number(s.id), name: s.name, classIds: (s.classIds || []).map(Number),
        classSessions: s.classSessions || {}, parent: s.parent || '', phone: s.phone || '',
        isPhoneNA: !!s.isPhoneNA, isFeeNA: !!s.isFeeNA, manualFee: null,
        qrCode: s.qr_code, createdAt: s.created_at
      });
    }
    saveDB();
    renderStudents();
    renderClasses();
    showToast(t('toast_reg_approved'), 'success');
    await openRegistrationsModal();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function rejectRegistrationRequest(regId) {
  if (!(await askConfirm({ title: t('btn_delete'), message: t('confirm_delete_generic'), danger: true }))) return;
  try {
    await apiDelete('/api/registrations/' + regId);
    await openRegistrationsModal();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ================= 28. Bulk Excel Student Import =================
let pendingImportRows = [];

function openBulkImportModal() {
  pendingImportRows = [];
  document.getElementById('bulk-import-preview').style.display = 'none';
  document.getElementById('btn-confirm-bulk-import').style.display = 'none';
  document.getElementById('bulk-import-file').value = '';
  document.getElementById('modal-bulk-import').classList.add('active');
}

async function downloadImportTemplate() {
  if (typeof ExcelJS === 'undefined') return;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Students');
  ws.addRow(['name', 'parent', 'phone', 'classes', 'manual_fee']);
  ws.addRow(['أحمد بن علي', 'محمد بن علي', '0555123456', db.classes[0]?.name || 'رياضيات', '']);
  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const a = document.createElement('a');
  const tplUrl = URL.createObjectURL(blob);
  a.href = tplUrl;
  a.download = 'maseer_students_template.xlsx';
  a.click();
  setTimeout(() => URL.revokeObjectURL(tplUrl), 1500);
}

async function previewBulkImportFile(event) {
  const file = event.target.files && event.target.files[0];
  if (!file || typeof ExcelJS === 'undefined') return;
  try {
    const buf = await file.arrayBuffer();
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf);
    const ws = wb.worksheets[0];
    pendingImportRows = [];
    ws.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const name = String(row.getCell(1).value || '').trim();
      if (!name) return;
      pendingImportRows.push({
        name,
        parent: String(row.getCell(2).value || '').trim(),
        phone: String(row.getCell(3).value || '').trim(),
        classNames: String(row.getCell(4).value || '').trim(),
        manualFee: row.getCell(5).value !== null && row.getCell(5).value !== '' ? Number(row.getCell(5).value) : null
      });
    });

    const prev = document.getElementById('bulk-import-preview');
    const btn = document.getElementById('btn-confirm-bulk-import');
    prev.style.display = 'block';
    prev.innerHTML = `<div class="info-callout-box" style="margin-bottom:8px;"><i class="fa-solid fa-table"></i> <span>${pendingImportRows.length}</span></div>` +
      pendingImportRows.slice(0, 10).map((r, i) => `<div style="font-size:12px;padding:3px 0;border-bottom:1px dashed var(--border-color);">${i + 1}. <strong>${escapeHtml(r.name)}</strong> — ${escapeHtml(r.parent)} (${escapeHtml(r.classNames || '-')})</div>`).join('');
    btn.style.display = pendingImportRows.length > 0 ? 'flex' : 'none';
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function executeBulkStudentImport() {
  if (pendingImportRows.length === 0) return;
  const btn = document.getElementById('btn-confirm-bulk-import');
  await runLocked('bulk-import', btn, async () => {
    try {
      const res = await apiPost('/api/students/bulk-import', { rows: pendingImportRows });
      const stuRes = await apiGet('/api/students');
      db.students = (stuRes.students || []).map(s => ({
        id: Number(s.id), name: s.name, classIds: (s.classIds || []).map(Number),
        classSessions: s.classSessions || {}, parent: s.parent || '', phone: s.phone || '',
        isPhoneNA: !!s.isPhoneNA, isFeeNA: !!s.isFeeNA,
        manualFee: (s.manualFee !== null && s.manualFee !== undefined) ? Number(s.manualFee) : null,
        qrCode: s.qr_code, createdAt: s.created_at
      }));
      saveDB();
      renderStudents();
      renderClasses();
      closeModal('modal-bulk-import');
      showToast(t('toast_bulk_imported', { count: res.importedCount || 0, skipped: res.skippedCount || 0 }), 'success', 5000);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

// ================= 29. Certificates Generator (Single & Bulk Event Certificates) =================
let certTargetNames = [];

function openCertificateModalForStudent(studentId) {
  const s = studentsMap.get(Number(studentId));
  if (!s) return;
  certTargetNames = [s.name];
  document.getElementById('cert-subtitle-input').value = getClassNames(s.classIds).join('، ') || db.orgName;
  document.getElementById('cert-date-input').value = new Date().toISOString().slice(0, 10);
  document.getElementById('cert-director-input').value = (db.currentUser && db.currentUser.name) || db.orgName;
  document.getElementById('modal-certificate').classList.add('active');
}

function openCertificateModalForEvent() {
  const ev = (db.events || []).find(x => Number(x.id) === Number(activeEventId));
  if (!ev) return;
  const parts = (db.eventParticipants || []).filter(p => Number(p.event_id) === Number(activeEventId));
  if (parts.length === 0) { showToast(t('empty_participants'), 'warning'); return; }
  certTargetNames = parts.map(p => p.student_name);
  document.getElementById('cert-subtitle-input').value = ev.title;
  document.getElementById('cert-date-input').value = ev.event_date || new Date().toISOString().slice(0, 10);
  document.getElementById('cert-director-input').value = (db.currentUser && db.currentUser.name) || db.orgName;
  document.getElementById('modal-certificate').classList.add('active');
}

function printCertificatesNow() {
  if (certTargetNames.length === 0) return;
  const heading = document.getElementById('cert-heading-input').value.trim() || 'شهادة مشاركة';
  const subtitle = document.getElementById('cert-subtitle-input').value.trim() || '';
  const dateStr = document.getElementById('cert-date-input').value || new Date().toISOString().slice(0, 10);
  const director = document.getElementById('cert-director-input').value.trim() || db.orgName;
  const theme = document.getElementById('cert-theme-select').value || 'gold';

  const area = document.getElementById('print-certificate-area');
  area.innerHTML = certTargetNames.map(name => `
    <div class="cert-page cert-${escapeHtml(theme)}">
      <div class="cert-inner-border">
        <div style="display:flex;flex-direction:column;align-items:center;gap:8px;">
          ${db.orgLogo ? `<img src="${escapeHtml(db.orgLogo)}" class="cert-logo" alt="Logo">` : ''}
          <div style="font-size:16px;font-weight:800;color:#475569;">${escapeHtml(db.orgName)}</div>
          <div class="cert-heading">${escapeHtml(heading)}</div>
        </div>
        <div class="cert-student-name">${escapeHtml(name)}</div>
        <div class="cert-body-text">${escapeHtml(t('cert_body_template', { org: db.orgName, subtitle }))}</div>
        <div class="cert-footer-row">
          <div>${escapeHtml(t('th_date'))}: <span dir="ltr">${escapeHtml(dateStr)}</span></div>
          <div>${escapeHtml(director)}</div>
        </div>
      </div>
    </div>
  `).join('');

  closeModal('modal-certificate');
  document.body.classList.remove('printing-receipt', 'printing-qr-cards', 'printing-event');
  document.body.classList.add('printing-certificate');
  setTimeout(() => {
    window.print();
    setTimeout(() => document.body.classList.remove('printing-certificate'), 600);
  }, 150);
}


// ================= 30. MASEER v4.0 Core Upgrades =================
function getLocalTodayStr() {
  const offsetMin = (db && db.settings && db.settings.timezoneOffset !== undefined)
    ? Number(db.settings.timezoneOffset)
    : 60;
  return new Date(Date.now() + offsetMin * 60000).toISOString().slice(0, 10);
}

function syncExtraSettingsUI() {
  const rf = document.getElementById('setting-receipt-format');
  if (rf) rf.value = db.settings.receiptFormat || 'a4';
  const tz = document.getElementById('setting-timezone-offset');
  if (tz) tz.value = String(db.settings.timezoneOffset ?? 60);
  const chat = document.getElementById('setting-org-tg-chat');
  if (chat) chat.value = db.settings.orgTelegramChatId || '';
  const tok = document.getElementById('setting-org-tg-token');
  if (tok) { tok.value = ''; tok.placeholder = db.settings.orgTelegramTokenHint || '123456:ABC-DEF...'; }
  const badge = document.getElementById('org-tg-status-badge');
  if (badge) {
    badge.className = db.settings.hasOrgTelegram ? 'badge badge-success' : 'badge badge-warning';
    badge.textContent = db.settings.hasOrgTelegram ? t('tg_connected_badge') : t('tg_disconnected_badge');
  }
}

async function saveOrgExtraSettings() {
  const btn = document.getElementById('btn-save-org-extra-settings');
  const receiptFormat = document.getElementById('setting-receipt-format')?.value || 'a4';
  const timezoneOffset = parseInt(document.getElementById('setting-timezone-offset')?.value || '60', 10);
  const tokVal = (document.getElementById('setting-org-tg-token')?.value || '').trim();
  const chatVal = (document.getElementById('setting-org-tg-chat')?.value || '').trim();
  const payload = { receiptFormat, timezoneOffset, orgTelegramChatId: chatVal };
  if (tokVal) payload.orgTelegramBotToken = tokVal;

  await runLocked('org-extra-settings', btn, async () => {
    try {
      await apiPost('/api/settings', payload);
      db.settings.receiptFormat = receiptFormat;
      db.settings.timezoneOffset = timezoneOffset;
      db.settings.orgTelegramChatId = chatVal;
      if (tokVal) {
        db.settings.hasOrgTelegram = !!(tokVal && chatVal);
        db.settings.orgTelegramTokenHint = '••••' + tokVal.slice(-6);
      } else {
        db.settings.hasOrgTelegram = !!(db.settings.orgTelegramTokenHint && chatVal);
      }
      syncExtraSettingsUI();
      showToast(t('toast_extra_settings_saved'), 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

let syncPollTimer = null;
function startSyncPoller() {
  stopSyncPoller();
  syncPollTimer = setInterval(async () => {
    if (!isAppBooted || document.hidden || !navigator.onLine) return;
    try {
      const res = await apiGet('/api/sync/version');
      if (res.pendingRegCount !== undefined && res.pendingRegCount !== db.pendingRegCount) {
        db.pendingRegCount = res.pendingRegCount;
        updatePendingRegBadge();
      }
      if (res.broadcast !== undefined) renderGlobalBroadcast(res.broadcast);
      if (res.latestReleases) checkAppUpdateBanner(res.latestReleases);
      if (res.dataVersion && Number(res.dataVersion) > Number(db.dataVersion || 0)) {
        await loadAllData();
        rebuildCaches();
        populateClassSelects();
        updateDashboard();
        renderDashboardTodaySessions();
        renderClasses();
        renderStudents();
        renderStaff();
        renderFinance();
        renderDeletedDebts();
        renderTimetable();
        renderEvents();
        showToast(t('toast_sync_updated'), 'info', 2500);
      }
    } catch (e) {}
  }, 25000);
}
function stopSyncPoller() {
  if (syncPollTimer) { clearInterval(syncPollTimer); syncPollTimer = null; }
}

const OFFLINE_QUEUE_KEY = 'maseer_offline_qr_queue_v4';
function getOfflineQueue() {
  try { return JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]'); } catch (e) { return []; }
}
function saveOfflineQueue(q) {
  try { localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(q)); } catch (e) {}
  updateOfflineQueueBadge();
}
function queueOfflineQRScan(payload) {
  const q = getOfflineQueue();
  q.push(Object.assign({}, payload, { queuedAt: Date.now() }));
  saveOfflineQueue(q);
}
function updateOfflineQueueBadge() {
  const q = getOfflineQueue();
  const pill = document.getElementById('offline-queue-pill');
  const cnt = document.getElementById('offline-queue-count');
  if (!pill || !cnt) return;
  cnt.textContent = String(q.length);
  pill.style.display = q.length > 0 ? 'inline-flex' : 'none';
}
async function flushOfflineScanQueue() {
  if (!isAppBooted || !navigator.onLine) return;
  const q = getOfflineQueue();
  if (q.length === 0) return;
  const remaining = [];
  let synced = 0;
  for (const item of q) {
    try {
      await apiPost('/api/attendance/qr-scan', item);
      synced++;
    } catch (err) {
      if (!navigator.onLine || (err && err.message === t('err_network'))) remaining.push(item);
    }
  }
  saveOfflineQueue(remaining);
  if (synced > 0) {
    showToast(t('toast_offline_synced', { count: synced }), 'success');
    await loadAllData();
    rebuildCaches();
    renderStudents();
    updateDashboard();
  }
}
window.addEventListener('online', () => { flushOfflineScanQueue(); });

function compareSemver(a, b) {
  const pa = String(a || '0.0.0').replace(/^v/i, '').split('.').map(Number);
  const pb = String(b || '0.0.0').replace(/^v/i, '').split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) > (pb[i] || 0)) return 1;
    if ((pa[i] || 0) < (pb[i] || 0)) return -1;
  }
  return 0;
}
function checkAppUpdateBanner(releases) {
  if (!releases || !IS_NATIVE_APP) return;
  const platform = (window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform() === 'android') ? 'android' : 'windows';
  const rel = releases[platform];
  if (!rel || !rel.version || !rel.download_url) return;
  if (compareSemver(rel.version, APP_VERSION) > 0) {
    const bar = document.getElementById('app-update-banner');
    const txt = document.getElementById('app-update-text');
    const lnk = document.getElementById('app-update-link');
    if (bar && txt && lnk) {
      txt.textContent = t('update_available_msg', { ver: rel.version });
      lnk.href = rel.download_url;
      bar.style.display = 'flex';
    }
  }
}

let backupPassResolve = null;
function askBackupPassphrase() {
  return new Promise((resolve) => {
    backupPassResolve = resolve;
    const inp = document.getElementById('backup-pass-input');
    if (inp) inp.value = '';
    const title = document.getElementById('backup-pass-title');
    if (title) title.textContent = t('modal_backup_pass_title');
    document.getElementById('modal-backup-pass').classList.add('active');
    setTimeout(() => inp?.focus(), 60);
  });
}
function submitBackupPassModal(e) {
  e.preventDefault();
  const val = document.getElementById('backup-pass-input')?.value || '';
  if (val.length < 6) return;
  closeModal('modal-backup-pass');
  if (backupPassResolve) { const r = backupPassResolve; backupPassResolve = null; r(val); }
}
function cancelBackupPassModal() {
  closeModal('modal-backup-pass');
  if (backupPassResolve) { const r = backupPassResolve; backupPassResolve = null; r(null); }
}
async function deriveAesKeyFromPass(passphrase, saltBytes) {
  const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), { name: 'PBKDF2' }, false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: saltBytes, iterations: 120000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
function bytesToBase64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}
function base64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function encryptBackupAESGCM(plainText, passphrase) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKeyFromPass(passphrase, salt);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plainText)));
  return 'MASEER-AES-V4:' + JSON.stringify({ s: bytesToBase64(salt), iv: bytesToBase64(iv), ct: bytesToBase64(cipher) });
}
async function decryptBackupAESGCM(payload, passphrase) {
  const parsed = JSON.parse(payload.slice('MASEER-AES-V4:'.length));
  const key = await deriveAesKeyFromPass(passphrase, base64ToBytes(parsed.s));
  const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: base64ToBytes(parsed.iv) }, key, base64ToBytes(parsed.ct));
  return new TextDecoder().decode(plainBuf);
}

function openCommandPalette() {
  if (!isAppBooted) return;
  const inp = document.getElementById('cmd-palette-input');
  if (inp) inp.value = '';
  document.getElementById('modal-cmd-palette').classList.add('active');
  renderCommandPaletteResults();
  setTimeout(() => inp?.focus(), 50);
}
function renderCommandPaletteResults() {
  const wrap = document.getElementById('cmd-palette-results');
  if (!wrap) return;
  const q = (document.getElementById('cmd-palette-input')?.value || '').trim().toLowerCase();
  const items = [];
  const navs = [
    ['dashboard', t('menu_dashboard'), 'fa-chart-pie'],
    ['classes', t('menu_classes'), 'fa-layer-group'],
    ['students', t('menu_students'), 'fa-user-graduate'],
    ['attendance', t('menu_attendance'), 'fa-calendar-check'],
    ['timetable', t('menu_timetable'), 'fa-calendar-week'],
    ['events', t('menu_events'), 'fa-bus'],
    ['finance', t('menu_finance'), 'fa-wallet'],
    ['reports', t('menu_reports'), 'fa-sliders']
  ];
  navs.forEach(([sec, label, icon]) => {
    if (!q || label.toLowerCase().includes(q) || sec.includes(q)) {
      items.push(`<button type="button" class="cmd-item" onclick="closeModal('modal-cmd-palette');switchSection('${sec}')"><i class="fa-solid ${icon}"></i><span>${escapeHtml(label)}</span><small>—</small></button>`);
    }
  });
  db.students.filter(s => !q || s.name.toLowerCase().includes(q) || (s.qrCode || '').toLowerCase().includes(q) || (s.phone || '').includes(q)).slice(0, 8).forEach(s => {
    items.push(`<button type="button" class="cmd-item" onclick="closeModal('modal-cmd-palette');showStudentQRModal(${s.id})"><i class="fa-solid fa-qrcode"></i><span>${escapeHtml(s.name)}</span><small>${escapeHtml(s.qrCode || '')}</small></button>`);
  });
  wrap.innerHTML = items.join('') || `<p class="muted-small" style="text-align:center;padding:18px;">—</p>`;
}

document.addEventListener('keydown', (e) => {
  if (!isAppBooted) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    openCommandPalette();
  } else if (e.key === 'F2') {
    e.preventDefault();
    openQRScannerModal();
  } else if (e.key === 'Escape') {
    document.querySelectorAll('.modal.active').forEach(m => {
      if (m.id === 'modal-qr-scanner') closeQRScannerModal();
      else if (m.id === 'modal-parent-portal') closeParentPortalModal();
      else if (m.id === 'modal-backup-pass') cancelBackupPassModal();
      else if (m.id !== 'modal-welcome' && m.id !== 'modal-confirm') m.classList.remove('active');
    });
  }
});
