# Miss Egypt — النظام v10 (Cloud + Offline + Reports)

## 📁 هيكل الفولدر

```
miss-egypt-v2/
├── index.html              ← الصفحة الرئيسية
├── css/style.css           ← التصميم (ثيمات، ألوان، رسوم)
├── js/app.js               ← البرمجة (كل الوظائف + Cloud sync)
├── README.md               ← هذا الملف
└── SUPABASE_SETUP.md       ← إعداد قاعدة البيانات السحابية (5 خطوات)
```

## 🚀 تشغيل (محلي — Offline)

1. افتح فولدر `miss-egypt-v2`.
2. اضغط مرتين على `index.html`.
3. سيعمل في المتصفح بدون إنترنت (باستثناء Cloud sync و AI).
4. بيانات الدخول: `admin` / `MissEgypt2026`

## ☁️ Cloud Sync (Supabase) — إعداد (5 خطوات)

اتبع `SUPABASE_SETUP.md` — يستغرق ~5 دقائق. بعد الإعداد:
- البيانات تُحفظ في السحابة (Supabase)
- يمكنك فتح Program في أي جهاز (كمبيوتر، هاتف) وسترى نفس البيانات
- الكاشير يعمل offline (local cache) ويُزامن عند الاتصال

## 🌐 نشر على الويب (GitHub Pages / Netlify)

### GitHub Pages (موصى):
1. أنشئ حساب على github.com
2. أنشئ repository جديد (public)
3. ارفع كل ملفات `miss-egypt-v2` (index.html, css/, js/)
4. Settings → Pages → Source: main branch → / (root)
5. URL será: `https://your-username.github.io/miss-egypt-v2/`

### Netlify (drag & drop):
1. اذهب إلى netlify.com → Sign up
2. "Add new site" → "Deploy manually"
3. اسحب فولدر `miss-egypt-v2` إلى Netlify
4. URL será: `https://random-name.netlify.app`

## ✏️ طرق التعديل

1. **VS Code** + Live Server (الأفضل)
2. **Notepad++** (للتعديل السريع)
3. **أخبرني** — أرسل لك الملفات المحدثة

## 🎯 أي ملف أعدل؟

| ماذا؟ | أي ملف؟ |
|---|---|
| ألوان/ثيمات/رسوم | `css/style.css` |
| حسابات/توريد/فواتير/Cloud | `js/app.js` |
| هيكل صفحات/حقول/أزرار | `index.html` |
| نصوص واجهة | `index.html` |
| بيانات الدخول | `js/app.js` (ابحث عن `MissEgypt2026`) |

## ⚠️ ملاحظات مهمه

- **لا تحذف** أي ملف من الفولدر
- **لا تغيّر أسماء الملفات**
- احتفظ بنسخة احتياطية قبل أي تعديل كبير
- البيانات (models, contacts, sales) تُحفظ في localStorage + Supabase (إذا configured)
- **لا تمسح cache المتصفح** — sinon ستفقد البيانات المحلية

## 🔗 روابط خارجية (تتطلب إنترنت)

- خطوط Google (Cairo/Tajawal/Almarai)
- JsBarcode (للباركود)
- Chart.js (للرسوم البيانية)
- Supabase (Cloud DB — optional)
- OpenAI API (للذكاء الاصطناعي — optional)

الباقي (الحسابات، التصنيع، التوريد، المبيعات) يعمل offline completely.