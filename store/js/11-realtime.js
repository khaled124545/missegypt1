/* ============================================================
   11-realtime.js — المزامنة الفورية (Real-time Sync)
   ============================================================ */

// دالة عامة للاشتراك في جدول
window.subscribeToChanges = function(tableName, callback) {
  if (!window.sb) {
    console.warn('⚠️ Supabase not available');
    return null;
  }

  const channel = window.sb
    .channel(`public:${tableName}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: tableName
    }, (payload) => {
      console.log(`🔄 Realtime [${tableName}]:`, payload.eventType);
      if (typeof callback === 'function') {
        callback(payload);
      }
    })
    .subscribe((status) => {
      console.log(`📡 Subscribed to ${tableName}:`, status);
    });

  return channel;
};

// الاشتراك في المنتجات
window.subscribeToProducts = function(callback) {
  return subscribeToChanges('products', (payload) => {
    console.log('👗 Product changed:', payload.eventType, payload.new?.name);
    if (typeof callback === 'function') {
      callback(payload);
    }
  });
};

// الاشتراك في الحجوزات
window.subscribeToReservations = function(callback) {
  return subscribeToChanges('reservations', (payload) => {
    console.log('📋 Reservation changed:', payload.eventType);

    // إشعار تلقائي عند حجز جديد
    if (payload.eventType === 'INSERT' && payload.new) {
      notifyEvent('new_reservation', payload.new);
    }

    if (typeof callback === 'function') {
      callback(payload);
    }
  });
};

// الاشتراك في الفواتير
window.subscribeToInvoices = function(callback) {
  return subscribeToChanges('invoices', (payload) => {
    console.log('🧾 Invoice changed:', payload.eventType);
    if (typeof callback === 'function') {
      callback(payload);
    }
  });
};

// الاشتراك في الإشعارات
window.subscribeToNotifications = function(callback) {
  return subscribeToChanges('notifications', (payload) => {
    console.log('🔔 Notification changed:', payload.eventType);
    renderNotificationsBadge();
    if (typeof callback === 'function') {
      callback(payload);
    }
  });
};

// إلغاء كل الاشتراكات
window.unsubscribeFromAll = function() {
  if (window.sb) {
    window.sb.removeAllChannels();
    console.log('📡 Unsubscribed from all channels');
  }
};

// تهيئة Realtime عند تحميل الصفحة
window.initRealtime = function() {
  console.log('🚀 Initializing Realtime...');

  // الاشتراك في المنتجات
  subscribeToProducts((payload) => {
    // إذا كنا في صفحة الكتالوج، نعيد التحميل
    if (typeof window.loadAll === 'function') {
      window.loadAll();
    }
    // إذا كنا في لوحة الأدمن، نعيد تحميل الموديلات
    if (typeof window.loadAdminProducts === 'function') {
      window.loadAdminProducts();
    }
  });

  // الاشتراك في الحجوزات
  subscribeToReservations((payload) => {
    // إذا كنا في لوحة الأدمن، نعيد تحميل الحجوزات
    if (typeof window.loadAdminReservations === 'function') {
      window.loadAdminReservations();
    }
    // إذا كنا في صفحة حجوزاتي، نعيد التحميل
    if (typeof window.loadMyRes === 'function') {
      window.loadMyRes();
    }
  });

  // الاشتراك في الفواتير
  subscribeToInvoices((payload) => {
    if (typeof window.loadAdminInvoices === 'function') {
      window.loadAdminInvoices();
    }
  });

  // الاشتراك في الإشعارات
  subscribeToNotifications(() => {
    renderNotificationsBadge();
  });

  console.log('✅ Realtime initialized');
};

console.log('✅ 11-realtime.js loaded');
