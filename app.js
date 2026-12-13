/* ═════════ الثوابت والحالة ═════════ */
const KEY='missEgyptV14',OLD=['missEgyptV13','missEgyptV12','missEgyptV11'],ATT='me_attempts',LOCK='me_lock',SESS='me_session';
const PAGES=['manufacturing','supply','suppliers','sales','reports','logs','settings'];
const PNAME={manufacturing:'🏭 التصنيع',supply:'📦 التوريد',suppliers:'🤝 الموردين',sales:'🛒 المبيعات',reports:'📊 التقارير',logs:'🧾 السجل',settings:'⚙️ الإعدادات'};
const ICON={model:'🧵',supply:'📦',supplier:'🤝',sale:'🛒',wallet:'💰',auth:'🔐',setting:'⚙️',user:'👤'};
const LOG_TYPES=[['all','الكل'],['model','التصنيع'],['supply','التوريد'],['supplier','الموردين'],['wallet','الأموال'],['sale','المبيعات'],['auth','الدخول'],['setting','الإعدادات']];
const TYPES={workshop:'ورشة تصنيع',embroidery:'تطريز',overhead:'كلف',fabric:'بائع قماش',customer:'عميل',other:'أخرى'};
const TICON={workshop:'🏭',embroidery:'🪡',overhead:'🧩',fabric:'🧵',customer:'🛍️',other:'🏷️'};
const BLK={
  fab:{label:'القماش',icon:'🧵',types:['fabric','other']},
  emb:{label:'تكلفة التطريز',icon:'🪡',types:['embroidery','other']},
  ovh:{label:'كلف إضافية',icon:'🧩',types:['overhead','other']},
  lab:{label:'تكلفة التصنيع (المصنعية)',icon:'🛠️',types:['workshop','other']}
};
let sb=null;

const freshState=()=>({
  updatedAt:0,models:[],suppliers:[],rec:[],sales:[],wallet:[],logs:[],users:[],
  roles:{
    admin:{name:'مدير',perms:[...PAGES]},
    editor:{name:'محرر',perms:['manufacturing','supply','suppliers','sales','reports','logs']},
    viewer:{name:'مشاهد',perms:['reports','logs']}
  },
  settings:{storeName:'Miss Egypt',currency:'ج',theme:'burgundy',font:'Cairo',maxAttempts:5,lockDuration:30,logo:''}
});
let S=freshState(),me=null,editId=null,curImg='',chart=null,logFilter='all',logQ='',formSave=null;

