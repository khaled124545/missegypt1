# 🌸 Miss Egypt — خريطة الملفات ودليل التعامل الكامل
### Fashion Home Wear by K.M — نظام إدارة الملابس الجاهزة (V20.1)

---

## 1) هيكل المشروع (خريطة الملفات)

```
miss-egypt/
│
├── index.html          ← هيكل الواجهة (كل الشاشات والنماذج)
├── style.css           ← كل التنسيقات والثيمات
├── app.js              ← عقل البرنامج (كل المنطق والحسابات)
├── config.js           ← اتصال Supabase + المزامنة الفورية
├── manifest.json       ← إعدادات PWA (تثبيت كتطبيق)
├── service-worker.js   ← الكاش والعمل بدون إنترنت
├── README.md           ← هذا الملف (خريطة القراءة)
│
└── assets/
    ├── icon-192.png    ← أيقونة التطبيق 192×192
    └── icon-512.png    ← أيقونة التطبيق 512×512
```

---

## 2) وظيفة كل ملف ومتى تعدّله

| الملف | الوظيفة | عدّله عندما تريد | درجة الحذر |
|---|---|---|---|
| `index.html` | الشاشات والأزرار والحقول | إضافة/تعديل واجهة أو نصوص | 🔴 عالي |
| `style.css` | الألوان والخطوط والثيمات | تغيير المظهر فقط | 🟢 آمن |
| `app.js` | الحسابات والحفظ والمزامنة | تغيير منطق أو إضافة ميزة | 🔴 عالي |
| `config.js` | رابط قاعدة البيانات والمزامنة | تغيير مشروع Supabase | 🟡 متوسط |
| `manifest.json` | اسم التطبيق وأيقونته | تغيير الهوية للتثبيت | 🟢 آمن |
| `service-worker.js` | الكاش | بعد كل تحديث كبير | 🟡 متوسط |

---

## 3) ترتيب تحميل الملفات (لا تغيّره!)

```
index.html
  ├─ 1. خطوط Google (Cairo / Tajawal)
  ├─ 2. chart.js          ← الرسوم البيانية
  ├─ 3. supabase-js       ← مكتبة السحابة
  ├─ 4. config.js         ← يعرف window.sb قبل أي شيء
  ├─ 5. style.css         ← المظهر
  └─ 6. app.js            ← آخر شيء (يحتاج كل ما سبق)
```
> ⚠️ نقل `app.js` قبل `config.js` = شاشة بيضاء.

---

## 4) خريطة التعديل السريع (أعدل فين؟)

| أريد تغيير... | الملف | المكان بالتحديد |
|---|---|---|
| اللون الرئيسي | `style.css` | السطر الأول `:root{--b:#7a1f3d...}` |
| الثيمات (أسود/أزرق) | `style.css` | `body.theme-dark` / `body.theme-blue` |
| اسم المتجر الافتراضي | `app.js` | `settings:{storeName:'Miss Egypt'...}` |
| العملة | `app.js` | `currency:'ج'` |
| كلمة المرور الافتراضية | `app.js` | `sha256('123456')` داخل `init()` |
| مراحل الإنتاج | `app.js` + `index.html` | `STAGE_MAP` + `<select id="mStage">` |
| أنواع الموردين | `app.js` | `TYPES` و `TICON` و `BLK` |
| نصوص أي شاشة | `index.html` | داخل الـ `<section>` المناسب |
| مدة المزامنة الدورية | `app.js` | `setInterval(...,15000)` داخل `init()` |
| اسم التطبيق المثبّت | `manifest.json` | `name` / `short_name` |
| إصدار الكاش | `service-worker.js` | `var C='me-v20261218';` |

---

## 5) فهرس أهم الدوال في `app.js` (للمطوّر)

| الدالة | وظيفتها |
|---|---|
| `commit(mut,type,action)` | أي تعديل بيانات يمر هنا (حفظ + سجل + مزامنة) |
| `pushToCloud()` / `pullFromCloud()` | رفع/سحب البيانات من Supabase |
| `calc()` | حساب تكاليف الموديل (قماش+تطريز+صبغ+كلف+مصنعية) |
| `sizeStock(m,size)` | مخزون مقاس معيّن |
| `supplyInfo()` / `updateSupplyTotals()` | شاشة التوريد بالمقاسات |
| `productionOrder(id)` | أمر الإنتاج (تكاليف اختيارية) |
| `fabricForm(id)` | إضافة/تعديل بقايا قماش |
| `customerForm(name)` / `quickAddCustomer()` | إدارة العملاء CRM |
| `runSearch(q)` / `goSearch(i)` | البحث الشامل والانتقال المباشر |
| `uploadCloudBackup()` | رفع نسخة سحابية (مع إعادة محاولة) |
| `dangerReset()` / `restoreSnap(id)` | حذف كل البيانات / الاسترجاع |
| `refresh()` | إعادة رسم كل الشاشات |
| `init()` | نقطة البداية عند فتح التطبيق |

---

## 6) أماكن تخزين البيانات

### محلياً (localStorage)
| المفتاح | المحتوى |
|---|---|
| `missEgyptV20` | كل بيانات التطبيق |
| `me_logo` | الشعار |
| `me_snapshots` | نسخ الاسترجاع المحلية (آخر 7) |
| `me_pending` | تعديلات معلقة بدون إنترنت |
| `me_attempts` / `me_lock` | محاولات الدخول والقفل |
| `me_last_backup` | تاريخ آخر نسخة سحابية تلقائية |
| `missEgyptLastSync` | توقيت آخر مزامنة |

