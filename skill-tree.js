// The app owns learner progress. The map derives its counters and checks from each snapshot.
window.createSkillTree = function (
  host,
  { taxonomy, getPool, setUnderstood, formatRichText: rich, formatQuestion, formatExplanation, renderMath, navigate },
) {
  const root = host.attachShadow({ mode: "open" });
  const mathCss = document.querySelector('link[href*="katex.min.css"]');
  if (mathCss) root.append(mathCss.cloneNode());
  const template = document.createElement("template");
  template.innerHTML = `<link rel="stylesheet" href="skill-tree.css?v=study1">
<link rel="stylesheet" href="reading.css?v=2">
<header part="map">
 <div class="brand"><div id="logo"></div><div><h1>מפת הטריקים</h1><span>אלגברה 1מ׳ <i>·</i> <span id="scope">בוחן אמצע</span></span></div></div>
 <div class="controls"><div class="searchbox"><span data-icon="search"></span><input id="search" type="search" autocomplete="off" placeholder="חיפוש טריק…" aria-label="חיפוש טריק בכל הנושאים"><div id="results" hidden></div></div>
 <button id="filter" aria-pressed="false"><span class="toggle"></span>רק טריקים שטרם הבנתי</button></div>
</header>
<div class="canvas" part="map">
 <aside>
  <section class="summary"><div class="gauge"><div id="amount"></div></div><div><strong>ההתקדמות שלי</strong><div id="total"></div></div></section>
  <div class="linehead">נושאי הבוחן</div>
  <nav id="chapters" aria-label="נושאי הבוחן"></nav>

 </aside>
 <section id="map" aria-label="מפת הטריקים">

   <div class="key"><span><b>✓</b>הבנתי</span><span><b></b>טרם הבנתי</span></div>
   <button id="wide" data-icon="expand" title="הרחבת המפה" aria-label="הרחבת המפה"></button>
   <div id="field"></div>
   <div class="guide"><span data-icon="pointer"></span><span id="tip">לחיצה כפולה על טריק פותחת את ההסבר</span></div>
 </section>
</div>
<dialog id="detail" aria-labelledby="detailname"><button id="close" data-icon="close" title="סגירה" aria-label="סגירה"></button><div id="content"></div></dialog>
<div role="status" aria-live="polite" id="announcement"></div>
`;
  root.append(template.content);
  // The branch order groups related techniques and does not impose prerequisites.
  const branches = [
    [
      "complex_poly",
      "מרוכבים ופולינומים",
      "orbit",
      [
        ["צמוד ומודול", "conj_criterion unit_circle_inv mod_sq_identity"],
        ["הצגה קוטבית ושורשים", "polar_demoivre nth_roots_arg arg_mult_trick roots_of_unity root_sets"],
        ["משוואות מרוכבות", "real_imag_split geom_factor conjugate_polar"],
        [
          "פולינומים",
          "poly_values poly_remainder degree_cancel rational_root poly_conj_vieta poly_difference",
        ],
      ],
    ],
    [
      "matrices",
      "מטריצות",
      "matrix",
      [
        ["כפל מטריצות", "row_col_zero_mult matrix_alg_mult matrix_counterexamples"],
        ["עקבה וסימטריות", "transpose_sym matrix_split trace_tricks trace_2x2_scalar"],
        ["חזקות ופולינומים", "matrix_poly matrix_commute matrix_power"],
      ],
    ],
    [
      "linear_systems",
      "מערכות משוואות",
      "equations",
      [
        ["דירוג ופרמטרים", "gauss_param_cases rouche_capelli_dof"],
        ["דרגה ומרחב פתרונות", "rank_m_n_theory affine_col_combo columns_kernel"],
      ],
    ],
    [
      "vector_spaces",
      "מרחבים וקטוריים",
      "axes",
      [
        [
          "בדיקת תת־מרחב",
          "zero_vec_check subspace_closure subspace_counterexample sum_of_squares_trick scalar_choice",
        ],
        [
          "פעולות וחיתוכים",
          "custom_ops_axioms polarization_trick subspace_sum_inter translate_space direct_decompose",
        ],
      ],
    ],
    [
      "span_dep_row",
      "פרישה ותלות",
      "vectors",
      [
        ["מרחב שורה", "row_equiv_rref rref_classification span_flatten"],
        [
          "פרישה ותלות ליניארית",
          "lin_dep_def_span span_conditions span_union chain_coeff shift_dependence span_contradiction a_at_dep_trick",
        ],
        ["דרגה ובלוקים", "block_matrix_rank"],
      ],
    ],
    ["advanced_bonus", "מחוץ לבוחן", "plane", [["העתקות ליניאריות", "linear_map_diag"]]],
    ["fields", "שדות", "rings", [["פעולות על זוגות", "field_model field_inverse"]]],
  ].map(([id, name, icon, subs]) => ({
    id,
    name,
    icon,
    subs: subs.map(([name, ids]) => ({ name, ids: ids.split(" ") })),
    ids: subs.flatMap((s) => s[1].split(" ")),
  }));
  const skills = taxonomy.tricks;
  const titleMap = {
    linear_map_diag: "גרעין, תמונה ולכסינות",
    conj_criterion: "קריטריון הצמוד",
    unit_circle_inv: "מעגל היחידה",
    mod_sq_identity: "הכפלה בצמוד",
    polar_demoivre: "נוסחת דה־מואבר",
    nth_roots_arg: "שורשים מסדר n",
    arg_mult_trick: "סכום ארגומנטים",
    roots_of_unity: "שורשי יחידה",
    root_sets: "סכום ומכפלת שורשים",
    geom_factor: "פירוק וסדרה הנדסית",
    real_imag_split: "הפרדת ממשי ומדומה",
    conjugate_polar: "חזקות וצמוד",
    poly_values: "הצבת ערכים",
    poly_remainder: "חלוקה עם שארית",
    poly_conj_vieta: "שורשים צמודים ווייטה",
    poly_difference: "פולינום עזר",
    rational_root: "שורשים רציונליים",
    degree_cancel: "ביטול חזקות מובילות",
    row_col_zero_mult: "שורה כפול עמודה",
    matrix_alg_mult: "כפל מימין ומשמאל",
    matrix_counterexamples: "דוגמאות נגדיות",
    transpose_sym: "שחלוף וסימטריות",
    matrix_split: "פירוק סימטרי ואנטי־סימטרי",
    trace_tricks: "מחזוריות העקבה",
    trace_2x2_scalar: "עקבה אפס במטריצה ⁦2×2⁩",
    matrix_poly: "הצבת מטריצה בפולינום",
    matrix_commute: "העברת גורם דרך חזקות",
    matrix_power: "חזקות של סכום",
    gauss_param_cases: "דירוג עם פרמטר",
    rouche_capelli_dof: "דרגות חופש ופתרון כללי",
    rank_m_n_theory: "קשר בין דרגה למספר נעלמים",
    affine_col_combo: "צירוף אפיני של פתרונות",
    columns_kernel: "מכפלת אפס לפי עמודות",
    zero_vec_check: "בדיקת וקטור האפס",
    subspace_closure: "הוכחת סגירות",
    subspace_counterexample: "הפרכה בדוגמה נגדית",
    sum_of_squares_trick: "סכום ריבועים מתאפס",
    scalar_choice: "בחירת שדה הסקלרים",
    custom_ops_axioms: "אקסיומות בפעולות חדשות",
    polarization_trick: "פולריזציה",
    subspace_sum_inter: "חיתוך וסכום תתי־מרחבים",
    translate_space: "הזזה של תת־מרחב",
    direct_decompose: "יחידות הפירוק",
    row_equiv_rref: "שקילות שורה",
    rref_classification: "מיקום איברים מובילים",
    span_flatten: "פרישת מטריצה לשורה",
    lin_dep_def_span: "הגדרת תלות ליניארית",
    a_at_dep_trick: "תלות במטריצה המשוחלפת",
    span_conditions: "מפרישה למשוואות",
    span_union: "פרישת איחוד",
    chain_coeff: "שרשרת הפרשים",
    shift_dependence: "בידוד וקטור משותף",
    span_contradiction: "הגבלת הפרישה",
    block_matrix_rank: "דרגת מטריצת בלוקים",
    field_model: "זיהוי פעולות מוכרות",
    field_inverse: "הופכיים ומחלקי אפס",
  };

  let topics = [],
    ids = [],
    done = new Set(),
    topic = branches[1],
    filtered = false,
    chosen = "",
    current = "",
    practiceIndex = null,
    leaving = false;
  const coreTypes = new Set(taxonomy.types.filter((t) => t.isMidtermCore).map((t) => t.id));
  const paths = {
    search: "M20 20L28 28M23 14A9 9 0 1 1 5 14A9 9 0 1 1 23 14",
    close: "M8 8L24 24M24 8L8 24",
    expand: "M5 12V5H12M20 5H27V12M5 20V27H12M20 27H27V20",
    shrink: "M12 5V12H5M27 12H20V5M12 27V20H5M20 27V20H27",
    pointer: "M8 14V12A8 8 0 0 1 24 12V20A8 8 0 0 1 8 20ZM16 5V12",
    back: "M5 16H27L18 7M27 16L18 25",
    play: "M10 5L26 16L10 27Z",
    book: "M16 8Q10 4 3 6V25Q10 23 16 27Q22 23 29 25V6Q22 4 16 8V27",
    lamp: "M12 24V22C12 19 7 17 7 12A9 9 0 1 1 25 12C25 17 20 19 20 22V24ZM13 28H19M16 24V15M13 12L16 15L19 12",
    warn: "M16 4L29 27H3ZM16 12V19M16 23V23.2",
    check: "M6 17L13 24L27 8",
    target: "M26 16A10 10 0 1 1 16 6M21 16A5 5 0 1 1 16 11M16 16L28 4M24 4L23 9L28 8",
    matrix:
      "M9 4H4V28H9M23 4H28V28H23M10 10H11M16 10H17M22 10H23M10 16H11M16 16H17M22 16H23M10 22H11M16 22H17M22 22H23",
    orbit: "M4 16H28M16 28V4M26 16A10 10 0 1 1 6 16A10 10 0 1 1 26 16M16 16L24 8M21 8H24V11",
    equations: "M11 4H10Q7 4 7 8V12Q7 16 3 16Q7 16 7 20V24Q7 28 11 28M14 9H28M14 16H23M14 23H26",
    axes: "M16 3L28 10V23L16 30L4 23V10ZM4 10L16 17L28 10M16 17V30M16 3V10L5 17M16 10L27 17",
    vectors: "M4 27L26 5M16 5H26V15M4 27L11 5M4 27L27 23M22 19L27 23L23 28",
    rings: "M19 16A8 8 0 1 1 3 16A8 8 0 1 1 19 16M29 16A8 8 0 1 1 13 16A8 8 0 1 1 29 16M16 3V8M16 24V29",
    row_col_zero_mult: "M3 5H27V11H3ZM21 5H27V29H21ZM9 5V11M15 5V11M21 17H27M21 23H27M6 19L13 26M6 26L13 19",
    matrix_alg_mult:
      "M12 8H7V24H12M20 8H25V24H20M17 4H3L7 1M15 28H29L25 31M10 16H22M13 13L10 16L13 19M19 13L22 16L19 19",
    matrix_counterexamples: "M16 3L29 10V23L16 30L3 23V10ZM10 22L22 10M10 13H16M16 19H22",
    transpose_sym: "M9 4H4V28H9M23 4H28V28H23M9 8L23 24M10 22V17M10 22H15M22 10H17M22 10V15",
    trace_tricks: "M9 4H4V28H9M23 4H28V28H23M9 8H12V11H9ZM14.5 14.5H17.5V17.5H14.5ZM20 21H23V24H20Z",
    matrix_split: "M16 3V29M12 6L3 16L12 26ZM20 6L29 16L20 26ZM20 12L24 16L20 20",
    trace_2x2_scalar: "M9 4H4V28H9M23 4H28V28H23M9 10H15M12 7V13M18 22H24M20 10H21M11 22H12",
    matrix_poly: "M4 26H28M7 29V4M10 7Q16 37 27 6M20 16L22 14L24 16L22 18Z",
    matrix_commute: "M4 10H26L21 5M28 22H6L11 27M15 14L18 17L15 20L12 17Z",
    matrix_power: "M21 6H5L15 16L5 26H23L24 22M24 13C30 8 30 4 27 4Q25 4 24 6M24 13H30",
    parabola: "M3 17H29M16 3V29M5 6Q16 43 27 6",
    roots: "M3 18H29M4 8C14 35 18 1 28 27M9 15V21M22 15V21",
    plus: "M7 7H25V25H7ZM16 2V30M2 16H30",
    flip: "M5 16H27M16 16L24 5M16 16L24 27M16 4V28M21 5H24V8M21 27H24V24",
    polygon: "M16 2L29 12L24 27H8L3 12ZM3 12H29L8 27L16 2L24 27Z",
    plane: "M2 21L12 9H30L20 21ZM16 2V29M6 27L26 5",
    steps: "M3 7H12V16H21V25H29M7 9V24H20M3 4H29V28",
    dot: "M27 16A11 11 0 1 1 5 16A11 11 0 1 1 27 16M13 16H19M16 13V19M16 2V6M16 26V30",
    chain: "M12 9L15 6Q24 -2 29 9L26 15L21 20L17 19M20 23L17 26Q8 34 3 23L6 17L11 12L15 13M11 21L21 11",
    diamond: "M16 2L29 16L16 30L3 16ZM16 9L23 16L16 23L9 16Z",
    circle: "M28 16A12 12 0 1 1 4 16A12 12 0 1 1 28 16M16 16L24 8M16 16H27M21 16A5 5 0 0 0 19 12",
  };
  const symbolOrder =
    "flip circle dot orbit polygon vectors matrix_power rings roots axes parabola target steps chain plus matrix_poly trace_tricks lamp".split(
      " ",
    );
  const overrides = {
    poly_difference: "parabola",
    poly_values: "target",
    poly_remainder: "steps",
    rational_root: "roots",
    poly_conj_vieta: "flip",
    degree_cancel: "matrix_power",
    gauss_param_cases: "steps",
    rouche_capelli_dof: "equations",
    rank_m_n_theory: "matrix",
    affine_col_combo: "vectors",
    columns_kernel: "row_col_zero_mult",
    zero_vec_check: "dot",
    subspace_closure: "plus",
    subspace_counterexample: "matrix_counterexamples",
    scalar_choice: "rings",
    translate_space: "plane",
    span_flatten: "matrix",
    row_equiv_rref: "matrix_commute",
    rref_classification: "steps",
    block_matrix_rank: "plus",
    span_union: "rings",
    lin_dep_def_span: "vectors",
    a_at_dep_trick: "transpose_sym",
    span_conditions: "plane",
    chain_coeff: "chain",
    shift_dependence: "axes",
    span_contradiction: "target",
    field_model: "rings",
    field_inverse: "matrix_commute",
  };
  function icon(k) {
    let d = paths[k] || paths[overrides[k]] || paths[symbolOrder[ids.indexOf(k) % symbolOrder.length]];
    return (
      '<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linejoin="round" stroke-linecap="round"><path d="' +
      d +
      '"/></svg>'
    );
  }
  const $ = (s) => root.querySelector(s);
  const crest = icon("book");
  function skillIcon(id, done) {
    return (
      '<span class="skillIcon">' +
      icon(id) +
      '</span><span aria-hidden="true" class="badge">' +
      (done ? icon("check") : "") +
      "</span>"
    );
  }
  const phone = () => matchMedia("(max-width:900px)").matches;
  const esc = (x) =>
    String(x)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  function announce(s) {
    let box = $("#announcement");
    box.textContent = s;
    box.classList.add("show");
    clearTimeout(announce.timer);
    announce.timer = setTimeout(() => box.classList.remove("show"), 2100);
  }
  const count = (t) => t.ids.filter((x) => done.has(x)).length,
    progress = (t) => Math.round((count(t) * 100) / t.ids.length);
  $("#logo").innerHTML = crest;
  root.querySelectorAll("[data-icon]").forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
  function renderNav() {
    if (!ids.length) return;
    let n = Math.round((done.size * 100) / ids.length);
    $(".gauge").style.setProperty("--progress", n + "%");
    $("#amount").textContent = n + "%";
    $("#total").textContent = done.size + " מתוך " + ids.length + " טריקים";
    $("#chapters").innerHTML = topics
      .map(
        (t) =>
          '<button class="chapter ' +
          (t === topic ? "active" : "") +
          '" data-topic="' +
          t.id +
          '" aria-pressed="' +
          (topic === t) +
          '">' +
          icon(t.icon) +
          '<span class="ct"><span><strong>' +
          t.name +
          '</strong><i dir="ltr">' +
          count(t) +
          " / " +
          t.ids.length +
          '</i></span><span class="track"><b style="width:' +
          progress(t) +
          '%"></b></span></span></button>',
      )
      .join("");
    if (phone()) {
      const nav = $("#chapters"),
        active = $(".chapter.active");
      nav.scrollLeft +=
        active.getBoundingClientRect().left +
        active.offsetWidth / 2 -
        (nav.getBoundingClientRect().left + nav.offsetWidth / 2);
    }
  }
  const make = (cls, x, y, html) =>
    '<div class="' + cls + '" style="--x:' + x + "px;--y:" + y + 'px">' + html + "</div>";
  function renderMap() {
    const f = $("#field"),
      small = phone(),
      w = f.clientWidth,
      wide = host.classList.contains("wide");
    if (!w || !ids.length) return;
    const subs = topic.subs
      .map((s) => ({ ...s, ids: s.ids.filter((i) => !filtered || !done.has(i)) }))
      .filter((s) => s.ids.length);
    const n = subs.length,
      rooms = Math.max(n, 1),
      x0 = w / 2;
    const slots = small ? 1 : rooms,
      cell = w / slots,
      dx = Math.min(cell * 0.248, 122);
    const nodeW = Math.min(198, Math.floor(dx * 2 - Math.min(17, dx * 0.16))),
      tiny = nodeW < 126;
    const fs = small ? 15 : tiny ? 13 : nodeW < 158 ? 14 : 16;
    const height = small ? 93 : tiny ? 101 : 96;
    const levels = (len) =>
      nodeW < 108
        ? Array(len).fill(1)
        : len === 0
          ? []
          : len === 1
            ? [1]
            : len === 2
              ? [1, 1]
              : [1, ...Array(Math.floor((len - 1) / 2)).fill(2), ...(len % 2 === 0 ? [1] : [])];
    const depth = Math.max(1, ...subs.map((s) => levels(s.ids.length).length));
    const offset = wide ? 0 : host.offsetTop;
    host.style.setProperty("--offset", offset + "px");
    const available = Math.max(500, innerHeight - offset - (wide ? 0 : $("header").offsetHeight));
    const top = small ? 124 : Math.min(104, Math.max(76, available * 0.108)),
      headingY = top + (small ? 95 : Math.min(123, Math.max(88, available * 0.14)));
    const first = headingY + (small ? 95 : Math.min(114, Math.max(94, available * 0.129)));
    const gap = small
      ? 135
      : Math.min(
          190,
          Math.max(height + 35, (available - first - height * 0.5 - 99) / Math.max(2, depth - 1)),
        );
    const nodes = [],
      groups = [];
    let bottom = 0,
      lines = "";
    const stroke = (path, c) => {
      lines += '<path d="' + path + '" class="' + c + '"/>';
    };
    function connect(x, y, X, Y, mode) {
      if (Math.abs(x - X) < 0.5) {
        stroke("M" + x + " " + y + " V" + Y, mode);
        return;
      }
      const dir = Math.sign(X - x),
        mid = y + (Y - y) * 0.5,
        r = Math.min(13, (Y - y) * 0.35, Math.abs(X - x) * 0.25);
      stroke(
        "M" +
          x +
          " " +
          y +
          " V" +
          (mid - r) +
          " Q" +
          x +
          " " +
          mid +
          " " +
          (x + dir * r) +
          " " +
          mid +
          " H" +
          (X - dir * r) +
          " Q" +
          X +
          " " +
          mid +
          " " +
          X +
          " " +
          (mid + r) +
          " V" +
          Y,
        mode,
      );
    }
    const core = make("core", x0, top, icon(topic.icon) + "<strong>" + topic.name + "</strong>");
    for (let [i, s] of subs.entries()) {
      const x = small ? x0 : (n - i - 0.5) * cell;
      const y = small && i ? bottom + 75 : headingY,
        firstRow = small ? y + 95 : first;
      if (!small || !i) connect(x0, top + 25, x, y - 19, "trunk");
      else stroke("M24 " + (y - 39) + " H" + (w - 24), "divider");
      groups.push(make("heading", x, y, esc(s.name)));
      let prev = [],
        index = 0;
      for (let [row, num] of levels(s.ids.length).entries()) {
        const cy = firstRow + row * gap,
          next = [];
        for (let col = 0; col < num; col++) {
          const id = s.ids[index++],
            cx = x + (num === 1 ? 0 : col === 0 ? dx : -dx);
          const len = num === 1 ? Math.min(208, Math.max(nodeW, cell * (nodeW < 108 ? 0.86 : 0.63))) : nodeW;
          const start = cy - height / 2;
          let parents = prev.length === 2 && num === 2 ? [prev[col]] : prev;
          if (!parents.length) connect(x, y + 20, cx, start, done.has(id) ? "known" : "");
          for (let p of parents)
            connect(p.x, p.y + height / 2, cx, start, done.has(p.id) && done.has(id) ? "known" : "");
          let nd = { id, x: cx, y: cy, len };
          nodes.push(nd);
          next.push(nd);
          bottom = Math.max(bottom, cy + height / 2);
        }
        prev = next;
      }
    }
    if (!n) {
      groups.push(
        make(
          "emptied",
          x0,
          first,
          'כל הטריקים בנושא הזה סומנו כהובנו<br><button class="action" id="showall" style="margin:14px auto">הצגת כל הטריקים</button>',
        ),
      );
      bottom = first + 100;
    }
    const h = small ? bottom + 45 : Math.max(available, bottom + 74);
    f.style.cssText =
      "height:" +
      Math.ceil(h) +
      "px;--nh:" +
      height +
      "px;--fs:" +
      fs +
      "px;--hs:" +
      Math.min(21, Math.max(15, cell * 0.079)) +
      "px";
    f.innerHTML =
      '<svg class="lines" viewBox="0 0 ' +
      w +
      " " +
      Math.ceil(h) +
      '" aria-hidden="true">' +
      lines +
      "</svg>" +
      core +
      groups.join("") +
      nodes
        .map(({ id, x, y, len }) => {
          const known = done.has(id),
            title = tiny && id === "poly_conj_vieta" ? "צמודים ווייטה" : titleMap[id];
          return (
            '<button type="button" data-id="' +
            id +
            '" aria-label="' +
            esc(titleMap[id]) +
            " · " +
            (known ? "הבנתי" : "טרם הבנתי") +
            '" aria-haspopup="dialog" class="node ' +
            (known ? "done " : "") +
            (id === chosen ? "selected" : "") +
            '" style="--x:' +
            x +
            "px;--y:" +
            y +
            "px;--nw:" +
            Math.floor(len) +
            'px">' +
            skillIcon(id, known) +
            '<span class="caption">' +
            esc(title) +
            "</span></button>"
          );
        })
        .join("");
    $("#tip").textContent = small ? "נגיעה בטריק פותחת את ההסבר" : "לחיצה כפולה על טריק פותחת את ההסבר";
    $("#map").setAttribute(
      "aria-label",
      topic.name + " · " + count(topic) + " מתוך " + topic.ids.length + " טריקים",
    );
    if ($("#showall")) $("#showall").onclick = () => setFilter(false);
  }

  function refresh() {
    renderNav();
    renderMap();
  }
  function setFilter(v) {
    filtered = v;
    $("#filter").setAttribute("aria-pressed", String(v));
    refresh();
  }
  function pick(id) {
    chosen = id;
    root.querySelectorAll(".node").forEach((n) => n.classList.toggle("selected", n.dataset.id === id));
  }
  $("#chapters").onclick = (e) => {
    const b = e.target.closest("[data-topic]");
    if (!b) return;
    const next = topics.find((t) => t.id === b.dataset.topic);
    if (next === topic) return;
    topic = next;
    chosen = "";
    refresh();
    navigate();
    if (!phone()) $(".chapter.active").focus({ preventScroll: true });
  };
  $("#filter").onclick = () => {
    setFilter(!filtered);
    navigate("replace");
  };
  function setWide(wide) {
    host.classList.toggle("wide", wide);
    $("#wide").innerHTML = icon(wide ? "shrink" : "expand");
    $("#wide").title = wide ? "חזרה לתצוגה רגילה" : "הרחבת המפה";
    $("#wide").setAttribute("aria-label", $("#wide").title);
    host.scrollTop = 0;
    renderMap();
  }
  $("#wide").onclick = () => {
    const expand = !host.classList.contains("wide");
    setWide(expand);
    navigate(expand ? "push" : "back");
  };
  $("#field").addEventListener("pointerdown", (e) => {
    let b = e.target.closest("[data-id]");
    if (b) b.dataset.device = e.pointerType;
  });
  $("#field").onclick = (e) => {
    const b = e.target.closest("[data-id]");
    if (!b) return;
    pick(b.dataset.id);
    if (e.detail === 0 || b.dataset.device === "touch" || b.dataset.device === "pen" || phone())
      openSkill(chosen);
  };
  $("#field").ondblclick = (e) => {
    const b = e.target.closest("[data-id]");
    if (b) openSkill(b.dataset.id);
  };
  const dialog = $("#detail"),
    body = $("#content");
  function openSkill(id) {
    if (!ids.includes(id)) return;
    leaving = false;
    current = id;
    if (host.offsetWidth) pick(id);
    detailPane();
    if (!dialog.open) dialog.showModal();
    $("#close").focus({ preventScroll: true });
    navigate();
  }
  function showPane(html) {
    body.innerHTML = html;
    renderMath(body);
    dialog.scrollTop = 0;
  }
  const btn = (text, id, k, extra = "") =>
    '<button class="action ' + extra + '" id="' + id + '">' + icon(k) + text + "</button>";
  const qs = (id) => getPool().filter((q) => q.tricks.includes(id));
  function detailPane() {
    practiceIndex = null;
    let id = current,
      tr = skills[id],
      known = done.has(id),
      skillTopic = topics.find((t) => t.ids.includes(id)),
      branch = skillTopic.subs.find((s) => s.ids.includes(id)),
      len = qs(id).length;
    const section = (k, h, s, extra = "") =>
      '<section class="part ' + extra + '"><h3>' + icon(k) + h + "</h3><div>" + rich(s) + "</div></section>";
    showPane(
      '<div class="pop-top"><div class="crumb">' +
        skillTopic.name +
        "  ·  " +
        branch.name +
        '</div><h2 id="detailname">' +
        rich(tr.name) +
        "</h2></div>" +
        section("target", "מתי משתמשים?", tr.when) +
        section("lamp", "איך זה עובד?", tr.how) +
        section("warn", "מלכודת נפוצה", tr.pitfall, "caution") +
        '<div class="actions">' +
        (coreTypes.has(tr.type) && tr.hasVideo !== false ? btn("סרטון הסבר", "watch", "play") : "") +
        (len ? btn("תרגול (" + len + ")", "practice", "book") : "") +
        "</div>" +
        btn(
          known ? "ביטול הסימון ״הבנתי״" : "הבנתי את הטריק",
          "understand",
          "check",
          "primary " + (known ? "undo" : ""),
        ) +
        '<div id="more">' +
        (len ? '<button data-jump-trick="' + id + '">הצגה בטבלת השאלות</button>' : "") +
        '<button data-gen-trick="' +
        id +
        '">' +
        (window.ALGEBRA_GENERATOR.hasTemplate(id) ? "יצירת שאלה חדשה" : "הנחיה לתרגול עם AI") +
        "</button></div>",
    );
    $("#understand").onclick = () => {
      const value = !done.has(id);
      chosen = "";
      dismiss();
      setUnderstood(id, value);
      announce((value ? "הבנתי · " : "הסימון הוסר · ") + titleMap[id]);
    };
    if ($("#practice")) $("#practice").onclick = () => questionPane(0);
    if ($("#watch")) $("#watch").dataset.watchTrick = id;
  }
  function updateMark() {
    const mark = $("#understand");
    if (!mark) return;
    const known = done.has(current);
    mark.classList.toggle("undo", known);
    mark.innerHTML = icon("check") + (known ? "ביטול הסימון ״הבנתי״" : "הבנתי את הטריק");
  }
  function returnTop() {
    return (
      '<button class="smallnav" id="back">' +
      icon("back") +
      'חזרה לטריק</button><div class="pop-top"><h2 id="detailname">' +
      esc(titleMap[current]) +
      "</h2></div>"
    );
  }
  function questionPane(i) {
    let list = qs(current),
      q = list[i];
    if (!q) return;
    practiceIndex = i;
    showPane(
      returnTop() +
        '<div class="crumb">שאלה ' +
        (i + 1) +
        " מתוך " +
        list.length +
        " · " +
        esc(q.source) +
        '</div><div class="question">' +
        formatQuestion(q) +
        "</div>" +
        "<details><summary>רמז</summary><div>" +
        formatExplanation(q.hint) +
        "</div></details><details><summary>פתרון</summary><div>" +
        formatExplanation(q.solution) +
        "</div></details>" +
        '<div class="actions">' +
        (i > 0 ? btn("הקודמת", "previous", "back") : "<span></span>") +
        (i + 1 < list.length ? '<button class="action" id="next">הבאה ←</button>' : "") +
        "</div>",
    );
    navigate();
    $("#back").onclick = () => {
      detailPane();
      navigate("detail");
    };
    if ($("#previous")) $("#previous").onclick = () => questionPane(i - 1);
    if ($("#next")) $("#next").onclick = () => questionPane(i + 1);
  }
  function dismiss() {
    dialog.close();
    navigate("close");
  }
  $("#close").onclick = dismiss;
  dialog.oncancel = (e) => {
    // Android can deliver Back to a native dialog before traversing history.
    e.preventDefault();
    navigate("back");
  };
  dialog.addEventListener("click", (e) => {
    if (e.target !== dialog) return;
    let r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      dismiss();
  });
  dialog.onclose = () => {
    if (dialog.open) return;
    let id = current;
    showPane("");
    current = "";
    const b = $('.node[data-id="' + id + '"]');
    if (root.activeElement !== input && host.offsetWidth && !leaving)
      (b || $(".chapter.active")).focus({ preventScroll: true });
  };
  const input = $("#search"),
    result = $("#results");
  function clearSearch() {
    result.hidden = true;
    input.value = "";
  }
  function listResults() {
    let v = input.value.trim().toLowerCase();
    result.hidden = !v;
    if (!v) return;
    let hit = ids.filter((id) =>
      (titleMap[id] + " " + skills[id].name + " " + topics.find((t) => t.ids.includes(id)).name)
        .toLowerCase()
        .includes(v),
    );
    result.innerHTML =
      hit
        .map(
          (id) =>
            '<button data-goto="' +
            id +
            '"><span>' +
            esc(titleMap[id]) +
            "</span><small>" +
            topics.find((t) => t.ids.includes(id)).name +
            "</small></button>",
        )
        .join("") || "<p>לא נמצאו טריקים בשם הזה</p>";
  }
  result.onclick = (e) => {
    let id = e.target.closest("[data-goto]")?.dataset.goto;
    if (!id) return;
    topic = topics.find((t) => t.ids.includes(id));
    clearSearch();
    setFilter(false);
    $('.node[data-id="' + id + '"]').scrollIntoView({ block: "center" });
    openSkill(id);
  };
  input.oninput = listResults;
  input.onfocus = listResults;
  document.addEventListener("click", (e) => {
    if (!e.composedPath().includes($(".searchbox"))) result.hidden = true;
  });
  document.addEventListener("keydown", (e) => {
    if (dialog.open || !host.offsetWidth) return;
    if (e.key === "Escape") {
      if (!result.hidden) clearSearch();
      else if (host.classList.contains("wide")) $("#wide").click();
      else pick("");
    }
    if (e.key === "Enter" && root.activeElement === input) {
      e.preventDefault();
      result.querySelector("button")?.click();
    }
  });

  // Close the native dialog before the application's delegated video/table/generator action.
  root.addEventListener("click", (e) => {
    if (!e.target.closest("[data-jump-trick],[data-gen-trick],[data-watch-trick]")) return;
    leaving = true;
    dialog.close();
    if (host.classList.contains("wide")) setWide(false);
  });
  let lastWidth = 0;
  const observer = new ResizeObserver(() => {
    if (host.clientWidth !== lastWidth) {
      lastWidth = host.clientWidth;
      if (lastWidth) refresh();
    }
  });
  observer.observe(host);
  root.querySelector('link[href*="skill-tree.css"]').addEventListener("load", refresh);
  window.addEventListener("resize", renderMap);
  window.addEventListener("load", () => {
    refresh();
    if (dialog.open) renderMath(body);
  });
  return {
    root,
    refresh,
    openSkill,
    screen() {
      return {
        topic: topic.id, filtered, wide: host.classList.contains("wide"),
        skill: dialog.open ? current : null,
        practice: dialog.open ? practiceIndex : null,
      };
    },
    restore(view) {
      if (dialog.open && !view.skill) dialog.close();
      topic = topics.find((t) => t.id === view.topic) || topic;
      if (!topic.ids.includes(chosen)) chosen = "";
      if (view.wide !== host.classList.contains("wide")) setWide(view.wide);
      setFilter(view.filtered);
      if (view.skill && ids.includes(view.skill)) {
        openSkill(view.skill);
        if (view.practice !== null) questionPane(view.practice);
      }
    },
    update(understood, midterm) {
      topics = branches.filter((t) => !midterm || coreTypes.has(t.id));
      ids = topics.flatMap((t) => t.ids);
      done = new Set(ids.filter((id) => understood[id]));
      if (!topics.includes(topic)) {
        topic = topics[1];
        chosen = "";
      }
      if (dialog.open && !ids.includes(current)) dialog.close();
      $("#scope").textContent = midterm ? "בוחן אמצע" : "כל החומר";
      $(".linehead").textContent = midterm ? "נושאי הבוחן" : "נושאי הקורס";
      $("#chapters").setAttribute("aria-label", $(".linehead").textContent);
      refresh();
      updateMark();
      if (!result.hidden) listResults();
    },
  };
};