/* ═════════ أدوات عامة ═════════ */
const $=id=>document.getElementById(id);
const n=v=>parseFloat(v)||0;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>(Math.round(v*100)/100).toLocaleString('en-US')+' '+S.settings.currency;
const today=()=>new Date().toLocaleDateString('en-CA');
const tbl=(h,rows)=>`<table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
const empty=msg=>`<div class="empty">${msg}</div>`;
const can=p=>!!me&&(me.role==='admin'||(S.roles[me.role]?.perms||[]).includes(p));
const byDate=(a,b)=>(b.date>a.date?1:b.date<a.date?-1:0)||(b.id>a.id?1:-1);
const fld=(label,icon,inner)=>`<div class="fld"><label>${label}</label><div class="inp"><i>${icon}</i>${inner}</div></div>`;
const imgTag=(m,cls)=>m.img?`<img class="${cls}" src="${m.img}" alt="">`:`<div class="${cls} ph">👗</div>`;
const sType=s=>s.type||'workshop';
function toast(msg,type='success'){const d=document.createElement('div');d.className='toast '+type;d.textContent=msg;$('toasts').appendChild(d);setTimeout(()=>d.remove(),3000);}
function showErr(t){const e=$('lgErr');e.textContent=t;e.classList.remove('hidden');}
async function sha256(t){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
function addLog(type,action,details=''){
  S.logs.unshift({id:Date.now()+Math.random(),type,action,details,user:me?me.username:'-',t:new Date().toLocaleString('ar-EG')});
  S.logs=S.logs.slice(0,400);
}
function compress(file,max,cb){
  const r=new FileReader();
  r.onload=()=>{const img=new Image();img.onload=()=>{const s=Math.min(1,max/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);cb(c.toDataURL('image/jpeg',.8));};img.src=r.result;};
  r.readAsDataURL(file);
}
function printHTML(title,html){$('printArea').innerHTML=`<h2>${esc(title)}</h2>`+html;window.print();}

/* ═════════ الحسابات ═════════ */
const modelOf=id=>S.models.find(m=>m.id===id);
const supOf=id=>S.suppliers.find(s=>s.id===id);
const mName=id=>modelOf(id)?.name||'—';
const sName=id=>supOf(id)?.name||'—';
const recsOf=mid=>S.rec.filter(r=>r.mid===mid).reduce((a,r)=>a+r.qty,0);
const delivered=m=>m.sid?recsOf(m.id):m.pcs;
const atSup=m=>m.sid?Math.max(0,m.pcs-recsOf(m.id)):0;
const sold=mid=>S.sales.filter(s=>s.mid===mid).reduce((a,s)=>a+s.qty,0);
const inWh=m=>delivered(m)-sold(m.id);
const blkTot=(m,k)=>{
  if(k==='fab') return (m.fabM||0)*(m.fabP||0);
  const c=m.co?.[k];if(!c) return 0;
  return c.b==='piece'?c.v*m.pcs:c.v;
};
const bSid=(m,k)=>k==='fab'?(m.fsid||0):(m.co?.[k]?.sid??(k==='lab'?(m.sid||0):0));
const KS=['fab','emb','ovh','lab'];
const earned=sid=>sid?S.models.reduce((a,m)=>a+KS.filter(k=>bSid(m,k)===sid).reduce((b,k)=>b+blkTot(m,k),0),0):0;
const paidTo=sid=>S.wallet.filter(w=>w.sid===sid).reduce((a,w)=>a+(w.type==='deposit'?w.amount:-w.amount),0);
const owed=sid=>earned(sid)-paidTo(sid);
const modelsOfSup=sid=>S.models.filter(m=>KS.some(k=>bSid(m,k)===sid));
function supOps(sid){
  const ops=[];
  S.models.forEach(m=>KS.forEach(k=>{
    if(sid&&bSid(m,k)===sid){const t=blkTot(m,k);if(t>0)ops.push({kind:'cost',mid:m.id,id:m.id,date:m.date,icon:BLK[k].icon,label:`${BLK[k].label} — ${m.name}`,qty:'',amt:t,sign:1});}
  }));
  S.rec.filter(r=>modelOf(r.mid)?.sid===sid).forEach(r=>ops.push({kind:'rec',id:r.id,date:r.date,icon:'📦',label:'توريد '+mName(r.mid),qty:r.qty,amt:0,sign:0}));
  S.wallet.filter(w=>w.sid===sid).forEach(w=>ops.push({kind:'wallet',id:w.id,date:w.date,icon:w.type==='deposit'?'💰':'↩️',label:w.type==='deposit'?'دفعة له':'استرداد منه',qty:'',amt:w.amount,sign:w.type==='deposit'?-1:1,note:w.note}));
  return ops.sort((a,b)=>(b.date>a.date?1:b.date<a.date?-1:0));
}

/* ═════════ التحقق والحفظ الآمن ═════════ */
function validate(){
  for(const r of S.rec){
    if(!(r.qty>0)) return 'كمية التوريد لازم تكون أكبر من صفر';
    const m=modelOf(r.mid);
    if(!m) return 'توريد لموديل غير موجود';
    if(!m.sid) return `الموديل ${m.name} ورشتك، مفيش توريد من مورد`;
  }
  for(const s of S.sales) if(!(s.qty>0)) return 'كمية البيع لازم تكون أكبر من صفر';
  for(const m of S.models){
    const d=delivered(m);
    if(m.sid&&d>m.pcs) return `التوريد أكبر من المصنّع للموديل ${m.name}`;
    if(sold(m.id)>d) return `المبيع أكبر من المتاح بالمخزن للموديل ${m.name}`;
  }
  return null;
}
function commit(mut,type,action,details=''){
  const prev=S,T=JSON.parse(JSON.stringify(S));
  mut(T);S=T;
  const err=validate();
  if(err){S=prev;toast(err,'error');return false;}
  if(me) me=S.users.find(u=>u.username===me.username)||null;
  addLog(type,action,details);
  save();refresh();
  return true;
}

/* ═════════ الحفظ والسيرفر والترحيل ═════════ */
function migrate(d){
  const f=freshState();
  const suppliers=(d.suppliers||[]).map(s=>({...s,type:s.type||'workshop'}));
  const models=(d.models||[]).map(m=>({...m,sid:m.sid||0,fsid:m.fsid||0,date:m.date||today(),co:m.co||{}}));
  return {...f,...d,suppliers,models,
    rec:(d.rec||[]).map(r=>({id:r.id,mid:r.mid,qty:r.qty,date:r.date||today()})),
    sales:(d.sales||[]).filter(s=>!s.sid).map(s=>({id:s.id||Date.now()+Math.random(),mid:s.mid,qty:s.qty,price:s.price,cust:s.cust||'',date:s.date||today()})),
    wallet:d.wallet||[],
    logs:(d.logs||[]).map(l=>({id:l.id||Math.random(),type:l.type||'setting',action:l.action||'',details:l.details||'',user:l.user||'-',t:l.t||l.time||''})),
    settings:{...f.settings,...(d.settings||{})},
    roles:{...f.roles,...(d.roles||{})}
  };
}
function load(){
  let d=null;
  for(const k of [KEY,...OLD]){try{const v=JSON.parse(localStorage.getItem(k));if(v){d=v;break;}}catch(e){}}
  if(d) S=migrate(d);
}
function save(){
  S.updatedAt=Date.now();
  localStorage.setItem(KEY,JSON.stringify(S));
  clearTimeout(syncTimer);
  syncTimer=setTimeout(syncNow,600);
}

/* ═════════ البدء وتسجيل الدخول ═════════ */
async function init(){
  load();
  initCloud();
  await syncNow();
  const hash=await sha256('MissEgypt2026');
  let adm=S.users.find(u=>u.username==='admin');
  if(!adm){adm={username:'admin',hash,role:'admin'};S.users.unshift(adm);}
  adm.role='admin';
  if(!adm.hash) adm.hash=hash;
  localStorage.setItem(KEY,JSON.stringify(S));
  applyStore();
  startAutoSync();
  $('rDate').value=today();$('sDate').value=today();
  const u=S.users.find(x=>x.username===sessionStorage.getItem(SESS));
  if(u) enter(u); else $('login').classList.remove('hidden');
}
function lockLeft(){return Math.max(0,(parseInt(localStorage.getItem(LOCK)||'0')-Date.now())/1000);}
$('loginForm').onsubmit=async e=>{
  e.preventDefault();
  const left=lockLeft();
  if(left>0) return showErr(`الحساب مقفول مؤقتاً، حاول بعد ${Math.ceil(left)} ثانية`);
  const u=S.users.find(x=>x.username===$('lu').value.trim());
  const ok=!!u&&u.hash===await sha256($('lp').value);
  if(ok){
    localStorage.removeItem(ATT);localStorage.removeItem(LOCK);
    sessionStorage.setItem(SESS,u.username);
    $('lp').value='';$('lgErr').classList.add('hidden');
    enter(u);
    addLog('auth','تسجيل دخول',u.username);save();
    return;
  }
  const a=(parseInt(localStorage.getItem(ATT)||'0'))+1;
  const max=S.settings.maxAttempts||5;
  if(a>=max){localStorage.setItem(LOCK,String(Date.now()+S.settings.lockDuration*1000));localStorage.removeItem(ATT);showErr('تم قفل الدخول مؤقتاً');}
  else{localStorage.setItem(ATT,String(a));showErr(`بيانات غير صحيحة — المحاولات المتبقية ${max-a}`);}
  $('lp').value='';
};
function enter(u){
  me=u;
  $('login').classList.add('hidden');$('app').classList.remove('hidden');
  $('who').textContent='👤 '+u.username+' · '+(S.roles[u.role]?.name||u.role);
  $('nav').innerHTML=PAGES.filter(can).map(p=>`<button data-p="${p}" onclick="showPage('${p}')">${PNAME[p]}</button>`).join('');
  $('adminBox').classList.toggle('hidden',u.role!=='admin');
  refresh();
  showPage(PAGES.find(can)||'reports');
}
async function logout(){
  addLog('auth','تسجيل خروج',me?me.username:'');save();
  await syncNow();
  sessionStorage.removeItem(SESS);location.reload();
}
function showPage(p){
  if(!can(p)) return;
  document.querySelectorAll('.page').forEach(s=>s.classList.toggle('on',s.id==='pg-'+p));
  document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.p===p));
  if(p==='settings') renderSettings();
  if(p==='reports') renderReports();
  if(p==='logs') renderLogs();
}

/* ═════════ المظهر والإعدادات ═════════ */
function applyStore(){
  const s=S.settings;
  document.body.className='theme-'+s.theme;
  document.documentElement.style.setProperty('--ff',s.font==='system'?'system-ui,"Segoe UI",Tahoma,sans-serif':`'${s.font}',system-ui,sans-serif`);
  const brand=`${s.logo?`<img class="logo" src="${s.logo}" alt="">`:''}<span>${esc(s.storeName)}</span>`;
  $('lgBrand').innerHTML=brand;$('hBrand').innerHTML=brand;
  document.title=s.storeName;
}
function setS(k,v){S.settings[k]=v;addLog('setting','تغيير '+k);save();applyStore();renderSettings();}
function renderSettings(){
  const s=S.settings;
  $('stName').value=s.storeName;$('stCur').value=s.currency;
  document.querySelectorAll('#themeSeg button').forEach(b=>b.classList.toggle('on',b.dataset.t===s.theme));
  document.querySelectorAll('#fontSeg button').forEach(b=>b.classList.toggle('on',b.dataset.f===s.font));
  if(me.role==='admin'){$('secMax').value=s.maxAttempts;$('secLock').value=s.lockDuration;$('cUrl').value=cloudCfg().url||'';$('cKey').value=cloudCfg().key||'';renderAdmin();renderPerms();}
}
function saveStore(){
  S.settings.storeName=$('stName').value.trim()||'Miss Egypt';
  S.settings.currency=$('stCur').value.trim()||'ج';
  addLog('setting','تعديل إعدادات المتجر');save();applyStore();toast('تم الحفظ');
}
$('stLogo').onchange=e=>{const f=e.target.files[0];if(f)compress(f,200,d=>{S.settings.logo=d;addLog('setting','تغيير شعار المتجر');save();applyStore();toast('تم رفع الشعار');});e.target.value='';};
function saveSec(){
  S.settings.maxAttempts=Math.min(10,Math.max(3,n($('secMax').value)||5));
  S.settings.lockDuration=Math.min(300,Math.max(10,n($('secLock').value)||30));
  addLog('setting','تعديل إعدادات الأمان');save();toast('تم الحفظ');
}

/* ═════════ السحابة والمزامنة التلقائية ═════════ */
const cloudCfg=()=>{try{return JSON.parse(localStorage.getItem('me_cloud'))||{};}catch(e){return {};}};
let syncTimer=null,syncBusy=false,pendingSync=false;
function setSync(state){
  const c=$('syncChip');if(!c) return;
  const map={local:['📴 محلي','chip xs'],ok:['☁️ متزامن','chip xs ok'],syncing:['🔄 جارٍ المزامنة','chip xs warn'],err:['⚠️ فشل المزامنة','chip xs bad']};
  const [t,cls]=map[state]||map.local;c.textContent=t;c.className=cls;
}
function initCloud(){
  const c=cloudCfg();
  sb=(window.supabase&&c.url&&c.key)?window.supabase.createClient(c.url,c.key):null;
  setSync(sb?'ok':'local');
}
async function syncNow(){
  if(!sb){setSync('local');return;}
  if(!navigator.onLine){setSync('err');return;}
  if(syncBusy){pendingSync=true;return;}
  syncBusy=true;setSync('syncing');
  try{
    const {data,error}=await sb.from('store_data').select('data').eq('store_id','default').maybeSingle();
    if(error) throw error;
    const remote=data&&data.data?data.data:null;
    if(remote&&(remote.updatedAt||0)>(S.updatedAt||0)){
      S=migrate(remote);
      localStorage.setItem(KEY,JSON.stringify(S));
      applyStore();
      if(me){me=S.users.find(u=>u.username===me.username)||null;refresh();}
    }else{
      const {error:e2}=await sb.from('store_data').upsert({store_id:'default',data:S,updated_at:new Date().toISOString()},{onConflict:'store_id'});
      if(e2) throw e2;
    }
    setSync('ok');
  }catch(e){console.warn('Sync error',e);setSync('err');}
  finally{
    syncBusy=false;
    if(pendingSync){pendingSync=false;syncNow();}
  }
}
function startAutoSync(){
  setInterval(()=>{if(!document.hidden) syncNow();},30000);
  window.addEventListener('online',()=>syncNow());
  window.addEventListener('offline',()=>setSync('err'));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden) syncNow();});
}
function saveCloud(){
  const url=$('cUrl').value.trim(),key=$('cKey').value.trim();
  if(!url||!key) return toast('أدخل الـ URL والـ Key','warn');
  localStorage.setItem('me_cloud',JSON.stringify({url,key}));
  initCloud();syncNow();toast('تم الحفظ وبدأت المزامنة');
}
function clearCloud(){
  localStorage.removeItem('me_cloud');$('cUrl').value='';$('cKey').value='';
  initCloud();toast('تم فصل السحابة، البيانات محفوظة على الجهاز');
}

/* ═════════ كلمة المرور ═════════ */
function openPw(){['cp1','cp2','cp3'].forEach(i=>$(i).value='');$('pwDlg').showModal();}
async function changeMyPass(){
  const cur=$('cp1').value,neu=$('cp2').value,conf=$('cp3').value;
  if(!cur||!neu) return toast('أدخل كل الحقول','warn');
  if(neu!==conf) return toast('الجديدة وتأكيدها غير متطابقين','error');
  if(neu.length<4) return toast('كلمة المرور 4 أحرف على الأقل','warn');
  if(await sha256(cur)!==me.hash) return toast('كلمة المرور الحالية غير صحيحة','error');
  me.hash=await sha256(neu);
  addLog('auth','تغيير كلمة المرور',me.username);save();
  $('pwDlg').close();toast('تم تغيير كلمة المرور');
}

/* ═════════ الأدمن ═════════ */
const ROLE_DESC={editor:'يضيف ويعدّل التصنيع والتوريد والمبيعات',viewer:'يشوف التقارير والسجل فقط'};
const PAGE_DESC={manufacturing:'إضافة وتعديل الموديلات والتكاليف',supply:'تسجيل التوريد وتعديله',suppliers:'الموردين والدفعات والتقارير',sales:'الفواتير والمبيعات',reports:'عرض التقارير والإحصائيات',logs:'عرض سجل العمليات',settings:'المظهر والإعدادات'};
function renderAdmin(){
  $('usersTbl').innerHTML=`<div class="uList">${S.users.map((u,i)=>{
    const isAdm=u.role==='admin',self=u===me;
    return `<div class="uCard">
      <div class="uHead">
        <div class="avatar">${esc(u.username.charAt(0).toUpperCase())}</div>
        <div class="grow"><b>${esc(u.username)}${self?' <span class="chip xs">أنت</span>':''}</b>
          <div class="muted sm">${isAdm?'👑 مدير كامل':esc(S.roles[u.role]?.name||u.role)+' — '+(ROLE_DESC[u.role]||'')}</div></div>
        ${isAdm||self?'':`<button class="ib del" title="حذف" onclick="delUser(${i})">🗑️</button>`}
      </div>
      ${isAdm?'':`<div class="roleSeg">${['editor','viewer'].map(r=>`<button class="${u.role===r?'on':''}" onclick="setRole(${i},'${r}')">${S.roles[r].name}</button>`).join('')}</div>`}
      <div class="uActs"><button class="btn sm gh" onclick="resetPass(${i})">🔑 تغيير كلمة المرور</button></div>
    </div>`;}).join('')||empty('لا يوجد مستخدمين')}</div>`;
}
function renderPerms(){
  $('permTbl').innerHTML=`<div class="pRoles">${['editor','viewer'].map(r=>`
    <div class="pCard">
      <div class="pTitle"><b>${S.roles[r].name}</b><span class="muted sm">${ROLE_DESC[r]}</span></div>
      ${PAGES.map(p=>`<label class="pRow"><span>${PNAME[p]}<small class="muted">${PAGE_DESC[p]}</small></span><input type="checkbox" class="sw" ${S.roles[r].perms.includes(p)?'checked':''} onchange="togglePerm('${r}','${p}',this.checked)"></label>`).join('')}
    </div>`).join('')}
    <div class="pCard lock"><div class="pTitle"><b>👑 المدير</b><span class="muted sm">كل الصفحات دائماً، ومش بيتغير</span></div></div>
  </div>`;
}
function togglePerm(r,p,on){
  const list=S.roles[r].perms.filter(x=>x!==p);
  if(on) list.push(p);
  S.roles[r].perms=list;
  addLog('setting',`${S.roles[r].name}: ${on?'إضافة':'إزالة'} ${PNAME[p]}`);
  save();
  toast(me&&me.role===r?'تم الحفظ، هيتطبق من تسجيل الدخول الجاي':'تم الحفظ');
}
function addUser(){
  const un=$('nuName').value.trim(),pw=$('nuPass').value,role=$('nuRole').value;
  if(!un) return toast('أدخل اسم المستخدم','warn');
  if(pw.length<4) return toast('كلمة المرور 4 أحرف على الأقل','warn');
  if(S.users.some(u=>u.username===un)) return toast('اسم المستخدم موجود','error');
  sha256(pw).then(h=>{
    S.users.push({username:un,hash:h,role});
    addLog('user','إضافة مستخدم',un+' - '+S.roles[role].name);save();
    $('nuName').value='';$('nuPass').value='';renderAdmin();toast('تم إضافة المستخدم');
  });
}
function setRole(i,v){
  const u=S.users[i];if(!u||u.username==='admin') return;
  u.role=v;addLog('user','تغيير صلاحية',u.username+' → '+S.roles[v].name);save();renderAdmin();toast('تم التغيير');
}
let apIdx=-1;
function resetPass(i){
  apIdx=i;$('apTitle').textContent='كلمة مرور: '+S.users[i].username;
  $('apPass').value='';$('apDlg').showModal();
}
function saveAdminPass(){
  const u=S.users[apIdx];if(!u) return;
  const p=$('apPass').value;
  if(p.length<4) return toast('كلمة المرور 4 أحرف على الأقل','warn');
  sha256(p).then(h=>{u.hash=h;addLog('user','تغيير كلمة مرور',u.username);save();$('apDlg').close();toast('تم تغيير كلمة المرور');});
}
function delUser(i){
  const u=S.users[i];
  if(!u||u.username==='admin'||u===me) return;
  if(!confirm('حذف المستخدم '+u.username+'؟')) return;
  S.users.splice(i,1);addLog('user','حذف مستخدم',u.username);save();renderAdmin();toast('تم الحذف');
}
function savePerms(){renderPerms();}

/* ═════════ التصنيع: الأسماء والتكاليف ═════════ */
function sellerOpts(k,sel){
  let list=S.suppliers.filter(s=>BLK[k].types.includes(sType(s)));
  if(!list.length) list=[...S.suppliers];
  if(sel&&!list.some(s=>s.id===sel)&&supOf(sel)) list.push(supOf(sel));
  return `<option value="0">— بدون اسم —</option>`+list.map(s=>`<option value="${s.id}" ${s.id===sel?'selected':''}>${esc(s.name)} · ${TYPES[sType(s)]}</option>`).join('');
}
function fillSellers(){KS.forEach(k=>{const el=$(k+'S');const cur=Number(el.value)||0;el.innerHTML=sellerOpts(k,cur);});}
function setSeller(k,sid){$(k+'S').innerHTML=sellerOpts(k,sid);calc();}
function setBasis(k,v){
  $(k+'B').value=v;
  document.querySelectorAll(`#${k}B`).length;
  const card=$(k+'B').closest('.blk');
  card.querySelectorAll('.pills button').forEach((b,i)=>b.classList.toggle('on',(i===0)===(v==='total')));
  calc();
}
function costs(){
  const pcs=Math.max(1,n($('mPcs').value));
  const parts={fab:n($('fM').value)*n($('fP').value)};
  ['emb','ovh','lab'].forEach(k=>{const v=n($(k).value);parts[k]=$(k+'B').value==='piece'?v*pcs:v;});
  const tot=KS.reduce((a,k)=>a+parts[k],0);
  const per=tot/pcs,price=per*(1+n($('mMgn').value)/100);
  return {pcs,tot,per,price,parts};
}
function renderInfo(k,total,pcs){
  const el=$(k+'I');
  const basis=k==='fab'?'total':$(k+'B').value;
  const sid=Number($(k+'S').value)||0;
  const main=basis==='piece'
    ?`<span class="r">إجمالي الدفعة <b>${money(total)}</b></span>`
    :`<span class="r">للقطعة <b>${money(total/Math.max(1,n($('mPcs').value)))}</b></span>`;
  let acc='';
  if(sid){
    const now=owed(sid);
    acc=`<span class="r"><span class="chip xs ${now>=0?'warn':'ok'}">المتبقي لحسابه ${money(now)}</span><span class="chip xs">بعد الموديل ${money(now+total)}</span></span>`;
  }
  el.innerHTML=`<div class="bi">${main}${acc}</div>`;
}
function calc(){
  const c=costs();
  $('rTot').textContent=money(c.tot);$('rPer').textContent=money(c.per);$('rPrice').textContent=money(c.price);
  KS.forEach(k=>renderInfo(k,c.parts[k],c.pcs));
}
function resetModelForm(){
  editId=null;curImg='';
  ['mName','fM','fP','emb','ovh','lab'].forEach(id=>$(id).value='');
  $('mPcs').value=10;$('mMgn').value=30;
  ['emb','ovh','lab'].forEach(k=>setBasis(k,'total'));
  KS.forEach(k=>$(k+'S').innerHTML=sellerOpts(k,0));
  $('mPrev').style.display='none';$('mImg').value='';
  $('saveModelBtn').textContent='💾 حفظ الموديل';
  calc();
}
$('mImg').onchange=e=>{const f=e.target.files[0];if(f)compress(f,400,d=>{curImg=d;$('mPrev').src=d;$('mPrev').style.display='block';});};
function saveModel(){
  if(!can('manufacturing')) return toast('ليس لديك صلاحية','error');
  const name=$('mName').value.trim();
  if(!name) return toast('أدخل اسم الموديل','warn');
  const c=costs();
  const old=editId?modelOf(editId):null;
  const sel=k=>Number($(k+'S').value)||0;
  const co={};
  ['emb','ovh','lab'].forEach(k=>co[k]={v:n($(k).value),b:$(k+'B').value,sid:sel(k)});
  const lsid=co.lab.sid;
  const rec={
    id:old?old.id:Date.now(),name,pcs:c.pcs,mgn:n($('mMgn').value),tot:c.tot,
    fabM:n($('fM').value),fabP:n($('fP').value),fsid:sel('fab'),
    co,sid:lsid,per:c.per,price:c.price,date:old?old.date:today(),img:curImg||(old?old.img:'')
  };
  const ok=commit(T=>{
    if(old){const i=T.models.findIndex(m=>m.id===old.id);T.models[i]=rec;} else T.models.push(rec);
  },'model',old?'تعديل موديل':'تصنيع موديل',`${name} × ${c.pcs}`);
  if(ok){resetModelForm();toast('تم حفظ الموديل');}
}
function editModel(id){
  const m=modelOf(id);if(!m) return;
  closeEd();
  editId=id;curImg='';
  $('mName').value=m.name;$('mPcs').value=m.pcs;$('mMgn').value=m.mgn;
  $('fM').value=m.fabM;$('fP').value=m.fabP;
  setSeller('fab',bSid(m,'fab'));
  ['emb','ovh','lab'].forEach(k=>{$(k).value=m.co?.[k]?.v??0;setBasis(k,m.co?.[k]?.b??'total');setSeller(k,bSid(m,k));});
  $('mPrev').src=m.img||'';$('mPrev').style.display=m.img?'block':'none';
  $('saveModelBtn').textContent='💾 تحديث الموديل';
  calc();showPage('manufacturing');window.scrollTo(0,0);
}
function delModel(id){
  if(!can('manufacturing')) return;
  const m=modelOf(id);if(!m) return;
  if(!confirm(`حذف ${m.name}؟ هيتم حذف توريداته ومبيعاته أيضاً.`)) return;
  commit(T=>{T.models=T.models.filter(x=>x.id!==id);T.rec=T.rec.filter(r=>r.mid!==id);T.sales=T.sales.filter(s=>s.mid!==id);},'model','حذف موديل',m.name);
}
function modelBlock(m){
  const lbl=k=>BLK[k].label+(bSid(m,k)?' — '+sName(bSid(m,k)):'');
  return `<div style="display:flex;gap:14px;align-items:center;margin-bottom:12px">${imgTag(m,'thumb lg')}<div><h3>${esc(m.name)}</h3><div class="muted">المصنّع: ${esc(m.sid?sName(m.sid):'ورشتي')} · عدد القطع: ${m.pcs}</div></div></div>`+
  tbl(['البند','القيمة'],[
    [lbl('fab'),money(blkTot(m,'fab'))],
    [lbl('emb'),money(blkTot(m,'emb'))],
    [lbl('ovh'),money(blkTot(m,'ovh'))],
    [lbl('lab'),money(blkTot(m,'lab'))],
    ['إجمالي الدفعة',money(KS.reduce((a,k)=>a+blkTot(m,k),0))],
    ['تكلفة القطعة',money(m.per)],
    ['سعر البيع المقترح',money(m.price)],
    ['المتاح بالمخزن',inWh(m)]
  ]);
}
function printModel(id){const m=modelOf(id);if(m) printHTML(m.name,modelBlock(m));}
function printAllModels(){printHTML('الموديلات',S.models.map(m=>`<div style="page-break-inside:avoid;margin-bottom:24px">${modelBlock(m)}</div>`).join('')||'لا توجد موديلات');}
function waModel(id){
  const m=modelOf(id);if(!m) return;
  const txt=`*${S.settings.storeName}*\nالموديل: ${m.name}\nالمصنّع: ${m.sid?sName(m.sid):'ورشتنا'}\nعدد القطع: ${m.pcs}\nالسعر المقترح: ${money(m.price)}\nبالمخزن: ${inWh(m)} قطعة`;
  window.open('https://wa.me/?text='+encodeURIComponent(txt),'_blank');
}
function renderModels(){
  $('modelList').innerHTML=S.models.length?S.models.map(m=>{
    const pct=m.pcs?Math.min(100,Math.round(delivered(m)/m.pcs*100)):0;
    const fab=bSid(m,'fab');
    return `<div class="item">
      <div class="ihead">${imgTag(m,'thumb')}<div class="grow">
        <b>${esc(m.name)}</b>
        <div class="muted sm">المصنّع: ${esc(m.sid?sName(m.sid):'ورشتي')} · القماش: ${esc(fab?sName(fab):'—')}</div>
        <div class="muted sm">تكلفة القطعة ${money(m.per)} · المقترح ${money(m.price)}</div>
      </div></div>
      <div class="mstats f4">
        <div><small>المصنّع</small><b>${m.pcs}</b></div>
        <div><small>موصّل لنا</small><b>${delivered(m)}</b></div>
        <div><small>عند المورد</small><b>${atSup(m)}</b></div>
        <div><small>بالمخزن</small><b>${inWh(m)}</b></div>
      </div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <div class="acts">
        <button class="btn sm gh" onclick="editModel(${m.id})">✏️ تعديل</button>
        <button class="btn sm gh" onclick="printModel(${m.id})">🖨️ طباعة</button>
        <button class="btn sm wa" onclick="waModel(${m.id})">واتساب</button>
        ${can('manufacturing')?`<button class="btn sm del" onclick="delModel(${m.id})">حذف</button>`:''}
      </div>
    </div>`;
  }).join(''):empty('لا توجد موديلات بعد');
}

