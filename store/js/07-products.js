/* ============================================================
   07-products.js — إدارة الموديلات (مُصلح — data attributes)
   ============================================================ */

let PRODUCTS = [], editingId = null;

// ===== تحميل الموديلات =====
window.loadProducts = async function() {
  if (!window.sb) {
    console.error('❌ Supabase غير متصل');
    return [];
  }
  try {
    const { data, error } = await window.sb
      .from('products')
      .select('*')
      .order('updated_at', { ascending: false });
    if (error) throw error;
    PRODUCTS = data || [];
    console.log('✅ Products loaded:', PRODUCTS.length);
    if (typeof renderModels === 'function') renderModels();
    return PRODUCTS;
  } catch (err) {
    console.error('❌ loadProducts error:', err);
    if (typeof toast === 'function') toast('فشل تحميل الموديلات', 'error');
    return [];
  }
};

// ===== حسابات المخزون =====
window.colorTotal = function(c) {
  const sizes = (typeof SIZES !== 'undefined' && Array.isArray(SIZES)) ? SIZES : [];
  if (!sizes.length) return 0;
  return sizes.reduce((a, s) => {
    const stock = (c.stock || {})[s.name];
    if (!stock) return a;
    if (stock.type === 'unlimited') return a + 999;
    if (stock.type === 'range10') return a + 10;
    if (stock.type === 'range20') return a + 20;
    if (stock.type === 'range50') return a + 50;
    return a + (parseInt(stock.value) || 0);
  }, 0);
};

window.formatStock = function(v) {
  if (v >= 999) return '∞';
  if (v === 10) return '10+';
  if (v === 20) return '20+';
  if (v === 50) return '50+';
  return v;
};

// ===== عرض جدول الموديلات =====
window.renderModels = function() {
  const container = document.getElementById('modelList');
  if (!container) return;

  const sizes = (typeof SIZES !== 'undefined' && Array.isArray(SIZES)) ? SIZES : [];

  if (!PRODUCTS.length) {
    container.innerHTML = '<div class="empty">لا موديلات — اضغط "➕ موديل جديد"</div>';
    return;
  }

  container.innerHTML = PRODUCTS.map(m => {
    const rows = (m.colors || []).map(c => {
      const cells = sizes.map(s => {
        const stock = (c.stock || {})[s.name] || { type: 'exact', value: 0 };
        let display = '0', cls = 'out';
        if (stock.type === 'unlimited') { display = '∞'; cls = 'ok'; }
        else if (stock.type === 'range10') { display = '10+'; cls = 'ok'; }
        else if (stock.type === 'range20') { display = '20+'; cls = 'ok'; }
        else if (stock.type === 'range50') { display = '50+'; cls = 'ok'; }
        else {
          const v = parseInt(stock.value) || 0;
          display = v;
          cls = v === 0 ? 'out' : v <= 2 ? 'low' : 'ok';
        }
        return `<td class="${cls}">${display}</td>`;
      }).join('');
      const imgHtml = c.image
        ? `<img class="cimg" src="${c.image}">`
        : `<div class="cimg" style="background:${c.hex || '#ccc'};display:inline-block"></div>`;
      return `<tr><td>${imgHtml} ${esc(c.name)}</td>${cells}<td><b>${colorTotal(c)}</b></td></tr>`;
    }).join('');

    let priceHtml = `<div class="price-row"><span class="price-main">${money(m.price)}</span>`;
    if (m.price_user) {
      priceHtml += `<span style="font-size:11px;color:var(--grn);font-weight:700">🏷️ ${money(m.price_user)}</span>`;
    }
    if (m.price_telegram) {
      priceHtml += `<span class="price-ref">📱 ${money(m.price_telegram)}`;
      if (m.telegram_flag) {
        priceHtml += ` <span class="flag">⭐ ${esc(m.telegram_note || 'مرجعي')}</span>`;
      }
      priceHtml += `</span>`;
    }
    priceHtml += `</div>`;

    const mainImg = m.main_image
      ? `<img src="${m.main_image}">`
      : '<div style="width:54px;height:54px;background:#eee;border-radius:10px"></div>';

    return `<div class="model-card">
      <div class="model-head">
        ${mainImg}
        <div>
          <div class="mname">${esc(m.name)}</div>
          ${priceHtml}
          <div class="mupd">🕐 ${new Date(m.updated_at).toLocaleString('ar-EG')}</div>
        </div>
        <div class="mact">
          <button onclick="openModelForm(${m.id})">✏️</button>
          <button onclick="delModel(${m.id})">🗑️</button>
        </div>
      </div>
      <table class="stock-table">
        <tr><th>اللون</th>${sizes.map(s => `<th>${s.name}</th>`).join('')}<th>الإجمالي</th></tr>
        ${rows}
      </table>
    </div>`;
  }).join('');
};

