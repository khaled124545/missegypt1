/* ═══════════════════════════════════════════════════════════════════════
   Miss Egypt - النظام الكامل v10 (Cloud + Offline + Reports)
   ملف البرمجة (JavaScript)
   ═══════════════════════════════════════════════════════════════════════ */

/* ── الحالة العامة ── */
const S = {
  models: [], contacts: [], rec: [], led: [], sales: [], inv: [], invItems: [],
  rolls: [], cur: {}, img: '', invSeq: 1, editLed: null, accounts: [], editAcc: null,
  logs: [], notifications: [], backups: [],
  settings: {
    storeName: 'Miss Egypt', storeLogo: '', currency: 'ج', phone: '', email: '', address: '',
    theme: 'light', font: 'Cairo', maxAttempts: 5, lockDuration: 30,
    supabaseUrl: '', supabaseKey: ''
  },
  roles: {
    admin: { name: 'مدير', permissions: ['all'] },
    editor: { name: 'محرر', permissions: ['manufacturing', 'supply', 'sales', 'ai', 'reports'] },
    viewer: { name: 'مشاهد', permissions: ['manufacturing', 'supply', 'sales', 'reports'] }
  },
  currentRole: 'admin', currentUser: 'admin',
  mode: { fmode: 'total', emb: 'full', ovh: 'full', lab: 'full', rmode: 'unit' },
  users: [{ username: 'admin', passwordHash: '', role: 'admin' }],
  cloud: { online: navigator.onLine, syncing: false, lastSync: null }
};

/* ── أدوات ── */
const $ = i => document.getElementById(i);
const n = v => parseFloat(v) || 0;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = v => (Math.round(v * 100) / 100).toLocaleString('en-US');
const money = v => fmt(v) + ' ' + S.settings.currency;
const today = () => new Date().toISOString().slice(0, 10);
const nowTime = () => new Date().toLocaleString('ar-EG');
function tbl(heads, rows) { return `<table class="dt"><thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`; }

/* ── Supabase client ── */
let supabaseClient = null;
function initSupabase() {
  if (!S.settings.supabaseUrl || !S.settings.supabaseKey) { supabaseClient = null; updateSyncBadge(); return; }
  try {
    supabaseClient = window.supabase.createClient(S.settings.supabaseUrl, S.settings.supabaseKey);
    updateSyncBadge();
  } catch (e) { supabaseClient = null; updateSyncBadge(); }
}
function updateSyncBadge() {
  const badge = $('syncBadge');
  if (!badge) return;
  if (!supabaseClient) { badge.textContent = '📴 غير متصل'; badge.className = 'sync-badge offline'; return; }
  if (S.cloud.syncing) { badge.textContent = '🔄 مزامنة...'; badge.className = 'sync-badge syncing'; return; }
  if (S.cloud.online) { badge.textContent = '☁️ متصل'; badge.className = 'sync-badge online'; }
  else { badge.textContent = '📴 غير متصل'; badge.className = 'sync-badge offline'; }
}

/* ── Offline detection ── */
window.addEventListener('online', () => { S.cloud.online = true; updateSyncBadge(); syncToCloud(); });
window.addEventListener('offline', () => { S.cloud.online = false; updateSyncBadge(); });

/* ── Cloud sync ── */
async function syncToCloud() {
  if (!supabaseClient || !S.cloud.online || S.cloud.syncing) return;
  S.cloud.syncing = true; updateSyncBadge();
  try {
    // Push all data to cloud
    const payload = {
      models: S.models, contacts: S.contacts, rec: S.rec, led: S.led,
      sales: S.sales, inv: S.inv, invSeq: S.invSeq, accounts: S.accounts,
      logs: S.logs.slice(0, 100), settings: S.settings, users: S.users
    };
    const { error } = await supabaseClient.from('store_data').upsert({
      store_id: 'default', data: payload, updated_at: new Date().toISOString()
    }, { onConflict: 'store_id' });
    if (error) throw error;
    S.cloud.lastSync = new Date().toISOString();
    showToast('success', 'تمت المزامنة مع Cloud');
  } catch (e) {
    console.error('Sync error:', e);
    showToast('warn', 'فشل المزامنة — سيتم إعادة المحاولة');
  } finally {
    S.cloud.syncing = false; updateSyncBadge();
  }
}
async function loadFromCloud() {
  if (!supabaseClient || !S.cloud.online) return false;
  try {
    const { data, error } = await supabaseClient.from('store_data').select('data').eq('store_id', 'default').single();
    if (error || !data) return false;
    Object.assign(S, data.data);
    if (S.settings) applySettings();
    saveData();
    showToast('success', 'تم تحميل البيانات من Cloud');
    return true;
  } catch (e) { console.error('Load error:', e); return false; }
}

/* ── الإشعارات ── */
function showToast(type, message, duration = 3000) {
  const icons = { success: '✅', error: '❌', warn: '⚠️', info: 'ℹ️' };
  const container = $('toastContainer');
  const toast = document.createElement('div'); toast.className = 'toast ' + type;
  toast.innerHTML = `<div class="toast-icon">${icons[type] || 'ℹ️'}</div><div>${esc(message)}</div><div class="toast-progress"></div>`;
  container.appendChild(toast);
  S.notifications.push({ type, message, time: nowTime() });
  updateNotifBadge();
  setTimeout(() => { toast.classList.add('hide'); setTimeout(() => toast.remove(), 300); }, duration);
}
function updateNotifBadge() {
  const unread = S.notifications.filter(x => !x.read).length;
  const badge = $('notifBadge');
  if (unread > 0) { badge.textContent = unread > 9 ? '9+' : unread; badge.style.display = 'flex'; }
  else { badge.style.display = 'none'; }
}
function showNotifications() {
  const content = `<h3>🔔 الإشعارات</h3><div style="max-height:60vh;overflow-y:auto">${S.notifications.length ? S.notifications.slice(-30).reverse().map(n => `<div class="log-entry"><div class="log-icon">${n.type === 'success' ? '✅' : n.type === 'error' ? '❌' : n.type === 'warn' ? '⚠️' : 'ℹ️'}</div><div class="log-content"><h4>${esc(n.message)}</h4><p>${esc(n.time)}</p></div></div>`).join('') : '<div class="empty">لا توجد إشعارات</div>'}</div><div class="modal-actions"><button class="btn ghost" onclick="markAllRead()">تحديد الكل كمقروء</button><button class="btn" onclick="closeModal()">إغلاق</button></div>`;
  openModal(content);
}
function markAllRead() { S.notifications.forEach(n => n.read = true); updateNotifBadge(); closeModal(); }
function openModal(content) { $('modalContent').innerHTML = content; $('modalBackdrop').classList.add('show'); }
function closeModal() { $('modalBackdrop').classList.remove('show'); }

/* ── سجل الحركات ── */
function addLog(type, action, details = '') {
  S.logs.unshift({ id: Date.now() + Math.random(), type, action, details, user: S.currentUser, role: S.roles[S.currentRole]?.name || S.currentRole, time: nowTime(), timestamp: Date.now() });
  if (S.logs.length > 500) S.logs = S.logs.slice(0, 500);
  saveData(); renderLog();
}
function renderLog() {
  const filter = $('logFilter')?.value || 'all';
  const search = ($('logSearch')?.value || '').toLowerCase();
  const iconMap = { add: '➕', edit: '✏️', delete: '🗑️', login: '🔓', logout: '🔒', backup: '💾' };
  let filtered = S.logs;
  if (filter !== 'all') filtered = filtered.filter(l => l.type === filter);
  if (search) filtered = filtered.filter(l => l.action.toLowerCase().includes(search) || l.details.toLowerCase().includes(search) || l.user.toLowerCase().includes(search));
  const html = filtered.length ? filtered.map(log => `<div class="log-entry"><div class="log-icon ${log.type}">${iconMap[log.type] || '📝'}</div><div class="log-content"><h4>${esc(log.action)}</h4>${log.details ? `<p>${esc(log.details)}</p>` : ''}<div class="log-meta"><span>👤 ${esc(log.user)}</span><span>🔑 ${esc(log.role)}</span><span>⏰ ${esc(log.time)}</span></div></div></div>`).join('') : '<div class="empty">لا توجد حركات مطابقة</div>';
  $('logList').innerHTML = html;
}
function clearLog() { if (!confirm('حذف كل السجل؟')) return; S.logs = []; saveData(); renderLog(); showToast('success', 'تم مسح السجل'); }

/* ── الحفظ والاسترجاع (localStorage) ── */
function saveData() {
  try {
    localStorage.setItem('missEgyptV10', JSON.stringify({ models: S.models, contacts: S.contacts, rec: S.rec, led: S.led, sales: S.sales, inv: S.inv, invSeq: S.invSeq, accounts: S.accounts, logs: S.logs, notifications: S.notifications, settings: S.settings, users: S.users }));
  } catch (e) { showToast('error', 'تعذر الحفظ - قد تكون البيانات كبيرة'); }
}
function loadData() {
  try {
    const d = JSON.parse(localStorage.getItem('missEgyptV10') || 'null');
    if (d) { Object.assign(S, d); if (S.settings) applySettings(); }
  } catch (e) {}
}