/* ═════════ التوريد ═════════ */
function supplyInfo(){
  const m=modelOf(Number($('rMod').value));
  const q=n($('rQty').value);
  $('supPrev').innerHTML=m?`<div class="mprev">${imgTag(m,'thumb')}<div class="grow"><b>${esc(m.name)}</b><div class="muted sm">المورد: ${esc(m.sid?sName(m.sid):'ورشتك')} · المصنّع ${m.pcs}</div></div></div>`:'<div class="mprev muted">لا يوجد موديل من مورد</div>';
  $('rInfo').innerHTML=m?`
    <div class="kpi">موصّل لنا سابقاً<b>${delivered(m)}</b></div>
    <div class="kpi">عند المورد الآن<b>${atSup(m)}</b></div>
    <div class="kpi">عنده بعد التوريد<b style="color:${atSup(m)-q<0?'var(--err)':'var(--ok)'}">${atSup(m)-q}</b></div>
    <div class="kpi">بالمخزن بعد التوريد<b>${inWh(m)+q}</b></div>`:'';
}
function addSupply(){
  if(!can('supply')) return toast('ليس لديك صلاحية','error');
  const mid=Number($('rMod').value),q=n($('rQty').value),date=$('rDate').value||today();
  const m=modelOf(mid);
  if(!m||!m.sid) return toast('اختار موديل من مورد','warn');
  if(!(q>0)) return toast('أدخل عدد صحيح','warn');
  if(q>atSup(m)) return toast(`عند المورد ${atSup(m)} قطعة فقط`,'error');
  if(commit(T=>{T.rec.push({id:Date.now(),mid,qty:q,date});},'supply','توريد',`${m.name} ← ${sName(m.sid)} × ${q}`)){
    $('rQty').value='';toast('تم تسجيل التوريد');
  }
}
function editRec(id){
  const r=S.rec.find(x=>x.id===id);if(!r) return;
  closeEd();
  openForm('تعديل توريد',`<div class="g">
    ${fld('الموديل','👗',`<select id="dMod">${S.models.filter(m=>m.sid).map(m=>`<option value="${m.id}" ${m.id===r.mid?'selected':''}>${esc(m.name)}</option>`).join('')}</select>`)}
    ${fld('العدد','🔢',`<input id="dQty" type="number" value="${r.qty}">`)}
    ${fld('التاريخ','📅',`<input id="dDate" type="date" value="${r.date}">`)}
  </div>`,()=>{
    const mid=Number($('dMod').value),q=n($('dQty').value),date=$('dDate').value||today();
    if(!(q>0)){toast('أدخل عدد صحيح','warn');return false;}
    return commit(T=>{const x=T.rec.find(z=>z.id===id);x.mid=mid;x.qty=q;x.date=date;},'supply','تعديل توريد',`${mName(mid)} × ${q}`);
  });
}
function delRec(id){
  if(!can('supply')) return;
  const r=S.rec.find(x=>x.id===id);if(!r) return;
  if(!confirm('حذف هذا التوريد؟ الكمية هترجع للمورد.')) return;
  commit(T=>{T.rec=T.rec.filter(x=>x.id!==id);},'supply','حذف توريد',`${mName(r.mid)} × ${r.qty}`);
}
function renderSupRecs(){
  $('supRecs').innerHTML=S.rec.length?[...S.rec].sort(byDate).slice(0,80).map(r=>{
    const m=modelOf(r.mid);
    return `<div class="ev">
      <div class="evi">📦</div>
      <div class="grow"><b>${esc(mName(r.mid))}</b> <span class="muted sm">← ${esc(m&&m.sid?sName(m.sid):'—')}</span><div class="muted sm">${esc(r.date)}</div></div>
      <span class="chip ok">${r.qty}</span>
      ${can('supply')?`<button class="ib" onclick="editRec(${r.id})">✏️</button><button class="ib del" onclick="delRec(${r.id})">🗑️</button>`:''}
    </div>`;}).join(''):empty('لا توجد توريدات بعد');
}
const stockTable=()=>S.models.length?tbl(['الموديل','المورد','المصنّع','موصّل لنا','عند المورد','بالمخزن','المباع'],S.models.map(m=>[
  esc(m.name),esc(m.sid?sName(m.sid):'ورشتك'),m.pcs,delivered(m),atSup(m),
  `<span class="chip ${inWh(m)>0?'ok':'bad'}">${inWh(m)}</span>`,sold(m.id)
])):empty('لا توجد موديلات');

