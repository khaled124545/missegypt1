# 🌸 Miss Egypt Store — كتالوج الموديلات

> نظام إدارة كتالوج متكامل مع لوحة أدمن، نظام مستخدمين، فواتير، ومزامنة فورية.

store/
├── customer-login.html          ← [جديد] دخول/تسجيل العملاء
├── customer-dashboard.html      ← [جديد] لوحة تحكم العميل
├── admin.html                   ← [تعديل] إضافة تبويب العملاء + إشعار
├── index.html                   ← [تعديل] إضافة زر "دخول"
├── js/
│   ├── 04-auth.js               ← [تعديل] دعم دور customer
│   ├── 05-notifications.js      ← [تعديل] إرسال إشعار لعميل
│   ├── 06-users.js              ← [تعديل] إدارة العملاء
│   └── 13-customer.js           ← [جديد] منطق العميل
└── sql/
    └── setup.sql                ← [تعديل] إضافة دور customer



---

## 📁 هيكل المشروع


    store/
├── index.html ← واجهة العميل (الكتالوج)
├── admin.html ← لوحة الأدمن الكاملة
├── login.html ← صفحة تسجيل الدخول
├── store.css ← التنسيقات
├── README.md ← هذا الملف
├── js/
│ ├── 01-config.js ← الإعدادات الموحدة
│ ├── 02-supabase.js ← اتصال Supabase + Realtime
│ ├── 03-helpers.js ← دوال مساعدة
│ ├── 04-auth.js ← المصادقة + الصلاحيات
│ ├── 05-notifications.js ← نظام الإشعارات
│ ├── 06-users.js ← إدارة المستخدمين
│ ├── 07-products.js ← إدارة الموديلات
│ ├── 09-invoices.js ← إدارة الفواتير
│ ├── 10-sizes.js ← إدارة المقاسات
│ ├── 11-realtime.js ← المزامنة الفورية
│ └── 12-catalog.js ← منطق واجهة العميل
└── sql/
└── setup.sql ← تهيئة قاعدة البيانات


---

## 🗺️ خريطة الملفات

### ملفات الواجهة (HTML)

| الملف | الوظيفة | متى تعدّله |
|---|---|---|
| `index.html` | واجهة العميل: الكتالوج + الحجز + طلباتي | إضافة قسم، تغيير ترتيب |
| `admin.html` | لوحة الأدمن: 7 تبويبات | إضافة تبويب، تعديل نماذج |
| `login.html` | تسجيل دخول الأدمن | تغيير تصميم |

### ملفات المنطق (JS)

| الملف | الوظيفة | أهم الدوال |
|---|---|---|
| `01-config.js` | الإعدادات | `CFG` |
| `02-supabase.js` | اتصال Supabase | `subscribeToTable()` |
| `03-helpers.js` | دوال مساعدة | `toast()`, `esc()`, `money()`, `openWA()` |
| `04-auth.js` | المصادقة | `login()`, `logout()`, `hasPermission()` |
| `05-notifications.js` | الإشعارات | `sendNotification()`, `notifyEvent()` |
| `06-users.js` | المستخدمون | `loadUsers()`, `createUser()`, `deleteUser()` |
| `07-products.js` | الموديلات | `loadProducts()`, `saveModel()`, `uploadImg()` |
| `09-invoices.js` | الفواتير | `loadInvoices()`, `createInvoice()`, `sendInvoiceWA()` |
| `10-sizes.js` | المقاسات | `loadSizes()`, `createSize()`, `deleteSize()` |
| `11-realtime.js` | المزامنة | `initRealtime()`, `subscribeToProducts()` |
| `12-catalog.js` | الكتالوج | `loadAll()`, `renderCatalog()`, `submitReservation()` |

---

## 🎯 ترتيب تحميل السكريبتات (مهم جداً!)

### في `index.html`:

supabase-js SDK (CDN)
store.css
js/01-config.js
js/02-supabase.js
js/03-helpers.js
js/04-auth.js
js/05-notifications.js
js/10-sizes.js
js/11-realtime.js
js/12-catalog.js



### في `admin.html`: 
supabase-js SDK (CDN)
store.css
js/01-config.js
js/02-supabase.js
js/03-helpers.js
js/04-auth.js
js/05-notifications.js
js/06-users.js
js/07-products.js
js/09-invoices.js
js/10-sizes.js
js/11-realtime.js

⚠️ **لا تغير الترتيب** — أي خطأ يسبب `is not defined`.

---

## 🛠️ دليل التعديل السريع

### 🎨 تغيير اللون الرئيسي
**الملف:** `store.css` — السطر الأول
css
:root {
--burg: #7a1f3d; /* اللون العنابي /
--grn: #15803d; / الأخضر */
}


### 💰 تغيير العملة
**الملف:** `js/01-config.js`
```js
CURRENCY: 'ج',  // غيّر إلى '$' أو 'ر.س'




WA_ADMIN: '201551164109',  // رقمك بصيغة دولية بدون +  

CATS: ['الكل', 'فساتين', 'عبايات', 'حجاب', 'إكسسوارات', 'تصنيف جديد'],