/* ── النسخ الاحتياطي ── */
function exportBackup() {
  const data = { version: '10.0', timestamp: Date.now(), date: nowTime(), data: { models: S.models, contacts: S.contacts, rec: S.rec, led: S.led, sales: S.sales, inv: S.inv, invSeq: S.invSeq, accounts: S.accounts, logs: S.logs, settings: S.settings, users: S.users } };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = `miss-egypt-backup-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.json`; a.click();
  URL.revokeObjectURL(url);
  const name = 'backup-' + Date.now();
  S.backups.push({ name, date: nowTime(), size: (blob.size / 1024).toFixed(2) + ' KB' });
  if (S.backups.length > 10) S.backups.shift();
  localStorage.setItem('missEgyptBackups', JSON.stringify(S.backups));
  renderBackups(); addLog('backup', 'أخذ نسخة احتياطية', `الاسم: ${a.download}`);
  showToast('success', 'تم أخذ نسخة احتياطية بنجاح');
}
function restoreBackup(event) {
  const file = event.target.files[0]; if (!file) return;
  if (!confirm('سيتم استبدال كل البيانات الحالية. هل تريد المتابعة؟')) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      if (!data.data) throw new Error('ملف غير صالح');
      Object.assign(S, data.data); saveData(); applySettings(); renderAll();
      addLog('backup', 'استعادة نسخة احتياطية', `من ملف: ${file.name}`);
      showToast('success', 'تم استعادة البيانات بنجاح');
    } catch (err) { showToast('error', 'ملف غير صالح أو تالف'); }
  };
  reader.readAsText(file); event.target.value = '';
}
function renderBackups() {
  const saved = JSON.parse(localStorage.getItem('missEgyptBackups') || '[]'); S.backups = saved;
  $('backupList').innerHTML = S.backups.length ? S.backups.map((b, i) => `<div class="row lrow"><span style="flex:1">💾 ${esc(b.date)} (${esc(b.size)})</span><button class="btn danger small" onclick="deleteBackup(${i})">حذف</button></div>`).join('') : '<div class="empty">لا توجد نسخ محفوظة</div>';
}
function deleteBackup(i) { if (!confirm('حذف هذه النسخة من القائمة؟')) return; S.backups.splice(i, 1); localStorage.setItem('missEgyptBackups', JSON.stringify(S.backups)); renderBackups(); showToast('success', 'تم حذف النسخة'); }
function deleteAllBackups() { if (!confirm('حذف كل النسخ من القائمة؟')) return; S.backups = []; localStorage.setItem('missEgyptBackups', '[]'); renderBackups(); addLog('delete', 'حذف كل النسخ الاحتياطية'); showToast('success', 'تم حذف كل النسخ'); }

/* ── تطبيق الإعدادات ── */
function applySettings() {
  document.body.className = 'theme-' + (S.settings.theme || 'light');
  document.querySelectorAll('.theme-card').forEach(c => c.classList.toggle('on', c.dataset.theme === S.settings.theme));
  const font = S.settings.font || 'Cairo';
  if (font === 'system') { document.documentElement.style.setProperty('--font-family', 'system-ui, "Segoe UI", Tahoma, sans-serif'); }
  else { document.documentElement.style.setProperty('--font-family', `'${font}', system-ui, sans-serif`); }
  document.querySelectorAll('.font-card').forEach(c => c.classList.toggle('on', c.dataset.font === font));
  const name = S.settings.storeName || 'Miss Egypt';
  $('loginStoreName').textContent = name; $('headerStoreName').textContent = name; document.title = name + ' - النظام';
  const logo = S.settings.storeLogo;
  if (logo) { $('loginLogo').innerHTML = `<img src="${logo}" alt="${esc(name)}">`; $('headerLogo').innerHTML = `<img src="${logo}" alt="${esc(name)}">`; }
  else { $('loginLogo').textContent = 'ME'; $('headerLogo').textContent = 'ME'; }
  if ($('setStoreName')) {
    $('setStoreName').value = S.settings.storeName || '';
    $('setPhone').value = S.settings.phone || '';
    $('setEmail').value = S.settings.email || '';
    $('setAddress').value = S.settings.address || '';
    $('setCurrency').value = S.settings.currency || 'ج';
    $('setMaxAttempts').value = S.settings.maxAttempts || 5;
    $('setLockDuration').value = S.settings.lockDuration || 30;
    $('sbUrl').value = S.settings.supabaseUrl || '';
    $('sbKey').value = S.settings.supabaseKey || '';
    const prev = $('storeLogoPreview');
    if (S.settings.storeLogo) { prev.innerHTML = `<img src="${S.settings.storeLogo}" alt="logo">`; }
    else { prev.textContent = 'بدون شعار'; }
  }
}
function setTheme(theme) { S.settings.theme = theme; applySettings(); saveData(); addLog('edit', 'تغيير الثيم', `الثيم الجديد: ${theme}`); showToast('success', 'تم تطبيق الثيم'); }
function setFont(font) { S.settings.font = font; applySettings(); saveData(); addLog('edit', 'تغيير الخط', `الخط الجديد: ${font}`); showToast('success', 'تم تطبيق الخط'); }
function saveStoreSettings() {
  S.settings.storeName = $('setStoreName').value.trim() || 'Miss Egypt';
  S.settings.currency = $('setCurrency').value;
  S.settings.phone = $('setPhone').value.trim();
  S.settings.email = $('setEmail').value.trim();
  S.settings.address = $('setAddress').value.trim();
  saveData(); applySettings(); addLog('edit', 'تحديث إعدادات المتجر'); showToast('success', 'تم حفظ الإعدادات'); syncToCloud();
}
function saveAdvancedSettings() {
  S.settings.maxAttempts = Math.max(3, Math.min(10, n($('setMaxAttempts').value) || 5));
  S.settings.lockDuration = Math.max(10, Math.min(300, n($('setLockDuration').value) || 30));
  saveData(); addLog('edit', 'تحديث الإعدادات المتقدمة'); showToast('success', 'تم حفظ الإعدادات');
}
function removeStoreLogo() { S.settings.storeLogo = ''; saveData(); applySettings(); showToast('success', 'تم حذف الشعار'); }
function resetAllData() {
  if (!confirm('⚠️ سيتم حذف كل البيانات نهائياً. هل أنت متأكد؟')) return;
  if (!confirm('⚠️ تأكيد أخير: سيتم فقدان كل شيء!')) return;
  localStorage.removeItem('missEgyptV10'); localStorage.removeItem('missEgyptBackups'); location.reload();
}
function saveSupabaseConfig() {
  S.settings.supabaseUrl = $('sbUrl').value.trim();
  S.settings.supabaseKey = $('sbKey').value.trim();
  saveData(); initSupabase();
  showToast('success', 'تم حفظ إعدادات Cloud');
  if (supabaseClient) { loadFromCloud().then(() => renderAll()); }
}
async function testSupabaseConnection() {
  if (!supabaseClient) { showToast('warn', 'أدخل URL و Key أولاً'); return; }
  try {
    const { data, error } = await supabaseClient.from('store_data').select('count').limit(1);
    if (error) throw error;
    showToast('success', '✅ الاتصال ناجح!');
  } catch (e) { showToast('error', '❌ فشل الاتصال: ' + e.message); }
}