// ===== رفع الصور =====
window.uploadImg = async function(file) {
  if (!window.sb) throw new Error('Supabase غير متصل');
  const path = 'p_' + Date.now() + '_' + Math.round(Math.random() * 9999) + '.jpg';
  const { data, error } = await window.sb.storage
    .from('catalog')
    .upload(path, file, { contentType: file.type, upsert: true });
  if (error) throw new Error('فشل الرفع: ' + error.message);
  const { data: urlData } = window.sb.storage.from('catalog').getPublicUrl(data.path);
  return urlData.publicUrl;
};

// ===== فتح فورم الموديل =====
window.openModelForm = function(id) {
  editingId = id || null;
  const m = id ? PRODUCTS.find(x => x.id === id) : null;

  const sizes = (typeof SIZES !== 'undefined' && Array.isArray(SIZES)) ? SIZES : [];
  console.log('🔍 Opening model form. SIZES:', sizes);

  document.getElementById('mdlTitle').textContent = m ? 'تعديل: ' + m.name : 'موديل جديد';
  document.getElementById('mName').value = m ? m.name : '';
  document.getElementById('mPrice').value = m ? m.price : '';
  document.getElementById('mPriceUser').value = m ? (m.price_user || '') : '';
  document.getElementById('mPriceTelegram').value = m ? (m.price_telegram || '') : '';
  document.getElementById('mTelegramFlag').checked = m ? !!m.telegram_flag : false;
  document.getElementById('mTelegramNote').value = m ? (m.telegram_note || '') : '';
  document.getElementById('mDesc').value = m ? (m.description || '') : '';

  document.getElementById('mCat').innerHTML = CFG.CATS.filter(c => c !== 'الكل').map(c =>
    `<option ${m && m.category === c ? 'selected' : ''}>${c}</option>`
  ).join('');

  const prev = document.getElementById('mMainPrev');
  if (m && m.main_image) {
    prev.src = m.main_image;
    prev.style.display = 'block';
    prev.dataset.localUrl = m.main_image;
  } else {
    prev.style.display = 'none';
    delete prev.dataset.localUrl;
  }
  delete document.getElementById('modelDlg').dataset.mainUrl;

  document.getElementById('colorRows').innerHTML = '';
  const colors = (m && m.colors) || [{ name: '', hex: '#7a1f3d', stock: {} }];
  colors.forEach(c => addColorRow(c));

  document.getElementById('saveDebug').style.display = 'none';
  document.getElementById('modelDlg').showModal();
};

window.closeModelDlg = function() {
  document.getElementById('modelDlg').close();
  editingId = null;
};