/* ═════════ الموردين ═════════ */
function renderSuppliers(){
  $('supList').innerHTML=S.suppliers.length?S.suppliers.map(s=>{
    const ms=modelsOfSup(s.id),ow=owed(s.id),t=sType(s);
    const chips=ms.map(m=>`<span class="chip xs">${esc(m.name)}</span>`).join('');
    return `<div class="item">
      <div class="ihead">
        <div class="avatar">${esc(s.name.charAt(0))}</div>
        <div class="grow"><b>${esc(s.name)}</b>
          <div class="muted sm">${TICON[t]} ${TYPES[t]} · <span dir="ltr">${esc(s.phone||'بدون رقم')}</span></div></div>
        <span class="chip ${ow>=0?'warn':'ok'}">${ow>=0?'متبقي له '+money(ow):'دفعنا زيادة '+money(-ow)}</span>
      </div>
      <div class="mstats">
        <div><small>الموديلات</small><b>${ms.length}</b></div>
        <div><small>المستحق</small><b>${money(earned(s.id))}</b></div>
        <div><small>المدفوع</small><b>${money(paidTo(s.id))}</b></div>
      </div>
      <div class="chips">${chips||'<span class="muted sm">لا توجد بنود بعد</span>'}</div>
      <div class="acts">
        <button class="btn sm gh" onclick="openSupReport(${s.id})">📄 تقرير</button>
        <button class="btn sm gh" onclick="walletForm(null,${s.id})">💰 دفعة</button>
        <button class="btn sm wa" onclick="sendSupReport(${s.id})">واتساب</button>
        ${can('suppliers')?`<button class="btn sm gh" onclick="supplierForm(${s.id})">✏️</button><button class="btn sm del" onclick="delSupplier(${s.id})">🗑️</button>`:''}
      </div>
    </div>`;
  }).join(''):empty('لا يوجد موردين، أضف أول مورد');
}
function supplierForm(id){
  const s=id?supOf(id):null;const t=s?sType(s):'workshop';
  openForm(s?'تعديل مورد':'مورد جديد',`<div class="g">
    ${fld('الاسم','🧑‍💼',`<input id="dName" value="${esc(s?s.name:'')}">`)}
    ${fld('النوع','🏷️',`<select id="dType">${Object.entries(TYPES).map(([k,v])=>`<option value="${k}" ${k===t?'selected':''}>${TICON[k]} ${v}</option>`).join('')}</select>`)}
    ${fld('واتساب','📱',`<input id="dPhone" type="tel" dir="ltr" value="${esc(s?s.phone:'')}" placeholder="201xxxxxxxxx">`)}
  </div>`,()=>{
    const name=$('dName').value.trim();
    if(!name){toast('أدخل اسم المورد','warn');return false;}
    const phone=$('dPhone').value.trim(),type=$('dType').value;
    return commit(T=>{
      if(id){const x=T.suppliers.find(z=>z.id===id);x.name=name;x.phone=phone;x.type=type;}
      else T.suppliers.push({id:Date.now(),name,phone,type});
    },'supplier',s?'تعديل مورد':'مورد جديد',`${name} — ${TYPES[type]}`);
  });
}
function delSupplier(id){
  if(!can('suppliers')) return;
  const s=supOf(id);if(!s) return;
  if(modelsOfSup(id).length||S.wallet.some(w=>w.sid===id)||S.rec.some(r=>modelOf(r.mid)?.sid===id)) return toast('للمورد بنود أو حركات مالية، احذفها أولاً','error');
  if(!confirm('حذف المورد '+s.name+'؟')) return;
  commit(T=>{T.suppliers=T.suppliers.filter(x=>x.id!==id);},'supplier','حذف مورد',s.name);
}
function opRow(o){
  let act='';
  if(o.kind==='cost') act=can('manufacturing')?`<button class="ib" onclick="editModel(${o.mid})">✏️</button>`:'';
  else if(o.kind==='rec') act=can('supply')?`<button class="ib" onclick="editRec(${o.id})">✏️</button><button class="ib del" onclick="delRec(${o.id})">🗑️</button>`:'';
  else act=can('suppliers')?`<button class="ib" onclick="walletForm(${o.id})">✏️</button><button class="ib del" onclick="delWallet(${o.id})">🗑️</button>`:'';
  const amt=o.sign===0?'':`<div class="sm ${o.sign>0?'warnTxt':'okTxt'}">${o.sign>0?'+':'−'}${money(o.amt)}</div>`;
  return `<div class="ev">
    <div class="evi">${o.icon}</div>
    <div class="grow"><b>${esc(o.label)}</b>${o.note?`<div class="muted sm">${esc(o.note)}</div>`:''}<div class="muted sm">${esc(o.date)}</div></div>
    <div style="text-align:left">${o.qty!==''?`<span class="chip xs">${o.qty}</span>`:''}${amt}</div>
    <div class="row" style="flex-wrap:nowrap;gap:4px">${act}</div>
  </div>`;
}
function supReportHTML(sid){
  const ms=modelsOfSup(sid),wsm=S.models.filter(m=>m.sid===sid),e=earned(sid),p=paidTo(sid),ow=e-p;
  const lines=ms.flatMap(m=>KS.filter(k=>bSid(m,k)===sid).map(k=>[esc(m.name),BLK[k].label,money(blkTot(m,k))]));
  return `<div class="kpis">
    <div class="kpi">إجمالي المستحق<b>${money(e)}</b></div>
    <div class="kpi">المدفوع<b>${money(p)}</b></div>
    <div class="kpi">${ow>=0?'المتبقي له':'دفعنا زيادة'}<b class="${ow<0?'neg':''}">${money(Math.abs(ow))}</b></div>
    <div class="kpi">الموديلات<b>${ms.length}</b></div>
  </div>
  <h4 class="sub">البنود</h4>
  ${lines.length?tbl(['الموديل','البند','المبلغ'],lines):empty('لا توجد بنود')}
  ${wsm.length?`<h4 class="sub">الإنتاج والتوريد</h4>${tbl(['الموديل','صنّع','وصّل لنا','عنده'],wsm.map(m=>[esc(m.name),m.pcs,recsOf(m.id),atSup(m)]))}`:''}
  <h4 class="sub">سجل العمليات</h4>
  <div class="muted sm" style="margin-bottom:6px">+ يزيد المتبقي له، − يقلله</div>
  ${supOps(sid).length?supOps(sid).map(opRow).join(''):empty('لا توجد عمليات')}`;
}
function openSupReport(sid){
  const s=supOf(sid);if(!s) return;
  openForm('تقرير: '+s.name,supReportHTML(sid)+`<div class="row mt">
    <button class="btn wa" onclick="sendSupReport(${sid})" style="flex:1">واتساب</button>
    <button class="btn gh" onclick="printSupReport(${sid})">🖨️ طباعة</button></div>`,null);
}
function supReportText(sid){
  const s=supOf(sid),ow=owed(sid);
  const lines=KS.length?modelsOfSup(sid).flatMap(m=>KS.filter(k=>bSid(m,k)===sid).map(k=>`• ${m.name} — ${BLK[k].label}: ${money(blkTot(m,k))}`)).join('\n'):'';
  const last=supOps(sid).slice(0,8).map(o=>`- ${o.date} ${o.label}${o.amt?' ('+money(o.amt)+')':''}`).join('\n');
  return `*${S.settings.storeName}*\nتقرير حساب: ${s.name}\n\n${lines||'لا توجد بنود'}\n\n${ow>=0?'المتبقي لك':'دفعنا زيادة'}: ${money(Math.abs(ow))}${last?'\n\nآخر العمليات:\n'+last:''}`;
}
function sendSupReport(sid){
  const s=supOf(sid);if(!s) return;
  const num=(s.phone||'').replace(/\D/g,'');
  window.open((num?`https://wa.me/${num}`:'https://wa.me/')+'?text='+encodeURIComponent(supReportText(sid)),'_blank');
}
function printSupReport(sid){const s=supOf(sid);if(s) printHTML('تقرير: '+s.name,supReportHTML(sid));}

