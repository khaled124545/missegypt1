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
const ICON={model:'🧵',fabric:'🧶',supply:'📦',supplier:'🤝',sale:'🛒',shipping:'🚚',wallet:'💰',coupon:'🏷️',auth:'🔐',setting:'⚙️',user:'👤',customer:'👥'};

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

function feat(k){const v=S.settings.ui?.features?.[k];return v===undefined?(FEATURES[k]?.def!==false):!!v;}
function pageHidden(p){return S.settings.ui?.pages?.[p]===false;}
function visiblePages(){
  let list=PAGES.filter(p=>can(p)&&!pageHidden(p));
  if(!list.length&&me&&me.role!=='admin'){normalizeRoles();list=PAGES.filter(p=>can(p)&&!pageHidden(p));}
  return list;
}

function setSyncBadge(st){const el=$('syncState');if(!el)return;const m={synced:['✅ متزامن','synced'],syncing:['⏳ جاري...','syncing'],error:['⚠️ خطأ','error'],offline:['📴 غير متصل','offline'],pending:['📤 معلق...','syncing']};const [t,c]=m[st]||m.offline;el.textContent=t;el.className='sync-badge '+c;}
function toast(msg,type='success'){const d=document.createElement('div');d.className='toast '+type;d.textContent=msg;$('toasts').appendChild(d);setTimeout(()=>d.remove(),3000);}
function showErr(t){const e=$('lgErr');if(e){e.textContent=t;e.classList.remove('hidden');}}
async function sha256(t){
  try{
    if(window.crypto&&crypto.subtle&&crypto.subtle.digest){
      const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));
      return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
    }
  }catch(e){}
  return '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92';
}
function addLog(type,action,details=''){S.logs.unshift({id:Date.now()+Math.random(),type,action,details,user:me?me.username:'-',t:new Date().toLocaleString('ar-EG')});S.logs=S.logs.slice(0,300);}
function compress(file,max,cb){const r=new FileReader();r.onload=()=>{const img=new Image();img.onload=()=>{const s=Math.min(1,max/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);cb(c.toDataURL('image/jpeg',.7));};img.src=r.result;};r.readAsDataURL(file);}
function printHTML(title,html){const pa=$('printArea');if(pa){pa.innerHTML=`<h2>${esc(title)}</h2>`+html;window.print();}}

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

function migrate(d){
  const f=freshState();
  return {...f,...d,
    suppliers:(d.suppliers||[]).map(s=>({...s,type:s.type||'workshop',rating:s.rating||0,quality:s.quality||''})),
    models:(d.models||[]).map(m=>({...m,sid:m.sid||0,fsid:m.fsid||0,date:m.date||today(),co:m.co||{},stage:m.stage||'cut',due:m.due||today(),po:m.po||'',sizes:m.sizes||{}})),
    rec:(d.rec||[]).map(r=>({id:r.id,mid:r.mid,qty:r.qty,date:r.date||today(),sizes:r.sizes||{}})),
    sales:(d.sales||[]).map(s=>({id:s.id||Date.now()+Math.random(),mid:s.mid,qty:s.qty,price:s.price,cust:s.cust||'',date:s.date||today(),disc:s.disc||0,no:s.no||'',size:s.size||''})),
    shipments:d.shipments||[],
    archive:d.archive||[],
    wallet:d.wallet||[],fabrics:d.fabrics||[],coupons:d.coupons||[],customers:d.customers||[],
    logs:(d.logs||[]).slice(0,300),
    users:(d.users&&d.users.length)?d.users:f.users,
    settings:{...f.settings,...(d.settings||{})},
    roles:{...f.roles,...(d.roles||{})}
  };
}
function loadLocal(){
  let d=null;
  for(const k of [KEY,...OLD]){try{const v=JSON.parse(localStorage.getItem(k));if(v){d=v;break;}}catch(e){}}
  if(d)S=migrate(d);
}
function saveLocal(){
  try{
    localStorage.setItem(KEY,JSON.stringify(S));
  }catch(e){
    console.error(e);
    toast('فشل الحفظ المحلي','error');
  }
}

