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

// ===== تحميل العملاء فقط =====
window.loadCustomers = async function() {
  if (!window.sb) return [];
  try {
    const { data, error } = await window.sb
      .from('store_users')
      .select('*')
      .eq('role', 'customer')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error('❌ loadCustomers error:', err);
    return [];
  }
};

// ===== عرض جدول العملاء =====
window.renderCustomersTable = async function() {
  const container = document.getElementById('customersTable');
  if (!container) return;

  const customers = await loadCustomers();

  // تحديث العداد
  const badge = document.getElementById('custCount');
  if (badge) badge.textContent = customers.length > 0 ? customers.length : '';

  if (!customers.length) {
    container.innerHTML = '<div class="empty">لا يوجد عملاء بعد</div>';
    return;
  }

  container.innerHTML = `
    <table class="users-table">
      <thead>
        <tr>
          <th>الاسم</th>
          <th>البريد</th>
          <th>الهاتف</th>
          <th>الحالة</th>
          <th>التسجيل</th>
          <th>إجراءات</th>
        </tr>
      </thead>
      <tbody>
        ${customers.map(u => `
          <tr>
            <td><b>${esc(u.name)}</b></td>
            <td>${esc(u.email || '—')}</td>
            <td>${esc(u.phone || '—')}</td>
            <td>
              <span class="status-badge ${u.active ? 'active' : 'inactive'}">
                ${u.active ? 'نشط' : 'معطل'}
              </span>
            </td>
            <td>${timeAgo(u.created_at)}</td>
            <td class="actions">
              <button onclick="openNotifModal('${u.id}', '${esc(u.name)}')" title="إرسال إشعار">🔔</button>
              <button onclick="toggleCustomerActive('${u.id}', ${!u.active})" title="${u.active ? 'تعطيل' : 'تفعيل'}">
                ${u.active ? '🔒' : '🔓'}
              </button>
              <button onclick="editCustomerPerms('${u.id}')" title="الصلاحيات">⚙️</button>
              <button onclick="deleteCustomer('${u.id}')" title="حذف">🗑️</button>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
};

// ===== تفعيل/تعطيل عميل =====
window.toggleCustomerActive = async function(userId, active) {
  if (!window.sb) return;
  try {
    await window.sb.from('store_users').update({ active }).eq('id', userId);
    toast(active ? 'تم التفعيل ✔' : 'تم التعطيل ✔');
    renderCustomersTable();
  } catch (err) {
    toast('فشل: ' + err.message, 'error');
  }
};

// ===== حذف عميل =====
window.deleteCustomer = async function(userId) {
  if (!window.sb) return;
  if (!confirm('حذف هذا العميل؟')) return;
  try {
    await window.sb.from('store_users').delete().eq('id', userId);
    toast('تم الحذف ✔');
    renderCustomersTable();
  } catch (err) {
    toast('فشل: ' + err.message, 'error');
  }
};

// ===== فتح نافذة إشعار =====
window.openNotifModal = function(userId, userName) {
  document.getElementById('notifUserId').value = userId;
  document.getElementById('notifTitle').value = '';
  document.getElementById('notifMessage').value = '';
  document.getElementById('notifType').value = 'info';
  document.getElementById('notifModal').dataset.userName = userName;
  document.getElementById('notifModal').showModal();
};

// ===== إرسال إشعار من النافذة =====
window.sendNotifFromModal = async function() {
  const userId = document.getElementById('notifUserId').value;
  const title = document.getElementById('notifTitle').value.trim();
  const message = document.getElementById('notifMessage').value.trim();
  const type = document.getElementById('notifType').value;

  if (!title || !message) return toast('العنوان والرسالة مطلوبان', 'warn');

  const result = await sendNotifToUser(userId, title, message, type);
  if (result.success) {
    document.getElementById('notifModal').close();
  } else {
    toast(result.message || 'فشل الإرسال', 'error');
  }
};

// ===== إشعار جماعي =====
window.sendBulkNotif = function() {
  const title = prompt('عنوان الإشعار الجماعي:');
  if (!title) return;
  const message = prompt('محتوى الإشعار:');
  if (!message) return;
  sendBulkNotification(title, message, 'info');
};

// ===== تعديل صلاحيات العميل =====
window.editCustomerPerms = async function(userId) {
  const { data: user, error } = await window.sb
    .from('store_users')
    .select('*')
    .eq('id', userId)
    .single();

  if (error || !user) return toast('فشل تحميل البيانات', 'error');

  const perms = user.permissions || {};
  const newPerms = {};

  // بناء قائمة الصلاحيات
  const permList = Object.entries(CFG.PERMISSIONS).map(([key, name]) => {
    const checked = perms[key] !== false ? 'checked' : '';
    return `<label style="display:block;margin:6px 0;font-size:12px">
      <input type="checkbox" class="cust-perm-cb" data-key="${key}" ${checked}> ${name}
    </label>`;
  }).join('');

  const html = `<div style="padding:20px;max-width:400px">
    <h3 style="color:#1e40af;margin-bottom:12px">⚙️ صلاحيات: ${esc(user.name)}</h3>
    ${permList}
    <div style="display:flex;gap:8px;margin-top:16px">
      <button onclick="this.closest('dialog').close()" style="flex:1;padding:10px;background:#fff;color:var(--red);border:1px solid var(--red);border-radius:8px;cursor:pointer">إلغاء</button>
      <button id="saveCustPermsBtn" style="flex:1;padding:10px;background:#1e40af;color:#fff;border:0;border-radius:8px;cursor:pointer">💾 حفظ</button>
    </div>
  </div>`;

  const dialog = document.createElement('dialog');
  dialog.innerHTML = html;
  document.body.appendChild(dialog);
  dialog.showModal();

  dialog.querySelector('#saveCustPermsBtn').onclick = async function() {
    dialog.querySelectorAll('.cust-perm-cb').forEach(cb => {
      newPerms[cb.dataset.key] = cb.checked;
    });

    try {
      await window.sb.from('store_users').update({ permissions: newPerms }).eq('id', userId);
      toast('تم حفظ الصلاحيات ✔');
      dialog.close();
      dialog.remove();
    } catch (err) {
      toast('فشل: ' + err.message, 'error');
    }
  };

  dialog.addEventListener('close', () => dialog.remove());
};