/* ═════════ الحركات المالية ═════════ */
function walletForm(id,fixedSid){
  const w=id?S.wallet.find(x=>x.id===id):null;
  const sid=fixedSid!==undefined?fixedSid:(w?w.sid:(S.suppliers[0]?.id||0));
  const supSel=`<select id="dSup">${S.suppliers.map(s=>`<option value="${s.id}" ${s.id===sid?'selected':''}>${esc(s.name)}</option>`).join('')}</select>`;
  openForm(w?'تعديل حركة مالية':'دفعة / استرداد',`<div class="g">
    ${fixedSid===undefined?fld('المورد','🤝',supSel):''}
    ${fld('النوع','↕️',`<select id="dType"><option value="deposit" ${!w||w.type==='deposit'?'selected':''}>دفعة له</option><option value="withdraw" ${w&&w.type==='withdraw'?'selected':''}>استرداد منه</option></select>`)}
    ${fld('المبلغ','💵',`<input id="dAmt" type="number" value="${w?w.amount:''}">`)}
    ${fld('ملاحظة','📝',`<input id="dNote" value="${esc(w?w.note:'')}">`)}
    ${fld('التاريخ','📅',`<input id="dDate" type="date" value="${w?w.date:today()}">`)}
  </div>`,()=>{
    const amount=n($('dAmt').value);
    if(!(amount>0)){toast('أدخل مبلغ صحيح','warn');return false;}
    const sidv=fixedSid!==undefined?fixedSid:Number($('dSup').value);
    if(!sidv){toast('اختار المورد','warn');return false;}
    const rec={id:id||Date.now(),sid:sidv,type:$('dType').value,amount,note:$('dNote').value.trim(),date:$('dDate').value||today()};
    return commit(T=>{if(id){const i=T.wallet.findIndex(x=>x.id===id);T.wallet[i]=rec;}else T.wallet.push(rec);},'wallet',rec.type==='deposit'?'دفعة لمورد':'استرداد من مورد',`${sName(sidv)} — ${money(amount)}`);
  });
}
function delWallet(id){
  const w=S.wallet.find(x=>x.id===id);if(!w) return;
  if(!confirm('حذف هذه الحركة المالية؟')) return;
  commit(T=>{T.wallet=T.wallet.filter(x=>x.id!==id);},'wallet','حذف حركة مالية',`${sName(w.sid)} — ${money(w.amount)}`);
}

