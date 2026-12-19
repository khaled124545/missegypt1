/* ================= Miss Egypt — App Core + Luxury Effects ================= */
(function () {
  "use strict";

  const CFG = window.APP_CONFIG || {};
  const STORAGE_KEY = (CFG.storageKeys && CFG.storageKeys.state) || "missegypt_state_v2";
  const SESSION_KEY = (CFG.auth && CFG.auth.rememberKey) || "missegypt_session_v2";
  const STAGES = CFG.stages || [];
  const STATUSES = CFG.statuses || {
    active: { label: "قيد التنفيذ", className: "active" },
    done: { label: "مكتمل", className: "done" },
    archived: { label: "مؤرشف", className: "archived" }
  };

  const $ = (sel, parent = document) => parent.querySelector(sel);
  const $$ = (sel, parent = document) => Array.from(parent.querySelectorAll(sel));

  /* ================= الحالة (State) ================= */
  let state = {
    models: [],
    activity: []
  };

  let editingModelId = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.models)) {
          state.models = parsed.models;
          state.activity = Array.isArray(parsed.activity) ? parsed.activity : [];
          return;
        }
      }
    } catch (e) {
      console.warn("State load error:", e);
    }

    // بيانات تجريبية أولى
    if (CFG.seedDemoData) {
      state.models = Array.isArray(CFG.demoModels)
        ? CFG.demoModels.map(m => Object.assign({}, m))
        : [];
      state.activity = Array.isArray(CFG.demoActivity)
        ? CFG.demoActivity.map(a => Object.assign({}, a))
        : [];
    } else {
      state.models = [];
      state.activity = [];
    }
    saveState();
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("State save error:", e);
    }
  }

  function logActivity(text) {
    state.activity.unshift({
      text: text,
      time: new Date().toISOString()
    });
    if (state.activity.length > 30) state.activity.length = 30;
    saveState();
    renderActivity();
  }

  /* ================= أدوات مساعدة ================= */
  function stageName(stageId) {
    const s = STAGES.find(x => x.id === stageId);
    return s ? s.name : stageId || "غير محدد";
  }

  function stageIcon(stageId) {
    const s = STAGES.find(x => x.id === stageId);
    return s ? s.icon : "⚙️";
  }

  function formatTimeAgo(iso) {
    const diff = Math.max(0, Date.now() - new Date(iso).getTime());
    const min = Math.floor(diff / 60000);
    if (min < 1) return "الآن";
    if (min < 60) return `منذ ${min} دقيقة`;
    const hrs = Math.floor(min / 60);
    if (hrs < 24) return `منذ ${hrs} ساعة`;
    const days = Math.floor(hrs / 24);
    return `منذ ${days} يوم`;
  }

  function generateModelId() {
    const nums = state.models
      .map(m => {
        const match = String(m.id || "").match(/(\d+)$/);
        return match ? parseInt(match[1], 10) : 0;
      })
      .filter(n => !isNaN(n));
    const next = (nums.length ? Math.max(...nums) : 200) + 1;
    return "ME-" + next;
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  /* ================= إشعارات Toast ================= */
  function showToast(message, type = "success") {
    const container = $("#toastContainer");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(14px)";
      toast.style.transition = "0.35s";
      setTimeout(() => toast.remove(), 350);
    }, 3200);
  }

  /* ================= نافذة منبثقة ================= */
  function openModal(title, html) {
    const modal = $("#luxuryModal");
    $("#modalTitle").textContent = title;
    $("#modalBody").innerHTML = html;
    modal.classList.remove("hidden");
  }

  function closeModal() {
    $("#luxuryModal").classList.add("hidden");
    editingModelId = null;
  }

  /* ================= الدخول والخروج ================= */
  function isLoggedIn() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return false;
      const session = JSON.parse(raw);
      return !!(session && session.username);
    } catch (e) {
      return false;
    }
  }

  function enterApp(username, role) {
    $("#loginScreen").classList.add("hidden");
    $("#appShell").classList.remove("hidden");
    const roleLabel = $("#userRoleLabel");
    if (roleLabel) roleLabel.textContent = role || "لوحة التحكم الملكية";
    renderAll();
    showToast("مرحباً بك " + (username || "") + " ✨", "success");
  }

  function exitApp() {
    $("#appShell").classList.add("hidden");
    $("#loginScreen").classList.remove("hidden");
    const pass = $("#password");
    if (pass) pass.value = "";
  }

  function initAuth() {
    const form = $("#loginForm");
    const err = $("#loginError");
    const togglePass = $("#togglePass");
    const passInput = $("#password");

    if (togglePass && passInput) {
      togglePass.addEventListener("click", () => {
        passInput.type = passInput.type === "password" ? "text" : "password";
        togglePass.textContent = passInput.type === "password" ? "👁️" : "🙈";
      });
    }

    if (form) {
      form.addEventListener("submit", e => {
        e.preventDefault();
        const username = $("#username").value.trim();
        const password = passInput ? passInput.value.trim() : "";
        const remember = $("#rememberMe") ? $("#rememberMe").checked : false;

        const users = (CFG.auth && CFG.auth.users) || [];
        const found = users.find(u => u.username === username && u.password === password);

        if (found) {
          if (err) err.classList.remove("show");
          if (remember) {
            localStorage.setItem(SESSION_KEY, JSON.stringify({
              username: found.username,
              role: found.role
            }));
          } else {
            localStorage.removeItem(SESSION_KEY);
          }
          enterApp(found.username, found.role);
        } else {
          if (err) {
            err.textContent = "بيانات الدخول غير صحيحة، حاول مرة أخرى";
            err.classList.add("show");
          }
          showToast("فشل تسجيل الدخول", "error");
        }
      });
    }

    const logoutBtn = $("#logoutBtn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        localStorage.removeItem(SESSION_KEY);
        exitApp();
        showToast("تم تسجيل الخروج بنجاح", "success");
      });
    }

    // استعادة الجلسة إن وُجدت
    if (isLoggedIn()) {
      try {
        const s = JSON.parse(localStorage.getItem(SESSION_KEY));
        enterApp(s.username, s.role);
      } catch (e) {
        exitApp();
      }
    }
  }

  /* ================= التنقل ================= */
  function initNavigation() {
    const menuToggle = $("#menuToggle");
    const sidebar = $("#sidebar");

    if (menuToggle && sidebar) {
      menuToggle.addEventListener("click", () => sidebar.classList.toggle("open"));
    }

    $$(".nav-item").forEach(btn => {
      btn.addEventListener("click", () => {
        const view = btn.dataset.view;
        switchView(view);
        if (sidebar && window.innerWidth <= 860) sidebar.classList.remove("open");
      });
    });

    const printTopBtn = $("#printBtn");
    if (printTopBtn) {
      printTopBtn.addEventListener("click", () => {
        switchView("print");
        generatePrintStatement();
        setTimeout(() => window.print(), 300);
      });
    }
  }

  function switchView(view) {
    $$(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.view === view));
    $$(".view-section").forEach(sec => sec.classList.remove("active-view"));
    const target = $("#view-" + view);
    if (target) target.classList.add("active-view");

    if (view === "dashboard") renderDashboard();
    if (view === "models") renderModelsTable();
    if (view === "stages") renderStages();
    if (view === "archive") renderArchive();
    if (view === "print") generatePrintStatement();
  }

  /* ================= الإحصائيات ================= */
  function getStats() {
    const models = state.models;
    return {
      total: models.length,
      active: models.filter(m => m.status === "active").length,
      done: models.filter(m => m.status === "done").length,
      archived: models.filter(m => m.status === "archived").length
    };
  }

  function animateNumber(el, target) {
    const duration = 900;
    const startVal = parseInt(el.textContent || "0", 10) || 0;
    const start = performance.now();

    function tick(now) {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(startVal + (target - startVal) * eased);
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = target;
    }
    requestAnimationFrame(tick);
  }

  function renderDashboard() {
    const stats = getStats();
    $$(".counter").forEach(el => {
      const key = el.dataset.stat;
      if (key && typeof stats[key] === "number") {
        animateNumber(el, stats[key]);
      }
    });
    renderActivity();
  }

  function renderActivity() {
    const list = $("#activityList");
    if (!list) return;
    if (!state.activity.length) {
      list.innerHTML = `<p class="empty-state">لا توجد تحديثات بعد.</p>`;
      return;
    }
    list.innerHTML = state.activity.slice(0, 8).map(item => `
      <div class="activity-item">
        <span class="activity-dot"></span>
        <div>
          <strong>${escapeHtml(item.text)}</strong>
          <small>${formatTimeAgo(item.time)}</small>
        </div>
      </div>
    `).join("");
  }

  /* ================= الموديلات ================= */
  function initModelFilters() {
    const stageFilter = $("#stageFilter");
    if (stageFilter) {
      stageFilter.innerHTML =
        `<option value="all">كل المراحل</option>` +
        STAGES.map(s => `<option value="${s.id}">${s.icon} ${s.name}</option>`).join("");
      stageFilter.addEventListener("change", renderModelsTable);
    }

    const statusFilter = $("#statusFilter");
    if (statusFilter) statusFilter.addEventListener("change", renderModelsTable);

    const search = $("#modelSearch");
    if (search) search.addEventListener("input", renderModelsTable);

    const addBtn = $("#addModelBtn");
    const quickBtn = $("#quickAddBtn");
    if (addBtn) addBtn.addEventListener("click", () => openModelForm(null));
    if (quickBtn) quickBtn.addEventListener("click", () => openModelForm(null));
  }

  function renderModelsTable() {
    const tbody = $("#modelsTableBody");
    const empty = $("#modelsEmpty");
    if (!tbody) return;

    const searchVal = ($("#modelSearch") && $("#modelSearch").value.trim().toLowerCase()) || "";
    const stageVal = ($("#stageFilter") && $("#stageFilter").value) || "all";
    const statusVal = ($("#statusFilter") && $("#statusFilter").value) || "all";

    const filtered = state.models.filter(m => {
      if (stageVal !== "all" && m.stage !== stageVal) return false;
      if (statusVal !== "all" && m.status !== statusVal) return false;
      if (searchVal) {
        const hay = (m.id + " " + m.name + " " + (m.notes || "")).toLowerCase();
        if (!hay.includes(searchVal)) return false;
      }
      return true;
    });

    if (!filtered.length) {
      tbody.innerHTML = "";
      if (empty) empty.classList.remove("hidden");
      return;
    }
    if (empty) empty.classList.add("hidden");

    tbody.innerHTML = filtered.map(m => {
      const st = STATUSES[m.status] || STATUSES.active;
      return `
        <tr>
          <td><strong>${escapeHtml(m.id)}</strong></td>
          <td>${escapeHtml(m.name)}</td>
          <td>${stageIcon(m.stage)} ${escapeHtml(stageName(m.stage))}</td>
          <td>${escapeHtml(m.quantity)}</td>
          <td><span class="status-pill ${st.className}">${st.label}</span></td>
          <td>
            <div class="table-actions">
              <button class="table-btn" data-action="edit" data-id="${escapeHtml(m.id)}" title="تعديل">✏️</button>
              <button class="table-btn" data-action="advance" data-id="${escapeHtml(m.id)}" title="المرحلة التالية">⏭️</button>
              <button class="table-btn" data-action="done" data-id="${escapeHtml(m.id)}" title="اعتماد كمكتمل">✅</button>
              <button class="table-btn" data-action="archive" data-id="${escapeHtml(m.id)}" title="أرشفة">🗄️</button>
              <button class="table-btn danger" data-action="delete" data-id="${escapeHtml(m.id)}" title="حذف">🗑️</button>
            </div>
          </td>
        </tr>
      `;
    }).join("");

    // ربط الأزرار
    $$("button[data-action]", tbody).forEach(btn => {
      btn.addEventListener("click", () => {
        const action = btn.dataset.action;
        const id = btn.dataset.id;
        handleModelAction(action, id);
      });
    });
  }

  function handleModelAction(action, id) {
    const model = state.models.find(m => m.id === id);
    if (!model) return;

    if (action === "edit") {
      openModelForm(model);
      return;
    }

    if (action === "advance") {
      const idx = STAGES.findIndex(s => s.id === model.stage);
      if (idx >= 0 && idx < STAGES.length - 1) {
        model.stage = STAGES[idx + 1].id;
        model.updatedAt = new Date().toISOString();
        if (idx + 1 === STAGES.length - 1) model.status = "done";
        saveState();
        renderAll();
        logActivity(`نقل الموديل ${model.id} إلى مرحلة ${stageName(model.stage)}`);
        showToast(`تم نقل ${model.id} إلى ${stageName(model.stage)}`, "success");
      } else {
        showToast("الموديل في المرحلة النهائية بالفعل", "error");
      }
      return;
    }

    if (action === "done") {
      model.status = "done";
      model.updatedAt = new Date().toISOString();
      saveState();
      renderAll();
      logActivity(`اعتماد الموديل ${model.id} كمكتمل`);
      showToast(`تم اعتماد ${model.id} كمكتمل ✅`, "success");
      return;
    }

    if (action === "archive") {
      model.status = "archived";
      model.archivedAt = new Date().toISOString();
      model.updatedAt = new Date().toISOString();
      saveState();
      renderAll();
      logActivity(`أرشفة الموديل ${model.id}`);
      showToast(`تم أرشفة ${model.id}`, "success");
      return;
    }

    if (action === "delete") {
      if (!confirm(`هل تريد حذف الموديل ${model.id} نهائياً؟`)) return;
      state.models = state.models.filter(m => m.id !== id);
      saveState();
      renderAll();
      logActivity(`حذف الموديل ${id}`);
      showToast(`تم حذف ${id}`, "error");
    }
  }

  function openModelForm(model) {
    editingModelId = model ? model.id : null;

    const isEdit = !!model;
    const m = model || {
      id: generateModelId(),
      name: "",
      stage: STAGES.length ? STAGES[0].id : "cutting",
      quantity: 1,
      status: "active",
      notes: ""
    };

    const stageOptions = STAGES.map(s => `
      <option value="${s.id}" ${s.id === m.stage ? "selected" : ""}>${s.icon} ${s.name}</option>
    `).join("");

    const statusOptions = Object.keys(STATUSES).map(key => `
      <option value="${key}" ${key === m.status ? "selected" : ""}>${STATUSES[key].label}</option>
    `).join("");

    const html = `
      <form id="modelForm" class="form-grid">
        <div class="form-field">
          <label>كود الموديل</label>
          <input type="text" id="mId" required value="${escapeHtml(m.id)}" ${isEdit ? "readonly" : ""} />
        </div>

        <div class="form-field">
          <label>اسم الموديل</label>
          <input type="text" id="mName" required placeholder="مثال: فستان سواريه ملكي" value="${escapeHtml(m.name)}" />
        </div>

        <div class="form-field">
          <label>مرحلة الإنتاج</label>
          <select id="mStage">${stageOptions}</select>
        </div>

        <div class="form-field">
          <label>الكمية</label>
          <input type="number" id="mQty" min="1" required value="${escapeHtml(m.quantity)}" />
        </div>

        <div class="form-field">
          <label>الحالة</label>
          <select id="mStatus">${statusOptions}</select>
        </div>

        <div class="form-field">
          <label>ملاحظات</label>
          <textarea id="mNotes" placeholder="تفاصيل إضافية...">${escapeHtml(m.notes || "")}</textarea>
        </div>

        <div class="form-actions">
          <button type="submit" class="btn-luxury ripple-btn">
            <span class="btn-shine"></span> ${isEdit ? "حفظ التعديلات" : "إضافة الموديل"}
          </button>
          <button type="button" class="btn-ghost" id="cancelModelBtn">إلغاء</button>
        </div>
      </form>
    `;

    openModal(isEdit ? "تعديل الموديل" : "إضافة موديل جديد", html);

    $("#cancelModelBtn").addEventListener("click", closeModal);

    $("#modelForm").addEventListener("submit", e => {
      e.preventDefault();
      const idVal = $("#mId").value.trim();
      const nameVal = $("#mName").value.trim();
      const stageVal = $("#mStage").value;
      const qtyVal = parseInt($("#mQty").value, 10) || 1;
      const statusVal = $("#mStatus").value;
      const notesVal = $("#mNotes").value.trim();

      if (!idVal || !nameVal) {
        showToast("يرجى إكمال الكود والاسم", "error");
        return;
      }

      if (isEdit) {
        const existing = state.models.find(x => x.id === editingModelId);
        if (!existing) return;
        existing.name = nameVal;
        existing.stage = stageVal;
        existing.quantity = qtyVal;
        existing.status = statusVal;
        existing.notes = notesVal;
        existing.updatedAt = new Date().toISOString();
        if (statusVal === "archived" && !existing.archivedAt) {
          existing.archivedAt = new Date().toISOString();
        }
        if (statusVal !== "archived") existing.archivedAt = null;

        saveState();
        logActivity(`تعديل بيانات الموديل ${existing.id}`);
        showToast(`تم تحديث ${existing.id}`, "success");
      } else {
        if (state.models.some(x => x.id === idVal)) {
          showToast("هذا الكود مستخدم بالفعل", "error");
          return;
        }
        const newModel = {
          id: idVal,
          name: nameVal,
          stage: stageVal,
          quantity: qtyVal,
          status: statusVal,
          notes: notesVal,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          archivedAt: statusVal === "archived" ? new Date().toISOString() : null
        };
        state.models.unshift(newModel);
        saveState();
        logActivity(`إضافة الموديل ${newModel.id}`);
        showToast(`تمت إضافة ${newModel.id} بنجاح`, "success");
      }

      closeModal();
      renderAll();
    });
  }

  /* ================= مراحل الإنتاج ================= */
  function renderStages() {
    const grid = $("#stagesGrid");
    if (!grid) return;

    const totalModels = state.models.length || 1;

    grid.innerHTML = STAGES.map((s, idx) => {
      const inStage = state.models.filter(m => m.stage === s.id && m.status !== "archived");
      const count = inStage.length;
      const totalQty = inStage.reduce((sum, m) => sum + (parseInt(m.quantity, 10) || 0), 0);
      const percent = Math.min(100, Math.round((count / totalModels) * 100));

      return `
        <div class="stage-card glass-gold tilt-card reveal" data-stage="${s.id}">
          <span class="stage-num">0${idx + 1}</span>
          <h3>${s.icon} ${s.name}</h3>
          <p class="stage-meta">${count} موديل • إجمالي الكمية: ${totalQty}</p>
          <div class="progress-bar"><span style="width:${percent}%"></span></div>
          <small>${percent}% من الموديلات النشطة</small>
        </div>
      `;
    }).join("");

    $$(".stage-card", grid).forEach(card => {
      card.addEventListener("click", () => {
        const stageId = card.dataset.stage;
        switchView("models");
        const sf = $("#stageFilter");
        const stf = $("#statusFilter");
        if (sf) sf.value = stageId;
        if (stf) stf.value = "active";
        renderModelsTable();
      });
    });

    applyTilt();
  }

  /* ================= الأرشيف ================= */
  function renderArchive() {
    const container = $("#archiveContainer");
    const countEl = $("#archiveCount");
    if (!container) return;

    const archived = state.models.filter(m => m.status === "archived");
    if (countEl) countEl.textContent = archived.length + " عنصر";

    if (!archived.length) {
      container.innerHTML = `<div class="glass-dark panel"><p class="empty-state">لا توجد عناصر مؤرشفة حالياً.</p></div>`;
      return;
    }

    container.innerHTML = archived.map(m => `
      <div class="archive-card glass-gold">
        <div>
          <h4>${escapeHtml(m.id)} — ${escapeHtml(m.name)}</h4>
          <p>المرحلة: ${stageIcon(m.stage)} ${escapeHtml(stageName(m.stage))}</p>
          <p>الكمية: ${escapeHtml(m.quantity)}</p>
          <p>تاريخ الأرشفة: ${m.archivedAt ? new Date(m.archivedAt).toLocaleDateString("ar-EG") : "غير محدد"}</p>
        </div>
        <div class="archive-actions">
          <button class="table-btn" data-restore="${escapeHtml(m.id)}">↩️ استعادة</button>
          <button class="table-btn danger" data-purge="${escapeHtml(m.id)}">🗑️ حذف نهائي</button>
        </div>
      </div>
    `).join("");

    $$("[data-restore]", container).forEach(btn => {
      btn.addEventListener("click", () => {
        const model = state.models.find(m => m.id === btn.dataset.restore);
        if (!model) return;
        model.status = "active";
        model.archivedAt = null;
        model.updatedAt = new Date().toISOString();
        saveState();
        renderAll();
        logActivity(`استعادة الموديل ${model.id} من الأرشيف`);
        showToast(`تمت استعادة ${model.id}`, "success");
      });
    });

    $$("[data-purge]", container).forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.purge;
        if (!confirm(`حذف ${id} نهائياً؟ لا يمكن التراجع.`)) return;
        state.models = state.models.filter(m => m.id !== id);
        saveState();
        renderAll();
        logActivity(`حذف ${id} نهائياً من الأرشيف`);
        showToast(`تم الحذف النهائي`, "error");
      });
    });
  }

  /* ================= الطباعة ================= */
  function generatePrintStatement() {
    const filterVal = ($("#printFilter") && $("#printFilter").value) || "all";
    const dateEl = $("#printDate");
    const summaryEl = $("#printSummary");
    const contentEl = $("#printContent");

    if (dateEl) {
      dateEl.textContent = "تاريخ الكشف: " + new Date().toLocaleDateString("ar-EG") +
        " — الوقت: " + new Date().toLocaleTimeString("ar-EG", { hour12: true });
    }

    const rows = state.models.filter(m => {
      if (filterVal === "all") return true;
      return m.status === filterVal;
    });

    const totalQty = rows.reduce((s, m) => s + (parseInt(m.quantity, 10) || 0), 0);

    if (summaryEl) {
      summaryEl.innerHTML = `
        <div class="summary-box">عدد الموديلات: ${rows.length}</div>
        <div class="summary-box">إجمالي الكميات: ${totalQty}</div>
        <div class="summary-box">التاريخ: ${new Date().toLocaleDateString("ar-EG")}</div>
      `;
    }

    if (contentEl) {
      if (!rows.length) {
        contentEl.innerHTML = `<p style="text-align:center;color:#666;padding:20px;">لا توجد بيانات ضمن الفلتر المحدد.</p>`;
      } else {
        contentEl.innerHTML = `
          <table class="print-table">
            <thead>
              <tr>
                <th>#</th>
                <th>الكود</th>
                <th>اسم الموديل</th>
                <th>المرحلة</th>
                <th>الكمية</th>
                <th>الحالة</th>
                <th>ملاحظات</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((m, i) => `
                <tr>
                  <td>${i + 1}</td>
                  <td>${escapeHtml(m.id)}</td>
                  <td>${escapeHtml(m.name)}</td>
                  <td>${escapeHtml(stageName(m.stage))}</td>
                  <td>${escapeHtml(m.quantity)}</td>
                  <td>${(STATUSES[m.status] && STATUSES[m.status].label) || m.status}</td>
                  <td>${escapeHtml(m.notes || "-")}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        `;
      }
    }
  }

  function initPrint() {
    const genBtn = $("#generatePrintBtn");
    const printBtn = $("#doPrintBtn");
    const filter = $("#printFilter");

    if (genBtn) genBtn.addEventListener("click", generatePrintStatement);
    if (printBtn) {
      printBtn.addEventListener("click", () => {
        generatePrintStatement();
        setTimeout(() => window.print(), 250);
      });
    }
    if (filter) filter.addEventListener("change", generatePrintStatement);
  }

  /* ================= النسخ الاحتياطي JSON ================= */
  function initBackup() {
    const exportBtn = $("#exportDataBtn");
    const importInput = $("#importDataInput");

    if (exportBtn) {
      exportBtn.addEventListener("click", () => {
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `missegypt-backup-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast("تم تصدير النسخة الاحتياطية", "success");
      });
    }

    if (importInput) {
      importInput.addEventListener("change", e => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(reader.result);
            if (!parsed || !Array.isArray(parsed.models)) {
              showToast("ملف غير صالح", "error");
              return;
            }
            state.models = parsed.models;
            state.activity = Array.isArray(parsed.activity) ? parsed.activity : [];
            saveState();
            renderAll();
            logActivity("استيراد نسخة احتياطية");
            showToast("تم الاستيراد بنجاح", "success");
          } catch (err) {
            showToast("خطأ في قراءة الملف", "error");
          }
        };
        reader.readAsText(file);
        importInput.value = "";
      });
    }
  }

  /* ================= واجهة renderAll ================= */
  function renderAll() {
    renderDashboard();
    renderModelsTable();
    renderStages();
    renderArchive();
    generatePrintStatement();
    applyRevealObserver();
  }

  /* ================= تأثيرات الفخامة المدمجة ================= */
  function initParticles() {
    const canvas = $("#goldParticles");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let particles = [];
    let W, H;

    function resize() {
      const dpr = window.devicePixelRatio || 1;
      W = canvas.width = window.innerWidth * dpr;
      H = canvas.height = window.innerHeight * dpr;
      canvas.style.width = window.innerWidth + "px";
      canvas.style.height = window.innerHeight + "px";
    }

    function createParticles() {
      const count = Math.min(55, Math.floor(window.innerWidth / 24));
      const dpr = window.devicePixelRatio || 1;
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        r: (Math.random() * 1.6 + 0.4) * dpr,
        vx: (Math.random() - 0.5) * 0.3 * dpr,
        vy: (Math.random() - 0.5) * 0.3 * dpr,
        alpha: Math.random() * 0.55 + 0.15,
        gold: Math.random() > 0.35
      }));
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = W;
        if (p.x > W) p.x = 0;
        if (p.y < 0) p.y = H;
        if (p.y > H) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.gold
          ? `rgba(246, 211, 101, ${p.alpha})`
          : `rgba(255, 255, 255, ${p.alpha * 0.45})`;
        ctx.shadowBlur = 10;
        ctx.shadowColor = p.gold ? "rgba(212,175,55,0.8)" : "transparent";
        ctx.fill();
      });
      requestAnimationFrame(draw);
    }

    resize();
    createParticles();
    draw();
    window.addEventListener("resize", () => {
      resize();
      createParticles();
    });
  }

  let tiltBound = false;
  function applyTilt() {
    const isCoarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    if (isCoarse) return; // لا نطبق التمايل باللمس لتجنب التمرير المزعج

    $$(".tilt-card").forEach(card => {
      if (card.dataset.tiltBound === "1") return;
      card.dataset.tiltBound = "1";
      card.addEventListener("mousemove", e => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(900px) rotateY(${x * 7}deg) rotateX(${-y * 7}deg) translateY(-4px)`;
      });
      card.addEventListener("mouseleave", () => {
        card.style.transform = "";
      });
    });
    tiltBound = true;
  }

  function initRipple() {
    document.addEventListener("click", e => {
      const btn = e.target.closest(".ripple-btn, .nav-item, .table-btn, .mini-btn");
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const ripple = document.createElement("span");
      ripple.className = "ripple";
      const size = Math.max(rect.width, rect.height);
      ripple.style.width = ripple.style.height = size + "px";
      ripple.style.left = (e.clientX - rect.left - size / 2) + "px";
      ripple.style.top = (e.clientY - rect.top - size / 2) + "px";
      if (getComputedStyle(btn).position === "static") btn.style.position = "relative";
      btn.appendChild(ripple);
      setTimeout(() => ripple.remove(), 650);
    });
  }

  let revealObserver = null;
  function applyRevealObserver() {
    if (!("IntersectionObserver" in window)) {
      $$(".reveal").forEach(el => el.classList.add("visible"));
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) entry.target.classList.add("visible");
        });
      }, { threshold: 0.1 });
    }
    $$(".reveal").forEach(el => {
      if (!el.classList.contains("visible")) revealObserver.observe(el);
    });
  }

  function initClock() {
    const clockEl = $("#liveClock");
    if (!clockEl) return;
    function update() {
      const now = new Date();
      clockEl.textContent = now.toLocaleTimeString("ar-EG", { hour12: true });
    }
    update();
    setInterval(update, 1000);
  }

  /* ================= PWA ================= */
  let deferredPrompt = null;
  function initPWA() {
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("service-worker.js")
          .then(() => console.log("SW registered"))
          .catch(err => console.warn("SW error:", err));
      });
    }

    const installBtn = $("#installPwaBtn");
    window.addEventListener("beforeinstallprompt", e => {
      e.preventDefault();
      deferredPrompt = e;
      if (installBtn) installBtn.classList.remove("hidden");
    });

    if (installBtn) {
      installBtn.addEventListener("click", async () => {
        if (!deferredPrompt) {
          showToast("التطبيق مثبت أو غير مدعوم للتثبيت حالياً", "error");
          return;
        }
        deferredPrompt.prompt();
        await deferredPrompt.userChoice;
        deferredPrompt = null;
        installBtn.classList.add("hidden");
      });
    }
  }

  /* ================= التشغيل الأولي ================= */
  document.addEventListener("DOMContentLoaded", () => {
    loadState();
    initParticles();
    initRipple();
    initClock();
    initAuth();
    initNavigation();
    initModelFilters();
    initPrint();
    initBackup();
    initPWA();

    const modalClose = $("#modalClose");
    if (modalClose) modalClose.addEventListener("click", closeModal);
    const modalOverlay = $("#luxuryModal");
    if (modalOverlay) {
      modalOverlay.addEventListener("click", e => {
        if (e.target === modalOverlay) closeModal();
      });
    }

    applyTilt();
    applyRevealObserver();
    renderAll();
  });

  // إتاحة دوال للتحكم من الخارج إن احتجت
  window.MissEgypt = {
    showToast,
    getState: () => state,
    saveState,
    renderAll
  };
})();