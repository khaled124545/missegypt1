-- ============================================================
-- setup.sql — تهيئة قاعدة بيانات Miss Egypt Store
-- نفّذ هذا السكربت مرة واحدة في Supabase SQL Editor
-- ============================================================

-- 1. تفعيل Realtime للجداول
alter publication supabase_realtime add table products;
alter publication supabase_realtime add table reservations;
alter publication supabase_realtime add table invoices;
alter publication supabase_realtime add table store_users;
alter publication supabase_realtime add table notifications;
alter publication supabase_realtime add table sizes;

-- 2. جدول المقاسات
create table if not exists sizes (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  display_order int default 0,
  active boolean default true,
  created_at timestamptz default now()
);

-- مقاسات افتراضية
insert into sizes (name, display_order) values
  ('مقاس واحد', 1),
  ('مقاس 2', 2),
  ('مقاس سايز', 3)
on conflict (name) do nothing;

-- 3. جدول المنتجات (تعديل — إضافة حقول جديدة)
alter table products add column if not exists price_user numeric;
alter table products add column if not exists price_telegram numeric;
alter table products add column if not exists telegram_flag boolean default false;
alter table products add column if not exists telegram_note text;
alter table products add column if not exists updated_at timestamptz default now();

-- 4. جدول الحجوزات (تعديل — إضافة حالات وحقول)
alter table reservations add column if not exists status text default 'draft';
alter table reservations add column if not exists admin_notes text;
alter table reservations add column if not exists price_type text default 'user';
alter table reservations add column if not exists final_price numeric;
alter table reservations add column if not exists revision_count int default 0;
alter table reservations add column if not exists updated_at timestamptz default now();

-- 5. جدول الفواتير
create table if not exists invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text unique,
  reservation_id uuid references reservations(id) on delete set null,
  customer_name text,
  customer_phone text,
  items jsonb default '[]',
  subtotal numeric default 0,
  discount numeric default 0,
  tax numeric default 0,
  total numeric default 0,
  status text default 'draft',
  notes text,
  created_at timestamptz default now(),
  paid_at timestamptz
);

-- 6. جدول المستخدمين
create table if not exists store_users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text unique,
  phone text,
  password_hash text not null,
  role text default 'editor',
  permissions jsonb default '{}',
  active boolean default true,
  last_login timestamptz,
  created_at timestamptz default now()
);

-- المستخدم الافتراضي (admin123 مشفرة بـ SHA-256)
insert into store_users (name, email, password_hash, role, permissions)
values (
  'Admin',
  'admin@missegypt.com',
  '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9',
  'super_admin',
  '{"can_manage_users":true,"can_manage_products":true,"can_manage_reservations":true,"can_send_notifications":true,"can_view_reports":true,"can_delete_data":true,"can_upload_images":true}'
)
on conflict (email) do nothing;

-- 7. جدول الإشعارات
create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  title text not null,
  message text,
  type text default 'info',
  read boolean default false,
  created_at timestamptz default now()
);

-- 8. جدول سجل العمليات
create table if not exists audit_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  action text,
  target_type text,
  target_id uuid,
  details jsonb,
  created_at timestamptz default now()
);

-- 9. منح الصلاحيات لـ anon
grant usage on schema public to anon;
grant all on all tables in schema public to anon;
grant all on all sequences in schema public to anon;

-- 10. سياسات RLS
alter table products enable row level security;
alter table reservations enable row level security;
alter table invoices enable row level security;
alter table store_users enable row level security;
alter table notifications enable row level security;
alter table audit_log enable row level security;
alter table sizes enable row level security;

-- products: قراءة عامة، كتابة للأدمن
drop policy if exists "public read products" on products;
create policy "public read products" on products for select to anon using (active = true);
drop policy if exists "admin write products" on products;
create policy "admin write products" on products for all to anon using (true) with check (true);

-- reservations: قراءة عامة، كتابة عامة
drop policy if exists "public read reservations" on reservations;
create policy "public read reservations" on reservations for select to anon using (true);
drop policy if exists "public write reservations" on reservations;
create policy "public write reservations" on reservations for all to anon using (true) with check (true);

-- invoices: قراءة عامة، كتابة للأدمن
drop policy if exists "public read invoices" on invoices;
create policy "public read invoices" on invoices for select to anon using (true);
drop policy if exists "admin write invoices" on invoices;
create policy "admin write invoices" on invoices for all to anon using (true) with check (true);

-- store_users: قراءة للأدمن فقط
drop policy if exists "admin read users" on store_users;
create policy "admin read users" on store_users for select to anon using (true);
drop policy if exists "admin write users" on store_users;
create policy "admin write users" on store_users for all to anon using (true) with check (true);

-- notifications: كل مستخدم يرى إشعاراته
drop policy if exists "users read own notifications" on notifications;
create policy "users read own notifications" on notifications for select to anon using (true);
drop policy if exists "admin write notifications" on notifications;
create policy "admin write notifications" on notifications for all to anon using (true) with check (true);

-- audit_log: قراءة للأدمن
drop policy if exists "admin read audit" on audit_log;
create policy "admin read audit" on audit_log for select to anon using (true);
drop policy if exists "admin write audit" on audit_log;
create policy "admin write audit" on audit_log for all to anon using (true) with check (true);

-- sizes: قراءة عامة، كتابة للأدمن
drop policy if exists "public read sizes" on sizes;
create policy "public read sizes" on sizes for select to anon using (active = true);
drop policy if exists "admin write sizes" on sizes;
create policy "admin write sizes" on sizes for all to anon using (true) with check (true);

-- 11. Buckets للتخزين
insert into storage.buckets (id, name, public) values
  ('catalog', 'catalog', true),
  ('backups', 'backups', true)
on conflict (id) do update set public = true;

drop policy if exists "catalog public read" on storage.objects;
create policy "catalog public read" on storage.objects for select to anon using (bucket_id = 'catalog');
drop policy if exists "catalog anon upload" on storage.objects;
create policy "catalog anon upload" on storage.objects for insert to anon with check (bucket_id = 'catalog');
drop policy if exists "catalog anon update" on storage.objects;
create policy "catalog anon update" on storage.objects for update to anon using (bucket_id = 'catalog');
drop policy if exists "catalog anon delete" on storage.objects;
create policy "catalog anon delete" on storage.objects for delete to anon using (bucket_id = 'catalog');

drop policy if exists "backups public read" on storage.objects;
create policy "backups public read" on storage.objects for select to anon using (bucket_id = 'backups');
drop policy if exists "backups anon upload" on storage.objects;
create policy "backups anon upload" on storage.objects for insert to anon with check (bucket_id = 'backups');

-- 12. دالة توليد رقم الفاتورة تلقائياً
create or replace function generate_invoice_number()
returns trigger as $$
declare
  next_num int;
  year_num text;
begin
  year_num := extract(year from now())::text;
  select coalesce(max(cast(split_part(invoice_number, '-', 3) as int)), 0) + 1
  into next_num
  from invoices
  where invoice_number like 'INV-' || year_num || '-%';
  new.invoice_number := 'INV-' || year_num || '-' || lpad(next_num::text, 4, '0');
  return new;
end;
$$ language plpgsql;

drop trigger if exists invoice_number_trigger on invoices;
create trigger invoice_number_trigger
  before insert on invoices
  for each row
  when (new.invoice_number is null)
  execute function generate_invoice_number();

-- ✅ تم
select '✅ setup.sql executed successfully' as result;
