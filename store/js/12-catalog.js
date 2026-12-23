/* ============================================================
   12-catalog.js — منطق واجهة العميل (كتالوج Miss Egypt)
   ============================================================ */

let PRODUCTS = [], curModel = null, curColor = 0, curSize = null, curQty = 1, curImg = 0, lastRes = null;

// ===== الحصول على المقاسات =====
function getSizes() {
  return (typeof SIZES !== 'undefined' && Array.isArray(SIZES) && SIZES.length)
    ? SIZES
    : [{ name: 'مقاس واحد' }, { name: 'مقاس 2' }, { name: 'مقاس سايز' }];
}

// ===== حسابات المخزون =====
function colorTotal(c) {
  const sizes = getSizes();
  return sizes.reduce((a, s) => {
    const stock = (c.stock || {})[s.name];
    if (!stock) return a;
    if (stock.type === 'unlimited') return a + 999;
    if (stock.type === 'range10') return a + 10;
    if (stock.type === 'range20') return a + 20;
    if (stock.type === 'range50') return a + 50;
    return a + (parseInt(stock.value) || 0);
  }, 0);
}

function formatStock(v) {
  if (v >= 999) return '∞';
  if (v === 10) return '10+';
  if (v === 20) return '20+';
  if (v === 50) return '50+';
  return v;
}

async function reservedFor(pid, cn, sz) {
  if (!window.sb) return 0;
  try {
    const { data } = await window.sb
      .from('reservations')
      .select('qty,status')
      .eq('product_id', pid)
      .eq('color_name', cn)
      .eq('size', sz)
      .neq('status', 'cancelled');
    return (data || []).reduce((a, r) => a + r.qty, 0);
  } catch (e) {
    console.error('❌ reservedFor error:', e);
    return 0;
  }
}

function modelTotalAvail(m) {
  return (m.colors || []).reduce((a, c) => a + colorTotal(c), 0);
}

function sizeAvailMap(m) {
  const t = {};
  const sizes = getSizes();
  sizes.forEach(s => {
    t[s.name] = (m.colors || []).reduce((a, c) => {
      const stock = (c.stock || {})[s.name];
      if (!stock) return a;
      if (stock.type === 'unlimited') return a + 999;
      if (stock.type === 'range10') return a + 10;
      if (stock.type === 'range20') return a + 20;
      if (stock.type === 'range50') return a + 50;
      return a + (parseInt(stock.value) || 0);
    }, 0);
  });
  return t;
}

// ===== التحميل =====
window.loadAll = async function() {
  if (!window.sb) {
    showError('❌ Supabase غير متصل');
    return;
  }

  try {
    // تحميل المقاسات من قاعدة البيانات
    if (typeof loadSizes === 'function') {
      SIZES = await loadSizes();
    }
    if (!SIZES || !SIZES.length) {
      SIZES = [{ name: 'مقاس واحد' }, { name: 'مقاس 2' }, { name: 'مقاس سايز' }];
    }
    console.log('📐 Sizes loaded:', SIZES.map(s => s.name));

    // تحميل المنتجات
    const { data, error } = await window.sb
      .from('products')
      .select('*')
      .eq('active', true)
      .order('updated_at', { ascending: false });

    if (error) throw error;
    PRODUCTS = data || [];

    // إخفاء التحميل وإظهار الكتالوج
    const loadingMsg = document.getElementById('loadingMsg');
    const errorMsg = document.getElementById('errorMsg');
    const catalogPage = document.getElementById('pg-catalog');

    if (loadingMsg) loadingMsg.style.display = 'none';
    if (errorMsg) errorMsg.style.display = 'none';
    if (catalogPage) catalogPage.style.display = 'block';

    const brandName = document.getElementById('brandName');
    const brandTag = document.getElementById('brandTag');
    if (brandName) brandName.textContent = CFG.STORE_NAME;
    if (brandTag) brandTag.textContent = CFG.STORE_TAG;

    buildCats();
    renderCatalog();

    // تفعيل Realtime
    if (typeof initRealtime === 'function') {
      initRealtime();
    }

    console.log('✅ Catalog loaded:', PRODUCTS.length, 'products');
  } catch (err) {
    console.error('❌ Load error:', err);
    showError('⚠️ فشل تحميل البيانات: ' + err.message);
  }
};