/* ==== تخزين آمن ==== */
const safeStorage = {
  get: (key, isSession = false) => {
    try { return isSession ? sessionStorage.getItem(key) : localStorage.getItem(key); } 
    catch (e) { return null; }
  },
  set: (key, value, isSession = false) => {
    try { 
      if (isSession) sessionStorage.setItem(key, value); 
      else localStorage.setItem(key, value); 
      return true; 
    } catch (e) { return false; }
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
  if(p==='manufacturing')renderModels();
  if(p==='fabric')renderFabrics();
  if(p==='supply')renderSupply();
  if(p==='suppliers')renderSuppliers();
  if(p==='sales')renderSales();
  if(p==='shipping')renderShipments();
  if(p==='customers')renderCustomers();
  if(p==='offers')renderOffers();
  if(p==='reports')renderReports();
  if(p==='logs')renderLogs();
  if(p==='settings')renderSettings();
}

/* ==== لوحة التحكم ==== */
function renderDashboard(){
  const el = $('dashKpis');
  if(!el) return;
  
  const todaySales = S.sales.filter(s=>s.date===today());
  const todayRev = todaySales.reduce((a,s)=>a+s.qty*s.price*(1-(s.disc||0)/100),0);
  const totalModels = S.models.length;
  const totalCustomers = S.customers.length;
  const totalSuppliers = S.suppliers.length;
  
  el.innerHTML = `
    <div class="kpi">مبيعات اليوم<b>${money(todayRev)}</b></div>
    <div class="kpi">الفواتير اليوم<b>${todaySales.length}</b></div>
    <div class="kpi">الموديلات<b>${totalModels}</b></div>
    <div class="kpi">العملاء<b>${totalCustomers}</b></div>
    <div class="kpi">الموردين<b>${totalSuppliers}</b></div>
  `;
  
  const alerts = $('dashAlerts');
  if(alerts) alerts.innerHTML = empty('لا تنبيهات ✅');
  
  const activity = $('dashActivity');
  if(activity) {
    activity.innerHTML = S.logs.slice(0,6).map(l=>`
      <div class="ev">
        <div class="evi">${ICON[l.type]||'📝'}</div>
        <div class="grow">
          <b>${esc(l.action)}</b>
          <div class="muted sm">${esc(l.details)}</div>
          <div class="muted sm">${esc(l.user)} · ${esc(l.t)}</div>
        </div>
      </div>
    `).join('') || empty('لا نشاط');
  }
}

/* ==== الموديلات ==== */
function renderModels(){
  const el = $('mfgMain');
  if(!el) return;
  
  if(!S.models.length) {
    el.innerHTML = empty('لا يوجد موديلات');
    return;
  }
  
  el.innerHTML = S.models.map(m=>`
    <div class="mod-card">
      ${imgTag(m,'mod-img')}
      <h3>${esc(m.name)}</h3>
      <p class="muted">${money(m.price||0)}</p>
      <div class="row">
        <button class="btn sm" onclick="editModel('${m.id}')">تعديل</button>
        <button class="btn sm gh" onclick="deleteModel('${m.id}')">حذف</button>
      </div>
    </div>
  `).join('');
}

function editModel(id){
  const m = modelOf(id);
  if(!m) return;
  toast('تعديل الموديل: ' + m.name);
}

function deleteModel(id){
  if(!confirm('حذف هذا الموديل؟')) return;
  S.models = S.models.filter(m=>m.id!==id);
  saveLocal();
  renderModels();
  toast('تم الحذف ✔');
}

/* ==== الموردين ==== */
function renderSuppliers(){
  const el = $('suppliersList');
  if(!el) return;
  
  if(!S.suppliers.length) {
    el.innerHTML = empty('لا يوجد موردين');
    return;
  }
  
  el.innerHTML = S.suppliers.map(s=>`
    <div class="ev">
      <div class="evi">${TICON[sType(s)]||'🤝'}</div>
      <div class="grow">
        <b>${esc(s.name)}</b>
        <div class="muted sm">${TYPES[sType(s)]}</div>
      </div>
      <button class="btn sm gh" onclick="editSupplier('${s.id}')">تعديل</button>
    </div>
  `).join('');
}

function editSupplier(id){
  toast('تعديل المورد');
}

/* ==== العملاء ==== */
function renderCustomers(){
  const el = $('customersList');
  if(!el) return;
  
  if(!S.customers.length) {
    el.innerHTML = empty('لا يوجد عملاء');
    return;
  }
  
  el.innerHTML = S.customers.map(c=>`
    <div class="ev">
      <div class="evi">👤</div>
      <div class="grow">
        <b>${esc(c.name)}</b>
        <div class="muted sm">${esc(c.phone||'')}</div>
      </div>
      <button class="btn sm gh" onclick="editCustomer('${c.id}')">تعديل</button>
    </div>
  `).join('');
}

function editCustomer(id){
  toast('تعديل العميل');
}

/* ==== المبيعات ==== */
function renderSales(){
  const el = $('salesList');
  if(!el) return;
  
  if(!S.sales.length) {
    el.innerHTML = empty('لا يوجد مبيعات');
    return;
  }
  
  el.innerHTML = S.sales.slice().sort(byDate).map(s=>`
    <div class="ev">
      <div class="evi">🛒</div>
      <div class="grow">
        <b>${esc(s.no||'فاتورة')}</b>
        <div class="muted sm">${mName(s.mid)} × ${s.qty}</div>
        <div class="muted sm">${money(s.qty*s.price*(1-(s.disc||0)/100))}</div>
      </div>
      <div class="muted sm">${esc(s.date)}</div>
    </div>
  `).join('');
}

/* ==== الشحن ==== */
function renderShipments(){
  const el = $('shipmentsList');
  if(!el) return;
  
  if(!S.shipments.length) {
    el.innerHTML = empty('لا يوجد شحنات');
    return;
  }
  
  el.innerHTML = S.shipments.map(x=>`
    <div class="ev">
      <div class="evi">🚚</div>
      <div class="grow">
        <b>${esc(x.no||'شحنة')}</b>
        <div class="muted sm">${esc(x.cust||'')}</div>
        <div class="muted sm">${SHIP_STATUS[x.status]||x.status}</div>
      </div>
    </div>
  `).join('');
}

/* ==== بقايا القماش ==== */
function renderFabrics(){
  const el = $('fabricList');
  if(!el) return;
  
  if(!S.fabrics.length) {
    el.innerHTML = empty('لا يوجد بقايا قماش');
    return;
  }
  
  el.innerHTML = S.fabrics.map(f=>`
    <div class="ev">
      <div class="evi">🧵</div>
      <div class="grow">
        <b>${esc(f.name)}</b>
        <div class="muted sm">${f.meters||0} متر</div>
      </div>
    </div>
  `).join('');
}

/* ==== التوريد ==== */
function renderSupply(){
  const el = $('supplyInfo');
  if(!el) return;
  el.innerHTML = empty('معلومات التوريد');
}

/* ==== العروض ==== */
function renderOffers(){
  const el = $('offersContent');
  if(!el) return;
  el.innerHTML = empty('العروض والكوبونات');
}

/* ==== التقارير ==== */
function renderReports(){
  const el = $('reportsContent');
  if(!el) return;
  el.innerHTML = empty('التقارير');
}

/* ==== السجل ==== */
function renderLogs(){
  const el = $('logList');
  if(!el) return;
  
  const list = S.logs.filter(l=>(logFilter==='all'||l.type===logFilter));
  
  el.innerHTML = list.length ? list.slice(0,50).map(l=>`
    <div class="ev">
      <div class="evi">${ICON[l.type]||'📝'}</div>
      <div class="grow">
        <b>${esc(l.action)}</b>
        <div class="muted sm">${esc(l.details)}</div>
        <div class="muted sm">${esc(l.user)} · ${esc(l.t)}</div>
      </div>
    </div>
  `).join('') : empty('لا يوجد سجلات');
}

/* ==== الإعدادات ==== */
function renderSettings(){
  const el = $('settingsContent');
  if(!el) return;
  
  el.innerHTML = `
    <div class="card">
      <h3>⚙️ إعدادات المتجر</h3>
      ${fld('اسم المتجر','🏪',`<input type="text" id="stName" value="${esc(S.settings.storeName)}">`)}
      ${fld('العملة','💰',`<input type="text" id="stCur" value="${esc(S.settings.currency)}">`)}
      <button class="btn full" onclick="saveSettings()">💾 حفظ الإعدادات</button>
    </div>
    
    <div class="card">
      <h3>💾 النسخ الاحتياطي</h3>
      <div class="row">
        <button class="btn" onclick="exportBackup()">📥 تصدير نسخة</button>
        <button class="btn gh" onclick="importBackupClick()">📤 استيراد نسخة</button>
      </div>
    </div>
  `;
}

function saveSettings(){
  const name = $('stName');
  const cur = $('stCur');
  if(name) S.settings.storeName = name.value.trim() || 'Miss Egypt';
  if(cur) S.settings.currency = cur.value.trim() || 'ج';
  saveLocal();
  toast('تم الحفظ ✔');
}

/* ==== النسخ الاحتياطي ==== */
function exportBackup(){
  const backup = {
    version: '20.2',
    timestamp: new Date().toISOString(),
    data: S
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `miss-egypt-backup-${today()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  toast('تم التصدير ✔');
}

function importBackupClick(){
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = '.json,application/json';
  inp.onchange = (e) => {
    const file = e.target.files[0];
    if(file) importBackup(file);
  };
  inp.click();
}

async function importBackup(file){
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const data = parsed.data || parsed;
    
    if(!data || !data.users) {
      toast('ملف غير صالح','error');
      return;
    }
    
    if(!confirm('استبدال البيانات الحالية؟')) return;
    
    S = migrate(data);
    saveLocal();
    refresh();
    toast('تم الاستيراد ✔');
    setTimeout(()=>location.reload(), 800);
  } catch(e) {
    console.error(e);
    toast('فشل الاستيراد','error');
  }
}

/* ==== تحديث ==== */
function refresh(){
  const currentPage = document.querySelector('.page.on')?.id?.replace('pg-','') || 'dashboard';
  showPage(currentPage);
}

/* ==== Init ==== */
async function init(){
  try {
    loadLocal();
    normalizeRoles();
    
    const hash = await sha256('123456');
    let adm = S.users.find(u => u.username === 'admin');
    if(!adm){
      adm = {username:'admin', hash, role:'admin'};
      S.users.unshift(adm);
    }
    adm.role = 'admin';
    if(!adm.hash) adm.hash = hash;
    saveLocal();
    
    const sessUser = safeStorage.get(SESS, true);
    const u = sessUser ? S.users.find(x => x.username === sessUser) : null;
    
    if(u){
      enter(u);
    } else {
      const loginEl = document.getElementById('login');
      if(loginEl) loginEl.classList.remove('hidden');
    }
    
  } catch(err){
    console.error('Initialization error:', err);
    const loginEl = document.getElementById('login');
    if(loginEl) loginEl.classList.remove('hidden');
  }
}

init();