/* ── تسجيل الدخول (multi-user) ── */
const DEFAULT_USER = { username: 'admin', passwordHash: '' };
async function sha256(text) { const encoder = new TextEncoder(); const data = encoder.encode(text); const hashBuffer = await crypto.subtle.digest('SHA-256', data); return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join(''); }
(async () => {
  DEFAULT_USER.passwordHash = await sha256('MissEgypt2026');
  const adminUser = S.users.find(u => u.username === 'admin');
  if (adminUser) {
    adminUser.passwordHash = DEFAULT_USER.passwordHash;
  } else {
    S.users.push({ username: 'admin', passwordHash: DEFAULT_USER.passwordHash, role: 'admin' });
  }
})();
const STORAGE_KEYS = { REMEMBER: 'me_remember_user', ATTEMPTS: 'me_login_attempts', LOCK_UNTIL: 'me_lock_until', SESSION: 'me_session' };
function showLoginError(text) { $('msgErrorText').textContent = text; $('msgError').classList.add('show'); $('msgSuccess').classList.remove('show'); $('loginCard').classList.add('shake'); setTimeout(() => $('loginCard').classList.remove('shake'), 500); }
function hideLoginMessages() { $('msgError').classList.remove('show'); $('msgSuccess').classList.remove('show'); }
$('togglePass')?.addEventListener('click', () => { const inp = $('password'); const isPass = inp.type === 'password'; inp.type = isPass ? 'text' : 'password'; $('togglePass').textContent = isPass ? '🙈' : '👁️'; });
function checkLock() {
  const lockUntil = parseInt(localStorage.getItem(STORAGE_KEYS.LOCK_UNTIL) || '0', 10);
  const now = Date.now();
  if (lockUntil > now) { const remaining = Math.ceil((lockUntil - now) / 1000); startLockCountdown(remaining); return true; }
  if (lockUntil && lockUntil <= now) { localStorage.removeItem(STORAGE_KEYS.LOCK_UNTIL); localStorage.removeItem(STORAGE_KEYS.ATTEMPTS); }
  return false;
}
let lockInterval = null;
function startLockCountdown(seconds) {
  $('btnLogin').disabled = true; $('btnLogin').style.opacity = '0.5'; $('lockInfo').classList.add('show'); $('lockTimer').textContent = seconds;
  clearInterval(lockInterval);
  lockInterval = setInterval(() => { seconds--; $('lockTimer').textContent = seconds; if (seconds <= 0) { clearInterval(lockInterval); $('lockInfo').classList.remove('show'); $('btnLogin').disabled = false; $('btnLogin').style.opacity = ''; localStorage.removeItem(STORAGE_KEYS.LOCK_UNTIL); localStorage.removeItem(STORAGE_KEYS.ATTEMPTS); } }, 1000);
}
function registerFailedAttempt() {
  let attempts = parseInt(localStorage.getItem(STORAGE_KEYS.ATTEMPTS) || '0', 10) + 1;
  localStorage.setItem(STORAGE_KEYS.ATTEMPTS, String(attempts));
  const max = S.settings.maxAttempts || 5;
  if (attempts >= max) { const lockUntil = Date.now() + (S.settings.lockDuration || 30) * 1000; localStorage.setItem(STORAGE_KEYS.LOCK_UNTIL, String(lockUntil)); startLockCountdown(S.settings.lockDuration || 30); showLoginError('تم قفل الحساب مؤقتاً.'); }
  else { showLoginError(`بيانات خاطئة. المحاولات المتبقية: ${max - attempts}`); }
}
function resetAttempts() { localStorage.removeItem(STORAGE_KEYS.ATTEMPTS); localStorage.removeItem(STORAGE_KEYS.LOCK_UNTIL); }
function loadRememberedUser() {
  try { const saved = localStorage.getItem(STORAGE_KEYS.REMEMBER); if (saved) { const data = JSON.parse(saved); if (data.username) { $('username').value = data.username; $('remember').checked = true; } if (data.role) $('loginRole').value = data.role; } } catch (e) {}
}
function saveRememberedUser(username, role) {
  if ($('remember').checked) { localStorage.setItem(STORAGE_KEYS.REMEMBER, JSON.stringify({ username, role })); }
  else { localStorage.removeItem(STORAGE_KEYS.REMEMBER); }
}
$('loginForm')?.addEventListener('submit', async (e) => {
  e.preventDefault(); hideLoginMessages();
  if (checkLock()) return;
  const username = $('username').value.trim();
  const password = $('password').value;
  const role = $('loginRole').value;
  if (!username) return showLoginError('أدخل اسم المستخدم');
  if (!password) return showLoginError('أدخل كلمة المرور');
  $('btnLogin').classList.add('loading');
  try {
    const inputHash = await sha256(password);
    await new Promise(r => setTimeout(r, 600));
    const user = S.users.find(u => u.username === username);
    const isValid = user && user.passwordHash === inputHash;
    if (isValid) {
      resetAttempts(); saveRememberedUser(username, role); $('msgSuccess').classList.add('show');
      sessionStorage.setItem(STORAGE_KEYS.SESSION, 'true'); sessionStorage.setItem('me_username', username); sessionStorage.setItem('me_role', user.role);
      setTimeout(() => enterApp(username, user.role), 900);
    } else { $('btnLogin').classList.remove('loading'); registerFailedAttempt(); $('password').value = ''; $('password').focus(); }
  } catch (err) { $('btnLogin').classList.remove('loading'); showLoginError('حدث خطأ. حاول مرة أخرى.'); }
});
$('username')?.addEventListener('input', hideLoginMessages);
$('password')?.addEventListener('input', hideLoginMessages);
function enterApp(username, role) {
  S.currentUser = username; S.currentRole = role;
  $('loginScreen').classList.add('hidden'); $('appScreen').classList.add('show');
  $('currentUser').textContent = username; $('currentRole').textContent = S.roles[role]?.name || role;
  loadData(); applySettings(); renderAll(); calcCost(); applyRolePermissions();
  addLog('login', 'تسجيل دخول', `المستخدم: ${username} - الصلاحية: ${S.roles[role]?.name}`);
  showToast('success', `مرحباً ${username}!`);
  initSupabase();
  if (supabaseClient) { loadFromCloud().then(ok => { if (ok) renderAll(); }); }
}
function logout() {
  if (!confirm('هل تريد تسجيل الخروج؟')) return;
  addLog('logout', 'تسجيل خروج');
  sessionStorage.removeItem(STORAGE_KEYS.SESSION); sessionStorage.removeItem('me_username'); sessionStorage.removeItem('me_role');
  $('appScreen').classList.remove('show'); $('loginScreen').classList.remove('hidden');
  $('username').value = ''; $('password').value = ''; $('btnLogin').classList.remove('loading'); hideLoginMessages();
}
function applyRolePermissions() {
  const perms = S.roles[S.currentRole]?.permissions || [];
  const isAdmin = perms.includes('all');
  document.querySelectorAll('.main-nav button').forEach(btn => {
    const page = btn.dataset.page;
    if (page === 'settings' || page === 'log') { btn.disabled = !isAdmin; }
  });
  if (!isAdmin) {
    const allowed = S.roles[S.currentRole].permissions;
    document.querySelectorAll('.page').forEach(p => {
      const name = p.id.replace('page-', '');
      if (!allowed.includes(name) && name !== 'manufacturing') { p.classList.remove('on'); }
    });
    document.querySelectorAll('.btn:not(.ghost):not(.wa):not(.danger)').forEach(b => {
      if (b.textContent.includes('حفظ') || b.textContent.includes('تسجيل')) { b.disabled = true; b.title = 'صلاحية محدودة'; }
    });
  }
}

/* ── إدارة المستخدمين ── */
function addUser() {
  const username = $('newUserName').value.trim();
  const password = $('newUserPass').value;
  const role = $('newUserRole').value;
  if (!username) return showToast('warn', 'أدخل اسم المستخدم');
  if (password.length < 4) return showToast('warn', 'كلمة المرور قصيرة (4 أحرف على الأقل)');
  if (S.users.find(u => u.username === username)) return showToast('error', 'اسم المستخدم موجود');
  sha256(password).then(hash => {
    S.users.push({ username, passwordHash: hash, role });
    saveData(); syncToCloud();
    $('newUserName').value = ''; $('newUserPass').value = '';
    renderUsersList(); addLog('add', 'إضافة مستخدم', `${username} - ${role}`);
    showToast('success', 'تم إضافة المستخدم');
  });
}
function renderUsersList() {
  const el = $('usersList'); if (!el) return;
  el.innerHTML = S.users.map(u => `
    <div class="user-row">
      <span style="flex:1;font-weight:600">${esc(u.username)}</span>
      <span class="tag">${esc(S.roles[u.role]?.name || u.role)}</span>
      ${u.username !== 'admin' ? `<button class="btn danger small" onclick="deleteUser('${esc(u.username)}')">حذف</button>` : ''}
    </div>`).join('') || '<div class="empty">لا توجد مستخدمين</div>';
}
function deleteUser(username) {
  if (username === 'admin') return showToast('error', 'لا يمكن حذف Admin');
  if (!confirm(`حذف المستخدم "${username}"؟`)) return;
  S.users = S.users.filter(u => u.username !== username);
  saveData(); syncToCloud(); renderUsersList();
  addLog('delete', 'حذف مستخدم', username); showToast('success', 'تم حذف المستخدم');
}
function changePassword() {
  const cur = $('curPass').value; const neu = $('newPass').value; const conf = $('confPass').value;
  if (!cur || !neu) return showToast('warn', 'أدخل كل الحقول');
  if (neu !== conf) return showToast('error', 'كلمة المرور الجديدة غير متطابقة');
  if (neu.length < 4) return showToast('warn', 'كلمة المرور قصيرة');
  sha256(cur).then(curHash => {
    const user = S.users.find(u => u.username === S.currentUser);
    if (!user || user.passwordHash !== curHash) return showToast('error', 'كلمة المرور الحالية غير صحيحة');
    sha256(neu).then(newHash => {
      user.passwordHash = newHash;
      saveData(); syncToCloud();
      $('curPass').value = ''; $('newPass').value = ''; $('confPass').value = '';
      addLog('edit', 'تغيير كلمة المرور', S.currentUser);
      showToast('success', 'تم تغيير كلمة المرور');
    });
  });
}

