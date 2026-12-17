// לוגיקת אתר ההכנה למבחן אמצע באלגברה ליניארית
(function () {
  const TAX = window.ALGEBRA_TAXONOMY;
  const ALL_QUESTIONS = window.ALGEBRA_QUESTIONS || [];
  const GEN = window.ALGEBRA_GENERATOR;

  const STORAGE_KEY = "algebra_midterm_state_v1";
  const SYNC_CODE_KEY = "algebra_midterm_sync_code_v1";
  const DEFAULT_SYNC_CODE = "tomer-algebra";
  const SUPABASE_URL = "https://wdjwcavtqaobttbfdbrj.supabase.co";
  const SUPABASE_KEY = "sb_publishable_QdxbFokvcyYbAQxbTk-4VA_WO6zwCtt";

  let syncCode = loadSyncCode();
  let syncTimer = null;
  let state = loadState();
  let filteredQuestions = [];
  let currentModalIndex = -1;

  function loadSyncCode() {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromUrl = (params.get("sync") || "").trim();
      if (fromUrl.length >= 3 && fromUrl.length <= 64) {
        localStorage.setItem(SYNC_CODE_KEY, fromUrl);
        return fromUrl;
      }
      const saved = (localStorage.getItem(SYNC_CODE_KEY) || "").trim();
      return saved.length >= 3 ? saved : DEFAULT_SYNC_CODE;
    } catch {
      return DEFAULT_SYNC_CODE;
    }
  }

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return {
        solved: saved.solved || {},
        review: saved.review || {},
        theme: saved.theme || "light",
        updatedAt: saved.updatedAt || null
      };
    } catch {
      return { solved: {}, review: {}, theme: "light", updatedAt: null };
    }
  }

  function saveState(skipCloud) {
    state.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
    if (!skipCloud) scheduleCloudPush();
  }

  function setSyncLabel(text, title) {
    if (!els.syncBtn) return;
    els.syncBtn.textContent = text;
    if (title) els.syncBtn.title = title;
  }

  function hasLocalMarks() {
    return Object.values(state.solved).some(Boolean) || Object.values(state.review).some(Boolean);
  }

  function scheduleCloudPush() {
    setSyncLabel("☁️ מסנכרן...", `קוד סנכרון: ${syncCode}`);
    clearTimeout(syncTimer);
    syncTimer = setTimeout(pushToCloud, 350);
  }

  async function pushToCloud() {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/study_progress?on_conflict=sync_code`, {
        method: "POST",
        headers: {
          "apikey": SUPABASE_KEY,
          "Content-Type": "application/json",
          "Prefer": "resolution=merge-duplicates,return=representation"
        },
        body: JSON.stringify({
          sync_code: syncCode,
          solved: state.solved,
          review: state.review,
          theme: state.theme,
          updated_at: state.updatedAt || new Date().toISOString()
        })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const rows = await res.json();
      if (rows && rows[0] && rows[0].updated_at) {
        state.updatedAt = rows[0].updated_at;
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
      }
      setSyncLabel("☁️ מסונכרן ✓", `מסונכרן לענן (קוד: ${syncCode}) — לחץ לשינוי קוד`);
    } catch {
      setSyncLabel("⚠️ סנכרון נכשל", "שגיאה בסנכרון לענן — ההתקדמות שמורה מקומית");
    }
  }

  async function syncFromCloud() {
    setSyncLabel("☁️ טוען...", `קוד סנכרון: ${syncCode}`);
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/study_progress?sync_code=eq.${encodeURIComponent(syncCode)}&select=solved,review,theme,updated_at`,
        { headers: { "apikey": SUPABASE_KEY } }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const rows = await res.json();
      if (rows && rows.length > 0) {
        const remote = rows[0];
        const remoteTime = remote.updated_at ? Date.parse(remote.updated_at) : 0;
        const localTime = state.updatedAt ? Date.parse(state.updatedAt) : 0;
        if (!hasLocalMarks() || remoteTime >= localTime) {
          state.solved = remote.solved || {};
          state.review = remote.review || {};
          state.theme = remote.theme || state.theme || "light";
          state.updatedAt = remote.updated_at || new Date().toISOString();
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
          applyTheme();
          updateStats();
          renderTable();
          if (currentModalIndex >= 0 && !els.modal.classList.contains("hidden")) {
            updateModalStatusButtons();
          }
        } else {
          await pushToCloud();
        }
      } else if (hasLocalMarks()) {
        await pushToCloud();
      }
      setSyncLabel("☁️ מסונכרן ✓", `מסונכרן לענן (קוד: ${syncCode}) — לחץ לשינוי קוד`);
    } catch {
      setSyncLabel("⚠️ אופליין", "לא ניתן להתחבר לענן כרגע — עובד מקומית");
    }
  }

  // DOM refs
  const els = {
    toggleMidtermOnly: document.getElementById("toggleMidtermOnly"),
    toggleBlindMode: document.getElementById("toggleBlindMode"),
    blindModePill: document.getElementById("blindModePill"),
    themeToggleBtn: document.getElementById("themeToggleBtn"),
    syncBtn: document.getElementById("syncBtn"),
    statTotal: document.getElementById("statTotal"),
    statSolved: document.getElementById("statSolved"),
    statReview: document.getElementById("statReview"),
    progressBarFill: document.getElementById("progressBarFill"),
    randomPracticeBtn: document.getElementById("randomPracticeBtn"),
    searchInput: document.getElementById("searchInput"),
    typeFilter: document.getElementById("typeFilter"),
    subtypeFilter: document.getElementById("subtypeFilter"),
    trickFilter: document.getElementById("trickFilter"),
    sourceFilter: document.getElementById("sourceFilter"),
    statusFilter: document.getElementById("statusFilter"),
    filteredCountText: document.getElementById("filteredCountText"),
    resetFiltersBtn: document.getElementById("resetFiltersBtn"),
    tableBody: document.getElementById("questionsTableBody"),
    tricksMapContainer: document.getElementById("tricksMapContainer"),
    genTricksChecklist: document.getElementById("genTricksChecklist"),
    genClearTricksBtn: document.getElementById("genClearTricksBtn"),
    genRandomTricksBtn: document.getElementById("genRandomTricksBtn"),
    genWithoutAnsBtn: document.getElementById("genWithoutAnsBtn"),
    genWithAnsBtn: document.getElementById("genWithAnsBtn"),
    genMiniExamBtn: document.getElementById("genMiniExamBtn"),
    copyAiPromptBtn: document.getElementById("copyAiPromptBtn"),
    generatedOutput: document.getElementById("generatedOutput"),
    modal: document.getElementById("questionModal"),
    closeModalBtn: document.getElementById("closeModalBtn"),
    modalMeta: document.getElementById("modalMeta"),
    modalTitle: document.getElementById("modalTitle"),
    modalTricksRow: document.getElementById("modalTricksRow"),
    modalQuestion: document.getElementById("modalQuestion"),
    modalHintToggle: document.getElementById("modalHintToggle"),
    modalSolutionToggle: document.getElementById("modalSolutionToggle"),
    modalHintBox: document.getElementById("modalHintBox"),
    modalSolutionBox: document.getElementById("modalSolutionBox"),
    modalSolveBtn: document.getElementById("modalSolveBtn"),
    modalReviewBtn: document.getElementById("modalReviewBtn"),
    modalPrevBtn: document.getElementById("modalPrevBtn"),
    modalNextBtn: document.getElementById("modalNextBtn"),
    toast: document.getElementById("toast")
  };

  function getTypeObj(typeId) {
    return TAX.types.find(t => t.id === typeId) || TAX.types[0];
  }
  function getSubtypeName(typeId, subtypeId) {
    const t = getTypeObj(typeId);
    const s = t.subtypes.find(x => x.id === subtypeId);
    return s ? s.name : "";
  }
  function getTrickObj(trickId) {
    return TAX.tricks[trickId] || { name: trickId };
  }

  function formatRichText(str) {
    if (!str) return "";
    // המרה בטוחה של **מודגש** בלי לפגוע בנוסחאות LaTeX
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  }

  function renderMath(rootEl) {
    if (typeof window.renderMathInElement === "function") {
      try {
        window.renderMathInElement(rootEl, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "$", right: "$", display: false }
          ],
          throwOnError: false
        });
      } catch (e) {
        console.warn("KaTeX render warning:", e);
      }
    }
  }

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => els.toast.classList.remove("show"), 2500);
  }

  // Theme
  function applyTheme() {
    document.documentElement.setAttribute("data-theme", state.theme);
    els.themeToggleBtn.textContent = state.theme === "dark" ? "☀️ מצב בהיר" : "🌙 מצב כהה";
  }

  // Active dataset respecting "Midterm Only" toggle
  function getActivePool() {
    if (!els.toggleMidtermOnly.checked) return ALL_QUESTIONS;
    return ALL_QUESTIONS.filter(q => {
      const t = getTypeObj(q.type);
      return t.isMidtermCore;
    });
  }

  // Populate Filter Dropdowns
  function populateFilters() {
    const prevType = els.typeFilter.value;
    const midtermOnly = els.toggleMidtermOnly.checked;

    els.typeFilter.innerHTML = `<option value="">כל הסוגים</option>`;
    TAX.types.forEach(t => {
      if (midtermOnly && !t.isMidtermCore) return;
      const opt = document.createElement("option");
      opt.value = t.id;
      opt.textContent = t.name;
      els.typeFilter.appendChild(opt);
    });
    if ([...els.typeFilter.options].some(o => o.value === prevType)) {
      els.typeFilter.value = prevType;
    }

    populateSubtypes();
    populateTricksDropdown();
  }

  function populateSubtypes() {
    const selectedType = els.typeFilter.value;
    const prevSub = els.subtypeFilter.value;
    const midtermOnly = els.toggleMidtermOnly.checked;

    els.subtypeFilter.innerHTML = `<option value="">כל תתי-הסוגים</option>`;
    TAX.types.forEach(t => {
      if (midtermOnly && !t.isMidtermCore) return;
      if (selectedType && t.id !== selectedType) return;
      t.subtypes.forEach(s => {
        const opt = document.createElement("option");
        opt.value = s.id;
        const label = s.plainName || s.name;
        opt.textContent = selectedType ? label : `${t.shortName} — ${label}`;
        els.subtypeFilter.appendChild(opt);
      });
    });
    if ([...els.subtypeFilter.options].some(o => o.value === prevSub)) {
      els.subtypeFilter.value = prevSub;
    }
  }

  function populateTricksDropdown() {
    const prevTrick = els.trickFilter.value;
    const midtermOnly = els.toggleMidtermOnly.checked;

    els.trickFilter.innerHTML = `<option value="">כל הטריקים</option>`;
    Object.entries(TAX.tricks).forEach(([id, tr]) => {
      const t = getTypeObj(tr.type);
      if (midtermOnly && !t.isMidtermCore) return;
      const opt = document.createElement("option");
      opt.value = id;
      opt.textContent = tr.plainName || tr.name;
      els.trickFilter.appendChild(opt);
    });
    if ([...els.trickFilter.options].some(o => o.value === prevTrick)) {
      els.trickFilter.value = prevTrick;
    }
  }

  // Progress Stats
  function updateStats() {
    const pool = getActivePool();
    const total = pool.length;
    const solved = pool.filter(q => state.solved[q.id]).length;
    const review = pool.filter(q => state.review[q.id]).length;
    els.statTotal.textContent = total;
    els.statSolved.textContent = solved;
    els.statReview.textContent = review;
    const pct = total ? Math.round((solved / total) * 100) : 0;
    els.progressBarFill.style.width = `${pct}%`;
  }

  // Render Table
  function renderTable() {
    const pool = getActivePool();
    const search = els.searchInput.value.trim().toLowerCase();
    const typeVal = els.typeFilter.value;
    const subVal = els.subtypeFilter.value;
    const trickVal = els.trickFilter.value;
    const srcVal = els.sourceFilter.value;
    const statVal = els.statusFilter.value;
    const blindMode = els.toggleBlindMode.checked;

    filteredQuestions = pool.filter(q => {
      if (typeVal && q.type !== typeVal) return false;
      if (subVal && q.subtype !== subVal) return false;
      if (trickVal && !q.tricks.includes(trickVal)) return false;
      if (srcVal && q.sourceGroup !== srcVal) return false;
      if (statVal === "solved" && !state.solved[q.id]) return false;
      if (statVal === "unsolved" && state.solved[q.id]) return false;
      if (statVal === "review" && !state.review[q.id]) return false;
      if (search) {
        const trickNames = q.tricks.map(id => getTrickObj(id).name).join(" ");
        const hay = `${q.source} ${q.summary} ${q.question} ${trickNames}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    els.filteredCountText.textContent = `מציג ${filteredQuestions.length} מתוך ${pool.length} שאלות`;

    if (filteredQuestions.length === 0) {
      els.tableBody.innerHTML = `<tr><td colspan="6" class="empty-state">לא נמצאו שאלות התואמות לסינון הנוכחי.</td></tr>`;
      return;
    }

    els.tableBody.innerHTML = filteredQuestions.map((q, idx) => {
      const t = getTypeObj(q.type);
      const subName = getSubtypeName(q.type, q.subtype);
      const isSolved = !!state.solved[q.id];
      const isReview = !!state.review[q.id];

      const tricksHtml = blindMode
        ? `<span class="blind-mask">🙈 מוסתר (בחינה עיוורת)</span>`
        : `<div class="tricks-list">${q.tricks.map(tid => {
            const tr = getTrickObj(tid);
            return `<button type="button" class="trick-chip" data-filter-trick="${tid}" title="סנן לפי טריק זה">${tr.name}</button>`;
          }).join("")}</div>`;

      return `
        <tr class="${isSolved ? "row-solved" : ""}">
          <td>
            <div class="status-btns">
              <button type="button" class="icon-btn ${isSolved ? "is-solved" : ""}" data-toggle-solve="${q.id}" title="סמן כנפתר">✓</button>
              <button type="button" class="icon-btn ${isReview ? "is-review" : ""}" data-toggle-review="${q.id}" title="סמן לחזרה">★</button>
            </div>
          </td>
          <td class="source-cell">${q.source}</td>
          <td>
            <span class="type-badge" style="color:${t.color}; background:${t.bg};">${t.shortName}</span>
            <span class="subtype-label">${subName}</span>
          </td>
          <td>${formatRichText(q.summary)}</td>
          <td>${tricksHtml}</td>
          <td>
            <div class="action-cell">
              <button type="button" class="btn btn-primary" data-open-idx="${idx}" data-with-ans="0">פתח בלי תשובה</button>
              <button type="button" class="btn btn-outline" data-open-idx="${idx}" data-with-ans="1">פתח עם תשובה</button>
            </div>
          </td>
        </tr>
      `;
    }).join("");

    renderMath(els.tableBody);
  }

  // Render Tricks Cheat Sheet Map
  function renderTricksMap() {
    const pool = getActivePool();
    const midtermOnly = els.toggleMidtermOnly.checked;

    els.tricksMapContainer.innerHTML = TAX.types
      .filter(t => !midtermOnly || t.isMidtermCore)
      .map(t => {
        const subBlocks = t.subtypes.map(sub => {
          const subTricks = Object.entries(TAX.tricks).filter(([, tr]) => tr.type === t.id && tr.subtype === sub.id);
          if (subTricks.length === 0) return "";
          const cards = subTricks.map(([tid, tr]) => {
            const count = pool.filter(q => q.tricks.includes(tid)).length;
            return `
              <div class="trick-card">
                <div class="trick-card-head">
                  <h4>${tr.name}</h4>
                  <span class="count-pill">${count} שאלות</span>
                </div>
                <div class="trick-detail"><strong>מתי מזהים?</strong> ${formatRichText(tr.when)}</div>
                <div class="trick-detail"><strong>איך הטריק עובד?</strong> ${formatRichText(tr.how)}</div>
                <div class="trick-pitfall">⚠️ <strong>מלכודת נפוצה:</strong> ${formatRichText(tr.pitfall)}</div>
                <div class="trick-card-actions">
                  <button type="button" class="btn btn-soft" data-jump-trick="${tid}">📋 הצג ${count} שאלות</button>
                  <button type="button" class="btn btn-outline" data-gen-trick="${tid}">⚡ צור שאלה חדשה</button>
                </div>
              </div>
            `;
          }).join("");
          return `
            <div class="subtype-block">
              <h3>תת-סוג: ${sub.name}</h3>
              <div class="tricks-grid">${cards}</div>
            </div>
          `;
        }).join("");

        return `
          <div class="type-section">
            <div class="type-section-header" style="background:${t.bg};">
              <h2 style="color:${t.color};">${t.name}</h2>
              <span class="count-pill">${pool.filter(q => q.type === t.id).length} שאלות בסוג זה</span>
            </div>
            ${subBlocks}
          </div>
        `;
      }).join("");

    renderMath(els.tricksMapContainer);
  }

  // Render Generator Trick Checklist
  function renderGeneratorChecklist() {
    els.genTricksChecklist.innerHTML = TAX.types
      .filter(t => t.isMidtermCore)
      .map(t => {
        const items = Object.entries(TAX.tricks)
          .filter(([, tr]) => tr.type === t.id)
          .map(([tid, tr]) => `
            <label class="gen-trick-check">
              <input type="checkbox" name="genTrick" value="${tid}" />
              <span>${tr.name}</span>
            </label>
          `).join("");
        return `
          <div class="gen-trick-group">
            <div class="gen-trick-group-title" style="color:${t.color};">${t.shortName}</div>
            ${items}
          </div>
        `;
      }).join("");
    renderMath(els.genTricksChecklist);
  }

  function getSelectedGenTricks() {
    return [...document.querySelectorAll('input[name="genTrick"]:checked')].map(el => el.value);
  }

  function renderGeneratedCards(questions, showAnswerInitially) {
    const blindMode = els.toggleBlindMode.checked;
    els.generatedOutput.innerHTML = questions.map((q, idx) => {
      const t = getTypeObj(q.type);
      const tricksHtml = blindMode && !showAnswerInitially
        ? `<span class="blind-mask">🙈 טריקים מוסתרים (בחינה עיוורת)</span>`
        : `<div class="tricks-list">${q.tricks.map(tid => `<span class="trick-chip">${getTrickObj(tid).name}</span>`).join("")}</div>`;

      return `
        <div class="gen-card" data-gen-card="${idx}">
          <div class="gen-card-header">
            <div>
              <span class="type-badge" style="color:${t.color}; background:${t.bg};">${t.shortName}</span>
              <strong style="margin-right:8px;">${formatRichText(q.title || q.source)}</strong>
            </div>
            <span style="font-size:0.8rem; color:var(--text-muted);">${q.source}</span>
          </div>
          <div style="margin-bottom:12px;">${tricksHtml}</div>
          <div class="gen-question-body">${formatRichText(q.question)}</div>
          <div style="display:flex; flex-wrap:wrap; gap:8px;">
            <button type="button" class="btn btn-warn" data-gen-hint="${idx}">💡 הצג רמז (הטריק)</button>
            <button type="button" class="btn btn-primary" data-gen-sol="${idx}">${showAnswerInitially ? "🙈 הסתר פתרון מלא" : "✅ הצג פתרון מלא"}</button>
          </div>
          <div class="reveal-box hint-box hidden" id="genHint-${idx}">
            <strong>💡 רמז (טריק: ${q.tricks.map(tid => getTrickObj(tid).name).join(" + ")}):</strong>\n${formatRichText(q.hint)}
          </div>
          <div class="reveal-box solution-box ${showAnswerInitially ? "" : "hidden"}" id="genSol-${idx}">
            <strong>✅ פתרון מלא:</strong>\n${formatRichText(q.solution)}
          </div>
        </div>
      `;
    }).join("");

    renderMath(els.generatedOutput);
  }

  // Modal Logic
  function openModal(idx, withAnswer) {
    if (idx < 0 || idx >= filteredQuestions.length) return;
    currentModalIndex = idx;
    const q = filteredQuestions[idx];
    const t = getTypeObj(q.type);
    const subName = getSubtypeName(q.type, q.subtype);
    const blindMode = els.toggleBlindMode.checked;

    els.modalMeta.innerHTML = `
      <span class="type-badge" style="color:${t.color}; background:${t.bg}; margin:0;">${t.shortName}</span>
      <span style="font-size:0.84rem; color:var(--text-muted);">${subName}</span>
      <span style="font-size:0.84rem; font-weight:700;">• ${q.source}</span>
    `;
    els.modalTitle.innerHTML = formatRichText(q.summary);

    const tricksMarkup = q.tricks.map(tid => `<span class="trick-chip">${getTrickObj(tid).name}</span>`).join("");
    if (blindMode && !withAnswer) {
      els.modalTricksRow.innerHTML = `<span class="blind-mask">🙈 הטריקים מוסתרים במצב בחינה עיוורת — לחץ על "הצג רמז" כדי לחשוף</span>`;
    } else {
      els.modalTricksRow.innerHTML = `<div class="tricks-list">${tricksMarkup}</div>`;
    }

    els.modalQuestion.innerHTML = formatRichText(q.question);
    els.modalHintBox.innerHTML = `<strong>💡 רמז (טריקים: ${q.tricks.map(tid => getTrickObj(tid).name).join(" + ")}):</strong>\n${formatRichText(q.hint)}`;
    els.modalSolutionBox.innerHTML = `<strong>✅ פתרון מלא:</strong>\n${formatRichText(q.solution)}`;

    els.modalHintBox.classList.add("hidden");
    els.modalHintToggle.textContent = "💡 הצג רמז (הטריק)";

    if (withAnswer) {
      els.modalSolutionBox.classList.remove("hidden");
      els.modalSolutionToggle.textContent = "🙈 הסתר פתרון מלא";
    } else {
      els.modalSolutionBox.classList.add("hidden");
      els.modalSolutionToggle.textContent = "✅ הצג פתרון מלא";
    }

    updateModalStatusButtons();
    els.modalPrevBtn.disabled = idx === 0;
    els.modalNextBtn.disabled = idx === filteredQuestions.length - 1;
    els.modal.classList.remove("hidden");

    renderMath(els.modal);
  }

  function updateModalStatusButtons() {
    if (currentModalIndex < 0) return;
    const q = filteredQuestions[currentModalIndex];
    const isSolved = !!state.solved[q.id];
    const isReview = !!state.review[q.id];
    els.modalSolveBtn.className = `btn ${isSolved ? "btn-success" : "btn-outline"}`;
    els.modalSolveBtn.textContent = isSolved ? "✓ נפתר!" : "✓ סמן כנפתר";
    els.modalReviewBtn.className = `btn ${isReview ? "btn-warn" : "btn-outline"}`;
    els.modalReviewBtn.textContent = isReview ? "★ מסומן לחזרה" : "★ סמן לחזרה";
  }

  function closeModal() {
    els.modal.classList.add("hidden");
  }

  function switchTab(tabId) {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === tabId));
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.toggle("active", p.id === tabId));
  }

  // Event Listeners
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  els.themeToggleBtn.addEventListener("click", () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    saveState();
    applyTheme();
  });

  els.toggleMidtermOnly.addEventListener("change", () => {
    populateFilters();
    updateStats();
    renderTable();
    renderTricksMap();
  });

  els.toggleBlindMode.addEventListener("change", () => {
    els.blindModePill.classList.toggle("active-warn", els.toggleBlindMode.checked);
    renderTable();
    showToast(els.toggleBlindMode.checked ? "מצב בחינה עיוורת פעיל — הטריקים מוסתרים!" : "מצב רגיל — הטריקים גלויים");
  });

  els.typeFilter.addEventListener("change", () => {
    populateSubtypes();
    renderTable();
  });
  [els.subtypeFilter, els.trickFilter, els.sourceFilter, els.statusFilter].forEach(el => {
    el.addEventListener("change", renderTable);
  });
  els.searchInput.addEventListener("input", renderTable);

  els.resetFiltersBtn.addEventListener("click", () => {
    els.searchInput.value = "";
    els.typeFilter.value = "";
    populateSubtypes();
    els.subtypeFilter.value = "";
    els.trickFilter.value = "";
    els.sourceFilter.value = "";
    els.statusFilter.value = "";
    renderTable();
  });

  els.randomPracticeBtn.addEventListener("click", () => {
    if (filteredQuestions.length === 0) {
      showToast("אין שאלות בסינון הנוכחי");
      return;
    }
    const unsolvedIndices = filteredQuestions
      .map((q, i) => (!state.solved[q.id] ? i : -1))
      .filter(i => i !== -1);
    const pool = unsolvedIndices.length ? unsolvedIndices : filteredQuestions.map((_, i) => i);
    const pickIdx = pool[Math.floor(Math.random() * pool.length)];
    openModal(pickIdx, false);
  });

  // Table delegated clicks
  els.tableBody.addEventListener("click", e => {
    const openBtn = e.target.closest("[data-open-idx]");
    if (openBtn) {
      openModal(Number(openBtn.dataset.openIdx), openBtn.dataset.withAns === "1");
      return;
    }
    const trickBtn = e.target.closest("[data-filter-trick]");
    if (trickBtn) {
      els.trickFilter.value = trickBtn.dataset.filterTrick;
      renderTable();
      showToast(`מסונן לפי טריק: ${getTrickObj(trickBtn.dataset.filterTrick).plainName || getTrickObj(trickBtn.dataset.filterTrick).name}`);
      return;
    }
    const solveBtn = e.target.closest("[data-toggle-solve]");
    if (solveBtn) {
      const id = solveBtn.dataset.toggleSolve;
      state.solved[id] = !state.solved[id];
      saveState();
      updateStats();
      renderTable();
      return;
    }
    const revBtn = e.target.closest("[data-toggle-review]");
    if (revBtn) {
      const id = revBtn.dataset.toggleReview;
      state.review[id] = !state.review[id];
      saveState();
      updateStats();
      renderTable();
    }
  });

  // Tricks Map delegated clicks
  els.tricksMapContainer.addEventListener("click", e => {
    const jumpBtn = e.target.closest("[data-jump-trick]");
    if (jumpBtn) {
      els.searchInput.value = "";
      els.typeFilter.value = "";
      populateSubtypes();
      els.subtypeFilter.value = "";
      els.sourceFilter.value = "";
      els.statusFilter.value = "";
      els.trickFilter.value = jumpBtn.dataset.jumpTrick;
      renderTable();
      switchTab("tableTab");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const genBtn = e.target.closest("[data-gen-trick]");
    if (genBtn) {
      const tid = genBtn.dataset.genTrick;
      document.querySelectorAll('input[name="genTrick"]').forEach(cb => {
        cb.checked = cb.value === tid;
      });
      switchTab("generatorTab");
      renderGeneratedCards([GEN.generateByTricks([tid])], false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });

  // Generator controls
  els.genClearTricksBtn.addEventListener("click", () => {
    document.querySelectorAll('input[name="genTrick"]').forEach(cb => cb.checked = false);
  });
  els.genRandomTricksBtn.addEventListener("click", () => {
    const cbs = [...document.querySelectorAll('input[name="genTrick"]')];
    cbs.forEach(cb => cb.checked = false);
    for (let i = 0; i < 3 && cbs.length; i++) {
      const r = Math.floor(Math.random() * cbs.length);
      cbs.splice(r, 1)[0].checked = true;
    }
  });
  els.genWithoutAnsBtn.addEventListener("click", () => {
    renderGeneratedCards([GEN.generateByTricks(getSelectedGenTricks())], false);
  });
  els.genWithAnsBtn.addEventListener("click", () => {
    renderGeneratedCards([GEN.generateByTricks(getSelectedGenTricks())], true);
  });
  els.genMiniExamBtn.addEventListener("click", () => {
    renderGeneratedCards(GEN.generateComboExam(getSelectedGenTricks(), 3), false);
  });
  els.copyAiPromptBtn.addEventListener("click", async () => {
    const promptText = GEN.buildAiPrompt(getSelectedGenTricks());
    try {
      await navigator.clipboard.writeText(promptText);
      showToast("פרומפט מוכן הועתק ללוח! הדבק ב-AI לקבלת שאלות נוספות");
    } catch {
      window.prompt("העתק את הפרומפט הבא:", promptText);
    }
  });

  els.generatedOutput.addEventListener("click", e => {
    const hBtn = e.target.closest("[data-gen-hint]");
    if (hBtn) {
      const box = document.getElementById(`genHint-${hBtn.dataset.genHint}`);
      const isHidden = box.classList.toggle("hidden");
      hBtn.textContent = isHidden ? "💡 הצג רמז (הטריק)" : "🙈 הסתר רמז";
      return;
    }
    const sBtn = e.target.closest("[data-gen-sol]");
    if (sBtn) {
      const box = document.getElementById(`genSol-${sBtn.dataset.genSol}`);
      const isHidden = box.classList.toggle("hidden");
      sBtn.textContent = isHidden ? "✅ הצג פתרון מלא" : "🙈 הסתר פתרון מלא";
    }
  });

  // Modal controls
  els.closeModalBtn.addEventListener("click", closeModal);
  els.modal.addEventListener("click", e => {
    if (e.target === els.modal) closeModal();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !els.modal.classList.contains("hidden")) closeModal();
  });
  els.modalHintToggle.addEventListener("click", () => {
    const isHidden = els.modalHintBox.classList.toggle("hidden");
    els.modalHintToggle.textContent = isHidden ? "💡 הצג רמז (הטריק)" : "🙈 הסתר רמז";
    if (!isHidden && currentModalIndex >= 0) {
      const q = filteredQuestions[currentModalIndex];
      els.modalTricksRow.innerHTML = `<div class="tricks-list">${q.tricks.map(tid => `<span class="trick-chip">${getTrickObj(tid).name}</span>`).join("")}</div>`;
      renderMath(els.modalTricksRow);
    }
  });
  els.modalSolutionToggle.addEventListener("click", () => {
    const isHidden = els.modalSolutionBox.classList.toggle("hidden");
    els.modalSolutionToggle.textContent = isHidden ? "✅ הצג פתרון מלא" : "🙈 הסתר פתרון מלא";
  });
  els.modalSolveBtn.addEventListener("click", () => {
    const q = filteredQuestions[currentModalIndex];
    if (!q) return;
    state.solved[q.id] = !state.solved[q.id];
    saveState();
    updateStats();
    updateModalStatusButtons();
    renderTable();
  });
  els.modalReviewBtn.addEventListener("click", () => {
    const q = filteredQuestions[currentModalIndex];
    if (!q) return;
    state.review[q.id] = !state.review[q.id];
    saveState();
    updateStats();
    updateModalStatusButtons();
    renderTable();
  });
  els.modalPrevBtn.addEventListener("click", () => openModal(currentModalIndex - 1, false));
  els.modalNextBtn.addEventListener("click", () => openModal(currentModalIndex + 1, false));

  // Init
  applyTheme();
  populateFilters();
  updateStats();
  renderTable();
  renderTricksMap();
  renderGeneratorChecklist();
  syncFromCloud();

  if (els.syncBtn) {
    els.syncBtn.addEventListener("click", () => {
      const next = window.prompt(
        "הזן קוד סנכרון (לפחות 3 תווים) כדי לסנכרן התקדמות בין הטלפון למחשב:",
        syncCode
      );
      if (next === null) return;
      const cleaned = next.trim();
      if (cleaned.length < 3 || cleaned.length > 64) {
        showToast("קוד הסנכרון חייב להיות באורך 3–64 תווים");
        return;
      }
      syncCode = cleaned;
      try { localStorage.setItem(SYNC_CODE_KEY, syncCode); } catch {}
      syncFromCloud();
      showToast(`קוד סנכרון עודכן ל-${syncCode}`);
    });
  }

  // Re-render math once deferred KaTeX finishes loading
  window.addEventListener("load", () => {
    renderMath(document.body);
  });
})();
