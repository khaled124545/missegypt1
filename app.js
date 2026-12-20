/* ==== الثوابت ==== */
const KEY='missEgyptV20', OLD=['missEgyptV19','missEgyptV18','missEgyptV17','missEgyptV16'];
const ATT='me_attempts', LOCK='me_lock', SESS='me_session', LOGO_KEY='me_logo', SNAP_KEY='me_snapshots';
const PENDING_KEY='me_pending', AUTO_KEY='me_autosave', MFG_KEY='me_mfg_collapse';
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
function toast(msg,type='success'){const d=document.createElement('div');d.className='toast '+type;d.textContent=msg;$('toasts').appendChild(d);setTimeout(()=>d.remove(),3000);}
function showErr(t){const e=$('lgErr');e.textContent=t;e.classList.remove('hidden');}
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
function printHTML(title,html){$('printArea').innerHTML=`<h2>${esc(title)}</h2>`+html;window.print();}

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
  const b=$('offlineBanner');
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
  $('lgBrand').innerHTML=brand;$('hBrand').innerHTML=brand;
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
  $('stName').value=s.storeName;$('stCur').value=s.currency;
  document.querySelectorAll('#themeSeg button').forEach(b=>b.classList.toggle('on',b.dataset.t===s.theme));
  $('secPin').value=s.pin||'';$('secIdle').value=s.idleMin||10;
  $('optCloudImg').checked=!!s.cloudImages;
  $('optAutoSave').checked=s.autoSave!==false;
  renderUiConfig();renderAdmin();renderSnaps();renderRolePerms();
  loadCloudBackups();
  const bk=$('secBackup');if(bk)bk.style.display=cap('backup')?'':'none';
  const dg=$('secDanger');if(dg)dg.style.display=cap('backup')?'':'none';
  setTimeout(restoreAccordionStates,100);
}
async function saveStore(){
  S.settings.storeName=$('stName').value.trim()||'Miss Egypt';
  S.settings.currency=$('stCur').value.trim()||'ج';
  addLog('setting','تعديل إعدادات المتجر');
  saveLocal();applyStore();pendingLocal=true;
  const ok=await pushToCloud();
  toast(ok?'تم الحفظ ✔':'تم الحفظ محلياً فقط',ok?'success':'warn');
}
$('stLogo').onchange=async e=>{
  const f=e.target.files[0];
  if(!f)return;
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

/* ==== القوائم والمزايا ==== */
function renderUiConfig(){
  const ui=S.settings.ui||{pages:{},features:{}};
  $('pagesToggles').innerHTML=PAGES.filter(p=>p!=='settings').map(p=>{
    const visible=!pageHidden(p);
    return `<div class="mod-row">
      <div class="grow"><b>${PNAME[p]}</b></div>
      <label class="switch"><input type="checkbox" data-page="${p}" ${visible?'checked':''}><span></span></label>
    </div>`;
  }).join('');
  $('featuresToggles').innerHTML=Object.entries(FEATURES).map(([k,f])=>{
    const on=feat(k);
    return `<div class="mod-row">
      <div class="grow"><b>${f.label}</b></div>
      <label class="switch"><input type="checkbox" data-feat="${k}" ${on?'checked':''}><span></span></label>
    </div>`;
  }).join('');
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

/* ==== صلاحيات الأدوار ==== */
function renderRolePerms(){
  const box=$('rolePermsBox');if(!box)return;
  box.innerHTML=['editor','viewer'].map(role=>{
    const r=S.roles[role]||{};
    const perms=Array.isArray(r.perms)?r.perms:[];
    return `<div style="margin-bottom:16px;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--f)">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
        <div style="font-weight:800;color:var(--b)">${role==='editor'?'✏️':'👁️'} ${esc(r.name||role)}</div>
        <span class="chip xs muted" style="font-size:10px">تحكم كامل بما يراه ويفعله</span>
      </div>
      <div style="font-size:12px;font-weight:700;color:var(--mut);margin-bottom:6px">📄 الصفحات التي يفتحها</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">
        ${PAGES.filter(p=>p!=='settings').map(p=>`<label style="display:flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:8px;padding:4px 8px;background:var(--w)"><input type="checkbox" ${perms.includes(p)?'checked':''} onchange="toggleRolePage('${role}','${p}',this)"> ${PNAME[p]}</label>`).join('')}
      </div>
      <div style="font-size:12px;font-weight:700;color:var(--mut);margin-bottom:6px">🛠️ ما يمكنه تنفيذه</div>
      ${Object.entries(CAP_DEFS).map(([k,d])=>`<div class="mod-row">
        <div class="grow"><b>${d.label}</b></div>
        <label class="switch"><input type="checkbox" ${capFor(role,k)?'checked':''} onchange="toggleRoleCap('${role}','${k}',this)"><span></span></label>
      </div>`).join('')}
    </div>`;
  }).join('')+'<div class="row mt"><button class="btn full" onclick="saveRolePerms()">💾 حفظ صلاحيات الأدوار</button></div>';
}
function toggleRolePage(role,p,el){
  normalizeRoles();
  const r=S.roles[role];if(!r)return;
  const i=r.perms.indexOf(p);
  if(el.checked){if(i<0)r.perms.push(p);}
  else if(i>=0)r.perms.splice(i,1);
}
function toggleRoleCap(role,k,el){
  normalizeRoles();
  const r=S.roles[role];if(!r)return;
  r.caps=r.caps||{};r.caps[k]=el.checked;
}
async function saveRolePerms(){
  normalizeRoles();
  addLog('setting','تعديل صلاحيات الأدوار');
  saveLocal();renderRolePerms();buildNav();
  pendingLocal=true;const ok=await pushToCloud();
  toast(ok?'تم حفظ صلاحيات الأدوار ✔':'محلياً فقط',ok?'success':'warn');
}
function applyFeatureVisibility(){
  document.querySelectorAll('[data-feat-btn]').forEach(el=>{
    const k=el.getAttribute('data-feat-btn');
    el.style.display=feat(k)?'':'none';
  });
}

/* ==== لوحة التحكم ==== */
function renderDashboard(){
  const today_=today();
  const todaySales=S.sales.filter(s=>s.date===today_);
  const todayRev=todaySales.reduce((a,s)=>a+s.qty*s.price*(1-(s.disc||0)/100),0);
  const totalDue=S.suppliers.reduce((a,s)=>a+Math.max(0,owed(s.id)),0);
  const wh=S.models.reduce((a,m)=>a+inWh(m),0);
  const activeModels=S.models.filter(m=>m.stage!=='fin').length;
  const pendingShips=S.shipments.filter(x=>x.status!=='delivered').length;
  $('dashKpis').innerHTML=[
    ['مبيعات اليوم',money(todayRev)],['الفواتير اليوم',todaySales.length],
    ['بالمخزن',wh],['عند الموردين',S.models.reduce((a,m)=>a+atSup(m),0)],
    ['مستحق للموردين',money(totalDue)],['موديلات قيد التنفيذ',activeModels],
    ['طلبات شحن معلقة',pendingShips],['إجمالي الموديلات',S.models.length]
  ].map(([l,v])=>`<div class="kpi">${l}<b>${v}</b></div>`).join('');
  const days={};S.sales.forEach(s=>days[s.date]=(days[s.date]||0)+s.qty*s.price*(1-(s.disc||0)/100));
  const last7=[];for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const k=d.toLocaleDateString('en-CA');last7.push(k);}
  if(window.Chart){if(dashChart)dashChart.destroy();dashChart=new Chart($('dashChart'),{type:'line',data:{labels:last7.map(d=>d.slice(5)),datasets:[{label:'المبيعات',data:last7.map(d=>days[d]||0),borderColor:'#7a1f3d',backgroundColor:'rgba(122,31,61,.15)',fill:true,tension:.35}]},options:{plugins:{legend:{display:false}},scales:{y:{beginAtZero:true}}}});}
  const lowStock=[];S.models.forEach(m=>{Object.entries(mSizes(m)).forEach(([s,q])=>{const st=sizeStock(m,s);if(st>0&&st<=2)lowStock.push(`${m.name} [${s}]: ${st}`);});});
  const outStock=[];S.models.forEach(m=>{Object.entries(mSizes(m)).forEach(([s,q])=>{if(sizeStock(m,s)<=0&&q>0)outStock.push(`${m.name} [${s}]`);});});
  const nearDue=S.models.filter(m=>m.stage!=='fin'&&m.due&&m.due>=today_&&m.due<=new Date(Date.now()+3*86400000).toLocaleDateString('en-CA'));
  let alerts='';
  if(lowStock.length)alerts+=`<div class="ev"><div class="evi">⚠️</div><div class="grow"><b>مخزون منخفض</b><div class="muted sm">${lowStock.slice(0,5).join('، ')}</div></div></div>`;
  if(outStock.length)alerts+=`<div class="ev"><div class="evi">🚫</div><div class="grow"><b>نفد المخزون</b><div class="muted sm">${outStock.slice(0,5).join('، ')}</div></div></div>`;
  if(nearDue.length)alerts+=`<div class="ev"><div class="evi">⏰</div><div class="grow"><b>تسليم قريب</b><div class="muted sm">${nearDue.map(m=>`${m.name} (${m.due})`).join('، ')}</div></div></div>`;
  $('dashAlerts').innerHTML=alerts||empty('لا تنبيهات ✅');
  $('dashActivity').innerHTML=S.logs.slice(0,6).map(l=>`<div class="ev"><div class="evi">${ICON[l.type]||'📝'}</div><div class="grow"><b>${esc(l.action)}</b><div class="muted sm">${esc(l.details)}</div><div class="muted sm">${esc(l.user)} · ${esc(l.t)}</div></div></div>`).join('')||empty('لا نشاط');
}

/* ==== تحديث ==== */
function refresh(){
  const keepR=$('rMod').value, keepS=$('sMod').value;
  $('sMod').innerHTML=S.models.map(m=>`<option value="${m.id}">${esc(m.name)} (${inWh(m)})</option>`).join('')||'<option value="">— لا يوجد —</option>';
  $('rMod').innerHTML=S.models.length?S.models.map(m=>`<option value="${m.id}">${esc(m.name)} — ${m.sid?esc(sName(m.sid)):'ورشتي'} (${m.sid?atSup(m):inWh(m)})</option>`).join(''):'<option value="">— لا يوجد —</option>';
  if(keepS)$('sMod').value=keepS;
  if(keepR)$('rMod').value=keepR;
  fillSellers();fillPrice();fillSizeOptions();supplyInfo();calc();
  $('stockTbl').innerHTML=stockTable();
  renderModels();renderSupRecs();renderSuppliers();renderSales();
  renderReports();renderFabrics();renderCustomers();renderShipments();
  if(document.getElementById('pg-dashboard').classList.contains('on'))renderDashboard();
  if(document.getElementById('pg-logs').classList.contains('on'))renderLogs();
  if(document.getElementById('pg-offers').classList.contains('on')){renderCoupons();renderCatalogPreview();}
  if(me&&me.role==='admin')renderAdmin();
  applyFeatureVisibility();
}

/* ==== تخزين آمن (للموبايل والوضع الخاص) ==== */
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

/* ==== الدخول ==== */
function lockLeft(){return Math.max(0,(parseInt(safeStorage.get(LOCK)||'0')-Date.now())/1000);}

document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      const left = lockLeft();
      if (left > 0) return showErr(`مقفول ${Math.ceil(left)} ثانية`);
      
      const lu = document.getElementById('lu');
      const lp = document.getElementById('lp');
      if (!lu || !lp) return;
      
      const u = S.users.find(x => x.username === lu.value.trim());
      const ok = !!u && u.hash === await sha256(lp.value);
      
      if (ok) {
        safeStorage.remove(ATT);
        safeStorage.remove(LOCK);
        safeStorage.set(SESS, u.username, true);
        lp.value = '';
        const lgErr = document.getElementById('lgErr');
        if (lgErr) lgErr.classList.add('hidden');
        
        enter(u);
        addLog('auth', 'دخول', u.username);
        saveLocal();
        return;
      }
      
      const a = (parseInt(safeStorage.get(ATT) || '0')) + 1;
      const max = S.settings.maxAttempts || 5;
      if (a >= max) {
        safeStorage.set(LOCK, String(Date.now() + (S.settings.lockDuration || 60) * 1000));
        safeStorage.remove(ATT);
        showErr('مقفول مؤقتاً');
      } else {
        safeStorage.set(ATT, String(a));
        showErr(`خطأ — متبقي ${max - a}`);
      }
      lp.value = '';
    });
  }
});

