/* ============================================================
   09-invoices.js — إدارة الفواتير (CRUD كامل)
   ============================================================ */

let INVOICES = [];

// ===== تحميل الفواتير =====
window.loadInvoices = async function() {
  if (!window.sb) return [];
  try {
    const { data, error } = await window.sb
      .from('invoices')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    INVOICES = data || [];
    console.log('✅ Invoices loaded:', INVOICES.length);
    if (typeof renderInvoicesList === 'function') renderInvoicesList();
    return INVOICES;
  } catch (err) {
    console.error('❌ loadInvoices error:', err);
    if (typeof toast === 'function') toast('فشل تحميل الفواتير', 'error');
    return [];
  }
};

// ===== إنشاء فاتورة جديدة =====
window.createInvoice = async function(invoiceData) {
  if (!window.sb) return { success: false, message: 'Supabase غير متصل' };

  try {
    const rec = {
      invoice_number: invoiceData.invoice_number || null,
      reservation_id: invoiceData.reservation_id || null,
      customer_name: invoiceData.customer_name,
      customer_phone: invoiceData.customer_phone,
      items: invoiceData.items || [],
      subtotal: invoiceData.subtotal || 0,
      discount: invoiceData.discount || 0,
      tax: invoiceData.tax || 0,
      total: invoiceData.total || 0,
      status: invoiceData.status || 'draft',
      notes: invoiceData.notes || ''
    };

    const { data, error } = await window.sb
      .from('invoices')
      .insert([rec])
      .select()
      .single();

    if (error) throw error;

    if (typeof logAudit === 'function') {
      await logAudit('create_invoice', 'invoice', data.id, { invoice_number: data.invoice_number });
    }

    if (typeof toast === 'function') toast('تم إنشاء الفاتورة ✔');
    return { success: true, invoice: data };
  } catch (err) {
    console.error('❌ createInvoice error:', err);
    return { success: false, message: err.message };
  }
};

// ===== تحديث فاتورة =====
window.updateInvoice = async function(invoiceId, invoiceData) {
  if (!window.sb) return { success: false, message: 'Supabase غير متصل' };

  try {
    const updateData = {
      invoice_number: invoiceData.invoice_number,
      customer_name: invoiceData.customer_name,
      customer_phone: invoiceData.customer_phone,
      items: invoiceData.items,
      subtotal: invoiceData.subtotal,
      discount: invoiceData.discount,
      tax: invoiceData.tax,
      total: invoiceData.total,
      notes: invoiceData.notes
    };

    const { data, error } = await window.sb
      .from('invoices')
      .update(updateData)
      .eq('id', invoiceId)
      .select()
      .single();

    if (error) throw error;

    if (typeof logAudit === 'function') {
      await logAudit('update_invoice', 'invoice', invoiceId, { invoice_number: data.invoice_number });
    }

    if (typeof toast === 'function') toast('تم تحديث الفاتورة ✔');
    return { success: true, invoice: data };
  } catch (err) {
    console.error('❌ updateInvoice error:', err);
    return { success: false, message: err.message };
  }
};

// ===== تغيير حالة الفاتورة =====
window.updateInvoiceStatus = async function(invoiceId, status) {
  if (!window.sb) return { success: false };

  try {
    const updateData = { status };
    if (status === 'paid') {
      updateData.paid_at = new Date().toISOString();
    }

    await window.sb
      .from('invoices')
      .update(updateData)
      .eq('id', invoiceId);

    if (typeof toast === 'function') {
      const statusText = { draft: 'مسودة', issued: 'صادرة', paid: 'مدفوعة', cancelled: 'ملغاة' };
      toast(`تم تغيير الحالة إلى: ${statusText[status] || status} ✔`);
    }
    return { success: true };
  } catch (err) {
    console.error('❌ updateInvoiceStatus error:', err);
    return { success: false };
  }
};

// ===== حذف فاتورة =====
window.deleteInvoice = async function(invoiceId) {
  if (!window.sb) return { success: false, message: 'Supabase غير متصل' };
  if (!confirm('حذف هذه الفاتورة؟')) return { success: false };

  try {
    await window.sb.from('invoices').delete().eq('id', invoiceId);
    if (typeof logAudit === 'function') {
      await logAudit('delete_invoice', 'invoice', invoiceId, {});
    }
    if (typeof toast === 'function') toast('تم الحذف ✔');
    return { success: true };
  } catch (err) {
    console.error('❌ deleteInvoice error:', err);
    return { success: false, message: err.message };
  }
};