/* ── التصنيع ── */
const HINT = { full: 'إجمالي للدفعة', sep: 'للقطعة' };
function segCost(k, v) {
  S.mode[k] = v;
  document.querySelectorAll(`[data-seg="${k}"] button`).forEach(b => b.classList.toggle('on', b.dataset.v === v));
  if (k === 'fmode') { $('fTotal').style.display = v === 'total' ? 'grid' : 'none'; $('fRolls').style.display = v === 'rolls' ? 'block' : 'none'; if (v === 'rolls' && !S.rolls.length) S.rolls.push({ m: '', p: '' }); renderRolls(); calcCost(); return; }
  if (k === 'rmode') { $('rlbl').textContent = v === 'unit' ? 'سعر القطعة' : 'إجمالي الحساب'; return; }
  $(k + '-h').textContent = HINT[v]; calcCost();
}
function addRoll() { S.rolls.push({ m: '', p: '' }); renderRolls(); calcCost(); }
function delRoll(k) { S.rolls.splice(k, 1); renderRolls(); calcCost(); }
function setRoll(k, f, v) { S.rolls[k][f] = v; calcCost(); }
function renderRolls() { $('rollRows').innerHTML = S.rolls.map((r, k) => `<div class="row lrow"><span style="min-width:52px;color:var(--mut)">رول ${k + 1}</span><input type="number" placeholder="الأمتار" value="${esc(r.m)}" oninput="setRoll(${k},'m',this.value)"><input type="number" placeholder="السعر" value="${esc(r.p)}" oninput="setRoll(${k},'p',this.value)"><button class="btn ghost small" onclick="delRoll(${k})">حذف</button></div>`).join('') || '<div class="empty">أضف رول</div>'; }
function fabric() {
  if (S.mode.fmode === 'rolls') { return { m: S.rolls.reduce((a, r) => a + n(r.m), 0), p: S.rolls.reduce((a, r) => a + n(r.p), 0) }; }
  return { m: n($('tm').value), p: n($('tp').value) };
}
function calcCost() {
  const pcs = Math.max(n($('pcs').value), 1); const f = fabric();
  $('sumM').textContent = fmt(f.m); $('sumP').textContent = money(f.p);
  const per = k => { const v = n($(k).value); return S.mode[k] === 'full' ? v / pcs : v; };
  const fabPer = f.p / pcs; const mPer = f.m / pcs; const mp = f.m > 0 ? f.p / f.m : 0;
  const total = fabPer + per('emb') + per('ovh') + per('lab');
  S.cur = { pcs, fm: f.m, fp: f.p, mPer, fabPer, per: total };
  $('o-mp').textContent = money(mp); $('o-m').textContent = fmt(mPer); $('o-f').textContent = money(fabPer); $('o-p').textContent = money(total); $('o-t').textContent = money(total * pcs);
}
function saveModel() {
  const nm = $('mname').value.trim();
  if (!nm) return showToast('warn', 'اكتب اسم الموديل');
  if (!(S.cur.pcs > 0)) return showToast('warn', 'اكتب عدد القطع');
  const model = { id: Date.now(), name: nm, img: S.img, code: 'ME' + String(Date.now()).slice(-7), ...S.cur };
  S.models.push(model);
  addLog('add', 'إضافة موديل جديد', `${nm} - ${fmt(model.pcs)} قطعة`);
  S.img = ''; $('prev').textContent = 'بدون صورة'; $('mimg').value = ''; $('mname').value = '';
  saveData(); renderAll(); showToast('success', 'تم حفظ الموديل'); syncToCloud();
}

/* ── التوريد ── */
const mName = id => S.models.find(m => m.id == id)?.name || '-';
const cById = id => S.contacts.find(c => c.id == id);
const cName = id => cById(id)?.name || '-';
const recd = mid => S.rec.filter(r => r.mid == mid).reduce((a, r) => a + r.qty, 0);
const soldQ = mid => S.sales.filter(s => s.mid == mid).reduce((a, s) => a + s.qty, 0);
const remain = mid => recd(mid) - soldQ(mid);
function recRemain() {
  const out = {}; const mids = [...new Set(S.rec.map(r => r.mid))];
  mids.forEach(mid => { let sold = soldQ(mid); S.rec.filter(r => r.mid == mid).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id).forEach(r => { const used = Math.min(r.qty, sold); sold -= used; out[r.id] = r.qty - used; }); });
  return out;
}
function mStats(mid) {
  const m = S.models.find(x => x.id == mid);
  const total = m ? n(m.pcs) : 0; const rec = recd(mid); const sold = soldQ(mid);
  return { total, rec, sold, ws: Math.max(total - rec, 0), stock: rec - sold };
}
function modelImg(mid, cls = 'tbl-img') { const m = S.models.find(x => x.id == mid); if (m && m.img) return `<img src="${m.img}" class="${cls}" alt="${esc(m.name)}">`; return `<span class="${cls}-placeholder">؟</span>`; }
function addRec() {
  const mid = $('rmod').value, wid = $('rws').value; const q = n($('rqty').value), u = n($('rprice').value);
  if (!mid) return showToast('warn', 'اختار الموديل'); if (!wid) return showToast('warn', 'اختار الورشة'); if (q <= 0) return showToast('warn', 'اكتب العدد');
  const st = mStats(mid); if (q > st.ws) return showToast('error', 'الكمية أكبر من المتبقي (' + fmt(st.ws) + ')');
  const unit = S.mode.rmode === 'unit' ? u : (q ? u / q : 0);
  S.rec.push({ id: Date.now(), date: $('rdate').value || today(), mid, wid, src: $('rsrc').value || '-', qty: q, unit });
  $('rqty').value = ''; saveData(); renderAll();
  addLog('add', 'تسجيل توريد', `${mName(mid)} - ${fmt(q)} قطعة من ${cName(wid)}`);
  showToast('success', 'تم تسجيل التوريد'); syncToCloud();
}
function waRec() { const mid = $('rmod').value, wid = $('rws').value; const q = n($('rqty').value); send(cById(wid)?.phone, `*توريد*\nالموديل: ${mName(mid)}\nالورشة: ${cName(wid)}\nالعدد: ${fmt(q)}`); }

/* ── حساب الورش ── */
function statement(wid) {
  const lines = [];
  S.rec.filter(r => r.wid == wid).forEach(r => lines.push({ date: r.date, desc: `توريد ${mName(r.mid)} (${fmt(r.qty)})`, debit: r.qty * r.unit, credit: 0, src: 'auto', id: r.id }));
  S.led.filter(l => l.wid == wid).forEach(l => lines.push({ date: l.date, desc: (l.type === 'debit' ? 'مدين' : 'دفعة') + (l.method ? ' - ' + l.method : '') + (l.note && l.note !== '-' ? ' - ' + l.note : ''), debit: l.type === 'debit' ? n(l.amt) : 0, credit: l.type === 'credit' ? n(l.amt) : 0, src: 'manual', id: l.id }));
  lines.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  let bal = 0; lines.forEach(x => { bal += x.debit - x.credit; x.bal = bal; });
  return lines;
}
function balance(wid) { const L = statement(wid); const owed = L.reduce((a, x) => a + x.debit, 0); const paid = L.reduce((a, x) => a + x.credit, 0); return { owed, paid, left: owed - paid }; }
function saveLed() {
  const wid = $('lw').value, amt = n($('lamt').value);
  if (!wid) return showToast('warn', 'اختار الورشة'); if (amt <= 0) return showToast('warn', 'اكتب المبلغ');
  const e = { wid, type: $('ltype').value, date: $('ldate').value || today(), amt, method: $('lmeth').value, note: $('lnote').value.trim() || '-' };
  if (S.editLed) { const i = S.led.findIndex(x => x.id === S.editLed); if (i > -1) S.led[i] = { ...S.led[i], ...e }; addLog('edit', 'تعديل قيد', `${money(amt)} - ${cName(wid)}`); showToast('success', 'تم تعديل القيد'); }
  else { S.led.push({ id: Date.now(), ...e }); addLog('add', 'إضافة قيد', `${money(amt)} - ${cName(wid)}`); showToast('success', 'تم تسجيل القيد'); }
  cancelLed(); saveData(); renderAll(); syncToCloud();
}
function editLed(id) {
  const e = S.led.find(x => x.id === id); if (!e) return;
  S.editLed = id; $('lw').value = e.wid; $('ltype').value = e.type; $('ldate').value = e.date; $('lamt').value = e.amt; $('lmeth').value = e.method; $('lnote').value = e.note === '-' ? '' : e.note; $('lbtn').textContent = 'حفظ التعديل'; $('lcancel').style.display = 'inline-block';
}
function cancelLed() { S.editLed = null; $('lamt').value = ''; $('lnote').value = ''; $('lbtn').textContent = 'تسجيل القيد'; $('lcancel').style.display = 'none'; }
function renderStatement() {
  const wid = $('sw').value;
  if (!wid) { $('stmt').innerHTML = '<div class="empty">اختار ورشة</div>'; $('stmtTot').textContent = ''; return; }
  const L = statement(wid);
  $('stmt').innerHTML = L.length ? tbl(['التاريخ', 'البيان', 'مدين', 'دائن', 'الرصيد', 'إجراء'], L.map(x => [esc(x.date), esc(x.desc), money(x.debit), money(x.credit), money(x.bal), x.src === 'manual' ? `<button class="btn ghost small" onclick="editLed(${x.id})">تعديل</button> <button class="btn ghost small" onclick="removeItem('led',${x.id})">حذف</button>` : '<small>تلقائي</small>'])) : '<div class="empty">لا توجد حركات</div>';
  const b = balance(wid); $('stmtTot').textContent = `مدين ${money(b.owed)} · دائن ${money(b.paid)} · الرصيد ${money(b.left)}`;
}
function printStmt() { renderStatement(); document.body.classList.add('print-ws'); window.print(); document.body.classList.remove('print-ws'); }
function waStmt() {
  const wid = $('sw').value; if (!wid) return showToast('warn', 'اختار الورشة');
  const b = balance(wid);
  const lines = statement(wid).map(x => `${x.date} - ${x.desc}: ${x.debit ? 'مدين ' + money(x.debit) : 'دائن ' + money(x.credit)}`).join('\n');
  send(cById(wid)?.phone, `*كشف حساب ${cName(wid)}*\n${lines}\n\nالرصيد: ${money(b.left)}`);
}

