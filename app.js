/* ==== الثوابت والإعدادات العامة ==== */
const KEY='missEgyptV20', OLD=['missEgyptV19','missEgyptV18','missEgyptV17','missEgyptV16'];
const ATT='me_attempts', LOCK='me_lock', SESS='me_session', LOGO_KEY='me_logo', SNAP_KEY='me_snapshots';
const PENDING_KEY='me_pending', AUTO_KEY='me_autosave', MFG_KEY='me_mfg_collapse', MFG_FIELDS_KEY='me_mfg_fields';
const PAGES=['dashboard','manufacturing','fabric','supply','suppliers','sales','shipping','customers','offers','reports','logs','settings'];
const PNAME={dashboard:'📊 لوحة',manufacturing:'🏭 التصنيع',fabric:'🧵 بقايا',supply:'📦 التوريد',suppliers:'🤝 الموردين',sales:'🛒 المبيعات',shipping:'🚚 الشحن',customers:'👥 العملاء',offers:'🏷️ العروض',reports:'📈 التقارير',logs:'🧾 السجل',settings:'⚙️ الإعدادات'};
const FEATURES={
printInvoiceAuto:{label:'طباعة الفاتورة تلقائياً بعد الحفظ',def:true},
supplierStatement:{label:'كشف الحساب للموردين',def:true},
supplierPO:{label:'أمر الشراء للموردين',def:true},
supplierWA:{label:'واتساب الموردين',def:true},
supplierRating:{label:'تقييم الموردين بالنجوم',def:true},
productionOrder:{label:'أمر إنتاج الموديل',def:true},
catalog:{label:'الكتالوج والمشاركة',def:true},
coupons:{label:'كوبونات الخصم',def:true},
customersCRM:{label:'تحليل العملاء',def:true},
fabricLeftovers:{label:'بقايا القماش',def:true},
undoBar:{label:'شريط التراجع بعد الحذف',def:true},
searchBar:{label:'زر البحث الشامل',def:true}
};
const TYPES={workshop:'ورشة',embroidery:'تطريز',overhead:'كلف',fabric:'بائع قماش',customer:'عميل',dye:'صبغة',other:'أخرى'};
const TICON={workshop:'🏭',embroidery:'🪡',overhead:'🧩',fabric:'🧵',customer:'🛍️',dye:'🎨',other:'🏷️'};
const BLK={fab:{label:'القماش',icon:'🧵',types:['fabric','other']},emb:{label:'تطريز',icon:'🪡',types:['embroidery','other']},ovh:{label:'كلف',icon:'🧩',types:['overhead','other']},lab:{label:'مصنعية',icon:'🛠️',types:['workshop','other']},dye:{label:'صبغ',icon:'🎨',types:['dye','other']}};
const CLOUD=window.CLOUD||{url:SUPABASE_URL,key:SUPABASE_KEY};
window.sb=window.sb||window.supabase.createClient(CLOUD.url,CLOUD.key);
const sb=window.sb;
const KS=['fab','emb','ovh','lab','dye'];
const STAGE_MAP={cut:'✂️ قص',sew:'🧵 خياطة',emb:'🪡 تطريز',dye:'🎨 صبغ',fin:'✅ تشطيب'};
const SHIP_STATUS={new:'🆕 جديد',prep:'📦 قيد التجهيز',shipped:'🚚 تم الشحن',delivered:'✅ تم التسليم'};
const MFG_CARDS=['mfgMain','mfgFab','mfgEmb','mfgDye','mfgOvh','mfgLab'];

const HIDEABLE_FIELDS={
mDue:{label:'تاريخ التسليم',icon:'📅'},
mColors:{label:'الألوان',icon:'🎨'},
mMgn:{label:'هامش الربح',icon:'📈'},
mStage:{label:'مرحلة الإنتاج',icon:'🏗️'},
mImg:{label:'صورة الموديل',icon:'📷'},
fP:{label:'سعر المتر',icon:'💵'},
fabS:{label:'بائع القماش',icon:'🏷️'}
};

/* ==== تخزين آمن ==== */
const safeStorage = {
  get: (key, isSession = false) => {
    try { return isSession ? sessionStorage.getItem(key) : localStorage.getItem(key); }
    catch (e) { console.warn('Storage read error:', e); return null; }
  },
  set: (key, value, isSession = false) => {
    try {
      if (isSession) sessionStorage.setItem(key, value);
      else localStorage.setItem(key, value);
      return true;
    } catch (e) { console.warn('Storage write error:', e); return false; }
  },
  remove: (key, isSession = false) => {
    try { if (isSession) sessionStorage.removeItem(key); else localStorage.removeItem(key); }
    catch (e) {}
  },
  clear: (isSession = false) => {
    try { if (isSession) sessionStorage.clear(); else localStorage.clear(); }
    catch (e) {}
  }
};

/* ==== الأدوار والصلاحيات ==== */
const DEFAULT_ROLES=()=>({
admin:{name:'مدير',perms:PAGES.slice(),caps:{}},
editor:{name:'محرر',perms:PAGES.filter(p=>p!=='settings'),caps:{}},
viewer:{name:'مشاهد',perms:['reports','logs'],caps:{}}
});
const CAP_DEFS={
mfgEdit:{label:'إضافة / تعديل / تكرار الموديلات',def:{editor:true,viewer:false}},
del:{label:'الحذف (موديلات، فواتير، توريد، موردين...)',def:{editor:true,viewer:false}},
sale:{label:'تسجيل فواتير البيع',def:{editor:true,viewer:false}},
supply:{label:'تسجيل التوريد',def:{editor:true,viewer:false}},
supEdit:{label:'إدارة الموردين والدفعات',def:{editor:true,viewer:false}},
ship:{label:'إدارة طلبات الشحن',def:{editor:true,viewer:false}},
cust:{label:'إدارة العملاء',def:{editor:true,viewer:false}},
offer:{label:'إدارة العروض والكوبونات',def:{editor:true,viewer:false}},
fabric:{label:'إدارة بقايا القماش',def:{editor:true,viewer:false}},
backup:{label:'النسخ الاحتياطي ومنطقة الخطر',def:{editor:false,viewer:false}}
};
function normalizeRoles(){
const def=DEFAULT_ROLES();
if(!S.roles||typeof S.roles!=='object')S.roles={};
Object.keys(def).forEach(k=>{
const cur=S.roles[k]||{};
const caps={};
Object.keys(CAP_DEFS).forEach(c=>{caps[c]=(cur.caps&&c in cur.caps)?!!cur.caps[c]:!!CAP_DEFS[c].def[k];});
S.roles[k]={
name:cur.name||def[k].name,
perms:(Array.isArray(cur.perms))?cur.perms:def[k].perms,
caps:caps
};
});
}
const cap=k=>{
if(!me)return false;
if(me.role==='admin')return true;
const c=S.roles[me.role]?S.roles[me.role].caps:null;
if(c&&k in c)return !!c[k];
return !!(CAP_DEFS[k]&&CAP_DEFS[k].def[me.role]);
};
const capFor=(role,k)=>{
const c=S.roles[role]?S.roles[role].caps:null;
if(c&&k in c)return !!c[k];
return !!(CAP_DEFS[k]&&CAP_DEFS[k].def[role]);
};

const freshState=()=>({
models:[],suppliers:[],rec:[],sales:[],wallet:[],logs:[],fabrics:[],coupons:[],customers:[],shipments:[],archive:[],
users:[{username:'admin',hash:'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92',role:'admin'}],
roles:{
admin:{name:'مدير',perms:[...PAGES],caps:{}},
editor:{name:'محرر',perms:PAGES.filter(p=>p!=='settings'),caps:{}},
viewer:{name:'مشاهد',perms:['reports','logs'],caps:{}}
},
settings:{
storeName:'Miss Egypt',currency:'ج',theme:'auto',font:'Cairo',
maxAttempts:5,lockDuration:30,logo:'',pin:'',idleMin:10,
ui:{pages:{},features:{},pagesCollapsed:{}},
cloudImages:false,autoSave:true
}
});
let S=freshState(),me=null,editId=null,curImg='',chart=null,dashChart=null,logFilter='all',logQ='',formSave=null;
let syncing=false,pendingLocal=false,pushTimer=null,lastUndo=null,idleTimer=null,autoSaveTimer=null;
let pendingQueue=[];
let imgCache=new Map();
let supDraft={};

/* ==== أكورديون الإعدادات ==== */
function toggleSettingsGroup(header){
var group=header.parentElement;
if(group)group.classList.toggle('open');
saveAccordionState();
}
function toggleAllSettings(open){
document.querySelectorAll('#pg-settings .settings-group').forEach(function(g){g.classList.toggle('open',open);});
saveAccordionState();
}
function saveAccordionState(){
try{
var states={};
document.querySelectorAll('#pg-settings .settings-group').forEach(function(g,i){states['sg'+i]=g.classList.contains('open');});
localStorage.setItem('settingsAccordionState',JSON.stringify(states));
}catch(e){}
}
function restoreAccordionStates(){
try{
var states=JSON.parse(localStorage.getItem('settingsAccordionState')||'{}');
document.querySelectorAll('#pg-settings .settings-group').forEach(function(g,i){if(states['sg'+i]!==undefined)g.classList.toggle('open',states['sg'+i]);});
}catch(e){}
}

/* ==== أدوات مساعدة ==== */
const $=id=>document.getElementById(id);
const n=v=>parseFloat(v)||0;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>(Math.round(v*100)/100).toLocaleString('en-US')+' '+S.settings.currency;
const today=()=>new Date().toLocaleDateString('en-CA');
const tbl=(h,rows)=>`<table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
const empty=msg=>`<div class="empty">${msg}</div>`;
const can=p=>{
if(!me)return false;
if(me.role==='admin')return true;
const r=S.roles&&S.roles[me.role];
const perms=(r&&Array.isArray(r.perms))?r.perms:(DEFAULT_ROLES()[me.role]?DEFAULT_ROLES()[me.role].perms:[]);
return perms.includes(p);
};
const byDate=(a,b)=>(b.date>a.date?1:b.date<a.date?-1:0)||(b.id>a.id?1:-1);
const fld=(label,icon,inner)=>`<div class="fld"><label>${label}</label><div class="inp"><i>${icon}</i>${inner}</div></div>`;
const imgTag=(m,cls)=>{const src=resolveImg(m.img);return src?`<img class="${cls}" src="${src}" loading="lazy">`:`<div class="${cls} ph">👗</div>`;};
const sType=s=>s.type||'workshop';
const numSeq=(prefix)=>{const yr=new Date().getFullYear();const all=S.sales.filter(s=>s.no&&s.no.startsWith(prefix+'-'+yr));const max=all.reduce((m,s)=>{const p=parseInt(s.no.split('-')[2])||0;return p>m?p:m},0);return prefix+'-'+yr+'-'+String(max+1).padStart(4,'0');};
const poSeq=()=>{const yr=new Date().getFullYear();const all=S.models.filter(m=>m.po&&m.po.startsWith('PO-'+yr));const max=all.reduce((m,x)=>{const p=parseInt(x.po.split('-')[2])||0;return p>m?p:m},0);return 'PO-'+yr+'-'+String(max+1).padStart(4,'0');};
const shipSeq=()=>{const yr=new Date().getFullYear();const all=S.shipments.filter(x=>x.no&&x.no.startsWith('SH-'+yr));const max=all.reduce((m,x)=>{const p=parseInt(x.no.split('-')[2])||0;return p>m?p:m},0);return 'SH-'+yr+'-'+String(max+1).padStart(4,'0');};

function feat(k){const v=S.settings.ui?.features?.[k];return v===undefined?(FEATURES[k]?.def!==false):!!v;}
function pageHidden(p){return S.settings.ui?.pages?.[p]===false;}
function visiblePages(){
let list=PAGES.filter(p=>can(p)&&!pageHidden(p));
if(!list.length&&me&&me.role!=='admin'){normalizeRoles();list=PAGES.filter(p=>can(p)&&!pageHidden(p));}
return list;
}

function setSyncBadge(st){const el=$('syncState');if(!el)return;const m={synced:['✅ متزامن','synced'],syncing:['⏳ جاري...','syncing'],error:['⚠️ خطأ','error'],offline:['📴 غير متصل','offline'],pending:['📤 معلق...','syncing']};const [t,c]=m[st]||m.offline;el.textContent=t;el.className='sync-badge '+c;}
function toast(msg,type='success'){const d=document.createElement('div');d.className='toast '+type;d.textContent=msg;const t=$('toasts');if(t)t.appendChild(d);setTimeout(()=>d.remove(),3000);}
function showErr(t){const e=$('lgErr');if(e){e.textContent=t;e.classList.remove('hidden');}}
function rawSha256(str){
const utf8=new TextEncoder().encode(str);
const K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
let H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
const l=utf8.length, padLen=((l+1+8+63)&~63);
const msg=new Uint8Array(padLen); msg.set(utf8); msg[l]=0x80;
const dv=new DataView(msg.buffer);
dv.setUint32(padLen-8,Math.floor((l*8)/0x100000000),false);
dv.setUint32(padLen-4,(l*8)>>>0,false);
for(let i=0;i<padLen;i+=64){
const w=new Uint32Array(64);
for(let j=0;j<16;j++)w[j]=dv.getUint32(i+j*4,false);
for(let j=16;j<64;j++){
const s0=(w[j-15]>>>7|w[j-15]<<25)^(w[j-15]>>>18|w[j-15]<<14)^(w[j-15]>>>3);
const s1=(w[j-2]>>>17|w[j-2]<<15)^(w[j-2]>>>19|w[j-2]<<13)^(w[j-2]>>>10);
w[j]=(w[j-16]+s0+w[j-7]+s1)>>>0;
}
let [a,b,c,d,e,f,g,h]=H;
for(let j=0;j<64;j++){
const S1=(e>>>6|e<<26)^(e>>>11|e<<21)^(e>>>25|e<<7);
const ch=(e&f)^(~e&g);
const t1=(h+S1+ch+K[j]+w[j])>>>0;
const S0=(a>>>2|a<<30)^(a>>>13|a<<19)^(a>>>22|a<<10);
const maj=(a&b)^(a&c)^(b&c);
const t2=(S0+maj)>>>0;
h=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;
}
H[0]=(H[0]+a)>>>0;H[1]=(H[1]+b)>>>0;H[2]=(H[2]+c)>>>0;H[3]=(H[3]+d)>>>0;
H[4]=(H[4]+e)>>>0;H[5]=(H[5]+f)>>>0;H[6]=(H[6]+g)>>>0;H[7]=(H[7]+h)>>>0;
}
return H.map(x=>x.toString(16).padStart(8,'0')).join('');
}
async function sha256(t){
try{
if(window.crypto&&crypto.subtle&&crypto.subtle.digest){
const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));
return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
}
}catch(e){}
return rawSha256(t);
}
function addLog(type,action,details=''){S.logs.unshift({id:Date.now()+Math.random(),type,action,details,user:me?me.username:'-',t:new Date().toLocaleString('ar-EG')});S.logs=S.logs.slice(0,300);}
function compress(file,max,cb){const r=new FileReader();r.onload=()=>{const img=new Image();img.onload=()=>{const s=Math.min(1,max/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);cb(c.toDataURL('image/jpeg',.7));};img.src=r.result;};r.readAsDataURL(file);}

/* ==== الطباعة ==== */
function printHTML(title,html){
  const pa=$('printArea');
  if(!pa)return;
  pa.innerHTML=`<h2>${esc(title)}</h2>`+html;
  document.body.classList.add('printing');
  setTimeout(()=>{
    window.print();
    setTimeout(()=>document.body.classList.remove('printing'),150);
  },80);
}
window.addEventListener('beforeprint',()=>document.body.classList.add('printing'));
window.addEventListener('afterprint',()=>document.body.classList.remove('printing'));

/* ==== الصور ==== */
function resolveImg(src){
if(!src)return '';
if(src.startsWith('cloud:'))return src.slice(6);
return src;
}
async function uploadImageCloud(dataUrl,key){
if(!sb)return dataUrl;
try{
const blob=await (await fetch(dataUrl)).blob();
const path=`${key}_${Date.now()}.jpg`;
const {error}=await sb.storage.from('images').upload(path,blob,{contentType:'image/jpeg',upsert:true});
if(error)throw error;
const {data}=sb.storage.from('images').getPublicUrl(path);
return 'cloud:'+data.publicUrl;
}catch(e){console.warn('uploadImageCloud:',e);return dataUrl;}
}

/* ==== تحميل صورة للـ Canvas ==== */
function loadImageForCanvas(src){
  return new Promise((resolve,reject)=>{
    const img=new Image();
    img.crossOrigin='anonymous';
    img.onload=()=>resolve(img);
    img.onerror=(e)=>reject(e);
    img.src=src;
  });
}

/* ==== Card Helpers ==== */
async function cardSetup(w, h) {
  try {
    if (document.fonts?.load) {
      await document.fonts.load('bold 44px Cairo');
      await document.fonts.load('bold 28px Cairo');
      await document.fonts.load('24px Cairo');
      await document.fonts.load('bold 22px Cairo');
    }
  } catch(e){}
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  return { c, ctx };
}

function drawCardHeader(ctx, W, title, subtitle) {
  const grad = ctx.createLinearGradient(0, 0, W, 110);
  grad.addColorStop(0, '#15803d');
  grad.addColorStop(1, '#14532d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, 110);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 40px Cairo, Arial, sans-serif';
  ctx.fillText(title, W/2, 40);
  if (subtitle) {
    ctx.font = 'bold 22px Cairo, Arial, sans-serif';
    ctx.fillText(subtitle, W/2, 82);
  }
}

function drawCardFooter(ctx, W, H, text) {
  ctx.fillStyle = '#7a1f3d';
  ctx.font = 'bold 24px Cairo, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text || 'للتواصل 🌸', W/2, H - 45);
}

async function drawThumb(ctx, imgSrc, x, y, size) {
  if (imgSrc) {
    try {
      const img = await loadImageForCanvas(resolveImg(imgSrc));
      const scale = Math.min(size/img.width, size/img.height);
      const dw = img.width*scale, dh = img.height*scale;
      ctx.drawImage(img, x+(size-dw)/2, y+(size-dh)/2, dw, dh);
      return;
    } catch(e) {}
  }
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = '#9ca3af';
  ctx.font = `${Math.floor(size*0.4)}px Cairo, Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('👗', x+size/2, y+size/2);
}

/* ==== كارت الموديل ==== */
async function generateModelCardImage(model){
  const { c, ctx } = await cardSetup(900, 1250);
  const W = 900;
  drawCardHeader(ctx, W, S.settings.storeName || 'Miss Egypt', 'بطاقة موديل');

  let y = 130;
  const imgBoxW = W - 80, imgBoxH = 520;
  if (model.img) {
    try {
      const img = await loadImageForCanvas(resolveImg(model.img));
      const scale = Math.min(imgBoxW/img.width, imgBoxH/img.height);
      const dw = img.width*scale, dh = img.height*scale;
      ctx.fillStyle = '#f3f4f6';
      ctx.fillRect(40, y-10, imgBoxW, imgBoxH+20);
      ctx.drawImage(img, (W-dw)/2, y, dw, dh);
      y += imgBoxH + 30;
    } catch(e) {}
  }

  ctx.fillStyle = '#7a1f3d';
  ctx.font = 'bold 38px Cairo, Arial';
  ctx.textAlign = 'center';
  ctx.fillText(model.name, W/2, y+35);
  y += 90;

  ctx.strokeStyle = '#e5e7eb';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(80, y); ctx.lineTo(W-80, y); ctx.stroke();
  y += 30;

  const xR = W - 70;
  const sizesTxt = Object.entries(model.sizes||{}).map(([s,q])=>`${s}: ${q}`).join(' · ') || '—';
  const rows = [
    ['السعر', money(model.price)],
    ['المقاسات', sizesTxt],
    ['المتاح', inWh(model) + ' قطعة'],
    ['الألوان', model.colors || '—']
  ];
  for (const [label, val] of rows) {
    ctx.fillStyle = '#6b7280';
    ctx.font = 'bold 24px Cairo, Arial';
    ctx.textAlign = 'right';
    ctx.fillText(label + ':', xR, y+20);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 30px Cairo, Arial';
    ctx.fillText(val, xR, y+60);
    y += 95;
  }

  drawCardFooter(ctx, W, 1250, 'للطلب تواصل معنا 🌸');
  return c.toDataURL('image/png');
}

