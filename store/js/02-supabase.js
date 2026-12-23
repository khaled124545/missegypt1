/* ============================================================
   02-supabase.js — إنشاء عميل Supabase + Realtime
   ============================================================ */

// إنشاء العميل الأساسي
if (typeof supabase !== 'undefined') {
  try {
    window.sb = supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_KEY, {
      realtime: {
        params: {
          eventsPerSecond: 10
        }
      }
    });
    console.log('✅ Supabase client created');
  } catch (err) {
    console.error('❌ Supabase error:', err);
    alert('خطأ في الاتصال بـ Supabase');
  }
} else {
  console.error('❌ Supabase SDK not loaded');
}

// قنوات Realtime
window.rtChannels = {
  products: null,
  reservations: null,
  invoices: null,
  notifications: null
};

// دالة الاشتراك في Realtime
window.subscribeToTable = function(tableName, callback) {
  if (!window.sb || !window.rtChannels) return;

  // إلغاء الاشتراك السابق إن وجد
  if (window.rtChannels[tableName]) {
    window.sb.removeChannel(window.rtChannels[tableName]);
  }

  const channel = window.sb
    .channel(tableName)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: tableName
    }, (payload) => {
      console.log(`🔄 Realtime [${tableName}]:`, payload.eventType, payload.new);
      if (typeof callback === 'function') {
        callback(payload);
      }
    })
    .subscribe((status) => {
      console.log(`📡 Subscribed to ${tableName}:`, status);
    });

  window.rtChannels[tableName] = channel;
  return channel;
};

// دالة إلغاء كل الاشتراكات
window.unsubscribeAll = function() {
  if (window.sb && window.rtChannels) {
    Object.values(window.rtChannels).forEach(ch => {
      if (ch) window.sb.removeChannel(ch);
    });
    window.rtChannels = { products: null, reservations: null, invoices: null, notifications: null };
  }
};

console.log('✅ 02-supabase.js loaded');
