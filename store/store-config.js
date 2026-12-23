/* ============================================================
   store-config.js — إعدادات Supabase وكتالوج Miss Egypt
   ============================================================ */

const SUPABASE_URL = 'https://eeqzzsmkpiqndxezjazp.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Mu7t2Gf2AT6LOn0UEf-6yQ_JpK2Pz90';
const ADMIN_PASS   = '123456';
const WA_ADMIN     = '201551164109';
const STORE_NAME   = 'Miss Egypt';
const STORE_TAG    = 'كتالوج الموديلات';
const CURRENCY     = 'ج';
const CATS         = ['الكل','فساتين','عبايات','حجاب','إكسسوارات'];
const SIZES        = ['S','M','L','XL','XXL'];

/* إنشاء عميل Supabase */
if (typeof supabase !== 'undefined') {
  try {
    window.sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    console.log('✅ Supabase client created');
  } catch (err) {
    console.error('❌ Supabase error:', err);
  }
} else {
  console.error('❌ Supabase SDK not loaded');
}

console.log('✅ store-config.js loaded');