/* ==== كارت الفاتورة ==== */
async function generateInvoiceCardImage(sale){
  const { c, ctx } = await cardSetup(900, 1400);
  const W = 900;
  drawCardHeader(ctx, W, S.settings.storeName || 'Miss Egypt', 'فاتورة ' + (sale.no || ''));

  let y = 140;
  ctx.fillStyle = '#374151';
  ctx.font = '22px Cairo, Arial';
  ctx.textAlign = 'right';
  ctx.fillText('التاريخ: ' + sale.date, W-70, y+20); y += 45;
  ctx.fillText('العميل: ' + (sale.cust || '—'), W-70, y+20); y += 45;

  ctx.strokeStyle = '#e5e7eb'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(70, y); ctx.lineTo(W-70, y); ctx.stroke();
  y += 25;

  const m = modelOf(sale.mid);
  const rowH = 170;
  ctx.fillStyle = '#f9fafb';
  ctx.fillRect(70, y, W-140, rowH);
  ctx.strokeStyle = '#e5e7eb';
  ctx.strokeRect(70, y, W-140, rowH);

  await drawThumb(ctx, m?.img, W-70-140, y+25, 120);

  ctx.fillStyle = '#7a1f3d';
  ctx.font = 'bold 28px Cairo, Arial';
  ctx.textAlign = 'right';
  ctx.fillText(m?.name || '—', W-240, y+45);
  ctx.fillStyle = '#374151';
  ctx.font = '22px Cairo, Arial';
  ctx.fillText(`المقاس: ${sale.size||'—'}  ·  الكمية: ${sale.qty}`, W-240, y+85);
  ctx.fillText(`السعر: ${money(sale.price)}`, W-240, y+120);
  ctx.fillStyle = '#15803d';
  ctx.font = 'bold 26px Cairo, Arial';
  ctx.fillText(`الإجمالي: ${money(sale.qty*sale.price)}`, W-240, y+158);

  y += rowH + 25;

  const disc = sale.disc || 0;
  const subtotal = sale.qty * sale.price;
  const total = subtotal * (1 - disc/100);

  ctx.strokeStyle = '#7a1f3d'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(70, y); ctx.lineTo(W-70, y); ctx.stroke();
  y += 40;

  ctx.fillStyle = '#374151';
  ctx.font = '22px Cairo, Arial';
  ctx.textAlign = 'right';
  ctx.fillText('المجموع الفرعي:', W-350, y);
  ctx.textAlign = 'left';
  ctx.fillText(money(subtotal), W-70, y);
  y += 40;

  if (disc > 0) {
    ctx.fillStyle = '#dc2626';
    ctx.textAlign = 'right'; ctx.fillText(`الخصم (${disc}%):`, W-350, y);
    ctx.textAlign = 'left'; ctx.fillText('-'+money(subtotal*disc/100), W-70, y);
    y += 40;
  }

  ctx.fillStyle = '#7a1f3d';
  ctx.font = 'bold 34px Cairo, Arial';
  ctx.textAlign = 'right'; ctx.fillText('الإجمالي:', W-350, y+10);
  ctx.textAlign = 'left'; ctx.fillText(money(total), W-70, y+10);

  drawCardFooter(ctx, W, 1400, 'شكراً لتعاملكم معنا 🌸');
  return c.toDataURL('image/png');
}

/* ==== كارت كشف حساب المورد ==== */
async function generateSupplierCardImage(sid){
  const s = supOf(sid);
  if (!s) throw new Error('المورد غير موجود');

  const { c, ctx } = await cardSetup(900, 1600);
  const W = 900;
  drawCardHeader(ctx, W, S.settings.storeName || 'Miss Egypt', 'كشف حساب مورد');

  let y = 140;
  ctx.fillStyle = '#7a1f3d';
  ctx.font = 'bold 32px Cairo, Arial';
  ctx.textAlign = 'right';
  ctx.fillText(s.name, W-70, y+30); y += 50;
  ctx.fillStyle = '#6b7280';
  ctx.font = '20px Cairo, Arial';
  ctx.fillText(`${TYPES[sType(s)]} · ${s.phone || '—'}`, W-70, y+20); y += 60;

  const kpiY = y;
  const kpiW = (W - 180) / 3;
  const kpis = [
    {label:'المستحق', val:money(earned(sid)), color:'#15803d'},
    {label:'المدفوع', val:money(paidTo(sid)), color:'#f59e0b'},
    {label:'المتبقي', val:money(owed(sid)), color:'#dc2626'}
  ];
  kpis.forEach((k, i) => {
    const x = 70 + i*(kpiW+20);
    ctx.fillStyle = '#f9fafb'; ctx.fillRect(x, kpiY, kpiW, 120);
    ctx.strokeStyle = '#e5e7eb'; ctx.strokeRect(x, kpiY, kpiW, 120);
    ctx.fillStyle = '#6b7280';
    ctx.font = '18px Cairo, Arial';
    ctx.textAlign = 'center';
    ctx.fillText(k.label, x+kpiW/2, kpiY+35);
    ctx.fillStyle = k.color;
    ctx.font = 'bold 24px Cairo, Arial';
    ctx.fillText(k.val, x+kpiW/2, kpiY+85);
  });
  y += 155;

  const models = modelsOfSupAny(sid).filter(m => !m.deletedAt);
  ctx.fillStyle = '#7a1f3d';
  ctx.font = 'bold 24px Cairo, Arial';
  ctx.textAlign = 'right';
  ctx.fillText(`📦 الموديلات (${models.length})`, W-70, y); y += 30;

  ctx.strokeStyle = '#e5e7eb';
  ctx.beginPath(); ctx.moveTo(70, y); ctx.lineTo(W-70, y); ctx.stroke();
  y += 20;

  const maxRows = 5;
  const rowH = 100;
  const shown = models.slice(0, maxRows);

  for (let i=0; i<shown.length; i++) {
    const m = shown[i];
    const rowY = y + i*rowH;
    if (i % 2 === 0) {
      ctx.fillStyle = '#f9fafb';
      ctx.fillRect(70, rowY, W-140, rowH-5);
    }
    await drawThumb(ctx, m.img, W-70-75, rowY+12, 70);

    ctx.fillStyle = '#111827';
    ctx.font = 'bold 22px Cairo, Arial';
    ctx.textAlign = 'right';
    const nm = m.name.length > 28 ? m.name.slice(0,26)+'…' : m.name;
    ctx.fillText(nm, W-70-90, rowY+35);

    const total = KS.filter(k => bSid(m,k) === sid).reduce((a,k) => a + blkTot(m,k), 0);
    ctx.fillStyle = '#15803d';
    ctx.font = 'bold 22px Cairo, Arial';
    ctx.fillText(money(total), W-70-90, rowY+68);
  }
  y += shown.length * rowH + 20;

  if (models.length > maxRows) {
    ctx.fillStyle = '#6b7280';
    ctx.font = 'italic 20px Cairo, Arial';
    ctx.textAlign = 'right';
    ctx.fillText(`و ${models.length - maxRows} أخرى...`, W-70, y);
    y += 40;
  }

  const wallets = S.wallet.filter(w => w.sid === sid).sort(byDate).slice(0, 5);
  if (wallets.length) {
    ctx.fillStyle = '#7a1f3d';
    ctx.font = 'bold 24px Cairo, Arial';
    ctx.textAlign = 'right';
    ctx.fillText('💰 الدفعات', W-70, y); y += 25;
    ctx.strokeStyle = '#e5e7eb';
    ctx.beginPath(); ctx.moveTo(70, y); ctx.lineTo(W-70, y); ctx.stroke();
    y += 15;

    for (const w of wallets) {
      ctx.fillStyle = '#374151';
      ctx.font = '20px Cairo, Arial';
      ctx.textAlign = 'right';
      const label = w.type === 'deposit' ? 'دفعة له' : 'استرداد';
      ctx.fillText(`${w.date} — ${label}`, W-70, y+20);
      ctx.textAlign = 'left';
      ctx.fillStyle = w.type === 'deposit' ? '#dc2626' : '#15803d';
      ctx.font = 'bold 20px Cairo, Arial';
      ctx.fillText(money(w.amount), W-70, y+20);
      y += 35;
    }
  }

  drawCardFooter(ctx, W, 1600, 'للتواصل والاستفسار 🌸');
  return c.toDataURL('image/png');
}

/* ==== كارت كشف حساب العميل ==== */
async function generateCustomerCardImage(customerName){
  const c0 = (S.customers||[]).find(x => x.name === customerName);
  const sales = S.sales.filter(s => s.cust === customerName).sort(byDate);
  const total = sales.reduce((a,s) => a + s.qty*s.price*(1-(s.disc||0)/100), 0);

  const { c, ctx } = await cardSetup(900, 1400);
  const W = 900;
  drawCardHeader(ctx, W, S.settings.storeName || 'Miss Egypt', 'كشف حساب عميل');

  let y = 140;
  ctx.fillStyle = '#7a1f3d';
  ctx.font = 'bold 32px Cairo, Arial';
  ctx.textAlign = 'right';
  ctx.fillText(customerName, W-70, y+30); y += 50;
  if (c0?.phone) {
    ctx.fillStyle = '#6b7280';
    ctx.font = '20px Cairo, Arial';
    ctx.fillText('📱 ' + c0.phone, W-70, y+20); y += 45;
  }
  y += 15;

  const kpiY = y;
  const kpiW = (W - 160) / 2;
  const kpis = [
    {label:'عدد الفواتير', val:sales.length, color:'#15803d'},
    {label:'إجمالي التعاملات', val:money(total), color:'#7a1f3d'}
  ];
  kpis.forEach((k, i) => {
    const x = 70 + i*(kpiW+20);
    ctx.fillStyle = '#f9fafb'; ctx.fillRect(x, kpiY, kpiW, 110);
    ctx.strokeStyle = '#e5e7eb'; ctx.strokeRect(x, kpiY, kpiW, 110);
    ctx.fillStyle = '#6b7280';
    ctx.font = '18px Cairo, Arial';
    ctx.textAlign = 'center';
    ctx.fillText(k.label, x+kpiW/2, kpiY+32);
    ctx.fillStyle = k.color;
    ctx.font = 'bold 26px Cairo, Arial';
    ctx.fillText(String(k.val), x+kpiW/2, kpiY+80);
  });
  y += 145;

  ctx.fillStyle = '#7a1f3d';
  ctx.font = 'bold 24px Cairo, Arial';
  ctx.textAlign = 'right';
  ctx.fillText(`📋 الفواتير (${sales.length})`, W-70, y); y += 30;

  ctx.strokeStyle = '#e5e7eb';
  ctx.beginPath(); ctx.moveTo(70, y); ctx.lineTo(W-70, y); ctx.stroke();
  y += 20;

  const maxRows = 5;
  const rowH = 100;
  const shown = sales.slice(0, maxRows);

  for (let i=0; i<shown.length; i++) {
    const s = shown[i];
    const rowY = y + i*rowH;
    if (i % 2 === 0) {
      ctx.fillStyle = '#f9fafb';
      ctx.fillRect(70, rowY, W-140, rowH-5);
    }
    const m = modelOf(s.mid);
    await drawThumb(ctx, m?.img, W-70-75, rowY+12, 70);

    ctx.fillStyle = '#111827';
    ctx.font = 'bold 20px Cairo, Arial';
    ctx.textAlign = 'right';
    ctx.fillText(`${s.no || '—'} — ${m?.name || '—'}`, W-70-90, rowY+35);

    ctx.fillStyle = '#6b7280';
    ctx.font = '18px Cairo, Arial';
    ctx.fillText(`${s.date} · ${s.size || '—'} · ${s.qty}`, W-70-90, rowY+65);

    const tot = s.qty*s.price*(1-(s.disc||0)/100);
    ctx.fillStyle = '#15803d';
    ctx.font = 'bold 20px Cairo, Arial';
    ctx.textAlign = 'left';
    ctx.fillText(money(tot), W-70-90-380, rowY+50);
    ctx.textAlign = 'right';
  }
  y += shown.length * rowH + 20;

  if (sales.length > maxRows) {
    ctx.fillStyle = '#6b7280';
    ctx.font = 'italic 20px Cairo, Arial';
    ctx.textAlign = 'right';
    ctx.fillText(`و ${sales.length - maxRows} أخرى...`, W-70, y);
  }

  drawCardFooter(ctx, W, 1400, 'شكراً لتعاملكم معنا 🌸');
  return c.toDataURL('image/png');
}

/* ==== كارت الكتالوج ==== */
async function generateCatalogCardImage(){
  const { c, ctx } = await cardSetup(1200, 1800);
  const W = 1200;
  drawCardHeader(ctx, W, S.settings.storeName || 'Miss Egypt', 'كتالوج المنتجات');

  const models = S.models.slice(0, 15);
  if (!models.length) {
    ctx.fillStyle = '#6b7280';
    ctx.font = '28px Cairo';
    ctx.textAlign = 'center';
    ctx.fillText('لا توجد موديلات', W/2, 900);
    return c.toDataURL('image/png');
  }

  const cols = 3;
  const margin = 40;
  const gap = 20;
  const cellW = (W - margin*2 - gap*(cols-1)) / cols;
  const cellH = 370;
  let y = 130;

  for (let i=0; i<models.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = margin + col*(cellW+gap);
    const cellY = y + row*(cellH+gap);
    if (cellY + cellH > 1800 - 90) break;

    const m = models[i];
    ctx.fillStyle = '#f9fafb';
    ctx.fillRect(x, cellY, cellW, cellH);
    ctx.strokeStyle = '#e5e7eb';
    ctx.strokeRect(x, cellY, cellW, cellH);

    const boxSize = cellW - 20;
    await drawThumb(ctx, m.img, x+10, cellY+10, boxSize);

    ctx.fillStyle = '#111827';
    ctx.font = 'bold 22px Cairo, Arial';
    ctx.textAlign = 'center';
    const nm = m.name.length > 22 ? m.name.slice(0,20)+'…' : m.name;
    ctx.fillText(nm, x+cellW/2, cellY+boxSize+45);

    ctx.fillStyle = '#15803d';
    ctx.font = 'bold 24px Cairo, Arial';
    ctx.fillText(money(m.price), x+cellW/2, cellY+boxSize+85);
  }

  drawCardFooter(ctx, W, 1800, 'للطلب تواصل معنا 🌸');
  return c.toDataURL('image/png');
}

/* ==== كارت الشحن ==== */
async function generateShippingCardImage(ship){
  const { c, ctx } = await cardSetup(900, 1200);
  const W = 900;
  drawCardHeader(ctx, W, S.settings.storeName || 'Miss Egypt', 'طلب شحن ' + (ship.no || ''));

  let y = 150;
  const rows = [
    ['👤 العميل', ship.cust || '—'],
    ['📱 الهاتف', ship.phone || '—'],
    ['📍 العنوان', ship.addr || '—'],
    ['🚚 شركة الشحن', ship.carrier || '—'],
    ['🔢 رقم التتبع', ship.track || '—'],
    ['💵 تكلفة الشحن', money(ship.cost || 0)],
    ['📦 الحالة', SHIP_STATUS[ship.status] || ship.status]
  ];

  for (const [label, val] of rows) {
    ctx.fillStyle = '#6b7280';
    ctx.font = 'bold 22px Cairo, Arial';
    ctx.textAlign = 'right';
    ctx.fillText(label + ':', W-70, y+20);

    ctx.fillStyle = '#111827';
    ctx.font = 'bold 26px Cairo, Arial';
    ctx.fillText(String(val), W-70, y+60);
    y += 115;

    ctx.strokeStyle = '#f3f4f6';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(70, y-25);
    ctx.lineTo(W-70, y-25);
    ctx.stroke();
  }

  drawCardFooter(ctx, W, 1200, 'للاستفسار تواصل معنا 🌸');
  return c.toDataURL('image/png');
}

/* ==== واتساب المركزي ==== */
let waState = { phone:'', text:'', image:null, cardType:null, cardData:null, card:null };

function openWaDialog(opts){
  opts = opts || {};
  waState = {
    phone: ((opts.phone||'')+'').replace(/\D/g,''),
    text: opts.text || '',
    image: opts.image ? resolveImg(opts.image) : null,
    cardType: opts.cardType || null,
    cardData: opts.cardData || null,
    card: null
  };

  const ph = $('waPhone'); if (ph) ph.value = waState.phone;
  const tx = $('waText'); if (tx) tx.value = waState.text;
  const im = $('waImg'); if (im) im.value = '';
  const pr = $('waImgPrev');
  if (pr) {
    if (waState.image) { pr.src = waState.image; pr.style.display = 'block'; }
    else { pr.src = ''; pr.style.display = 'none'; }
  }

  const section = $('waCardSection');
  const cp = $('waCardPrev');
  const cb = $('waCardBtn');
  if (section) section.style.display = waState.cardType ? '' : 'none';
  if (cp) { cp.style.display = 'none'; cp.src = ''; }
  if (cb) { cb.textContent = '🔄 إعادة توليد الكارت'; cb.disabled = false; }

  /* إضافة checkbox لاستخدام الكارت */
  if (section && waState.cardType && !section.querySelector('#waCardUse')) {
    const lbl = document.createElement('label');
    lbl.style.cssText = 'display:flex;align-items:center;gap:6px;margin-top:10px;cursor:pointer;font-size:13px;font-weight:500;';
    lbl.innerHTML = '<input type="checkbox" id="waCardUse" checked style="width:16px;height:16px;cursor:pointer;accent-color:var(--b);"><span>📎 إرسال الكارت مع النص</span>';
    section.appendChild(lbl);
  }
  const cbUse = $('waCardUse');
  if (cbUse) cbUse.checked = true;

  const dlg = $('waDlg'); if (dlg) dlg.showModal();

  if (waState.cardType) {
    setTimeout(() => generateWaCard(), 80);
  }
}

function closeWa(){
  const dlg = $('waDlg'); if (dlg) dlg.close();
  waState = { phone:'', text:'', image:null, cardType:null, cardData:null, card:null };
}

function waSend(opts){ openWaDialog(opts); }

async function generateWaCard(){
  if (!waState.cardType) return;
  const btn = $('waCardBtn');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ جارٍ التوليد...'; }
  try {
    let dataUrl;
    switch (waState.cardType) {
      case 'model': dataUrl = await generateModelCardImage(waState.cardData); break;
      case 'invoice': dataUrl = await generateInvoiceCardImage(waState.cardData); break;
      case 'supplier': dataUrl = await generateSupplierCardImage(waState.cardData); break;
      case 'customer': dataUrl = await generateCustomerCardImage(waState.cardData); break;
      case 'catalog': dataUrl = await generateCatalogCardImage(); break;
      case 'shipping': dataUrl = await generateShippingCardImage(waState.cardData); break;
      default: throw new Error('نوع كارت غير معروف');
    }
    waState.card = dataUrl;
    const cp = $('waCardPrev');
    if (cp) { cp.src = dataUrl; cp.style.display = 'block'; }
    if (btn) btn.textContent = '✅ تم التوليد';
    toast('تم توليد الكارت ✔', 'success');
  } catch(e) {
    console.error(e);
    toast('فشل توليد الكارت: '+e.message, 'error');
    if (btn) { btn.disabled = false; btn.textContent = '🔄 إعادة توليد الكارت'; }
  }
}