// ===== عرض قائمة الفواتير =====
window.renderInvoicesList = function() {
  const container = document.getElementById('invoicesList');
  if (!container) return;

  if (!INVOICES.length) {
    container.innerHTML = '<div class="empty">لا فواتير بعد</div>';
    return;
  }

  const statusMap = {
    draft: ['مسودة', 'draft'],
    issued: ['صادرة', 'issued'],
    paid: ['مدفوعة', 'paid'],
    cancelled: ['ملغاة', 'cancelled']
  };

  container.innerHTML = INVOICES.map(inv => {
    const st = statusMap[inv.status] || ['غير معروف', inv.status];
    return `<div class="model-card">
      <div class="model-head">
        <div>
          <div class="mname">🧾 ${esc(inv.invoice_number || 'بدون رقم')}</div>
          <div class="mprice">${money(inv.total)} · ${esc(inv.customer_name)}</div>
          <div class="mupd">📱 +20${esc(inv.customer_phone)} · 🕐 ${timeAgo(inv.created_at)}</div>
        </div>
        <div class="mact">
          <span class="status-badge ${st[1]}">${st[0]}</span>
          <button onclick="viewInvoice('${inv.id}')" title="عرض">👁️</button>
          <button onclick="editInvoice('${inv.id}')" title="تعديل">✏️</button>
          <button onclick="sendInvoiceWA('${inv.id}')" title="واتساب">📱</button>
          <button onclick="deleteInvoice('${inv.id}')" title="حذف">🗑️</button>
        </div>
      </div>
    </div>`;
  }).join('');
};

// ===== فتح فورم فاتورة جديدة =====
window.openInvoiceForm = function(reservationId = null) {
  const modal = document.getElementById('invoiceModal');
  if (!modal) return;

  document.getElementById('invId').value = '';
  document.getElementById('invNumber').value = '';
  document.getElementById('invName').value = '';
  document.getElementById('invPhone').value = '';
  document.getElementById('invItems').value = '';
  document.getElementById('invDiscount').value = '0';
  document.getElementById('invTax').value = '0';
  document.getElementById('invNotes').value = '';
  document.getElementById('invReservationId').value = reservationId || '';

  // إذا كان هناك حجز مرتبط، املأ البيانات تلقائياً
  if (reservationId && typeof RES !== 'undefined') {
    const res = RES.find(r => r.id == reservationId);
    if (res) {
      document.getElementById('invName').value = res.customer_name || '';
      document.getElementById('invPhone').value = res.customer_phone || '';
      document.getElementById('invItems').value = `${res.product_name}، ${res.color_name}، ${res.size}، ${res.qty}، ${res.final_price || res.price}`;
    }
  }

  modal.showModal();
};

// ===== فتح فورم تعديل فاتورة =====
window.editInvoice = function(invoiceId) {
  const inv = INVOICES.find(i => i.id === invoiceId);
  if (!inv) return;

  const modal = document.getElementById('invoiceModal');
  if (!modal) return;

  document.getElementById('invId').value = inv.id;
  document.getElementById('invNumber').value = inv.invoice_number || '';
  document.getElementById('invName').value = inv.customer_name || '';
  document.getElementById('invPhone').value = inv.customer_phone || '';
  document.getElementById('invDiscount').value = inv.discount || 0;
  document.getElementById('invTax').value = inv.tax || 0;
  document.getElementById('invNotes').value = inv.notes || '';
  document.getElementById('invReservationId').value = inv.reservation_id || '';

  // تنسيق العناصر
  const itemsText = (inv.items || []).map(item =>
    `${item.product_name || ''}، ${item.color || ''}، ${item.size || ''}، ${item.qty || 1}، ${item.price || 0}`
  ).join('\n');
  document.getElementById('invItems').value = itemsText;

  modal.showModal();
};

// ===== حفظ فاتورة =====
window.saveInvoice = async function() {
  const invoiceId = document.getElementById('invId').value;
  const invoiceNumber = document.getElementById('invNumber').value.trim();
  const customerName = document.getElementById('invName').value.trim();
  const customerPhone = document.getElementById('invPhone').value.trim();
  const itemsText = document.getElementById('invItems').value.trim();
  const discount = parseFloat(document.getElementById('invDiscount').value) || 0;
  const tax = parseFloat(document.getElementById('invTax').value) || 0;
  const notes = document.getElementById('invNotes').value.trim();
  const reservationId = document.getElementById('invReservationId').value;

  if (!customerName || !customerPhone) {
    return toast('الاسم والهاتف مطلوبان', 'warn');
  }

  // تحليل العناصر
  const items = itemsText.split('\n').filter(Boolean).map(line => {
    const parts = line.split('،').map(p => p.trim());
    return {
      product_name: parts[0] || '',
      color: parts[1] || '',
      size: parts[2] || '',
      qty: parseInt(parts[3]) || 1,
      price: parseFloat(parts[4]) || 0
    };
  });

  const subtotal = items.reduce((a, i) => a + i.price * i.qty, 0);
  const total = subtotal - discount + tax;

  const invoiceData = {
    invoice_number: invoiceNumber,
    reservation_id: reservationId ? parseInt(reservationId) : null,
    customer_name: customerName,
    customer_phone: customerPhone,
    items,
    subtotal,
    discount,
    tax,
    total,
    status: 'issued',
    notes
  };

  let result;
  if (invoiceId) {
    result = await updateInvoice(invoiceId, invoiceData);
  } else {
    result = await createInvoice(invoiceData);
  }

  if (result.success) {
    document.getElementById('invoiceModal').close();
    await loadInvoices();
  } else {
    toast(result.message || 'فشل الحفظ', 'error');
  }
};

