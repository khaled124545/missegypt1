/* ============================================================
   12-catalog.js — منطق واجهة العميل (محسّن + واتساب + طباعة)
   ============================================================ */

let PRODUCTS = [], curModel = null, curColor = 0, curSize = null, curQty = 1, curImg = 0, lastRes = null;

function getSizes() {
  return (typeof SIZES !== 'undefined' && Array.isArray(SIZES) && SIZES.length)
    ? SIZES
    : [{ name: 'مقاس واحد' }, { name: 'مقاس 2' }, { name: 'مقاس سايز' }];
}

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
    const { data } = await window.sb.from('reservations').select('qty,status').eq('product_id', pid).eq('color_name', cn).eq('size', sz).neq('status', 'cancelled');
    return (data || []).reduce((a, r) => a + r.qty, 0);
  } catch (e) { return 0; }
}

function modelTotalAvail(m) { return (m.colors || []).reduce((a, c) => a + colorTotal(c), 0); }

function sizeAvailMap(m) {
  const t = {};
  getSizes().forEach(s => {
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
  if (!window.sb) { showError('❌ Supabase غير متصل'); return; }
  try {
    SIZES = (typeof loadSizes === 'function') ? await loadSizes() : [];
    if (!SIZES || !SIZES.length) SIZES = [{ name: 'مقاس واحد' }, { name: 'مقاس 2' }, { name: 'مقاس سايز' }];

    const { data, error } = await window.sb.from('products').select('*').eq('active', true).order('updated_at', { ascending: false });
    if (error) throw error;
    PRODUCTS = data || [];

    const lm = document.getElementById('loadingMsg'), em = document.getElementById('errorMsg'), cp = document.getElementById('pg-catalog');
    if (lm) lm.style.display = 'none';
    if (em) em.style.display = 'none';
    if (cp) cp.style.display = 'block';

    const bn = document.getElementById('brandName'), bt = document.getElementById('brandTag');
    if (bn) bn.textContent = CFG.STORE_NAME;
    if (bt) bt.textContent = CFG.STORE_TAG;

    buildCats(); renderCatalog();
    if (typeof initRealtime === 'function') initRealtime();
    console.log('✅ Catalog loaded:', PRODUCTS.length);
  } catch (err) {
    console.error('❌ Load error:', err);
    showError('⚠️ فشل تحميل البيانات: ' + err.message);
  }
};

function showError(msg) {
  const lm = document.getElementById('loadingMsg'), em = document.getElementById('errorMsg'), et = document.getElementById('errorText');
  if (lm) lm.style.display = 'none';
  if (em) em.style.display = 'block';
  if (et) et.textContent = msg;
}

let curCat = 'الكل';
function buildCats() {
  const bar = document.getElementById('catBar');
  if (!bar) return;
  bar.innerHTML = CFG.CATS.map(c => `<button class="cat-btn ${c === curCat ? 'active' : ''}" onclick="window._setCat('${c}')">${c}</button>`).join('');
}
window._setCat = function(c) { curCat = c; buildCats(); renderCatalog(); };

// ===== الكتالوج =====
window.renderCatalog = function() {
  const q = (document.getElementById('searchInp').value || '').trim();
  let list = PRODUCTS.filter(m => (curCat === 'الكل' || m.category === curCat) && (!q || m.name.includes(q)));

  const ce = document.getElementById('catEmpty');
  if (ce) ce.style.display = list.length ? 'none' : 'block';

  const grid = document.getElementById('prodGrid');
  if (!grid) return;

  grid.innerHTML = list.map((m, i) => {
    const colors = m.colors || [];
    const thumbs = colors.map(c => {
      const tot = colorTotal(c);
      const cls = tot === 0 ? 'out' : tot <= 2 ? 'low' : '';
      const img = c.image ? `<img class="cthumb" src="${c.image}">` : `<div class="cthumb" style="background:${c.hex || '#ccc'}"></div>`;
      return `<div class="cthumb-wrap" title="${esc(c.name)}">${img}<span class="cthumb-badge ${cls}">${formatStock(tot)}</span></div>`;
    }).join('');

    const av = sizeAvailMap(m);
    const chips = getSizes().filter(s => av[s.name] > 0 || colors.some(c => (c.stock || {})[s.name] !== undefined)).map(s => {
      const v = av[s.name];
      const cls = v === 0 ? 'out' : v <= 2 ? 'low' : 'has';
      return `<span class="size-chip ${cls}">${s.name}:${formatStock(v)}</span>`;
    }).join('');

    const displayPrice = m.price_user || m.price;
    let priceHtml = `<div class="product-price">${money(displayPrice)}</div>`;
    if (m.price_telegram) {
      priceHtml += `<div style="font-size:10px;color:var(--mut);margin-top:2px">📱 ${money(m.price_telegram)}`;
      if (m.telegram_flag) priceHtml += ` <span style="background:#fef3c7;color:#92400e;padding:1px 4px;border-radius:4px;font-size:8px">⭐ ${esc(m.telegram_note || 'مرجعي')}</span>`;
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

window._quickWA = function(i) {
  const m = PRODUCTS[i];
  const txt = `*${CFG.STORE_NAME}*\nأرغب في طلب: ${m.name}\nالسعر: ${money(m.price_user || m.price)}\nالمتاح: ${modelTotalAvail(m)} قطعة\n${(m.colors || []).map(c => `• ${c.name}: ${formatStock(colorTotal(c))}`).join('\n')}`;
  openWA(CFG.WA_ADMIN, txt);
};

window.showPage = function(p) {
  document.querySelectorAll('.page').forEach(x => x.style.display = 'none');
  const el = document.getElementById('pg-' + p);
  if (el) el.style.display = 'block';
  window.scrollTo(0, 0);
};

// ===== تفاصيل الموديل =====
window._openModel = function(i) {
  curModel = PRODUCTS[i];
  curColor = 0; curSize = null; curQty = 1; curImg = 0;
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
  if (dImg) dImg.innerHTML = `<img src="${imgs[curImg] || m.main_image || ''}" style="width:100%;height:100%;object-fit:cover" onerror="this.remove()"><span class="img-counter">${curImg + 1}/${imgs.length || 1}</span><span class="price-tag">${money(m.price_user || m.price)}</span>`;

  const dThumbs = document.getElementById('dThumbs');
  if (dThumbs) dThumbs.innerHTML = imgs.map((s, x) => `<img class="d-thumb ${x === curImg ? 'active' : ''}" src="${s}" onclick="window._pickImg(${x})">`).join('');

  const dName = document.getElementById('dName'); if (dName) dName.textContent = m.name;
  const dPriceTag = document.getElementById('dPriceTag'); if (dPriceTag) dPriceTag.textContent = money(m.price_user || m.price);
  const dDesc = document.getElementById('dDesc'); if (dDesc) dDesc.textContent = m.description || '';

  // السعران
  const dpc = document.getElementById('dPriceContainer');
  if (dpc) {
    let html = `<div class="detail-price">${money(m.price_user || m.price)}</div>`;
    if (m.price_telegram) {
      html += `<div style="display:flex;align-items:center;gap:6px;margin:6px 0">
        <span style="font-size:13px;color:var(--mut)">📱 سعر تليجرام: ${money(m.price_telegram)}</span>
        ${m.telegram_flag ? `<span style="background:#fef3c7;color:#92400e;padding:2px 8px;border-radius:6px;font-size:10px;font-weight:700">⭐ ${esc(m.telegram_note || 'مرجعي فقط')}</span>` : ''}
      </div>`;
    }
    dpc.innerHTML = html;
  }

  // جدول المخزون المحسّن (مصفوفة ألوان × مقاسات)
  renderStockMatrix(m);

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
  if (dUpdate) dUpdate.innerHTML = `🕐 آخر تحديث: <b>${timeAgo(m.updated_at)}</b>`;
}

// ===== جدول المخزون المحسّن =====
function renderStockMatrix(m) {
  const container = document.getElementById('stockMatrix');
  if (!container) return;
  const colors = m.colors || [];
  const sizes = getSizes();
  if (!colors.length || !sizes.length) { container.innerHTML = ''; return; }

  let html = `<h3 class="section-title">📊 المخزون المتاح (اللون × المقاس)</h3>
    <div style="overflow-x:auto;border:1px solid var(--line);border-radius:10px">
    <table style="width:100%;border-collapse:collapse;font-size:11px;min-width:400px">
    <thead><tr style="background:var(--bg)"><th style="padding:8px;border:1px solid var(--line);text-align:right">اللون</th>`;
  sizes.forEach(s => { html += `<th style="padding:8px;border:1px solid var(--line)">${s.name}</th>`; });
  html += `<th style="padding:8px;border:1px solid var(--line)">الإجمالي</th></tr></thead><tbody>`;

  colors.forEach(c => {
    html += `<tr><td style="padding:6px;border:1px solid var(--line);display:flex;align-items:center;gap:6px">`;
    html += c.image ? `<img src="${c.image}" style="width:24px;height:24px;border-radius:5px;object-fit:cover">` : `<div style="width:24px;height:24px;border-radius:5px;background:${c.hex || '#ccc'}"></div>`;
    html += `${esc(c.name)}</td>`;
    let total = 0;
    sizes.forEach(s => {
      const stock = (c.stock || {})[s.name] || { type: 'exact', value: 0 };
      let display = '0', cls = 'out', bg = '#ffebee';
      if (stock.type === 'unlimited') { display = '∞'; cls = 'ok'; bg = '#d1fae5'; }
      else if (stock.type === 'range10') { display = '10+'; cls = 'ok'; bg = '#d1fae5'; total += 10; }
      else if (stock.type === 'range20') { display = '20+'; cls = 'ok'; bg = '#d1fae5'; total += 20; }
      else if (stock.type === 'range50') { display = '50+'; cls = 'ok'; bg = '#d1fae5'; total += 50; }
      else {
        const v = parseInt(stock.value) || 0;
        total += v;
        if (v === 0) { cls = 'out'; bg = '#ffebee'; }
        else if (v <= 2) { cls = 'low'; bg = '#fff3cd'; }
        else { cls = 'ok'; bg = '#d1fae5'; }
        display = v;
      }
      html += `<td style="padding:6px;border:1px solid var(--line);text-align:center;background:${bg};font-weight:700" class="${cls}">${display}</td>`;
    });
    html += `<td style="padding:6px;border:1px solid var(--line);text-align:center;font-weight:800;background:#f0f9ff">${formatStock(total)}</td></tr>`;
  });

  html += `</tbody></table></div>`;
  container.innerHTML = html;
}

window._pickImg = function(x) { curImg = x; renderDetail(); };

window._pickColor = function(x) {
  curColor = x; curSize = null;
  renderSizes();
  document.querySelectorAll('.color-opt').forEach((e, i) => e.classList.toggle('selected', i === x));
};

async function renderSizes() {
  const m = curModel;
  if (!m) return;
  const c = (m.colors || [])[curColor];
  const sizes = getSizes();

  const dSizesTitle = document.getElementById('dSizesTitle');
  if (dSizesTitle) dSizesTitle.textContent = `📐 المقاسات المتاحة${c ? ' — ' + c.name : ''}`;

  const dSizes = document.getElementById('dSizes');
  if (dSizes) {
    dSizes.innerHTML = sizes.map(s => `<div class="size-box" data-sz="${esc(s.name)}" onclick="window._pickSize('${esc(s.name)}')"><div class="s-name">${s.name}</div><div class="s-qty" id="sq-${esc(s.name)}">…</div></div>`).join('');
  }

  if (c) {
    for (const s of sizes) {
      const stock = (c.stock || {})[s.name] || { type: 'exact', value: 0 };
      let display = '0', av = 0;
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
      if (box) { box.classList.toggle('disabled', av === 0); box.classList.toggle('selected', curSize === s.name); }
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
  const m = curModel, c = (m.colors || [])[curColor];
  const fName = document.getElementById('fName'), fPhone = document.getElementById('fPhone'), fNotes = document.getElementById('fNotes');
  const name = fName ? fName.value.trim() : '', phone = fPhone ? fPhone.value.trim() : '', notes = fNotes ? fNotes.value.trim() : '';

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
  else { const v = parseInt(stock.value) || 0; const used = await reservedFor(m.id, c.name, curSize); av = Math.max(0, v - used); }

  if (av <= 0) return toast('هذا المقاس غير متاح حالياً', 'error');
  if (curQty > av && stock.type === 'exact') return toast(`المتاح ${av} قطعة فقط`, 'warn');

  const id = Date.now();
  const finalPrice = m.price_user || m.price;
  const rec = { id, product_id: m.id, product_name: m.name, color_name: c.name, size: curSize, qty: curQty, price: m.price, final_price: finalPrice, price_type: m.price_user ? 'user' : 'base', customer_name: name, customer_phone: phone, notes, status: 'pending', created_at: new Date().toISOString(), updated_at: new Date().toISOString() };

  try {
    const { error } = await window.sb.from('reservations').insert([rec]);
    if (error) throw error;
    lastRes = rec; renderSuccess(); showPage('success');
    const txt = `🔔 *حجز جديد — ${CFG.STORE_NAME}*\n📋 #RES-${id}\n👗 ${m.name}\n🎨 ${c.name}\n📐 ${curSize} · ${curQty}\n💰 ${money(finalPrice * curQty)}\n👤 ${name}\n📱 2${phone}\n${notes ? '💬 ' + notes + '\n' : ''}🕐 ${new Date().toLocaleString('ar-EG')}`;
    openWA(CFG.WA_ADMIN, txt);
  } catch (e) { console.error('❌ Reservation error:', e); toast('فشل الحجز: ' + e.message, 'error'); }
};

function renderSuccess() {
  const r = lastRes; if (!r) return;
  const sc = document.getElementById('succCard');
  if (sc) sc.innerHTML = `<div class="success-row"><div><div class="lbl">رقم الحجز</div><div class="val">#RES-${r.id}</div></div><div>📄</div></div><div class="success-row"><div><div class="lbl">المنتج</div><div class="val">${esc(r.product_name)} — ${esc(r.color_name)}</div></div><div>🏷️</div></div><div class="success-row"><div><div class="lbl">المقاس / الكمية</div><div class="val">${r.size} · ${r.qty}</div></div><div>📐</div></div><div class="success-row"><div><div class="lbl">العميل</div><div class="val">${esc(r.customer_name)}</div></div><div>👤</div></div><div class="success-row"><div><div class="lbl">الهاتف</div><div class="val" dir="ltr">+20${esc(r.customer_phone)}</div></div><div>📱</div></div>${r.notes ? `<div class="success-row"><div><div class="lbl">ملاحظاتك</div><div class="val" style="font-size:11px">${esc(r.notes)}</div></div><div>💬</div></div>` : ''}`;
  const st = document.getElementById('succTotal'); if (st) st.textContent = money((r.final_price || r.price) * r.qty);
}

window.sendSuccWA = function() {
  const r = lastRes; if (!r) return;
  openWA('2' + r.customer_phone, `*${CFG.STORE_NAME}* 🌸\nتم استلام حجزك بنجاح\n\n📋 #RES-${r.id}\n👗 ${r.product_name} — ${r.color_name}\n📐 ${r.size} · ${r.qty}\n💰 ${money((r.final_price || r.price) * r.qty)}\n\nسنرد عليك خلال 24 ساعة 🌸`);
};

window.orderViaWA = function() {
  const m = curModel, c = (m.colors || [])[curColor];
  const fName = document.getElementById('fName'), fPhone = document.getElementById('fPhone'), fNotes = document.getElementById('fNotes');
  openWA(CFG.WA_ADMIN, `*${CFG.STORE_NAME}*\nأرغب في طلب:\n👗 ${m.name}\n🎨 ${c ? c.name : '—'}\n📐 ${curSize || '—'}\n💰 ${money(m.price_user || m.price)}\n👤 ${fName ? fName.value || '—' : '—'}\n📱 ${fPhone ? fPhone.value || '—' : '—'}\n${fNotes && fNotes.value ? '💬 ' + fNotes.value : ''}`);
};

// ===== 📱 إرسال عبر واتساب (صورة + نص) =====
window.sendBookingWA = async function() {
  const m = curModel, c = (m.colors || [])[curColor];
  const fName = document.getElementById('fName'), fPhone = document.getElementById('fPhone'), fNotes = document.getElementById('fNotes');
  const name = fName ? fName.value.trim() : '', phone = fPhone ? fPhone.value.trim() : '', notes = fNotes ? fNotes.value.trim() : '';

  if (!name || !phone) { toast('أدخلي الاسم والهاتف أولاً', 'warn'); return; }
  if (!c || !curSize) { toast('اختاري لوناً ومقاساً', 'warn'); return; }

  toast('📸 جاري التقاط صورة النموذج...', 'info');

  try {
    // التقاط صورة لمنطقة الطباعة
    const area = document.getElementById('printableArea');
    let imageDataUrl = null;
    if (typeof html2canvas !== 'undefined' && area) {
      const canvas = await html2canvas(area, { scale: 2, backgroundColor: '#ffffff', useCORS: true });
      imageDataUrl = canvas.toDataURL('image/png');
    }

    // بناء النص
    const text = `*🛍️ طلب جديد — ${CFG.STORE_NAME}*\n\n` +
      `👗 *الموديل:* ${m.name}\n` +
      `💰 *السعر:* ${money(m.price_user || m.price)}\n` +
      (m.price_telegram ? `📱 *سعر تليجرام:* ${money(m.price_telegram)}\n` : '') +
      `🎨 *اللون:* ${c.name}\n` +
      `📐 *المقاس:* ${curSize}\n` +
      `🔢 *الكمية:* ${curQty}\n` +
      `💵 *الإجمالي:* ${money((m.price_user || m.price) * curQty)}\n\n` +
      `👤 *العميل:* ${name}\n` +
      `📱 *الهاتف:* +20${phone}\n` +
      (notes ? `💬 *ملاحظات:* ${notes}\n` : '') +
      `\n🕐 ${new Date().toLocaleString('ar-EG')}`;

    // إذا كانت الصورة متاحة، اعرضها وافتح واتساب
    if (imageDataUrl) {
      // عرض معاينة الصورة
      const preview = document.createElement('div');
      preview.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,.8);z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px';
      preview.innerHTML = `
        <div style="background:#fff;border-radius:16px;padding:16px;max-width:90%;max-height:90%;overflow:auto">
          <h3 style="color:var(--burg);margin-bottom:10px;text-align:center">📸 معاينة قبل الإرسال</h3>
          <img src="${imageDataUrl}" style="max-width:100%;border-radius:8px;border:1px solid var(--line)">
          <pre style="background:var(--bg);padding:10px;border-radius:8px;font-size:11px;white-space:pre-wrap;margin-top:10px;text-align:right">${esc(text)}</pre>
          <div style="display:flex;gap:8px;margin-top:12px">
            <button id="sendWaBtn" style="flex:1;padding:10px;background:#25d366;color:#fff;border:0;border-radius:8px;font-weight:700;cursor:pointer">📱 إرسال واتساب</button>
            <button id="cancelBtn" style="flex:1;padding:10px;background:#fff;color:var(--red);border:1px solid var(--red);border-radius:8px;cursor:pointer">إلغاء</button>
          </div>
        </div>`;
      document.body.appendChild(preview);

      document.getElementById('sendWaBtn').onclick = function() {
        // تنزيل الصورة أولاً ثم فتح واتساب
        const a = document.createElement('a');
        a.href = imageDataUrl;
        a.download = `booking-${m.name}-${Date.now()}.png`;
        a.click();
        openWA(CFG.WA_ADMIN, text + '\n\n📎 [تم تنزيل صورة النموذج — أرفقيها في المحادثة]');
        preview.remove();
        toast('تم تنزيل الصورة + فتح واتساب ✔');
      };
      document.getElementById('cancelBtn').onclick = function() { preview.remove(); };
    } else {
      openWA(CFG.WA_ADMIN, text);
    }
  } catch (e) {
    console.error('❌ sendBookingWA error:', e);
    toast('فشل التقاط الصورة', 'error');
  }
};

// ===== 🖨️ الطباعة =====
window.printBooking = function() {
  const m = curModel, c = (m.colors || [])[curColor];
  if (!m) return toast('لا يوجد موديل', 'warn');

  const printContent = document.getElementById('printableArea');
  if (!printContent) return;

  // إنشاء نافذة طباعة
  const printWindow = window.open('', '_blank', 'width=800,height=900');
  if (!printWindow) return toast('السماح بالنوافذ المنبثقة مطلوب', 'warn');

  const html = `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8">
    <title>طباعة — ${esc(m.name)}</title>
    <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" rel="stylesheet">
    <style>
      *{box-sizing:border-box;margin:0;padding:0;font-family:'Cairo',sans-serif}
      body{padding:20px;color:#1f2937}
      .print-header{text-align:center;border-bottom:2px solid #7a1f3d;padding-bottom:10px;margin-bottom:16px}
      .print-header h1{color:#7a1f3d;font-size:22px}
      .print-header p{color:#6b7280;font-size:12px}
      .print-img{width:100%;max-width:400px;margin:0 auto 16px;display:block;border-radius:10px}
      .print-title{font-size:18px;font-weight:900;color:#7a1f3d;margin-bottom:6px}
      .print-price{font-size:20px;font-weight:900;color:#15803d;margin-bottom:12px}
      .print-section{margin-bottom:14px}
      .print-section h3{font-size:14px;font-weight:800;color:#7a1f3d;margin-bottom:6px;border-bottom:1px solid #e5e7eb;padding-bottom:4px}
      .print-table{width:100%;border-collapse:collapse;font-size:12px}
      .print-table th,.print-table td{padding:6px;border:1px solid #e5e7eb;text-align:center}
      .print-table th{background:#f9fafb}
      .print-info{background:#f9fafb;padding:10px;border-radius:8px;font-size:12px;line-height:1.8}
      .print-footer{margin-top:20px;text-align:center;font-size:10px;color:#6b7280;border-top:1px solid #e5e7eb;padding-top:10px}
      @media print{body{padding:10px}.no-print{display:none}}
    </style></head><body>
    <div class="print-header"><h1>🌸 ${esc(CFG.STORE_NAME)}</h1><p>تفاصيل الطلب — ${new Date().toLocaleString('ar-EG')}</p></div>
    ${m.main_image ? `<img class="print-img" src="${m.main_image}" onerror="this.style.display='none'">` : ''}
    <div class="print-title">${esc(m.name)}</div>
    <div class="print-price">${money(m.price_user || m.price)}${m.price_telegram ? ` | تليجرام: ${money(m.price_telegram)}` : ''}</div>
    ${m.description ? `<p style="font-size:12px;color:#6b7280;margin-bottom:12px">${esc(m.description)}</p>` : ''}
    <div class="print-section"><h3>🎨 الألوان والمخزون</h3>
    <table class="print-table"><thead><tr><th>اللون</th>${getSizes().map(s => `<th>${s.name}</th>`).join('')}<th>الإجمالي</th></tr></thead><tbody>
    ${(m.colors || []).map(c => {
      let total = 0;
      const cells = getSizes().map(s => {
        const stock = (c.stock || {})[s.name] || { type: 'exact', value: 0 };
        let v = 0;
        if (stock.type === 'unlimited') v = 999;
        else if (stock.type === 'range10') v = 10;
        else if (stock.type === 'range20') v = 20;
        else if (stock.type === 'range50') v = 50;
        else v = parseInt(stock.value) || 0;
        total += v;
        return `<td>${formatStock(v)}</td>`;
      }).join('');
      return `<tr><td>${esc(c.name)}</td>${cells}<td><b>${formatStock(total)}</b></td></tr>`;
    }).join('')}
    </tbody></table></div>
    <div class="print-section"><h3>📝 تفاصيل الطلب</h3>
    <div class="print-info">
      <div><b>اللون المختار:</b> ${c ? esc(c.name) : '—'}</div>
      <div><b>المقاس:</b> ${curSize || '—'}</div>
      <div><b>الكمية:</b> ${curQty}</div>
      <div><b>السعر للوحدة:</b> ${money(m.price_user || m.price)}</div>
      <div><b>الإجمالي:</b> ${money((m.price_user || m.price) * curQty)}</div>
      ${document.getElementById('fName').value ? `<div><b>الاسم:</b> ${esc(document.getElementById('fName').value)}</div>` : ''}
      ${document.getElementById('fPhone').value ? `<div><b>الهاتف:</b> +20${esc(document.getElementById('fPhone').value)}</div>` : ''}
      ${document.getElementById('fNotes').value ? `<div><b>ملاحظات:</b> ${esc(document.getElementById('fNotes').value)}</div>` : ''}
    </div></div>
    <div class="print-footer">© ${new Date().getFullYear()} ${esc(CFG.STORE_NAME)} — تم الطباعة في ${new Date().toLocaleString('ar-EG')}</div>
    <div class="no-print" style="text-align:center;margin-top:16px"><button onclick="window.print()" style="padding:10px 20px;background:#15803d;color:#fff;border:0;border-radius:8px;cursor:pointer;font-weight:700">🖨️ طباعة الآن</button> <button onclick="window.close()" style="padding:10px 20px;background:#fff;color:#7a1f3d;border:1px solid #7a1f3d;border-radius:8px;cursor:pointer;margin-right:8px">إغلاق</button></div>
    </body></html>`;

  printWindow.document.write(html);
  printWindow.document.close();
  setTimeout(() => printWindow.print(), 500);
};

// ===== طلباتي =====
window.loadMyRes = async function() {
  const myPhone = document.getElementById('myPhone');
  const ph = myPhone ? myPhone.value.trim() : '';
  if (!/^01[0-9]{9}$/.test(ph)) return toast('أدخلي رقم صحيح', 'warn');

  try {
    const { data } = await window.sb.from('reservations').select('*').eq('customer_phone', ph).order('created_at', { ascending: false });
    const list = data || [];
    const statusMap = { draft: ['📝 مسودة', 'draft'], pending: ['🕐 قيد الانتظار', 'pending'], client_edit: ['✏️ مطلوب تعديل', 'client_edit'], confirmed: ['✓ مؤكد', 'confirmed'], cancelled: ['✗ ملغى', 'cancelled'] };

    const myResList = document.getElementById('myResList');
    if (myResList) {
      myResList.innerHTML = list.length ? list.map(r => {
        const st = statusMap[r.status] || ['غير معروف', r.status];
        return `<div class="res-card"><div class="res-top"><div><div class="res-id">#RES-${r.id} · ${st[0]}</div><div class="res-product">${esc(r.product_name)} — ${esc(r.color_name)}</div></div></div><div class="res-details"><div><b>المقاس:</b> ${r.size} · <b>الكمية:</b> ${r.qty}</div><div><b>السعر:</b> ${money(r.final_price || r.price)}</div><div><b>التاريخ:</b> ${new Date(r.created_at).toLocaleDateString('ar-EG')}</div></div>${r.notes ? `<div class="reply-box from-client">💬 <b>ملاحظتك:</b> ${esc(r.notes)}</div>` : ''}${r.admin_notes ? `<div class="reply-box from-admin">📩 <b>رد الإدارة:</b> ${esc(r.admin_notes)}</div>` : ''}<div class="res-actions"><button style="background:#25d366;color:#fff" onclick="openWA('${CFG.WA_ADMIN}','مرحباً، بخصوص حجز #RES-${r.id} 🌸')">📱 واتساب</button>${r.status === 'client_edit' ? `<button style="background:var(--burg);color:#fff" onclick="window._editRes(${r.id})">✏️ تعديل</button>` : ''}${r.status === 'pending' || r.status === 'draft' ? `<button style="background:#fff;color:var(--red);border:1px solid var(--red)" onclick="window._cancelRes(${r.id})">✗ إلغاء</button>` : ''}</div></div>`;
      }).join('') : '<div class="empty">لا توجد حجوزات لهذا الرقم</div>';
    }
  } catch (e) { console.error('❌ loadMyRes error:', e); toast('فشل تحميل الطلبات', 'error'); }
};

window._cancelRes = async function(id) {
  if (!confirm('إلغاء الحجز؟')) return;
  try {
    const { error } = await window.sb.from('reservations').update({ status: 'cancelled', updated_at: new Date().toISOString() }).eq('id', id);
    if (error) throw error;
    toast('تم الإلغاء ✔');
    loadMyRes();
  } catch (e) { toast('فشل الإلغاء: ' + e.message, 'error'); }
};

window._editRes = function(id) { toast('انتقلي للتفاصيل وعدّلي الحجز', 'info'); };

const params = new URLSearchParams(location.search);
if (params.get('m')) {
  window.addEventListener('load', () => {
    const i = PRODUCTS.findIndex(x => String(x.id) === params.get('m'));
    if (i >= 0) window._openModel(i);
  });
}

console.log('✅ 12-catalog.js loaded');