// ===== إضافة صف لون (مُصلح — data attributes) =====
window.addColorRow = function(c) {
  c = c || { name: '', hex: '#7a1f3d', stock: {}, image: '' };
  const row = document.createElement('div');
  row.className = 'color-row';

  const sizes = (typeof SIZES !== 'undefined' && Array.isArray(SIZES)) ? SIZES : [];

  const sizeInputs = sizes.map((s, idx) => {
    const stock = c.stock[s.name] || { type: 'exact', value: 0 };
    // استخدام data-size بدلاً من class names معقدة
    return `<div class="size-input" style="flex-direction:column;align-items:flex-start;gap:4px" data-size-name="${esc(s.name)}">
      <label style="font-size:10px;font-weight:700;color:var(--mut)">${s.name}</label>
      <div style="display:flex;gap:4px;align-items:center">
        <select class="stock-type-select" data-size="${idx}" style="font-size:10px;padding:4px;border:1px solid var(--line);border-radius:5px;font-family:inherit">
          <option value="exact" ${stock.type === 'exact' ? 'selected' : ''}>عدد</option>
          <option value="range10" ${stock.type === 'range10' ? 'selected' : ''}>10+</option>
          <option value="range20" ${stock.type === 'range20' ? 'selected' : ''}>20+</option>
          <option value="range50" ${stock.type === 'range50' ? 'selected' : ''}>50+</option>
          <option value="unlimited" ${stock.type === 'unlimited' ? 'selected' : ''}>∞</option>
        </select>
        <input type="number" min="0" class="stock-value-input" data-size="${idx}" value="${stock.value || 0}" style="width:50px;padding:4px;border:1px solid var(--line);border-radius:5px;font-size:11px;text-align:center">
      </div>
    </div>`;
  }).join('');

  row.innerHTML = `
    <div class="color-row-head">
      <input type="color" value="${c.hex || '#7a1f3d'}" class="c-hex">
      <input type="text" placeholder="اسم اللون (عنابي، أسود...)" class="c-name" value="${esc(c.name)}">
    </div>
    <div class="color-img-row">
      <img class="c-prev" src="${c.image || ''}" style="${c.image ? '' : 'display:none'};background:${c.hex || '#ccc'}">
      <input type="file" accept="image/*" class="c-file" style="font-size:11px">
      <small style="color:var(--mut)">صورة اللون</small>
    </div>
    <div class="size-inputs" style="display:flex;gap:8px;flex-wrap:wrap">${sizeInputs}</div>
    <button style="background:var(--red);color:#fff;border:0;border-radius:7px;padding:6px 10px;margin-top:6px;cursor:pointer" onclick="this.closest('.color-row').remove()">🗑️ حذف اللون</button>`;

  const fileInput = row.querySelector('.c-file');
  const imgPreview = row.querySelector('.c-prev');
  fileInput.onchange = async function(e) {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const url = await uploadImg(file);
      row.dataset.imgUrl = url;
      imgPreview.src = url;
      imgPreview.style.display = 'block';
      if (typeof toast === 'function') toast('تم رفع الصورة ✔');
    } catch (err) {
      if (typeof toast === 'function') toast('فشل رفع الصورة', 'error');
    }
  };
  if (c.image) row.dataset.imgUrl = c.image;

  document.getElementById('colorRows').appendChild(row);
};

// ===== رفع الصورة الرئيسية =====
window.initMainImgHandler = function() {
  const input = document.getElementById('mMainImg');
  if (!input) return;
  input.onchange = async function(e) {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const url = await uploadImg(file);
      document.getElementById('modelDlg').dataset.mainUrl = url;
      const p = document.getElementById('mMainPrev');
      p.src = url;
      p.style.display = 'block';
      p.dataset.localUrl = url;
      if (typeof toast === 'function') toast('تم رفع الصورة ✔');
    } catch (err) {
      if (typeof toast === 'function') toast('فشل الرفع', 'error');
    }
  };
};

