/* ============================================================
   store-app.js — منطق واجهة العميل (كتالوج Miss Egypt)
   ============================================================ */
(function(){
'use strict';

const STORE_WA = WA_ADMIN;
let PRODUCTS=[], curModel=null, curColor=0, curSize=null, curQty=1, curImg=0, lastRes=null;
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>(Math.round(v*100)/100).toLocaleString('en-US')+' '+CURRENCY;

function toast(m,t='success'){const d=document.createElement('div');d.className='toast '+t;d.textContent=m;$('toasts').appendChild(d);setTimeout(()=>d.remove(),3000);}
window.showPage=function(p){document.querySelectorAll('.page').forEach(x=>x.style.display='none');$('pg-'+p).style.display='block';window.scrollTo(0,0);};
window.goAdmin=function(){location.href='admin.html';};
window.openWA=function(phone,text){const p=String(phone||'').replace(/\D/g,'');window.open('https://wa.me/'+(p||STORE_WA)+'?text='+encodeURIComponent(text),'_blank');};

/* الحسابات */
function colorTotal(c){return SIZES.reduce((a,s)=>a+(parseInt((c.stock||{})[s])||0),0);}
async function reservedFor(pid,cn,sz){
  const {data}=await sb.from('reservations').select('qty,status').eq('product_id',pid).eq('color_name',cn).eq('size',sz).neq('status','cancelled');
  return (data||[]).reduce((a,r)=>a+r.qty,0);
}
function modelTotalAvail(m){return (m.colors||[]).reduce((a,c)=>a+colorTotal(c),0);}
function sizeAvailMap(m){const t={};SIZES.forEach(s=>{t[s]=(m.colors||[]).reduce((a,c)=>a+(parseInt((c.stock||{})[s])||0),0);});return t;}
function timeAgo(d){
  const diff=(Date.now()-new Date(d).getTime())/1000;
  if(diff<3600)return 'قبل '+Math.max(1,Math.round(diff/60))+' دقيقة';
  if(diff<86400)return 'قبل '+Math.round(diff/3600)+' ساعة';
  return 'قبل '+Math.round(diff/86400)+' يوم';
}

/* التحميل */
window.loadAll=async function(){
  $('brandName').textContent=STORE_NAME;$('brandTag').textContent=STORE_TAG;
  const {data,error}=await sb.from('products').select('*').eq('active',true).order('updated_at',{ascending:false});
  if(error){toast('خطأ في تحميل البيانات','error');console.error(error);return;}
  PRODUCTS=data||[];buildCats();renderCatalog();
  console.log('✅ Loaded',PRODUCTS.length,'products');
};
let curCat='الكل';
function buildCats(){$('catBar').innerHTML=CATS.map(c=>`<button class="cat-btn ${c===curCat?'active':''}" onclick="window._setCat('${c}')">${c}</button>`).join('');}
window._setCat=function(c){curCat=c;buildCats();renderCatalog();};

/* الكتالوج */
window.renderCatalog=function(){
  const q=($('searchInp').value||'').trim();
  let list=PRODUCTS.filter(m=>(curCat==='الكل'||m.category===curCat)&&(!q||m.name.includes(q)));
  $('catEmpty').style.display=list.length?'none':'block';
  $('prodGrid').innerHTML=list.map((m,i)=>{
    const colors=m.colors||[];
    const thumbs=colors.map(c=>{
      const tot=colorTotal(c);const cls=tot===0?'out':tot<=2?'low':'';
      const img=c.image?`<img class="cthumb" src="${c.image}">`:`<div class="cthumb" style="background:${c.hex||'#ccc'}"></div>`;
      return `<div class="cthumb-wrap" title="${esc(c.name)}">${img}<span class="cthumb-badge ${cls}">${tot}</span></div>`;
    }).join('');
    const av=sizeAvailMap(m);
    const chips=SIZES.filter(s=>av[s]>0||colors.some(c=>(c.stock||{})[s]!==undefined)).map(s=>{
      const v=av[s];const cls=v===0?'out':v<=2?'low':'has';
      return `<span class="size-chip ${cls}">${s}:${v}</span>`;
    }).join('');
    return `<div class="product-card" onclick="window._openModel(${i})">
      <img class="product-img" src="${m.main_image||''}" onerror="this.style.display='none'">
      <div class="product-info">
        <div class="product-name">${esc(m.name)}</div>
        <div class="product-price">${money(m.price)}</div>
        <div class="color-thumbs">${thumbs||'<span style="font-size:10px;color:var(--mut)">بدون ألوان</span>'}</div>
        <div class="sizes-row">${chips}</div>
        <div class="stock-info">🕐 آخر تحديث: ${timeAgo(m.updated_at)}</div>
        <div class="product-actions">
          <button class="btn-book" onclick="event.stopPropagation();window._openModel(${i})">احجز الآن</button>
          <button class="btn-wa" onclick="event.stopPropagation();window._quickWA(${i})">📱 واتساب</button>
        </div>
      </div></div>`;
  }).join('');
};
window._quickWA=function(i){const m=PRODUCTS[i];openWA(STORE_WA,`*${STORE_NAME}*\nأرغب في طلب: ${m.name}\nالسعر: ${money(m.price)}\nالمتاح: ${modelTotalAvail(m)} قطعة\n${(m.colors||[]).map(c=>`• ${c.name}: ${colorTotal(c)}`).join('\n')}`);};

/* التفاصيل */
window._openModel=function(i){curModel=PRODUCTS[i];curColor=0;curSize=null;curQty=1;curImg=0;renderDetail();showPage('detail');};
window.shareModel=function(){const t=curModel?`👗 ${curModel.name} — ${money(curModel.price)}\n${location.href.split('?')[0]}?m=${curModel.id}`:'';
  if(navigator.share)navigator.share({title:STORE_NAME,text:t}).catch(()=>{});else openWA(STORE_WA,t);};
function renderDetail(){
  const m=curModel,colors=m.colors||[];
  const imgs=[m.main_image,...colors.map(c=>c.image)].filter(Boolean);
  $('dImg').innerHTML=`<img src="${imgs[curImg]||m.main_image||''}" style="width:100%;height:100%;object-fit:cover" onerror="this.remove()"><span class="img-counter">${curImg+1}/${imgs.length||1}</span><span class="price-tag">${money(m.price)}</span>`;
  $('dThumbs').innerHTML=imgs.map((s,x)=>`<img class="d-thumb ${x===curImg?'active':''}" src="${s}" onclick="window._pickImg(${x})">`).join('');
  $('dName').textContent=m.name;$('dPrice').textContent=money(m.price);$('dDesc').textContent=m.description||'';
  $('dColors').innerHTML=colors.map((c,x)=>{
    const tot=colorTotal(c);
    return `<div class="color-opt ${x===curColor?'selected':''}" onclick="window._pickColor(${x})">
      ${c.image?`<img src="${c.image}">`:`<div style="width:34px;height:34px;border-radius:8px;background:${c.hex||'#ccc'}"></div>`}
      <div><div class="cname">${esc(c.name)}</div><div class="cstock">${tot} قطعة</div></div></div>`;
  }).join('')||'<span style="font-size:11px;color:var(--mut)">لا ألوان مسجلة</span>';
  renderSizes();
  $('dUpdate').innerHTML=`🕐 آخر تحديث للمخزون: <b>${timeAgo(m.updated_at)}</b> — الأعداد المعروضة متاحة للحجز الآن`;
}
window._pickImg=function(x){curImg=x;renderDetail();};
window._pickColor=function(x){curColor=x;renderSizes();document.querySelectorAll('.color-opt').forEach((e,i)=>e.classList.toggle('selected',i===x));};
async function renderSizes(){
  const m=curModel,c=(m.colors||[])[curColor];
  $('dSizesTitle').textContent=`📐 المقاسات المتاحة${c?' — '+c.name:''}`;
  $('dSizes').innerHTML=SIZES.map(s=>`<div class="size-box ${curSize===s?'selected':''}" data-sz="${s}" onclick="window._pickSize('${s}')"><div class="s-name">${s}</div><div class="s-qty" id="sq-${s}">…</div></div>`).join('');
  if(c){for(const s of SIZES){const used=await reservedFor(m.id,c.name,s);const av=Math.max(0,(parseInt(c.stock[s])||0)-used);
    const el=$('sq-'+s);if(el)el.textContent='('+av+')';
    const box=document.querySelector(`.size-box[data-sz="${s}"]`);if(box){box.classList.toggle('disabled',av===0);box.classList.toggle('selected',curSize===s);}}}
}
window._pickSize=function(s){curSize=s;document.querySelectorAll('.size-box').forEach(b=>b.classList.toggle('selected',b.dataset.sz===s));};
window.chgQty=function(d){curQty=Math.max(1,curQty+d);$('dQty').textContent=curQty;};

/* الحجز */
window.submitReservation=async function(){
  const m=curModel,c=(m.colors||[])[curColor];
  const name=$('fName').value.trim(),phone=$('fPhone').value.trim(),notes=$('fNotes').value.trim();
  if(!name)return toast('أدخلي الاسم','warn');
  if(!/^01[0-9]{9}$/.test(phone))return toast('رقم غير صحيح (01xxxxxxxxx)','warn');
  if(!c)return toast('اختاري لوناً','warn');
  if(!curSize)return toast('اختاري مقاساً','warn');
  const used=await reservedFor(m.id,c.name,curSize);
  const av=Math.max(0,(parseInt(c.stock[curSize])||0)-used);
  if(av<=0)return toast('هذا المقاس غير متاح حالياً','error');
  if(curQty>av)return toast(`المتاح ${av} قطعة فقط`,'warn');
  const id=Date.now();
  const rec={id,product_id:m.id,product_name:m.name,color_name:c.name,size:curSize,qty:curQty,price:m.price*curQty,customer_name:name,customer_phone:phone,notes,status:'pending'};
  const {error}=await sb.from('reservations').insert([rec]);
  if(error)return toast('فشل الحجز: '+error.message,'error');
  lastRes=rec;renderSuccess();showPage('success');
  const txt=`🔔 *حجز جديد — ${STORE_NAME}*\n📋 رقم الحجز: #RES-${id}\n👗 الموديل: ${m.name}\n🎨 اللون: ${c.name}\n📐 المقاس: ${curSize} · الكمية: ${curQty}\n💰 الإجمالي: ${money(m.price*curQty)}\n👤 العميل: ${name}\n📱 الهاتف: 2${phone}\n${notes?'💬 ملاحظات: '+notes:''}\n🕐 ${new Date().toLocaleString('ar-EG')}`;
  openWA(STORE_WA,txt);
};
function renderSuccess(){
  const r=lastRes;
  $('succCard').innerHTML=`
   <div class="success-row"><div><div class="lbl">رقم الحجز</div><div class="val">#RES-${r.id}</div></div><div>📄</div></div>
   <div class="success-row"><div><div class="lbl">المنتج</div><div class="val">${esc(r.product_name)} — ${esc(r.color_name)}</div></div><div>🏷️</div></div>
   <div class="success-row"><div><div class="lbl">المقاس / الكمية</div><div class="val">${r.size} · ${r.qty}</div></div><div>📐</div></div>
   <div class="success-row"><div><div class="lbl">العميل</div><div class="val">${esc(r.customer_name)}</div></div><div>👤</div></div>
   <div class="success-row"><div><div class="lbl">الهاتف</div><div class="val" dir="ltr">+20${esc(r.customer_phone)}</div></div><div>📱</div></div>
   ${r.notes?`<div class="success-row"><div><div class="lbl">ملاحظاتك</div><div class="val" style="font-size:11px">${esc(r.notes)}</div></div><div>💬</div></div>`:''}`;
  $('succTotal').textContent=money(r.price);
}
window.sendSuccWA=function(){const r=lastRes;if(!r)return;
  openWA('2'+r.customer_phone,`*${STORE_NAME}* 🌸\nتم استلام حجزك بنجاح\n\n📋 رقم الحجز: #RES-${r.id}\n👗 ${r.product_name} — ${r.color_name}\n📐 المقاس: ${r.size} · الكمية: ${r.qty}\n💰 الإجمالي: ${money(r.price)}\n\nسنرد عليك خلال 24 ساعة للتأكيد 🌸`);};
window.orderViaWA=function(){const m=curModel,c=(m.colors||[])[curColor];
  openWA(STORE_WA,`*${STORE_NAME}*\nأرغب في طلب:\n👗 ${m.name}\n🎨 اللون: ${c?c.name:'—'}\n📐 المقاس: ${curSize||'—'}\n💰 السعر: ${money(m.price)}\n👤 الاسم: ${$('fName').value||'—'}\n📱 الهاتف: ${$('fPhone').value||'—'}\n${$('fNotes').value?'💬 '+$('fNotes').value:''}`);};

/* حجوزاتي */
window.loadMyRes=async function(){
  const ph=$('myPhone').value.trim();
  if(!/^01[0-9]{9}$/.test(ph))return toast('أدخلي رقم صحيح','warn');
  const {data}=await sb.from('reservations').select('*').eq('customer_phone',ph).order('created_at',{ascending:false});
  const list=data||[];
  $('myResList').innerHTML=list.length?list.map(r=>{
    const st={pending:['🕐 قيد الانتظار','pending'],confirmed:['✓ مؤكد','confirmed'],cancelled:['✗ ملغى','cancelled']}[r.status];
    return `<div class="res-card">
      <div class="res-top"><div><div class="res-id">#RES-${r.id}</div><div class="res-product">${esc(r.product_name)} — ${esc(r.color_name)}</div></div>
      <span class="status-badge ${st[1]}">${st[0]}</span></div>
      <div class="res-details"><div><b>المقاس:</b> ${r.size} · <b>الكمية:</b> ${r.qty}</div><div><b>السعر:</b> ${money(r.price)}</div><div><b>التاريخ:</b> ${new Date(r.created_at).toLocaleDateString('ar-EG')}</div></div>
      ${r.notes?`<div class="reply-box from-client">💬 <b>ملاحظتك:</b> ${esc(r.notes)}</div>`:''}
      ${r.admin_reply?`<div class="reply-box from-admin">📩 <b>رد المتجر:</b> ${esc(r.admin_reply)}</div>`:''}
      <div class="res-actions">
        <button style="background:#25d366;color:#fff" onclick="openWA('${STORE_WA}','مرحباً، بخصوص حجز #RES-${r.id} 🌸')">📱 واتساب</button>
        ${r.status==='pending'?`<button style="background:#fff;color:var(--red);border:1px solid var(--red)" onclick="window._cancelRes(${r.id})">✗ إلغاء</button>`:''}
      </div></div>`;
  }).join(''):'<div class="empty">لا توجد حجوزات لهذا الرقم</div>';
};
window._cancelRes=async function(id){
  if(!confirm('إلغاء الحجز؟'))return;
  const {error}=await sb.from('reservations').update({status:'cancelled'}).eq('id',id);
  if(error)return toast('فشل الإلغاء','error');
  toast('تم الإلغاء ✔');loadMyRes();
};

/* رابط مباشر ?m=id */
const params=new URLSearchParams(location.search);
if(params.get('m')){
  window.addEventListener('load',()=>{
    const i=PRODUCTS.findIndex(x=>String(x.id)===params.get('m'));
    if(i>=0)window._openModel(i);
  });
}

console.log('✅ store-app.js loaded');
})();