function enter(u){
  me = u;
  normalizeRoles();
  
  const loginEl = document.getElementById('login');
  const appEl = document.getElementById('app');
  if (loginEl) loginEl.classList.add('hidden');
  if (appEl) appEl.classList.remove('hidden');
  
  const whoEl = document.getElementById('who');
  if (whoEl) whoEl.textContent = '👤 ' + u.username + ' · ' + (S.roles[u.role]?.name || u.role);
  
  buildNav();
  
  const adminBox = document.getElementById('adminBox');
  if (adminBox) adminBox.classList.toggle('hidden', u.role !== 'admin');
  
  resetIdleTimer();
  refresh();
  showPage(visiblePages()[0] || 'dashboard');
}

function buildNav(){
  const nav = document.getElementById('nav');
  if (nav) {
    nav.innerHTML = visiblePages().map(p => `<button data-p="${p}" onclick="showPage('${p}')">${PNAME[p]}</button>`).join('');
  }
}

function logout(){
  addLog('auth','خروج',me?me.username:'');
  saveLocal();
  safeStorage.remove(SESS, true);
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
  if(p==='supply')supplyInfo();
  if(p==='manufacturing')applyCardStates();
  applyFeatureVisibility();
}

/* ==== Init ==== */
async function init(){
  try {
    loadLocal();
    normalizeRoles();
    if(typeof sb !== 'undefined' && sb) setSyncBadge('syncing');
    
    const hash = await sha256('123456');
    let adm = S.users.find(u => u.username === 'admin');
    if(!adm){
      adm = {username:'admin', hash, role:'admin'};
      S.users.unshift(adm);
    }
    adm.role = 'admin';
    if(!adm.hash) adm.hash = hash;
    saveLocal();
    
    if(typeof sb !== 'undefined' && sb){
      await pullFromCloud(true);
    }
    
    normalizeRoles();
    saveLocal();
    applyStore();
    
    const rDate = document.getElementById('rDate');
    const sDate = document.getElementById('sDate');
    if(rDate) rDate.value = today();
    if(sDate) sDate.value = today();
    
    // فحص آمن للجلسة
    const sessUser = safeStorage.get(SESS, true);
    const u = sessUser ? S.users.find(x => x.username === sessUser) : null;
    
    if(u){
      enter(u);
    } else {
      const loginEl = document.getElementById('login');
      if(loginEl) loginEl.classList.remove('hidden');
    }
    
    setupAutoSave();
    updateOfflineBanner();
    applyCardStates();
    
    setInterval(async()=>{
      if(syncing || pendingLocal) return;
      if(!navigator.onLine) return;
      await pullFromCloud(false);
    }, 15000);
    
    window.addEventListener('focus', ()=>{
      if(!syncing && !pendingLocal && navigator.onLine) pullFromCloud(false);
    });
    
    document.addEventListener('visibilitychange', ()=>{
      if(!document.hidden && !syncing && !pendingLocal && navigator.onLine) pullFromCloud(false);
    });
    
    window.addEventListener('online', async()=>{
      setSyncBadge('syncing');
      updateOfflineBanner();
      if(pendingQueue.length || pendingLocal){
        await flushPending();
      } else {
        await pullFromCloud(false);
      }
    });
    
    window.addEventListener('offline', ()=>{
      setSyncBadge('offline');
      updateOfflineBanner();
    });
    
    document.addEventListener('keydown', e=>{
      if((e.ctrlKey || e.metaKey) && e.key === 'k'){
        e.preventDefault();
        openSearch();
      }
      if(e.key === 'Escape'){
        const searchBox = document.getElementById('searchBox');
        if(searchBox && searchBox.classList.contains('on')) closeSearch();
      }
    });
    
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', ()=>{
      if(S.settings.theme === 'auto') applyStore();
    });
    
    setTimeout(()=> autoCloudBackup(), 5000);
  } catch(err){
    console.error('Initialization error:', err);
    const loginEl = document.getElementById('login');
    if(loginEl) loginEl.classList.remove('hidden');
  }
}