/* ═════════ المبيعات ═════════ */
function fillPrice(){const m=modelOf(Number($('sMod').value));if(m)$('sPrice').value=Math.round(m.price);}
function fillDPrice(){const m=modelOf(Number($('dMod').value));if(m)$('dPrice').value=Math.round(m.price);}
function addSale(){
  if(!can('sales')) return toast('ليس لديك صلاحية','error');
  const mid=Number($('sMod').value),q=n($('sQty').value),p=n($('sPrice').value);
  if(!mid) return toast('اختار موديل','warn');
  if(!(q>0)) return toast('أدخل كمية صحيحة','warn');
  if(q>inWh(modelOf(mid))) return toast(`المتاح بالمخزن ${inWh(modelOf(mid))} قطعة فقط`,'error');
  const cust=$('sCust').value.trim(),date=$('sDate').value||today();
  if(commit(T=>{T.sales.push({id:Date.now(),mid,qty:q,price:p,cust,date});},'sale','فاتورة',`${mName(mid)} × ${q}`)){
    $('sCust').value='';$('sQty').value=1;toast('تم حفظ الفاتورة');
  }
}
function saleForm(id){
  const s=id?S.sales.find(x=>x.id===id):null;
  const mid=s?s.mid:(S.models[0]?.id||0);
  openForm(s?'تعديل فاتورة':'فاتورة بيع',`<div class="g">
    ${fld('الموديل','👗',`<select id="dMod" onchange="fillDPrice()">${S.models.map(m=>`<option value="${m.id}" ${m.id===mid?'selected':''}>${esc(m.name)} (بالمخزن ${inWh(m)})</option>`).join('')}</select>`)}
    ${fld('العميل','👤',`<input id="dCust" value="${esc(s?s.cust:'')}">`)}
    ${fld('الكمية','🔢',`<input id="dQty" type="number" value="${s?s.qty:1}">`)}
    ${fld('سعر القطعة','💵',`<input id="dPrice" type="number" value="${s?Math.round(s.price):Math.round(modelOf(mid)?.price||0)}">`)}
    ${fld('التاريخ','📅',`<input id="dDate" type="date" value="${s?s.date:today()}">`)}
  </div>`,()=>{
    const mv=Number($('dMod').value),q=n($('dQty').value),p=n($('dPrice').value),cust=$('dCust').value.trim(),date=$('dDate').value||today();
    if(!mv){toast('اختار موديل','warn');return false;}
    if(!(q>0)){toast('أدخل كمية صحيحة','warn');return false;}
    return commit(T=>{
      if(id){const i=T.sales.findIndex(x=>x.id===id);T.sales[i]={id,mid:mv,qty:q,price:p,cust,date};}
      else T.sales.push({id:Date.now(),mid:mv,qty:q,price:p,cust,date});
    },'sale',id?'تعديل فاتورة':'فاتورة',`${mName(mv)} × ${q}`);
  });
}
function delSale(id){
  if(!can('sales')) return;
  const s=S.sales.find(x=>x.id===id);if(!s||!confirm('حذف هذه الفاتورة؟')) return;
  commit(T=>{T.sales=T.sales.filter(x=>x.id!==id);},'sale','حذف فاتورة',`${mName(s.mid)} × ${s.qty}`);
}
function renderSales(){
  $('salesTbl').innerHTML=S.sales.length?tbl(['التاريخ','الموديل','العميل','الكمية','الإجمالي',''],[...S.sales].sort(byDate).slice(0,100).map(s=>[
    esc(s.date),esc(mName(s.mid)),esc(s.cust||'-'),s.qty,money(s.qty*s.price),
    can('sales')?`<div class="row" style="justify-content:center;gap:4px;flex-wrap:nowrap"><button class="ib" onclick="saleForm(${s.id})">✏️</button><button class="ib del" onclick="delSale(${s.id})">🗑️</button></div>`:''
  ])):empty('لا توجد فواتير');
}

