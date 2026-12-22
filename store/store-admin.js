/* ============================================================
   store-admin.js — منطق لوحة الأدمن (كتالوج Miss Egypt)
   ============================================================ */
(function(){
'use strict';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>(Math.round(v*100)/100).toLocaleString('en-US')+' '+CURRENCY;

function toast(m,t='success'){const d=document.createElement('div');d.className='toast '+t;d.textContent=m;$('toasts').appendChild(d);setTimeout(()=>d.remove(),3000);}
window.openWA=function(phone,text){const p=String(phone||'').replace(/\D/g,'');window.open('https://wa.me/'+(p||WA_ADMIN)+'?text='+encodeURIComponent(text),'_blank');};

let PRODUCTS=[],RES=[],resFilter='all',editingId=null;

/* الدخول */
window.admLogin=function(){if($('admPass').value===ADMIN_PASS){sessionStorage.setItem('me_store_adm','1');enterAdmin();}else toast('كلمة مرور خاطئة','error');};
window.admLogout=function(){sessionStorage.removeItem('me_store_adm');location.reload();};
function enterAdmin(){$('pg-login').style.display='none';$('pg-admin').style.display='block';$('admDate').textContent=new Date().toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long'});loadData();}

async function loadData(){
  const [p,r]=await Promise.all([sb.from('products').select('*').order('updated_at',{ascending:false}),sb.from('reservations').select('*').order('created_at',{ascending:false})]);
  PRODUCTS=p.data||[];RES=r.data||[];renderRes();renderMsgs();renderModels();
  console.log('✅ Admin loaded:',PRODUCTS.length,'products,',RES.length,'reservations');
}
window.setTab=function(t){document.querySelectorAll('.admin-tab').forEach(x=>x.classList.toggle('active',x.dataset.tab===t));['res','entry','msg'].forEach(x=>{$('tab-'+x).style.display=x===t?'block':'none';});};

/* الحجوزات */
function reservedQty(pid,cn,sz){return RES.filter(r=>r.product_id===pid&&r.color_name===cn&&r.size===sz&&r.status!=='cancelled').reduce((a,r)=>a+r.qty,0);}
window.setResFilter=function(f){resFilter=f;document.querySelectorAll('.filter-chip').forEach(x=>x.classList.toggle('active',x.dataset.f===f));renderRes();};
function renderRes(){
  const list=RES.filter(r=>resFilter==='all'||r.status===resFilter);
  $('stNew').textContent=RES.filter(r=>r.status==='pending').length;
  $('stOk').textContent=RES.filter(r=>r.status==='confirmed').length;
  $('stNo').textContent=RES.filter(r=>r.status==='cancelled').length;
  $('badgeNew').textContent=RES.filter(r=>r.status==='pending').length||'';
  $('resList').innerHTML=list.length?list.map(r=>{
    const st={pending:['قيد الانتظار','pending'],confirmed:['مؤكد ✓','confirmed'],cancelled:['ملغى ✗','cancelled']}[r.status];
    return `<div class="booking-card">
      <div class="booking-top"><div><div class="booking-name">${esc(r.customer_name)}</div><div class="booking-phone">📞 +20${esc(r.customer_phone)}</div></div>
      <span class="status-badge ${st[1]}">${st[0]}</span></div>
      <div class="booking-details"><div><b>المنتج:</b> ${esc(r.product_name)} — <b>${esc(r.color_name)}</b></div>
      <div><b>المقاس:</b> ${r.size} · <b>الكمية:</b> ${r.qty} · <b>السعر:</b> ${money(r.price)}</div>
      <div><b>التاريخ:</b> ${new Date(r.created_at).toLocaleString('ar-EG')}</div></div>
      ${r.notes?`<div class="booking-msg">💬 <b>رسالة العميل:</b> ${esc(r.notes)}</div>`:''}
      ${r.admin_reply?`<div class="booking-msg" style="background:#fdf2f5;border-right-color:var(--burg)">📩 <b>ردك:</b> ${esc(r.admin_reply)}</div>`:''}
      <textarea class="reply-input" id="rp-${r.id}" placeholder="اكتبي ردك للعميل...">${esc(r.admin_reply||'')}</textarea>
      <div class="booking-actions">
        <button style="background:#25d366" onclick="openWA('2${r.customer_phone}','مرحباً ${esc(r.customer_name)} 🌸\\nبخصوص حجز #RES-${r.id} — ${esc(r.product_name)}')">📱 واتساب</button>
        <button style="background:var(--grn)" onclick="window._saveReply(${r.id})">✓ حفظ الرد</button>
        ${r.status!=='confirmed'?`<button style="background:var(--burg)" onclick="window._setStatus(${r.id},'confirmed')">تأكيد</button>`:''}
        ${r.status!=='cancelled'?`<button style="background:var(--red)" onclick="window._setStatus(${r.id},'cancelled')">إلغاء</button>`:''}
      </div></div>`;
  }).join(''):'<div class="empty">لا توجد حجوزات</div>';
}
window._setStatus=async function(id,s){
  const {error}=await sb.from('reservations').update({status:s}).eq('id',id);
  if(error)return toast('فشل','error');
  const r=RES.find(x=>x.id===id);if(r)r.status=s;
  if(s==='confirmed'&&r)openWA('2'+r.customer_phone,`*${STORE_NAME}* 🌸\n✅ تم تأكيد حجزك #RES-${r.id}\n👗 ${r.product_name} — ${r.color_name}\n📐 المقاس: ${r.size} · الكمية: ${r.qty}\n💰 الإجمالي: ${money(r.price)}\n\nشكراً لتعاملكم معنا 🌸`);
  if(s==='cancelled'&&r)openWA('2'+r.customer_phone,`*${STORE_NAME}*\nتم إلغاء حجزك #RES-${r.id}، وتمت إرجاع الكمية للمخزون 🌸`);
  renderRes();toast('تم التحديث ✔');
};
window._saveReply=async function(id){
  const txt=$('rp-'+id).value.trim();
  const {error}=await sb.from('reservations').update({admin_reply:txt}).eq('id',id);
  if(error)return toast('فشل','error');
  const r=RES.find(x=>x.id===id);if(r)r.admin_reply=txt;
  if(r)openWA('2'+r.customer_phone,`*${STORE_NAME}* 🌸\nرد على حجز #RES-${r.id} (${r.product_name}):\n\n${txt}`);
  renderRes();toast('تم حفظ الرد وإرساله ✔');
};

/* الرسائل */
function renderMsgs(){
  const list=RES.filter(r=>r.notes||r.admin_reply);
  $('msgList').innerHTML=list.length?list.map(r=>`<div class="booking-card">
    <div class="booking-top"><div><div class="booking-name">${esc(r.customer_name)}</div><div class="booking-phone">📞 +20${esc(r.customer_phone)} · #RES-${r.id}</div></div></div>
    ${r.notes?`<div class="booking-msg">💬 <b>من العميل:</b> ${esc(r.notes)}</div>`:''}
    ${r.admin_reply?`<div class="booking-msg" style="background:#fdf2f5;border-right-color:var(--burg)">📩 <b>ردك:</b> ${esc(r.admin_reply)}</div>`:''}
    <textarea class="reply-input" id="mr-${r.id}" placeholder="رد جديد...">${esc(r.admin_reply||'')}</textarea>
    <div class="booking-actions">
      <button style="background:#25d366" onclick="openWA('2${r.customer_phone}','مرحباً ${esc(r.customer_name)} 🌸')">📱 واتساب</button>
      <button style="background:var(--burg)" onclick="window._saveReply(${r.id})">✓ حفظ وإرسال</button>
    </div></div>`).join(''):'<div class="empty">لا رسائل بعد</div>';
}

/* الموديلات */
function renderModels(){
  $('modelList').innerHTML=PRODUCTS.length?PRODUCTS.map(m=>{
    const rows=(m.colors||[]).map(c=>{
      const cells=SIZES.map(s=>{const base=parseInt(c.stock[s])||0;const res=reservedQty(m.id,c.name,s);const av=base-res;
        return `<td class="${av===0?'out':av<=2?'low':'ok'}">${av}<br><small style="color:var(--mut)">(${base})</small></td>`;}).join('');
      return `<tr><td><img class="cimg" src="${c.image||''}" style="background:${c.hex||'#ccc'}">${esc(c.name)}</td>${cells}<td><b>${colorTotal(c)}</b></td></tr>`;
    }).join('');
    return `<div class="model-card">
      <div class="model-head">
        <img src="${m.main_image||''}">
        <div><div class="mname">${esc(m.name)}</div><div class="mprice">${money(m.price)} · ${m.category}</div>
        <div class="mupd">🕐 آخر تحديث: ${new Date(m.updated_at).toLocaleString('ar-EG')}</div></div>
        <div class="mact"><button onclick="window._openModelForm(${m.id})">✏️ تعديل</button>
        <button onclick="window._delModel(${m.id})">🗑️</button></div>
      </div>
      <table class="stock-table"><tr><th>اللون</th>${SIZES.map(s=>`<th>${s}</th>`).join('')}<th>الإجمالي</th></tr>${rows}</table>
    </div>`;
  }).join(''):'<div class="empty">لا موديلات — اضغط "➕ موديل جديد"</div>';
}
function colorTotal(c){return SIZES.reduce((a,s)=>a+(parseInt((c.stock||{})[s])||0),0);}

/* نموذج الموديل */
async function uploadImg(file){
  const path='p_'+Date.now()+'_'+Math.round(Math.random()*9999)+'.jpg';
  const {error}=await sb.storage.from('catalog').upload(path,file,{contentType:file.type,upsert:true});
  if(error)throw error;
  const {data}=sb.storage.from('catalog').getPublicUrl(path);
  return data.publicUrl;
}
window._openModelForm=function(id){
  editingId=id||null;
  const m=id?PRODUCTS.find(x=>x.id===id):null;
  $('mdlTitle').textContent=m?'تعديل: '+m.name:'موديل جديد';
  $('mName').value=m?m.name:'';$('mPrice').value=m?m.price:'';$('mDesc').value=m?(m.description||''):'';
  $('mCat').innerHTML=CATS.filter(c=>c!=='الكل').map(c=>`<option ${m&&m.category===c?'selected':''}>${c}</option>`).join('');
  $('mMainPrev').style.display=m&&m.main_image?'block':'none';
  if(m&&m.main_image)$('mMainPrev').src=m.main_image;
  $('colorRows').innerHTML='';((m&&m.colors)||[{name:'',hex:'#7a1f3d',stock:{}}]).forEach(c=>addColorRow(c));
  $('modelDlg').showModal();
};
window.closeModelDlg=function(){$('modelDlg').close();};
window.addColorRow=function(c){
  c=c||{name:'',hex:'#7a1f3d',stock:{},image:''};
  const row=document.createElement('div');row.className='color-row';
  row.innerHTML=`<div class="color-row-head">
    <input type="color" value="${c.hex||'#7a1f3d'}" class="c-hex">
    <input type="text" placeholder="اسم اللون (عنابي، أسود...)" class="c-name" value="${esc(c.name)}"></div>
    <div class="color-img-row"><img class="c-prev" src="${c.image||''}" style="${c.image?'':'display:none'};background:${c.hex||'#ccc'}">
    <input type="file" accept="image/*" class="c-file" style="font-size:11px"><small style="color:var(--mut)">صورة هذا اللون</small></div>
    <div class="size-inputs">${SIZES.map(s=>`<div class="size-input"><label>${s}</label><input type="number" min="0" class="s-${s}" value="${c.stock[s]||0}"></div>`).join('')}</div>
    <button style="background:var(--red);color:#fff;border:0;border-radius:7px;padding:6px 10px;margin-top:6px;cursor:pointer" onclick="this.closest('.color-row').remove()">🗑️ حذف اللون</button>`;
  row.querySelector('.c-file').onchange=async e=>{const f=e.target.files[0];if(!f)return;
    try{const url=await uploadImg(f);row.dataset.imgUrl=url;const p=row.querySelector('.c-prev');p.src=url;p.style.display='block';toast('تم رفع الصورة ✔');}catch(x){toast('فشل رفع الصورة','error');}};
  if(c.image)row.dataset.imgUrl=c.image;
  $('colorRows').appendChild(row);
};
$('mMainImg').onchange=async e=>{const f=e.target.files[0];if(!f)return;
  try{const url=await uploadImg(f);$('modelDlg').dataset.mainUrl=url;const p=$('mMainPrev');p.src=url;p.style.display='block';toast('تم رفع الصورة ✔');}catch(x){toast('فشل الرفع','error');}};
window.saveModel=async function(){
  const name=$('mName').value.trim(),price=parseFloat($('mPrice').value)||0;
  if(!name)return toast('أدخلي الاسم','warn');
  const colors=[...document.querySelectorAll('.color-row')].map(r=>{
    const stock={};SIZES.forEach(s=>{stock[s]=parseInt(r.querySelector('.s-'+s).value)||0;});
    return {name:r.querySelector('.c-name').value.trim()||'بدون اسم',hex:r.querySelector('.c-hex').value,stock,image:r.dataset.imgUrl||''};
  });
  const rec={id:editingId||Date.now(),name,price,category:$('mCat').value,description:$('mDesc').value.trim(),
    main_image:$('modelDlg').dataset.mainUrl||(editingId?(PRODUCTS.find(x=>x.id===editingId)||{}).main_image||'':''),
    colors,active:true,updated_at:new Date().toISOString()};
  const {error}=await sb.from('products').upsert([rec]);
  if(error)return toast('فشل الحفظ: '+error.message,'error');
  window.closeModelDlg();delete $('modelDlg').dataset.mainUrl;
  toast(editingId?'تم التعديل ✔':'تمت الإضافة ✔');loadData();
};
window._delModel=async function(id){
  if(!confirm('حذف الموديل؟'))return;
  await sb.from('products').update({active:false}).eq('id',id);
  toast('تم الحذف');loadData();
};

console.log('✅ store-admin.js loaded');
})();
