/* ============================================================
   10-sizes.js — إدارة المقاسات (CRUD)
   ============================================================ */

// تحميل كل المقاسات
window.loadSizes = async function() {
  if (!window.sb) return [];

  try {
    const { data, error } = await window.sb
      .from('sizes')
      .select('*')
      .eq('active', true)
      .order('display_order', { ascending: true });

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error('❌ loadSizes error:', err);
    return [];
  }
};

// تحميل كل المقاسات (بما فيها المعطلة)
window.loadAllSizes = async function() {
  if (!window.sb) return [];

  try {
    const { data, error } = await window.sb
      .from('sizes')
      .select('*')
      .order('display_order', { ascending: true });

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error('❌ loadAllSizes error:', err);
    return [];
  }
};

// إضافة مقاس جديد
window.createSize = async function(name, displayOrder) {
  if (!window.sb) return { success: false, message: 'Supabase غير متصل' };
  if (!name) return { success: false, message: 'اسم المقاس مطلوب' };

  try {
    const { data, error } = await window.sb
      .from('sizes')
      .insert([{
        name: name,
        display_order: displayOrder || 0,
        active: true
      }])
      .select()
      .single();

    if (error) throw error;

    await logAudit('create_size', 'size', data.id, { name: data.name });
    toast('تمت إضافة المقاس ✔');
    return { success: true, size: data };
  } catch (err) {
    console.error('❌ createSize error:', err);
    if (err.message.includes('duplicate')) {
      return { success: false, message: 'هذا المقاس موجود بالفعل' };
    }
    return { success: false, message: err.message };
  }
};

// تحديث مقاس
window.updateSize = async function(sizeId, name, displayOrder, active) {
  if (!window.sb) return { success: false };

  try {
    const { data, error } = await window.sb
      .from('sizes')
      .update({
        name: name,
        display_order: displayOrder || 0,
        active: active !== undefined ? active : true
      })
      .eq('id', sizeId)
      .select()
      .single();

    if (error) throw error;

    await logAudit('update_size', 'size', sizeId, { name: data.name });
    toast('تم التحديث ✔');
    return { success: true, size: data };
  } catch (err) {
    console.error('❌ updateSize error:', err);
    return { success: false, message: err.message };
  }
};

// حذف مقاس (تعطيل)
window.deleteSize = async function(sizeId) {
  if (!window.sb) return { success: false };
  if (!confirm('حذف هذا المقاس؟')) return { success: false };

  try {
    await window.sb
      .from('sizes')
      .update({ active: false })
      .eq('id', sizeId);

    await logAudit('delete_size', 'size', sizeId, {});
    toast('تم الحذف ✔');
    return { success: true };
  } catch (err) {
    console.error('❌ deleteSize error:', err);
    return { success: false };
  }
};

// عرض جدول المقاسات
window.renderSizesTable = async function() {
  const container = document.getElementById('sizesTable');
  if (!container) return;

  const sizes = await loadAllSizes();

  if (sizes.length === 0) {
    container.innerHTML = '<div class="empty">لا توجد مقاسات</div>';
    return;
  }

  container.innerHTML = `
    <table class="sizes-table">
      <thead>
        <tr>
          <th>المقاس</th>
          <th>الترتيب</th>
          <th>الحالة</th>
          <th>إجراءات</th>
        </tr>
      </thead>
      <tbody>
        ${sizes.map(s => `
          <tr>
            <td><b>${esc(s.name)}</b></td>
            <td>${s.display_order}</td>
            <td>
              <span class="status-badge ${s.active ? 'active' : 'inactive'}">
                ${s.active ? 'نشط' : 'معطل'}
              </span>
            </td>
            <td class="actions">
              <button onclick="editSize('${s.id}', '${esc(s.name)}', ${s.display_order})" title="تعديل">✏️</button>
              <button onclick="toggleSize('${s.id}', ${!s.active})" title="${s.active ? 'تعطيل' : 'تفعيل'}">
                ${s.active ? '🔒' : '🔓'}
              </button>
              <button onclick="deleteSize('${s.id}')" title="حذف">🗑️</button>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
};

// فتح فورم إضافة مقاس
window.openSizeForm = function() {
  const modal = document.getElementById('sizeModal');
  if (!modal) return;

  document.getElementById('sizeForm').reset();
  document.getElementById('sizeId').value = '';
  document.getElementById('sizeName').placeholder = 'اسم المقاس الجديد';
  modal.showModal();
};

// فتح فورم تعديل مقاس
window.editSize = function(sizeId, name, displayOrder) {
  const modal = document.getElementById('sizeModal');
  if (!modal) return;

  document.getElementById('sizeId').value = sizeId;
  document.getElementById('sizeName').value = name;
  document.getElementById('sizeOrder').value = displayOrder;
  document.getElementById('sizeName').placeholder = 'تعديل اسم المقاس';
  modal.showModal();
};

// حفظ مقاس
window.saveSize = async function() {
  const sizeId = document.getElementById('sizeId').value;
  const name = document.getElementById('sizeName').value.trim();
  const order = parseInt(document.getElementById('sizeOrder').value) || 0;

  if (!name) return toast('اسم المقاس مطلوب', 'warn');

  let result;
  if (sizeId) {
    result = await updateSize(sizeId, name, order, true);
  } else {
    result = await createSize(name, order);
  }

  if (result.success) {
    document.getElementById('sizeModal').close();
    renderSizesTable();
  } else {
    toast(result.message || 'فشل الحفظ', 'error');
  }
};

// تفعيل/تعطيل مقاس
window.toggleSize = async function(sizeId, active) {
  if (!window.sb) return;

  try {
    await window.sb
      .from('sizes')
      .update({ active: active })
      .eq('id', sizeId);

    toast(active ? 'تم التفعيل ✔' : 'تم التعطيل ✔');
    renderSizesTable();
  } catch (err) {
    console.error('❌ toggleSize error:', err);
  }
};

console.log('✅ 10-sizes.js loaded');
