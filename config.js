// config.js - Master Project Configuration (V20 - Sizes + Offline + Shipping + Cloud Backup)
const SUPABASE_URL = 'https://eeqzzsmkpiqndxezjazp.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Mu7t2Gf2AT6LOn0UEf-6yQ_JpK2Pz90';
if (typeof CLOUD !== 'undefined') {
  CLOUD.url = SUPABASE_URL;
  CLOUD.key = SUPABASE_KEY;
}
if (!window.sb && window.supabase && SUPABASE_URL.startsWith('https')) {
  window.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
}
const SQL_CREATE_TABLE = `
CREATE TABLE IF NOT EXISTS public.store_data (
  store_id TEXT PRIMARY KEY,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
ALTER TABLE public.store_data ADD COLUMN IF NOT EXISTS store_id TEXT;
ALTER TABLE public.store_data ADD COLUMN IF NOT EXISTS data JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.store_data ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT now();
INSERT INTO public.store_data (store_id, data, updated_at)
VALUES ('default', '{}'::jsonb, now())
ON CONFLICT (store_id) DO NOTHING;
ALTER TABLE public.store_data ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all access" ON public.store_data;
CREATE POLICY "Allow all access" ON public.store_data FOR ALL TO public USING (true) WITH CHECK (true);
INSERT INTO storage.buckets (id, name, public)
VALUES ('backups', 'backups', true)
ON CONFLICT (id) DO UPDATE SET public = true;
INSERT INTO storage.buckets (id, name, public)
VALUES ('images', 'images', true)
ON CONFLICT (id) DO UPDATE SET public = true;
DROP POLICY IF EXISTS "Public access backups" ON storage.objects;
CREATE POLICY "Public access backups" ON storage.objects
FOR ALL TO public USING (bucket_id = 'backups') WITH CHECK (bucket_id = 'backups');
DROP POLICY IF EXISTS "Public access images" ON storage.objects;
CREATE POLICY "Public access images" ON storage.objects
FOR ALL TO public USING (bucket_id = 'images') WITH CHECK (bucket_id = 'images');
`;

// ============================================================
// ⚡ إضافة المزامنة الفورية - لا تؤثر على الكود الأصلي
// ============================================================
window.MissEgyptSync = {
  channel: null,
  lastSync: parseInt(localStorage.getItem('missEgyptLastSync') || '0'),
  isSyncing: false,
  syncTimer: null,

  init: function () {
    if (!window.sb) return;
    this.channel = window.sb
      .channel('miss-egypt-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'store_data' }, (p) => {
        this.handleRemote(p);
      })
      .subscribe();

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) this.checkForUpdates();
    });

    setInterval(() => this.checkForUpdates(), 30000);
  },

  handleRemote: function (payload) {
    if (this.isSyncing) return;
    this.isSyncing = true;
    try {
      var newData = payload.new && payload.new.data;
      if (!newData) return;
      var remoteTime = new Date(payload.new.updated_at).getTime();
      if (remoteTime > this.lastSync) {
        localStorage.setItem('storeData', JSON.stringify(newData));
        localStorage.setItem('missEgyptLastSync', remoteTime.toString());
        this.lastSync = remoteTime;
        window.dispatchEvent(new CustomEvent('missEgyptDataUpdated', {
          detail: { source: 'remote', data: newData }
        }));
        if (typeof showNotification === 'function') {
          showNotification('🔄 تم تحديث البيانات من جهاز آخر', 'success');
        }
      }
    } catch (e) {} finally {
      this.isSyncing = false;
    }
  },

  checkForUpdates: async function () {
    if (!window.sb || this.isSyncing) return;
    this.isSyncing = true;
    try {
      var r = await window.sb.from('store_data').select('data,updated_at').eq('store_id','default').single();
      if (r.error || !r.data) return;
      var remoteTime = new Date(r.data.updated_at).getTime();
      if (remoteTime > this.lastSync) {
        this.handleRemote({ new: { data: r.data.data, updated_at: r.data.updated_at } });
      }
    } catch (e) {} finally {
      this.isSyncing = false;
    }
  },

  pushToCloud: async function (data) {
    if (!window.sb) return;
    if (this.syncTimer) clearTimeout(this.syncTimer);
    this.syncTimer = setTimeout(async () => {
      try {
        await window.sb.from('store_data').upsert({
          store_id: 'default',
          data: data,
          updated_at: new Date().toISOString()
        });
        localStorage.setItem('missEgyptLastSync', Date.now().toString());
      } catch (e) {}
    }, 500);
  }
};

document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    if (window.MissEgyptSync) window.MissEgyptSync.init();
  }, 1500);
});