function showError(msg) {
  const loadingMsg = document.getElementById('loadingMsg');
  const errorMsg = document.getElementById('errorMsg');
  const errorText = document.getElementById('errorText');
  if (loadingMsg) loadingMsg.style.display = 'none';
  if (errorMsg) errorMsg.style.display = 'block';
  if (errorText) errorText.textContent = msg;
}

// ===== التصنيفات =====
let curCat = 'الكل';
function buildCats() {
  const bar = document.getElementById('catBar');
  if (!bar) return;
  bar.innerHTML = CFG.CATS.map(c =>
    `<button class="cat-btn ${c === curCat ? 'active' : ''}" onclick="window._setCat('${c}')">${c}</button>`
  ).join('');
}

window._setCat = function(c) {
  curCat = c;
  buildCats();
  renderCatalog();
};

// ===== الكتالوج =====
window.renderCatalog = function() {
  const searchInp = document.getElementById('searchInp');
  const q = searchInp ? searchInp.value.trim() : '';
  let list = PRODUCTS.filter(m =>
    (curCat === 'الكل' || m.category === curCat) &&
    (!q || m.name.includes(q))
  );

  const catEmpty = document.getElementById('catEmpty');
  if (catEmpty) catEmpty.style.display = list.length ? 'none' : 'block';

  const grid = document.getElementById('prodGrid');
  if (!grid) return;

  grid.innerHTML = list.map((m, i) => {
    const colors = m.colors || [];

    // مصغرات الألوان
    const thumbs = colors.map(c => {
      const tot = colorTotal(c);
      const cls = tot === 0 ? 'out' : tot <= 2 ? 'low' : '';
      const img = c.image
        ? `<img class="cthumb" src="${c.image}">`
        : `<div class="cthumb" style="background:${c.hex || '#ccc'}"></div>`;
      return `<div class="cthumb-wrap" title="${esc(c.name)}">${img}<span class="cthumb-badge ${cls}">${formatStock(tot)}</span></div>`;
    }).join('');

    // المقاسات
    const av = sizeAvailMap(m);
    const sizes = getSizes();
    const chips = sizes.filter(s => av[s.name] > 0 || colors.some(c => (c.stock || {})[s.name] !== undefined)).map(s => {
      const v = av[s.name];
      const cls = v === 0 ? 'out' : v <= 2 ? 'low' : 'has';
      return `<span class="size-chip ${cls}">${s.name}:${formatStock(v)}</span>`;
    }).join('');

    // السعران
    const displayPrice = m.price_user || m.price;
    let priceHtml = `<div class="product-price">${money(displayPrice)}</div>`;
    if (m.price_telegram) {
      priceHtml += `<div class="price-ref" style="font-size:10px;color:var(--mut);margin-top:2px">`;
      priceHtml += `📱 ${money(m.price_telegram)}`;
      if (m.telegram_flag) {
        priceHtml += ` <span class="flag" style="background:#fef3c7;color:#92400e;padding:1px 4px;border-radius:4px;font-size:8px">⭐ ${esc(m.telegram_note || 'مرجعي')}</span>`;
      }
      priceHtml += `</div>`;
    }

    return `<div class="product-card" onclick="window._openModel(${i})">
      <img class="product-img" src="${m.main_image || ''}" onerror="this.style.display='none'">
      <div class="product-info">
        <div class="product-name">${esc(m.name)}</div>
        ${priceHtml}
        <div class="color-thumbs">${thumbs || '<span style="font-size:10px;color:var(--mut)">بدون ألوان</span>'}</div>
        <div class="sizes-row">${chips}</div>
        <div class="stock-info">🕐 ${timeAgo(m.updated_at)}</div>
        <div class="product-actions">
          <button class="btn-book" onclick="event.stopPropagation();window._openModel(${i})">احجز الآن</button>
          <button class="btn-wa" onclick="event.stopPropagation();window._quickWA(${i})">📱 واتساب</button>
        </div>
      </div>
    </div>`;
  }).join('');
};

