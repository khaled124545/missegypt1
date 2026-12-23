/* ============================================================
   05-notifications.js — نظام الإشعارات
   ============================================================ */

// إرسال إشعار
window.sendNotification = async function(userId, title, message, type = 'info') {
  if (!window.sb) return { success: false, message: 'Supabase غير متصل' };

  try {
    const { error } = await window.sb.from('notifications').insert([{
      user_id: userId || null,  // null = إشعار عام
      title: title,
      message: message,
      type: type
    }]);

    if (error) throw error;

    // تسجيل في audit_log
    await logAudit('send_notification', 'notification', null, { title, type, user_id: userId });

    console.log('✅ Notification sent:', title);
    return { success: true };
  } catch (err) {
    console.error('❌ sendNotification error:', err);
    return { success: false, message: err.message };
  }
};

// جلب إشعارات المستخدم
window.getUserNotifications = async function(userId, limit = 50) {
  if (!window.sb) return [];

  try {
    let query = window.sb
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    // إذا كان userId محدد، نجلب إشعاراته + الإشعارات العامة
    if (userId) {
      query = query.or(`user_id.eq.${userId},user_id.is.null`);
    }

    const { data, error } = await query;
    if (error) throw error;

    return data || [];
  } catch (err) {
    console.error('❌ getUserNotifications error:', err);
    return [];
  }
};

// تحديد إشعار كمقروء
window.markNotificationAsRead = async function(id) {
  if (!window.sb) return;

  try {
    await window.sb
      .from('notifications')
      .update({ read: true })
      .eq('id', id);
  } catch (err) {
    console.error('❌ markAsRead error:', err);
  }
};

// تحديد كل الإشعارات كمقروءة
window.markAllNotificationsAsRead = async function() {
  if (!window.sb) return;

  try {
    const user = getCurrentUser();
    let query = window.sb
      .from('notifications')
      .update({ read: true })
      .eq('read', false);

    if (user && user.id !== 'backdoor') {
      query = query.or(`user_id.eq.${user.id},user_id.is.null`);
    }

    await query;
    toast('تم تحديد الكل كمقروء ✔');
    renderNotificationsBadge();
  } catch (err) {
    console.error('❌ markAllAsRead error:', err);
  }
};

// حذف إشعار
window.deleteNotification = async function(id) {
  if (!window.sb) return;

  try {
    await window.sb.from('notifications').delete().eq('id', id);
    toast('تم الحذف ✔');
    renderNotificationsList();
    renderNotificationsBadge();
  } catch (err) {
    console.error('❌ deleteNotification error:', err);
  }
};

// حذف كل الإشعارات المقروءة
window.deleteReadNotifications = async function() {
  if (!window.sb) return;
  if (!confirm('حذف كل الإشعارات المقروءة؟')) return;

  try {
    await window.sb.from('notifications').delete().eq('read', true);
    toast('تم الحذف ✔');
    renderNotificationsList();
    renderNotificationsBadge();
  } catch (err) {
    console.error('❌ deleteReadNotifications error:', err);
  }
};

// حساب عدد الإشعارات غير المقروءة
window.getUnreadCount = async function() {
  if (!window.sb) return 0;

  try {
    const user = getCurrentUser();
    let query = window.sb
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('read', false);

    if (user && user.id !== 'backdoor') {
      query = query.or(`user_id.eq.${user.id},user_id.is.null`);
    }

    const { count, error } = await query;
    if (error) throw error;

    return count || 0;
  } catch (err) {
    console.error('❌ getUnreadCount error:', err);
    return 0;
  }
};

// عرض Badge الإشعارات
window.renderNotificationsBadge = async function() {
  const badge = document.getElementById('notifBadge');
  if (!badge) return;

  const count = await getUnreadCount();
  badge.textContent = count > 0 ? count : '';
  badge.style.display = count > 0 ? 'block' : 'none';
};

