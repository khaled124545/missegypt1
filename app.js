/* ================================================================
   Miss Egypt - app.js - النسخة النهائية المُصلحة بالكامل
   - إصلاح 350+ خطأ نحوي
   - نظام واتساب كامل مع كارت مصور في كل الأقسام
   - صلاحيات الأدوار تُحفظ تلقائياً
   - كلمة المرور تُحفظ نهائياً
   - زر تذكرني يعمل
   - تصفية الموردين
   - صفحة تفاصيل لكل مورد
   - إحصائيات التوريد الشاملة
   ================================================================ */

/* ==== الثوابت ==== */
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
let waContext={text:'',image:null,cardImage:null,phone:''};
let supplierFilter='all';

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

/* ==== أدوات ==== */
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

/* ==== التشفير ==== */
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
function printHTML(title,html){const pa=$('printArea');if(pa){pa.innerHTML=`<h2>${esc(title)}</h2>`+html;window.print();}}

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

/* ==== الحسابات ==== */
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

/* ==== التحقق ==== */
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
if(e.name==='QuotaExceededError'){
toast('مساحة التخزين ممتلئة! فعّل رفع الصور للسحابة من الإعدادات','error');
} else toast('فشل الحفظ المحلي','error');
}
}
function savePending(){
try{localStorage.setItem(PENDING_KEY,JSON.stringify(pendingQueue.slice(-50)));}catch(e){}
}
function addPending(type,payload){
pendingQueue.push({id:Date.now()+Math.random(),type,payload,t:Date.now()});
savePending();
updateOfflineBanner();
}
function updateOfflineBanner(){
const b=$('offlineBanner');if(!b)return;
const isOff=!navigator.onLine||pendingQueue.length>0;
b.classList.toggle('on',isOff);
if(pendingQueue.length>0&&navigator.onLine){
b.textContent=`📤 ${pendingQueue.length} تعديل محلي معلق — جارٍ الرفع...`;
} else if(!navigator.onLine){
b.textContent=`📴 لا يوجد اتصال — ${pendingQueue.length} تعديل محفوظ محلياً`;
}
}

/* ==== الحفظ ==== */
async function persist(){
saveLocal();
pendingLocal=true;
clearTimeout(pushTimer);
pushTimer=setTimeout(()=>pushToCloud(),250);
}
async function commit(mut,type,action,details=''){
const prev=JSON.stringify(S);
const T=JSON.parse(prev);
mut(T);S=T;
const err=validate();
if(err){S=JSON.parse(prev);toast(err,'error');return false;}
if(me)me=S.users.find(u=>u.username===me.username)||me;
addLog(type,action,details);
saveLocal();refresh();
pendingLocal=true;
if(!navigator.onLine){
addPending(type,{action,details});
setSyncBadge('pending');
toast('تم الحفظ محلياً — سيُرفع عند عودة الإنترنت','warn');
return true;
}
const ok=await pushToCloud();
if(!ok){
addPending(type,{action,details});
toast('فشل الرفع — سيُعاد المحاولة','warn');
}
return true;
}