async function sendWaNow(){
  const ph = $('waPhone'), tx = $('waText');
  const phone = ((ph?ph.value:'')||'').replace(/\D/g,'');
  const text = (tx?tx.value:'') || '';
  const cardCheck = $('waCardUse');
  const useCard = cardCheck ? cardCheck.checked : true;
  const img = useCard && waState.card ? waState.card : waState.image;

  if (!text && !img) {
    return toast('أدخل نصاً أو صورة','warn');
  }

  if (img && navigator.canShare && typeof File === 'function') {
    try {
      const resp = await fetch(img);
      const blob = await resp.blob();
      const fileName = waState.card ? `${waState.cardType}-card.png` : 'image.jpg';
      const file = new File([blob], fileName, { type: blob.type || 'image/png' });
      let shareText = text;
      if (phone && shareText.indexOf(phone) === -1) {
        shareText = shareText ? shareText + '\n\n📱 ' + phone : phone;
      }
      const shareData = { files: [file], text: shareText };
      if (navigator.canShare(shareData)) {
        await navigator.share(shareData);
        closeWa();
        toast('تم الإرسال ✔');
        return;
      }
    } catch(e) {
      if (e && e.name === 'AbortError') return;
      console.warn('Web Share فشل:', e);
    }
  }

  let finalText = text;
  if (img && S.settings.cloudImages && sb) {
    try {
      const uploaded = await uploadImageCloud(img, waState.card ? waState.cardType+'-card' : 'wa');
      if (typeof uploaded === 'string' && uploaded.startsWith('cloud:')) {
        const url = uploaded.slice(6);
        finalText = (finalText ? finalText + '\n\n' : '') + '🖼️ الصورة: ' + url;
      }
    } catch(e) { console.warn('uploadImageCloud فشل:', e); }
  }

  const encoded = encodeURIComponent(finalText);
  const url = phone ? `https://wa.me/${phone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
  window.open(url, '_blank');
  closeWa();
  toast('تم فتح واتساب 📱');
}

/* ==== الحسابات والمنطق التجاري ==== */
const modelOf=id=>S.models.find(m=>m.id===id);
const archiveOf=id=>(S.archive||[]).find(m=>m.id===id);
const modelAny=id=>modelOf(id)||archiveOf(id);
const supOf=id=>S.suppliers.find(s=>s.id===id);
const mName=id=>modelAny(id)?.name||'—';
const sName=id=>supOf(id)?.name||'—';
const mSizes=m=>m.sizes||{};
const totalSizes=m=>Object.values(mSizes(m)).reduce((a,v)=>a+(parseInt(v)||0),0);
const modelTotal=m=>m.sizes?totalSizes(m):(parseInt(m.pcs)||0);
const recsOf=mid=>S.rec.filter(r=>r.mid===mid).reduce((a,r)=>a+(r.qty||0),0);
const delivered=m=>m.sid?recsOf(m.id):modelTotal(m);
const atSup=m=>m.sid?Math.max(0,modelTotal(m)-recsOf(m.id)):0;
const sold=m=>S.sales.filter(s=>s.mid===m.id).reduce((a,s)=>a+s.qty,0);
const inWh=m=>delivered(m)-sold(m);
const sizeStock=(m,size)=>{
if(m.sid){
const total=modelTotal(m);
const szQty=mSizes(m)[size]||0;
const deliveredAll=recsOf(m.id);
const deliveredSize=total?Math.round(deliveredAll*(szQty/total)):0;
const soldSize=S.sales.filter(s=>s.mid===m.id&&(s.size||'')===size).reduce((a,s)=>a+s.qty,0);
return Math.max(0,deliveredSize-soldSize);
}
const szQty=mSizes(m)[size]||0;
const soldSize=S.sales.filter(s=>s.mid===m.id&&(s.size||'')===size).reduce((a,s)=>a+s.qty,0);
return Math.max(0,szQty-soldSize);
};
const blkTot=(m,k)=>{if(k==='fab')return (m.fabM||0)*(m.fabP||0);const c=m.co?.[k];if(!c)return 0;return c.b==='piece'?c.v*(m.pcs||1):c.v;};
const fabPiece=m=>{const pcs=Math.max(1,m.pcs||1);return ((m.fabM||0)*(m.fabP||0))/pcs;};
const bSid=(m,k)=>k==='fab'?(m.fsid||0):(m.co?.[k]?.sid??(k==='lab'?(m.sid||0):0));
const allModels=()=>[...S.models,...(S.archive||[])];
const earned=sid=>sid?allModels().reduce((a,m)=>a+KS.filter(k=>bSid(m,k)===sid).reduce((b,k)=>b+blkTot(m,k),0),0):0;
const paidTo=sid=>S.wallet.filter(w=>w.sid===sid).reduce((a,w)=>a+(w.type==='deposit'?w.amount:-w.amount),0);
const owed=sid=>earned(sid)-paidTo(sid);
const modelsOfSup=sid=>S.models.filter(m=>KS.some(k=>bSid(m,k)===sid));
const modelsOfSupAny=sid=>allModels().filter(m=>KS.some(k=>bSid(m,k)===sid));
/* ==== إحصائيات توريد المورد ==== */
function supplierSupplyStats(sid){
const wsModels=S.models.filter(m=>m.sid===sid);
let supplied=0,remaining=0,total=0;
wsModels.forEach(m=>{
const t=modelTotal(m);
const d=Math.min(t,recsOf(m.id));
total+=t;
supplied+=d;
remaining+=Math.max(0,t-d);
});
return {total,supplied,remaining,wsCount:wsModels.length};
}
/* ==== التحقق والترحيل ==== */
function validate(){
for(const r of S.rec){if(!(r.qty>0))return 'كمية التوريد لازم أكبر من صفر';const m=modelOf(r.mid);if(!m)return 'موديل غير موجود';if(!m.sid)return 'الموديل ورشتك';}
for(const s of S.sales)if(!(s.qty>0))return 'كمية البيع لازم أكبر من صفر';
for(const m of S.models){const d=delivered(m);if(m.sid&&d>modelTotal(m))return 'توريد أكبر من المصنّع';if(sold(m)>d)return 'مبيع أكبر من المتاح';}
return null;
}
function migrate(d){
const f=freshState();
const logo=(d.settings&&d.settings.logo)||localStorage.getItem(LOGO_KEY)||'';
const ui=(d.settings&&d.settings.ui)||{pages:{},features:{}};
return {...f,...d,
suppliers:(d.suppliers||[]).map(s=>({...s,type:s.type||'workshop',rating:s.rating||0,quality:s.quality||''})),
models:(d.models||[]).map(m=>{
let sizes=m.sizes;
if(!sizes){
if(m.sizesList&&Array.isArray(m.sizesList)){sizes={};m.sizesList.forEach(s=>sizes[s]=Math.round((m.pcs||0)/m.sizesList.length));}
else if(m.pcs&&m.pcs>0){sizes={'ONE':parseInt(m.pcs)};}
else sizes={};
}
return {...m,sid:m.sid||0,fsid:m.fsid||0,date:m.date||today(),co:m.co||{},stage:m.stage||'cut',due:m.due||today(),po:m.po||'',sizes};
}),
rec:(d.rec||[]).map(r=>({id:r.id,mid:r.mid,qty:r.qty,date:r.date||today(),sizes:r.sizes||{}})),
sales:(d.sales||[]).filter(s=>!s.sid).map(s=>({id:s.id||Date.now()+Math.random(),mid:s.mid,qty:s.qty,price:s.price,cust:s.cust||'',date:s.date||today(),disc:s.disc||0,no:s.no||numSeq('INV'),size:s.size||''})),
shipments:d.shipments||[],
archive:d.archive||[],
wallet:d.wallet||[],fabrics:d.fabrics||[],coupons:d.coupons||[],customers:d.customers||[],
logs:(d.logs||[]).slice(0,300),
users:(()=>{const u=(d.users&&d.users.length)?d.users:f.users;u.forEach(x=>{if(x&&x.username==='admin'&&!x.hash)x.hash='8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92';});return u;})(),
settings:{...f.settings,...(d.settings||{}),logo,ui:{pages:{...ui.pages},features:{...ui.features}}},
roles:{...f.roles,...(d.roles||{})}
};
}
function loadLocal(){
let d=null;
for(const k of [KEY,...OLD]){try{const v=JSON.parse(localStorage.getItem(k));if(v){d=v;break;}}catch(e){}}
if(d)S=migrate(d);
const lg=localStorage.getItem(LOGO_KEY);if(lg&&!S.settings.logo)S.settings.logo=lg;
try{pendingQueue=JSON.parse(localStorage.getItem(PENDING_KEY)||'[]');}catch(e){pendingQueue=[];}
}
function saveLocal(){
try{
localStorage.setItem(KEY,JSON.stringify(S));
if(S.settings.logo)localStorage.setItem(LOGO_KEY,S.settings.logo);else localStorage.removeItem(LOGO_KEY);
}catch(e){
console.error(e);
if(e.name==='QuotaExceededError'){toast('مساحة التخزين ممتلئة! فعّل رفع الصور للسحابة من الإعدادات','error');}
else toast('فشل الحفظ المحلي','error');
}
}
function savePending(){try{localStorage.setItem(PENDING_KEY,JSON.stringify(pendingQueue.slice(-50)));}catch(e){}}
function addPending(type,payload){pendingQueue.push({id:Date.now()+Math.random(),type,payload,t:Date.now()});savePending();updateOfflineBanner();}
function updateOfflineBanner(){
const b=$('offlineBanner');if(!b)return;
const isOff=!navigator.onLine||pendingQueue.length>0;
b.classList.toggle('on',isOff);
if(pendingQueue.length>0&&navigator.onLine){b.textContent=`📤 ${pendingQueue.length} تعديل محلي معلق — جارٍ الرفع...`;}
else if(!navigator.onLine){b.textContent=`📴 لا يوجد اتصال — ${pendingQueue.length} تعديل محفوظ محلياً`;}
}

/* ==== Sync ==== */
async function persist(){saveLocal();pendingLocal=true;clearTimeout(pushTimer);pushTimer=setTimeout(()=>pushToCloud(),250);}
async function commit(mut,type,action,details=''){
const prev=JSON.stringify(S);const T=JSON.parse(prev);mut(T);S=T;
const err=validate();
if(err){S=JSON.parse(prev);toast(err,'error');return false;}
if(me)me=S.users.find(u=>u.username===me.username)||me;
addLog(type,action,details);saveLocal();refresh();pendingLocal=true;
if(!navigator.onLine){addPending(type,{action,details});setSyncBadge('pending');toast('تم الحفظ محلياً — سيُرفع عند عودة الإنترنت','warn');return true;}
const ok=await pushToCloud();
if(!ok){addPending(type,{action,details});toast('فشل الرفع — سيُعاد المحاولة','warn');}
return true;
}
async function pushToCloud(){
if(!sb){setSyncBadge('offline');return false;}
if(!navigator.onLine){setSyncBadge('offline');return false;}
let tries=0;while(syncing&&tries<10){await new Promise(r=>setTimeout(r,300));tries++;}
if(syncing)return false;
syncing=true;setSyncBadge('syncing');
try{
const payload={store_id:'default',data:S,updated_at:new Date().toISOString()};
const r=await sb.from('store_data').upsert(payload,{onConflict:'store_id'}).select('updated_at');
if(r.error)throw r.error;
if(!r.data||r.data.length===0)throw new Error('RLS blocked');
pendingLocal=false;pendingQueue=[];savePending();updateOfflineBanner();
setSyncBadge('synced');return true;
}catch(e){console.error(e);setSyncBadge('error');toast('فشل الرفع: '+e.message,'error');return false;}
finally{syncing=false;}
}
async function pullFromCloud(force=false){
if(!sb)return false;if(syncing)return false;if(pendingLocal&&!force)return false;
if(!navigator.onLine)return false;
syncing=true;setSyncBadge('syncing');
try{
const {data,error}=await sb.from('store_data').select('data,updated_at').eq('store_id','default').single();
if(error&&error.code!=='PGRST116')throw error;
if(data&&data.data&&Array.isArray(data.data.users)&&data.data.users.length){
const lg=localStorage.getItem(LOGO_KEY)||S.settings.logo||'';
const fresh=migrate(data.data);
if(lg&&!fresh.settings.logo)fresh.settings.logo=lg;
if(!pendingLocal||force){S=fresh;normalizeRoles();saveLocal();if(me)refresh();}
}
setSyncBadge('synced');return true;
}catch(e){console.error(e);setSyncBadge('error');return false;}
finally{syncing=false;}
}
async function manualSync(){
if(!sb)return toast('لا يوجد اتصال','warn');
if(!navigator.onLine)return toast('لا يوجد إنترنت','warn');
toast('جارٍ المزامنة...','warn');
if(pendingLocal||pendingQueue.length)await pushToCloud();
await pullFromCloud(true);
toast('تمت المزامنة ✔');
}
async function flushPending(){
if(!navigator.onLine||!pendingQueue.length)return;
setSyncBadge('syncing');
const ok=await pushToCloud();
if(ok){pendingQueue=[];savePending();updateOfflineBanner();toast('تم رفع التعديلات المعلقة ✔');}
}

/* ==== المظهر والإعدادات ==== */
function applyStore(){
const s=S.settings;
let th=s.theme;
if(th==='auto'){th=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'burgundy';}
document.body.className='theme-'+th;
document.documentElement.style.setProperty('--ff',s.font==='system'?'system-ui,sans-serif':`'${s.font}',system-ui,sans-serif`);
const brand=`${s.logo?`<img class="logo" src="${resolveImg(s.logo)}">`:''}<span>${esc(s.storeName)}</span>`;
const lgB=$('lgBrand');if(lgB)lgB.innerHTML=brand;
const hB=$('hBrand');if(hB)hB.innerHTML=brand;
document.title=s.storeName;
}
function setS(k,v){
S.settings[k]=v;
if(k==='logo'){if(v)localStorage.setItem(LOGO_KEY,v);else localStorage.removeItem(LOGO_KEY);}
addLog('setting','تغيير '+k);
saveLocal();applyStore();renderSettings();
pendingLocal=true;clearTimeout(pushTimer);pushTimer=setTimeout(()=>pushToCloud(),200);
}
function renderSettings(){
const s=S.settings;
const stN=$('stName');if(stN)stN.value=s.storeName;
const stC=$('stCur');if(stC)stC.value=s.currency;
document.querySelectorAll('#themeSeg button').forEach(b=>b.classList.toggle('on',b.dataset.t===s.theme));
const sp=$('secPin');if(sp)sp.value=s.pin||'';
const si=$('secIdle');if(si)si.value=s.idleMin||10;
const oc=$('optCloudImg');if(oc)oc.checked=!!s.cloudImages;
const oa=$('optAutoSave');if(oa)oa.checked=s.autoSave!==false;
renderUiConfig();renderAdmin();renderSnaps();renderRolePerms();
loadCloudBackups();
const bk=$('secBackup');if(bk)bk.style.display=cap('backup')?'':'none';
const dg=$('secDanger');if(dg)dg.style.display=cap('backup')?'':'none';
setTimeout(restoreAccordionStates,100);
}
async function saveStore(){
const stN=$('stName');if(stN)S.settings.storeName=stN.value.trim()||'Miss Egypt';
const stC=$('stCur');if(stC)S.settings.currency=stC.value.trim()||'ج';
addLog('setting','تعديل إعدادات المتجر');
saveLocal();applyStore();pendingLocal=true;
const ok=await pushToCloud();
toast(ok?'تم الحفظ ✔':'تم الحفظ محلياً فقط',ok?'success':'warn');
}

/* ==== UI Config ==== */
function renderUiConfig(){
const pt=$('pagesToggles');
if(pt){pt.innerHTML=PAGES.filter(p=>p!=='settings').map(p=>{const visible=!pageHidden(p);return `<div class="mod-row"><div class="grow"><b>${PNAME[p]}</b></div><label class="switch"><input type="checkbox" data-page="${p}" ${visible?'checked':''}><span class="slider"></span></label></div>`;}).join('');}
const ft=$('featuresToggles');
if(ft){ft.innerHTML=Object.entries(FEATURES).map(([k,f])=>{const on=feat(k);return `<div class="mod-row"><div class="grow"><b>${f.label}</b></div><label class="switch"><input type="checkbox" data-feat="${k}" ${on?'checked':''}><span class="slider"></span></label></div>`;}).join('');}
}
async function saveUiConfig(){
const ui={pages:{},features:{}};
document.querySelectorAll('#pagesToggles input[data-page]').forEach(c=>{ui.pages[c.dataset.page]=c.checked;});
document.querySelectorAll('#featuresToggles input[data-feat]').forEach(c=>{ui.features[c.dataset.feat]=c.checked;});
S.settings.ui=ui;
addLog('setting','تعديل العرض والقوائم');
saveLocal();
if(me){const current=document.querySelector('.page.on')?.id?.replace('pg-','')||'dashboard';buildNav();showPage(visiblePages().includes(current)?current:(visiblePages()[0]||'dashboard'));}
applyFeatureVisibility();pendingLocal=true;
const ok=await pushToCloud();
toast(ok?'تم حفظ إعدادات العرض ✔':'محلياً فقط',ok?'success':'warn');
}

/* ==== Role Perms UI ==== */
function renderRolePerms(){
const box=$('rolePermsBox');if(!box)return;
let html='';
['editor','viewer'].forEach(role=>{
const r=S.roles[role]||{};const perms=Array.isArray(r.perms)?r.perms:[];
html+=`<div style="margin-bottom:20px;padding:16px;border:2px solid var(--line);border-radius:12px;background:var(--f)"><div style="display:flex;align-items:center;gap:10px;margin-bottom:16px;padding-bottom:12px;border-bottom:2px solid var(--line)"><div style="font-size:24px">${role==='editor'?'✏️':'👁️'}</div><div style="flex:1"><div style="font-weight:800;font-size:18px;color:var(--b)">${esc(r.name||role)}</div><div class="muted sm">تحكم كامل بما يراه ويفعله هذا الدور</div></div></div><div style="margin-bottom:16px"><div style="font-size:14px;font-weight:700;color:var(--mut);margin-bottom:10px">📄 الصفحات التي يفتحها</div><div style="display:flex;flex-wrap:wrap;gap:8px">${PAGES.filter(p=>p!=='settings').map(p=>`<label style="display:flex;align-items:center;gap:6px;padding:8px 12px;border:2px solid var(--line);border-radius:8px;background:var(--w);cursor:pointer"><input type="checkbox" ${perms.includes(p)?'checked':''} onchange="toggleRolePage('${role}','${p}',this)" style="width:18px;height:18px;cursor:pointer"><span style="font-weight:600">${PNAME[p]}</span></label>`).join('')}</div></div><div><div style="font-size:14px;font-weight:700;color:var(--mut);margin-bottom:10px">🛠️ ما يمكنه تنفيذه</div><div style="display:flex;flex-direction:column;gap:10px">${Object.entries(CAP_DEFS).map(([k,d])=>{const isChecked=capFor(role,k);return `<div class="mod-row" style="padding:12px;background:var(--w);border:2px solid var(--line);border-radius:10px"><div style="flex:1"><div style="font-weight:700;font-size:14px">${d.label}</div></div><label class="switch" style="flex-shrink:0"><input type="checkbox" ${isChecked?'checked':''} onchange="toggleRoleCap('${role}','${k}',this)"><span class="slider"></span></label></div>`;}).join('')}</div></div></div>`;
});
html+=`<button class="btn full" onclick="saveRolePerms()" style="margin-top:20px;padding:14px;font-size:16px">💾 حفظ صلاحيات الأدوار</button>`;
box.innerHTML=html;
}
function toggleRolePage(role,p,el){normalizeRoles();const r=S.roles[role];if(!r)return;const i=r.perms.indexOf(p);if(el.checked){if(i<0)r.perms.push(p);}else if(i>=0)r.perms.splice(i,1);}
function toggleRoleCap(role,k,el){normalizeRoles();const r=S.roles[role];if(!r)return;r.caps=r.caps||{};r.caps[k]=el.checked;}
async function saveRolePerms(){normalizeRoles();addLog('setting','تعديل صلاحيات الأدوار');saveLocal();renderRolePerms();buildNav();pendingLocal=true;const ok=await pushToCloud();toast(ok?'تم حفظ صلاحيات الأدوار ✔':'محلياً فقط',ok?'success':'warn');}
function applyFeatureVisibility(){
document.querySelectorAll('[data-feat-btn]').forEach(el=>{const k=el.getAttribute('data-feat-btn');el.classList.toggle('hidden',!feat(k));});
const sbtn=document.querySelector('header button[onclick="openSearch()"]');if(sbtn)sbtn.style.display=feat('searchBar')?'':'none';
}

/* ==== طي/فتح أقسام التصنيع ==== */
function toggleCard(key){const card=document.getElementById('card_'+key);if(!card)return;const collapsed=card.classList.toggle('collapsed');const st=JSON.parse(localStorage.getItem(MFG_KEY)||'{}');st[key]=collapsed;localStorage.setItem(MFG_KEY,JSON.stringify(st));const b=document.getElementById('tg_'+key);if(b)b.textContent=collapsed?'▶ فتح':'▼ طي';}
function collapseAllMfg(c){const st={};MFG_CARDS.forEach(k=>{const card=document.getElementById('card_'+k);if(!card)return;card.classList.toggle('collapsed',c);const b=document.getElementById('tg_'+k);if(b)b.textContent=c?'▶ فتح':'▼ طي';st[k]=c;});localStorage.setItem(MFG_KEY,JSON.stringify(st));}
function applyCardStates(){
let st=JSON.parse(localStorage.getItem(MFG_KEY)||'{}');
const firstVisit=!localStorage.getItem(MFG_KEY);
if(firstVisit){st={mfgMain:false,mfgFab:true,mfgEmb:true,mfgDye:true,mfgOvh:true,mfgLab:true};localStorage.setItem(MFG_KEY,JSON.stringify(st));}
MFG_CARDS.forEach(k=>{const card=document.getElementById('card_'+k);if(!card)return;const c=!!st[k];card.classList.toggle('collapsed',c);const b=document.getElementById('tg_'+k);if(b)b.textContent=c?'▶ فتح':'▼ طي';});
}
function getHiddenFields(){try{return JSON.parse(localStorage.getItem(MFG_FIELDS_KEY)||'{}');}catch(e){return {};}}
function saveHiddenFields(fields){try{localStorage.setItem(MFG_FIELDS_KEY,JSON.stringify(fields));}catch(e){}}
function toggleField(fieldId){const fields=getHiddenFields();fields[fieldId]=!fields[fieldId];saveHiddenFields(fields);applyFieldVisibility();toast(fields[fieldId]?'تم إخفاء الحقل 👁️‍🗨️':'تم إظهار الحقل 👁️','success');}
function applyFieldVisibility(){
const fields=getHiddenFields();
Object.keys(HIDEABLE_FIELDS).forEach(fieldId=>{
const wrapper=document.getElementById('wrap_'+fieldId);if(!wrapper)return;
const isHidden=!!fields[fieldId];
wrapper.classList.toggle('field-hidden',isHidden);
const toggleBtn=wrapper.querySelector('.field-toggle-btn');
if(toggleBtn){toggleBtn.innerHTML=isHidden?'👁️‍🗨️':'👁️';toggleBtn.title=isHidden?'إظهار الحقل':'إخفاء الحقل';}
});
}

/* ==== الأداء والأمان ==== */
async function toggleCloudImg(){const oc=$('optCloudImg');if(!oc)return;S.settings.cloudImages=oc.checked;addLog('setting','تخزين الصور بالسحابة: '+(S.settings.cloudImages?'مفعّل':'معطل'));saveLocal();pendingLocal=true;pushToCloud();toast(S.settings.cloudImages?'سيتم رفع الصور الجديدة للسحابة ✔':'الصور ستُحفظ داخل البيانات','success');}
function toggleAutoSave(){const oa=$('optAutoSave');if(!oa)return;S.settings.autoSave=oa.checked;addLog('setting','الحفظ التلقائي: '+(S.settings.autoSave?'مفعّل':'معطل'));saveLocal();pendingLocal=true;pushToCloud();setupAutoSave();}
function setupAutoSave(){clearInterval(autoSaveTimer);if(S.settings.autoSave!==false){autoSaveTimer=setInterval(()=>{if(pendingLocal&&navigator.onLine&&!syncing){pushToCloud();}},5000);}}
function showUndoBar(msg,fn){if(!feat('undoBar')){if(fn)fn();return;}lastUndo=fn;const um=$('undoMsg');if(um)um.textContent=msg;const ub=$('undoBar');if(ub)ub.classList.add('on');setTimeout(()=>{const ub=$('undoBar');if(ub&&ub.classList.contains('on')){ub.classList.remove('on');lastUndo=null;}},6000);}
function doUndo(){if(lastUndo){lastUndo();lastUndo=null;const ub=$('undoBar');if(ub)ub.classList.remove('on');}}
function saveSecurity(){const sp=$('secPin');if(sp)S.settings.pin=sp.value.trim();const si=$('secIdle');if(si)S.settings.idleMin=Math.max(0,parseInt(si.value)||0);addLog('setting','تعديل إعدادات الأمان');saveLocal();pendingLocal=true;pushToCloud();toast('تم حفظ إعدادات الأمان ✔');resetIdleTimer();}
function openIdleLock(){const ip=$('idlePass');if(ip)ip.value='';const il=$('idleLock');if(il)il.classList.add('on');setTimeout(()=>{const ip=$('idlePass');if(ip)ip.focus();},100);}
async function unlockIdle(){const ip=$('idlePass');if(!ip)return;const p=ip.value;const pin=S.settings.pin||'123456';if(p===pin||(me&&await sha256(p)===me.hash)){const il=$('idleLock');if(il)il.classList.remove('on');resetIdleTimer();}else toast('كلمة مرور خاطئة','error');}
function resetIdleTimer(){clearTimeout(idleTimer);const mins=S.settings.idleMin||0;if(mins>0&&me){idleTimer=setTimeout(()=>openIdleLock(),mins*60*1000);}}
['click','keydown','touchstart'].forEach(ev=>document.addEventListener(ev,()=>{const il=$('idleLock');if(il&&!il.classList.contains('on'))resetIdleTimer();},{passive:true}));
function openPw(){['cp1','cp2','cp3'].forEach(i=>{const e=$(i);if(e)e.value='';});const pd=$('pwDlg');if(pd)pd.showModal();}
async function changeMyPass(){
const cp1=$('cp1'),cp2=$('cp2'),cp3=$('cp3');
if(!cp1||!cp2||!cp3)return;
const cur=cp1.value,neu=cp2.value,conf=cp3.value;
if(!cur||!neu)return toast('أدخل كل الحقول','warn');
if(neu!==conf)return toast('غير متطابقين','error');
if(neu.length<4)return toast('4 أحرف على الأقل','warn');
if(await sha256(cur)!==me.hash)return toast('كلمة المرور الحالية غير صحيحة','error');
me.hash=await sha256(neu);addLog('auth','تغيير كلمة المرور',me.username);
const pd=$('pwDlg');if(pd)pd.close();saveLocal();const ok=await pushToCloud();
toast(ok?'تم التغيير ✔':'محلياً فقط',ok?'success':'warn');
}

/* ==== Admin Users ==== */
function renderAdmin(){if(me&&me.role!=='admin')return;const ut=$('usersTbl');if(ut)ut.innerHTML=tbl(['المستخدم','الصلاحية','إجراءات'],S.users.map((u,i)=>[esc(u.username),u.role==='admin'?'مدير':`<select onchange="setRole(${i},this.value)">${['editor','viewer'].map(r=>`<option value="${r}" ${u.role===r?'selected':''}>${S.roles[r].name}</option>`).join('')}</select>`,`<button class="btn sm gh" onclick="resetPass(${i})">كلمة مرور</button> ${u.username==='admin'||u===me?'':`<button class="btn sm del" onclick="delUser(${i})">حذف</button>`}`]));}
function addUser(){const nn=$('nuName'),np=$('nuPass'),nr=$('nuRole');if(!nn||!np||!nr)return;const un=nn.value.trim(),pw=np.value,role=nr.value;if(!un)return toast('أدخل اسم المستخدم','warn');if(pw.length<4)return toast('4 أحرف على الأقل','warn');if(S.users.some(u=>u.username===un))return toast('اسم المستخدم موجود','error');sha256(pw).then(async h=>{S.users.push({username:un,hash:h,role});addLog('user','إضافة مستخدم',un);nn.value='';np.value='';renderAdmin();normalizeRoles();saveLocal();pendingLocal=true;const ok=await pushToCloud();toast(ok?'تمت الإضافة ✔':'محلياً فقط',ok?'success':'warn');});}
function setRole(i,v){const u=S.users[i];if(!u||u.username==='admin')return;u.role=v;addLog('user','تغيير صلاحية',u.username);normalizeRoles();saveLocal();pendingLocal=true;renderAdmin();pushToCloud();toast('تم');}
function resetPass(i){const u=S.users[i];const p=prompt('كلمة المرور الجديدة لـ '+u.username);if(!p)return;if(p.length<4)return toast('4 أحرف على الأقل','warn');sha256(p).then(async h=>{u.hash=h;addLog('user','إعادة تعيين كلمة مرور',u.username);saveLocal();pendingLocal=true;const ok=await pushToCloud();toast(ok?'تم ✔':'محلياً فقط',ok?'success':'warn');});}
function delUser(i){const u=S.users[i];if(!u||u.username==='admin'||u===me)return;if(!confirm('حذف '+u.username+'؟'))return;S.users.splice(i,1);addLog('user','حذف مستخدم',u.username);saveLocal();pendingLocal=true;renderAdmin();pushToCloud();toast('تم الحذف');}

/* ==== Manufacturing ==== */
function sellerOpts(k,sel){
let list=S.suppliers.filter(s=>BLK[k].types.includes(sType(s)));
if(!list.length)list=[...S.suppliers];
if(sel&&!list.some(s=>s.id===sel)&&supOf(sel))list.push(supOf(sel));
return `<option value="0">— بدون اسم —</option>`+list.map(s=>`<option value="${s.id}" ${s.id===sel?'selected':''}>${esc(s.name)}</option>`).join('');
}
function fillSellers(){KS.forEach(k=>{const el=$(k+'S');if(!el)return;const cur=Number(el.value)||0;el.innerHTML=sellerOpts(k,cur);});}
function setSeller(k,sid){const el=$(k+'S');if(el)el.innerHTML=sellerOpts(k,sid);calc();}
function setBasis(k,v){const el=$(k+'B');if(!el)return;el.value=v;const card=el.closest('.card');if(card)card.querySelectorAll('.pills button').forEach((b,i)=>b.classList.toggle('on',(i===0)===(v==='total')));calc();}
function renderSizeRows(sizes){
const container=$('sizeRows');if(!container)return;
container.innerHTML='';
const data=sizes||{'S':5,'M':10,'L':5};
Object.entries(data).forEach(([s,q])=>addSizeRow(s,q));
if(!Object.keys(data).length)addSizeRow('S',0);
calc();
}
function addSizeRow(size,qty){
const container=$('sizeRows');if(!container)return;
const div=document.createElement('div');div.className='size-row';
div.innerHTML=`<input class="sz-name" placeholder="المقاس (S)" value="${esc(size||'')}"> <input class="sz-qty" type="number" min="0" placeholder="الكمية" value="${qty||0}" oninput="calc()"> <button class="ib del" onclick="this.parentElement.remove();calc()">🗑️</button>`;
container.appendChild(div);
}
function collectSizes(){
const sr=$('sizeRows');if(!sr)return {sizes:{},total:0};
const rows=sr.querySelectorAll('.size-row');const sizes={};let total=0;
rows.forEach(r=>{const s=r.querySelector('.sz-name').value.trim().toUpperCase();const q=parseInt(r.querySelector('.sz-qty').value)||0;if(s)sizes[s]=q;total+=q;});
return {sizes,total};
}
function totalPcs(){const {total}=collectSizes();return Math.max(1,total);}
function costs(){
const pcs=totalPcs();
const fM=$('fM'),fP=$('fP');
const parts={fab:n(fM?fM.value:0)*n(fP?fP.value:0)};
['emb','ovh','lab','dye'].forEach(k=>{const el=$(k);const bEl=$(k+'B');const v=n(el?el.value:0);parts[k]=bEl&&bEl.value==='piece'?v*pcs:v;});
const tot=KS.reduce((a,k)=>a+parts[k],0);
const mMgn=$('mMgn');
const per=tot/pcs,price=per*(1+n(mMgn?mMgn.value:0)/100);
return {pcs,tot,per,price,parts};
}
function renderInfo(k,total){
const el=$(k+'I');if(!el)return;
const pcs=totalPcs();const bEl=$(k+'B');const basis=k==='fab'?'total':(bEl?bEl.value:'total');
const sEl=$(k+'S');const sid=Number(sEl?sEl.value:0)||0;
let main='';
if(k==='fab'){main=`<span class="r">إجمالي القماش <b>${money(total)}</b></span><span class="r">سعر القماش للقطعة <b>${money(total/pcs)}</b></span>`;}
else{main=basis==='piece'?`<span class="r">إجمالي الدفعة <b>${money(total)}</b></span>`:`<span class="r">للقطعة <b>${money(total/pcs)}</b></span>`;}
let acc='';
if(sid){const now=owed(sid);acc=`<span class="r"><span class="chip xs ${now>=0?'warn':'ok'}">متبقي ${money(now)}</span></span>`;}
el.innerHTML=`<div class="bi">${main}${acc}</div>`;
}
function calc(){const c=costs();const rTot=$('rTot'),rPer=$('rPer'),rPrice=$('rPrice');if(rTot)rTot.textContent=money(c.tot);if(rPer)rPer.textContent=money(c.per);if(rPrice)rPrice.textContent=money(c.price);KS.forEach(k=>renderInfo(k,c.parts[k]));}
function resetModelForm(){
editId=null;curImg='';
['mName','fM','fP','emb','ovh','lab','dye','mColors'].forEach(id=>{const e=$(id);if(e)e.value='';});
const mMgn=$('mMgn');if(mMgn)mMgn.value=30;
const mStage=$('mStage');if(mStage)mStage.value='cut';
const mDue=$('mDue');if(mDue)mDue.value='';
['emb','ovh','lab','dye'].forEach(k=>setBasis(k,'total'));
KS.forEach(k=>{const el=$(k+'S');if(el)el.innerHTML=sellerOpts(k,0);});
const mPrev=$('mPrev');if(mPrev)mPrev.style.display='none';
const mImg=$('mImg');if(mImg)mImg.value='';
const smb=$('saveModelBtn');if(smb)smb.textContent='💾 حفظ الموديل';
renderSizeRows({'S':5,'M':10,'L':5});calc();applyFieldVisibility();
}
async function saveModel(){
if(!can('manufacturing')||!cap('mfgEdit'))return toast('ليس لديك صلاحية','error');
const mn=$('mName');const name=mn?mn.value.trim():'';
if(!name)return toast('أدخل اسم الموديل','warn');
const {sizes,total}=collectSizes();
if(total<=0)return toast('أضف على الأقل مقاس واحد بكمية','warn');
const c=costs();
const old=editId?modelOf(editId):null;
const sel=k=>{const e=$(k+'S');return Number(e?e.value:0)||0;};
const co={};['emb','ovh','lab','dye'].forEach(k=>{const e=$(k);const b=$(k+'B');co[k]={v:n(e?e.value:0),b:b?b.value:'total',sid:sel(k)};});
const fM=$('fM'),fP=$('fP'),mMgn=$('mMgn'),mColors=$('mColors'),mStage=$('mStage'),mDue=$('mDue');
const rec={id:old?old.id:Date.now(),name,pcs:total,mgn:n(mMgn?mMgn.value:0),tot:c.tot,fabM:n(fM?fM.value:0),fabP:n(fP?fP.value:0),fsid:sel('fab'),co,sid:co.lab.sid,per:c.per,price:c.price,date:old?old.date:today(),img:curImg||(old?old.img:''),sizes,colors:mColors?mColors.value.trim():'',stage:mStage?mStage.value:'cut',due:mDue?mDue.value||today():today(),po:old?.po||''};
const ok=await commit(T=>{if(old){const i=T.models.findIndex(m=>m.id===old.id);T.models[i]=rec;}else T.models.push(rec);},'model',old?'تعديل موديل':'تصنيع موديل',`${name} × ${total}`);
if(ok){resetModelForm();toast('تم حفظ الموديل ✔');}
}
function editModel(id){
if(!cap('mfgEdit'))return toast('ليس لديك صلاحية التعديل','error');
const m=modelOf(id);if(!m)return;closeEd();editId=id;curImg='';
const mn=$('mName');if(mn)mn.value=m.name;
const mMgn=$('mMgn');if(mMgn)mMgn.value=m.mgn;
const fM=$('fM');if(fM)fM.value=m.fabM;
const fP=$('fP');if(fP)fP.value=m.fabP;
const mColors=$('mColors');if(mColors)mColors.value=m.colors||'';
const mStage=$('mStage');if(mStage)mStage.value=m.stage||'cut';
const mDue=$('mDue');if(mDue)mDue.value=m.due||'';
setSeller('fab',bSid(m,'fab'));
['emb','ovh','lab','dye'].forEach(k=>{const e=$(k);if(e)e.value=m.co?.[k]?.v??0;setBasis(k,m.co?.[k]?.b??'total');setSeller(k,bSid(m,k));});
const mPrev=$('mPrev');if(mPrev){mPrev.src=resolveImg(m.img||'');mPrev.style.display=m.img?'block':'none';}
const smb=$('saveModelBtn');if(smb)smb.textContent='💾 تحديث الموديل';
renderSizeRows(m.sizes||{'ONE':m.pcs});calc();showPage('manufacturing');window.scrollTo(0,0);
}
function duplicateModel(id){
if(!cap('mfgEdit'))return toast('ليس لديك صلاحية','error');
const m=modelOf(id);if(!m)return;
const copy=JSON.parse(JSON.stringify(m));
copy.id=Date.now();copy.name=m.name+' (نسخة)';copy.po='';copy.date=today();
commit(T=>{T.models.push(copy);},'model','تكرار موديل',copy.name);
toast('تم تكرار الموديل ✔ — عدّل النسخة الجديدة');
editModel(copy.id);
}
async function delModel(id){
if(!can('manufacturing')||!cap('del'))return;const m=modelOf(id);if(!m)return;
const hasFin=KS.some(k=>bSid(m,k)>0);
let msg=`حذف الموديل ${m.name}؟`;
if(hasFin)msg+='\n\n⚠️ هذا الموديل له حسابات عند موردين.\nبنوده المالية ستبقى في كشوفاتهم بعلامة (محذوف) حفاظاً على الحسابات.';
if(!confirm(msg))return;
let keepFin=true;
if(hasFin){keepFin=confirm('هل تريد الإبقاء على بنوده المالية في كشف حساب المورد؟\n\nموافق = إبقاء (مُستحسن)\nإلغاء = حذف الأثر المالي نهائياً باختيارك');}
const snapshot=JSON.stringify(S);
const ok=await commit(T=>{
T.models=T.models.filter(x=>x.id!==id);
if(keepFin&&hasFin){T.archive=T.archive||[];T.archive.push({...m,deletedAt:today()});}
T.rec=T.rec.filter(r=>r.mid!==id);
T.sales=T.sales.filter(s=>s.mid!==id);
},'model','حذف موديل',m.name+(keepFin&&hasFin?' (الأثر المالي محفوظ)':' (حذف كامل)'));
if(ok){toast('تم حذف الموديل ✔'+(keepFin&&hasFin?' — بنوده المالية باقية في كشف المورد':''));showUndoBar('تم حذف '+m.name,async()=>{S=JSON.parse(snapshot);saveLocal();refresh();await pushToCloud();toast('تم التراجع ✔');});}
}
function productionOrder(id){
const m=modelOf(id);if(!m)return;
const po=m.po||poSeq();
if(!m.po){commit(T=>{const x=T.models.find(z=>z.id===id);x.po=po;},'model','أمر إنتاج',`${m.name} — ${po}`);}
const sizesTxt=Object.entries(mSizes(m)).map(([s,q])=>`${s}: ${q}`).join(' · ');
const html=`<div style="font-family:inherit"><div style="text-align:center;border-bottom:2px solid #7a1f3d;padding-bottom:8px;margin-bottom:10px">${S.settings.logo?`<img src="${resolveImg(S.settings.logo)}" style="height:50px">`:''}<h2 style="margin:4px 0;color:#7a1f3d">أمر إنتاج ${po}</h2><div class="muted">${esc(S.settings.storeName)} — ${today()}</div></div><table><tr><th>الموديل</th><td>${esc(m.name)}</td></tr><tr><th>العدد النهائي</th><td><b>${modelTotal(m)} قطعة</b></td></tr><tr><th>المقاسات</th><td>${esc(sizesTxt||'—')}</td></tr><tr><th>الألوان</th><td>${esc(m.colors||'—')}</td></tr><tr><th>أمتار القماش</th><td><b>${m.fabM||0} متر</b></td></tr><tr><th>الورشة</th><td>${esc(m.sid?sName(m.sid):'ورشتنا')}</td></tr><tr><th>المرحلة</th><td>${STAGE_MAP[m.stage||'cut']}</td></tr><tr><th>التسليم</th><td>${esc(m.due||'—')}</td></tr></table><div id="poCostWrap" class="hidden"><h4 class="sub">💰 التكاليف (اختياري)</h4><table><tr><th>القماش</th><td>${m.fabM||0}م × ${money(m.fabP||0)} = ${money((m.fabM||0)*(m.fabP||0))}</td></tr><tr><th>القماش للقطعة</th><td>${money(fabPiece(m))}</td></tr><tr><th>المصنعية</th><td>${money(blkTot(m,'lab'))}</td></tr><tr><th>تكلفة القطعة</th><td>${money(m.per)}</td></tr><tr><th>السعر المقترح</th><td>${money(m.price)}</td></tr></table></div></div>`;
openForm('أمر إنتاج: '+m.name,html,null);
setTimeout(()=>{
const edBody=$('edBody');if(!edBody)return;
const tbtn=document.createElement('button');tbtn.className='btn gh full mt';tbtn.textContent='💰 إظهار / إخفاء التكاليف';tbtn.onclick=()=>{const w=$('poCostWrap');if(w)w.classList.toggle('hidden');};edBody.appendChild(tbtn);
const btn=document.createElement('button');btn.className='btn wa full mt';btn.textContent='📱 إرسال واتساب';
btn.onclick=()=>{
const txt=`*${S.settings.storeName}*\nأمر إنتاج: ${po}\nالموديل: ${m.name}\nالعدد النهائي: ${modelTotal(m)} قطعة\nالمقاسات: ${sizesTxt}\nالألوان: ${m.colors||'—'}\nأمتار القماش: ${m.fabM||0} متر\nالمرحلة: ${STAGE_MAP[m.stage||'cut']}\nالتسليم: ${m.due||'—'}`;
const supPhone=m.sid&&supOf(m.sid)?(supOf(m.sid).phone||''):'';
waSend({ phone: supPhone, text: txt, cardType: 'model', cardData: m, image: m.img || null });
};
edBody.appendChild(btn);
const pbtn=document.createElement('button');pbtn.className='btn gh full mt';pbtn.textContent='🖨️ طباعة';pbtn.onclick=()=>printHTML('أمر إنتاج '+po,edBody.innerHTML);edBody.appendChild(pbtn);
},50);
toast('تم إنشاء أمر الإنتاج '+po+' ✔');
}
function printModel(id){
const m=modelOf(id);if(!m)return;
const sizesTxt=Object.entries(mSizes(m)).map(([s,q])=>`${s}: ${q}`).join(' · ');
printHTML(m.name,tbl(['البند','القيمة'],[['المقاسات',sizesTxt||'—'],['الألوان',m.colors||'—'],['إجمالي القماش',money(blkTot(m,'fab'))],['القماش للقطعة',money(fabPiece(m))],['إجمالي الدفعة',money(m.tot)],['للقطعة',money(m.per)],['المقترح',money(m.price)],['بالمخزن',inWh(m)]]));
}
function printAllModels(){printHTML('الموديلات',S.models.map(m=>`<div style="margin-bottom:20px"><h3>${esc(m.name)}</h3><div>${modelTotal(m)} قطعة — ${money(m.price)}</div></div>`).join('')||'لا يوجد');}
function waModel(id){
const m=modelOf(id);if(!m)return;
const phone=m.sid?((supOf(m.sid)?.phone)||''):'';
const sizesTxt=Object.entries(mSizes(m)).map(([s,q])=>`${s}: ${q}`).join(' · ');
waSend({
phone,
text:`*${S.settings.storeName}*\n${m.name}\n${modelTotal(m)} قطعة\n${sizesTxt?'المقاسات: '+sizesTxt+'\n':''}السعر: ${money(m.price)}`,
cardType: 'model',
cardData: m,
image: m.img || null
});
}
function renderModels(){
const ml=$('modelList');if(!ml)return;
ml.innerHTML=S.models.length?S.models.map(m=>{
const total=modelTotal(m);
const pct=total?Math.min(100,Math.round(delivered(m)/total*100)):0;
const sizesArr=Object.entries(mSizes(m)).map(([s,q])=>{const st=sizeStock(m,s);return `<span class="chip xs ${st>0?'ok':'bad'}">${s}: ${st}</span>`;}).join('');
return `<div class="item">
<div class="ihead">${imgTag(m,'thumb')}<div class="grow">
<b>${esc(m.name)}</b>
<div class="muted sm">${esc(m.sid?sName(m.sid):'ورشتي')} · <span class="stage-badge stage-${m.stage||'cut'}">${STAGE_MAP[m.stage||'cut']}</span></div>
<div class="muted sm">القماش: <b>${money((m.fabM||0)*(m.fabP||0))}</b> (للقطعة <b>${money(fabPiece(m))}</b>)</div>
<div class="muted sm">للقطعة ${money(m.per)} · المقترح ${money(m.price)}</div>
${m.colors?`<div class="muted sm">🎨 ${esc(m.colors)}</div>`:''}
</div></div>
<div class="chips">${sizesArr||'<span class="chip xs">لا مقاسات</span>'}</div>
<div class="mstats f4"><div><small>الإجمالي</small><b>${total}</b></div><div><small>موصّل</small><b>${delivered(m)}</b></div><div><small>عند المورد</small><b>${atSup(m)}</b></div><div><small>بالمخزن</small><b>${inWh(m)}</b></div></div>
<div class="bar"><i style="width:${pct}%"></i></div>
<div class="acts">
${cap('mfgEdit')?`<button class="btn sm gh" onclick="editModel(${m.id})">✏️ تعديل</button><button class="btn sm gh" onclick="duplicateModel(${m.id})">📑 تكرار</button>`:''}
<button class="btn sm gh" onclick="printModel(${m.id})">🖨️</button>
<button class="btn sm wa" onclick="waModel(${m.id})">واتساب</button>
${feat('productionOrder')?`<button class="btn sm gh" data-feat-btn="productionOrder" onclick="productionOrder(${m.id})">📋 أمر إنتاج</button>`:''}
${cap('del')?`<button class="btn sm del" onclick="delModel(${m.id})">حذف</button>`:''}
</div>
</div>`;
}).join(''):empty('لا توجد موديلات');
applyFeatureVisibility();
}

/* ==== Fabric ==== */
function addFabric(){fabricForm(null);}
function fabricForm(id){
if(!cap('fabric'))return toast('ليس لديك صلاحية','error');
const f=id?(S.fabrics||[]).find(x=>x.id===id):null;
openForm(f?'تعديل قماش: '+f.name:'قماش جديد',`<div class="g">${fld('اسم القماش','🧵',`<input id="dFcName" value="${esc(f?f.name:'')}">`)}${fld('المتبقي (متر)','📏',`<input id="dFcM" type="number" step="0.1" value="${f?f.meters:''}">`)}${fld('سعر المتر','💵',`<input id="dFcP" type="number" value="${f?f.price:''}">`)}${fld('المورد','🤝',`<select id="dFcS"><option value="0">— بدون مورد —</option>${S.suppliers.filter(s=>['fabric','other'].includes(sType(s))).map(s=>`<option value="${s.id}" ${(f&&f.sid)===s.id?'selected':''}>${esc(s.name)}</option>`).join('')}</select>`)}${fld('ملاحظات','📝',`<input id="dFcN" value="${esc(f?(f.notes||''):'')}">`)}</div>`,async()=>{
const n1=$('dFcName');const name=n1?n1.value.trim():'';if(!name){toast('أدخل اسم القماش','warn');return false;}
const m2=$('dFcM'),p3=$('dFcP'),s4=$('dFcS'),n5=$('dFcN');
const meters=n(m2?m2.value:0),price=n(p3?p3.value:0),sid=Number(s4?s4.value:0)||0,notes=n5?n5.value.trim():'';
if(!(meters>0)){toast('أدخل الأمتار','warn');return false;}
const ok=await commit(T=>{T.fabrics=T.fabrics||[];if(f){const x=T.fabrics.find(z=>z.id===f.id);Object.assign(x,{name,meters,price,sid,notes});}else T.fabrics.push({id:Date.now(),name,meters,price,sid,notes});},'fabric',f?'تعديل قماش':'إضافة قماش',`${name} — ${meters}م`);
if(ok)toast('تم الحفظ ✔');
return ok;
});
}
function delFabric(id){if(!cap('del'))return;if(!confirm('حذف؟'))return;commit(T=>{T.fabrics=T.fabrics.filter(x=>x.id!==id);},'fabric','حذف قماش');toast('تم الحذف');}
function waFabric(id){
const f=(S.fabrics||[]).find(x=>x.id===id);if(!f)return;
const sup=f.sid?supOf(f.sid):null;
const num=((sup&&sup.phone)||'').replace(/\D/g,'');
waSend({phone:num,text:`*${S.settings.storeName}*\nقماش: ${f.name}\nالمتبقي: ${f.meters} متر\nسعر المتر: ${money(f.price)}\nالإجمالي: ${money(f.meters*f.price)}`});
}
function printFabric(id){const f=(S.fabrics||[]).find(x=>x.id===id);if(!f)return;printHTML('قماش '+f.name,tbl(['البند','القيمة'],[['الاسم',esc(f.name)],['المتبقي',f.meters+' متر'],['سعر المتر',money(f.price)],['القيمة',money(f.meters*f.price)],['المورد',esc(f.sid?sName(f.sid):'—')]]));}
function renderFabrics(){
const fl=$('fabricList');
if(fl)fl.innerHTML=(S.fabrics||[]).length?S.fabrics.map(f=>`<div class="item"><div class="ihead"><div class="avatar">🧵</div><div class="grow"><b>${esc(f.name)}</b><div class="muted sm">${esc(f.sid?sName(f.sid):'—')} · ${money(f.price)}/م</div>${f.notes?`<div class="muted sm">📝 ${esc(f.notes)}</div>`:''}</div></div><div class="kpis"><div class="kpi">المتبقي<b>${f.meters}م</b></div><div class="kpi">القيمة<b>${money(f.meters*f.price)}</b></div></div><div class="acts">${cap('fabric')?`<button class="btn sm gh" onclick="fabricForm(${f.id})">✏️ تعديل</button>`:''}<button class="btn sm wa" onclick="waFabric(${f.id})">📱 واتساب</button><button class="btn sm gh" onclick="printFabric(${f.id})">🖨️</button>${cap('del')?`<button class="btn sm del" onclick="delFabric(${f.id})">🗑️ حذف</button>`:''}</div></div>`).join(''):empty('لا يوجد مخزون قماش');
const fcS=$('fcSup');if(fcS)fcS.innerHTML='<option value="0">— بدون مورد —</option>'+S.suppliers.filter(s=>['fabric','other'].includes(sType(s))).map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('');
}

/* ==== Supply ==== */
function supplyInfo(reset=false){
const rM=$('rMod');if(!rM)return;
const mid=Number(rM.value);const m=modelOf(mid);
const box=$('supSizes');if(!box)return;
if(!m){box.innerHTML='<div class="muted sm">اختر موديل أولاً لعرض مقاساته</div>';const ri=$('rInfo');if(ri)ri.innerHTML='';return;}
if(reset){supDraft[mid]={};}else{const d=supDraft[mid]||{};box.querySelectorAll('input[data-sz]').forEach(i=>{d[i.dataset.sz]=i.value;});supDraft[mid]=d;}
const d=supDraft[mid]||{};const sizes=mSizes(m);
box.innerHTML=Object.keys(sizes).map(sz=>`<div class="size-row"><span style="flex:0 0 40px;font-weight:800">${esc(sz)}</span><input class="sz-qty" type="number" min="0" data-sz="${esc(sz)}" value="${esc(d[sz]||0)}" oninput="onSupInput(this)" placeholder="الكمية"><span class="muted sm">المطلوب: ${sizes[sz]}</span></div>`).join('')||'<div class="muted sm">لا مقاسات لهذا الموديل</div>';
updateSupplyTotals();
}
function onSupInput(el){const rM=$('rMod');if(!rM)return;const mid=Number(rM.value);supDraft[mid]=supDraft[mid]||{};supDraft[mid][el.dataset.sz]=el.value;updateSupplyTotals();}
function updateSupplyTotals(){
const rM=$('rMod');if(!rM)return;
const m=modelOf(Number(rM.value));
const box=$('supSizes');if(!box)return;
const inputs=box.querySelectorAll('input[data-sz]');
const totalQty=[...inputs].reduce((a,i)=>a+(parseInt(i.value)||0),0);
const ri=$('rInfo');if(!ri)return;
if(!m){ri.innerHTML='';return;}
if(m.sid){ri.innerHTML=`<div class="kpi">موصّل سابقاً<b>${delivered(m)}</b></div><div class="kpi">عند المورد<b>${atSup(m)}</b></div><div class="kpi">هذه الدفعة<b>${totalQty}</b></div><div class="kpi">بالمخزن بعدها<b>${inWh(m)+totalQty}</b></div>`;}
else{ri.innerHTML=`<div class="kpi">بالمخزن حالياً<b>${inWh(m)}</b></div><div class="kpi">المباع<b>${sold(m)}</b></div><div class="kpi">هذه الدفعة<b>${totalQty}</b></div><div class="kpi">الإجمالي<b>${modelTotal(m)}</b></div>`;}
}
async function addSupply(){
if(!can('supply')||!cap('supply'))return toast('ليس لديك صلاحية','error');
const rM=$('rMod'),rD=$('rDate');if(!rM)return;
const mid=Number(rM.value),date=rD?rD.value||today():today();
const m=modelOf(mid);if(!m)return toast('اختار موديل','warn');
const box=$('supSizes');if(!box)return;
const inputs=box.querySelectorAll('input[data-sz]');
const sizes={};let total=0;
inputs.forEach(i=>{const s=i.dataset.sz,q=parseInt(i.value)||0;if(q>0)sizes[s]=q;total+=q;});
if(total<=0)return toast('أدخل كمية في مقاس واحد على الأقل','warn');
if(m.sid&&total>atSup(m))return toast(`عند المورد ${atSup(m)} قطعة فقط`,'error');
const ok=await commit(T=>{T.rec.push({id:Date.now(),mid,qty:total,date,sizes});},'supply','توريد',`${m.name} × ${total}`);
if(ok){supDraft[mid]={};supplyInfo(true);toast('تم التسجيل ✔');}
}
async function delRec(id){if(!can('supply')||!cap('del'))return;const r=S.rec.find(x=>x.id===id);if(!r||!confirm('حذف؟'))return;const ok=await commit(T=>{T.rec=T.rec.filter(x=>x.id!==id);},'supply','حذف توريد',mName(r.mid));if(ok)toast('تم الحذف ✔');}
function renderSupRecs(){
const sr=$('supRecs');if(!sr)return;
if(!S.rec.length){sr.innerHTML=empty('لا يوجد');return;}
sr.innerHTML=[...S.rec].sort(byDate).slice(0,80).map(r=>{
const m=modelAny(r.mid);
const sizesTxt=Object.entries(r.sizes||{}).map(([s,q])=>`${s}:${q}`).join(' · ');
const img=m&&m.img?resolveImg(m.img):'';
const thumbHtml=img?`<img class="sup-rec-thumb" src="${img}" loading="lazy">`:`<div class="sup-rec-thumb ph">📦</div>`;
return `<div class="sup-rec-item">${thumbHtml}<div class="grow"><b>${esc(mName(r.mid))}</b>${sizesTxt?`<div class="muted sm">${sizesTxt}</div>`:''}<div class="muted sm">${esc(r.date)}</div></div><span class="chip ok">${r.qty}</span><button class="btn sm wa" onclick="waSupply(${r.id})" title="إرسال عبر واتساب">📱</button>${cap('del')?`<button class="ib del" onclick="delRec(${r.id})">🗑️</button>`:''}</div>`;
}).join('');
}
/* ==== Suppliers ==== */
function renderSuppliers(){
const sl=$('supList');if(!sl)return;
if(!S.suppliers.length){sl.innerHTML=empty('لا يوجد موردين');applyFeatureVisibility();return;}
sl.innerHTML=S.suppliers.map(s=>{
const ow=owed(s.id),t=sType(s),rating=s.rating||0;
const stars=feat('supplierRating')?('⭐'.repeat(Math.round(rating))||'—'):'';
const supModels=modelsOfSupAny(s.id).filter(m=>!m.deletedAt);
const stats=supplierSupplyStats(s.id);
const maxThumbs=5;
const clickable=cap('mfgEdit');
const thumbsHtml=supModels.slice(0,maxThumbs).map(m=>{
const img=m.img?resolveImg(m.img):'';
const onclickAttr=clickable?` onclick="editModel(${m.id})"`:'';
return img?`<img class="st-thumb" src="${img}" loading="lazy"${onclickAttr} title="${esc(m.name)}">`:`<div class="st-thumb ph"${onclickAttr} title="${esc(m.name)}">👗</div>`;
}).join('');
const moreHtml=supModels.length>maxThumbs?`<span class="st-more">+${supModels.length-maxThumbs} أخرى</span>`:'';
const thumbsSection=supModels.length?`<div class="supplier-thumbs">${thumbsHtml}${moreHtml}</div>`:'';
const remColor=stats.remaining>0?'#dc2626':'#15803d';
return `<div class="item">
<div class="ihead"><div class="avatar">${esc(s.name.charAt(0))}</div><div class="grow"><b>${esc(s.name)}</b><div class="muted sm">${TICON[t]} ${TYPES[t]} · ${esc(s.phone||'—')} · الموديلات: ${supModels.length}</div>${stars?`<div class="muted sm">${stars}</div>`:''}</div><span class="chip ${ow>=0?'warn':'ok'}">${ow>=0?'له '+money(ow):'دفعنا '+money(-ow)}</span></div>
${thumbsSection}
<div class="mstats">
<div><small>المستحق</small><b>${money(earned(s.id))}</b></div>
<div><small>المدفوع</small><b>${money(paidTo(s.id))}</b></div>
<div><small style="color:#15803d;font-weight:700">تم توريده لنا ✅</small><b style="color:#15803d;font-weight:800;font-size:20px">${stats.supplied}</b></div>
<div><small style="color:${remColor};font-weight:700">المتبقي للتوريد</small><b style="color:${remColor};font-weight:800;font-size:20px">${stats.remaining>0?'🔴 '+stats.remaining:'✅ 0'}</b></div>
</div>
<div class="acts">
${cap('supEdit')?`<button class="btn sm gh" onclick="walletForm(null,${s.id})">💰 دفعة</button><button class="btn sm gh" onclick="showSupplierPayments(${s.id})">📋 الدفعات</button>`:''}
<button class="btn sm gh" data-feat-btn="supplierStatement" onclick="supplierStatement(${s.id})">📄 كشف</button>
<button class="btn sm wa" data-feat-btn="supplierWA" onclick="sendSupReport(${s.id})">واتساب</button>
<button class="btn sm gh" data-feat-btn="supplierPO" onclick="purchaseOrder(${s.id})">🛒 أمر شراء</button>
${cap('supEdit')?`<button class="btn sm gh" onclick="supplierForm(${s.id})">✏️</button>`:''}
${cap('del')?`<button class="btn sm del" onclick="delSupplier(${s.id})">🗑️</button>`:''}
</div>
</div>`;
}).join('');
applyFeatureVisibility();
}


function supplierForm(id){
if(!cap('supEdit'))return toast('ليس لديك صلاحية','error');
const s=id?supOf(id):null;
if(id&&!s){toast('المورد غير موجود','error');return;}
const t=s?sType(s):'workshop';const ratingVal=s?(s.rating||0):0;
openForm(s?'تعديل مورد: '+s.name:'مورد جديد',`<div class="g">${fld('الاسم','🧑‍💼',`<input id="dName" value="${esc(s?s.name:'')}">`)}${fld('النوع','🏷️',`<select id="dType">${Object.entries(TYPES).map(([k,v])=>`<option value="${k}" ${k===t?'selected':''}>${v}</option>`).join('')}</select>`)}${fld('واتساب','📱',`<input id="dPhone" dir="ltr" value="${esc(s?s.phone:'')}">`)}${fld('التقييم','⭐',`<select id="dRating">${[0,1,2,3,4,5].map(r=>`<option value="${r}" ${ratingVal===r?'selected':''}>${'⭐'.repeat(r)||'بدون'}</option>`).join('')}</select>`)}${fld('الجودة','📝',`<input id="dQuality" value="${esc(s?.quality||'')}">`)}</div>`,async()=>{
const dN=$('dName');const name=dN?dN.value.trim():'';if(!name){toast('أدخل الاسم','warn');return false;}
const dP=$('dPhone'),dT=$('dType'),dR=$('dRating'),dQ=$('dQuality');
const phone=dP?dP.value.trim():'',type=dT?dT.value:'workshop',rating=Number(dR?dR.value:0)||0,quality=dQ?dQ.value.trim():'';
const ok=await commit(T=>{if(id){const x=T.suppliers.find(z=>z.id===id);if(x)Object.assign(x,{name,phone,type,rating,quality});}else T.suppliers.push({id:Date.now(),name,phone,type,rating,quality});},'supplier',s?'تعديل مورد':'مورد جديد',name);
if(ok)toast(s?'تم تعديل المورد ✔':'تمت الإضافة ✔ — ظهر في كل القوائم');
return ok;
});
}
async function delSupplier(id){
if(!can('suppliers')||!cap('del'))return;const s=supOf(id);if(!s)return;
if(!confirm(`حذف المورد "${s.name}"؟`))return;
const snapshot=JSON.stringify(S);
const ok=await commit(T=>{
T.suppliers=T.suppliers.filter(x=>x.id!==id);
T.models.forEach(m=>{if(m.sid===id)m.sid=0;if(m.fsid===id)m.fsid=0;if(m.co){['emb','ovh','lab','dye'].forEach(k=>{if(m.co[k]&&m.co[k].sid===id)m.co[k].sid=0;});}});
(T.archive||[]).forEach(m=>{if(m.sid===id)m.sid=0;if(m.fsid===id)m.fsid=0;if(m.co){['emb','ovh','lab','dye'].forEach(k=>{if(m.co[k]&&m.co[k].sid===id)m.co[k].sid=0;});}});
T.wallet=T.wallet.filter(w=>w.sid!==id);
T.fabrics=(T.fabrics||[]).map(f=>f.sid===id?{...f,sid:0}:f);
},'supplier','حذف مورد',s.name);
if(ok){toast('تم حذف المورد ✔');showUndoBar('تم حذف '+s.name,async()=>{S=JSON.parse(snapshot);saveLocal();refresh();await pushToCloud();toast('تم التراجع ✔');});}
}
function supplierStatement(sid){
const s=supOf(sid);if(!s)return;
const models=modelsOfSupAny(sid);
const stats=supplierSupplyStats(sid);
const seen=new Set();
const lines=models.flatMap(m=>{
const img=m.img?resolveImg(m.img):'';
const thumb=img?`<img class="sup-statement-thumb" src="${img}">`:`<span class="sup-statement-thumb ph">👗</span>`;
const req=modelTotal(m);
const del=m.sid===sid?Math.min(req,recsOf(m.id)):req;
const rem=m.sid===sid?Math.max(0,req-del):0;
return KS.filter(k=>bSid(m,k)===sid).map(k=>{
const first=!seen.has(m.id);
if(first)seen.add(m.id);
const delHtml=m.sid===sid?(first?`<span style="color:#15803d;font-weight:700">✅ ${del}</span>`:''):`<span class="muted">—</span>`;
const remHtml=m.sid===sid?(first?(rem>0?`<span style="color:#dc2626;font-weight:700">🔴 ${rem}</span>`:`<span style="color:#15803d;font-weight:700">✅ 0</span>`):''):`<span class="muted">—</span>`;
return [thumb+esc(m.name)+(m.deletedAt?' (محذوف)':''),BLK[k].label,first?req:'',delHtml,remHtml,money(blkTot(m,k))];
});
});
const wallets=S.wallet.filter(w=>w.sid===sid);
const remColor=stats.remaining>0?'#dc2626':'#15803d';
const html=`<h3>${esc(s.name)} — ${TYPES[sType(s)]}</h3>
<div class="kpis">
<div class="kpi" style="background:linear-gradient(135deg,#15803d,#14532d)">تم توريده لنا ✅<b>${stats.supplied} قطعة</b></div>
<div class="kpi" style="background:linear-gradient(135deg,${stats.remaining>0?'#dc2626,#991b1b':'#15803d,#14532d'})">المتبقي للتوريد<b style="color:${stats.remaining>0?'#fff':'#fff'}">${stats.remaining>0?'🔴 '+stats.remaining:'✅ 0'}</b></div>
</div>
<div class="kpis">
<div class="kpi">المستحق<b>${money(earned(sid))}</b></div>
<div class="kpi">المدفوع<b>${money(paidTo(sid))}</b></div>
<div class="kpi">المتبقي مالياً<b>${money(owed(sid))}</b></div>
</div>
${lines.length?`<h4 class="sub">البنود (تشمل الموديلات المحذوفة)</h4>`+tbl(['الموديل','البند','المطلوب','تم توريده ✅','المتبقي 🔴','المبلغ'],lines):''}
${wallets.length?`<h4 class="sub">الدفعات</h4>`+tbl(['التاريخ','النوع','المبلغ','ملاحظة'],wallets.sort(byDate).map(w=>[esc(w.date),w.type==='deposit'?'دفعة':'استرداد',money(w.amount),esc(w.note||'')])):''}`;
openForm('كشف حساب: '+s.name,html,null);
}
function purchaseOrder(sid){
const s=supOf(sid);if(!s)return;
openForm('أمر شراء — '+s.name,`<div class="g">${fld('الأمتار','📏',`<input id="poM" type="number" step="0.1">`)}${fld('السعر','💵',`<input id="poP" type="number">`)}${fld('ملاحظات','📝',`<input id="poN">`)}</div>`,()=>{
const poM=$('poM'),poP=$('poP'),poN=$('poN');
const meters=n(poM?poM.value:0),price=n(poP?poP.value:0),note=poN?poN.value.trim():'';
if(!(meters>0)){toast('أدخل الأمتار','warn');return false;}
const total=meters*price;
const num='PO-'+Date.now().toString().slice(-6);
const html=`<div style="font-family:inherit"><h2>أمر شراء ${num}</h2><p>المورد: ${esc(s.name)}</p><p>التاريخ: ${today()}</p><table><tr><th>المطلوب</th><th>السعر</th><th>الإجمالي</th></tr><tr><td>${meters} متر</td><td>${money(price)}</td><td>${money(total)}</td></tr></table>${note?'<p>ملاحظات: '+esc(note)+'</p>':''}</div>`;
openForm('أمر شراء',html,null);
const wa=`*${S.settings.storeName}*\nأمر شراء ${num}\nالمورد: ${s.name}\n${meters} متر × ${money(price)} = ${money(total)}${note?'\nملاحظات: '+note:''}`;
waSend({ phone: s.phone||'', text: wa });
return true;
});
}
function walletForm(id,fixedSid){
if(!cap('supEdit'))return toast('ليس لديك صلاحية','error');
const w=id?S.wallet.find(x=>x.id===id):null;
const sid=fixedSid!==undefined?fixedSid:(w?w.sid:(S.suppliers[0]?.id||0));
const supSel=`<select id="dSup">${S.suppliers.map(s=>`<option value="${s.id}" ${s.id===sid?'selected':''}>${esc(s.name)}</option>`).join('')}</select>`;
const delBtn=id&&cap('del')?`<button type="button" class="btn danger full mt" onclick="closeEd();setTimeout(()=>delWallet(${id}),150)">🗑️ حذف هذه الدفعة</button>`:'';
openForm(w?'تعديل حركة':'دفعة',`<div class="g">${fixedSid===undefined?fld('المورد','🤝',supSel):''}${fld('النوع','↕️',`<select id="dType"><option value="deposit" ${!w||w.type==='deposit'?'selected':''}>دفعة له</option><option value="withdraw" ${w&&w.type==='withdraw'?'selected':''}>استرداد</option></select>`)}${fld('المبلغ','💵',`<input id="dAmt" type="number" value="${w?w.amount:''}">`)}${fld('ملاحظة','📝',`<input id="dNote" value="${esc(w?w.note:'')}">`)}${fld('التاريخ','📅',`<input id="dDate" type="date" value="${w?w.date:today()}">`)}</div>`+delBtn,async()=>{
const dA=$('dAmt'),dT=$('dType'),dN=$('dNote'),dD=$('dDate'),dS=$('dSup');
const amount=n(dA?dA.value:0);if(!(amount>0)){toast('مبلغ صحيح','warn');return false;}
const sidv=fixedSid!==undefined?fixedSid:Number(dS?dS.value:0);if(!sidv){toast('اختار المورد','warn');return false;}
const rec={id:id||Date.now(),sid:sidv,type:dT?dT.value:'deposit',amount,note:dN?dN.value.trim():'',date:dD?dD.value||today():today()};
const ok=await commit(T=>{if(id){const i=T.wallet.findIndex(x=>x.id===id);T.wallet[i]=rec;}else T.wallet.push(rec);},'wallet','حركة مالية',`${sName(sidv)} — ${money(amount)}`);
if(ok)toast('تم الحفظ ✔');
return ok;
});
}
function showSupplierPayments(sid){
const s=supOf(sid);if(!s)return;
const wallets=S.wallet.filter(w=>w.sid===sid).sort(byDate);
let html=`<div class="kpis"><div class="kpi">المستحق<b>${money(earned(sid))}</b></div><div class="kpi">المدفوع<b>${money(paidTo(sid))}</b></div><div class="kpi">المتبقي<b>${money(owed(sid))}</b></div></div>`;
if(cap('supEdit')){html+=`<button type="button" class="btn full mt" onclick="closeEd();setTimeout(()=>walletForm(null,${sid}),150)">➕ إضافة دفعة جديدة</button>`;}
if(wallets.length){html+=`<h4 class="sub">📜 الدفعات (${wallets.length})</h4>`;html+=wallets.map(w=>`<div class="ev"><div class="evi">${w.type==='deposit'?'💰':'↩️'}</div><div class="grow"><b>${money(w.amount)}</b><div class="muted sm">${w.type==='deposit'?'دفعة له':'استرداد'} · ${esc(w.date)}${w.note?' · '+esc(w.note):''}</div></div>${cap('supEdit')?`<button class="ib" onclick="closeEd();setTimeout(()=>walletForm(${w.id}),150)" title="تعديل">✏️</button>`:''}${cap('del')?`<button class="ib del" onclick="delWallet(${w.id})" title="حذف">🗑️</button>`:''}</div>`).join('');}
else{html+=empty('لا توجد دفعات مسجلة');}
openForm('💰 دفعات المورد: '+s.name,html,null);
}
async function delWallet(id){
if(!cap('del'))return toast('ليس لديك صلاحية','error');
const w=S.wallet.find(x=>x.id===id);
if(!w||!confirm('حذف الدفعة؟'))return;
const sid=w.sid;
const ok=await commit(T=>{T.wallet=T.wallet.filter(x=>x.id!==id);},'wallet','حذف دفعة',money(w.amount));
if(ok){toast('تم الحذف ✔');setTimeout(()=>showSupplierPayments(sid),200);}
}
function sendSupReport(sid){
const s=supOf(sid);if(!s)return;
const num=(s.phone||'').replace(/\D/g,'');
const models=modelsOfSupAny(sid);
const lines=models.flatMap(m=>KS.filter(k=>bSid(m,k)===sid).map(k=>`• ${m.name}${m.deletedAt?' (محذوف)':''} — ${BLK[k].label}: ${money(blkTot(m,k))}`));
const txt=`*${S.settings.storeName}*\n*${s.name}*\n\nالمستحق: ${money(earned(sid))}\nالمدفوع: ${money(paidTo(sid))}\n*المتبقي: ${money(owed(sid))}*\n\n${lines.slice(0,15).join('\n')}`;
waSend({ phone: num, text: txt, cardType: 'supplier', cardData: sid });
}
/* ==== واتساب سجل التوريد ==== */
function waSupply(id){
const r=S.rec.find(x=>x.id===id);
if(!r)return;
const m=modelAny(r.mid);
const sizesTxt=Object.entries(r.sizes||{}).map(([s,q])=>`${s}: ${q}`).join(' · ');
const phone=(m&&m.sid&&supOf(m.sid)?(supOf(m.sid).phone||''):'').replace(/\D/g,'');
const txt=`*${S.settings.storeName}*\nتوريد: ${m?.name||mName(r.mid)}\nالكمية: ${r.qty} قطعة\n${sizesTxt?'المقاسات: '+sizesTxt+'\n':''}التاريخ: ${r.date}`;
waSend({
phone,
text: txt,
cardType: m?'model':null,
cardData: m||null,
image: m?.img||null
});
}
/* ==== المبيعات ==== */
function fillPrice(){
const sM=$('sMod');if(!sM)return;
const m=modelOf(Number(sM.value));
const sP=$('sPrice');if(sP&&m)sP.value=Math.round(m.price);
fillSizeOptions();
}
function fillSizeOptions(){
const sM=$('sMod');if(!sM)return;
const m=modelOf(Number(sM.value));
const sel=$('sSize');if(!sel)return;
if(!m){sel.innerHTML='<option value="">—</option>';return;}
const sizes=Object.keys(mSizes(m));
if(!sizes.length){sel.innerHTML='<option value="">— بدون مقاسات —</option>';return;}
sel.innerHTML=sizes.map(sz=>{
const st=sizeStock(m,sz);
return `<option value="${sz}">${sz} (${st} متاح)</option>`;
}).join('');
}
async function addSale(){
if(!can('sales')||!cap('sale'))return toast('ليس لديك صلاحية','error');
const sM=$('sMod'),sQ=$('sQty'),sP=$('sPrice'),sD=$('sDisc'),sS=$('sSize'),sC=$('sCust'),sDt=$('sDate');
if(!sM)return;
const mid=Number(sM.value),q=n(sQ?sQ.value:0),p=n(sP?sP.value:0),disc=n(sD?sD.value:0);
const size=sS?sS.value:'';
if(!mid)return toast('اختار موديل','warn');
const m=modelOf(mid);
if(!(q>0))return toast('كمية صحيحة','warn');
if(size&&q>sizeStock(m,size))return toast(`مقاس ${size} متاح ${sizeStock(m,size)} فقط`,'error');
if(!size&&q>inWh(m))return toast(`المتاح ${inWh(m)} فقط`,'error');
const cust=sC?sC.value.trim():'',date=sDt?sDt.value||today():today();
const no=numSeq('INV');
const ok=await commit(T=>{T.sales.push({id:Date.now(),mid,qty:q,price:p,cust,date,no,disc,size});},'sale','فاتورة',`${no} — ${m.name}${size?' ['+size+']':''} × ${q}`);
if(ok){
const s=S.sales.find(x=>x.no===no);
if(s&&feat('printInvoiceAuto'))printInvoice(s.id);
if(sC)sC.value='';if(sQ)sQ.value=1;if(sD)sD.value=0;
toast('تم الحفظ ✔ — الفاتورة '+no);
}
}
function invoiceHTML(s){
const m=modelOf(s.mid);
const disc=s.disc||0;const total=s.qty*s.price*(1-disc/100);
return `<div style="font-family:inherit;max-width:420px">
<div style="text-align:center;border-bottom:2px solid #7a1f3d;padding-bottom:10px;margin-bottom:10px">
${S.settings.logo?`<img src="${resolveImg(S.settings.logo)}" style="height:60px">`:''}
<h2 style="margin:6px 0;color:#7a1f3d">${esc(S.settings.storeName)}</h2>
<div style="font-size:12px">فاتورة ${esc(s.no||'—')}</div>
</div>
<div style="font-size:13px">
<p>التاريخ: ${esc(s.date)}</p>
<p>العميل: ${esc(s.cust||'—')}</p>
</div>
<table style="margin-top:10px">
<tr><th>الموديل</th><th>المقاس</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr>
<tr><td>${esc(m?.name||'—')}</td><td>${esc(s.size||'—')}</td><td>${s.qty}</td><td>${money(s.price)}</td><td>${money(s.qty*s.price)}</td></tr>
</table>
${disc?`<p style="text-align:left;margin-top:6px">خصم: ${disc}% (${money(s.qty*s.price*disc/100)})</p>`:''}
<h3 style="text-align:left;color:#7a1f3d">الإجمالي: ${money(total)}</h3>
<p style="text-align:center;font-size:11px;margin-top:12px;color:#666">شكراً لتعاملكم معنا 🌸</p>
</div>`;
}
function printInvoice(id){const s=S.sales.find(x=>x.id===id);if(!s)return;printHTML('فاتورة '+(s.no||''),invoiceHTML(s));}
function waInvoice(id){
const s=S.sales.find(x=>x.id===id);if(!s)return;
const m=modelOf(s.mid);
const disc=s.disc||0,total=s.qty*s.price*(1-disc/100);
const cust=(S.customers||[]).find(c=>c.name===s.cust);
const num=cust?((cust.phone||'').replace(/\D/g,'')):'';
const txt=`*${S.settings.storeName}*\nفاتورة: ${s.no}\nالتاريخ: ${s.date}\nالموديل: ${m?.name||'—'}${s.size?' مقاس '+s.size:''}\nالكمية: ${s.qty}\nالإجمالي: ${money(total)}\nشكراً 🌸`;
waSend({ phone:num, text: txt, cardType: 'invoice', cardData: s, image: m?.img || null });
}
async function delSale(id){
if(!can('sales')||!cap('del'))return;const s=S.sales.find(x=>x.id===id);if(!s||!confirm('حذف؟'))return;
const snapshot=JSON.stringify(S);
const ok=await commit(T=>{T.sales=T.sales.filter(x=>x.id!==id);},'sale','حذف فاتورة',mName(s.mid));
if(ok)showUndoBar('تم حذف الفاتورة',async()=>{S=JSON.parse(snapshot);saveLocal();refresh();await pushToCloud();toast('تم التراجع ✔');});
}
function renderSales(){
const st=$('salesTbl');
if(st)st.innerHTML=S.sales.length?tbl(['رقم','التاريخ','الموديل','المقاس','العميل','الكمية','الإجمالي',''],[...S.sales].sort(byDate).slice(0,100).map(s=>{
const disc=s.disc||0;const total=s.qty*s.price*(1-disc/100);
return [
esc(s.no||'—'),esc(s.date),esc(mName(s.mid)),esc(s.size||'—'),esc(s.cust||'-'),s.qty,money(total),
`<div class="row" style="justify-content:center;gap:3px;flex-wrap:nowrap">
<button class="ib" onclick="printInvoice(${s.id})">🖨️</button>
<button class="ib" onclick="waInvoice(${s.id})">📱</button>
${cap('del')?`<button class="ib del" onclick="delSale(${s.id})">🗑️</button>`:''}
</div>`
];
})):empty('لا فواتير');
const cl=$('custList');
if(cl){
const custs=[...new Set([...(S.customers||[]).map(c=>c.name),...S.sales.map(s=>s.cust)].filter(Boolean))];
cl.innerHTML=custs.map(c=>`<option value="${esc(c)}">`).join('');
}
}

/* ==== الشحن ==== */
async function addShip(){
if(!cap('ship'))return toast('ليس لديك صلاحية','error');
const shC=$('shCust'),shP=$('shPhone'),shA=$('shAddr'),shCa=$('shCarrier'),shT=$('shTrack'),shCo=$('shCost'),shSt=$('shStatus');
if(!shC)return;
const cust=shC.value.trim(),phone=shP?shP.value.trim():'',addr=shA?shA.value.trim():'';
const carrier=shCa?shCa.value.trim():'',track=shT?shT.value.trim():'';
const cost=n(shCo?shCo.value:0),status=shSt?shSt.value:'new';
if(!cust)return toast('أدخل اسم العميل','warn');
const no=shipSeq();
const ok=await commit(T=>{
T.shipments.push({id:Date.now(),no,cust,phone,addr,carrier,track,cost,status,date:today()});
},'shipping','شحن جديد',`${no} — ${cust}`);
if(ok){
['shCust','shPhone','shAddr','shCarrier','shTrack','shCost'].forEach(id=>{const e=$(id);if(e)e.value='';});
if(shSt)shSt.value='new';toast('تم إضافة الطلب '+no+' ✔');
}
}
async function delShip(id){
if(!cap('del'))return;const s=S.shipments.find(x=>x.id===id);if(!s||!confirm('حذف؟'))return;
const ok=await commit(T=>{T.shipments=T.shipments.filter(x=>x.id!==id);},'shipping','حذف شحن',s.no);
if(ok)toast('تم الحذف ✔');
}
function shipStatusForm(id){
if(!cap('ship'))return toast('ليس لديك صلاحية','error');
const s=S.shipments.find(x=>x.id===id);if(!s)return;
openForm('تحديث حالة الشحنة '+s.no,`<div class="g">
${fld('الحالة','📦',`<select id="ssStatus">${Object.entries(SHIP_STATUS).map(([k,v])=>`<option value="${k}" ${s.status===k?'selected':''}>${v}</option>`).join('')}</select>`)}
${fld('شركة الشحن','🚛',`<input id="ssCarrier" value="${esc(s.carrier||'')}">`)}
${fld('رقم التتبع','🔢',`<input id="ssTrack" value="${esc(s.track||'')}">`)}
${fld('تكلفة الشحن','💵',`<input id="ssCost" type="number" value="${s.cost||0}">`)}
</div>`,async()=>{
const ssS=$('ssStatus'),ssCa=$('ssCarrier'),ssT=$('ssTrack'),ssCo=$('ssCost');
const st=ssS?ssS.value:'new',car=ssCa?ssCa.value.trim():'',tr=ssT?ssT.value.trim():'',cost=n(ssCo?ssCo.value:0);
return await commit(T=>{const x=T.shipments.find(z=>z.id===id);Object.assign(x,{status:st,carrier:car,track:tr,cost});},'shipping','تحديث شحن',s.no);
});
}
function renderShipments(){
const sl=$('shipList');if(!sl)return;
sl.innerHTML=S.shipments.length?[...S.shipments].sort((a,b)=>b.id-a.id).map(s=>`<div class="ev">
<div class="evi">🚚</div>
<div class="grow">
<b>${esc(s.no)} — ${esc(s.cust)}</b>
<div class="muted sm">${esc(s.phone||'—')} · ${esc(s.addr||'—')}</div>
<div class="muted sm">${esc(s.carrier||'—')}${s.track?' · #'+esc(s.track):''} · ${money(s.cost||0)}</div>
</div>
<span class="chip ${s.status==='delivered'?'ok':s.status==='shipped'?'warn':''}">${SHIP_STATUS[s.status]}</span>
<div class="acts">
${cap('ship')?`<button class="btn sm gh" onclick="shipStatusForm(${s.id})">✏️</button>`:''}
<button class="btn sm wa" onclick="waShip(${s.id})">📱</button>
${cap('del')?`<button class="btn sm del" onclick="delShip(${s.id})">🗑️</button>`:''}
</div>
</div>`).join(''):empty('لا طلبات شحن بعد');
}
function waShip(id){
const s=S.shipments.find(x=>x.id===id);if(!s)return;
const txt=`*${S.settings.storeName}*\nطلب شحن: ${s.no}\nالعميل: ${s.cust}\nالحالة: ${SHIP_STATUS[s.status]}\n${s.carrier?'الشحن: '+s.carrier+'\n':''}${s.track?'رقم التتبع: '+s.track+'\n':''}${s.cost?'التكلفة: '+money(s.cost):''}`;
const num=(s.phone||'').replace(/\D/g,'');
waSend({ phone:num, text: txt, cardType: 'shipping', cardData: s });
}

/* ==== العملاء CRM ==== */
function renderCustomers(){
const cl=$('custList2');if(!cl)return;
const byCust={};
(S.customers||[]).forEach(c=>{byCust[c.name]={name:c.name,phone:c.phone||'',notes:c.notes||'',count:0,total:0,last:''};});
S.sales.forEach(s=>{const c=s.cust||'—';if(!byCust[c])byCust[c]={name:c,phone:'',notes:'',count:0,total:0,last:''};byCust[c].count++;byCust[c].total+=s.qty*s.price*(1-(s.disc||0)/100);if(!byCust[c].last||s.date>byCust[c].last)byCust[c].last=s.date;});
const list=Object.values(byCust).sort((a,b)=>b.total-a.total);
cl.innerHTML=list.length?list.map(c=>`<div class="item">
<div class="ihead"><div class="avatar">${esc(c.name.charAt(0))}</div><div class="grow"><b>${esc(c.name)}</b><div class="muted sm">${c.phone?('📱 '+esc(c.phone)):'لا هاتف'} · آخر عملية: ${esc(c.last||'—')}</div>${c.notes?`<div class="muted sm">📝 ${esc(c.notes)}</div>`:''}</div></div>
<div class="kpis"><div class="kpi">الفواتير<b>${c.count}</b></div><div class="kpi">الإجمالي<b>${money(c.total)}</b></div></div>
<div class="acts">
${cap('cust')?`<button class="btn sm gh" onclick="customerForm('${esc(c.name)}')">✏️ تعديل</button>`:''}
<button class="btn sm wa" onclick="waCustomer('${esc(c.name)}')">📱 واتساب</button>
<button class="btn sm gh" onclick="custStatement('${esc(c.name)}')">📄 كشف</button>
${cap('del')?`<button class="btn sm del" onclick="delCustomer('${esc(c.name)}')">🗑️ حذف</button>`:''}
</div>
</div>`).join(''):empty('لا عملاء بعد — أضف عميلاً من النموذج بالأعلى');
}
function quickAddCustomer(){
if(!cap('cust'))return toast('ليس لديك صلاحية','error');
const qN=$('qcName'),qP=$('qcPhone'),qNo=$('qcNotes');
if(!qN)return;
const name=qN.value.trim();if(!name){toast('أدخل اسم العميل','warn');return;}
if((S.customers||[]).some(x=>x.name===name)){toast('العميل موجود','warn');return;}
const phone=qP?qP.value.trim():'',notes=qNo?qNo.value.trim():'';
commit(T=>{T.customers=T.customers||[];T.customers.push({id:Date.now(),name,phone,notes});},'customer','عميل جديد',name);
qN.value='';if(qP)qP.value='';if(qNo)qNo.value='';
toast('تمت الإضافة ✔ — ظهر في الفواتير والشحن والبحث');
}
function customerForm(name){
if(!cap('cust'))return toast('ليس لديك صلاحية','error');
const c=(S.customers||[]).find(x=>x.name===name)||null;
openForm(c?'تعديل عميل: '+c.name:'عميل جديد',`<div class="g">
${fld('الاسم','👤',`<input id="cName" value="${esc(c?c.name:'')}">`)}
${fld('الهاتف / واتساب','📱',`<input id="cPhone" dir="ltr" value="${esc(c?(c.phone||''):'')}">`)}
${fld('ملاحظات','📝',`<input id="cNotes" value="${esc(c?(c.notes||''):'')}">`)}
</div>`,async()=>{
const cN=$('cName'),cP=$('cPhone'),cNo=$('cNotes');
const nm=cN?cN.value.trim():'';if(!nm){toast('أدخل الاسم','warn');return false;}
const phone=cP?cP.value.trim():'',notes=cNo?cNo.value.trim():'';
const ok=await commit(T=>{
T.customers=T.customers||[];
if(c&&nm!==c.name)T.sales.forEach(s=>{if(s.cust===c.name)s.cust=nm;});
const x=T.customers.find(z=>z.name===(c?c.name:nm));
if(x)Object.assign(x,{name:nm,phone,notes});else T.customers.push({id:Date.now(),name:nm,phone,notes});
},'customer',c?'تعديل عميل':'عميل جديد',nm);
if(ok)toast('تم الحفظ ✔ — ظهر في كل القوائم');
return ok;
});
}
function delCustomer(name){if(!cap('del'))return;if(!confirm('حذف العميل '+name+'؟ (لن تُحذف فواتيره)'))return;commit(T=>{T.customers=(T.customers||[]).filter(x=>x.name!==name);},'customer','حذف عميل',name);toast('تم الحذف');}
function waCustomer(name){
const c=(S.customers||[]).find(x=>x.name===name);
const num=((c&&c.phone)||'').replace(/\D/g,'');
const total=S.sales.filter(s=>s.cust===name).reduce((a,s)=>a+s.qty*s.price*(1-(s.disc||0)/100),0);
waSend({ phone:num, text:`*${S.settings.storeName}*\nالعميل: ${name}\nإجمالي التعاملات: ${money(total)}`, cardType: 'customer', cardData: name });
}
function custStatement(name){const sales=S.sales.filter(s=>s.cust===name).sort(byDate);openForm('كشف حساب: '+name,`<div class="kpis"><div class="kpi">الفواتير<b>${sales.length}</b></div><div class="kpi">الإجمالي<b>${money(sales.reduce((a,s)=>a+s.qty*s.price*(1-(s.disc||0)/100),0))}</b></div></div>`+(sales.length?tbl(['التاريخ','الفاتورة','الموديل','الكمية','الإجمالي'],sales.map(s=>[esc(s.date),esc(s.no||'—'),esc(mName(s.mid)),s.qty,money(s.qty*s.price*(1-(s.disc||0)/100))])):empty('لا فواتير')),null);}

/* ==== العروض ==== */
function addCoupon(){
if(!cap('offer'))return toast('ليس لديك صلاحية','error');
const cpC=$('cpCode'),cpP=$('cpPct'),cpE=$('cpExp');
if(!cpC||!cpP)return;
const code=cpC.value.trim().toUpperCase(),pct=n(cpP.value),exp=cpE?cpE.value:'';
if(!code||!pct){toast('أدخل الكود والنسبة','warn');return;}
commit(T=>{T.coupons.push({id:Date.now(),code,pct,exp});},'coupon','كوبون جديد',code);
cpC.value='';cpP.value='';toast('تمت الإضافة ✔');
}
function delCoupon(id){if(!cap('del'))return;if(!confirm('حذف؟'))return;commit(T=>{T.coupons=T.coupons.filter(x=>x.id!==id);},'coupon','حذف كوبون');toast('تم الحذف');}
function renderCoupons(){
const cl=$('couponsList');if(!cl)return;
cl.innerHTML=S.coupons.length?tbl(['الكود','الخصم','الانتهاء',''],[...S.coupons].map(c=>[
`<span class="coupon-badge">${esc(c.code)}</span>`,c.pct+'%',esc(c.exp||'—'),
cap('del')?`<button class="ib del" onclick="delCoupon(${c.id})">🗑️</button>`:''
])):empty('لا كوبونات');
}
function printCatalog(){
const html=S.models.map(m=>`<div style="page-break-inside:avoid;display:flex;gap:12px;border:1px solid #ccc;border-radius:12px;padding:12px;margin-bottom:12px">
${m.img?`<img src="${resolveImg(m.img)}" style="width:120px;height:140px;object-fit:cover;border-radius:8px">`:''}
<div style="flex:1"><h3 style="margin:0 0 6px">${esc(m.name)}</h3><p>السعر: <b>${money(m.price)}</b></p><p>المقاسات: ${esc(Object.keys(mSizes(m)).join('، ')||'—')}</p>${m.colors?`<p>الألوان: ${esc(m.colors)}</p>`:''}
<p style="color:#666;font-size:12px">المتاح: ${inWh(m)} قطعة</p></div>
</div>`).join('');
printHTML('كتالوج '+S.settings.storeName,html||'لا موديلات');
toast('جاهز للطباعة');
}
function shareCatalogWA(){
const lines=S.models.map(m=>`• ${m.name} — ${money(m.price)}${m.sizes?' ['+Object.keys(mSizes(m)).join(',')+']':''}`).join('\n');
waSend({ text:`*${S.settings.storeName}*\nكتالوج\n\n${lines||'لا موديلات'}\n\nللطلب تواصل معنا 🌸`, cardType: 'catalog' });
}
function renderCatalogPreview(){
const cp=$('catalogPreview');if(!cp)return;
cp.innerHTML=S.models.slice(0,6).map(m=>`<div class="catalog-card">
${m.img?`<img src="${resolveImg(m.img)}">`:`<div class="ph" style="height:130px;display:flex;align-items:center;justify-content:center;font-size:40px;background:var(--line);border-radius:10px">👗</div>`}
<b>${esc(m.name)}</b><span class="muted sm">${money(m.price)}</span>
</div>`).join('')||empty('لا موديلات');
}

/* ==== التقارير ==== */
function renderReports(){
const fF=$('fFrom'),fT=$('fTo');
const from=fF?fF.value:'',to=fT?fT.value:'';
const inR=d=>(!from||d>=from)&&(!to||d<=to);
const sales=S.sales.filter(s=>inR(s.date));
const rev=sales.reduce((a,s)=>a+s.qty*s.price*(1-(s.disc||0)/100),0);
const qty=sales.reduce((a,s)=>a+s.qty,0);
const wh=S.models.reduce((a,m)=>a+inWh(m),0),atS=S.models.reduce((a,m)=>a+atSup(m),0);
const due=S.suppliers.reduce((a,s)=>a+Math.max(0,owed(s.id)),0);
const shipCost=S.shipments.filter(x=>inR(x.date)).reduce((a,x)=>a+(x.cost||0),0);
const rk=$('repKpis');
if(rk)rk.innerHTML=[['الإيرادات',money(rev)],['المباع',qty],['الفواتير',sales.length],['بالمخزن',wh],['عند الموردين',atS],['مستحق',money(due)],['تكلفة الشحن',money(shipCost)]].map(([l,v])=>`<div class="kpi">${l}<b>${v}</b></div>`).join('');
const days={};sales.forEach(s=>days[s.date]=(days[s.date]||0)+s.qty*s.price*(1-(s.disc||0)/100));
const labels=Object.keys(days).sort();
const ch=$('chart');
if(window.Chart&&ch){if(chart)chart.destroy();chart=new Chart(ch,{type:'bar',data:{labels,datasets:[{label:'الإيرادات',data:labels.map(k=>days[k]),backgroundColor:'#7a1f3d',borderRadius:10}]},options:{plugins:{legend:{display:false}},scales:{y:{beginAtZero:true}}}});}
const rm=$('repModels');if(rm)rm.innerHTML=S.models.length?tbl(['الموديل','الإجمالي','موصّل','بالمخزن','المباع'],S.models.map(m=>[esc(m.name),modelTotal(m),delivered(m),inWh(m),sold(m)])):empty('لا يوجد');
const sizeStats={};
S.sales.filter(s=>inR(s.date)).forEach(s=>{
const k=(s.size||'—');if(!sizeStats[k])sizeStats[k]={qty:0,rev:0};
sizeStats[k].qty+=s.qty;sizeStats[k].rev+=s.qty*s.price*(1-(s.disc||0)/100);
});
const szRows=Object.entries(sizeStats).sort((a,b)=>b[1].qty-a[1].qty).map(([k,v])=>[k,v.qty,money(v.rev)]);
const rs=$('repSizes');if(rs)rs.innerHTML=szRows.length?tbl(['المقاس','الكمية','الإيرادات'],szRows):empty('لا يوجد');
const ships=S.shipments.filter(x=>inR(x.date));
const rsh=$('repShipping');if(rsh)rsh.innerHTML=ships.length?tbl(['رقم','العميل','الحالة','التكلفة'],ships.map(x=>[esc(x.no||'—'),esc(x.cust),SHIP_STATUS[x.status]||x.status,money(x.cost||0)])):empty('لا يوجد');
const rSu=$('repSup');if(rSu)rSu.innerHTML=S.suppliers.length?tbl(['المورد','المستحق','المدفوع','المتبقي'],S.suppliers.map(s=>[esc(s.name),money(earned(s.id)),money(paidTo(s.id)),money(owed(s.id))])):empty('لا يوجد');
const profitRows=S.models.map(m=>{
const q=sold(m);const rev=q*m.price;const cost=q*m.per;const profit=rev-cost;
return [esc(m.name),q,money(rev),money(cost),`<b class="${profit<0?'neg':'okTxt'}">${money(profit)}</b>`];
});
const rP=$('repProfit');if(rP)rP.innerHTML=profitRows.length?tbl(['الموديل','المباع','الإيراد','التكلفة','الربح'],profitRows):empty('لا يوجد');
}
function exportCSV(){
const rows=[['التاريخ','رقم الفاتورة','الموديل','المقاس','العميل','الكمية','السعر','الخصم%','الإجمالي']];
S.sales.forEach(s=>{const disc=s.disc||0;const tot=s.qty*s.price*(1-disc/100);rows.push([s.date,s.no||'',mName(s.mid),s.size||'',s.cust||'',s.qty,s.price,disc,tot]);});
const csv='\uFEFF'+rows.map(r=>r.map(x=>`"${String(x).replace(/"/g,'""')}"`).join(',')).join('\n');
const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='sales-'+today()+'.csv';a.click();
toast('تم تصدير Excel ✔');
}
function sendGeneralReport(){
const txt=`*${S.settings.storeName}*\nتقرير عام — ${today()}\n\n${S.models.map(m=>`• ${m.name}: بالمخزن ${inWh(m)}`).join('\n')}`;
waSend({ text: txt });
}
function printGeneralReport(){const rk=$('repKpis'),rm=$('repModels'),rSu=$('repSup');printHTML('التقرير',(rk?rk.outerHTML:'')+(rm?rm.outerHTML:'')+(rSu?rSu.outerHTML:''));}

