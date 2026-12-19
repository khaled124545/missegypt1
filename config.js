/* ================= Miss Egypt — إعدادات النظام ================= */
window.APP_CONFIG = {
  appName: "MISS EGYPT",
  appSubtitle: "بوابة الإنتاج وإدارة الموديلات",
  version: "2.0.0",

  // 🔐 بيانات الدخول (عدّلها كما تشاء)
  auth: {
    users: [
      { username: "admin", password: "missegypt2026", role: "مدير النظام" },
      { username: "khaled", password: "missegypt2026", role: "المدير العام" }
    ],
    rememberKey: "missegypt_session_v2"
  },

  // ⚙️ مراحل الإنتاج بالترتيب
  stages: [
    { id: "cutting", name: "القص والتجهيز", icon: "✂️", weight: 25 },
    { id: "sewing", name: "الخياطة", icon: "🧵", weight: 25 },
    { id: "assembly", name: "التجميع", icon: "🔧", weight: 25 },
    { id: "packing", name: "التغليف النهائي", icon: "📦", weight: 25 }
  ],

  // حالات الموديل
  statuses: {
    active: { label: "قيد التنفيذ", className: "active" },
    done: { label: "مكتمل", className: "done" },
    archived: { label: "مؤرشف", className: "archived" }
  },

  // مفاتيح التخزين المحلي
  storageKeys: {
    state: "missegypt_state_v2",
    theme: "missegypt_theme_v2"
  },

  // بيانات تجريبية أولية عند أول تشغيل
  seedDemoData: true,

  demoModels: [
    {
      id: "ME-201",
      name: "فستان سواريه ملكي",
      stage: "sewing",
      quantity: 120,
      status: "active",
      notes: "قماش حرير مطرز بالذهب",
      createdAt: "2026-12-10T09:00:00.000Z",
      updatedAt: "2026-12-15T11:30:00.000Z",
      archivedAt: null
    },
    {
      id: "ME-202",
      name: "بدلة كلاسيك فاخرة",
      stage: "assembly",
      quantity: 80,
      status: "active",
      notes: "قصّة إيطالية",
      createdAt: "2026-12-11T10:15:00.000Z",
      updatedAt: "2026-12-16T14:20:00.000Z",
      archivedAt: null
    },
    {
      id: "ME-203",
      name: "عباية مطرزة",
      stage: "packing",
      quantity: 150,
      status: "done",
      notes: "جاهز للتسليم",
      createdAt: "2026-12-08T08:00:00.000Z",
      updatedAt: "2026-12-14T16:00:00.000Z",
      archivedAt: null
    },
    {
      id: "ME-190",
      name: "مجموعة شتوية قديمة",
      stage: "cutting",
      quantity: 60,
      status: "archived",
      notes: "تم أرشفتها بعد اكتمال الموسم",
      createdAt: "2026-11-01T09:00:00.000Z",
      updatedAt: "2026-11-20T12:00:00.000Z",
      archivedAt: "2026-11-25T10:00:00.000Z"
    }
  ],

  demoActivity: [
    { text: "تم تشغيل النظام بنجاح", time: new Date().toISOString() },
    { text: "تحديث مرحلة التجميع للموديل ME-202", time: new Date(Date.now() - 12 * 60000).toISOString() },
    { text: "إضافة الموديل ME-203 إلى الإنتاج", time: new Date(Date.now() - 45 * 60000).toISOString() }
  ]
};