/* ── حسابات مستقلة ── */
function currentAcc() { return S.accounts.find(a => a.id == $('acSel').value); }
function accById(id) { return S.accounts.find(a => a.id == id); }
function addAcc() {
  const nm = $('acName').value.trim(); if (!nm) return showToast('warn', 'اكتب اسم الحساب');
  const a = { id: Date.now(), name: nm, phone: $('acPhone').value.trim(), linked: false, links: [], entries: [] };
  S.accounts.push(a); $('acName').value = ''; $('acPhone').value = '';
  saveData(); renderAll(); $('acSel').value = a.id; renderAccounts();
  addLog('add', 'إنشاء حساب مستقل', nm); showToast('success', 'تم إنشاء الحساب'); syncToCloud();
}
function delAcc() {
  const a = currentAcc(); if (!a) return showToast('warn', 'اختار حساب');
  if (!confirm(`حذف حساب "${a.name}"؟`)) return;
  S.accounts = S.accounts.filter(x => x.id !== a.id); S.editAcc = null; saveData(); renderAll();
  addLog('delete', 'حذف حساب مستقل', a.name); showToast('success', 'تم حذف الحساب'); syncToCloud();
}
function setLink(on) { const a = currentAcc(); if (!a) return showToast('warn', 'اختار حساب'); a.linked = on; saveData(); renderAccounts(); }
function toggleRec(id, on) {
  const a = currentAcc(); if (!a) return;
  const set = new Set(a.links.map(String)); if (on) set.add(String(id)); else set.delete(String(id));
  a.links = [...set]; saveData(); renderAccounts();
}
function accStatement(a) {
  const L = [];
  if (a.linked) { S.rec.filter(r => a.links.includes(String(r.id))).forEach(r => L.push({ date: r.date, desc: `توريد ${mName(r.mid)} (${fmt(r.qty)}) - ${cName(r.wid)}`, debit: r.qty * r.unit, credit: 0, src: 'rec', id: r.id })); }
  (a.entries || []).forEach(e => L.push({ date: e.date, desc: (e.method ? e.method : '') + (e.note && e.note !== '-' ? ' - ' + e.note : '') || 'حركة', debit: e.type === 'debit' ? n(e.amt) : 0, credit: e.type === 'credit' ? n(e.amt) : 0, src: 'entry', id: e.id }));
  L.sort((x, y) => x.date < y.date ? -1 : x.date > y.date ? 1 : 0);
  let bal = 0; L.forEach(x => { bal += x.debit - x.credit; x.bal = bal; });
  return L;
}
function accTotals(a) { const L = accStatement(a); const debit = L.reduce((s, x) => s + x.debit, 0); const credit = L.reduce((s, x) => s + x.credit, 0); return { debit, credit, bal: debit - credit }; }
function balanceLabel(b) { return b > 0 ? 'عليه' : b < 0 ? 'له' : 'متزن'; }
function saveEntry(accId) {
  const a = accById(accId); if (!a) return;
  const amt = n($('ea' + accId).value); if (amt <= 0) return showToast('warn', 'اكتب المبلغ');
  const e = { type: $('et' + accId).value, date: $('ed' + accId).value || today(), amt, method: $('em' + accId).value, note: $('en' + accId).value.trim() || '-' };
  if (S.editAcc && S.editAcc.acc == accId) {
    const i = a.entries.findIndex(x => x.id === S.editAcc.entry);
    if (i > -1) a.entries[i] = { ...a.entries[i], ...e };
    S.editAcc = null; addLog('edit', 'تعديل حركة', `${a.name} - ${money(amt)}`); showToast('success', 'تم تعديل الحركة');
  } else { a.entries.push({ id: Date.now(), ...e }); addLog('add', 'إضافة حركة', `${a.name} - ${money(amt)}`); showToast('success', 'تم تسجيل الحركة'); }
  saveData(); renderAccounts(); syncToCloud();
}
function editEntry(accId, entryId) { S.editAcc = { acc: accId, entry: entryId }; renderAccReport(); }
function cancelEdit() { S.editAcc = null; renderAccReport(); }
function delEntry(accId, entryId) {
  const a = accById(accId); if (!a) return;
  if (!confirm('حذف هذه الحركة؟')) return;
  a.entries = a.entries.filter(x => x.id !== entryId);
  if (S.editAcc && S.editAcc.entry === entryId) S.editAcc = null;
  saveData(); renderAccounts(); addLog('delete', 'حذف حركة', a.name); syncToCloud();
}
function renderAccounts() {
  $('acSel').innerHTML = S.accounts.map(a => `<option value="${a.id}">${esc(a.name)}</option>`).join('') || '<option value="">أنشئ حساب أولاً</option>';
  const a = currentAcc() || S.accounts[0];
  if (a) $('acSel').value = a.id;
  const on = !!(a && a.linked);
  $('lkOn').classList.toggle('on', on); $('lkOff').classList.toggle('on', !on);
  $('acRecs').innerHTML = S.rec.length ? [...S.rec].sort((x, y) => x.date < y.date ? -1 : x.date > y.date ? 1 : x.id - y.id).map(r => { const checked = !!(a && a.links.includes(String(r.id))); return `<label class="chk"><input type="checkbox" ${checked ? 'checked' : ''} ${on ? '' : 'disabled'} onchange="toggleRec(${r.id},this.checked)"> ${esc(r.date)} · ${esc(mName(r.mid))} · ${fmt(r.qty)} · ${money(r.qty * r.unit)}</label>`; }).join('') : '<div class="empty">مفيش توريد</div>';
  renderAccReport();
}
function renderAccReport() {
  const rows = S.accounts.map(a => ({ a, t: accTotals(a) }));
  const sumD = rows.reduce((s, x) => s + x.t.debit, 0);
  const sumC = rows.reduce((s, x) => s + x.t.credit, 0);
  const sumB = sumD - sumC;
  $('accSum').innerHTML = `<div><small>الحسابات</small><b>${S.accounts.length}</b></div><div><small>إجمالي المدين</small><b>${money(sumD)}</b></div><div><small>إجمالي الدائن</small><b>${money(sumC)}</b></div><div><small>صافي (${balanceLabel(sumB)})</small><b>${money(Math.abs(sumB))}</b></div>`;
  $('accReport').innerHTML = S.accounts.length ? rows.map(x => accCard(x.a)).join('') : '<div class="card empty">أنشئ حساباً أولاً</div>';
}
function accCard(a) {
  const L = accStatement(a); const t = accTotals(a);
  const editing = (S.editAcc && S.editAcc.acc == a.id) ? a.entries.find(x => x.id === S.editAcc.entry) : null;
  const f = editing || { type: 'debit', date: today(), amt: '', method: 'كاش', note: '' };
  const meths = ['كاش', 'تحويل', 'فودافون كاش', 'انستاباي'];
  const moves = L.length ? L.map(x => {
    const act = x.src === 'entry' ? `<div class="row no-print" style="margin-top:6px"><button class="btn ghost small" onclick="editEntry(${a.id},${x.id})">تعديل</button> <button class="btn ghost small" onclick="delEntry(${a.id},${x.id})">حذف</button></div>` : '';
    return `<div class="mv"><div class="mv-top"><span>${esc(x.date)}</span><span class="tag">${x.src === 'rec' ? 'توريد' : (x.debit ? 'مدين' : 'دائن')}</span></div><div class="mv-desc">${esc(x.desc)}</div><div class="mv-nums"><span>مدين ${money(x.debit)}</span><span>دائن ${money(x.credit)}</span><span>رصيد ${money(Math.abs(x.bal))} (${balanceLabel(x.bal)})</span></div>${act}</div>`;
  }).join('') : '<div class="empty">لا توجد حركات</div>';
  return `<div class="acc-card" data-acc="${a.id}"><div class="acc-head"><div><h3>${esc(a.name)}</h3><small class="hint">${esc(a.phone || 'بدون رقم')} · ${a.linked ? 'مربوط' : 'غير مربوط'}</small></div><div class="row no-print"><button class="btn ghost small" onclick="printAcc(${a.id})">طباعة</button><button class="btn wa small" onclick="sendAcc(${a.id})">واتساب</button></div></div><div class="acc-kpis"><div><small>مدين</small><b>${money(t.debit)}</b></div><div><small>دائن</small><b>${money(t.credit)}</b></div><div><small>الرصيد (${balanceLabel(t.bal)})</small><b>${money(Math.abs(t.bal))}</b></div></div><div class="acc-form no-print"><div class="grid"><div><label>النوع</label><select id="et${a.id}"><option value="debit" ${f.type === 'debit' ? 'selected' : ''}>مدين</option><option value="credit" ${f.type === 'credit' ? 'selected' : ''}>دائن</option></select></div><div><label>التاريخ</label><input type="date" id="ed${a.id}" value="${esc(f.date)}"></div><div><label>المبلغ</label><input type="number" id="ea${a.id}" value="${esc(f.amt)}"></div><div><label>طريقة</label><select id="em${a.id}">${meths.map(m => `<option ${f.method === m ? 'selected' : ''}>${m}</option>`).join('')}</select></div><div><label>ملاحظة</label><input id="en${a.id}" value="${esc(f.note === '-' ? '' : f.note)}"></div></div><div class="row" style="margin-top:10px"><button class="btn" onclick="saveEntry(${a.id})">${editing ? 'حفظ' : 'إضافة'}</button>${editing ? '<button class="btn ghost" onclick="cancelEdit()">إلغاء</button>' : ''}</div></div><div>${moves}</div></div>`;
}
function printAcc(id) {
  document.querySelectorAll('.acc-card').forEach(c => c.classList.toggle('printing', c.dataset.acc == id));
  document.body.classList.add('print-one'); window.print(); document.body.classList.remove('print-one');
  document.querySelectorAll('.acc-card.printing').forEach(c => c.classList.remove('printing'));
}
function sendAcc(id) {
  const a = accById(id); if (!a) return showToast('warn', 'الحساب غير موجود');
  const L = accStatement(a); const t = accTotals(a);
  const lines = L.map(x => `${x.date} - ${x.desc}: ${x.debit ? 'مدين ' + money(x.debit) : 'دائن ' + money(x.credit)}`).join('\n');
  send(a.phone, `*كشف حساب ${a.name}*\n${lines || 'لا توجد حركات'}\n\nالرصيد (${balanceLabel(t.bal)}): ${money(Math.abs(t.bal))}`);
}