/* ==== السجل ==== */
const LOG_TYPES=[['all','الكل'],['model','التصنيع'],['fabric','القماش'],['supply','التوريد'],['supplier','الموردين'],['wallet','الأموال'],['sale','المبيعات'],['shipping','الشحن'],['coupon','الكوبونات'],['customer','العملاء'],['auth','الدخول'],['setting','الإعدادات']];
const ICON={model:'🧵',fabric:'🧶',supply:'📦',supplier:'🤝',sale:'🛒',shipping:'🚚',wallet:'💰',coupon:'🏷️',auth:'🔐',setting:'⚙️',user:'👤',customer:'👥'};
function renderLogs(){
const lc=$('logChips');
if(lc)lc.innerHTML=LOG_TYPES.map(([k,l])=>`<button class="${logFilter===k?'on':''}" onclick="setLogFilter('${k}')">${l}</button>`).join('');
const list=S.logs.filter(l=>(logFilter==='all'||l.type===logFilter)&&(!logQ||(l.action+' '+l.details).includes(logQ)));
const ll=$('logList');
if(ll)ll.innerHTML=list.length?list.slice(0,200).map(l=>`<div class="ev"><div class="evi">${ICON[l.type]||'📝'}</div><div class="grow"><b>${esc(l.action)}</b><div class="muted sm">${esc(l.details)}</div><div class="muted sm">${esc(l.user)} · ${esc(l.t)}</div></div></div>`).join(''):empty('لا يوجد');
}
function setLogFilter(k){logFilter=k;renderLogs();}