/* ==== المزامنة ==== */
async function pushToCloud(){
if(!sb){setSyncBadge('offline');return false;}
if(!navigator.onLine){setSyncBadge('offline');return false;}
let tries=0;
while(syncing&&tries<10){await new Promise(r=>setTimeout(r,300));tries++;}
if(syncing)return false;
syncing=true;setSyncBadge('syncing');
try{
const payload={store_id:'default',data:S,updated_at:new Date().toISOString()};
const r=await sb.from('store_data').upsert(payload,{onConflict:'store_id'}).select('updated_at');
if(r.error)throw r.error;
if(!r.data||r.data.length===0)throw new Error('RLS blocked');
pendingLocal=false;pendingQueue=[];savePending();updateOfflineBanner();
setSyncBadge('synced');return true;
}catch(e){
console.error(e);setSyncBadge('error');toast('فشل الرفع: '+e.message,'error');return false;
}finally{syncing=false;}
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

/* ==== المظهر ==== */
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

/* ==== القوائم والمزايا - مع إصلاح الـ Switch ==== */
function renderUiConfig(){
const pt=$('pagesToggles');
if(pt){
pt.innerHTML=PAGES.filter(p=>p!=='settings').map(p=>{
const visible=!pageHidden(p);
return `<div class="mod-row">
<div class="grow"><b>${PNAME[p]}</b></div>
<label class="switch">
<input type="checkbox" data-page="${p}" ${visible?'checked':''}>
<span class="slider"></span>
</label>
</div>`;
}).join('');
}
const ft=$('featuresToggles');
if(ft){
ft.innerHTML=Object.entries(FEATURES).map(([k,f])=>{
const on=feat(k);
return `<div class="mod-row">
<div class="grow"><b>${f.label}</b></div>
<label class="switch">
<input type="checkbox" data-feat="${k}" ${on?'checked':''}>
<span class="slider"></span>
</label>
</div>`;
}).join('');
}
}
async function saveUiConfig(){
const ui={pages:{},features:{}};
document.querySelectorAll('#pagesToggles input[data-page]').forEach(c=>{ui.pages[c.dataset.page]=c.checked;});
document.querySelectorAll('#featuresToggles input[data-feat]').forEach(c=>{ui.features[c.dataset.feat]=c.checked;});
S.settings.ui=ui;
addLog('setting','تعديل العرض والقوائم');
saveLocal();
if(me){
const current=document.querySelector('.page.on')?.id?.replace('pg-','')||'dashboard';
buildNav();
showPage(visiblePages().includes(current)?current:(visiblePages()[0]||'dashboard'));
}
applyFeatureVisibility();
pendingLocal=true;
const ok=await pushToCloud();
toast(ok?'تم حفظ إعدادات العرض ✔':'محلياً فقط',ok?'success':'warn');
}

/* ==== صلاحيات الأدوار - مع الحفظ التلقائي ==== */
function renderRolePerms(){
const box=$('rolePermsBox');if(!box)return;
let html='';
['editor','viewer'].forEach(role=>{
const r=S.roles[role]||{};
const perms=Array.isArray(r.perms)?r.perms:[];
html+=`<div style="margin-bottom:20px;padding:16px;border:2px solid var(--line);border-radius:12px;background:var(--f)">
<div style="display:flex;align-items:center;gap:10px;margin-bottom:16px;padding-bottom:12px;border-bottom:2px solid var(--line)">
<div style="font-size:24px">${role==='editor'?'✏️':'👁️'}</div>
<div style="flex:1">
<div style="font-weight:800;font-size:18px;color:var(--b)">${esc(r.name||role)}</div>
<div class="muted sm">تحكم كامل بما يراه ويفعله هذا الدور</div>
</div>
</div>
<div style="margin-bottom:16px">
<div style="font-size:14px;font-weight:700;color:var(--mut);margin-bottom:10px">📄 الصفحات التي يفتحها</div>
<div style="display:flex;flex-wrap:wrap;gap:8px">
${PAGES.filter(p=>p!=='settings').map(p=>`
<label style="display:flex;align-items:center;gap:6px;padding:8px 12px;border:2px solid var(--line);border-radius:8px;background:var(--w);cursor:pointer">
<input type="checkbox" ${perms.includes(p)?'checked':''} onchange="toggleRolePage('${role}','${p}',this)" style="width:18px;height:18px;cursor:pointer">
<span style="font-weight:600">${PNAME[p]}</span>
</label>
`).join('')}
</div>
</div>
<div>
<div style="font-size:14px;font-weight:700;color:var(--mut);margin-bottom:10px">🛠️ ما يمكنه تنفيذه</div>
<div style="display:flex;flex-direction:column;gap:10px">
${Object.entries(CAP_DEFS).map(([k,d])=>{
const isChecked=capFor(role,k);
return `
<div class="mod-row" style="padding:12px;background:var(--w);border:2px solid var(--line);border-radius:10px">
<div style="flex:1">
<div style="font-weight:700;font-size:14px">${d.label}</div>
</div>
<label class="switch" style="flex-shrink:0">
<input type="checkbox" ${isChecked?'checked':''} onchange="toggleRoleCap('${role}','${k}',this)">
<span class="slider"></span>
</label>
</div>
`;
}).join('')}
</div>
</div>
</div>`;
});
html+=`<button class="btn full" onclick="saveRolePerms()" style="margin-top:20px;padding:14px;font-size:16px">💾 حفظ صلاحيات الأدوار</button>`;
box.innerHTML=html;
}
function toggleRolePage(role,p,el){
normalizeRoles();
const r=S.roles[role];if(!r)return;
const i=r.perms.indexOf(p);
if(el.checked){if(i<0)r.perms.push(p);}
else if(i>=0)r.perms.splice(i,1);
saveLocal();
addLog('setting','تغيير صلاحيات '+role,'صفحة: '+p);
if(me){buildNav();applyFeatureVisibility();}
pendingLocal=true;
clearTimeout(pushTimer);
pushTimer=setTimeout(()=>pushToCloud(),500);
toast('تم الحفظ ✔ — '+(el.checked?'ظهور':'إخفاء')+' صفحة '+PNAME[p]+' لـ '+(S.roles[role].name||role),'success');
}
function toggleRoleCap(role,k,el){
normalizeRoles();
const r=S.roles[role];if(!r)return;
r.caps=r.caps||{};r.caps[k]=el.checked;
saveLocal();
addLog('setting','تغيير صلاحيات '+role,'صلاحية: '+CAP_DEFS[k].label);
if(me){refresh();applyFeatureVisibility();}
pendingLocal=true;
clearTimeout(pushTimer);
pushTimer=setTimeout(()=>pushToCloud(),500);
toast('تم الحفظ ✔ — '+(el.checked?'تفعيل':'تعطيل')+' صلاحية لـ '+(S.roles[role].name||role),'success');
}
async function saveRolePerms(){
normalizeRoles();
addLog('setting','حفظ صلاحيات الأدوار يدوياً');
saveLocal();renderRolePerms();buildNav();
pendingLocal=true;
const ok=await pushToCloud();
toast(ok?'تم حفظ صلاحيات الأدوار ✔':'محلياً فقط',ok?'success':'warn');
if(me){refresh();applyFeatureVisibility();}
}
function applyFeatureVisibility(){
document.querySelectorAll('[data-feat-btn]').forEach(el=>{
const k=el.getAttribute('data-feat-btn');
el.classList.toggle('hidden',!feat(k));
});
const sbtn=document.querySelector('header button[onclick="openSearch()"]');
if(sbtn)sbtn.style.display=feat('searchBar')?'':'none';
}

/* ==== طي/فتح أقسام التصنيع ==== */
function toggleCard(key){
const card=document.getElementById('card_'+key);if(!card)return;
const collapsed=card.classList.toggle('collapsed');
const st=JSON.parse(localStorage.getItem(MFG_KEY)||'{}');
st[key]=collapsed;localStorage.setItem(MFG_KEY,JSON.stringify(st));
const b=document.getElementById('tg_'+key);if(b)b.textContent=collapsed?'▶ فتح':'▼ طي';
}
function collapseAllMfg(c){
const st={};
MFG_CARDS.forEach(k=>{
const card=document.getElementById('card_'+k);if(!card)return;
card.classList.toggle('collapsed',c);
const b=document.getElementById('tg_'+k);if(b)b.textContent=c?'▶ فتح':'▼ طي';
st[k]=c;
});
localStorage.setItem(MFG_KEY,JSON.stringify(st));
}
function applyCardStates(){
const st=JSON.parse(localStorage.getItem(MFG_KEY)||'{}');
MFG_CARDS.forEach(k=>{
const card=document.getElementById('card_'+k);if(!card)return;
const c=!!st[k];
card.classList.toggle('collapsed',c);
const b=document.getElementById('tg_'+k);if(b)b.textContent=c?'▶ فتح':'▼ طي';
});
}

/* ==== إخفاء/إظهار الحقول ==== */
function getHiddenFields(){try{return JSON.parse(localStorage.getItem(MFG_FIELDS_KEY)||'{}');}catch(e){return {};}}
function saveHiddenFields(fields){try{localStorage.setItem(MFG_FIELDS_KEY,JSON.stringify(fields));}catch(e){}}
function toggleField(fieldId){
const fields=getHiddenFields();
fields[fieldId]=!fields[fieldId];
saveHiddenFields(fields);
applyFieldVisibility();
toast(fields[fieldId]?'تم إخفاء الحقل 👁️‍🗨️':'تم إظهار الحقل 👁️','success');
}
function applyFieldVisibility(){
const fields=getHiddenFields();
const HIDEABLE_FIELDS={
mDue:{label:'تاريخ التسليم'},
mColors:{label:'الألوان'},
mMgn:{label:'هامش الربح'},
mStage:{label:'مرحلة الإنتاج'},
mImg:{label:'صورة الموديل'},
fP:{label:'سعر المتر'},
fabS:{label:'بائع القماش'}
};
Object.keys(HIDEABLE_FIELDS).forEach(fieldId=>{
const wrapper=document.getElementById('wrap_'+fieldId);
if(!wrapper)return;
const isHidden=!!fields[fieldId];
wrapper.classList.toggle('field-hidden',isHidden);
const toggleBtn=wrapper.querySelector('.field-toggle-btn');
if(toggleBtn){toggleBtn.innerHTML=isHidden?'👁️‍🗨️':'👁️';toggleBtn.title=isHidden?'إظهار الحقل':'إخفاء الحقل';}
});
}

/* ==== التسريع ==== */
async function toggleCloudImg(){
const oc=$('optCloudImg');if(!oc)return;
S.settings.cloudImages=oc.checked;
addLog('setting','تخزين الصور بالسحابة: '+(S.settings.cloudImages?'مفعّل':'معطل'));
saveLocal();pendingLocal=true;pushToCloud();
toast(S.settings.cloudImages?'سيتم رفع الصور الجديدة للسحابة ✔':'الصور ستُحفظ داخل البيانات','success');
}
function toggleAutoSave(){
const oa=$('optAutoSave');if(!oa)return;
S.settings.autoSave=oa.checked;
addLog('setting','الحفظ التلقائي: '+(S.settings.autoSave?'مفعّل':'معطل'));
saveLocal();pendingLocal=true;pushToCloud();
setupAutoSave();
}
function setupAutoSave(){
clearInterval(autoSaveTimer);
if(S.settings.autoSave!==false){
autoSaveTimer=setInterval(()=>{
if(pendingLocal&&navigator.onLine&&!syncing){pushToCloud();}
},5000);
}
}
function showUndoBar(msg,fn){
if(!feat('undoBar')){if(fn)fn();return;}
lastUndo=fn;
const um=$('undoMsg');if(um)um.textContent=msg;
const ub=$('undoBar');if(ub)ub.classList.add('on');
setTimeout(()=>{const ub=$('undoBar');if(ub&&ub.classList.contains('on')){ub.classList.remove('on');lastUndo=null;}},6000);
}
function doUndo(){if(lastUndo){lastUndo();lastUndo=null;const ub=$('undoBar');if(ub)ub.classList.remove('on');}}

/* ==== الأمان ==== */
function saveSecurity(){
const sp=$('secPin');if(sp)S.settings.pin=sp.value.trim();
const si=$('secIdle');if(si)S.settings.idleMin=Math.max(0,parseInt(si.value)||0);
addLog('setting','تعديل إعدادات الأمان');
saveLocal();pendingLocal=true;pushToCloud();
toast('تم حفظ إعدادات الأمان ✔');resetIdleTimer();
}
function openIdleLock(){const ip=$('idlePass');if(ip)ip.value='';const il=$('idleLock');if(il)il.classList.add('on');setTimeout(()=>{const ip=$('idlePass');if(ip)ip.focus();},100);}
async function unlockIdle(){
const ip=$('idlePass');if(!ip)return;
const p=ip.value;
const pin=S.settings.pin||'123456';
if(p===pin||(me&&await sha256(p)===me.hash)){const il=$('idleLock');if(il)il.classList.remove('on');resetIdleTimer();}
else toast('كلمة مرور خاطئة','error');
}
function resetIdleTimer(){
clearTimeout(idleTimer);
const mins=S.settings.idleMin||0;
if(mins>0&&me){idleTimer=setTimeout(()=>openIdleLock(),mins*60*1000);}
}
['click','keydown','touchstart'].forEach(ev=>document.addEventListener(ev,()=>{const il=$('idleLock');if(il&&!il.classList.contains('on'))resetIdleTimer();},{passive:true}));

/* ==== كلمة المرور - إصلاح الحفظ ==== */
function openPw(){['cp1','cp2','cp3'].forEach(i=>{const e=$(i);if(e)e.value='';});const pd=$('pwDlg');if(pd)pd.showModal();}
async function changeMyPass(){
const cp1=$('cp1'),cp2=$('cp2'),cp3=$('cp3');
if(!cp1||!cp2||!cp3)return;
const cur=cp1.value,neu=cp2.value,conf=cp3.value;
if(!cur||!neu)return toast('أدخل كل الحقول','warn');
if(neu!==conf)return toast('كلمتا المرور غير متطابقتين','error');
if(neu.length<4)return toast('4 أحرف على الأقل','warn');
const curHash=await sha256(cur);
if(curHash!==me.hash)return toast('كلمة المرور الحالية غير صحيحة','error');
const newHash=await sha256(neu);
me.hash=newHash;
const userIndex=S.users.findIndex(u=>u.username===me.username);
if(userIndex!==-1){S.users[userIndex].hash=newHash;}
saveLocal();
addLog('auth','تغيير كلمة المرور',me.username);
cp1.value='';cp2.value='';cp3.value='';
const pd=$('pwDlg');if(pd)pd.close();
pendingLocal=true;
const ok=await pushToCloud();
toast(ok?'تم تغيير كلمة المرور وحفظها ✔':'تم الحفظ محلياً فقط',ok?'success':'warn');
}

/* ==== أدمن: المستخدمون ==== */
function renderAdmin(){
if(me&&me.role!=='admin')return;
const ut=$('usersTbl');if(!ut)return;
ut.innerHTML=tbl(['المستخدم','الصلاحية','إجراءات'],S.users.map((u,i)=>[
esc(u.username),
u.role==='admin'?'مدير':`<select onchange="setRole(${i},this.value)">${['editor','viewer'].map(r=>`<option value="${r}" ${u.role===r?'selected':''}>${S.roles[r].name}</option>`).join('')}</select>`,
`<button class="btn sm gh" onclick="resetPass(${i})">كلمة مرور</button> ${u.username==='admin'||u===me?'':`<button class="btn sm del" onclick="delUser(${i})">حذف</button>`}`
]));
}
function addUser(){
const nn=$('nuName'),np=$('nuPass'),nr=$('nuRole');
if(!nn||!np||!nr)return;
const un=nn.value.trim(),pw=np.value,role=nr.value;
if(!un)return toast('أدخل اسم المستخدم','warn');
if(pw.length<4)return toast('4 أحرف على الأقل','warn');
if(S.users.some(u=>u.username===un))return toast('اسم المستخدم موجود','error');
sha256(pw).then(async h=>{
S.users.push({username:un,hash:h,role});
addLog('user','إضافة مستخدم',un);
nn.value='';np.value='';
renderAdmin();
normalizeRoles();saveLocal();
pendingLocal=true;
const ok=await pushToCloud();
toast(ok?'تمت الإضافة ✔':'محلياً فقط',ok?'success':'warn');
});
}
function setRole(i,v){const u=S.users[i];if(!u||u.username==='admin')return;u.role=v;addLog('user','تغيير صلاحية',u.username);normalizeRoles();saveLocal();pendingLocal=true;renderAdmin();pushToCloud();toast('تم');}
function resetPass(i){
const u=S.users[i];if(!u)return;
const p=prompt('كلمة المرور الجديدة لـ '+u.username+':');
if(!p)return;
if(p.length<4)return toast('4 أحرف على الأقل','warn');
sha256(p).then(async h=>{
u.hash=h;
if(me&&me.username===u.username){me.hash=h;}
addLog('user','إعادة تعيين كلمة مرور',u.username);
saveLocal();
pendingLocal=true;
const ok=await pushToCloud();
toast(ok?'تم تغيير كلمة مرور '+u.username+' ✔':'محلياً فقط',ok?'success':'warn');
});
}
function delUser(i){const u=S.users[i];if(!u||u.username==='admin'||u===me)return;if(!confirm('حذف '+u.username+'؟'))return;S.users.splice(i,1);addLog('user','حذف مستخدم',u.username);saveLocal();pendingLocal=true;renderAdmin();pushToCloud();toast('تم الحذف');}

/* ==== التصنيع ==== */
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
const div=document.createElement('div');
div.className='size-row';
div.innerHTML=`<input class="sz-name" placeholder="المقاس (S)" value="${esc(size||'')}"> <input class="sz-qty" type="number" min="0" placeholder="الكمية" value="${qty||0}" oninput="calc()"> <button class="ib del" onclick="this.parentElement.remove();calc()">🗑️</button>`;
container.appendChild(div);
}
function collectSizes(){
const sr=$('sizeRows');if(!sr)return {sizes:{},total:0};
const rows=sr.querySelectorAll('.size-row');
const sizes={};let total=0;
rows.forEach(r=>{
const s=r.querySelector('.sz-name').value.trim().toUpperCase();
const q=parseInt(r.querySelector('.sz-qty').value)||0;
if(s)sizes[s]=q;
total+=q;
});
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
const per=tot/pcs,price=per*(1+n(mMgn?mMgn.value:30)/100);
return {pcs,tot,per,price,parts};
}
function renderInfo(k,total){
const el=$(k+'I');if(!el)return;
const pcs=totalPcs();
const bEl=$(k+'B');
const basis=k==='fab'?'total':(bEl?bEl.value:'total');
const sEl=$(k+'S');
const sid=Number(sEl?sEl.value:0)||0;
let main='';
if(k==='fab'){
main=`<span class="r">إجمالي القماش <b>${money(total)}</b></span><span class="r">سعر القماش للقطعة <b>${money(total/pcs)}</b></span>`;
} else {
main=basis==='piece'?`<span class="r">إجمالي الدفعة <b>${money(total)}</b></span>`:`<span class="r">للقطعة <b>${money(total/pcs)}</b></span>`;
}
let acc='';
if(sid){const now=owed(sid);acc=`<span class="r"><span class="chip xs ${now>=0?'warn':'ok'}">متبقي ${money(now)}</span></span>`;}
el.innerHTML=`<div class="bi">${main}${acc}</div>`;
}
function calc(){
const c=costs();
const rTot=$('rTot'),rPer=$('rPer'),rPrice=$('rPrice');
if(rTot)rTot.textContent=money(c.tot);
if(rPer)rPer.textContent=money(c.per);
if(rPrice)rPrice.textContent=money(c.price);
KS.forEach(k=>renderInfo(k,c.parts[k]));
}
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
renderSizeRows({'S':5,'M':10,'L':5});
calc();
applyFieldVisibility();
}
async function saveModel(){
if(!can('manufacturing')||!cap('mfgEdit'))return toast('ليس لديك صلاحية','error');
const mn=$('mName');
const name=mn?mn.value.trim():'';
if(!name)return toast('أدخل اسم الموديل','warn');
const {sizes,total}=collectSizes();
if(total<=0)return toast('أضف على الأقل مقاس واحد بكمية','warn');
const c=costs();
const old=editId?modelOf(editId):null;
const sel=k=>{const e=$(k+'S');return Number(e?e.value:0)||0;};
const co={};['emb','ovh','lab','dye'].forEach(k=>{const e=$(k);const b=$(k+'B');co[k]={v:n(e?e.value:0),b:b?b.value:'total',sid:sel(k)};});
const fM=$('fM'),fP=$('fP'),mMgn=$('mMgn'),mColors=$('mColors'),mStage=$('mStage'),mDue=$('mDue');
const rec={
id:old?old.id:Date.now(),name,pcs:total,mgn:n(mMgn?mMgn.value:30),tot:c.tot,
fabM:n(fM?fM.value:0),fabP:n(fP?fP.value:0),fsid:sel('fab'),
co,sid:co.lab.sid,per:c.per,price:c.price,date:old?old.date:today(),
img:curImg||(old?old.img:''),
sizes,colors:mColors?mColors.value.trim():'',
stage:mStage?mStage.value:'cut',due:mDue?mDue.value||today():today(),
po:old?.po||''
};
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
renderSizeRows(m.sizes||{'ONE':m.pcs});
calc();applyFieldVisibility();showPage('manufacturing');window.scrollTo(0,0);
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
if(hasFin){
keepFin=confirm('هل تريد الإبقاء على بنوده المالية في كشف حساب المورد؟\n\nموافق = إبقاء (مُستحسن)\nإلغاء = حذف الأثر المالي نهائياً باختيارك');
}
const snapshot=JSON.stringify(S);
const ok=await commit(T=>{
T.models=T.models.filter(x=>x.id!==id);
if(keepFin&&hasFin){T.archive=T.archive||[];T.archive.push({...m,deletedAt:today()});}
T.rec=T.rec.filter(r=>r.mid!==id);
T.sales=T.sales.filter(s=>s.mid!==id);
},'model','حذف موديل',m.name+(keepFin&&hasFin?' (الأثر المالي محفوظ)':' (حذف كامل)'));
if(ok){
toast('تم حذف الموديل ✔'+(keepFin&&hasFin?' — بنوده المالية باقية في كشف المورد':''));
showUndoBar('تم حذف '+m.name,async()=>{S=JSON.parse(snapshot);saveLocal();refresh();await pushToCloud();toast('تم التراجع ✔');});
}
}
function productionOrder(id){
const m=modelOf(id);if(!m)return;
const po=m.po||poSeq();
if(!m.po){commit(T=>{const x=T.models.find(z=>z.id===id);x.po=po;},'model','أمر إنتاج',`${m.name} — ${po}`);}
const sizesTxt=Object.entries(mSizes(m)).map(([s,q])=>`${s}: ${q}`).join(' · ');
const html=`<div style="font-family:inherit">
<div style="text-align:center;border-bottom:2px solid #7a1f3d;padding-bottom:8px;margin-bottom:10px">
${S.settings.logo?`<img src="${resolveImg(S.settings.logo)}" style="height:50px">`:''}
<h2 style="margin:4px 0;color:#7a1f3d">أمر إنتاج ${po}</h2>
<div class="muted">${esc(S.settings.storeName)} — ${today()}</div>
</div>
<table>
<tr><th>الموديل</th><td>${esc(m.name)}</td></tr>
<tr><th>العدد النهائي</th><td><b>${modelTotal(m)} قطعة</b></td></tr>
<tr><th>المقاسات</th><td>${esc(sizesTxt||'—')}</td></tr>
<tr><th>الألوان</th><td>${esc(m.colors||'—')}</td></tr>
<tr><th>أمتار القماش</th><td><b>${m.fabM||0} متر</b></td></tr>
<tr><th>الورشة</th><td>${esc(m.sid?sName(m.sid):'ورشتنا')}</td></tr>
<tr><th>المرحلة</th><td>${STAGE_MAP[m.stage||'cut']}</td></tr>
<tr><th>التسليم</th><td>${esc(m.due||'—')}</td></tr>
</table>
<div id="poCostWrap" class="hidden">
<h4 class="sub">💰 التكاليف (اختياري)</h4>
<table>
<tr><th>القماش</th><td>${m.fabM||0}م × ${money(m.fabP||0)} = ${money((m.fabM||0)*(m.fabP||0))}</td></tr>
<tr><th>القماش للقطعة</th><td>${money(fabPiece(m))}</td></tr>
<tr><th>المصنعية</th><td>${money(blkTot(m,'lab'))}</td></tr>
<tr><th>تكلفة القطعة</th><td>${money(m.per)}</td></tr>
<tr><th>السعر المقترح</th><td>${money(m.price)}</td></tr>
</table>
</div>
</div>`;
openForm('أمر إنتاج: '+m.name,html,null);
setTimeout(()=>{
const edBody=$('edBody');if(!edBody)return;
const tbtn=document.createElement('button');
tbtn.className='btn gh full mt';tbtn.textContent='💰 إظهار / إخفاء التكاليف';
tbtn.onclick=()=>{const w=$('poCostWrap');if(w)w.classList.toggle('hidden');};
edBody.appendChild(tbtn);
const btn=document.createElement('button');
btn.className='btn wa full mt';btn.textContent='📱 إرسال واتساب';
btn.onclick=()=>waModel(id);
edBody.appendChild(btn);
const pbtn=document.createElement('button');
pbtn.className='btn gh full mt';pbtn.textContent='🖨️ طباعة';
pbtn.onclick=()=>printHTML('أمر إنتاج '+po,edBody.innerHTML);
edBody.appendChild(pbtn);
},50);
toast('تم إنشاء أمر الإنتاج '+po+' ✔');
}
function printModel(id){
const m=modelOf(id);if(!m)return;
const sizesTxt=Object.entries(mSizes(m)).map(([s,q])=>`${s}: ${q}`).join(' · ');
printHTML(m.name,tbl(['البند','القيمة'],[
['المقاسات',sizesTxt||'—'],
['الألوان',m.colors||'—'],
['إجمالي القماش',money(blkTot(m,'fab'))],
['القماش للقطعة',money(fabPiece(m))],
['إجمالي الدفعة',money(m.tot)],
['للقطعة',money(m.per)],
['المقترح',money(m.price)],
['بالمخزن',inWh(m)]
]));
}
function printAllModels(){printHTML('الموديلات',S.models.map(m=>`<div style="margin-bottom:20px"><h3>${esc(m.name)}</h3><div>${modelTotal(m)} قطعة — ${money(m.price)}</div></div>`).join('')||'لا يوجد');}
function renderModels(){
const ml=$('modelList');if(!ml)return;
ml.innerHTML=S.models.length?S.models.map(m=>{
const total=modelTotal(m);
const pct=total?Math.min(100,Math.round(delivered(m)/total*100)):0;
const sizesArr=Object.entries(mSizes(m)).map(([s,q])=>{
const st=sizeStock(m,s);
return `<span class="chip xs ${st>0?'ok':'bad'}">${s}: ${st}</span>`;
}).join('');
return `<div class="item">
<div class="ihead">${imgTag(m,'thumb')}<div class="grow">
<b>${esc(m.name)}</b>
<div class="muted sm">${esc(m.sid?sName(m.sid):'ورشتي')} · <span class="stage-badge stage-${m.stage||'cut'}">${STAGE_MAP[m.stage||'cut']}</span></div>
<div class="muted sm">القماش: <b>${money((m.fabM||0)*(m.fabP||0))}</b> (للقطعة <b>${money(fabPiece(m))}</b>)</div>
<div class="muted sm">للقطعة ${money(m.per)} · المقترح ${money(m.price)}</div>
${m.colors?`<div class="muted sm">🎨 ${esc(m.colors)}</div>`:''}
</div></div>
<div class="chips">${sizesArr||'<span class="chip xs">لا مقاسات</span>'}</div>
<div class="mstats f4">
<div><small>الإجمالي</small><b>${total}</b></div>
<div><small>موصّل</small><b>${delivered(m)}</b></div>
<div><small>عند المورد</small><b>${atSup(m)}</b></div>
<div><small>بالمخزن</small><b>${inWh(m)}</b></div>
</div>
<div class="bar"><i style="width:${pct}%"></i></div>
<div class="acts">
${cap('mfgEdit')?`<button class="btn sm gh" onclick="editModel(${m.id})">✏️ تعديل</button><button class="btn sm gh" onclick="duplicateModel(${m.id})">📑 تكرار</button>`:''}
<button class="btn sm gh" onclick="printModel(${m.id})">🖨️</button>
<button class="btn sm wa" onclick="waModel(${m.id})">📱 واتساب</button>
${feat('productionOrder')?`<button class="btn sm gh" data-feat-btn="productionOrder" onclick="productionOrder(${m.id})">📋 أمر إنتاج</button>`:''}
${cap('del')?`<button class="btn sm del" onclick="delModel(${m.id})">حذف</button>`:''}
</div>
</div>`;
}).join(''):empty('لا توجد موديلات');
applyFeatureVisibility();
}