### جلسة (sessionStorage)
| `me_session` | المستخدم المسجّل دخوله حالياً |

### سحابياً (Supabase)
| العنصر | الاسم |
|---|---|
| جدول البيانات | `public.store_data` (صف واحد `store_id='default'`) |
| bucket النسخ | `backups` |
| bucket الصور | `images` |

### سكربت التهيئة السحابية (نفذه مرة واحدة في SQL Editor)
```sql
insert into storage.buckets (id, name, public) values ('backups','backups',true) on conflict (id) do update set public=true;
insert into storage.buckets (id, name, public) values ('images','images',true) on conflict (id) do update set public=true;
drop policy if exists "Public access backups" on storage.objects;
create policy "Public access backups" on storage.objects for all to public using (bucket_id='backups') with check (bucket_id='backups');
drop policy if exists "Public access images" on storage.objects;
create policy "Public access images" on storage.objects for all to public using (bucket_id='images') with check (bucket_id='images');
```

---

## 7) وصفات تعديل شائعة (جاهزة للصق)

### 🎨 تغيير اللون الرئيسي
`style.css` السطر الأول:
```css
:root{--b:#15803d;--bd:#14532d;--bl:#4ade80; /* ...باقي المتغيرات كما هي */}
```

### ➕ إضافة حقل جديد لنموذج الموديل
1. `index.html` داخل قسم التصنيع:
```html
<div class="fld"><label>اسم الحقل</label><div class="inp"><i>🏷️</i><input id="mNew"></div></div>
```
2. `app.js` داخل `saveModel()` أضف: `newField:$('mNew').value.trim(),`
3. داخل `editModel()` أضف: `$('mNew').value=m.newField||'';`

### 📄 إضافة صفحة جديدة
1. `app.js`: أضف الاسم في `PAGES` و `PNAME`.
2. `index.html`: أضف `<section class="page" id="pg-الاسم">...</section>`.
3. `app.js` في `showPage()`: أضف سطر الرسم الخاص بها.

### 🧵 إضافة نوع مورد جديد
`app.js`: أضف في `TYPES` و `TICON`، ولو له تكلفة أضف في `BLK` و `KS`.

### 🔄 إجبار المتصفح على تحميل نسخة جديدة
`service-worker.js`: غيّر الرقم:
```javascript
var C='me-v20261218';
```

---

## 8) النشر والتحديث على GitHub Pages

1. ارفع كل الملفات في **جذر** المستودع (ليس داخل مجلد).
2. `Settings → Pages → Source: main → / (root) → Save`.
3. الرابط: `https://USERNAME.github.io/miss-egypt/`
4. بعد أي تحديث: ارفع الملفات + غيّر رقم الكاش (بند 7 الأخير).

---

## 9) حل المشاكل الشائعة

| المشكلة | السبب | الحل |
|---|---|---|
| شاشة بيضاء | ترتيب_scripts_ خاطئ أو ملف ناقص | تأكد أن `config.js` قبل `app.js` وأن كل الملفات مرفوعة |
| فشل رفع نسخة سحابية | الـ buckets غير منشأة | نفّذ سكربت SQL في بند 6 |
| التعديلات لا تظهر | كاش قديم | غيّر `var C=` واعمّل تحديث قوي Ctrl+Shift+R |
| قائمة التوريد فارغة | لا توجد موديلات | أضف موديلاً أولاً (تظهر كل الموديلات الآن) |
| لا أستطيع الكتابة في كميات التوريد | نسخة قديمة من `app.js` | استبدل `app.js` بنسخة V20.1 |
| البحث لا ينقل | نسخة قديمة | تأكد وجود دالة `goSearch` |

---

## 10) القواعد الذهبية قبل أي تعديل

- [ ] خذ نسخة: الإعدادات ← ☁️ رفع نسخة الآن (أو 💾 نسخة محلية).
- [ ] عدّل شيئاً واحداً واختبره قبل التالي.
- [ ] أي `id` في HTML له اسم مطابق في `app.js` — غيّر الاثنين معاً.
- [ ] لا تحذف أقواس `{ }` أو فواصل `,` عند القص واللصق.
- [ ] بعد التعديل ارفع الملفات وغيّر رقم الكاش.

---

## 11) سجل التغييرات

### V20.1 (الحالية)
1. البحث الشامل: انتقال مباشر عند الضغط على النتيجة.
2. إصلاح فشل رفع النسخ السحابية + إعادة محاولة تلقائية.
3. CRM كامل للعملاء (تعديل/واتساب/كشف/حذف) + نموذج إضافة سريع.
4. إضافة مرحلة وتكلفة **الصبغ 🎨** بكل ربطها (نوع مورد + مرحلة + حسابات).
5. إصلاح شاشة التوريد: كل الموديلات تظهر والكميات قابلة للكتابة.
6. بقايا الأقمشة: تعديل + واتساب + طباعة + ملاحظات.
7. أمر الإنتاج: التكاليف اختيارية، وإبراز العدد/الأمتار/الألوان/المقاسات.
8. منطقة خطر: حذف كل البيانات مع تحذير مزدوج + نسخ استرجاع تلقائية.
9. ربط المورد/العميل الجديد بكل القوائم تلقائياً.

### V20
- تقسيم المشروع: HTML / CSS / JS / SW / manifest.
- المقاسات والألوان، الأوفلاين، الشحن، النسخ السحابي.

---

> 📞 للدعم: احتفظ بنسخة من هذا الملف محدّثة مع كل تغيير كبير.