/* ==== البحث الشامل ==== */
function openSearch(){const sb=$('searchBox');if(sb)sb.classList.add('on');const si=$('searchInput');if(si)si.value='';const sr=$('searchResults');if(sr)sr.innerHTML='<div class="empty">اكتب للبحث...</div>';setTimeout(()=>{const si=$('searchInput');if(si)si.focus();},80);}
function closeSearch(){const sb=$('searchBox');if(sb)sb.classList.remove('on');}
function runSearch(q){
q=q.trim().toLowerCase();
const sr=$('searchResults');if(!sr)return;
if(!q){sr.innerHTML='<div class="empty">اكتب للبحث...</div>';return;}
const results=[];
S.models.forEach(m=>{if(m.name.toLowerCase().includes(q))results.push({t:'موديل',n:m.name,d:money(m.price),go:()=>{showPage('manufacturing');setTimeout(()=>editModel(m.id),100);}});});
S.suppliers.forEach(s=>{if(s.name.toLowerCase().includes(q))results.push({t:'مورد',n:s.name,d:TYPES[sType(s)],go:()=>{showPage('suppliers');}});});
S.sales.forEach(s=>{if((s.no||'').toLowerCase().includes(q)||(s.cust||'').toLowerCase().includes(q))results.push({t:'فاتورة',n:s.no||'—',d:(s.cust||'—')+' — '+mName(s.mid),go:()=>{showPage('sales');setTimeout(()=>printInvoice(s.id),200);}});});
S.shipments.forEach(x=>{if((x.no||'').toLowerCase().includes(q)||(x.cust||'').toLowerCase().includes(q))results.push({t:'شحن',n:x.no||'—',d:x.cust,go:()=>showPage('shipping')});});
(S.fabrics||[]).forEach(f=>{if(f.name.toLowerCase().includes(q))results.push({t:'قماش',n:f.name,d:f.meters+'م',go:()=>showPage('fabric')});});
S.coupons.forEach(c=>{if(c.code.toLowerCase().includes(q))results.push({t:'كوبون',n:c.code,d:c.pct+'%',go:()=>showPage('offers')});});
(S.customers||[]).forEach(c=>{if(c.name.toLowerCase().includes(q))results.push({t:'عميل',n:c.name,d:c.phone||'',go:()=>showPage('customers')});});
sr.innerHTML=results.length?results.slice(0,30).map((r,i)=>`<div class="sr-item" onclick="goSearch(${i})"><span class="chip xs">${r.t}</span><div class="grow"><b>${esc(r.n)}</b><div class="muted sm">${esc(r.d)}</div></div></div>`).join(''):'<div class="empty">لا نتائج</div>';
window.__sr=results;
}
function goSearch(i){const r=(window.__sr||[])[i];if(!r)return;closeSearch();if(r.go)r.go();}

