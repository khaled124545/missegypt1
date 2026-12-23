/* ============================================================
   03-helpers.js — دوال مساعدة عامة
   ============================================================ */

// اختيار عنصر
const $ = id => document.getElementById(id);

// حماية من XSS
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

// تنسيق العملة
const money = v => {
  if (v === null || v === undefined || isNaN(v)) return '0 ' + CFG.CURRENCY;
  return (Math.round(v * 100) / 100).toLocaleString('en-US') + ' ' + CFG.CURRENCY;
};

// Toast إشعار
function toast(m, t = 'success') {
  const container = $('toasts');
  if (!container) {
    console.warn('⚠️ #toasts not found');
    return;
  }
  const d = document.createElement('div');
  d.className = 'toast ' + t;
  d.textContent = m;
  container.appendChild(d);
  setTimeout(() => {
    d.style.opacity = '0';
    setTimeout(() => d.remove(), 300);
  }, 3000);
}
window.toast = toast;

// واتساب
window.openWA = function(phone, text) {
  const p = String(phone || '').replace(/\D/g, '');
  const target = p || CFG.WA_ADMIN;
  window.open('https://wa.me/' + target + '?text=' + encodeURIComponent(text), '_blank');
};

// الوقت المنقضي
function timeAgo(d) {
  if (!d) return '—';
  const diff = (Date.now() - new Date(d).getTime()) / 1000;
  if (diff < 60) return 'الآن';
  if (diff < 3600) return 'قبل ' + Math.max(1, Math.round(diff / 60)) + ' دقيقة';
  if (diff < 86400) return 'قبل ' + Math.round(diff / 3600) + ' ساعة';
  return 'قبل ' + Math.round(diff / 86400) + ' يوم';
}
window.timeAgo = timeAgo;

// SHA-256 (للمصادقة)
async function sha256(message) {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}
window.sha256 = sha256;

// توليد رقم فاتورة (احتياطي — الدالة في SQL هي الأساس)
function generateInvoiceNumberFallback() {
  const year = new Date().getFullYear();
  const rand = Math.floor(Math.random() * 9000) + 1000;
  return `INV-${year}-${rand}`;
}
window.generateInvoiceNumberFallback = generateInvoiceNumberFallback;

// التقاط صورة عنصر (html2canvas)
window.captureElementAsImage = async function(elementId) {
  if (typeof html2canvas === 'undefined') {
    console.error('❌ html2canvas not loaded');
    return null;
  }
  try {
    const element = $(elementId);
    if (!element) return null;
    const canvas = await html2canvas(element, {
      scale: 2,
      backgroundColor: '#ffffff',
      useCORS: true
    });
    return canvas.toDataURL('image/png');
  } catch (err) {
    console.error('❌ captureElementAsImage error:', err);
    return null;
  }
};

// تحميل صورة من URL كـ base64 (لإرسالها واتساب)
window.imageToBase64 = async function(url) {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (err) {
    console.error('❌ imageToBase64 error:', err);
    return null;
  }
};

// تنسيق نص الحجز لإرساله واتساب
window.formatReservationText = function(r) {
  const statusText = CFG.RESERVATION_STATUSES[r.status] || r.status;
  return (
    `🔔 *حجز — ${CFG.STORE_NAME}*\n` +
    `📋 رقم الحجز: #RES-${r.id}\n` +
    `👗 الموديل: ${r.product_name || '—'}\n` +
    `🎨 اللون: ${r.color_name || '—'}\n` +
    `📐 المقاس: ${r.size || '—'} · الكمية: ${r.qty || 0}\n` +
    `💰 السعر: ${money(r.price || r.final_price || 0)}\n` +
    `👤 العميل: ${r.customer_name || '—'}\n` +
    `📱 الهاتف: +20${r.customer_phone || '—'}\n` +
    `📊 الحالة: ${statusText}\n` +
    (r.notes ? `💬 ملاحظات: ${r.notes}\n` : '') +
    (r.admin_notes ? `📩 رد الإدارة: ${r.admin_notes}\n` : '') +
    `🕐 ${new Date(r.created_at).toLocaleString('ar-EG')}`
  );
};

// تنسيق نص الفاتورة
window.formatInvoiceText = function(inv) {
  const statusText = CFG.INVOICE_STATUSES[inv.status] || inv.status;
  let text = (
    `🧾 *فاتورة — ${CFG.STORE_NAME}*\n` +
    `📄 رقم الفاتورة: ${inv.invoice_number}\n` +
    `👤 العميل: ${inv.customer_name || '—'}\n` +
    `📱 الهاتف: +20${inv.customer_phone || '—'}\n` +
    `💰 المجموع: ${money(inv.subtotal || 0)}\n`
  );
  if (inv.discount > 0) text += `🎁 الخصم: ${money(inv.discount)}\n`;
  if (inv.tax > 0) text += `📊 الضريبة: ${money(inv.tax)}\n`;
  text += `✅ الإجمالي: ${money(inv.total || 0)}\n`;
  text += `📊 الحالة: ${statusText}\n`;
  if (inv.notes) text += `📝 ملاحظات: ${inv.notes}\n`;
  return text;
};

console.log('✅ 03-helpers.js loaded');