// ===== واتساب سريع =====
window._quickWA = function(i) {
  const m = PRODUCTS[i];
  const txt = `*${CFG.STORE_NAME}*\nأرغب في طلب: ${m.name}\nالسعر: ${money(m.price_user || m.price)}\nالمتاح: ${modelTotalAvail(m)} قطعة\n${(m.colors || []).map(c => `• ${c.name}: ${formatStock(colorTotal(c))}`).join('\n')}`;
  openWA(CFG.WA_ADMIN, txt);
};

// ===== التنقل بين الصفحات =====
window.showPage = function(p) {
  document.querySelectorAll('.page').forEach(x => x.style.display = 'none');
  const el = document.getElementById('pg-' + p);
  if (el) el.style.display = 'block';
  window.scrollTo(0, 0);
};

// ===== تفاصيل الموديل =====
window._openModel = function(i) {
  curModel = PRODUCTS[i];
  curColor = 0;
  curSize = null;
  curQty = 1;
  curImg = 0;
  renderDetail();
  showPage('detail');
};

window.shareModel = function() {
  const t = curModel ? `👗 ${curModel.name} — ${money(curModel.price)}\n${location.href.split('?')[0]}?m=${curModel.id}` : '';
  if (navigator.share) navigator.share({ title: CFG.STORE_NAME, text: t }).catch(() => {});
  else openWA(CFG.WA_ADMIN, t);
};

function renderDetail() {
  const m = curModel;
  if (!m) return;
  const colors = m.colors || [];
  const imgs = [m.main_image, ...colors.map(c => c.image)].filter(Boolean);

  const dImg = document.getElementById('dImg');
  if (dImg) {
    dImg.innerHTML = `
      <img src="${imgs[curImg] || m.main_image || ''}" style="width:100%;height:100%;object-fit:cover" onerror="this.remove()">
      <span class="img-counter">${curImg + 1}/${imgs.length || 1}</span>
      <span class="price-tag">${money(m.price_user || m.price)}</span>
    `;
  }

  const dThumbs = document.getElementById('dThumbs');
  if (dThumbs) {
    dThumbs.innerHTML = imgs.map((s, x) =>
      `<img class="d-thumb ${x === curImg ? 'active' : ''}" src="${s}" onclick="window._pickImg(${x})">`
    ).join('');
  }

  const dName = document.getElementById('dName');
  if (dName) dName.textContent = m.name;

  const dPrice = document.getElementById('dPrice');
  if (dPrice) dPrice.textContent = money(m.price_user || m.price);

  const dPriceTag = document.getElementById('dPriceTag');
  if (dPriceTag) dPriceTag.textContent = money(m.price_user || m.price);

  const dDesc = document.getElementById('dDesc');
  if (dDesc) dDesc.textContent = m.description || '';

  // السعران في التفاصيل
  const dPriceContainer = document.getElementById('dPriceContainer');
  if (dPriceContainer) {
    let priceHtml = `<div class="detail-price">${money(m.price_user || m.price)}</div>`;
    if (m.price_telegram) {
      priceHtml += `<div style="display:flex;align-items:center;gap:6px;margin:6px 0">`;
      priceHtml += `<span style="font-size:13px;color:var(--mut)">📱 سعر تليجرام: ${money(m.price_telegram)}</span>`;
      if (m.telegram_flag) {
        priceHtml += `<span style="background:#fef3c7;color:#92400e;padding:2px 8px;border-radius:6px;font-size:10px;font-weight:700">⭐ ${esc(m.telegram_note || 'مرجعي فقط')}</span>`;
      }
      priceHtml += `</div>`;
    }
    dPriceContainer.innerHTML = priceHtml;
  }

  // الألوان
  const dColors = document.getElementById('dColors');
  if (dColors) {
    dColors.innerHTML = colors.map((c, x) => {
      const tot = colorTotal(c);
      return `<div class="color-opt ${x === curColor ? 'selected' : ''}" onclick="window._pickColor(${x})">
        ${c.image ? `<img src="${c.image}">` : `<div style="width:34px;height:34px;border-radius:8px;background:${c.hex || '#ccc'}"></div>`}
        <div><div class="cname">${esc(c.name)}</div><div class="cstock">${formatStock(tot)} قطعة</div></div>
      </div>`;
    }).join('') || '<span style="font-size:11px;color:var(--mut)">لا ألوان مسجلة</span>';
  }

  renderSizes();

  const dUpdate = document.getElementById('dUpdate');
  if (dUpdate) {
    dUpdate.innerHTML = `🕐 آخر تحديث للمخزون: <b>${timeAgo(m.updated_at)}</b> — الأعداد المعروضة متاحة للحجز الآن`;
  }
}