/* ==== نوافذ ==== */
function openForm(title,body,onSave){const et=$('edTitle');if(et)et.textContent=title;const eb=$('edBody');if(eb)eb.innerHTML=body;formSave=onSave;const es=$('edSave');if(es)es.style.display=onSave?'':'none';const ed=$('edDlg');if(ed)ed.showModal();}
function closeEd(){const ed=$('edDlg');if(ed)ed.close();}
async function submitForm(){if(formSave){const ok=await formSave();if(ok!==false)closeEd();}}

/* ==== SQL Helper ==== */
function showSqlHelper(){
const ta=$('sqlScript');
if(ta){
ta.value = (typeof SQL_CREATE_TABLE !== 'undefined' && SQL_CREATE_TABLE)
  ? SQL_CREATE_TABLE
  : `-- لم يتم العثور على السكربت في config.js
-- افتح config.js وانسخ قيمة SQL_CREATE_TABLE
-- أو نفذ يدوياً من Supabase SQL Editor:
CREATE TABLE IF NOT EXISTS public.store_data (store_id TEXT PRIMARY KEY, data JSONB NOT NULL DEFAULT '{}'::jsonb, updated_at TIMESTAMPTZ DEFAULT now());
INSERT INTO storage.buckets (id, name, public) VALUES ('backups','backups',true) ON CONFLICT (id) DO UPDATE SET public=true;
INSERT INTO storage.buckets (id, name, public) VALUES ('images','images',true) ON CONFLICT (id) DO UPDATE SET public=true;`;
}
const dlg=$('sqlDlg');if(dlg)dlg.showModal();
}
function closeSql(){const dlg=$('sqlDlg');if(dlg)dlg.close();}
async function copySqlScript(){
const ta=$('sqlScript');if(!ta)return;
try{
if(navigator.clipboard&&navigator.clipboard.writeText){
await navigator.clipboard.writeText(ta.value);
toast('تم نسخ السكربت ✔ — الصقه في SQL Editor','success');
} else {
ta.select();
document.execCommand('copy');
toast('تم نسخ السكربت ✔','success');
}
}catch(e){
ta.select();
try{document.execCommand('copy');toast('تم نسخ السكربت ✔','success');}catch(x){toast('انسخ يدوياً: Ctrl+C','warn');}
}
}