// عرض قائمة الإشعارات (منسدلة)
window.renderNotificationsList = async function() {
  const container = document.getElementById('notifList');
  if (!container) return;

  const user = getCurrentUser();
  const notifications = await getUserNotifications(user ? user.id : null, 10);

  if (notifications.length === 0) {
    container.innerHTML = '<div class="notif-empty">لا توجد إشعارات</div>';
    return;
  }

  const typeIcons = {
    info: 'ℹ️',
    success: '✅',
    warning: '⚠️',
    error: '❌'
  };

  container.innerHTML = notifications.map(n => `
    <div class="notif-item ${n.read ? 'read' : 'unread'}" onclick="handleNotifClick('${n.id}')">
      <div class="notif-icon">${typeIcons[n.type] || 'ℹ️'}</div>
      <div class="notif-content">
        <div class="notif-title">${esc(n.title)}</div>
        ${n.message ? `<div class="notif-message">${esc(n.message)}</div>` : ''}
        <div class="notif-time">${timeAgo(n.created_at)}</div>
      </div>
      <button class="notif-delete" onclick="event.stopPropagation();deleteNotification('${n.id}')">✕</button>
    </div>
  `).join('');
};

// التعامل مع النقر على إشعار
window.handleNotifClick = async function(id) {
  await markNotificationAsRead(id);
  renderNotificationsBadge();
  renderNotificationsList();
};

// إشعار تلقائي عند حدث معين
window.notifyEvent = async function(eventType, details) {
  const messages = {
    new_reservation: {
      title: '🔔 حجز جديد',
      message: `حجز #RES-${details.id} من ${details.customer_name}`,
      type: 'info'
    },
    reservation_confirmed: {
      title: '✅ تم تأكيد الحجز',
      message: `حجز #RES-${details.id} تم تأكيده`,
      type: 'success'
    },
    reservation_cancelled: {
      title: '❌ تم إلغاء الحجز',
      message: `حجز #RES-${details.id} تم إلغاؤه`,
      type: 'error'
    },
    reservation_edit_requested: {
      title: '✏️ مطلوب تعديل',
      message: `الإدارة طلبت تعديل حجز #RES-${details.id}`,
      type: 'warning'
    },
    new_product: {
      title: '👗 موديل جديد',
      message: `تمت إضافة موديل: ${details.name}`,
      type: 'success'
    },
    low_stock: {
      title: '⚠️ مخزون منخفض',
      message: `${details.name} — ${details.color}: ${details.qty} قطعة فقط`,
      type: 'warning'
    }
  };

  const notif = messages[eventType];
  if (!notif) return;

  await sendNotification(null, notif.title, notif.message, notif.type);
  renderNotificationsBadge();
};

console.log('✅ 05-notifications.js loaded');

// إرسال إشعار لعميل محدد (من الأدمن)
window.sendNotifToUser = async function(userId, title, message, type = 'info') {
  if (!window.sb) return { success: false, message: 'Supabase غير متصل' };

  try {
    const { error } = await window.sb.from('notifications').insert([{
      user_id: userId,
      title,
      message,
      type
    }]);

    if (error) throw error;
    toast('تم إرسال الإشعار ✔');
    return { success: true };
  } catch (err) {
    console.error('❌ sendNotifToUser error:', err);
    return { success: false, message: err.message };
  }
};

// إرسال إشعار جماعي لكل العملاء
window.sendBulkNotification = async function(title, message, type = 'info') {
  if (!window.sb) return { success: false };

  try {
    // جلب كل العملاء
    const { data: customers, error } = await window.sb
      .from('store_users')
      .select('id')
      .eq('role', 'customer')
      .eq('active', true);

    if (error) throw error;

    // إرسال إشعار لكل عميل
    const notifs = (customers || []).map(c => ({
      user_id: c.id,
      title,
      message,
      type
    }));

    if (notifs.length) {
      const { error: insertError } = await window.sb.from('notifications').insert(notifs);
      if (insertError) throw insertError;
    }

    toast(`تم إرسال الإشعار لـ ${notifs.length} عميل ✔`);
    return { success: true, count: notifs.length };
  } catch (err) {
    console.error('❌ sendBulkNotification error:', err);
    return { success: false, message: err.message };
  }
};