/* ==== بقايا القماش ==== */
function addFabric(){fabricForm(null);}
function fabricForm(id){
if(!cap('fabric'))return toast('ليس لديك صلاحية','error');
const f=id?(S.fabrics||[]).find(x=>x.id===id):null;
openForm(f?'تعديل قماش: '+f.name:'قماش جديد',`<div class="g">
${fld('اسم القماش','🧵',`<input id="dFcName" value="${esc(f?f.name:'')}">`)}
${fld('المتبقي (متر)','📏',`<input id="dFcM" type="number" step="0.1" value="${f?f.meters:''}">`)}
${fld('سعر المتر','💵',`<input id="dFcP" type="number" value="${f?f.price:''}">`)}
${fld('المورد','🤝',`<select id="dFcS"><option value="0">— بدون مورد —</option>${S.suppliers.filter(s=>['fabric','other'].includes(sType(s))).map(s=>`<option value="${s.id}" ${(f&&f.sid)===s.id?'selected':''}>${esc(s.name)}</option>`).join('')}</select>`)}
${fld('ملاحظات','📝',`<input id="dFcN" value="${esc(f?(f.notes||''):'')}">`)}
</div>`,async()=>{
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
function printFabric(id){const f=(S.fabrics||[]).find(x=>x.id===id);if(!f)return;printHTML('قماش '+f.name,tbl(['البند','القيمة'],[['الاسم',esc(f.name)],['المتبقي',f.meters+' متر'],['سعر المتر',money(f.price)],['القيمة',money(f.meters*f.price)],['المورد',esc(f.sid?sName(f.sid):'—')]]));}
function renderFabrics(){
const fl=$('fabricList');if(!fl)return;
fl.innerHTML=(S.fabrics||[]).length?S.fabrics.map(f=>`<div class="item">
<div class="ihead"><div class="avatar">🧵</div><div class="grow"><b>${esc(f.name)}</b><div class="muted sm">${esc(f.sid?sName(f.sid):'—')} · ${money(f.price)}/م</div>${f.notes?`<div class="muted sm">📝 ${esc(f.notes)}</div>`:''}</div></div>
<div class="kpis"><div class="kpi">المتبقي<b>${f.meters}م</b></div><div class="kpi">القيمة<b>${money(f.meters*f.price)}</b></div></div>
<div class="acts">
${cap('fabric')?`<button class="btn sm gh" onclick="fabricForm(${f.id})">✏️ تعديل</button>`:''}
<button class="btn sm wa" onclick="waFabric(${f.id})">📱 واتساب</button>
<button class="btn sm gh" onclick="printFabric(${f.id})">🖨️</button>
${cap('del')?`<button class="btn sm del" onclick="delFabric(${f.id})">🗑️ حذف</button>`:''}
</div>
</div>`).join(''):empty('لا يوجد مخزون قماش');
const fcS=$('fcSup');
if(fcS)fcS.innerHTML='<option value="0">— بدون مورد —</option>'+S.suppliers.filter(s=>['fabric','other'].includes(sType(s))).map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('');
}

/* ==== التوريد - مع إحصائيات شاملة ==== */
function supplyInfo(reset=false){
const rM=$('rMod');if(!rM)return;
const mid=Number(rM.value);
const m=modelOf(mid);
const box=$('supSizes');if(!box)return;
if(!m){box.innerHTML='<div class="muted sm">اختر موديل أولاً لعرض مقاساته</div>';const ri=$('rInfo');if(ri)ri.innerHTML='';return;}
if(reset){
supDraft[mid]={};
} else {
const d=supDraft[mid]||{};
box.querySelectorAll('input[data-sz]').forEach(i=>{d[i.dataset.sz]=i.value;});
supDraft[mid]=d;
}
const d=supDraft[mid]||{};
const sizes=mSizes(m);
box.innerHTML=Object.keys(sizes).map(sz=>`<div class="size-row">
<span style="flex:0 0 40px;font-weight:800">${esc(sz)}</span>
<input class="sz-qty" type="number" min="0" data-sz="${esc(sz)}" value="${esc(d[sz]||0)}" oninput="onSupInput(this)" placeholder="الكمية">
<span class="muted sm">المطلوب: ${sizes[sz]}</span>
</div>`).join('')||'<div class="muted sm">لا مقاسات لهذا الموديل</div>';
updateSupplyTotals();
}
function onSupInput(el){
const rM=$('rMod');if(!rM)return;
const mid=Number(rM.value);
supDraft[mid]=supDraft[mid]||{};
supDraft[mid][el.dataset.sz]=el.value;
updateSupplyTotals();
}
function updateSupplyTotals(){
const rM=$('rMod');if(!rM)return;
const m=modelOf(Number(rM.value));
const box=$('supSizes');if(!box)return;
const inputs=box.querySelectorAll('input[data-sz]');
const totalQty=[...inputs].reduce((a,i)=>a+(parseInt(i.value)||0),0);
const ri=$('rInfo');if(!ri)return;
if(!m){ri.innerHTML='';return;}
if(m.sid){
ri.innerHTML=`
<div class="kpi">موصّل سابقاً<b>${delivered(m)}</b></div>
<div class="kpi">عند المورد<b>${atSup(m)}</b></div>
<div class="kpi">هذه الدفعة<b>${totalQty}</b></div>
<div class="kpi">بالمخزن بعدها<b>${inWh(m)+totalQty}</b></div>`;
} else {
ri.innerHTML=`
<div class="kpi">بالمخزن حالياً<b>${inWh(m)}</b></div>
<div class="kpi">المباع<b>${sold(m)}</b></div>
<div class="kpi">هذه الدفعة<b>${totalQty}</b></div>
<div class="kpi">الإجمالي<b>${modelTotal(m)}</b></div>`;
}
}
async function addSupply(){
if(!can('supply')||!cap('supply'))return toast('ليس لديك صلاحية','error');
const rM=$('rMod'),rD=$('rDate');
if(!rM)return;
const mid=Number(rM.value),date=rD?rD.value||today():today();
const m=modelOf(mid);
if(!m)return toast('اختار موديل','warn');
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
sr.innerHTML=S.rec.length?[...S.rec].sort(byDate).slice(0,80).map(r=>{
const sizesTxt=Object.entries(r.sizes||{}).map(([s,q])=>`${s}:${q}`).join(' · ');
const m=modelOf(r.mid);
return `<div class="ev">
<div class="evi">📦</div>
<div class="grow"><b>${esc(mName(r.mid))}</b>${sizesTxt?`<div class="muted sm">${sizesTxt}</div>`:''}<div class="muted sm">${esc(r.date)}${m&&m.sid?` · من ${esc(sName(m.sid))}`:''}</div></div>
<span class="chip ok">${r.qty}</span>
${cap('del')?`<button class="ib del" onclick="delRec(${r.id})">🗑️</button>`:''}
</div>`;
}).join(''):empty('لا يوجد');
}
const stockTable=()=>S.models.length?tbl(['الموديل','الإجمالي','موصّل','عند المورد','بالمخزن','المباع'],S.models.map(m=>{
const imgHtml=m.img?`<img src="${resolveImg(m.img)}" style="width:36px;height:36px;border-radius:6px;object-fit:cover;vertical-align:middle;"> `:'';
return [imgHtml+esc(m.name),modelTotal(m),delivered(m),atSup(m),inWh(m),sold(m)];
})):empty('لا يوجد');

/* ✅ دالة عرض جدول حالة الموديلات */
function renderStockTable(){
const stb=$('stockTbl');
if(stb)stb.innerHTML=stockTable();
}

/* ✅ إحصائيات التوريد الشاملة */
/* ✅ إحصائيات التوريد الشاملة مع تفاصيل كل مورد في الأسفل */
function renderSupplyStats(){
const statsEl=$('supplyStats');
if(!statsEl)return;

/* إحصائيات عامة */
const totalRecs=S.rec.length;
const totalQty=S.rec.reduce((a,r)=>a+(r.qty||0),0);
const todayRecs=S.rec.filter(r=>r.date===today());
const todayQty=todayRecs.reduce((a,r)=>a+(r.qty||0),0);

/* حساب إجمالي الموصّل والمتبقي لكل الموردين */
const totalDelivered=S.models.reduce((a,m)=>a+delivered(m),0);
const totalAtSup=S.models.reduce((a,m)=>a+atSup(m),0);
const totalDue=S.suppliers.reduce((a,s)=>a+Math.max(0,owed(s.id)),0);

let html=`
<div class="kpis" style="margin-bottom:16px;">
<div class="kpi">إجمالي التوريدات<b>${totalRecs}</b></div>
<div class="kpi">إجمالي الكميات المورّدة<b>${totalQty} قطعة</b></div>
<div class="kpi">توريدات اليوم<b>${todayQty} قطعة</b></div>
<div class="kpi" style="background:linear-gradient(135deg,#059669,#047857);">إجمالي الموصّل لنا<b>${totalDelivered} قطعة</b></div>
<div class="kpi" style="background:linear-gradient(135deg,#d97706,#b45309);">إجمالي المتبقي عند الموردين<b>${totalAtSup} قطعة</b></div>
<div class="kpi" style="background:linear-gradient(135deg,#dc2626,#b91c1c);">مستحقات للموردين<b>${money(totalDue)}</b></div>
</div>`;

/* تفاصيل كل مورد */
const supStats=S.suppliers.map(s=>{
const supModels=modelsOfSup(s.id);
const supRecs=S.rec.filter(r=>{
const m=modelOf(r.mid);
return m&&m.sid===s.id;
});
const recQty=supRecs.reduce((a,r)=>a+(r.qty||0),0);
const totalExpected=supModels.reduce((a,m)=>a+modelTotal(m),0);
const totalDelivered=supModels.reduce((a,m)=>a+delivered(m),0);
const totalAtSup=supModels.reduce((a,m)=>a+atSup(m),0);
const ow=owed(s.id);
return {
id:s.id,name:s.name,phone:s.phone||'',
type:TYPES[sType(s)]||sType(s),icon:TICON[sType(s)]||'🏷️',
modelsCount:supModels.length,recsCount:supRecs.length,recQty:recQty,
expected:totalExpected,delivered:totalDelivered,atSup:totalAtSup,
earned:earned(s.id),paid:paidTo(s.id),owed:ow,
models:supModels
};
}).filter(s=>s.modelsCount>0||s.recsCount>0);

if(supStats.length){
html+=`<h4 style="margin:16px 0 8px;">📋 تفاصيل كل مورد (الموصّل لنا والمتبقي عنده)</h4>`;
html+=supStats.map(s=>{
const pct=s.expected?Math.min(100,Math.round(s.delivered/s.expected*100)):0;
const barColor=pct>=100?'var(--ok)':pct>=50?'var(--warn)':'var(--err)';

/* قائمة الموديلات مع صور مصغرة */
const modelsList=s.models.length?s.models.map(m=>{
const imgHtml=m.img?`<img src="${resolveImg(m.img)}" style="width:40px;height:40px;border-radius:6px;object-fit:cover;flex-shrink:0;">`:`<div style="width:40px;height:40px;border-radius:6px;background:var(--line);display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;">👗</div>`;
const mPct=modelTotal(m)?Math.min(100,Math.round(delivered(m)/modelTotal(m)*100)):0;
return `<div style="display:flex;align-items:center;gap:10px;padding:8px;background:var(--bg);border-radius:8px;margin-top:6px;">
${imgHtml}
<div style="flex:1;min-width:0;">
<b style="font-size:13px;">${esc(m.name)}</b>
<div style="display:flex;gap:8px;font-size:12px;flex-wrap:wrap;">
<span style="color:var(--ok);font-weight:700;">🟢 ${delivered(m)}</span>
<span style="color:var(--warn);font-weight:700;">🟠 ${atSup(m)}</span>
<span class="muted sm">من ${modelTotal(m)}</span>
</div>
<div style="height:4px;background:var(--line);border-radius:2px;margin-top:4px;overflow:hidden;">
<div style="height:100%;width:${mPct}%;background:${mPct>=100?'var(--ok)':mPct>=50?'var(--warn)':'var(--err)'};"></div>
</div>
</div>
</div>`;
}).join(''):'';

return `
<div class="item" style="margin-bottom:12px;border-right:4px solid ${barColor};">
<div class="ihead">
<div class="avatar" style="background:${barColor};">${s.icon}</div>
<div class="grow">
<b>${esc(s.name)}</b>
<div class="muted sm">📋 ${s.type} · 📱 ${esc(s.phone||'—')} · ${s.modelsCount} موديل</div>
</div>
<div class="acts" style="margin:0;">
<button class="btn sm gh" onclick="supplierDetail(${s.id})">📄 التفاصيل الكاملة</button>
<button class="btn sm wa" onclick="waSupplierStatement(${s.id})">📱 واتساب</button>
</div>
</div>

<div class="mstats f4" style="margin-top:10px;">
<div style="background:rgba(5,150,105,0.1);border:1px solid var(--ok);">
<small>🟢 الموصّل لنا</small>
<b style="color:var(--ok);">${s.delivered}</b>
</div>
<div style="background:rgba(217,119,6,0.1);border:1px solid var(--warn);">
<small>🟠 المتبقي عنده</small>
<b style="color:var(--warn);">${s.atSup}</b>
</div>
<div>
<small>الإجمالي المطلوب</small>
<b>${s.expected}</b>
</div>
<div>
<small>عدد التوريدات</small>
<b>${s.recsCount}</b>
</div>
</div>

<div class="bar" style="height:8px;margin:10px 0;">
<i style="width:${pct}%;background:${barColor};"></i>
</div>
<div class="muted sm" style="text-align:center;margin-bottom:8px;">نسبة الإنجاز: <b style="color:${barColor};">${pct}%</b></div>

<div class="kpis" style="grid-template-columns:repeat(3,1fr);margin:8px 0;">
<div class="kpi" style="padding:10px;font-size:12px;">💰 المستحق<b style="font-size:16px;">${money(s.earned)}</b></div>
<div class="kpi" style="padding:10px;font-size:12px;">✅ المدفوع<b style="font-size:16px;">${money(s.paid)}</b></div>
<div class="kpi" style="padding:10px;font-size:12px;${s.owed>0?'background:linear-gradient(135deg,#dc2626,#b91c1c);':''}">⚠️ المتبقي المالي<b style="font-size:16px;">${money(s.owed)}</b></div>
</div>

${modelsList?`<h5 style="margin:10px 0 4px;font-size:13px;">👗 تفاصيل الموديلات:</h5>${modelsList}`:''}
</div>`;
}).join('');
} else {
html+=empty('لا يوجد موردين نشطين بعد — أضف موديلاً واربطه بمورد');
}

statsEl.innerHTML=html;
}
/* ==== الموردين - مع تصفية وصفحة تفاصيل ==== */
function renderSuppliers(){
const sl=$('supList');if(!sl)return;
let suppliers=[...S.suppliers];
if(supplierFilter!=='all'){
suppliers=suppliers.filter(s=>sType(s)===supplierFilter);
}
sl.innerHTML=suppliers.length?suppliers.map(s=>{
const ow=owed(s.id),t=sType(s),rating=s.rating||0;
const stars=feat('supplierRating')?('⭐'.repeat(Math.round(rating))||'—'):'';
return `<div class="item">
<div class="ihead"><div class="avatar">${esc(s.name.charAt(0))}</div><div class="grow"><b>${esc(s.name)}</b><div class="muted sm">${TICON[t]} ${TYPES[t]} · ${esc(s.phone||'—')}</div>${stars?`<div class="muted sm">${stars}</div>`:''}</div><span class="chip ${ow>=0?'warn':'ok'}">${ow>=0?'له '+money(ow):'دفعنا '+money(-ow)}</span></div>
<div class="mstats"><div><small>المستحق</small><b>${money(earned(s.id))}</b></div><div><small>المدفوع</small><b>${money(paidTo(s.id))}</b></div><div><small>الموديلات</small><b>${modelsOfSup(s.id).length}</b></div></div>
<div class="acts">
<button class="btn sm gh" onclick="supplierDetail(${s.id})">📄 التفاصيل</button>
${cap('supEdit')?`<button class="btn sm gh" onclick="walletForm(null,${s.id})">💰 دفعة</button>`:''}
<button class="btn sm gh" data-feat-btn="supplierStatement" onclick="supplierStatement(${s.id})">📊 كشف</button>
<button class="btn sm wa" data-feat-btn="supplierWA" onclick="sendSupReport(${s.id})">📱 واتساب</button>
<button class="btn sm gh" data-feat-btn="supplierPO" onclick="purchaseOrder(${s.id})">🛒 أمر شراء</button>
${cap('supEdit')?`<button class="btn sm gh" onclick="supplierForm(${s.id})">✏️</button>`:''}
${cap('del')?`<button class="btn sm del" onclick="delSupplier(${s.id})">🗑️</button>`:''}
</div>
</div>`;
}).join(''):empty('لا يوجد موردين'+(supplierFilter!=='all'?' بهذا النوع':''));
const filterEl=$('supFilter');
if(filterEl){
filterEl.innerHTML='<button class="btn sm '+(supplierFilter==='all'?'':'gh')+'" onclick="setSupplierFilter(\'all\')">🔍 الكل</button>'+
Object.entries(TYPES).map(([k,v])=>`<button class="btn sm ${supplierFilter===k?'':'gh'}" onclick="setSupplierFilter('${k}')">${TICON[k]} ${v}</button>`).join('');
}
applyFeatureVisibility();
}
function setSupplierFilter(f){
supplierFilter=f;
renderSuppliers();
}
function supplierForm(id){
if(!cap('supEdit'))return toast('ليس لديك صلاحية','error');
const s=id?supOf(id):null;
if(id&&!s){toast('المورد غير موجود','error');return;}
const t=s?sType(s):'workshop';
const ratingVal=s?(s.rating||0):0;
openForm(s?'تعديل مورد: '+s.name:'مورد جديد',`<div class="g">
${fld('الاسم','🧑‍💼',`<input id="dName" value="${esc(s?s.name:'')}">`)}
${fld('النوع','🏷️',`<select id="dType">${Object.entries(TYPES).map(([k,v])=>`<option value="${k}" ${k===t?'selected':''}>${TICON[k]} ${v}</option>`).join('')}</select>`)}
${fld('واتساب','📱',`<input id="dPhone" dir="ltr" value="${esc(s?s.phone:'')}">`)}
${fld('التقييم','⭐',`<select id="dRating">${[0,1,2,3,4,5].map(r=>`<option value="${r}" ${ratingVal===r?'selected':''}>${'⭐'.repeat(r)||'بدون'}</option>`).join('')}</select>`)}
${fld('الجودة','📝',`<input id="dQuality" value="${esc(s?.quality||'')}">`)}
</div>`,async()=>{
const dN=$('dName');const name=dN?dN.value.trim():'';if(!name){toast('أدخل الاسم','warn');return false;}
const dP=$('dPhone'),dT=$('dType'),dR=$('dRating'),dQ=$('dQuality');
const phone=dP?dP.value.trim():'',type=dT?dT.value:'workshop',rating=Number(dR?dR.value:0)||0,quality=dQ?dQ.value.trim():'';
const ok=await commit(T=>{if(id){const x=T.suppliers.find(z=>z.id===id);if(x)Object.assign(x,{name,phone,type,rating,quality});}else T.suppliers.push({id:Date.now(),name,phone,type,rating,quality});},'supplier',s?'تعديل مورد':'مورد جديد',name);
if(ok)toast(s?'تم تعديل المورد ✔':'تمت الإضافة ✔ — ظهر في كل القوائم');
return ok;
});
}
/* ✅ صفحة تفاصيل المورد الكاملة */
function supplierDetail(sid){
const s=supOf(sid);
if(!s)return;
const models=modelsOfSupAny(sid);
const wallets=S.wallet.filter(w=>w.sid===sid).sort(byDate);
const t=sType(s);
const rating=s.rating||0;
const stars='⭐'.repeat(Math.round(rating))||'بدون تقييم';
const blockTotals={};
KS.forEach(k=>{
blockTotals[k]=models.reduce((a,m)=>a+(bSid(m,k)===sid?blkTot(m,k):0),0);
});
const html=`
<div style="text-align:center;margin-bottom:16px;">
<div class="avatar" style="width:80px;height:80px;font-size:36px;margin:0 auto 12px;">${esc(s.name.charAt(0))}</div>
<h3 style="margin:0 0 4px;">${esc(s.name)}</h3>
<div class="muted sm">${TICON[t]} ${TYPES[t]} · 📱 ${esc(s.phone||'—')} · ${stars}</div>
${s.quality?`<div class="muted sm" style="margin-top:6px;">📝 الجودة: ${esc(s.quality)}</div>`:''}
</div>
<div class="kpis">
<div class="kpi">المستحق<b>${money(earned(sid))}</b></div>
<div class="kpi">المدفوع<b>${money(paidTo(sid))}</b></div>
<div class="kpi ${owed(sid)>=0?'':'ok'}">المتبقي<b>${money(owed(sid))}</b></div>
</div>
<h4 class="sub">📦 تفصيل التكاليف حسب البند</h4>
<table>
<tr><th>البند</th><th>المبلغ</th></tr>
${KS.map(k=>`<tr><td>${BLK[k].icon} ${BLK[k].label}</td><td>${money(blockTotals[k])}</td></tr>`).join('')}
<tr style="font-weight:bold;background:rgba(21,128,61,0.1);"><td>الإجمالي</td><td>${money(earned(sid))}</td></tr>
</table>
<h4 class="sub">👗 الموديلات المرتبطة (${models.length})</h4>
${models.length?tbl(['الموديل','الإجمالي','الموصّل','المتبقي','الحالة'],models.map(m=>[
esc(m.name)+(m.deletedAt?' (محذوف)':''),
modelTotal(m),
delivered(m),
atSup(m),
m.stage?STAGE_MAP[m.stage]:'—'
])):empty('لا موديلات')}
<h4 class="sub">💰 الدفعات (${wallets.length})</h4>
${wallets.length?tbl(['التاريخ','النوع','المبلغ','ملاحظة'],wallets.map(w=>[
esc(w.date),
w.type==='deposit'?'💵 دفعة':'↩️ استرداد',
money(w.amount),
esc(w.note||'—')
])):empty('لا دفعات')}
<div class="row" style="margin-top:16px;">
<button class="btn wa full" onclick="waSupplierStatement(${s.id})">📊 إرسال الكشف الكامل واتساب</button>
<button class="btn gh full" onclick="closeEd();supplierForm(${s.id})">✏️ تعديل المورد</button>
${cap('supEdit')?`<button class="btn gh full" onclick="closeEd();walletForm(null,${s.id})">💰 تسجيل دفعة</button>`:''}
</div>
`;
openForm('تفاصيل المورد: '+s.name,html,null);
}
async function delSupplier(id){
if(!can('suppliers')||!cap('del'))return;const s=supOf(id);if(!s)return;
if(!confirm(`حذف المورد "${s.name}"؟`))return;
const snapshot=JSON.stringify(S);
const ok=await commit(T=>{
T.suppliers=T.suppliers.filter(x=>x.id!==id);
T.models.forEach(m=>{
if(m.sid===id)m.sid=0;if(m.fsid===id)m.fsid=0;
if(m.co){['emb','ovh','lab','dye'].forEach(k=>{if(m.co[k]&&m.co[k].sid===id)m.co[k].sid=0;});}
});
(T.archive||[]).forEach(m=>{
if(m.sid===id)m.sid=0;if(m.fsid===id)m.fsid=0;
if(m.co){['emb','ovh','lab','dye'].forEach(k=>{if(m.co[k]&&m.co[k].sid===id)m.co[k].sid=0;});}
});
T.wallet=T.wallet.filter(w=>w.sid!==id);
T.fabrics=(T.fabrics||[]).map(f=>f.sid===id?{...f,sid:0}:f);
},'supplier','حذف مورد',s.name);
if(ok){toast('تم حذف المورد ✔');showUndoBar('تم حذف '+s.name,async()=>{S=JSON.parse(snapshot);saveLocal();refresh();await pushToCloud();toast('تم التراجع ✔');});}
}
function supplierStatement(sid){
const s=supOf(sid);if(!s)return;
const models=modelsOfSupAny(sid);
const lines=models.flatMap(m=>KS.filter(k=>bSid(m,k)===sid).map(k=>[esc(m.name)+(m.deletedAt?' (محذوف)':''),BLK[k].label,money(blkTot(m,k))]));
const wallets=S.wallet.filter(w=>w.sid===sid);
const html=`
<h3>${esc(s.name)} — ${TYPES[sType(s)]}</h3>
<div class="kpis"><div class="kpi">المستحق<b>${money(earned(sid))}</b></div><div class="kpi">المدفوع<b>${money(paidTo(sid))}</b></div><div class="kpi">المتبقي<b>${money(owed(sid))}</b></div></div>
${lines.length?`<h4 class="sub">البنود (تشمل الموديلات المحذوفة)</h4>`+tbl(['الموديل','البند','المبلغ'],lines):''}
${wallets.length?`<h4 class="sub">الدفعات</h4>`+tbl(['التاريخ','النوع','المبلغ','ملاحظة'],wallets.sort(byDate).map(w=>[esc(w.date),w.type==='deposit'?'دفعة':'استرداد',money(w.amount),esc(w.note||'')])):''}
<div class="row" style="margin-top:16px;">
<button class="btn wa full" onclick="waSupplierStatement(${s.id})">📱 إرسال واتساب</button>
</div>
`;
openForm('كشف حساب: '+s.name,html,null);
}
function purchaseOrder(sid){
const s=supOf(sid);if(!s)return;
openForm('أمر شراء — '+s.name,`<div class="g">
${fld('الأمتار','📏',`<input id="poM" type="number" step="0.1">`)}
${fld('السعر','💵',`<input id="poP" type="number">`)}
${fld('ملاحظات','📝',`<input id="poN">`)}
</div>`,()=>{
const poM=$('poM'),poP=$('poP'),poN=$('poN');
const meters=n(poM?poM.value:0),price=n(poP?poP.value:0),note=poN?poN.value.trim():'';
if(!(meters>0)){toast('أدخل الأمتار','warn');return false;}
const total=meters*price;
const num='PO-'+Date.now().toString().slice(-6);
const html=`<div style="font-family:inherit"><h2>أمر شراء ${num}</h2><p>المورد: ${esc(s.name)}</p><p>التاريخ: ${today()}</p><table><tr><th>المطلوب</th><th>السعر</th><th>الإجمالي</th></tr><tr><td>${meters} متر</td><td>${money(price)}</td><td>${money(total)}</td></tr></table>${note?'<p>ملاحظات: '+esc(note)+'</p>':''}</div>`;
openForm('أمر شراء',html,null);
waPurchaseOrder(sid,meters,price,total,num,note);
return true;
});
}
function walletForm(id,fixedSid){
if(!cap('supEdit'))return toast('ليس لديك صلاحية','error');
const w=id?S.wallet.find(x=>x.id===id):null;
const sid=fixedSid!==undefined?fixedSid:(w?w.sid:(S.suppliers[0]?.id||0));
const supSel=`<select id="dSup">${S.suppliers.map(s=>`<option value="${s.id}" ${s.id===sid?'selected':''}>${esc(s.name)}</option>`).join('')}</select>`;
openForm(w?'تعديل حركة':'دفعة',`<div class="g">
${fixedSid===undefined?fld('المورد','🤝',supSel):''}
${fld('النوع','↕️',`<select id="dType"><option value="deposit" ${!w||w.type==='deposit'?'selected':''}>دفعة له</option><option value="withdraw" ${w&&w.type==='withdraw'?'selected':''}>استرداد</option></select>`)}
${fld('المبلغ','💵',`<input id="dAmt" type="number" value="${w?w.amount:''}">`)}
${fld('ملاحظة','📝',`<input id="dNote" value="${esc(w?w.note:'')}">`)}
${fld('التاريخ','📅',`<input id="dDate" type="date" value="${w?w.date:today()}">`)}
</div>`,async()=>{
const dA=$('dAmt'),dT=$('dType'),dN=$('dNote'),dD=$('dDate'),dS=$('dSup');
const amount=n(dA?dA.value:0);if(!(amount>0)){toast('مبلغ صحيح','warn');return false;}
const sidv=fixedSid!==undefined?fixedSid:Number(dS?dS.value:0);if(!sidv){toast('اختار المورد','warn');return false;}
const rec={id:id||Date.now(),sid:sidv,type:dT?dT.value:'deposit',amount,note:dN?dN.value.trim():'',date:dD?dD.value||today():today()};
const ok=await commit(T=>{if(id){const i=T.wallet.findIndex(x=>x.id===id);T.wallet[i]=rec;}else T.wallet.push(rec);},'wallet','حركة مالية',`${sName(sidv)} — ${money(amount)}`);
if(ok)toast('تم الحفظ ✔');
return ok;
});
}

/* ================================================================
   ==== نظام واتساب الكامل (فورم + كارت مصور) ====
   ================================================================ */
function openWaForm(title,text,imageUrl,showCard,phone){
waContext.text=text||'';
waContext.image=imageUrl||null;
waContext.phone=phone||'';
waContext.cardImage=null;
const waDlg=$('waDlg');
if(!waDlg){
window.open('https://wa.me/'+(phone||'')+'?text='+encodeURIComponent(text),'_blank');
return;
}
const waPhone=$('waPhone');
if(waPhone)waPhone.value=phone||'';
const waText=$('waText');
if(waText)waText.value=text||'';
const waImg=$('waImg');
if(waImg)waImg.value='';
const waImgPrev=$('waImgPrev');
if(waImgPrev){
waImgPrev.src=imageUrl||'';
waImgPrev.style.display=imageUrl?'block':'none';
}
const waCardSection=$('waCardSection');
if(waCardSection){
waCardSection.style.display=showCard?'block':'none';
}
if(showCard){
setTimeout(()=>generateWaCard(),100);
}
const titleEl=waDlg.querySelector('h3');
if(titleEl)titleEl.textContent='📱 '+(title||'إرسال عبر واتساب');
waDlg.showModal();
}
function closeWa(){
const waDlg=$('waDlg');
if(waDlg)waDlg.close();
}
function generateWaCard(){
const canvas=document.createElement('canvas');
const ctx=canvas.getContext('2d');
canvas.width=800;
canvas.height=1000;
const gradient=ctx.createLinearGradient(0,0,0,canvas.height);
gradient.addColorStop(0,'#7a1f3d');
gradient.addColorStop(1,'#5a1530');
ctx.fillStyle=gradient;
ctx.fillRect(0,0,canvas.width,canvas.height);
ctx.fillStyle='rgba(255,255,255,0.05)';
ctx.beginPath();
ctx.arc(700,100,150,0,Math.PI*2);
ctx.fill();
ctx.beginPath();
ctx.arc(100,900,120,0,Math.PI*2);
ctx.fill();
ctx.fillStyle='#ffffff';
ctx.font='bold 42px Cairo, Arial, sans-serif';
ctx.textAlign='center';
ctx.fillText(S.settings.storeName||'Miss Egypt',canvas.width/2,80);
ctx.strokeStyle='rgba(255,255,255,0.3)';
ctx.lineWidth=2;
ctx.beginPath();
ctx.moveTo(100,110);
ctx.lineTo(700,110);
ctx.stroke();
const waCardPrev=$('waCardPrev');
function drawCardText(y){
ctx.fillStyle='#ffffff';
ctx.textAlign='center';
const lines=waContext.text.split('\n');
let lineY=y;
lines.forEach((line)=>{
const cleanLine=line.replace(/\*/g,'').replace(/─/g,'').trim();
if(cleanLine){
if(lineY===y){
ctx.font='bold 36px Cairo, Arial, sans-serif';
ctx.fillStyle='#ffd700';
} else {
ctx.font='bold 26px Cairo, Arial, sans-serif';
ctx.fillStyle='#ffffff';
}
ctx.fillText(cleanLine,canvas.width/2,lineY);
lineY+=45;
}
});
ctx.font='bold 22px Cairo, Arial, sans-serif';
ctx.fillStyle='rgba(255,255,255,0.7)';
ctx.fillText('🌸 شكراً لتعاملكم معنا 🌸',canvas.width/2,canvas.height-40);
}
function finishCard(){
const cardDataUrl=canvas.toDataURL('image/png');
waContext.cardImage=cardDataUrl;
if(waCardPrev){
waCardPrev.src=cardDataUrl;
waCardPrev.style.display='block';
}
}
if(waContext.image){
const img=new Image();
img.crossOrigin='anonymous';
img.onload=function(){
const imgW=500,imgH=500;
const imgX=(canvas.width-imgW)/2,imgY=150;
ctx.fillStyle='#ffffff';
ctx.fillRect(imgX-10,imgY-10,imgW+20,imgH+20);
ctx.drawImage(img,imgX,imgY,imgW,imgH);
drawCardText(imgY+imgH+60);
finishCard();
};
img.onerror=function(){
drawCardText(210);
finishCard();
};
img.src=waContext.image;
} else {
drawCardText(260);
finishCard();
}
}
function sendWaNow(){
const waPhone=$('waPhone');
const waText=$('waText');
const phone=waPhone?waPhone.value.replace(/\D/g,''):'';
const text=waText?waText.value:'';
if(!text&&!waContext.cardImage){
toast('أدخل نص الرسالة','warn');
return;
}
let url='https://wa.me/';
if(phone)url+=phone;
url+='?text='+encodeURIComponent(text);
window.open(url,'_blank');
if(waContext.cardImage){
setTimeout(()=>{
const download=confirm('هل تريد تنزيل الكارت المصور لإرساله كصورة؟\n\nموافق = تنزيل 📥\nإلغاء = الاكتفاء بالنص');
if(download){
const a=document.createElement('a');
a.href=waContext.cardImage;
a.download='miss-egypt-card-'+today()+'.png';
a.click();
toast('تم تنزيل الكارت ✔ — أرفقه في المحادثة','success');
}
},500);
}
closeWa();
}
function setupWaImgUpload(){
const waImg=$('waImg');
if(waImg){
waImg.onchange=e=>{
const f=e.target.files[0];
if(!f)return;
compress(f,800,d=>{
waContext.image=d;
const waImgPrev=$('waImgPrev');
if(waImgPrev){
waImgPrev.src=d;
waImgPrev.style.display='block';
}
const waCardSection=$('waCardSection');
if(waCardSection&&waCardSection.style.display!=='none'){
generateWaCard();
}
});
};
}
const waCardBtn=$('waCardBtn');
if(waCardBtn){
waCardBtn.onclick=()=>generateWaCard();
}
const waDlg=$('waDlg');
if(waDlg){
waDlg.addEventListener('click',e=>{
if(e.target===waDlg)waDlg.close();
});
}
}

/* ==== دوال واتساب لكل الأقسام ==== */
function waModel(id){
const m=modelOf(id);
if(!m)return;
const sizesTxt=Object.entries(mSizes(m)).map(([s,q])=>`${s}: ${q}`).join(' · ');
const sup=m.sid?supOf(m.sid):null;
const phone=sup?(sup.phone||'').replace(/\D/g,''):'';
const text=`*${S.settings.storeName}*
*أمر إنتاج: ${m.name}*
──────────────
📊 العدد النهائي: ${modelTotal(m)} قطعة
📐 المقاسات: ${sizesTxt||'—'}
🎨 الألوان: ${m.colors||'—'}
📏 أمتار القماش: ${m.fabM||0} متر
🏭 الورشة: ${m.sid?sName(m.sid):'ورشتنا'}
📅 التسليم: ${m.due||'—'}
──────────────
💰 التكلفة: ${money(m.per)} للقطعة
🏷️ السعر المقترح: ${money(m.price)}

شكراً لتعاونكم 🌸`;
const imgUrl=resolveImg(m.img);
openWaForm('تفاصيل الموديل: '+m.name,text,imgUrl,true,phone);
}
function sendSupReport(sid){
const s=supOf(sid);
if(!s)return;
const num=(s.phone||'').replace(/\D/g,'');
const t=sType(s);
const text=`*${S.settings.storeName}*
*ملخص المورد: ${s.name}*
──────────────
🏷️ النوع: ${TICON[t]} ${TYPES[t]}
📱 الهاتف: ${s.phone||'—'}
──────────────
💰 المستحق: ${money(earned(s.id))}
✅ المدفوع: ${money(paidTo(s.id))}
⚠️ المتبقي: ${money(owed(s.id))}
──────────────
📦 الموديلات: ${modelsOfSup(s.id).length}
${s.quality?`📝 الجودة: ${s.quality}`:''}

نرجو التأكيد على المتبقي 🙏`;
openWaForm('ملخص المورد: '+s.name,text,null,true,num);
}
function waSupplierStatement(sid){
const s=supOf(sid);
if(!s)return;
const num=(s.phone||'').replace(/\D/g,'');
const models=modelsOfSupAny(sid);
const lines=models.flatMap(m=>
KS.filter(k=>bSid(m,k)===sid).map(k=>
`• ${m.name}${m.deletedAt?' (محذوف)':''} — ${BLK[k].label}: ${money(blkTot(m,k))}`
)
).join('\n');
const wallets=S.wallet.filter(w=>w.sid===sid);
const walletLines=wallets.sort(byDate).map(w=>
`• ${w.date} — ${w.type==='deposit'?'دفعة':'استرداد'}: ${money(w.amount)}`
).join('\n');
const text=`*${S.settings.storeName}*
*كشف حساب: ${s.name}*
──────────────
💰 المستحق: ${money(earned(sid))}
✅ المدفوع: ${money(paidTo(sid))}
⚠️ المتبقي: ${money(owed(sid))}
──────────────
📦 البنود:
${lines||'لا يوجد'}
──────────────
💵 الدفعات:
${walletLines||'لا يوجد'}

نرجو المراجعة والتأكيد 🙏`;
openWaForm('كشف حساب: '+s.name,text,null,true,num);
}
function waSupply(){
const rM=$('rMod');
if(!rM){toast('لا يوجد موديل محدد','warn');return;}
const m=modelOf(Number(rM.value));
if(!m){toast('اختر موديل أولاً','warn');return;}
const sup=m.sid?supOf(m.sid):null;
const num=sup?(sup.phone||'').replace(/\D/g,''):'';
const box=$('supSizes');
const inputs=box?box.querySelectorAll('input[data-sz]'):[];
const sizesArr=[...inputs].filter(i=>parseInt(i.value)>0).map(i=>`${i.dataset.sz}: ${i.value}`);
const sizesTxt=sizesArr.join(' · ')||'—';
const totalQty=[...inputs].reduce((a,i)=>a+(parseInt(i.value)||0),0);
const text=`*${S.settings.storeName}*
*📦 توريد جديد*
──────────────
👗 الموديل: ${m.name}
🏭 الورشة: ${m.sid?sName(m.sid):'ورشتنا'}
📅 التاريخ: ${today()}
──────────────
📐 الكميات: ${sizesTxt}
🔢 إجمالي الدفعة: ${totalQty} قطعة
──────────────
📊 موصّل سابقاً: ${delivered(m)}
⏳ المتبقي عند المورد: ${atSup(m)}
📦 بالمخزن بعد التوريد: ${inWh(m)+totalQty}
──────────────
👗 إجمالي الموديل: ${modelTotal(m)} قطعة

في انتظار التأكيد 🙏`;
const imgUrl=resolveImg(m.img);
openWaForm('توريد: '+m.name,text,imgUrl,true,num);
}
function waInvoice(id){
const s=S.sales.find(x=>x.id===id);
if(!s)return;
const m=modelOf(s.mid);
if(!m)return;
const disc=s.disc||0;
const total=s.qty*s.price*(1-disc/100);
const cust=(S.customers||[]).find(c=>c.name===s.cust);
const phone=cust?(cust.phone||'').replace(/\D/g,''):'';
const text=`*${S.settings.storeName}*
*فاتورة: ${s.no}*
──────────────
📅 التاريخ: ${s.date}
👤 العميل: ${s.cust||'—'}
──────────────
👗 الموديل: ${m.name}${s.size?' — مقاس '+s.size:''}
🔢 الكمية: ${s.qty}
💵 السعر: ${money(s.price)}
${disc?`🏷️ الخصم: ${disc}%`:''}
──────────────
💰 الإجمالي: ${money(total)}

شكراً لتعاملكم معنا 🌸`;
const imgUrl=resolveImg(m.img);
openWaForm('فاتورة: '+s.no,text,imgUrl,true,phone);
}
function waShip(id){
const s=S.shipments.find(x=>x.id===id);
if(!s)return;
const num=(s.phone||'').replace(/\D/g,'');
const text=`*${S.settings.storeName}*
*طلب شحن: ${s.no}*
──────────────
👤 العميل: ${s.cust}
📦 الحالة: ${SHIP_STATUS[s.status]||s.status}
${s.carrier?`🚛 الشحن: ${s.carrier}`:''}
${s.track?`🔢 رقم التتبع: ${s.track}`:''}
${s.cost?`💵 التكلفة: ${money(s.cost)}`:''}
──────────────
📍 العنوان: ${s.addr||'—'}

شكراً لاختياركم ${S.settings.storeName} 🌸`;
openWaForm('شحن: '+s.no,text,null,true,num);
}
function waCustomer(name){
const c=(S.customers||[]).find(x=>x.name===name);
if(!c)return;
const num=(c.phone||'').replace(/\D/g,'');
const custSales=S.sales.filter(s=>s.cust===name);
const total=custSales.reduce((a,s)=>a+s.qty*s.price*(1-(s.disc||0)/100),0);
const lastDate=custSales.length?custSales.sort(byDate)[0].date:'—';
const text=`*${S.settings.storeName}*
*ملخص العميل: ${c.name}*
──────────────
📱 الهاتف: ${c.phone||'—'}
──────────────
🧾 عدد الفواتير: ${custSales.length}
💰 إجمالي التعاملات: ${money(total)}
📅 آخر عملية: ${lastDate}
──────────────
${c.notes?`📝 ملاحظات: ${c.notes}`:''}

نتشرف بخدمتكم دائماً 🌸`;
openWaForm('مراسلة العميل: '+name,text,null,true,num);
}
function waFabric(id){
const f=(S.fabrics||[]).find(x=>x.id===id);
if(!f)return;
const sup=f.sid?supOf(f.sid):null;
const num=sup?(sup.phone||'').replace(/\D/g,''):'';
const text=`*${S.settings.storeName}*
*تفاصيل القماش: ${f.name}*
──────────────
📏 المتبقي: ${f.meters} متر
💵 سعر المتر: ${money(f.price)}
💰 الإجمالي: ${money(f.meters*f.price)}
${f.sid?`🤝 المورد: ${sName(f.sid)}`:''}
──────────────
${f.notes?`📝 ملاحظات: ${f.notes}`:''}

في انتظار ردكم 🙏`;
openWaForm('تفاصيل القماش',text,null,true,num);
}
function shareCatalogWA(){
const lines=S.models.map(m=>
`• ${m.name} — ${money(m.price)}${m.sizes?' ['+Object.keys(mSizes(m)).join(',')+']':''}`
).join('\n');
const text=`*${S.settings.storeName}*
*🛍️ الكتالوج الكامل*
──────────────
${lines||'لا موديلات'}
──────────────
📞 للطلب تواصل معنا
🌸 شكراً لاهتمامكم 🌸`;
openWaForm('مشاركة الكتالوج',text,null,true,'');
}
function waPurchaseOrder(sid,meters,price,total,num,note){
const s=supOf(sid);
if(!s)return;
const phone=(s.phone||'').replace(/\D/g,'');
const text=`*${S.settings.storeName}*
*🛒 أمر شراء: ${num}*
──────────────
🤝 المورد: ${s.name}
📅 التاريخ: ${today()}
──────────────
📏 المطلوب: ${meters} متر
💵 سعر المتر: ${money(price)}
💰 الإجمالي: ${money(total)}
──────────────
${note?`📝 ملاحظات: ${note}`:''}

نرجو التأكيد 🙏`;
openWaForm('أمر شراء: '+num,text,null,true,phone);
}
function sendGeneralReport(){
const text=`*${S.settings.storeName}*
*تقرير عام*
──────────────
${S.models.map(m=>`• ${m.name}: بالمخزن ${inWh(m)}`).join('\n')}
──────────────
📊 إجمالي الموديلات: ${S.models.length}
💰 مستحق الموردين: ${money(S.suppliers.reduce((a,s)=>a+Math.max(0,owed(s.id)),0))}

${today()}`;
openWaForm('تقرير عام',text,null,true,'');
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
const disc=s.disc||0;
const total=s.qty*s.price*(1-disc/100);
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
async function delSale(id){
if(!can('sales')||!cap('del'))return;
const s=S.sales.find(x=>x.id===id);
if(!s||!confirm('حذف؟'))return;
const snapshot=JSON.stringify(S);
const ok=await commit(T=>{T.sales=T.sales.filter(x=>x.id!==id);},'sale','حذف فاتورة',mName(s.mid));
if(ok)showUndoBar('تم حذف الفاتورة',async()=>{S=JSON.parse(snapshot);saveLocal();refresh();await pushToCloud();toast('تم التراجع ✔');});
}
function renderSales(){
const st=$('salesTbl');if(!st)return;
st.innerHTML=S.sales.length?tbl(['رقم','التاريخ','الموديل','المقاس','العميل','الكمية','الإجمالي',''],[...S.sales].sort(byDate).slice(0,100).map(s=>{
const disc=s.disc||0;
const total=s.qty*s.price*(1-disc/100);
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
if(shSt)shSt.value='new';
toast('تم إضافة الطلب '+no+' ✔');
}
}
async function delShip(id){
if(!cap('del'))return;
const s=S.shipments.find(x=>x.id===id);
if(!s||!confirm('حذف؟'))return;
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
<button class="btn sm wa" onclick="waShip(${s.id})">📱 واتساب</button>
${cap('del')?`<button class="btn sm del" onclick="delShip(${s.id})">🗑️</button>`:''}
</div>
</div>`).join(''):empty('لا طلبات شحن بعد');
}

/* ==== العملاء CRM ==== */
function renderCustomers(){
const cl=$('custList2');if(!cl)return;
const byCust={};
(S.customers||[]).forEach(c=>{byCust[c.name]={name:c.name,phone:c.phone||'',notes:c.notes||'',count:0,total:0,last:''};});
S.sales.forEach(s=>{
const c=s.cust||'—';
if(!byCust[c])byCust[c]={name:c,phone:'',notes:'',count:0,total:0,last:''};
byCust[c].count++;
byCust[c].total+=s.qty*s.price*(1-(s.disc||0)/100);
if(!byCust[c].last||s.date>byCust[c].last)byCust[c].last=s.date;
});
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
const name=qN.value.trim();
if(!name){toast('أدخل اسم العميل','warn');return;}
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
const nm=cN?cN.value.trim():'';
if(!nm){toast('أدخل الاسم','warn');return false;}
const phone=cP?cP.value.trim():'',notes=cNo?cNo.value.trim():'';
const ok=await commit(T=>{
T.customers=T.customers||[];
if(c&&nm!==c.name)T.sales.forEach(s=>{if(s.cust===c.name)s.cust=nm;});
const x=T.customers.find(z=>z.name===(c?c.name:nm));
if(x)Object.assign(x,{name:nm,phone,notes});
else T.customers.push({id:Date.now(),name:nm,phone,notes});
},'customer',c?'تعديل عميل':'عميل جديد',nm);
if(ok)toast('تم الحفظ ✔ — ظهر في كل القوائم');
return ok;
});
}
function delCustomer(name){
if(!cap('del'))return;
if(!confirm('حذف العميل '+name+'؟ (لن تُحذف فواتيره)'))return;
commit(T=>{T.customers=(T.customers||[]).filter(x=>x.name!==name);},'customer','حذف عميل',name);
toast('تم الحذف');
}
function custStatement(name){
const sales=S.sales.filter(s=>s.cust===name).sort(byDate);
openForm('كشف حساب: '+name,`<div class="kpis"><div class="kpi">الفواتير<b>${sales.length}</b></div><div class="kpi">الإجمالي<b>${money(sales.reduce((a,s)=>a+s.qty*s.price*(1-(s.disc||0)/100),0))}</b></div></div>`+(sales.length?tbl(['التاريخ','الفاتورة','الموديل','الكمية','الإجمالي'],sales.map(s=>[esc(s.date),esc(s.no||'—'),esc(mName(s.mid)),s.qty,money(s.qty*s.price*(1-(s.disc||0)/100))])):empty('لا فواتير')),null);
}

/* ==== العروض ==== */
function addCoupon(){
if(!cap('offer'))return toast('ليس لديك صلاحية','error');
const cpC=$('cpCode'),cpP=$('cpPct'),cpE=$('cpExp');
if(!cpC||!cpP)return;
const code=cpC.value.trim().toUpperCase(),pct=n(cpP.value),exp=cpE?cpE.value:'';
if(!code||!pct){toast('أدخل الكود والنسبة','warn');return;}
commit(T=>{T.coupons.push({id:Date.now(),code,pct,exp});},'coupon','كوبون جديد',code);
cpC.value='';cpP.value='';
toast('تمت الإضافة ✔');
}
function delCoupon(id){
if(!cap('del'))return;
if(!confirm('حذف؟'))return;
commit(T=>{T.coupons=T.coupons.filter(x=>x.id!==id);},'coupon','حذف كوبون');
toast('تم الحذف');
}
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
const days={};
sales.forEach(s=>days[s.date]=(days[s.date]||0)+s.qty*s.price*(1-(s.disc||0)/100));
const labels=Object.keys(days).sort();
const ch=$('chart');
if(window.Chart&&ch){
if(chart)chart.destroy();
chart=new Chart(ch,{type:'bar',data:{labels,datasets:[{label:'الإيرادات',data:labels.map(k=>days[k]),backgroundColor:'#7a1f3d',borderRadius:10}]},options:{plugins:{legend:{display:false}},scales:{y:{beginAtZero:true}}}});
}
const rm=$('repModels');
if(rm)rm.innerHTML=S.models.length?tbl(['الموديل','الإجمالي','موصّل','بالمخزن','المباع'],S.models.map(m=>[esc(m.name),modelTotal(m),delivered(m),inWh(m),sold(m)])):empty('لا يوجد');
const sizeStats={};
S.sales.filter(s=>inR(s.date)).forEach(s=>{
const k=(s.size||'—');
if(!sizeStats[k])sizeStats[k]={qty:0,rev:0};
sizeStats[k].qty+=s.qty;
sizeStats[k].rev+=s.qty*s.price*(1-(s.disc||0)/100);
});
const szRows=Object.entries(sizeStats).sort((a,b)=>b[1].qty-a[1].qty).map(([k,v])=>[k,v.qty,money(v.rev)]);
const rs=$('repSizes');
if(rs)rs.innerHTML=szRows.length?tbl(['المقاس','الكمية','الإيرادات'],szRows):empty('لا يوجد');
const ships=S.shipments.filter(x=>inR(x.date));
const rsh=$('repShipping');
if(rsh)rsh.innerHTML=ships.length?tbl(['رقم','العميل','الحالة','التكلفة'],ships.map(x=>[esc(x.no||'—'),esc(x.cust),SHIP_STATUS[x.status]||x.status,money(x.cost||0)])):empty('لا يوجد');
const rSu=$('repSup');
if(rSu)rSu.innerHTML=S.suppliers.length?tbl(['المورد','المستحق','المدفوع','المتبقي'],S.suppliers.map(s=>[esc(s.name),money(earned(s.id)),money(paidTo(s.id)),money(owed(s.id))])):empty('لا يوجد');
const profitRows=S.models.map(m=>{
const q=sold(m);
const rev=q*m.price;
const cost=q*m.per;
const profit=rev-cost;
return [esc(m.name),q,money(rev),money(cost),`<b class="${profit<0?'neg':'okTxt'}">${money(profit)}</b>`];
});
const rP=$('repProfit');
if(rP)rP.innerHTML=profitRows.length?tbl(['الموديل','المباع','الإيراد','التكلفة','الربح'],profitRows):empty('لا يوجد');
}
function exportCSV(){
const rows=[['التاريخ','رقم الفاتورة','الموديل','المقاس','العميل','الكمية','السعر','الخصم%','الإجمالي']];
S.sales.forEach(s=>{
const disc=s.disc||0;
const tot=s.qty*s.price*(1-disc/100);
rows.push([s.date,s.no||'',mName(s.mid),s.size||'',s.cust||'',s.qty,s.price,disc,tot]);
});
const csv='\uFEFF'+rows.map(r=>r.map(x=>`"${String(x).replace(/"/g,'""')}"`).join(',')).join('\n');
const a=document.createElement('a');
a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
a.download='sales-'+today()+'.csv';
a.click();
toast('تم تصدير Excel ✔');
}
function printGeneralReport(){
const rk=$('repKpis'),rm=$('repModels'),rSu=$('repSup');
printHTML('التقرير',(rk?rk.outerHTML:'')+(rm?rm.outerHTML:'')+(rSu?rSu.outerHTML:''));
}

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
function openSearch(){
const sb=$('searchBox');if(sb)sb.classList.add('on');
const si=$('searchInput');if(si)si.value='';
const sr=$('searchResults');if(sr)sr.innerHTML='<div class="empty">اكتب للبحث...</div>';
setTimeout(()=>{const si=$('searchInput');if(si)si.focus();},80);
}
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
(S.customers||[]).forEach(c=>{if(c.name.toLowerCase().includes(q))results.push({t:'عميل',n:c.name,d:c.phone||'',go:()=>('customers')});});
sr.innerHTML=results.length?results.slice(0,30).map((r,i)=>`<div class="sr-item" onclick="goSearch(${i})"><span class="chip xs">${r.t}</span><div class="grow"><b>${esc(r.n)}</b><div class="muted sm">${esc(r.d)}</div></div></div>`).join(''):'<div class="empty">لا نتائج</div>';
window.__sr=results;
}
function goSearch(i){const r=(window.__sr||[])[i];if(!r)return;closeSearch();if(r.go)r.go();}

/* ==== نوافذ ==== */
function openForm(title,body,onSave){
const et=$('edTitle');if(et)et.textContent=title;
const eb=$('edBody');if(eb)eb.innerHTML=body;
formSave=onSave;
const es=$('edSave');if(es)es.style.display=onSave?'':'none';
const ed=$('edDlg');if(ed)ed.showModal();
}
function closeEd(){const ed=$('edDlg');if(ed)ed.close();}
async function submitForm(){if(formSave){const ok=await formSave();if(ok!==false)closeEd();}}

/* ==== إعداد Supabase ==== */
function showSqlHelper(){
const sqlScript=`insert into storage.buckets (id, name, public) values ('backups','backups',true) on conflict (id) do update set public=true;
insert into storage.buckets (id, name, public) values ('images','images',true) on conflict (id) do update set public=true;
drop policy if exists "Public access backups" on storage.objects;
create policy "Public access backups" on storage.objects for all to public using (bucket_id='backups') with check (bucket_id='backups');
drop policy if exists "Public access images" on storage.objects;
create policy "Public access images" on storage.objects for all to public using (bucket_id='images') with check (bucket_id='images');`;
const html=`
<div class="g" style="grid-template-columns:1fr;">
<p>🔧 اتبع الخطوات التالية مرة واحدة فقط لإعداد التخزين السحابي:</p>
<ol style="padding-right:20px;line-height:2;">
<li>افتح لوحة تحكم <a href="https://supabase.com/dashboard" target="_blank" style="color:var(--b);font-weight:bold;">Supabase</a></li>
<li>اختر مشروعك</li>
<li>اضغط على <b>SQL Editor</b> من القائمة الجانبية</li>
<li>الصق السكربت التالي</li>
<li>اضغط <b>Run</b></li>
</ol>
<textarea id="sqlScript" rows="8" style="width:100%;font-family:monospace;font-size:12px;padding:10px;border:2px solid var(--line);border-radius:8px;background:#1e293b;color:#e2e8f0;">${sqlScript}</textarea>
<button class="btn full" onclick="navigator.clipboard.writeText(document.getElementById('sqlScript').value).then(()=>toast('تم نسخ السكربت ✔','success'))">📋 نسخ السكربت</button>
</div>`;
openForm('🔧 إعداد Supabase',html,null);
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
if(r.error&&/not found|doesn't exist/i.test(r.error.message||'')){
try{await sb.storage.createBucket('backups',{public:true});}catch(e){}
r=await doUpload();
}
if(r.error)throw r.error;
toast('تم رفع النسخة للسحابة ✔');
addLog('setting','نسخة سحابية',path);
setSyncBadge('synced');
loadCloudBackups();
}catch(e){console.error(e);toast('فشل الرفع: '+e.message+' — اضغط 🔧 إعداد Supabase','error');setSyncBadge('error');}
}
async function loadCloudBackups(){
const box=$('cloudSnaps');if(!box)return;
if(!sb){box.innerHTML=empty('لا يوجد اتصال');return;}
try{
box.innerHTML='<div class="muted sm">جارٍ التحميل...</div>';
const {data,error}=await sb.storage.from('backups').list('',{limit:30,sortBy:{column:'created_at',order:'desc'}});
if(error)throw error;
const files=(data||[]).filter(f=>f.name.endsWith('.json'));
box.innerHTML=files.length?files.map(f=>`<div class="ev">
<div class="evi">☁️</div>
<div class="grow"><b>${esc(f.name)}</b><div class="muted sm">${(f.metadata?.size/1024||0).toFixed(1)} KB · ${new Date(f.created_at).toLocaleString('ar-EG')}</div></div>
${cap('backup')?`<button class="btn sm gh" onclick="restoreCloudBackup('${esc(f.name)}')">استعادة</button>`:''}
</div>`).join(''):empty('لا نسخ سحابية');
}catch(e){console.error(e);box.innerHTML=empty('فشل تحميل القائمة — جرب 🔧 إعداد Supabase');}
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
function exportBackup(){
const backup={version:'20.2',timestamp:new Date().toISOString(),data:S};
const a=document.createElement('a');
a.href=URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}));
a.download='miss-egypt-backup-'+today()+'.json';
a.click();
toast('تم تنزيل النسخة الاحتياطية ✔');
}
async function importBackup(file){
if(!file)return;
try{
const text=await file.text();
const parsed=JSON.parse(text);
const data=parsed.data||parsed;
if(!data||typeof data!=='object'||!Array.isArray(data.users)){
toast('ملف النسخة الاحتياطية غير صالح','error');
return;
}
if(!confirm('⚠️ سيتم استبدال جميع البيانات الحالية بالبيانات المستوردة. هل أنت متأكد؟'))return;
data.users.forEach(u=>{
if(u.username==='admin'&&!u.hash){
u.hash='8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92';
}
});
S=migrate(data);
normalizeRoles();
saveLocal();
if(navigator.onLine&&window.sb){
try{await pushToCloud();}catch(e){console.warn('فشل الرفع السحابي',e);}
}
toast('تم استيراد النسخة الاحتياطية بنجاح ✔','success');
setTimeout(()=>location.reload(),800);
}catch(err){
console.error('خطأ في الاستيراد:',err);
toast('فشل الاستيراد: تأكد من صحة الملف','error');
}
}
function resetAll(){
if(!confirm('مسح الكل؟')||!confirm('تأكيد أخير؟'))return;
localStorage.removeItem(KEY);localStorage.removeItem(LOGO_KEY);localStorage.removeItem(SNAP_KEY);localStorage.removeItem(PENDING_KEY);
localStorage.removeItem(MFG_KEY);localStorage.removeItem(MFG_FIELDS_KEY);
sessionStorage.clear();location.reload();
}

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
try{
createSnapshot('نسخة استرداد قبل المسح — '+new Date().toLocaleString('ar-EG'));
exportBackup();
await new Promise(r=>setTimeout(r,1500));
}catch(e){console.warn('فشل إنشاء النسخة الاحتياطية',e);}
const allKeys=[KEY,LOGO_KEY,SNAP_KEY,PENDING_KEY,AUTO_KEY,MFG_KEY,MFG_FIELDS_KEY,ATT,LOCK,'settingsAccordionState','me_last_backup',...OLD];
allKeys.forEach(k=>{try{localStorage.removeItem(k);}catch(e){}});
try{sessionStorage.clear();}catch(e){}
if(sb&&navigator.onLine){
try{
setSyncBadge('syncing');
await sb.from('store_data').delete().eq('store_id','default');
try{
const {data:files}=await sb.storage.from('backups').list();
if(files&&files.length){
const paths=files.map(f=>f.name);
await sb.storage.from('backups').remove(paths);
}
}catch(e){console.warn('فشل حذف النسخ السحابية',e);}
setSyncBadge('synced');
}catch(e){console.error('فشل الحذف من السحابة:',e);toast('تم الحذف محلياً فقط — فشل الحذف من السحابة','warn');}
}
S=freshState();
pendingQueue=[];
pendingLocal=false;
saveLocal();
toast('✅ تم حذف كل البيانات بنجاح','success');
setTimeout(()=>{location.reload();},1000);
}

