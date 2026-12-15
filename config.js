// config.js - Master Project Configuration
// This file contains Supabase configuration and SQL for the database

// Supabase Configuration (Placeholder - Replace with actual values)
const SUPABASE_URL = 'https://eeqzzsmkpiqndxezjazp.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Mu7t2Gf2AT6LOn0UEf-6yQ_JpK2Pz90';

// Update the global CLOUD object used by master.html so the app can connect
if (typeof CLOUD !== 'undefined') {
  CLOUD.url = SUPABASE_URL;
  CLOUD.key = SUPABASE_KEY;
}

// ✅ إنشاء عميل Supabase مرة واحدة فقط (يمنع Multiple GoTrueClient instances)
if (!window.sb && window.supabase && SUPABASE_URL.startsWith('https')) {
  window.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
}

// SQL to create the table with RLS (Row Level Security)
// Run this in your Supabase SQL Editor
const SQL_CREATE_TABLE = `
-- جدول البيانات (صف واحد لكل متجر) - شغّله مرة واحدة في SQL Editor
CREATE TABLE IF NOT EXISTS public.store_data (
  store_id TEXT PRIMARY KEY,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- لو الجدول كان معمول قبل كده بشكل مختلف، الجمل دي بتظبطه من غير ما تمسح بياناته:
ALTER TABLE public.store_data ADD COLUMN IF NOT EXISTS store_id TEXT;
ALTER TABLE public.store_data ADD COLUMN IF NOT EXISTS data JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.store_data ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT now();

-- ✅ تأكد من وجود السجل الافتراضي (مهم جداً للمزامنة)
INSERT INTO public.store_data (store_id, data, updated_at)
VALUES ('default', '{}'::jsonb, now())
ON CONFLICT (store_id) DO NOTHING;

-- ✅ فهرس للأداء
CREATE INDEX IF NOT EXISTS idx_store_data_updated_at
  ON public.store_data (updated_at DESC);

-- تفعيل الحماية ثم سياسة واحدة مفتوحة للقراية والكتابة (التطبيق بيستخدم مفتاح عام)
ALTER TABLE public.store_data ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all access" ON public.store_data;
CREATE POLICY "Allow all access" ON public.store_data FOR ALL TO public USING (true) WITH CHECK (true);
`;