/* ── جهات الاتصال ── */
function addContact() {
  const nm = $('cnm').value.trim(), ph = $('cph').value.trim();
  if (!nm) return showToast('warn', 'اكتب الاسم');
  if (ph.replace(/\D/g, '').length < 8) return showToast('warn', 'رقم غير صحيح');
  S.contacts.push({ id: Date.now(), name: nm, phone: ph, type: $('ctype').value });
  $('cnm').value = ''; $('cph').value = '';
  saveData(); renderAll(); addLog('add', 'إضافة جهة اتصال', `${nm} - ${ph}`); showToast('success', 'تم حفظ الرقم'); syncToCloud();
}
function intl(p) { let d = String(p || '').replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (d.startsWith('0')) d = '20' + d.slice(1); return d; }
function send(phone, text) { window.open(`https://wa.me/${intl(phone)}?text=${encodeURIComponent(text)}`, '_blank'); }

/* ── الفواتير ── */
function addInvItem() {
  const mid = $('imod').value, q = n($('iqty').value), p = n($('iprice').value);
  if (!mid) return showToast('warn', 'اختار الموديل'); if (q <= 0) return showToast('warn', 'اكتب العدد');
  S.invItems.push({ mid, qty: q, price: p }); $('iqty').value = ''; renderInvItems();
}
function removeInvItem(i) { S.invItems.splice(i, 1); renderInvItems(); }
function invTotal() { return S.invItems.reduce((a, i) => a + i.qty * i.price, 0); }
function renderInvItems() {
  $('invList').innerHTML = S.invItems.length ? tbl(['الموديل', 'العدد', 'السعر', 'الإجمالي', 'إجراء'], S.invItems.map((i, k) => [modelImg(i.mid) + ' ' + esc(mName(i.mid)), fmt(i.qty), money(i.price), money(i.qty * i.price), `<button class="btn ghost small" onclick="removeInvItem(${k})">حذف</button>`])) : '<div class="empty">أضف أصناف</div>';
  $('invTot').textContent = money(invTotal());
}
function saveInvoice() {
  if (!S.invItems.length) return showToast('warn', 'الفاتورة فاضية');
  const cid = $('icust').value; if (!cid) return showToast('warn', 'اختار العميل');
  const need = {}; S.invItems.forEach(i => need[i.mid] = (need[i.mid] || 0) + i.qty);
  for (const mid in need) { if (need[mid] > remain(mid)) return showToast('error', 'المتبقي من ' + mName(mid) + ' غير كافي'); }
  const no = 'INV-' + String(S.invSeq).padStart(4, '0'); S.invSeq++;
  const date = $('idate').value || today();
  S.invItems.forEach(i => S.sales.push({ id: Date.now() + Math.floor(Math.random() * 1000), date, mid: i.mid, qty: i.qty, price: i.price, cid, inv: no }));
  S.inv.push({ id: Date.now(), no, date, cid, items: S.invItems.slice(), total: invTotal() });
  S.invItems = []; saveData(); renderAll(); renderInvItems();
  addLog('add', 'حفظ فاتورة', `${no} - ${money(invTotal())}`); showToast('success', 'تم حفظ الفاتورة ' + no); syncToCloud();
}
function invText(inv) {
  const lines = inv.items.map(i => `- ${mName(i.mid)} × ${fmt(i.qty)} = ${money(i.qty * i.price)}`).join('\n');
  return `*فاتورة ${inv.no}*\nالتاريخ: ${inv.date}\nالعميل: ${cName(inv.cid)}\n\n${lines}\n\n*الإجمالي: ${money(inv.total)}*\nشكراً لثقتك`;
}
function sendInvoice() { const inv = S.inv[S.inv.length - 1]; if (!inv) return showToast('warn', 'احفظ فاتورة أولاً'); send(cById(inv.cid)?.phone, invText(inv)); }
function showInv(id) { const inv = S.inv.find(x => x.id === id); if (inv) $('invPrev').textContent = invText(inv); }

/* ── الرسائل ── */
const TPL = {
  offer: (c, m, p) => `أهلاً ${c} 🤍\nعرض خاص على *${m}*\nالسعر: ${p}\nالكمية محدودة.`,
  avail: (c, m, p) => `أهلاً ${c}\n*${m}* متوفر بسعر ${p}`,
  newarr: (c, m, p) => `وصول جديد ✨\n*${m}* بسعر ${p}`,
  thanks: (c, m, p) => `شكراً ${c} لثقتك 👗`
};
function genMsg() {
  const c = cById($('wcont').value);
  const name = c ? c.name : ($('wname').value.trim() || 'عميلتنا');
  $('wmsg').value = TPL[$('stpl').value](name, mName($('wmod').value), $('wprice').value || '-');
}
function waMsg() {
  const c = cById($('wcont').value);
  const phone = $('wphone').value.trim() || c?.phone;
  const t = $('wmsg').value;
  if (!t) return showToast('warn', 'اعمل الرسالة أولاً'); send(phone, t);
}
const BM = [];
function renderBulk() {
  const f = $('bf').value;
  $('bulkList').innerHTML = S.contacts.filter(c => f === 'all' || c.type === f).map(c => `<label class="chk"><input type="checkbox" class="bchk" value="${c.id}"> ${esc(c.name)} <small>${esc(c.phone)}</small></label>`).join('') || '<div class="empty">لا توجد أرقام</div>';
}
function bulkLinks() {
  const msg = $('bmsg').value; if (!msg) return showToast('warn', 'اكتب الرسالة');
  const ids = [...document.querySelectorAll('.bchk:checked')].map(c => c.value);
  if (!ids.length) return showToast('warn', 'اختار مستلمين');
  BM.length = 0;
  ids.forEach(id => { const c = cById(id); BM.push({ phone: c.phone, text: msg.replaceAll('{الاسم}', c.name), name: c.name }); });
  $('bulkOut').innerHTML = BM.map((b, k) => `<div class="row lrow"><span style="flex:1">${esc(b.name)}</span><button class="btn wa small" onclick="sendBulk(${k})">إرسال</button></div>`).join('');
}
function sendBulk(k) { const b = BM[k]; if (b) send(b.phone, b.text); }