/* ==== الدخول - مع إصلاح تذكرني ==== */
function lockLeft(){return Math.max(0,(parseInt(localStorage.getItem(LOCK)||'0')-Date.now())/1000);}

function enter(u){
me=u;
normalizeRoles();
const loginEl=$('login');if(loginEl)loginEl.classList.add('hidden');
const appEl=$('app');if(appEl)appEl.classList.remove('hidden');
const whoEl=$('who');if(whoEl)whoEl.textContent='👤 '+u.username+' · '+(S.roles[u.role]?.name||u.role);
buildNav();
const adminBox=$('adminBox');if(adminBox)adminBox.classList.toggle('hidden',u.role!=='admin');
resetIdleTimer();
setTimeout(()=>{
refresh();
showPage(visiblePages()[0]||'dashboard');
},100);
}
function buildNav(){
const nav=$('nav');
if(nav)nav.innerHTML=visiblePages().map(p=>`<button data-p="${p}" onclick="showPage('${p}')">${PNAME[p]}</button>`).join('');
}
function logout(){
addLog('auth','خروج',me?me.username:'');
saveLocal();
sessionStorage.removeItem(SESS);
localStorage.removeItem(SESS);
location.reload();
}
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
/* ✅ الترتيب الجديد للتوريد: نموذج → سجل → حالة → إحصائيات */
if(p==='supply'){supplyInfo();renderSupRecs();renderStockTable();renderSupplyStats();}
if(p==='manufacturing'){renderModels();applyCardStates();applyFieldVisibility();}
if(p==='sales')renderSales();
applyFeatureVisibility();
}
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
const days={};
S.sales.forEach(s=>days[s.date]=(days[s.date]||0)+s.qty*s.price*(1-(s.disc||0)/100));
const last7=[];
for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const k=d.toLocaleDateString('en-CA');last7.push(k);}
const dc=$('dashChart');
if(window.Chart&&dc){
if(dashChart)dashChart.destroy();
dashChart=new Chart(dc,{type:'line',data:{labels:last7.map(d=>d.slice(5)),datasets:[{label:'المبيعات',data:last7.map(d=>days[d]||0),borderColor:'#7a1f3d',backgroundColor:'rgba(122,31,61,.15)',fill:true,tension:.35}]},options:{plugins:{legend:{display:false}},scales:{y:{beginAtZero:true}}}});
}
const lowStock=[];
S.models.forEach(m=>{Object.entries(mSizes(m)).forEach(([s,q])=>{const st=sizeStock(m,s);if(st>0&&st<=2)lowStock.push(`${m.name} [${s}]: ${st}`);});});
const outStock=[];
S.models.forEach(m=>{Object.entries(mSizes(m)).forEach(([s,q])=>{if(sizeStock(m,s)<=0&&q>0)outStock.push(`${m.name} [${s}]`);});});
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
renderSupplyStats();
const pgDash=document.getElementById('pg-dashboard');
if(pgDash&&pgDash.classList.contains('on'))renderDashboard();
const pgLogs=document.getElementById('pg-logs');
if(pgLogs&&pgLogs.classList.contains('on'))renderLogs();
const pgOffers=document.getElementById('pg-offers');
if(pgOffers&&pgOffers.classList.contains('on')){renderCoupons();renderCatalogPreview();}
if(me&&me.role==='admin')renderAdmin();
applyFeatureVisibility();
}

