/* ============================================================
   store-config.js — إعدادات كتالوج Miss Egypt
   يُحمَّل أولاً قبل باقي ملفات store/
   ============================================================ */

/* ⚠️ غيّر هذه القيم لبياناتك الحقيقية */ 
const SUPABASE_URL = 'https://eeqzzsmkpiqndxezjazp.supabase.co';  // ← ضع رابطك هنا
const SUPABASE_KEY = 'sb_publishable_Mu7t2Gf2AT6LOn0UEf-6yQ_JpK2Pz90';                // ← ضع مفتاحك هنا
const ADMIN_PASS   = '123456';                      // ← كلمة مرور الأدمن
const WA_ADMIN     = '201551164109';                // ← رقمك بكود الدولة
const STORE_NAME   = 'Miss Egypt';
const STORE_TAG    = 'كتالوج الموديلات';
const CURRENCY     = 'ج';
const CATS         = ['الكل','فساتين','عبايات','حجاب','إكسسوارات'];
const SIZES        = ['S','M','L','XL','XXL'];

/* إنشاء عميل Supabase */
try {
  window.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  console.log('✅ Supabase client created');
} catch (err) {
  console.error('❌ Failed to create Supabase client:', err);
  alert('خطأ في إعدادات Supabase. تحقق من SUPABASE_URL و SUPABASE_KEY في store-config.js');
}

/* SQL — نفّذه مرة واحدة في Supabase SQL Editor */
const SQL_CREATE = `
create table if not exists products(
 id bigint primary key, name text not null, price numeric default 0,
 category text default 'فساتين', description text default '',
 main_image text default '', colors jsonb default '[]'::jsonb,
 active boolean default true, updated_at timestamptz default now());

create table if not exists reservations(
 id bigint primary key, product_id bigint, product_name text,
 color_name text, size text, qty int default 1, price numeric default 0,
 customer_name text, customer_phone text, notes text default '',
 status text default 'pending', admin_reply text default '',
 created_at timestamptz default now());

alter table products enable row level security;
alter table reservations enable row level security;

drop policy if exists p_sel on products;
create policy p_sel on products for select using(true);
drop policy if exists p_all on products;
create policy p_all on products for all using(true) with check(true);

drop policy if exists r_sel on reservations;
create policy r_sel on reservations for select using(true);
drop policy if exists r_ins on reservations;
create policy r_ins on reservations for insert with check(true);
drop policy if exists r_upd on reservations;
create policy r_upd on reservations for update using(true);

insert into storage.buckets(id,name,public) values('catalog','catalog',true)
 on conflict(id) do update set public=true;

drop policy if exists c_sel on storage.objects;
create policy c_sel on storage.objects for select using(bucket_id='catalog');
drop policy if exists c_ins on storage.objects;
create policy c_ins on storage.objects for insert with check(bucket_id='catalog');
`;

console.log('✅ store-config.201551164109