/* ── Render All ── */
function renderAll() {
  const mopts = S.models.map(m => `<option value="${m.id}">${esc(m.name)}</option>`).join('') || '<option value="">أضف موديل أولاً</option>';
  ['rmod', 'imod', 'wmod'].forEach(i => { if ($(i)) $(i).innerHTML = mopts; });
  const ws = S.contacts.filter(c => c.type === 'ورشة');
  const cu = S.contacts.filter(c => c.type === 'عميل');
  const fill = (id, list, empty) => { if (!$(id)) return; $(id).innerHTML = list.map(c => `<option value="${c.id}">${esc(c.name)} - ${esc(c.phone)}</option>`).join('') || `<option value="">${empty}</option>`; };
  fill('rws', ws, 'أضف ورشة'); fill('lw', ws, 'أضف ورشة'); fill('sw', ws, 'أضف ورشة'); fill('icust', cu, 'أضف عميل'); fill('wcont', S.contacts, '-- اختار --');
  if ($('mlist')) {
    $('mlist').innerHTML = S.models.map(m => `<div class="card"><div class="row"><div class="pic">${m.img ? `<img src="${m.img}" alt="">` : 'بدون صورة'}</div><div style="flex:1"><b>${esc(m.name)}</b><div><span class="tag">${fmt(m.pcs)} قطعة</span> <span class="tag">${esc(m.code)}</span></div></div></div><p style="font-size:13px;color:var(--mut);margin:10px 0">التكلفة: <b style="color:var(--b)">${money(m.per)}</b> · الأمتار: ${fmt(m.mPer)}</p><button class="btn ghost small" onclick="removeItem('models',${m.id})">حذف</button></div>`).join('') || '<div class="empty">لا توجد موديلات</div>';
  }
  const rr = recRemain();
  if ($('rtbl')) {
    $('rtbl').innerHTML = S.rec.length ? tbl(['التاريخ', 'الموديل', 'الورشة', 'المستلم', 'المتاح', 'إجراء'], [...S.rec].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id).map(r => [esc(r.date), modelImg(r.mid) + ' ' + esc(mName(r.mid)), esc(cName(r.wid)), fmt(r.qty), fmt(rr[r.id]), `<button class="btn ghost small" onclick="removeItem('rec',${r.id})">حذف</button>`])) : '<div class="empty">لا يوجد توريد</div>';
  }
  if ($('mtbl2')) {
    const mrows = S.models.map(m => { const s = mStats(m.id); return [modelImg(m.id) + ' ' + esc(m.name), fmt(s.total), fmt(s.rec), fmt(s.ws), fmt(s.sold), fmt(s.stock)]; });
    $('mtbl2').innerHTML = S.models.length ? tbl(['الموديل', 'الكامل', 'المستلم', 'عند الورشة', 'المباع', 'بالمخزن'], mrows) : '<div class="empty">ضيف موديل أولاً</div>';
  }
  if ($('balTbl')) {
    $('balTbl').innerHTML = ws.length ? tbl(['الورشة', 'مدين', 'دائن', 'الرصيد'], ws.map(c => { const b = balance(c.id); return [esc(c.name), money(b.owed), money(b.paid), `<span class="${b.left > 0 ? 'low' : ''}">${money(b.left)}</span>`]; })) : '<div class="empty">أضف ورشة</div>';
  }
  renderStatement();
  let tTot = 0, tRec = 0, tWs = 0, tSold = 0, tStock = 0, tVal = 0, tProfit = 0;
  const srows = S.models.map(m => {
    const s = mStats(m.id);
    const rev = S.sales.filter(x => x.mid == m.id).reduce((a, x) => a + x.qty * x.price, 0);
    const profit = rev - s.sold * m.per;
    tTot += s.total; tRec += s.rec; tWs += s.ws; tSold += s.sold; tStock += s.stock; tVal += s.stock * m.per; tProfit += profit;
    return [modelImg(m.id) + ' ' + esc(m.name), fmt(s.total), fmt(s.rec), fmt(s.ws), fmt(s.sold), fmt(s.stock), money(m.per), s.sold ? money(rev / s.sold) : '-', money(profit)];
  });
  if ($('stbl')) { $('stbl').innerHTML = S.models.length ? tbl(['الموديل', 'الكامل', 'المستلم', 'عند الورشة', 'المباع', 'بالمخزن', 'التكلفة', 'البيع', 'الربح'], srows) : '<div class="empty">ضيف موديلات</div>'; }
  if ($('k-total')) $('k-total').textContent = fmt(tTot);
  if ($('k-ws')) $('k-ws').textContent = fmt(tWs);
  if ($('k-rec')) $('k-rec').textContent = fmt(tRec);
  if ($('k-sold')) $('k-sold').textContent = fmt(tSold);
  if ($('k-stock')) $('k-stock').textContent = fmt(tStock);
  if ($('k-val')) $('k-val').textContent = money(tVal);
  if ($('k-profit')) $('k-profit').textContent = money(tProfit);
  // Low stock alerts
  const lowStock = S.models.filter(m => mStats(m.id).stock < 5 && mStats(m.id).stock >= 0);
  const alertHtml = lowStock.map(m => `<div class="low-stock">⚠️ ${esc(m.name)} — المخزون: ${fmt(mStats(m.id).stock)} (أقل من 5)</div>`).join('');
  if ($('lowStockAlerts')) $('lowStockAlerts').innerHTML = alertHtml;
  if ($('lowStockAlerts2')) $('lowStockAlerts2').innerHTML = alertHtml || '<div class="empty">لا توجد تنبيهات</div>';
  if ($('cTbl')) { $('cTbl').innerHTML = S.contacts.length ? tbl(['الاسم', 'الرقم', 'النوع', 'إجراء'], S.contacts.map(c => [esc(c.name), esc(c.phone), esc(c.type), `<button class="btn ghost small" onclick="removeItem('contacts',${c.id})">حذف</button>`])) : '<div class="empty">لا توجد أرقام</div>'; }
  if ($('invLst')) { $('invLst').innerHTML = S.inv.length ? tbl(['الرقم', 'التاريخ', 'العميل', 'الإجمالي', 'إجراء'], S.inv.map(v => [esc(v.no), esc(v.date), esc(cName(v.cid)), money(v.total), `<button class="btn ghost small" onclick="showInv(${v.id})">عرض</button>`])) : '<div class="empty">لا توجد فواتير</div>'; }
  if ($('imod')) $('imod').innerHTML = mopts;
  renderBulk();
  if ($('bcList')) { $('bcList').innerHTML = S.models.map(m => `<div class="card"><b>${esc(m.name)}</b><svg id="bc${m.id}"></svg></div>`).join('') || '<div class="empty">أضف موديلات</div>'; renderBarcodes(); }
  renderAccounts();
  renderUsersList();
  renderCharts();
}
function renderBarcodes() {
  if (typeof JsBarcode === 'undefined') return;
  S.models.forEach(m => { const el = document.getElementById('bc' + m.id); if (!el) return; try { JsBarcode(el, m.code, { format: 'CODE128', width: 1.6, height: 50, fontSize: 12, margin: 4 }); } catch (e) {} });
}
function removeItem(kind, id) {
  if (!confirm('حذف هذا العنصر؟')) return;
  const item = S[kind].find(x => x.id === id);
  S[kind] = S[kind].filter(x => x.id !== id);
  if (kind === 'models') { S.rec = S.rec.filter(r => r.mid != id); S.sales = S.sales.filter(s => s.mid != id); }
  saveData(); renderAll();
  addLog('delete', `حذف ${kind}`, item?.name || item?.no || id); showToast('success', 'تم الحذف'); syncToCloud();
}

/* ── Reports (Chart.js) ── */
let salesChartInstance = null, profitChartInstance = null;
function renderCharts() {
  if (typeof Chart === 'undefined') return;
  // Sales chart
  const salesByDate = {};
  S.sales.forEach(s => { salesByDate[s.date] = (salesByDate[s.date] || 0) + s.qty * s.price; });
  const dates = Object.keys(salesByDate).sort();
  const salesData = dates.map(d => salesByDate[d]);
  if ($('salesChart')) {
    if (salesChartInstance) salesChartInstance.destroy();
    salesChartInstance = new Chart($('salesChart'), {
      type: 'line',
      data: { labels: dates, datasets: [{ label: 'المبيعات', data: salesData, borderColor: '#7a1f3d', backgroundColor: 'rgba(122,31,61,.1)', fill: true, tension: .3 }] },
      options: { responsive: true, plugins: { legend: { display: true, position: 'top' } }, scales: { y: { beginAtZero: true } } }
    });
  }
  // Profit chart
  const profitByModel = S.models.map(m => {
    const rev = S.sales.filter(x => x.mid == m.id).reduce((a, x) => a + x.qty * x.price, 0);
    const sold = S.sales.filter(x => x.mid == m.id).reduce((a, x) => a + x.qty, 0);
    return { name: m.name, profit: rev - sold * m.per };
  });
  if ($('profitChart')) {
    if (profitChartInstance) profitChartInstance.destroy();
    profitChartInstance = new Chart($('profitChart'), {
      type: 'bar',
      data: { labels: profitByModel.map(p => p.name), datasets: [{ label: 'الربح', data: profitByModel.map(p => p.profit), backgroundColor: '#1fa855' }] },
      options: { responsive: true, plugins: { legend: { display: true, position: 'top' } }, scales: { y: { beginAtZero: true } } }
    });
  }
}