/* ==== النسخ السحابي ==== */
async function uploadCloudBackup(){
if(!cap('backup'))return toast('ليس لديك صلاحية','error');
if(!sb)return toast('لا يوجد اتصال','error');
if(!navigator.onLine)return toast('لا إنترنت','warn');
const ts=new Date().toISOString().replace(/[:.]/g,'-');
const path=`store-${ts}.json`;
const doUpload=async()=>{
const blob=new Blob([JSON.stringify(S)],{type:'application/json'});
return await sb.storage.from('backups').upload(path,blob,{contentType:'application/json',upsert:false});
};
try{
setSyncBadge('syncing');
let r=await doUpload();
if(r.error&&/not found|doesn't exist|bucket/i.test(r.error.message||'')){
/* محاولة إنشاء الـ bucket مرة تانية */
try{await sb.storage.createBucket('backups',{public:true});}catch(e){}
r=await doUpload();
}
if(r.error){
const msg=(r.error.message||'').toLowerCase();
if(msg.includes('bucket') || msg.includes('not found')){
toast('⚠️ الـ bucket مش موجود — اضغط زر "🔧 إعداد Supabase"','error');
showSqlHelper();
} else {
toast('فشل الرفع: '+r.error.message,'error');
}
throw r.error;
}
toast('تم رفع النسخة للسحابة ✔');
addLog('setting','نسخة سحابية',path);
setSyncBadge('synced');
loadCloudBackups();
}catch(e){
console.error(e);
if(!/bucket/i.test(e.message||'')){
toast('فشل الرفع — جرّب زر 🔧 إعداد Supabase','error');
}
setSyncBadge('error');
}
}
async function loadCloudBackups(){
const box=$('cloudSnaps');if(!box)return;
if(!sb){box.innerHTML=empty('لا يوجد اتصال');return;}
try{
box.innerHTML='<div class="muted sm">جارٍ التحميل...</div>';
const {data,error}=await sb.storage.from('backups').list('',{limit:30,sortBy:{column:'created_at',order:'desc'}});
if(error){
if(/bucket|not found/i.test(error.message||'')){
box.innerHTML=`<div class="empty">⚠️ الـ bucket مش موجود بعد<br><button class="btn sm gh mt" onclick="showSqlHelper()">🔧 إعداد Supabase</button></div>`;
return;
}
throw error;
}
const files=(data||[]).filter(f=>f.name.endsWith('.json'));
box.innerHTML=files.length?files.map(f=>`<div class="ev">
<div class="evi">☁️</div>
<div class="grow"><b>${esc(f.name)}</b><div class="muted sm">${(f.metadata?.size/1024||0).toFixed(1)} KB · ${new Date(f.created_at).toLocaleString('ar-EG')}</div></div>
${cap('backup')?`<button class="btn sm gh" onclick="restoreCloudBackup('${esc(f.name)}')">استعادة</button>`:''}
</div>`).join(''):empty('لا نسخ سحابية');
}catch(e){console.error(e);box.innerHTML=empty('فشل تحميل القائمة');}
}
async function restoreCloudBackup(name){
if(!cap('backup'))return toast('ليس لديك صلاحية','error');
if(!confirm('استعادة '+name+'؟ سيتم استبدال البيانات الحالية.'))return;
try{
const {data,error}=await sb.storage.from('backups').download(name);
if(error)throw error;
const text=await data.text();
const d=JSON.parse(text);
S=migrate(d);normalizeRoles();saveLocal();applyStore();refresh();
await pushToCloud();
toast('تمت الاستعادة ✔');
}catch(e){console.error(e);toast('فشل الاستعادة','error');}
}
async function autoCloudBackup(){
if(!sb||!navigator.onLine)return;
const lastBackup=localStorage.getItem('me_last_backup')||'0';
if(Date.now()-parseInt(lastBackup)<24*60*60*1000)return;
if(!S.models.length&&!S.sales.length)return;
try{
const ts=new Date().toISOString().replace(/[:.]/g,'-');
const path=`auto-${ts}.json`;
const blob=new Blob([JSON.stringify(S)],{type:'application/json'});
const {error}=await sb.storage.from('backups').upload(path,blob,{contentType:'application/json'});
if(!error){localStorage.setItem('me_last_backup',String(Date.now()));console.log('نسخة سحابية تلقائية تمت');}
}catch(e){console.warn(e);}
}

