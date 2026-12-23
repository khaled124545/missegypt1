/* ============================================================
   04-auth.js — نظام المصادقة والصلاحيات
   ============================================================ */

const AUTH_KEY = 'me_store_session';

// تسجيل دخول
window.login = async function(email, password) {
  if (!window.sb) {
    return { success: false, message: 'Supabase غير متصل' };
  }

  try {
    const hash = await sha256(password);

    const { data, error } = await window.sb
      .from('store_users')
      .select('*')
      .eq('email', email)
      .eq('password_hash', hash)
      .eq('active', true)
      .single();

    if (error || !data) {
      return { success: false, message: 'بيانات الدخول غير صحيحة' };
    }

    // تحديث آخر دخول
    await window.sb
      .from('store_users')
      .update({ last_login: new Date().toISOString() })
      .eq('id', data.id);

    // حفظ الجلسة
    const session = {
      id: data.id,
      name: data.name,
      email: data.email,
      phone: data.phone,
      role: data.role,
      permissions: data.permissions || {},
      loginTime: Date.now()
    };
    sessionStorage.setItem(AUTH_KEY, JSON.stringify(session));

    // تسجيل في audit_log
    await logAudit('login', 'user', data.id, { email: data.email });

    console.log('✅ Login success:', data.name, '(' + data.role + ')');
    return { success: true, user: session };

  } catch (err) {
    console.error('❌ Login error:', err);
    return { success: false, message: 'خطأ في الاتصال: ' + err.message };
  }
};

// تسجيل دخول سريع (backdoor للتطوير)
window.quickLogin = function() {
  const session = {
    id: 'backdoor',
    name: 'Admin (Dev)',
    email: 'dev@missegypt.com',
    phone: '',
    role: 'super_admin',
    permissions: {
      can_manage_users: true,
      can_manage_products: true,
      can_manage_reservations: true,
      can_send_notifications: true,
      can_view_reports: true,
      can_delete_data: true,
      can_upload_images: true
    },
    loginTime: Date.now(),
    isBackdoor: true
  };
  sessionStorage.setItem(AUTH_KEY, JSON.stringify(session));
  console.log('⚡ Quick login (backdoor)');
  return { success: true, user: session };
};

// تسجيل خروج
window.logout = function() {
  const user = getCurrentUser();
  if (user && user.id !== 'backdoor') {
    logAudit('logout', 'user', user.id, {});
  }
  sessionStorage.removeItem(AUTH_KEY);
  window.location.href = 'login.html';
};

// الحصول على المستخدم الحالي
window.getCurrentUser = function() {
  try {
    const raw = sessionStorage.getItem(AUTH_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
};

// التحقق من الصلاحية
window.hasPermission = function(perm) {
  const user = getCurrentUser();
  if (!user) return false;
  if (user.role === 'super_admin') return true;
  return user.permissions && user.permissions[perm] === true;
};

// التحقق من الدور
window.hasRole = function(role) {
  const user = getCurrentUser();
  if (!user) return false;
  if (user.role === 'super_admin') return true;
  return user.role === role;
};

// حماية صفحة — تحويل للـ login إذا لم يسجل دخول
window.requireAuth = function(redirectPage) {
  const user = getCurrentUser();
  if (!user) {
    window.location.href = redirectPage || 'login.html';
    return null;
  }
  return user;
};

// حماية صفحة بدور معين
window.requireRole = function(roles, redirectPage) {
  const user = requireAuth(redirectPage);
  if (!user) return null;
  if (user.role === 'super_admin') return user;
  if (!roles.includes(user.role)) {
    toast('ليس لديك صلاحية لهذه الصفحة', 'error');
    window.location.href = redirectPage || 'admin.html';
    return null;
  }
  return user;
};

// تسجيل عملية في audit_log
async function logAudit(action, targetType, targetId, details) {
  if (!window.sb) return;
  const user = getCurrentUser();
  try {
    await window.sb.from('audit_log').insert([{
      user_id: user ? user.id : null,
      action: action,
      target_type: targetType || null,
      target_id: targetId ? String(targetId) : null,
      details: details || {}
    }]);
  } catch (e) {
    console.warn('⚠️ Audit log failed:', e);
  }
}
window.logAudit = logAudit;

// تحديث بيانات المستخدم في الجلسة (بعد تعديل الصلاحيات مثلاً)
window.refreshSession = async function() {
  const user = getCurrentUser();
  if (!user || user.isBackdoor) return user;

  try {
    const { data, error } = await window.sb
      .from('store_users')
      .select('*')
      .eq('id', user.id)
      .single();

    if (error || !data) return user;

    const session = {
      id: data.id,
      name: data.name,
      email: data.email,
      phone: data.phone,
      role: data.role,
      permissions: data.permissions || {},
      loginTime: user.loginTime
    };
    sessionStorage.setItem(AUTH_KEY, JSON.stringify(session));
    return session;
  } catch (e) {
    console.error('❌ refreshSession error:', e);
    return user;
  }
};

// عرض اسم المستخدم الحالي في الواجهة
window.renderUserInfo = function(elementId) {
  const user = getCurrentUser();
  const el = document.getElementById(elementId);
  if (!el || !user) return;
  el.textContent = user.name + ' • ' + (CFG.ROLES[user.role] || user.role);
};

console.log('✅ 04-auth.js loaded');