// ===== حفظ الموديل (مُصلح — data attributes) =====
window.saveModel = async function() {
  console.log('🔵 saveModel called');
  const dbg = document.getElementById('saveDebug');
  dbg.style.display = 'block';
  dbg.textContent = '⏳ جاري الحفظ...';
  dbg.style.background = '#fef3c7';
  dbg.style.color = '#92400e';

  try {
    const nameEl = document.getElementById('mName');
    const priceEl = document.getElementById('mPrice');
    if (!nameEl || !priceEl) {
      throw new Error('عناصر الفورم غير موجودة');
    }

    const name = nameEl.value.trim();
    const price = parseFloat(priceEl.value) || 0;

    console.log('🔵 Name:', name, 'Price:', price);

    if (!name) {
      dbg.textContent = '❌ الاسم مطلوب';
      if (typeof toast === 'function') toast('أدخلي الاسم', 'warn');
      return;
    }
    if (!price) {
      dbg.textContent = '❌ السعر مطلوب';
      if (typeof toast === 'function') toast('أدخلي السعر', 'warn');
      return;
    }

    const sizes = (typeof SIZES !== 'undefined' && Array.isArray(SIZES)) ? SIZES : [];
    console.log('🔵 SIZES:', sizes);

    const colorRows = document.querySelectorAll('.color-row');
    console.log('🔵 Color rows found:', colorRows.length);

    const colors = [...colorRows].map((r, idx) => {
      const stock = {};
      // استخدام data-size-name للحصول على اسم المقاس
      const sizeInputs = r.querySelectorAll('.size-input');
      sizeInputs.forEach((si, sIdx) => {
        const sizeName = si.dataset.sizeName;
        const typeSelect = si.querySelector('.stock-type-select');
        const valueInput = si.querySelector('.stock-value-input');
        if (sizeName && typeSelect && valueInput) {
          stock[sizeName] = {
            type: typeSelect.value,
            value: parseInt(valueInput.value) || 0
          };
        }
      });

      const nameEl = r.querySelector('.c-name');
      const hexEl = r.querySelector('.c-hex');
      return {
        name: nameEl ? nameEl.value.trim() : ('لون ' + (idx + 1)),
        hex: hexEl ? hexEl.value : '#7a1f3d',
        stock: stock,
        image: r.dataset.imgUrl || ''
      };
    });

    console.log('🔵 Colors:', colors);

    const mainImg = document.getElementById('modelDlg').dataset.mainUrl ||
      document.getElementById('mMainPrev').dataset.localUrl ||
      (editingId ? (PRODUCTS.find(x => x.id === editingId) || {}).main_image || '' : '');

    const priceUserEl = document.getElementById('mPriceUser');
    const priceTelegramEl = document.getElementById('mPriceTelegram');
    const telegramFlagEl = document.getElementById('mTelegramFlag');
    const telegramNoteEl = document.getElementById('mTelegramNote');
    const catEl = document.getElementById('mCat');
    const descEl = document.getElementById('mDesc');

    const rec = {
      id: editingId || Date.now(),
      name,
      price,
      price_user: priceUserEl ? (parseFloat(priceUserEl.value) || null) : null,
      price_telegram: priceTelegramEl ? (parseFloat(priceTelegramEl.value) || null) : null,
      telegram_flag: telegramFlagEl ? telegramFlagEl.checked : false,
      telegram_note: telegramNoteEl ? telegramNoteEl.value.trim() : '',
      category: catEl ? catEl.value : '',
      description: descEl ? descEl.value.trim() : '',
      main_image: mainImg,
      colors,
      active: true,
      updated_at: new Date().toISOString()
    };

    console.log('🔵 Record to save:', rec);
    console.log('🔵 Supabase available:', !!window.sb);

    if (!window.sb) {
      throw new Error('Supabase غير متصل');
    }

    dbg.textContent = '⏳ إرسال البيانات...';

    const { data, error } = await window.sb
      .from('products')
      .upsert([rec], { onConflict: 'id' });

    if (error) {
      console.error('❌ Save error:', error);
      throw error;
    }

    console.log('✅ Save success:', data);
    dbg.textContent = '✅ تم الحفظ بنجاح';
    dbg.style.background = '#d1fae5';
    dbg.style.color = '#065f46';

    closeModelDlg();
    if (typeof toast === 'function') toast(editingId ? 'تم التعديل ✔' : 'تمت الإضافة ✔');
    await loadProducts();

  } catch (e) {
    console.error('❌ saveModel error:', e);
    dbg.textContent = '❌ ' + e.message;
    if (typeof toast === 'function') toast('فشل: ' + e.message, 'error');
  }
};

// ===== حذف الموديل =====
window.delModel = async function(id) {
  if (!confirm('حذف الموديل؟')) return;
  try {
    const { error } = await window.sb.from('products').update({ active: false }).eq('id', id);
    if (error) throw error;
    if (typeof toast === 'function') toast('تم الحذف ✔');
    await loadProducts();
  } catch (e) {
    if (typeof toast === 'function') toast('فشل: ' + e.message, 'error');
  }
};

// ===== تهيئة =====
window.initProductsModule = function() {
  initMainImgHandler();
  console.log('✅ 07-products.js initialized');
};

console.log('✅ 07-products.js loaded');