/* ==== النسخ المحلي ==== */
function getSnaps(){try{return JSON.parse(localStorage.getItem(SNAP_KEY)||'[]');}catch(e){return[];}}
function saveSnaps(arr){try{localStorage.setItem(SNAP_KEY,JSON.stringify(arr.slice(0,7)));}catch(e){}}
function createSnapshot(label){
const snaps=getSnaps();
snaps.unshift({id:Date.now(),label:label||('نسخة '+new Date().toLocaleString('ar-EG')),size:JSON.stringify(S).length,data:JSON.stringify(S)});
saveSnaps(snaps);toast('تم حفظ نسخة محلية ✔');
}
function exportBackup(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,2)],{type:'application/json'}));a.download='backup-'+today()+'.json';a.click();}
async function importBackup(e){
if(!cap('backup'))return toast('ليس لديك صلاحية','error');
const f=e.target.files[0];if(!f)return;
const r=new FileReader();
r.onload=async()=>{
try{
const d=JSON.parse(r.result);if(!d.models||!d.users)throw 0;
if(!confirm('استبدال البيانات؟'))return;
S=migrate(d);normalizeRoles();saveLocal();applyStore();
const ok=await pushToCloud();
toast(ok?'تم الاستيراد ✔':'محلياً فقط',ok?'success':'warn');
refresh();
}catch(x){toast('ملف غير صالح','error');}
};
r.readAsText(f);
}
function resetAll(){if(!confirm('مسح الكل؟')||!confirm('تأكيد أخير؟'))return;localStorage.removeItem(KEY);localStorage.removeItem(LOGO_KEY);localStorage.removeItem(SNAP_KEY);localStorage.removeItem(PENDING_KEY);safeStorage.clear(true);location.reload();}

/* ==== منطقة الخطر ==== */
function renderSnaps(){
const box=$('localSnaps');if(!box)return;
const s=getSnaps();
box.innerHTML=s.length?s.map(x=>`<div class="ev"><div class="evi">💾</div><div class="grow"><b>${esc(x.label)}</b><div class="muted sm">${(x.size/1024).toFixed(1)} KB</div></div><button class="btn sm gh" onclick="restoreSnap(${x.id})">استرجاع</button></div>`).join(''):empty('لا نسخ محلية بعد');
}
function restoreSnap(id){
const s=getSnaps().find(x=>x.id===id);if(!s)return;
if(!confirm('استرجاع هذه النسخة؟ سيتم استبدال البيانات الحالية.'))return;
S=migrate(JSON.parse(s.data));normalizeRoles();saveLocal();applyStore();refresh();pushToCloud();
toast('تم الاسترجاع ✔');
}
async function dangerReset(){
if(!cap('backup'))return toast('ليس لديك صلاحية','error');
if(!confirm('⚠️ تحذير خطير!\n\nسيتم حذف كل البيانات نهائياً:\n• الموديلات\n• الفواتير\n• الموردين\n• العملاء\n• الشحن\n• الإعدادات\n\nهل أنت متأكد 100%؟'))return;
if(!confirm('⚠️ تأكيد أخير!\n\nسيتم تنزيل نسخة استرداد تلقائياً.\nلا يمكن التراجع بعد هذه النقطة!\n\nمتابعة الحذف؟'))return;
try{createSnapshot('نسخة استرداد قبل المسح — '+new Date().toLocaleString('ar-EG'));exportBackup();await new Promise(r=>setTimeout(r,1500));}catch(e){console.warn('فشل إنشاء النسخة الاحتياطية',e);}
const allKeys=[KEY,LOGO_KEY,SNAP_KEY,PENDING_KEY,AUTO_KEY,MFG_KEY,MFG_FIELDS_KEY,ATT,LOCK,SESS,'settingsAccordionState','me_last_backup',...OLD];
allKeys.forEach(k=>{try{localStorage.removeItem(k);}catch(e){}});
try{sessionStorage.clear();}catch(e){}
if(sb&&navigator.onLine){try{setSyncBadge('syncing');await sb.from('store_data').delete().eq('store_id','default');try{const {data:files}=await sb.storage.from('backups').list();if(files&&files.length){const paths=files.map(f=>f.name);await sb.storage.from('backups').remove(paths);}}catch(e){console.warn('فشل حذف النسخ السحابية',e);}setSyncBadge('synced');}catch(e){console.error('فشل الحذف من السحابة:',e);toast('تم الحذف محلياً فقط — فشل الحذف من السحابة','warn');}}
S=freshState();pendingQueue=[];pendingLocal=false;saveLocal();
toast('✅ تم حذف كل البيانات بنجاح','success');
setTimeout(()=>{location.reload();},1000);
}

/* ==== الدخول ==== */
function lockLeft(){return Math.max(0,(parseInt(safeStorage.get(LOCK)||'0')-Date.now())/1000);}

/* ==== لوحة التحكم ==== */
function renderDashboard(){
const dk=$('dashKpis');if(!dk)return;
const today_=today();
const todaySales=S.sales.filter(s=>s.date===today_);
const todayRev=todaySales.reduce((a,s)=>a+s.qty*s.price*(1-(s.disc||0)/100),0);
const totalDue=S.suppliers.reduce((a,s)=>a+Math.max(0,owed(s.id)),0);
const wh=S.models.reduce((a,m)=>a+inWh(m),0);
const activeModels=S.models.filter(m=>m.stage!=='fin').length;
const pendingShips=S.shipments.filter(x=>x.status!=='delivered').length;
dk.innerHTML=[
['مبيعات اليوم',money(todayRev)],['الفواتير اليوم',todaySales.length],
['بالمخزن',wh],['عند الموردين',S.models.reduce((a,m)=>a+atSup(m),0)],
['مستحق للموردين',money(totalDue)],['موديلات قيد التنفيذ',activeModels],
['طلبات شحن معلقة',pendingShips],['إجمالي الموديلات',S.models.length]
].map(([l,v])=>`<div class="kpi">${l}<b>${v}</b></div>`).join('');
const days={};S.sales.forEach(s=>days[s.date]=(days[s.date]||0)+s.qty*s.price*(1-(s.disc||0)/100));
const last7=[];for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const k=d.toLocaleDateString('en-CA');last7.push(k);}
const dc=$('dashChart');
if(window.Chart&&dc){if(dashChart)dashChart.destroy();dashChart=new Chart(dc,{type:'line',data:{labels:last7.map(d=>d.slice(5)),datasets:[{label:'المبيعات',data:last7.map(d=>days[d]||0),borderColor:'#7a1f3d',backgroundColor:'rgba(122,31,61,.15)',fill:true,tension:.35}]},options:{plugins:{legend:{display:false}},scales:{y:{beginAtZero:true}}}});}
const lowStock=[];S.models.forEach(m=>{Object.entries(mSizes(m)).forEach(([s,q])=>{const st=sizeStock(m,s);if(st>0&&st<=2)lowStock.push(`${m.name} [${s}]: ${st}`);});});
const outStock=[];S.models.forEach(m=>{Object.entries(mSizes(m)).forEach(([s,q])=>{if(sizeStock(m,s)<=0&&q>0)outStock.push(`${m.name} [${s}]`);});});
const nearDue=S.models.filter(m=>m.stage!=='fin'&&m.due&&m.due>=today_&&m.due<=new Date(Date.now()+3*86400000).toLocaleDateString('en-CA'));
let alerts='';
if(lowStock.length)alerts+=`<div class="ev"><div class="evi">⚠️</div><div class="grow"><b>مخزون منخفض</b><div class="muted sm">${lowStock.slice(0,5).join('، ')}</div></div></div>`;
if(outStock.length)alerts+=`<div class="ev"><div class="evi">🚫</div><div class="grow"><b>نفد المخزون</b><div class="muted sm">${outStock.slice(0,5).join('، ')}</div></div></div>`;
if(nearDue.length)alerts+=`<div class="ev"><div class="evi">⏰</div><div class="grow"><b>تسليم قريب</b><div class="muted sm">${nearDue.map(m=>`${m.name} (${m.due})`).join('، ')}</div></div></div>`;
const da=$('dashAlerts');if(da)da.innerHTML=alerts||empty('لا تنبيهات ✅');
const dac=$('dashActivity');if(dac)dac.innerHTML=S.logs.slice(0,6).map(l=>`<div class="ev"><div class="evi">${ICON[l.type]||'📝'}</div><div class="grow"><b>${esc(l.action)}</b><div class="muted sm">${esc(l.details)}</div><div class="muted sm">${esc(l.user)} · ${esc(l.t)}</div></div></div>`).join('')||empty('لا نشاط');
}

/* ==== تحديث ==== */
function refresh(){
const rM=$('rMod'),sM=$('sMod');
if(sM){
const keepS=sM.value;
sM.innerHTML=S.models.map(m=>`<option value="${m.id}">${esc(m.name)} (${inWh(m)})</option>`).join('')||'<option value="">— لا يوجد —</option>';
if(keepS)sM.value=keepS;
}
if(rM){
const keepR=rM.value;
rM.innerHTML=S.models.length?S.models.map(m=>`<option value="${m.id}">${esc(m.name)} — ${m.sid?esc(sName(m.sid)):'ورشتي'} (${m.sid?atSup(m):inWh(m)})</option>`).join(''):'<option value="">— لا يوجد —</option>';
if(keepR)rM.value=keepR;
}
fillSellers();fillPrice();fillSizeOptions();supplyInfo();calc();
const stb=$('stockTbl');if(stb)stb.innerHTML=stockTable();
renderModels();renderSupRecs();renderSuppliers();renderSales();
renderReports();renderFabrics();renderCustomers();renderShipments();
if(document.getElementById('pg-dashboard')?.classList.contains('on'))renderDashboard();
if(document.getElementById('pg-logs')?.classList.contains('on'))renderLogs();
if(document.getElementById('pg-offers')?.classList.contains('on')){renderCoupons();renderCatalogPreview();}
if(me&&me.role==='admin')renderAdmin();
applyFeatureVisibility();
}
function buildNav(){
const nav=$('nav');
if(nav)nav.innerHTML=visiblePages().map(p=>`<button data-p="${p}" onclick="showPage('${p}')">${PNAME[p]}</button>`).join('');
}
function enter(u){
me=u;normalizeRoles();
const loginEl=$('login');if(loginEl)loginEl.classList.add('hidden');
const appEl=$('app');if(appEl)appEl.classList.remove('hidden');
const whoEl=$('who');if(whoEl)whoEl.textContent='👤 '+u.username+' · '+(S.roles[u.role]?.name||u.role);
buildNav();
const adminBox=$('adminBox');if(adminBox)adminBox.classList.toggle('hidden',u.role!=='admin');
resetIdleTimer();
setTimeout(()=>{refresh();showPage(visiblePages()[0]||'dashboard');},100);
}
function logout(){addLog('auth','خروج',me?me.username:'');saveLocal();safeStorage.remove(SESS,true);safeStorage.remove(SESS,false);location.reload();}
function showPage(p){
if(!visiblePages().includes(p))return;
document.querySelectorAll('.page').forEach(s=>s.classList.toggle('on',s.id==='pg-'+p));
document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.p===p));
if(p==='dashboard')renderDashboard();
if(p==='settings')renderSettings();
if(p==='reports')renderReports();
if(p==='logs')renderLogs();
if(p==='fabric')renderFabrics();
if(p==='customers')renderCustomers();
if(p==='offers'){renderCoupons();renderCatalogPreview();}
if(p==='suppliers')renderSuppliers();
if(p==='shipping')renderShipments();
if(p==='supply')supplyInfo();
if(p==='manufacturing'){renderModels();applyCardStates();applyFieldVisibility();}
if(p==='sales')renderSales();
applyFeatureVisibility();
}

/* ==== Init ==== */
async function init(){
try{
loadLocal();
normalizeRoles();
if(sb)setSyncBadge('syncing');
const hash=await sha256('123456');
let adm=S.users.find(u=>u.username==='admin');
if(!adm){adm={username:'admin',hash,role:'admin'};S.users.unshift(adm);}
adm.role='admin';
if(!adm.hash)adm.hash=hash;
saveLocal();
if(sb){
try{await pullFromCloud(true);}catch(e){console.warn('Pull error:',e);}
}
normalizeRoles();saveLocal();
if(sb){
try{
const {data}=await sb.from('store_data').select('data').eq('store_id','default').single();
if(!data||!data.data||!data.data.users||!data.data.users.length){
if(S.models.length||S.suppliers.length||S.users.length>1)await pushToCloud();
}
}catch(e){}
}
applyStore();
const rD=$('rDate'),sD=$('sDate');
if(rD)rD.value=today();
if(sD)sD.value=today();
const sessUser=safeStorage.get(SESS,true)||safeStorage.get(SESS,false);
const u=sessUser?S.users.find(x=>x.username===sessUser):null;
if(u){enter(u);}
else{
const loginEl=$('login');
if(loginEl)loginEl.classList.remove('hidden');
}
setupAutoSave();
updateOfflineBanner();
applyCardStates();
applyFieldVisibility();
setupEventBindings();
setInterval(async()=>{if(syncing||pendingLocal)return;if(!navigator.onLine)return;await pullFromCloud(false);},15000);
window.addEventListener('focus',()=>{if(!syncing&&!pendingLocal&&navigator.onLine)pullFromCloud(false);});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!syncing&&!pendingLocal&&navigator.onLine)pullFromCloud(false);});
window.addEventListener('online',async()=>{setSyncBadge('syncing');updateOfflineBanner();if(pendingQueue.length||pendingLocal){await flushPending();}else await pullFromCloud(false);});
window.addEventListener('offline',()=>{setSyncBadge('offline');updateOfflineBanner();});
document.addEventListener('keydown',e=>{
if((e.ctrlKey||e.metaKey)&&e.key==='k'){e.preventDefault();openSearch();}
const sbEl=$('searchBox');
if(e.key==='Escape'&&sbEl&&sbEl.classList.contains('on'))closeSearch();
});
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(S.settings.theme==='auto')applyStore();});
setTimeout(()=>autoCloudBackup(),5000);
}catch(err){
console.error('Initialization error:',err);
const loginEl=$('login');
if(loginEl)loginEl.classList.remove('hidden');
}
}

/* ==== ربط الأحداث الآمن ==== */
function setupEventBindings(){
const rmInit=$('rememberMe');
if(rmInit){if(safeStorage.get('me_remember',false)==='1')rmInit.checked=true;}
const loginForm=$('loginForm');
if(loginForm){
loginForm.onsubmit=async e=>{
e.preventDefault();
const left=lockLeft();
if(left>0)return showErr(`مقفول ${Math.ceil(left)} ثانية`);
const lu=$('lu'),lp=$('lp');
if(!lu||!lp)return;
const u=S.users.find(x=>x.username===lu.value.trim());
const ok=!!u&&u.hash===await sha256(lp.value);
if(ok){
safeStorage.remove(ATT);safeStorage.remove(LOCK);
const rmEl=$('rememberMe');
const remember=rmEl?rmEl.checked:false;
if(remember){
safeStorage.set(SESS,u.username,false);
safeStorage.set('me_remember','1',false);
}else{
safeStorage.set(SESS,u.username,true);
safeStorage.remove('me_remember',false);
}
lp.value='';
const lgE=$('lgErr');if(lgE)lgE.classList.add('hidden');
enter(u);addLog('auth','دخول',u.username);saveLocal();return;
}
const a=(parseInt(safeStorage.get(ATT)||'0'))+1;
const max=S.settings.maxAttempts||5;
if(a>=max){safeStorage.set(LOCK,String(Date.now()+S.settings.lockDuration*1000));safeStorage.remove(ATT);showErr('مقفول مؤقتاً');}
else{safeStorage.set(ATT,String(a));showErr(`خطأ — متبقي ${max-a}`);}
lp.value='';
};
}
const stLogo=$('stLogo');
if(stLogo){
stLogo.onchange=async e=>{
const f=e.target.files[0];if(!f)return;
compress(f,180,async d=>{
let finalLogo=d;
if(S.settings.cloudImages&&sb){finalLogo=await uploadImageCloud(d,'logo');}
S.settings.logo=finalLogo;
if(!finalLogo.startsWith('cloud:'))localStorage.setItem(LOGO_KEY,finalLogo);
addLog('setting','شعار جديد');saveLocal();applyStore();
pendingLocal=true;const ok=await pushToCloud();
toast(ok?'تم حفظ الشعار ✔':'محلياً فقط',ok?'success':'warn');
});
e.target.value='';
};
}
const mImg=$('mImg');
if(mImg){
mImg.onchange=e=>{
const f=e.target.files[0];if(!f)return;
compress(f,300,async d=>{
if(S.settings.cloudImages&&sb){curImg=await uploadImageCloud(d,'model');}
else curImg=d;
const mP=$('mPrev');
if(mP){mP.src=resolveImg(curImg);mP.style.display='block';}
});
};
}
const waImg=$('waImg');
if(waImg){
waImg.onchange=e=>{
const f=e.target.files[0];if(!f)return;
compress(f,900,d=>{
waState.image=d;
const pr=$('waImgPrev');
if(pr){pr.src=d;pr.style.display='block';}
});
};
}
const waDlg=$('waDlg');
if(waDlg){waDlg.addEventListener('click',e=>{if(e.target===waDlg)closeWa();});}
const pwDlg=$('pwDlg');
if(pwDlg)pwDlg.addEventListener('click',e=>{if(e.target===$('pwDlg'))pwDlg.close();});
const edDlg=$('edDlg');
if(edDlg)edDlg.addEventListener('click',e=>{if(e.target===$('edDlg'))closeEd();});
const sqlDlg=$('sqlDlg');
if(sqlDlg)sqlDlg.addEventListener('click',e=>{if(e.target===sqlDlg)closeSql();});
}

/* ==== حل مشكلة الكاش ==== */
(function(){
if('serviceWorker' in navigator){
navigator.serviceWorker.register('service-worker.js').catch(function(){});
var ref=false;
navigator.serviceWorker.addEventListener('controllerchange',function(){
if(ref)return;ref=true;location.reload();
});
}
})();

/* ==== بدء التشغيل ==== */
if(document.readyState==='loading'){
document.addEventListener('DOMContentLoaded',init);
} else {
init();
}