/* ==== النسخ الاحتياطي والاستيراد ==== */
function exportBackup() {
  try {
    const backup = {
      version: '20.2',
      timestamp: new Date().toISOString(),
      data: S
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `miss-egypt-backup-${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('تم تنزيل النسخة الاحتياطية ✔', 'success');
  } catch (e) {
    console.error(e);
    toast('فشل إنشاء النسخة الاحتياطية', 'error');
  }
}

async function importBackup(file) {
  if (!file) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const data = parsed.data || parsed;

    if (!data || typeof data !== 'object' || !Array.isArray(data.users)) {
      toast('ملف النسخة الاحتياطية غير صالح', 'error');
      return;
    }

    if (!confirm('⚠️ سيتم استبدال جميع البيانات الحالية بالبيانات المستوردة. هل أنت متأكد؟')) return;

    data.users.forEach(u => {
      if (u.username === 'admin' && !u.hash) {
        u.hash = '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92';
      }
    });

    S = migrate(data);
    normalizeRoles();
    saveLocal();

    if (navigator.onLine && window.sb) {
      try { await pushToCloud(); } catch (e) { console.warn('فشل الرفع السحابي', e); }
    }

    toast('تم استيراد النسخة الاحتياطية بنجاح ✔', 'success');
    setTimeout(() => location.reload(), 800);
  } catch (err) {
    console.error('خطأ في الاستيراد:', err);
    toast('فشل الاستيراد: تأكد من صحة الملف', 'error');
  }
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
  }catch(e){console.error(e);box.innerHTML=empty('فشل تحميل القائمة');}
}

// ربط الأزرار تلقائياً عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', () => {
  const importBtn = Array.from(document.querySelectorAll('button')).find(b =>
    b.textContent.includes('استيراد')
  );
  if (importBtn) {
    importBtn.onclick = () => {
      const inp = document.createElement('input');
      inp.type = 'file';
      inp.accept = '.json,application/json';
      inp.onchange = (e) => {
        const file = e.target.files[0];
        if (file) importBackup(file);
      };
      inp.click();
    };
  }
});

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

init();