/* ═════════ التقارير ═════════ */
function renderReports(){
  const from=$('fFrom').value,to=$('fTo').value;
  const inR=d=>(!from||d>=from)&&(!to||d<=to);
  const sales=S.sales.filter(s=>inR(s.date));
  const rev=sales.reduce((a,s)=>a+s.qty*s.price,0),qty=sales.reduce((a,s)=>a+s.qty,0);
  const wh=S.models.reduce((a,m)=>a+inWh(m),0);
  const atS=S.models.reduce((a,m)=>a+atSup(m),0);
  const due=S.suppliers.reduce((a,s)=>a+Math.max(0,owed(s.id)),0);
  $('repKpis').innerHTML=[['الإيرادات',money(rev)],['القطع المباعة',qty],['عدد الفواتير',sales.length],['بالمخزن',wh],['عند الموردين',atS],['مستحق للموردين',money(due)]]
    .map(([l,v])=>`<div class="kpi">${l}<b>${v}</b></div>`).join('');
  const days={};sales.forEach(s=>days[s.date]=(days[s.date]||0)+s.qty*s.price);
  const labels=Object.keys(days).sort();
  if(window.Chart){
    if(chart) chart.destroy();
    chart=new Chart($('chart'),{type:'bar',data:{labels,datasets:[{label:'الإيرادات',data:labels.map(k=>days[k]),backgroundColor:'#7a1f3d',borderRadius:10}]},options:{plugins:{legend:{display:false}},scales:{y:{beginAtZero:true}}}});
  }
  $('repModels').innerHTML=S.models.length?tbl(['الموديل','المورد','المصنّع','موصّل','عند المورد','بالمخزن','المباع'],S.models.map(m=>[
    esc(m.name),esc(m.sid?sName(m.sid):'ورشتك'),m.pcs,delivered(m),atSup(m),inWh(m),sold(m.id)
  ])):empty('لا توجد موديلات');
  $('repSup').innerHTML=S.suppliers.length?tbl(['المورد','النوع','المستحق','المدفوع','المتبقي له'],S.suppliers.map(s=>[
    esc(s.name),TYPES[sType(s)],money(earned(s.id)),money(paidTo(s.id)),
    `<b class="${owed(s.id)<0?'neg':''}">${money(owed(s.id))}</b>`
  ])):empty('لا يوجد موردين');
}
function generalReportText(){
  const lines=S.models.map(m=>`• ${m.name}: مصنّع ${m.pcs} | موصّل ${delivered(m)} | بالمخزن ${inWh(m)}`).join('\n');
  return `*${S.settings.storeName}*\nتقرير عام\n\n${lines||'لا توجد موديلات'}`;
}
function sendGeneralReport(){window.open('https://wa.me/?text='+encodeURIComponent(generalReportText()),'_blank');}
function printGeneralReport(){printHTML('التقرير العام',$('repKpis').outerHTML+$('repModels').outerHTML+$('repSup').outerHTML);}