window._pickImg = function(x) {
  curImg = x;
  renderDetail();
};

window._pickColor = function(x) {
  curColor = x;
  curSize = null;
  renderSizes();
  document.querySelectorAll('.color-opt').forEach((e, i) => e.classList.toggle('selected', i === x));
};

async function renderSizes() {
  const m = curModel;
  if (!m) return;
  const c = (m.colors || [])[curColor];
  const sizes = getSizes();

  const dSizesTitle = document.getElementById('dSizesTitle');
  if (dSizesTitle) {
    dSizesTitle.textContent = `📐 المقاسات المتاحة${c ? ' — ' + c.name : ''}`;
  }

  const dSizes = document.getElementById('dSizes');
  if (dSizes) {
    dSizes.innerHTML = sizes.map(s =>
      `<div class="size-box" data-sz="${esc(s.name)}" onclick="window._pickSize('${esc(s.name)}')">
        <div class="s-name">${s.name}</div>
        <div class="s-qty" id="sq-${esc(s.name)}">…</div>
      </div>`
    ).join('');
  }

  if (c) {
    for (const s of sizes) {
      const stock = (c.stock || {})[s.name] || { type: 'exact', value: 0 };
      let display = '0';
      let av = 0;

      if (stock.type === 'unlimited') { display = '∞'; av = 999; }
      else if (stock.type === 'range10') { display = '10+'; av = 10; }
      else if (stock.type === 'range20') { display = '20+'; av = 20; }
      else if (stock.type === 'range50') { display = '50+'; av = 50; }
      else {
        const v = parseInt(stock.value) || 0;
        const used = await reservedFor(m.id, c.name, s.name);
        av = Math.max(0, v - used);
        display = `(${av})`;
      }

      const el = document.getElementById('sq-' + s.name);
      if (el) el.textContent = display;

      const box = document.querySelector(`.size-box[data-sz="${s.name}"]`);
      if (box) {
        box.classList.toggle('disabled', av === 0);
        box.classList.toggle('selected', curSize === s.name);
      }
    }
  }
}

window._pickSize = function(s) {
  curSize = s;
  document.querySelectorAll('.size-box').forEach(b => b.classList.toggle('selected', b.dataset.sz === s));
};

window.chgQty = function(d) {
  curQty = Math.max(1, curQty + d);
  const el = document.getElementById('dQty');
  if (el) el.textContent = curQty;
};

