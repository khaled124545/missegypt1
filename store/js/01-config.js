/* ============================================================
   01-config.js — الإعدادات الموحّدة لـ Miss Egypt Store
   ============================================================ */

const CFG = {
  // Supabase
  SUPABASE_URL: 'https://eeqzzsmkpiqndxezjazp.supabase.co',
  SUPABASE_KEY: 'sb_publishable_Mu7t2Gf2AT6LOn0UEf-6yQ_JpK2Pz90',

  // المتجر
  STORE_NAME: 'Miss Egypt',
  STORE_TAG: 'كتالوج الموديلات',
  CURRENCY: 'ج',
  WA_ADMIN: '201551164109',

  // التصنيفات
  CATS: ['الكل', 'فساتين', 'عبايات', 'حجاب', 'إكسسوارات'],

  // كلمة مرور backdoor للتطوير (تُحذف في الإنتاج)
  ADMIN_PASS: '123456',

  // حالات الحجز
  RESERVATION_STATUSES: {
    draft: 'مسودة',
    pending: 'بانتظار المراجعة',
    client_edit: 'مطلوب تعديل',
    confirmed: 'مؤكد ✓',
    cancelled: 'ملغى ✗'
  },

  // حالات الفاتورة
  INVOICE_STATUSES: {
    draft: 'مسودة',
    issued: 'صادرة',
    paid: 'مدفوعة',
    cancelled: 'ملغاة'
  },

  // أنواع المخزون
  STOCK_TYPES: {
    exact: 'عدد محدد',
    range10: 'أكثر من 10',
    range20: 'أكثر من 20',
    range50: 'أكثر من 50',
    unlimited: 'متاح دائماً'
  },

  // صلاحيات الأدمن
  PERMISSIONS: {
    can_manage_users: 'إدارة المستخدمين',
    can_manage_products: 'إدارة الموديلات',
    can_manage_reservations: 'إدارة الحجوزات',
    can_send_notifications: 'إرسال الإشعارات',
    can_view_reports: 'عرض التقارير',
    can_delete_data: 'حذف البيانات',
    can_upload_images: 'رفع الصور'
  },

  // الأدوار
  ROLES: {
    super_admin: 'مدير عام',
    admin: 'أدمن',
    editor: 'محرر',
    viewer: 'مشاهد'
  }
};

console.log('✅ 01-config.js loaded');
