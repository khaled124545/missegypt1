/* ============================================================
   13-customer.js — نظام العملاء (تسجيل + لوحة تحكم)
   ============================================================ */

// ===== تسجيل حساب جديد =====
window.customerRegister = async function(name, email, phone, password) {
  if (!window.sb) return { success: false, message: 'Supabase غير متصل' };

  try {
    // التحقق من عدم وجود الإيميل
    const { data: existing } = await window.sb
      .from('store_users')
      .select('id')
      .eq('email', email)
      .single();

    if (existing) {
      return { success: false, message: 'البريد الإلكتروني مستخدم بالفعل' };
    }

    const hash = await sha256(password);

    // الصلاحيات الافتراضية للعميل
    const defaultPermissions = {
      can_view_catalog: true,
      can_place_orders: true,
      can_view_own_orders: true,
      can_edit_profile: true,
      can_receive_notifications: true
    };

    const { data, error } = await window.sb
      .from('store_users')
      .insert([{
        name,
        email,
        phone,
        password_hash: hash,
        role: 'customer',
        permissions: defaultPermissions,
        active: true
      }])
      .select()
      .single();

    if (error) throw error;

    await logAudit('customer_register', 'user', data.id, { email });
    return { success: true, user: data };
  } catch (err) {
    console.error('❌ customerRegister error:', err);
    return { success: false, message: err.message };
  }
};

// ===== تسجيل دخول العميل =====
window.customerLogin = async function(email, password) {
  if (!window.sb) return { success: false, message: 'Supabase غير متصل' };

  try {
    const hash = await sha256(password);

    const { data, error } = await window.sb
      .from('store_users')
      .select('*')
      .eq('email', email)
      .eq('password_hash', hash)
      .eq('role', 'customer')
      .eq('active', true)
      .single();

    if (error || !data) {
      return { success: false, message: 'بيانات الدخول غير صحيحة أو الحساب معطل' };
    }

    // تحديث آخر دخول
    await window.sb
      .from('store_users')
      .update({ last_login: new Date().toISOString() })
      .eq('id', data.id);

    const session = {
      id: data.id,
      name: data.name,
      email: data.email,
      phone: data.phone,
      role: data.role,
      permissions: data.permissions || {},
      loginTime: Date.now(),
      isCustomer: true
    };
    sessionStorage.setItem('me_store_session', JSON.stringify(session));

    await logAudit('customer_login', 'user', data.id, { email });
    return { success: true, user: session };
  } catch (err) {
    console.error('❌ customerLogin error:', err);
    return { success: false, message: err.message };
  }
};

// ===== تحميل طلبات العميل =====
window.loadCustomerOrders = async function(phone) {
  if (!window.sb) return [];
  try {
    const { data, error } = await window.sb
      .from('reservations')
      .select('*')
      .eq('customer_phone', phone)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error('❌ loadCustomerOrders error:', err);
    return [];
  }
};

// ===== تحميل إشعارات العميل =====
window.loadCustomerNotifications = async function(userId) {
  if (!window.sb) return [];
  try {
    const { data, error } = await window.sb
      .from('notifications')
      .select('*')
      .or(`user_id.eq.${userId},user_id.is.null`)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error('❌ loadCustomerNotifications error:', err);
    return [];
  }
};

// ===== تحديث الملف الشخصي =====
window.updateCustomerProfile = async function(userId, data) {
  if (!window.sb) return { success: false, message: 'Supabase غير متصل' };

  try {
    const updateData = {
      name: data.name,
      phone: data.phone
    };

    if (data.newPassword && data.newPassword.trim()) {
      updateData.password_hash = await sha256(data.newPassword);
    }

    const { error } = await window.sb
      .from('store_users')
      .update(updateData)
      .eq('id', userId);

    if (error) throw error;

    await logAudit('update_profile', 'user', userId, {});
    return { success: true };
  } catch (err) {
    console.error('❌ updateCustomerProfile error:', err);
    return { success: false, message: err.message };
  }
};

console.log('✅ 13-customer.js loaded');