/* ═════════ السجل ═════════ */
function renderLogs(){
  $('logChips').innerHTML=LOG_TYPES.map(([k,l])=>`<button class="${logFilter===k?'on':''}" onclick="setLogFilter('${k}')">${l}</button>`).join('');
  const list=S.logs.filter(l=>(logFilter==='all'||l.type===logFilter)&&(!logQ||(l.action+' '+l.details+' '+l.user).includes(logQ)));
  $('logList').innerHTML=list.length?list.slice(0,200).map(l=>`<div class="ev">
    <div class="evi">${ICON[l.type]||'📝'}</div>
    <div class="grow"><b>${esc(l.action)}</b><div class="muted sm">${esc(l.details)}</div><div class="muted sm">${esc(l.user)} · ${esc(l.t)}</div></div>
  </div>`).join(''):empty('لا توجد حركات مطابقة');
}
function setLogFilter(k){logFilter=k;renderLogs();}

/* ═════════ نافذة النماذج ═════════ */
function openForm(title,body,onSave){
  $('edTitle').textContent=title;
  $('edBody').innerHTML=body;
  formSave=onSave;
  $('edSave').style.display=onSave?'':'none';
  $('edDlg').showModal();
}
function closeEd(){$('edDlg').close();}
function submitForm(){if(formSave&&formSave()!==false) closeEd();}

/* ═════════ تحديث الشاشة ═════════ */
function fillPriceSafe(){fillPrice();}
function refresh(){
  $('sMod').innerHTML=S.models.map(m=>`<option value="${m.id}">${esc(m.name)} (بالمخزن ${inWh(m)})</option>`).join('')||'<option value="">— لا يوجد موديل —</option>';
  $('rMod').innerHTML=S.models.filter(m=>m.sid).map(m=>`<option value="${m.id}">${esc(m.name)} — ${esc(sName(m.sid))} (عنده ${atSup(m)})</option>`).join('')||'<option value="">— لا يوجد موديل من مورد —</option>';
  fillSellers();
  fillPriceSafe();supplyInfo();calc();
  $('stockTbl').innerHTML=stockTable();
  renderModels();renderSupRecs();renderSuppliers();renderSales();renderReports();
  if(document.getElementById('pg-logs').classList.contains('on')) renderLogs();
}

/* ═════════ النسخ الاحتياطي ═════════ */
function exportBackup(){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,2)],{type:'application/json'}));
  a.download='miss-egypt-backup-'+today()+'.json';a.click();
}
function importBackup(e){
  const f=e.target.files[0];if(!f) return;
  const r=new FileReader();
  r.onload=()=>{
    try{
      const d=JSON.parse(r.result);
      if(!d.models||!d.users) throw new Error('bad');
      if(!confirm('سيتم استبدال البيانات الحالية. متابعة؟')) return;
      d.updatedAt=Date.now();localStorage.setItem(KEY,JSON.stringify(d));location.reload();
    }catch(err){toast('ملف غير صالح','error');}
  };
  r.readAsText(f);
}
function resetAll(){
  if(!confirm('حذف كل البيانات نهائياً؟')||!confirm('تأكيد أخير: سيتم فقدان كل شيء!')) return;
  localStorage.removeItem(KEY);sessionStorage.clear();location.reload();
}

$('pwDlg').addEventListener('click',e=>{if(e.target===$('pwDlg'))$('pwDlg').close();});
$('edDlg').addEventListener('click',e=>{if(e.target===$('edDlg'))closeEd();});
init();