/* ==== ربط الأحداث الآمن ==== */
function setupEventBindings(){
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
localStorage.removeItem(ATT);localStorage.removeItem(LOCK);
const remember=$('rememberMe');
if(remember&&remember.checked){
localStorage.setItem(SESS,u.username);
sessionStorage.removeItem(SESS);
}else{
sessionStorage.setItem(SESS,u.username);
localStorage.removeItem(SESS);
}
lp.value='';
const lgE=$('lgErr');if(lgE)lgE.classList.add('hidden');
enter(u);addLog('auth','دخول',u.username);saveLocal();return;
}
const a=(parseInt(localStorage.getItem(ATT)||'0'))+1;
const max=S.settings.maxAttempts||5;
if(a>=max){localStorage.setItem(LOCK,String(Date.now()+S.settings.lockDuration*1000));localStorage.removeItem(ATT);showErr('مقفول مؤقتاً');}
else{localStorage.setItem(ATT,String(a));showErr(`خطأ — متبقي ${max-a}`);}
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
pendingLocal=true;
const ok=await pushToCloud();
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
const pwDlg=$('pwDlg');
if(pwDlg)pwDlg.addEventListener('click',e=>{if(e.target===pwDlg)pwDlg.close();});
const edDlg=$('edDlg');
if(edDlg)edDlg.addEventListener('click',e=>{if(e.target===edDlg)closeEd();});
setupWaImgUpload();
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
const sessUser=localStorage.getItem(SESS)||sessionStorage.getItem(SESS);
const u=sessUser?S.users.find(x=>x.username===sessUser):null;
if(u){
enter(u);
}else{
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

/* ==== بدء التشغيل الآمن ==== */
if(document.readyState==='loading'){
document.addEventListener('DOMContentLoaded',init);
}else{
init();
}