/* ── AI Section (FIXED: safe base64) ── */
const AI_STATE = { apiKey: '', chatHistory: [], selectedImage: null, selectedEdit: null, resultImage: null, isProcessing: false };
function saveApiKey() {
  const key = $('apiKey').value.trim();
  if (!key) return showToast('warn', 'أدخل مفتاح API');
  AI_STATE.apiKey = key;
  try {
    // Use encodeURIComponent + btoa for safe base64 (handles special chars)
    const encoded = btoa(unescape(encodeURIComponent(key)));
    localStorage.setItem('me_ai_key', encoded);
    showToast('success', 'تم حفظ المفتاح');
  } catch (e) { showToast('error', 'تعذر الحفظ'); }
}
function loadApiKey() {
  try {
    const saved = localStorage.getItem('me_ai_key');
    if (saved) {
      AI_STATE.apiKey = decodeURIComponent(escape(atob(saved)));
      if ($('apiKey')) $('apiKey').value = AI_STATE.apiKey;
    }
  } catch (e) {}
}
function handleChatKey(e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChatMessage(); } }
function quickPrompt(text) { $('chatInput').value = text; sendChatMessage(); }
function addChatMessage(type, content) {
  const container = $('chatMessages'); if (!container) return;
  const msg = document.createElement('div'); msg.className = 'message ' + type;
  msg.innerHTML = `<div class="msg-avatar">${type === 'user' ? '👤' : '🤖'}</div><div class="msg-content">${content.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')}</div>`;
  container.appendChild(msg); container.scrollTop = container.scrollHeight;
}
function showTyping() {
  const container = $('chatMessages'); if (!container) return;
  const t = document.createElement('div'); t.className = 'message bot'; t.id = 'typingIndicator';
  t.innerHTML = `<div class="msg-avatar">🤖</div><div class="typing-indicator"><span></span><span></span><span></span></div>`;
  container.appendChild(t); container.scrollTop = container.scrollHeight;
}
function hideTyping() { const t = $('typingIndicator'); if (t) t.remove(); }
async function sendChatMessage() {
  if (AI_STATE.isProcessing) return;
  const input = $('chatInput'); const text = input.value.trim();
  if (!text) return; if (!AI_STATE.apiKey) return showToast('warn', 'أدخل مفتاح API أولاً');
  addChatMessage('user', text); input.value = ''; AI_STATE.chatHistory.push({ role: 'user', content: text });
  AI_STATE.isProcessing = true; $('sendBtn').disabled = true; showTyping();
  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + AI_STATE.apiKey }, body: JSON.stringify({ model: 'gpt-3.5-turbo', messages: [{ role: 'system', content: 'أنت مساعد ذكي متخصص في تصميم الأزياء. تجيب بالعربية.' }, ...AI_STATE.chatHistory.slice(-10)], temperature: 0.7, max_tokens: 800 }) });
    if (!response.ok) throw new Error('API error');
    const data = await response.json();
    const botReply = data.choices?.[0]?.message?.content || 'لم أتمكن من الرد.';
    hideTyping(); addChatMessage('bot', botReply); AI_STATE.chatHistory.push({ role: 'assistant', content: botReply });
  } catch (err) { hideTyping(); addChatMessage('bot', 'عذراً، حدث خطأ. تحقق من مفتاح API.'); }
  finally { AI_STATE.isProcessing = false; $('sendBtn').disabled = false; input.focus(); }
}
function handleImageUpload(event) {
  const file = event.target.files[0]; if (!file) return;
  if (file.size > 10 * 1024 * 1024) return showToast('warn', 'حجم الصورة كبير');
  const reader = new FileReader();
  reader.onload = (e) => {
    AI_STATE.selectedImage = e.target.result;
    const zone = $('uploadZone'); zone.classList.add('has-image');
    zone.innerHTML = `<input type="file" id="imgInput" accept="image/*" onchange="handleImageUpload(event)"><img src="${AI_STATE.selectedImage}" class="preview-img" alt="Preview">`;
    document.getElementById('imgInput').addEventListener('change', handleImageUpload);
  };
  reader.readAsDataURL(file);
}
function selectEdit(btn) { document.querySelectorAll('.edit-btn').forEach(b => b.classList.remove('on')); btn.classList.add('on'); AI_STATE.selectedEdit = btn.dataset.edit; }
async function generateImage() {
  if (!AI_STATE.selectedImage) return showToast('warn', 'ارفع صورة أولاً');
  if (!AI_STATE.apiKey) return showToast('warn', 'أدخل مفتاح API'); if (!AI_STATE.selectedEdit) return showToast('warn', 'اختار نوع التعديل'); if (AI_STATE.isProcessing) return;
  AI_STATE.isProcessing = true; const btn = $('generateBtn'); btn.classList.add('loading'); btn.disabled = true; $('resultContainer').classList.add('show'); $('imgLoading').style.display = 'block'; $('resultImg').style.display = 'none';
  try {
    const prompt = $('imgPrompt').value.trim() || 'Enhance image';
    const response = await fetch(AI_STATE.selectedImage); const blob = await response.blob();
    const formData = new FormData(); formData.append('image', blob, 'image.png'); formData.append('prompt', prompt); formData.append('n', '1'); formData.append('size', '1024x1024');
    const apiResponse = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { 'Authorization': 'Bearer ' + AI_STATE.apiKey }, body: formData });
    if (!apiResponse.ok) throw new Error('فشل التعديل');
    const data = await apiResponse.json(); const url = data.data?.[0]?.url;
    AI_STATE.resultImage = url; $('resultImg').src = url; $('resultImg').style.display = 'block'; $('imgLoading').style.display = 'none';
  } catch (err) { $('imgLoading').innerHTML = `<p style="color:var(--err);">حدث خطأ. تحقق من المفتاح.</p>`; }
  finally { AI_STATE.isProcessing = false; btn.classList.remove('loading'); btn.disabled = false; }
}
function downloadResult() { if (!AI_STATE.resultImage) return; if (AI_STATE.resultImage.startsWith('http')) { window.open(AI_STATE.resultImage, '_blank'); } else { const a = document.createElement('a'); a.href = AI_STATE.resultImage; a.download = 'miss-egypt-ai-' + Date.now() + '.png'; a.click(); } }
function resetImageEditor() {
  AI_STATE.selectedImage = null; AI_STATE.selectedEdit = null; AI_STATE.resultImage = null;
  $('uploadZone').classList.remove('has-image');
  $('uploadZone').innerHTML = `<input type="file" id="imgInput" accept="image/*" onchange="handleImageUpload(event)"><div id="uploadContent"><span class="upload-icon">🖼️</span><h3>اسحب صورة أو اضغط</h3><p>JPG, PNG, WEBP · حد أقصى 10MB</p></div>`;
  $('imgInput').addEventListener('change', handleImageUpload);
  document.querySelectorAll('.edit-btn').forEach(b => b.classList.remove('on')); $('imgPrompt').value = ''; $('resultContainer').classList.remove('show');
}

/* ── Roles Render ── */
function renderRoles() {
  const html = Object.entries(S.roles).map(([key, role]) => `<div class="role-card"><h4><span>${role.name}</span><span class="tag">${key}</span></h4><div class="role-perms">${role.permissions.map(p => `<span class="perm-badge">${p === 'all' ? '🌟 كل الصلاحيات' : p}</span>`).join('')}</div></div>`).join('');
  if ($('rolesList')) $('rolesList').innerHTML = html;
}

/* ── Event Bindings ── */
document.querySelectorAll('.main-nav button').forEach(btn => {
  btn.addEventListener('click', () => {
    if (btn.disabled) return;
    const page = btn.dataset.page;
    document.querySelectorAll('.main-nav button').forEach(b => b.classList.remove('on'));
    btn.classList.add('on');
    document.querySelectorAll('.page').forEach(p => p.classList.toggle('on', p.id === 'page-' + page));
  });
});
document.querySelectorAll('.sub-tabs button').forEach(btn => {
  btn.addEventListener('click', () => {
    const parent = btn.closest('.page'); const subId = btn.dataset.sub;
    parent.querySelectorAll('.sub-sec').forEach(s => s.classList.toggle('on', s.id === subId));
    parent.querySelectorAll('.sub-tabs button').forEach(b => b.classList.remove('on'));
    btn.classList.add('on');
  });
});
$('mimg')?.addEventListener('change', e => {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => { S.img = r.result; $('prev').innerHTML = `<img src="${r.result}" class="pic" alt="">`; };
  r.readAsDataURL(f);
});
$('setStoreLogo')?.addEventListener('change', e => {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => { S.settings.storeLogo = r.result; applySettings(); saveData(); showToast('success', 'تم رفع الشعار'); syncToCloud(); };
  r.readAsDataURL(f);
});
$('blocks').innerHTML = [['emb', 'التطريز'], ['ovh', 'الكلف الإضافية'], ['lab', 'المصنعية']].map(([k, t]) => `<div class="card"><h2>${t}</h2><div class="row"><input id="${k}" type="number" value="0" oninput="calcCost()"><div class="seg" data-seg="${k}"><button class="on" data-v="full" onclick="segCost('${k}','full')">كاملة للدفعة</button><button data-v="sep" onclick="segCost('${k}','sep')">منفصلة للقطعة</button></div></div><small class="hint" id="${k}-h">إجمالي للدفعة</small></div>`).join('');
$('rdate').value = today(); $('ldate').value = today(); $('idate').value = today();
setTimeout(() => {
  const zone = $('uploadZone');
  if (zone) {
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('dragover'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
    zone.addEventListener('drop', e => { e.preventDefault(); zone.classList.remove('dragover'); const file = e.dataTransfer.files[0]; if (file && file.type.startsWith('image/')) { handleImageUpload({ target: { files: [file] } }); } });
  }
}, 200);

/* ── التهيئة الأولية ── */
async function ensureAdminUser() {
  const hash = await sha256('MissEgypt2026');
  let adminUser = S.users.find(u => u.username === 'admin');
  if (adminUser) {
    if (!adminUser.passwordHash) adminUser.passwordHash = hash;
  } else {
    S.users.push({ username: 'admin', passwordHash: hash, role: 'admin' });
  }
}

window.addEventListener('DOMContentLoaded', async () => {
  loadData(); await ensureAdminUser(); applySettings(); loadApiKey(); loadRememberedUser(); checkLock(); renderRoles(); renderBackups(); renderRolls();
  const session = sessionStorage.getItem(STORAGE_KEYS.SESSION);
  const savedUser = sessionStorage.getItem('me_username');
  const savedRole = sessionStorage.getItem('me_role') || 'admin';
  if (session === 'true' && savedUser) { enterApp(savedUser, savedRole); }
  else { initSupabase(); }
});