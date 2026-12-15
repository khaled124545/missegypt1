# Miss Egypt - Fashion Management System

نظام متكامل لإدارة الملابس الجاهزة (Home Wear)، يدعم المزامنة السحابية عبر Supabase والعمل كـ PWA على الموبايل ونسخة Desktop.

## هيكل المشروع
- `00-master/`: الكود المصدر الرئيسي. **عدّل هنا فقط.**
- `app-desktop/`: نسخة الديسك توب (تطبيق ويندوز).
- `app-mobile/`: نسخة الموبايل (PWA - يمكن استضافتها على GitHub Pages).
- `sync.bat`: سكربت ويندوز لمزامنة التعديلات من الماستر لباقي النسخ.

## خطوات النشر على GitHub Pages
1. ارفع محتويات مجلد `app-mobile/` إلى الريبوزيتوري (Repository) الخاص بك على GitHub.
2. من إعدادات الريبو (Settings) → Pages:
   - اختر Branch: `main` (أو الفرع الذي رفعت عليه).
   - المسار (Folder): `/` (الجذر).
3. بعد دقائق، سيكون الموقع متاحاً على رابط: `https://[username].github.io/[repo-name]/index.html`.

## إعداد المزامنة السحابية (Supabase)
لربط البرنامج بالسحابة:
1. أنشئ مشروعاً جديداً على [Supabase](https://supabase.com).
2. من إعدادات المشروع (Settings) → API، انسخ الـ `Project URL` والـ `anon key`.
3. افتح ملف `00-master/config.js` وضع القيم الحقيقية مكان القيم الوهمية.
4. نفذ كود الـ SQL الموجود في `config.js` داخل Supabase SQL Editor لإنشاء جدول البيانات.

## سير العمل (Workflow)
1. **التعديل:** عدّل في `00-master/master.html`.
2. **المزامنة:** شغّل ملف `sync.bat` لنقل التعديلات لكل النسخ.
3. **الرفع:** ارفع ملفات `app-mobile/` المحدثة إلى GitHub.
4. **الديسك توب:** إذا أردت تحديث نسخة الـ exe، شغّل `app-desktop/build-exe.bat`.

## الدخول
- اسم المستخدم: `admin`
- كلمة المرور: `123456`
