/* ============================================================
   06-users.js — إدارة المستخدمين (CRUD كامل)
   ============================================================ */

// تحميل كل المستخدمين
window.loadUsers = async function() {
  if (!window.sb) return [];

  try {
    const { data, error } = await window.sb
      .from('store_users')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error('❌ loadUsers error:', err);
    toast('فشل تحميل المستخدمين', 'error');
    return [];
  }
};

// إنشاء مستخدم جديد
window.createUser = async function(userData) {
  if (!window.sb) return { success: false, message: 'Supabase غير متصل' };

  try {
    const hash = await sha256(userData.password);

    const { data, error } = await window.sb
      .from('store_users')
      .insert([{
        name: userData.name,
        email: userData.email,
        phone: userData.phone || null,
        password_hash: hash,
        role: userData.role || 'editor',
        permissions: userData.permissions || {},
        active: true
      }])
      .select()
      .single();

    if (error) throw error;

    await logAudit('create_user', 'user', data.id, { name: data.name, role: data.role });
    toast('تم إنشاء المستخدم ✔');
    return { success: true, user: data };
  } catch (err) {
    console.error('❌ createUser error:', err);
    if (err.message.includes('duplicate')) {
      return { success: false, message: 'البريد الإلكتروني مستخدم بالفعل' };
    }
    return { success: false, message: err.message };
  }
};

// تحديث مستخدم
window.updateUser = async function(userId, userData) {
  if (!window.sb) return { success: false, message: 'Supabase غير متصل' };

  try {
    const updateData = {
      name: userData.name,
      email: userData.email,
      phone: userData.phone || null,
      role: userData.role,
      permissions: userData.permissions || {},
      active: userData.active !== undefined ? userData.active : true
    };

    // إذا تم تغيير كلمة المرور
    if (userData.password && userData.password.trim()) {
      updateData.password_hash = await sha256(userData.password);
    }

    const { data, error } = await window.sb
      .from('store_users')
      .update(updateData)
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;

    await logAudit('update_user', 'user', userId, { name: data.name });
    toast('تم التحديث ✔');
    return { success: true, user: data };
  } catch (err) {
    console.error('❌ updateUser error:', err);
    return { success: false, message: err.message };
  }
};

// حذف مستخدم
window.deleteUser = async function(userId) {
  if (!window.sb) return { success: false, message: 'Supabase غير متصل' };
  if (!confirm('حذف هذا المستخدم؟')) return { success: false };

  try {
    const { error } = await window.sb
      .from('store_users')
      .delete()
      .eq('id', userId);

    if (error) throw error;

    await logAudit('delete_user', 'user', userId, {});
    toast('تم الحذف ✔');
    return { success: true };
  } catch (err) {
    console.error('❌ deleteUser error:', err);
    return { success: false, message: err.message };
  }
};

// تفعيل/تعطيل مستخدم
window.toggleUserActive = async function(userId, active) {
  if (!window.sb) return { success: false };

  try {
    await window.sb
      .from('store_users')
      .update({ active: active })
      .eq('id', userId);

    toast(active ? 'تم التفعيل ✔' : 'تم التعطيل ✔');
    return { success: true };
  } catch (err) {
    console.error('❌ toggleUserActive error:', err);
    return { success: false };
  }
};

