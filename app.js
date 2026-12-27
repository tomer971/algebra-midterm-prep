// לוגיקת אתר ההכנה למבחן אמצע באלגברה ליניארית
(function () {
  const TAX = window.ALGEBRA_TAXONOMY;
  const ALL_QUESTIONS = window.ALGEBRA_QUESTIONS || [];
  const GEN = window.ALGEBRA_GENERATOR;

  const STORAGE_KEY = "algebra_midterm_state_v1";
  const SUPABASE_URL = "https://wdjwcavtqaobttbfdbrj.supabase.co";
  const SUPABASE_KEY = "sb_publishable_QdxbFokvcyYbAQxbTk-4VA_WO6zwCtt";
  const TRICK_VIDEO_BASE = `${SUPABASE_URL}/storage/v1/object/public/trick-videos`;
  const sb = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;

  let currentUser = null;
  let authMode = "login";
  let syncTimer = null;
  let progressReady = false;
  let syncQueue = Promise.resolve();
  let loadVersion = 0;
  let generalRevision = 0;
  let state = loadState();
  let filteredQuestions = [];
  let modalQuestions = [];
  let currentModalIndex = -1;
  let currentVideoTrickId = null;

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return {
        solved: saved.solved || {},
        review: saved.review || {},
        understoodTricks: saved.understoodTricks || {},
        ownerId: saved.ownerId || null,
        pendingTricks: saved.pendingTricks || {},
        theme: saved.theme === "dark" ? "dark" : "light",
        pendingTheme: Boolean(saved.pendingTheme),
        updatedAt: saved.updatedAt || null
      };
    } catch {
      return emptyState("light");
    }
  }

  function emptyState(theme) {
    return { solved: {}, review: {}, understoodTricks: {}, theme, updatedAt: null, ownerId: null, pendingTricks: {} };
  }

  function cacheState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }

  function saveState(kind = "practice") {
    if (kind === "practice") generalRevision++;
    state.updatedAt = new Date().toISOString();
    cacheState();
    if (progressReady && currentUser && sb) scheduleCloudPush();
  }

  function getUserDisplayName(user) {
    if (!user) return "";
    const meta = user.user_metadata || {};
    if (meta.display_name && meta.display_name.trim()) return meta.display_name.trim();
    return (user.email || "").split("@")[0] || "משתמש";
  }

  function updateAuthButton(syncState) {
    if (!els.authBtn) return;
    if (!currentUser) {
      els.authBtn.querySelector("span").textContent = "כניסה לחשבון";
      els.authBtn.title = "התחבר או הירשם לסנכרון ההתקדמות";
      return;
    }
    const name = getUserDisplayName(currentUser);
    if (syncState === "saving") {
      els.authBtn.querySelector("span").textContent = `${name} (שומר...)`;
    } else if (syncState === "error") {
      els.authBtn.querySelector("span").textContent = `${name} (שגיאת סנכרון)`;
    } else {
      els.authBtn.querySelector("span").textContent = `${name} ✓`;
      els.authBtn.title = `מחובר בתור ${currentUser.email} — לחץ לפרטי חשבון`;
    }
  }

  function scheduleCloudPush() {
    updateAuthButton("saving");
    clearTimeout(syncTimer);
    syncTimer = setTimeout(flushProgress, 350);
  }

  // Keep explicit removals separate from missing keys in an older or offline snapshot.
  function applyTrickChanges(base, changes) {
    const marks = { ...base };
    for (const [id, checked] of Object.entries(changes)) {
      if (checked) marks[id] = true;
      else delete marks[id];
    }
    return marks;
  }

  function flushProgress() {
    clearTimeout(syncTimer);
    syncTimer = null;
    const version = loadVersion;
    syncQueue = syncQueue.then(() => pushUserProgress(version));
    return syncQueue;
  }

  async function pushUserProgress(version, retries = 2) {
    if (version !== loadVersion || !progressReady || !currentUser || !sb) return;
    try {
      const user = currentUser;
      // Rebase this tab's edits on the latest marks before saving a JSON column.
      const { data, error: readError } = await sb.from("user_progress")
        .select("understood_tricks, updated_at").eq("user_id", user.id).maybeSingle();
      if (version !== loadVersion) return;
      if (readError) throw readError;
      const edits = { ...state.pendingTricks };
      const marks = applyTrickChanges(data?.understood_tricks ?? state.understoodTricks, edits);
      const revision = generalRevision;
      const patch = { updated_at: new Date().toISOString() };
      if (!data || Object.keys(edits).length) patch.understood_tricks = marks;
      if (!data || state.pendingTheme) patch.theme = state.theme;
      if (!data || revision) {
        Object.assign(patch, {
          display_name: getUserDisplayName(user),
          solved: state.solved,
          review: state.review
        });
      }
      // If another device saved between our read and write, retry with its new marks.
      let result;
      if (data) {
        const update = sb.from("user_progress").update(patch).eq("user_id", user.id);
        const guarded = data.updated_at == null ? update.is("updated_at", null) : update.eq("updated_at", data.updated_at);
        result = await guarded.select("user_id");
      } else {
        result = await sb.from("user_progress").insert({ user_id: user.id, ...patch });
      }
      if (version !== loadVersion) return;
      if (result.error?.code === "23505" || (data && !result.error && !result.data?.length)) {
        if (retries) return pushUserProgress(version, retries - 1);
        throw new Error("Concurrent progress update");
      }
      if (result.error) throw result.error;
      if (patch.theme === state.theme) state.pendingTheme = false;
      if (generalRevision === revision) generalRevision = 0;
      for (const [id, value] of Object.entries(edits)) {
        if (state.pendingTricks[id] === value) delete state.pendingTricks[id];
      }
      state.understoodTricks = applyTrickChanges(marks, state.pendingTricks);
      cacheState();
      renderTricksMap();
      if (!syncTimer) updateAuthButton("synced");
    } catch {
      if (version === loadVersion) updateAuthButton("error");
    }
  }

  function clearAccount() {
    loadVersion++;
    clearTimeout(syncTimer);
    syncTimer = null;
    progressReady = false;
    generalRevision = 0;
    currentUser = null;
    state = emptyState(state.theme);
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    updateStats();
    renderTable();
    renderTricksMap();
    updateAuthButton();
  }

  async function loadUserProgress(user) {
    if (!user || !sb) return;
    if (state.ownerId && state.ownerId !== user.id) clearAccount();
    const version = ++loadVersion;
    currentUser = user;
    progressReady = false;
    clearTimeout(syncTimer);
    syncTimer = null;
    updateAuthButton("saving");
    try {
      const { data, error } = await sb
        .from("user_progress")
        .select("display_name, solved, review, understood_tricks, theme, updated_at")
        .eq("user_id", user.id)
        .maybeSingle();
      if (version !== loadVersion) return;
      if (error) throw error;

      // Older site versions did not tag the local cache with its account.
      // Carry over its positive marks once. Later loads replay only unsaved edits.
      if (!state.ownerId || !data) {
        for (const [id, checked] of Object.entries(state.understoodTricks)) {
          if (checked && !data?.understood_tricks?.[id]) state.pendingTricks[id] = true;
        }
      }
      state.ownerId = user.id;
      if (data) {
        state.solved = data.solved || {};
        state.review = data.review || {};
        state.understoodTricks = applyTrickChanges(data.understood_tricks, state.pendingTricks);
        if (!state.pendingTheme && ["light", "dark"].includes(data.theme)) state.theme = data.theme;
        state.updatedAt = data.updated_at || new Date().toISOString();
        applyTheme();
        updateStats();
        renderTable();
        renderTricksMap();
        if (currentModalIndex >= 0 && !els.modal.classList.contains("hidden")) {
          updateModalStatusButtons();
        }
      }
      cacheState();
      progressReady = true;
      if (!data || state.pendingTheme || Object.keys(state.pendingTricks).length) scheduleCloudPush();
      else updateAuthButton("synced");
    } catch {
      if (version === loadVersion) updateAuthButton("error");
    }
  }

  // DOM refs
  const els = {
    toggleMidtermOnly: document.getElementById("toggleMidtermOnly"),
    toggleBlindMode: document.getElementById("toggleBlindMode"),
    blindModePill: document.getElementById("blindModePill"),
    themeToggleBtn: document.getElementById("themeToggleBtn"),
    authBtn: document.getElementById("authBtn"),
    authModal: document.getElementById("authModal"),
    closeAuthModalBtn: document.getElementById("closeAuthModalBtn"),
    authLoggedOutView: document.getElementById("authLoggedOutView"),
    authLoggedInView: document.getElementById("authLoggedInView"),
    authTabLogin: document.getElementById("authTabLogin"),
    authTabSignup: document.getElementById("authTabSignup"),
    authForm: document.getElementById("authForm"),
    authNameGroup: document.getElementById("authNameGroup"),
    authNameInput: document.getElementById("authNameInput"),
    authEmailInput: document.getElementById("authEmailInput"),
    authPasswordInput: document.getElementById("authPasswordInput"),
    authMessage: document.getElementById("authMessage"),
    authSubmitBtn: document.getElementById("authSubmitBtn"),
    authUserDisplay: document.getElementById("authUserDisplay"),
    authUserEmail: document.getElementById("authUserEmail"),
    authLogoutBtn: document.getElementById("authLogoutBtn"),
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
    trickVideoModal: document.getElementById("trickVideoModal"),
    closeVideoModalBtn: document.getElementById("closeVideoModalBtn"),
    videoModalTitle: document.getElementById("videoModalTitle"),
    trickVideoPlayer: document.getElementById("trickVideoPlayer"),
    videoModalError: document.getElementById("videoModalError"),
    videoModalUnderstoodCb: document.getElementById("videoModalUnderstoodCb"),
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
      .replace(/\n*(\$\$[^$]+\$\$)\n*/g, "$1")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      // Wrap the Hebrew prefix and punctuation with their inline formula.
      // Display equations stay independent blocks. KaTeX controls the LTR interior.
      .replace(/\$\$[^$]+\$\$|([א-ת]{1,3}[-־]|\()?\$[^$]+\$([),.:;?!]*)/gu,
        (run, prefix, suffix) => prefix || suffix ? '<span class="math-run">' + run + '</span>' : run);
  }

  function formatExplanation(text) {
    return formatRichText(text).replace(/(^|\n|\$\$[^$]+\$\$)([א-ט]|[1-9]\d?)\. +/gu,
      (_, start, label) => start + '<span class="step-key">' + label + '</span> ');
  }

  // Keep descriptions of multiple-choice questions neutral until the solution is opened.
  const choiceTitles = {
    "mid-1.4": "דרגת מטריצה לפי מספר הפתרונות",
    "mid-1.5": "פתירות של מערכת משוואות ליניאריות",
    "mid-2.1": "מכפלה של מטריצה אנטי־סימטרית",
    "mid-2.2": "חישוב סכום סקלרים בעזרת כפל מטריצות",
    "mid-2.3": "שורות אפסים במכפלת מטריצות",
    "mid-3.1": "שורשים של פולינום עם מקדמים מרוכבים",
    "mid-3.4": "שורשים ונגזרת של פולינום",
    "mid-4.7": "זיהוי תת־מרחב של פונקציות",
    "mid-4.8": "תכונות של קבוצה פורשת"
  };

  function questionTitle(q) {
    return choiceTitles[q.id] || q.summary;
  }

  function formatQuestion(q) {
    // Match labels only outside TeX. Some banks put every option on the same line.
    const source = q.question;
    const pattern = /\$\$[\s\S]*?\$\$|\$[^$]*\$|(?:^|\s)([א-ט](?:[-–][א-ט])?|[1-9]\d?)\.\s+/gu;
    const parts = Array.from(source.matchAll(pattern)).filter(m => m[1]);
    if (parts.length < 2) return formatRichText(source);
    const choice = Boolean(choiceTitles[q.id]);
    const prompt = formatRichText(source.slice(0, parts[0].index).trim());
    const items = parts.map((m, index) => {
      const text = source.slice(m.index + m[0].length, parts[index + 1]?.index).trim();
      return '<li><span class="part-key">' + m[1] + '</span><div>' + formatRichText(text) + '</div></li>';
    });
    return prompt + '<ol class="question-parts' + (choice ? ' choices' : '') +
      '" aria-label="' + (choice ? 'אפשרויות תשובה' : 'סעיפי השאלה') + '">' + items.join('') + '</ol>';
  }

  // Allow a long list of angles or roots to wrap between entries. Never
  // insert a break inside a group, a bracketed expression or an array.
  function wrapMathLists(tex) {
    if (tex.split(",").length < 4 || /\\(?:begin|left|right|text)\b/.test(tex)) return tex;
    let depth = 0;
    return tex.replace(/[()[\]{},]/g, (token, offset) => {
      if (tex[offset - 1] === "\\") return token;
      if (token === ",") return depth ? token : ",\\allowbreak ";
      depth += "([{".includes(token) ? 1 : -1;
      return token;
    });
  }

  function renderMath(rootEl) {
    if (typeof window.renderMathInElement === "function") {
      try {
        window.renderMathInElement(rootEl, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "$", right: "$", display: false }
          ],
          preProcess: wrapMathLists,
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
    const label = state.theme === "dark" ? "מצב בהיר" : "מצב כהה";
    els.themeToggleBtn.querySelector("span").textContent = label;
    els.themeToggleBtn.title = label;
    els.themeToggleBtn.setAttribute("aria-label", label);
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
    document.querySelectorAll(".course-scope").forEach(el => {
      el.textContent = els.toggleMidtermOnly.checked ? "בוחן אמצע" : "כל החומר";
    });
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
        ? `<span class="blind-mask">מוסתר (בחינה עיוורת)</span>`
        : `<div class="tricks-list">${q.tricks.map(tid => {
            const tr = getTrickObj(tid);
            return `<button type="button" class="trick-chip" data-open-trick="${tid}" aria-haspopup="dialog" title="פתיחת הסבר על הטריק">${tr.name}</button>`;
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
            <span class="type-badge">${t.shortName}</span>
            <span class="subtype-label">${subName}</span>
          </td>
          <td>${formatRichText(questionTitle(q))}</td>
          <td>${tricksHtml}</td>
          <td>
            <div class="action-cell">
              <button type="button" class="btn btn-primary" data-open-idx="${idx}" data-with-ans="0">לתרגול</button>
              <button type="button" class="btn btn-outline" data-open-idx="${idx}" data-with-ans="1">עם פתרון</button>
            </div>
          </td>
        </tr>
      `;
    }).join("");

    renderMath(els.tableBody);
  }

  const tree = window.createSkillTree(els.tricksMapContainer, {
    taxonomy: TAX, getPool: getActivePool, setUnderstood: setTrickUnderstood, formatRichText, formatQuestion, formatExplanation, renderMath, navigate
  });

  function renderTricksMap() {
    tree.update(state.understoodTricks, els.toggleMidtermOnly.checked);
    if (currentVideoTrickId) {
      els.videoModalUnderstoodCb.checked = Boolean(state.understoodTricks[currentVideoTrickId]);
    }
  }

  function setTrickUnderstood(tid, checked) {
    // A guest unchecking a local mark must not remove a future account's cloud mark.
    if (checked || currentUser || state.ownerId) state.pendingTricks[tid] = checked;
    else delete state.pendingTricks[tid];
    if (!state.understoodTricks) state.understoodTricks = {};
    if (checked) state.understoodTricks[tid] = true;
    else delete state.understoodTricks[tid];
    saveState("trick");
    renderTricksMap();
  }

  function openTrickVideoModal(tid) {
    const tr = getTrickObj(tid);
    currentVideoTrickId = tid;
    els.videoModalTitle.innerHTML = tr.name;
    renderMath(els.videoModalTitle);
    els.videoModalError.classList.add("hidden");
    els.trickVideoPlayer.classList.remove("hidden");
    els.trickVideoPlayer.src = tr.hasVideo === true
      ? `videos/${tid}.mp4`
      : `${TRICK_VIDEO_BASE}/${tid}.mp4`;
    els.trickVideoPlayer.playbackRate = 1;
    document.querySelectorAll(".speed-btn").forEach(b => b.classList.toggle("active", b.dataset.speed === "1"));
    els.videoModalUnderstoodCb.checked = Boolean((state.understoodTricks || {})[tid]);
    els.trickVideoModal.classList.remove("hidden");
    els.closeVideoModalBtn.focus({ preventScroll: true });
    els.trickVideoPlayer.play().catch(() => {});
    navigate();
  }

  function closeTrickVideoModal() {
    // The player is one history step above the trick, even in the expanded map.
    // Let popstate restore the original dialog and scroll before removing the player.
    if (!restoring) return navigate("back");
    els.trickVideoPlayer.pause();
    els.trickVideoPlayer.removeAttribute("src");
    els.trickVideoPlayer.load();
    els.trickVideoModal.classList.add("hidden");
    currentVideoTrickId = null;
  }

  // Render Generator Trick Checklist
  function renderGeneratorChecklist() {
    els.genTricksChecklist.innerHTML = TAX.types
      .filter(t => t.isMidtermCore)
      .map(t => {
        const items = Object.entries(TAX.tricks)
          .filter(([, tr]) => tr.type === t.id)
          .map(([tid, tr]) => {
            const supported = GEN.hasTemplate(tid);
            return `
              <label class="gen-trick-check ${supported ? "" : "is-ai-only"}" title="${supported ? "נתמך במחולל האוטומטי" : "אין תבנית אוטומטית לטריק זה — השתמש ב-'העתקת הנחיה ל־AI'"}">
                <input type="checkbox" name="genTrick" value="${tid}" data-supported="${supported ? "1" : "0"}" />
                <span>${tr.name}</span>
                ${supported ? "" : `<span class="gen-ai-only-badge">AI בלבד</span>`}
              </label>
            `;
          }).join("");
        return `
          <div class="gen-trick-group">
            <div class="gen-trick-group-title">${t.shortName}</div>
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
        ? `<span class="blind-mask">טריקים מוסתרים (בחינה עיוורת)</span>`
        : `<div class="tricks-list">${q.tricks.map(tid => `<span class="trick-chip">${getTrickObj(tid).name}</span>`).join("")}</div>`;

      const fallbackHtml = q.fallbackTricks && q.fallbackTricks.length
        ? `<div class="gen-fallback-banner"><strong>שים לב:</strong> לטריק שבחרת (${q.fallbackTricks.map(tid => getTrickObj(tid).name).join(", ")}) אין עדיין תבנית אוטומטית במחולל, ולכן הוגרלה שאלה חלופית מאותה קטגוריה. לשאלה מדויקת על הטריק הזה לחץ על <strong>"העתקת הנחיה ל־AI"</strong> למעלה.</div>`
        : "";

      return `
        <div class="gen-card" data-gen-card="${idx}">
          ${fallbackHtml}
          <div class="gen-card-header">
            <div>
              <span class="type-badge">${t.shortName}</span>
              <strong style="margin-right:8px;">${formatRichText(q.title || q.source)}</strong>
            </div>
            <span style="font-size:0.8rem; color:var(--text-muted);">${q.source}</span>
          </div>
          <div style="margin-bottom:12px;">${tricksHtml}</div>
          <div class="gen-question-body">${formatQuestion(q)}</div>
          <div style="display:flex; flex-wrap:wrap; gap:8px;">
            <button type="button" class="btn btn-warn" data-gen-hint="${idx}">הצג רמז</button>
            <button type="button" class="btn btn-primary" data-gen-sol="${idx}">${showAnswerInitially ? "הסתר פתרון מלא" : "הצג פתרון מלא"}</button>
          </div>
          <div class="reveal-box hint-box hidden" id="genHint-${idx}">
            <strong>רמז (טריק: ${q.tricks.map(tid => getTrickObj(tid).name).join(" + ")}):</strong>\n${formatExplanation(q.hint)}
          </div>
          <div class="reveal-box solution-box ${showAnswerInitially ? "" : "hidden"}" id="genSol-${idx}">
            <strong>פתרון מלא:</strong>\n${formatExplanation(q.solution)}
          </div>
        </div>
      `;
    }).join("");

    renderMath(els.generatedOutput);
  }

  // Modal Logic
  function openModal(idx, withAnswer, questions = filteredQuestions) {
    modalQuestions = questions;
    if (idx < 0 || idx >= modalQuestions.length) return;
    currentModalIndex = idx;
    const q = modalQuestions[idx];
    const t = getTypeObj(q.type);
    const subName = getSubtypeName(q.type, q.subtype);
    const blindMode = els.toggleBlindMode.checked;

    els.modalMeta.innerHTML = `
      <span class="type-badge">${t.shortName}</span>
      <span style="font-size:0.84rem; color:var(--text-muted);">${subName}</span>
      <span style="font-size:0.84rem; font-weight:700;">• ${q.source}</span>
    `;
    els.modalTitle.innerHTML = formatRichText(questionTitle(q));

    const tricksMarkup = q.tricks.map(tid => `<span class="trick-chip">${getTrickObj(tid).name}</span>`).join("");
    if (blindMode && !withAnswer) {
      els.modalTricksRow.innerHTML = `<span class="blind-mask">הטריקים מוסתרים במצב בחינה עיוורת — לחץ על "הצג רמז" כדי לחשוף</span>`;
    } else {
      els.modalTricksRow.innerHTML = `<div class="tricks-list">${tricksMarkup}</div>`;
    }

    els.modalQuestion.innerHTML = formatQuestion(q);
    els.modalHintBox.innerHTML = `<strong>רמז (טריקים: ${q.tricks.map(tid => getTrickObj(tid).name).join(" + ")}):</strong>\n${formatExplanation(q.hint)}`;
    els.modalSolutionBox.innerHTML = `<strong>פתרון מלא:</strong>\n${formatExplanation(q.solution)}`;

    els.modalHintBox.classList.add("hidden");
    els.modalHintToggle.textContent = "הצג רמז";

    if (withAnswer) {
      els.modalSolutionBox.classList.remove("hidden");
      els.modalSolutionToggle.textContent = "הסתר פתרון מלא";
    } else {
      els.modalSolutionBox.classList.add("hidden");
      els.modalSolutionToggle.textContent = "הצג פתרון מלא";
    }

    updateModalStatusButtons();
    els.modalPrevBtn.disabled = idx === 0;
    els.modalNextBtn.disabled = idx === modalQuestions.length - 1;
    els.modal.classList.remove("hidden");

    renderMath(els.modal);
    els.modal.querySelector(".modal-body").scrollTop = 0;
    navigate();
  }

  function updateModalStatusButtons() {
    if (currentModalIndex < 0) return;
    const q = modalQuestions[currentModalIndex];
    const isSolved = !!state.solved[q.id];
    const isReview = !!state.review[q.id];
    els.modalSolveBtn.className = `btn ${isSolved ? "btn-success" : "btn-outline"}`;
    els.modalSolveBtn.textContent = isSolved ? "✓ נפתר!" : "✓ סמן כנפתר";
    els.modalReviewBtn.className = `btn ${isReview ? "btn-warn" : "btn-outline"}`;
    els.modalReviewBtn.textContent = isReview ? "★ מסומן לחזרה" : "★ סמן לחזרה";
  }

  function closeModal() {
    els.modal.classList.add("hidden");
    currentModalIndex = -1;
    navigate("close");
  }

  function switchTab(tabId) {
    document.querySelectorAll(".tab-btn").forEach(b => {
      const active = b.dataset.tab === tabId;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
    });
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.toggle("active", p.id === tabId));
    if (tabId === "tricksTab") tree.refresh();
  }

  // Only screen transitions add history. Edits to the current view stay on its entry.
  const filterKeys = ["searchInput", "typeFilter", "subtypeFilter", "trickFilter", "sourceFilter", "statusFilter"];
  let restoring = false;
  let pendingNavigation = null;
  // The new panel can be much shorter than the one being left. Capture the
  // outgoing offsets before a click handler hides it or replaces its contents.
  history.scrollRestoration = "manual";
  const scrollers = {
    page: document.scrollingElement,
    tabs: document.querySelector(".tabs"),
    table: document.querySelector(".table-wrap"),
    map: els.tricksMapContainer,
    chapters: tree.root.querySelector("#chapters"),
    detail: tree.root.querySelector("#detail"),
    question: els.modal.querySelector(".modal-body"),
    video: els.trickVideoModal.querySelector(".modal-body"),
    auth: els.authModal.querySelector(".modal-body")
  };
  let scrollFrame;
  function readScroll() {
    const offsets = {};
    for (const [name, el] of Object.entries(scrollers)) {
      if (el.clientHeight) offsets[name] = [el.scrollLeft, el.scrollTop];
    }
    const expanded = [...scrollers.detail.querySelectorAll("details")].map(el => el.open);
    return { offsets, expanded };
  }

  function saveScroll() {
    const view = history.state?.algebra;
    if (!view || restoring || pendingNavigation) return;
    const scroll = readScroll();
    if (JSON.stringify(view.scroll) === JSON.stringify(scroll)) return;
    history.replaceState({ ...history.state, algebra: { ...view, scroll } }, "");
  }

  function restoreScroll(scroll) {
    if (!scroll) return;
    scrollers.detail.querySelectorAll("details").forEach((el, i) => {
      el.open = Boolean(scroll.expanded[i]);
    });
    const apply = () => {
      for (const [name, [left, top]] of Object.entries(scroll.offsets)) {
        scrollers[name]?.scrollTo({ left, top, behavior: "instant" });
      }
    };
    apply();
    // Let the browser finish restoring form controls and laying out the map.
    scrollFrame = requestAnimationFrame(apply);
  }

  for (const type of ["click", "dblclick", "pagehide"]) window.addEventListener(type, saveScroll, true);
  window.addEventListener("keydown", e => {
    if (e.key === "Escape") saveScroll();
  }, true);
  // Record scrolling without a click as well, for Forward and reload.
  document.addEventListener("scrollend", saveScroll, true);
  tree.root.addEventListener("scrollend", saveScroll, true);

  function screenState() {
    return {
      scroll: readScroll(),
      tab: document.querySelector(".tab-btn.active").dataset.tab,
      map: tree.screen(),
      midterm: els.toggleMidtermOnly.checked,
      filters: Object.fromEntries(filterKeys.map(key => [key, els[key].value])),
      question: modalQuestions[currentModalIndex]?.id || null,
      answer: !els.modalSolutionBox.classList.contains("hidden"),
      hint: !els.modalHintBox.classList.contains("hidden"),
      video: currentVideoTrickId,
      auth: !els.authModal.classList.contains("hidden")
    };
  }

  function navigate(action = "push") {
    if (restoring) return;
    cancelAnimationFrame(scrollFrame);
    // Coalesce synchronous changes from one interaction into one screen.
    if (!pendingNavigation) queueMicrotask(commitNavigation);
    pendingNavigation = action;
  }

  function commitNavigation() {
    const action = pendingNavigation;
    pendingNavigation = null;
    if (action === "back") {
      history.back();
      return;
    }
    const previous = history.state?.algebra;
    const view = screenState();
    // X closes the whole dialog, even after paging through several questions.
    const depth = previous?.depth || 0;
    if (action === "close" || action === "detail") {
      const steps = action === "detail" ? depth - 1 : depth;
      if (steps > 0) history.go(-steps);
      return;
    }
    const overlay = view.question || view.map.skill || view.video || view.auth;
    const replace = action === "replace";
    view.depth = overlay ? depth + (replace ? 0 : 1) : 0;
    if (replace) history.replaceState({ ...history.state, algebra: view }, "");
    else history.pushState({ algebra: view }, "");
  }

  function restoreScreen(view) {
    cancelAnimationFrame(scrollFrame);
    restoring = true;
    try {
      const fromVideo = currentVideoTrickId;
      if (fromVideo) closeTrickVideoModal();
      closeModal();
      closeAuthModal();
      switchTab(view.tab);
      if (els.toggleMidtermOnly.checked !== view.midterm) {
        els.toggleMidtermOnly.checked = view.midterm;
        els.toggleMidtermOnly.dispatchEvent(new Event("change"));
      }
      if (filterKeys.some(key => els[key].value !== view.filters[key])) {
        for (const key of filterKeys) {
          if (key === "subtypeFilter") populateSubtypes();
          els[key].value = view.filters[key];
        }
        renderTable();
      }
      tree.restore(view.map);
      if (fromVideo && view.map.skill === fromVideo) {
        tree.root.querySelector("#watch")?.focus({ preventScroll: true });
      }
      if (view.question) {
        // Marking a question solved can remove it from the "unsolved" table.
        const list = filteredQuestions.some(q => q.id === view.question)
          ? filteredQuestions : getActivePool().filter(q => q.id === view.question);
        const index = list.findIndex(q => q.id === view.question);
        if (index >= 0) {
          openModal(index, view.answer, list);
          if (view.hint) els.modalHintToggle.click();
        }
      }
      if (view.video) openTrickVideoModal(view.video);
      if (view.auth) openAuthModal();
      restoreScroll(view.scroll);
    } finally {
      restoring = false;
    }
  }

  window.addEventListener("popstate", e => {
    if (e.state?.algebra) restoreScreen(e.state.algebra);
  });

  // Event Listeners
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      if (btn.classList.contains("active")) return;
      switchTab(btn.dataset.tab);
      navigate();
    });
  });

  els.themeToggleBtn.addEventListener("click", () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    state.pendingTheme = true;
    saveState("theme");
    applyTheme();
  });

  els.toggleMidtermOnly.addEventListener("change", () => {
    populateFilters();
    updateStats();
    renderTable();
    renderTricksMap();
    navigate("replace");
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
  for (const key of filterKeys) {
    els[key].addEventListener(key === "searchInput" ? "input" : "change", () => navigate("replace"));
  }

  els.resetFiltersBtn.addEventListener("click", () => {
    els.searchInput.value = "";
    els.typeFilter.value = "";
    populateSubtypes();
    els.subtypeFilter.value = "";
    els.trickFilter.value = "";
    els.sourceFilter.value = "";
    els.statusFilter.value = "";
    renderTable();
    navigate("replace");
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
    const trickBtn = e.target.closest("[data-open-trick]");
    if (trickBtn) {
      tree.openSkill(trickBtn.dataset.openTrick);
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

  // The tree delegates these actions to the existing player, table and generator.
  tree.root.addEventListener("click", e => {
    const watchBtn = e.target.closest("[data-watch-trick]");
    if (watchBtn) {
      openTrickVideoModal(watchBtn.dataset.watchTrick);
      return;
    }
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
      navigate();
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
      navigate();
      if (GEN.hasTemplate(tid)) {
        renderGeneratedCards([GEN.generateByTricks([tid])], false);
      } else {
        els.generatedOutput.innerHTML = '<div class="gen-card"><strong>הנחיה לתרגול הטריק הנבחר</strong><p class="gen-question-body"></p></div>';
        els.generatedOutput.querySelector("p").textContent = GEN.buildAiPrompt([tid]);
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });

  if (els.closeVideoModalBtn) {
    els.closeVideoModalBtn.addEventListener("click", closeTrickVideoModal);
  }
  if (els.trickVideoModal) {
    els.trickVideoModal.addEventListener("click", e => {
      if (e.target === els.trickVideoModal) closeTrickVideoModal();
    });
  }
  if (els.trickVideoPlayer) {
    els.trickVideoPlayer.addEventListener("error", () => {
      if (currentVideoTrickId) {
        els.videoModalError.classList.remove("hidden");
      }
    });
  }
  if (els.videoModalUnderstoodCb) {
    els.videoModalUnderstoodCb.addEventListener("change", () => {
      if (currentVideoTrickId) {
        setTrickUnderstood(currentVideoTrickId, els.videoModalUnderstoodCb.checked);
      }
    });
  }
  document.querySelectorAll(".speed-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const rate = Number(btn.dataset.speed) || 1;
      els.trickVideoPlayer.playbackRate = rate;
      document.querySelectorAll(".speed-btn").forEach(b => b.classList.toggle("active", b === btn));
    });
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && els.trickVideoModal && !els.trickVideoModal.classList.contains("hidden")) {
      closeTrickVideoModal();
    }
  });

  // Generator controls
  els.genClearTricksBtn.addEventListener("click", () => {
    document.querySelectorAll('input[name="genTrick"]').forEach(cb => cb.checked = false);
  });
  els.genRandomTricksBtn.addEventListener("click", () => {
    const allCbs = [...document.querySelectorAll('input[name="genTrick"]')];
    allCbs.forEach(cb => cb.checked = false);
    const supportedCbs = allCbs.filter(cb => cb.dataset.supported === "1");
    const pool = supportedCbs.length ? supportedCbs : allCbs;
    for (let i = 0; i < 3 && pool.length; i++) {
      const r = Math.floor(Math.random() * pool.length);
      pool.splice(r, 1)[0].checked = true;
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
      hBtn.textContent = isHidden ? "הצג רמז" : "הסתר רמז";
      return;
    }
    const sBtn = e.target.closest("[data-gen-sol]");
    if (sBtn) {
      const box = document.getElementById(`genSol-${sBtn.dataset.genSol}`);
      const isHidden = box.classList.toggle("hidden");
      sBtn.textContent = isHidden ? "הצג פתרון מלא" : "הסתר פתרון מלא";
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
    els.modalHintToggle.textContent = isHidden ? "הצג רמז" : "הסתר רמז";
    if (!isHidden && currentModalIndex >= 0) {
      const q = modalQuestions[currentModalIndex];
      els.modalTricksRow.innerHTML = `<div class="tricks-list">${q.tricks.map(tid => `<span class="trick-chip">${getTrickObj(tid).name}</span>`).join("")}</div>`;
      renderMath(els.modalTricksRow);
    }
    navigate("replace");
  });
  els.modalSolutionToggle.addEventListener("click", () => {
    const isHidden = els.modalSolutionBox.classList.toggle("hidden");
    els.modalSolutionToggle.textContent = isHidden ? "הצג פתרון מלא" : "הסתר פתרון מלא";
    navigate("replace");
  });
  els.modalSolveBtn.addEventListener("click", () => {
    const q = modalQuestions[currentModalIndex];
    if (!q) return;
    state.solved[q.id] = !state.solved[q.id];
    saveState();
    updateStats();
    updateModalStatusButtons();
    renderTable();
  });
  els.modalReviewBtn.addEventListener("click", () => {
    const q = modalQuestions[currentModalIndex];
    if (!q) return;
    state.review[q.id] = !state.review[q.id];
    saveState();
    updateStats();
    updateModalStatusButtons();
    renderTable();
  });
  els.modalPrevBtn.addEventListener("click", () => openModal(currentModalIndex - 1, false, modalQuestions));
  els.modalNextBtn.addEventListener("click", () => openModal(currentModalIndex + 1, false, modalQuestions));

  // Init
  applyTheme();
  populateFilters();
  if (new URLSearchParams(location.search).get("source") === "extra") {
    els.sourceFilter.value = "extra";
  }
  updateStats();
  renderTable();
  renderTricksMap();
  renderGeneratorChecklist();
  if (history.state?.algebra) {
    restoreScreen(history.state.algebra);
  } else {
    const params = new URLSearchParams(location.search);
    const questionIndex = filteredQuestions.findIndex(q => q.id === params.get("question"));
    if (questionIndex < 0 && params.get("tab") === "tricks") switchTab("tricksTab");
    navigate("replace");
    // Keep the table as the first history entry when opening a shared question.
    if (questionIndex >= 0) queueMicrotask(() => openModal(questionIndex, false));
  }

  // Auth modal & Supabase session management
  function setAuthMode(mode) {
    authMode = mode;
    const isSignup = mode === "signup";
    els.authTabLogin.className = isSignup ? "btn btn-outline" : "btn btn-primary";
    els.authTabSignup.className = isSignup ? "btn btn-primary" : "btn btn-outline";
    els.authNameGroup.classList.toggle("hidden", !isSignup);
    els.authNameInput.required = isSignup;
    els.authSubmitBtn.textContent = isSignup ? "צור חשבון" : "התחבר";
    els.authPasswordInput.autocomplete = isSignup ? "new-password" : "current-password";
    hideAuthMessage();
  }

  function showAuthMessage(text, type) {
    els.authMessage.textContent = text;
    els.authMessage.className = `auth-message ${type}`;
  }

  function hideAuthMessage() {
    els.authMessage.className = "auth-message hidden";
    els.authMessage.textContent = "";
  }

  function renderAuthModalState() {
    if (currentUser) {
      els.authLoggedOutView.classList.add("hidden");
      els.authLoggedInView.classList.remove("hidden");
      els.authUserDisplay.textContent = getUserDisplayName(currentUser);
      els.authUserEmail.textContent = currentUser.email || "";
    } else {
      els.authLoggedInView.classList.add("hidden");
      els.authLoggedOutView.classList.remove("hidden");
      setAuthMode(authMode);
    }
  }

  function openAuthModal() {
    renderAuthModalState();
    els.authModal.classList.remove("hidden");
    navigate();
  }

  function closeAuthModal() {
    if (els.authModal.classList.contains("hidden")) return;
    els.authModal.classList.add("hidden");
    navigate("close");
  }

  if (els.authBtn) {
    els.authBtn.addEventListener("click", openAuthModal);
    els.closeAuthModalBtn.addEventListener("click", closeAuthModal);
    els.authModal.addEventListener("click", e => {
      if (e.target === els.authModal) closeAuthModal();
    });
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && !els.authModal.classList.contains("hidden")) closeAuthModal();
    });
    els.authTabLogin.addEventListener("click", () => setAuthMode("login"));
    els.authTabSignup.addEventListener("click", () => setAuthMode("signup"));

    els.authForm.addEventListener("submit", async e => {
      e.preventDefault();
      if (!sb) {
        showAuthMessage("שגיאה בטעינת שירות ההתחברות", "error");
        return;
      }
      hideAuthMessage();
      const email = els.authEmailInput.value.trim();
      const password = els.authPasswordInput.value;
      const displayName = els.authNameInput.value.trim();

      els.authSubmitBtn.disabled = true;
      try {
        if (authMode === "signup") {
          const { data, error } = await sb.auth.signUp({
            email,
            password,
            options: { data: { display_name: displayName || email.split("@")[0] } }
          });
          if (error) throw error;
          if (data.session) {
            currentUser = data.user;
            await loadUserProgress(currentUser);
            closeAuthModal();
            showToast(`ברוך הבא, ${getUserDisplayName(currentUser)}!`);
          } else {
            showAuthMessage("נשלח מייל אימות לכתובת שלך. אשר אותו ולאחר מכן התחבר.", "success");
          }
        } else {
          const { data, error } = await sb.auth.signInWithPassword({ email, password });
          if (error) throw error;
          currentUser = data.user;
          await loadUserProgress(currentUser);
          closeAuthModal();
          showToast(`שלום, ${getUserDisplayName(currentUser)}!`);
        }
      } catch (err) {
        showAuthMessage(err.message || "שגיאה בהתחברות", "error");
      } finally {
        els.authSubmitBtn.disabled = false;
      }
    });

    els.authLogoutBtn.addEventListener("click", async () => {
      if (!sb) return;
      if (syncTimer || Object.keys(state.pendingTricks).length) await flushProgress();
      else await syncQueue;
      if (Object.keys(state.pendingTricks).length && !confirm("יש סימונים שטרם סונכרנו. יציאה עלולה למחוק אותם מהמכשיר. לצאת בכל זאת?")) return;
      await sb.auth.signOut();
      if (currentUser) clearAccount();
      closeAuthModal();
      showToast("התנתקת מהחשבון");
    });
  }

  if (sb) {
    const initialVersion = loadVersion;
    sb.auth.getSession().then(({ data }) => {
      if (initialVersion !== loadVersion) return;
      if (data && data.session && data.session.user) {
        currentUser = data.session.user;
        loadUserProgress(currentUser);
      } else {
        updateAuthButton();
      }
    });

    sb.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        if (currentUser) clearAccount();
      } else if (session && session.user) {
        if (session.user.id !== currentUser?.id) {
          // Supabase auth callbacks must return before querying the database.
          const version = loadVersion;
          setTimeout(() => {
            if (version === loadVersion) loadUserProgress(session.user);
          }, 0);
        }
      }
    });
  }

  // Re-render math once deferred KaTeX finishes loading
  window.addEventListener("load", () => {
    renderMath(document.body);
  });
})();