// ===== الحجز =====
window.submitReservation = async function() {
  const m = curModel;
  const c = (m.colors || [])[curColor];
  const fName = document.getElementById('fName');
  const fPhone = document.getElementById('fPhone');
  const fNotes = document.getElementById('fNotes');

  const name = fName ? fName.value.trim() : '';
  const phone = fPhone ? fPhone.value.trim() : '';
  const notes = fNotes ? fNotes.value.trim() : '';

  if (!name) return toast('أدخلي الاسم', 'warn');
  if (!/^01[0-9]{9}$/.test(phone)) return toast('رقم غير صحيح (01xxxxxxxxx)', 'warn');
  if (!c) return toast('اختاري لوناً', 'warn');
  if (!curSize) return toast('اختاري مقاساً', 'warn');

  const stock = (c.stock || {})[curSize] || { type: 'exact', value: 0 };
  let av = 0;
  if (stock.type === 'unlimited') av = 999;
  else if (stock.type === 'range10') av = 10;
  else if (stock.type === 'range20') av = 20;
  else if (stock.type === 'range50') av = 50;
  else {
    const v = parseInt(stock.value) || 0;
    const used = await reservedFor(m.id, c.name, curSize);
    av = Math.max(0, v - used);
  }

  if (av <= 0) return toast('هذا المقاس غير متاح حالياً', 'error');
  if (curQty > av && stock.type === 'exact') return toast(`المتاح ${av} قطعة فقط`, 'warn');

  const id = Date.now();
  const finalPrice = m.price_user || m.price;
  const rec = {
    id,
    product_id: m.id,
    product_name: m.name,
    color_name: c.name,
    size: curSize,
    qty: curQty,
    price: m.price,
    final_price: finalPrice,
    price_type: m.price_user ? 'user' : 'base',
    customer_name: name,
    customer_phone: phone,
    notes,
    status: 'pending',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  try {
    const { error } = await window.sb.from('reservations').insert([rec]);
    if (error) throw error;

    lastRes = rec;
    renderSuccess();
    showPage('success');

    // إشعار واتساب للإدارة
    const txt = `🔔 *حجز جديد — ${CFG.STORE_NAME}*\n📋 رقم الحجز: #RES-${id}\n👗 الموديل: ${m.name}\n🎨 اللون: ${c.name}\n📐 المقاس: ${curSize} · الكمية: ${curQty}\n💰 الإجمالي: ${money(finalPrice * curQty)}\n👤 العميل: ${name}\n📱 الهاتف: 2${phone}\n${notes ? '💬 ملاحظات: ' + notes + '\n' : ''}🕐 ${new Date().toLocaleString('ar-EG')}`;
    openWA(CFG.WA_ADMIN, txt);
  } catch (e) {
    console.error('❌ Reservation error:', e);
    toast('فشل الحجز: ' + e.message, 'error');
  }
};

function renderSuccess() {
  const r = lastRes;
  if (!r) return;
  const succCard = document.getElementById('succCard');
  if (succCard) {
    succCard.innerHTML = `
      <div class="success-row"><div><div class="lbl">رقم الحجز</div><div class="val">#RES-${r.id}</div></div><div>📄</div></div>
      <div class="success-row"><div><div class="lbl">المنتج</div><div class="val">${esc(r.product_name)} — ${esc(r.color_name)}</div></div><div>🏷️</div></div>
      <div class="success-row"><div><div class="lbl">المقاس / الكمية</div><div class="val">${r.size} · ${r.qty}</div></div><div>📐</div></div>
      <div class="success-row"><div><div class="lbl">العميل</div><div class="val">${esc(r.customer_name)}</div></div><div>👤</div></div>
      <div class="success-row"><div><div class="lbl">الهاتف</div><div class="val" dir="ltr">+20${esc(r.customer_phone)}</div></div><div>📱</div></div>
      ${r.notes ? `<div class="success-row"><div><div class="lbl">ملاحظاتك</div><div class="val" style="font-size:11px">${esc(r.notes)}</div></div><div>💬</div></div>` : ''}
    `;
  }
  const succTotal = document.getElementById('succTotal');
  if (succTotal) succTotal.textContent = money((r.final_price || r.price) * r.qty);
}

window.sendSuccWA = function() {
  const r = lastRes;
  if (!r) return;
  openWA('2' + r.customer_phone, `*${CFG.STORE_NAME}* 🌸\nتم استلام حجزك بنجاح\n\n📋 رقم الحجز: #RES-${r.id}\n👗 ${r.product_name} — ${r.color_name}\n📐 المقاس: ${r.size} · الكمية: ${r.qty}\n💰 الإجمالي: ${money((r.final_price || r.price) * r.qty)}\n\nسنرد عليك خلال 24 ساعة للتأكيد 🌸`);
};

window.orderViaWA = function() {
  const m = curModel;
  const c = (m.colors || [])[curColor];
  const fName = document.getElementById('fName');
  const fPhone = document.getElementById('fPhone');
  const fNotes = document.getElementById('fNotes');
  openWA(CFG.WA_ADMIN, `*${CFG.STORE_NAME}*\nأرغب في طلب:\n👗 ${m.name}\n🎨 اللون: ${c ? c.name : '—'}\n📐 المقاس: ${curSize || '—'}\n💰 السعر: ${money(m.price_user || m.price)}\n👤 الاسم: ${fName ? fName.value || '—' : '—'}\n📱 الهاتف: ${fPhone ? fPhone.value || '—' : '—'}\n${fNotes && fNotes.value ? '💬 ' + fNotes.value : ''}`);
};

// ===== طلباتي =====
window.loadMyRes = async function() {
  const myPhone = document.getElementById('myPhone');
  const ph = myPhone ? myPhone.value.trim() : '';
  if (!/^01[0-9]{9}$/.test(ph)) return toast('أدخلي رقم صحيح', 'warn');

  try {
    const { data } = await window.sb
      .from('reservations')
      .select('*')
      .eq('customer_phone', ph)
      .order('created_at', { ascending: false });

    const list = data || [];
    const statusMap = {
      draft: ['📝 مسودة', 'draft'],
      pending: ['🕐 قيد الانتظار', 'pending'],
      client_edit: ['✏️ مطلوب تعديل', 'client_edit'],
      confirmed: ['✓ مؤكد', 'confirmed'],
      cancelled: ['✗ ملغى', 'cancelled']
    };

    const myResList = document.getElementById('myResList');
    if (myResList) {
      myResList.innerHTML = list.length ? list.map(r => {
        const st = statusMap[r.status] || ['غير معروف', r.status];
        return `<div class="res-card">
          <div class="res-top">
            <div>
              <div class="res-id">#RES-${r.id} · ${st[0]}</div>
              <div class="res-product">${esc(r.product_name)} — ${esc(r.color_name)}</div>
            </div>
          </div>
          <div class="res-details">
            <div><b>المقاس:</b> ${r.size} · <b>الكمية:</b> ${r.qty}</div>
            <div><b>السعر:</b> ${money(r.final_price || r.price)}</div>
            <div><b>التاريخ:</b> ${new Date(r.created_at).toLocaleDateString('ar-EG')}</div>
          </div>
          ${r.notes ? `<div class="reply-box from-client">💬 <b>ملاحظتك:</b> ${esc(r.notes)}</div>` : ''}
          ${r.admin_notes ? `<div class="reply-box from-admin">📩 <b>رد الإدارة:</b> ${esc(r.admin_notes)}</div>` : ''}
          <div class="res-actions">
            <button style="background:#25d366;color:#fff" onclick="openWA('${CFG.WA_ADMIN}','مرحباً، بخصوص حجز #RES-${r.id} 🌸')">📱 واتساب</button>
            ${r.status === 'client_edit' ? `<button style="background:var(--burg);color:#fff" onclick="window._editRes(${r.id})">✏️ تعديل</button>` : ''}
            ${r.status === 'pending' || r.status === 'draft' ? `<button style="background:#fff;color:var(--red);border:1px solid var(--red)" onclick="window._cancelRes(${r.id})">✗ إلغاء</button>` : ''}
          </div>
        </div>`;
      }).join('') : '<div class="empty">لا توجد حجوزات لهذا الرقم</div>';
    }
  } catch (e) {
    console.error('❌ loadMyRes error:', e);
    toast('فشل تحميل الطلبات', 'error');
  }
};

window._cancelRes = async function(id) {
  if (!confirm('إلغاء الحجز؟')) return;
  try {
    const { error } = await window.sb.from('reservations').update({ status: 'cancelled', updated_at: new Date().toISOString() }).eq('id', id);
    if (error) throw error;
    toast('تم الإلغاء ✔');
    loadMyRes();
  } catch (e) {
    toast('فشل الإلغاء: ' + e.message, 'error');
  }
};

window._editRes = function(id) {
  toast('انتقلي للتفاصيل وعدّلي الحجز', 'info');
};

// ===== رابط مباشر ?m=id =====
const params = new URLSearchParams(location.search);
if (params.get('m')) {
  window.addEventListener('load', () => {
    const i = PRODUCTS.findIndex(x => String(x.id) === params.get('m'));
    if (i >= 0) window._openModel(i);
  });
}

console.log('✅ 12-catalog.js loaded');