// عرض جدول المستخدمين في لوحة الأدمن
window.renderUsersTable = async function() {
  const container = document.getElementById('usersTable');
  if (!container) return;

  const users = await loadUsers();

  if (users.length === 0) {
    container.innerHTML = '<div class="empty">لا يوجد مستخدمون</div>';
    return;
  }

  const roleNames = {
    super_admin: 'مدير عام',
    admin: 'أدمن',
    editor: 'محرر',
    viewer: 'مشاهد'
  };

  container.innerHTML = `
    <table class="users-table">
      <thead>
        <tr>
          <th>الاسم</th>
          <th>البريد</th>
          <th>الهاتف</th>
          <th>الدور</th>
          <th>الحالة</th>
          <th>آخر دخول</th>
          <th>إجراءات</th>
        </tr>
      </thead>
      <tbody>
        ${users.map(u => `
          <tr>
            <td><b>${esc(u.name)}</b></td>
            <td>${esc(u.email || '—')}</td>
            <td>${esc(u.phone || '—')}</td>
            <td><span class="role-badge role-${u.role}">${roleNames[u.role] || u.role}</span></td>
            <td>
              <span class="status-badge ${u.active ? 'active' : 'inactive'}">
                ${u.active ? 'نشط' : 'معطل'}
              </span>
            </td>
            <td>${u.last_login ? timeAgo(u.last_login) : '—'}</td>
            <td class="actions">
              <button onclick="editUser('${u.id}')" title="تعديل">✏️</button>
              <button onclick="toggleUserActive('${u.id}', ${!u.active})" title="${u.active ? 'تعطيل' : 'تفعيل'}">
                ${u.active ? '🔒' : '🔓'}
              </button>
              ${u.role !== 'super_admin' ? `<button onclick="deleteUser('${u.id}')" title="حذف">🗑️</button>` : ''}
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
};

// فتح فورم إضافة/تعديل مستخدم
window.openUserForm = function(userId = null) {
  const modal = document.getElementById('userModal');
  if (!modal) return;

  const title = document.getElementById('userModalTitle');
  const form = document.getElementById('userForm');

  if (userId) {
    // وضع التعديل — نحتاج تحميل بيانات المستخدم
    loadUsers().then(users => {
      const user = users.find(u => u.id === userId);
      if (!user) return;

      title.textContent = 'تعديل مستخدم';
      document.getElementById('userId').value = user.id;
      document.getElementById('userName').value = user.name;
      document.getElementById('userEmail').value = user.email || '';
      document.getElementById('userPhone').value = user.phone || '';
      document.getElementById('userRole').value = user.role;
      document.getElementById('userPassword').value = '';
      document.getElementById('userPassword').placeholder = 'اتركه فارغاً إذا لم ترد التغيير';

      // تحميل الصلاحيات
      const perms = user.permissions || {};
      Object.keys(CFG.PERMISSIONS).forEach(perm => {
        const checkbox = document.getElementById('perm_' + perm);
        if (checkbox) checkbox.checked = perms[perm] === true;
      });

      modal.showModal();
    });
  } else {
    // وضع الإضافة
    title.textContent = 'إضافة مستخدم جديد';
    form.reset();
    document.getElementById('userId').value = '';
    document.getElementById('userPassword').placeholder = 'كلمة المرور';

    // تحديد كل الصلاحيات افتراضياً
    Object.keys(CFG.PERMISSIONS).forEach(perm => {
      const checkbox = document.getElementById('perm_' + perm);
      if (checkbox) checkbox.checked = true;
    });

    modal.showModal();
  }
};

// حفظ مستخدم (إضافة أو تعديل)
window.saveUser = async function() {
  const userId = document.getElementById('userId').value;
  const name = document.getElementById('userName').value.trim();
  const email = document.getElementById('userEmail').value.trim();
  const phone = document.getElementById('userPhone').value.trim();
  const role = document.getElementById('userRole').value;
  const password = document.getElementById('userPassword').value;

  if (!name) return toast('الاسم مطلوب', 'warn');
  if (!email) return toast('البريد الإلكتروني مطلوب', 'warn');

  // جمع الصلاحيات
  const permissions = {};
  Object.keys(CFG.PERMISSIONS).forEach(perm => {
    const checkbox = document.getElementById('perm_' + perm);
    if (checkbox) permissions[perm] = checkbox.checked;
  });

  const userData = { name, email, phone, role, permissions, password };

  let result;
  if (userId) {
    result = await updateUser(userId, userData);
  } else {
    if (!password) return toast('كلمة المرور مطلوبة للمستخدم الجديد', 'warn');
    result = await createUser(userData);
  }

  if (result.success) {
    document.getElementById('userModal').close();
    renderUsersTable();
  } else {
    toast(result.message || 'فشل الحفظ', 'error');
  }
};

// تعديل مستخدم (مختصر)
window.editUser = function(userId) {
  openUserForm(userId);
};

console.log('✅ 06-users.js loaded');
