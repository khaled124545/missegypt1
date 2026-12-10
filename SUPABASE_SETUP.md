# ☁️ إعداد Supabase (قاعدة بيانات سحابية) — 5 خطوات

## 1. إنشاء حساب Supabase (مجاني)

1. افتح https://supabase.com
2. اضغط **Start your project** → سجّل بـ GitHub أو Email
3. أنشئ organization (اسم: MissEgypt) → **New project**
4. اختر:
   - Name: `miss-egypt`
   - Database Password: (اختر كلمة مرور قوية — احفظها)
   - Region: **Frankfurt** (أو أقرب لك)
5. اضغط **Create new project** (انتظر ~2 دقيقة)

## 2. إنشاء جدول store_data

1. في لوحة Supabase → **SQL Editor** (القائمة اليسرى)
2. اضغط **New query**
3. الصق هذا SQL:

```sql
CREATE TABLE store_data (
  store_id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Allow anonymous access (for single-store use)
ALTER TABLE store_data ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access" ON store_data
  FOR ALL USING (true) WITH CHECK (true);
```

4. اضغط **Run** (أو Ctrl+Enter)
5. يجب أن ترى "Success. No rows returned"

## 3. الحصول على URL و Anon Key

1. في لوحة Supabase → **Settings** (⚙️) → **API**
2. انسخ:
   - **Project URL** (مثل: `https://xxxxx.supabase.co`)
   - **anon public** key (يبدأ بـ `eyJhbGci...`)

## 4. إدخالها في Program

1. شغّل `index.html` في المتصفح
2. سجّل دخول (admin / MissEgypt2026)
3. اذهب إلى **⚙️ الإعدادات** → **☁️ إعدادات Cloud (Supabase)**
4. الصق:
   - Supabase URL → حقل "Supabase URL"
   - Supabase Anon Key → حقل "Supabase Anon Key"
5. اضغط **💾 حفظ**
6. اضغط **🔍 اختبار** للتأكد من الاتصال

## 5. (اختياري) نشر على الويب

اتبع `README.md` → قسم "نشر على الويب" (GitHub Pages / Netlify).

---

## ⚠️ ملاحظات أمنية

- **Anon Key** آمن للاستخدام في frontend (public) — Supabase يعتمد على RLS (Row Level Security)
- **Database Password** — لا تشاركه مع أي شخص (used for direct DB access only)
- **للإنتاج (production)** — أضف authentication (Supabase Auth) بدلاً من anonymous access
- **Backup** — Supabase provides automatic backups (Pro plan) — for free tier, use Program's "⬇️ أخذ نسخة احتياطية"

---

## 🔍 استكشاف الأخطاء (Troubleshooting)

| المشكلة | الحل |
|---|---|
| "relation store_data does not exist" | شغّل SQL من Step 2 |
| "permission denied for table store_data" | تحقق من RLS policy (Step 2) |
| "Invalid API key" | تحقق من Anon Key (Step 3) |
| "Failed to fetch" | تحقق من URL (يجب أن يبدأ بـ https://) |
| البيانات لا تُزامن | تحقق من console (F12) للأخطاء |

---

## 📊 حدود Free Tier

- **Database**: 500 MB
- **Storage**: 1 GB
- **Bandwidth**: 5 GB/month
- **API requests**: unlimited (fair use)
- **Users**: 50,000/month

كافٍ لـ 1-3 متاجر (1000+ models, 10,000+ sales).

---

## 🔄 كيف يعمل Sync

1. **عند الدخول** → Program loads data from localStorage (instant)
2. **إذا configured Supabase** → Program loads from Cloud (overwrites local)
3. **عند كل تغيير** (إضافة/تعديل/حذف) → Program saves to localStorage + syncs to Cloud (إذا online)
4. **إذا offline** → Program works from localStorage، syncs when online again
5. **Conflict resolution** — last-write-wins (Cloud wins on load)

---

## 🆘 الدعم

- Supabase Docs: https://supabase.com/docs
- Supabase Discord: https://discord.supabase.com
- Program issues: أخبر كلود (Claude) — سأرسل لك الملفات المحدثة