// ===== عرض فاتورة =====
window.viewInvoice = function(invoiceId) {
  const inv = INVOICES.find(i => i.id === invoiceId);
  if (!inv) return;

  const itemsHtml = (inv.items || []).map(item =>
    `<tr>
      <td>${esc(item.product_name)}</td>
      <td>${esc(item.color)}</td>
      <td>${esc(item.size)}</td>
      <td>${item.qty}</td>
      <td>${money(item.price)}</td>
      <td>${money(item.price * item.qty)}</td>
    </tr>`
  ).join('');

  const html = `
    <div style="padding:20px;max-width:600px;margin:0 auto">
      <h2 style="color:var(--burg);text-align:center;margin-bottom:20px">🧾 فاتورة ${esc(inv.invoice_number)}</h2>
      <div style="background:var(--bg);padding:14px;border-radius:10px;margin-bottom:14px">
        <div><b>العميل:</b> ${esc(inv.customer_name)}</div>
        <div><b>الهاتف:</b> +20${esc(inv.customer_phone)}</div>
        <div><b>التاريخ:</b> ${new Date(inv.created_at).toLocaleString('ar-EG')}</div>
      </div>
      <table style="width:100%;border-collapse:collapse;margin-bottom:14px">
        <thead>
          <tr style="background:var(--bg)">
            <th style="padding:8px;border:1px solid var(--line)">المنتج</th>
            <th style="padding:8px;border:1px solid var(--line)">اللون</th>
            <th style="padding:8px;border:1px solid var(--line)">المقاس</th>
            <th style="padding:8px;border:1px solid var(--line)">الكمية</th>
            <th style="padding:8px;border:1px solid var(--line)">السعر</th>
            <th style="padding:8px;border:1px solid var(--line)">الإجمالي</th>
          </tr>
        </thead>
        <tbody>${itemsHtml}</tbody>
      </table>
      <div style="background:var(--bg);padding:14px;border-radius:10px">
        <div style="display:flex;justify-content:space-between;margin-bottom:6px">
          <span>المجموع الفرعي:</span><b>${money(inv.subtotal)}</b>
        </div>
        ${inv.discount > 0 ? `<div style="display:flex;justify-content:space-between;margin-bottom:6px;color:var(--grn)"><span>الخصم:</span><b>-${money(inv.discount)}</b></div>` : ''}
        ${inv.tax > 0 ? `<div style="display:flex;justify-content:space-between;margin-bottom:6px"><span>الضريبة:</span><b>+${money(inv.tax)}</b></div>` : ''}
        <div style="display:flex;justify-content:space-between;margin-top:10px;padding-top:10px;border-top:2px solid var(--line);font-size:18px;font-weight:900;color:var(--grn)">
          <span>الإجمالي:</span><span>${money(inv.total)}</span>
        </div>
      </div>
      ${inv.notes ? `<div style="margin-top:14px;padding:10px;background:#f0fdf4;border-radius:8px;font-size:12px"><b>ملاحظات:</b> ${esc(inv.notes)}</div>` : ''}
    </div>
  `;

  // إنشاء dialog مؤقت للعرض
  const dialog = document.createElement('dialog');
  dialog.innerHTML = `<div class="dlg-body">${html}</div>
    <div class="dlg-footer">
      <button class="btn-cancel-entry" onclick="this.closest('dialog').close()">إغلاق</button>
      <button class="btn-save" onclick="sendInvoiceWA('${inv.id}');this.closest('dialog').close()">📱 إرسال واتساب</button>
    </div>`;
  document.body.appendChild(dialog);
  dialog.showModal();
  dialog.addEventListener('close', () => dialog.remove());
};

// ===== إرسال فاتورة عبر واتساب =====
window.sendInvoiceWA = async function(invoiceId) {
  const inv = INVOICES.find(i => i.id === invoiceId);
  if (!inv) return;

  const text = formatInvoiceText(inv);
  openWA('2' + inv.customer_phone, text);
};

// ===== تغيير حالة الفاتورة من الواجهة =====
window.changeInvoiceStatus = async function(invoiceId, status) {
  const result = await updateInvoiceStatus(invoiceId, status);
  if (result.success) {
    await loadInvoices();
  }
};

console.log('✅ 09-invoices.js loaded');
