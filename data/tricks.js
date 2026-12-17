// מילון סוגי השאלות, תתי-הסוגים והטריקים באלגברה ליניארית (עד מרחב שורה + בונוס)
window.ALGEBRA_TAXONOMY = {
  types: [
    {
      id: "complex_poly",
      name: "מספרים מרוכבים ופולינומים",
      shortName: "מרוכבים ופולינומים",
      color: "#6366f1",
      bg: "rgba(99, 102, 241, 0.12)",
      isMidtermCore: true,
      subtypes: [
        { id: "c_conj_real_imag", name: "הוכחות צמוד, ממשי ומדומה טהור" },
        { id: "c_polar_roots", name: "הצגה קוטבית, דה-מואבר ושורשים" },
        { id: "c_equations", name: "משוואות מרוכבות וטריקים אלגבריים" },
        { id: "c_polynomials", name: "פולינומים מעל $\\mathbb{R}$ ו-$\\mathbb{C}$", plainName: "פולינומים מעל R ו-C" }
      ]
    },
    {
      id: "matrices",
      name: "מטריצות ופעולות על מטריצות",
      shortName: "מטריצות",
      color: "#0ea5e9",
      bg: "rgba(14, 165, 233, 0.12)",
      isMidtermCore: true,
      subtypes: [
        { id: "m_trace_sym", name: "עקבה ($\\operatorname{tr}$), סימטריות ואנטי-סימטריות", plainName: "עקבה (tr), סימטריות ואנטי-סימטריות" },
        { id: "m_mult_counter", name: "כפל מטריצות, התחלפות ומחלקי אפס" }
      ]
    },
    {
      id: "linear_systems",
      name: "מערכות משוואות ליניאריות ודרגה",
      shortName: "מערכות משוואות",
      color: "#10b981",
      bg: "rgba(16, 185, 129, 0.12)",
      isMidtermCore: true,
      subtypes: [
        { id: "s_parametric", name: "דירוג מערכת פרמטרית וניתוח מקרי קצה" },
        { id: "s_theory_rank", name: "שאלות תאורטיות על דרגה ומרחב פתרונות" }
      ]
    },
    {
      id: "vector_spaces",
      name: "מרחבים וקטוריים ותתי-מרחבים",
      shortName: "מרחבים וקטוריים",
      color: "#f59e0b",
      bg: "rgba(245, 158, 11, 0.12)",
      isMidtermCore: true,
      subtypes: [
        { id: "v_subspace_check", name: "בדיקת תת-מרחב (הוכחה מול הפרכה)" },
        { id: "v_special_ops", name: "תכונות מיוחדות, חיתוך ופעולות חדשות" }
      ]
    },
    {
      id: "span_dep_row",
      name: "פרישה, תלות ליניארית ומרחב שורה",
      shortName: "פרישה, תלות ושורה",
      color: "#ec4899",
      bg: "rgba(236, 72, 153, 0.12)",
      isMidtermCore: true,
      subtypes: [
        { id: "r_row_equiv", name: "שקילות שורה ומרחב שורה" },
        { id: "r_span_dep", name: "תלות, אי-תלות ליניארית ופרישה" },
        { id: "r_block_rank", name: "דרגת מטריצות בלוקים ומכפלות" }
      ]
    },
    {
      id: "advanced_bonus",
      name: "בסיס, ממד, העתקות ולכסינות (מחוץ לאמצע)",
      shortName: "מתקדם (מחוץ לאמצע)",
      color: "#8b5cf6",
      bg: "rgba(139, 92, 246, 0.12)",
      isMidtermCore: false,
      subtypes: [
        { id: "a_linear_maps", name: "גרעין, תמונה, ע\"ע ולכסינות" }
      ]
    }
  ],

  tricks: {
    // --- 1. מרוכבים ופולינומים ---
    "conj_criterion": {
      name: "קריטריון הצמוד (ממשי / מדומה טהור)",
      type: "complex_poly",
      subtype: "c_conj_real_imag",
      when: "כשמבקשים להוכיח שביטוי מרוכב הוא ממשי או מדומה טהור.",
      how: "מספר $u$ ממשי $\\iff \\bar{u} = u$; מדומה טהור $\\iff \\bar{u} = -u$ (לעיתים גם בודקים $u \\neq 0$ לפי ההגדרה, אך באלגברה 1/מ גם 0 נחשב מדומה טהור).",
      pitfall: "לא לפתוח מיד ל-$x+iy$ אם אפשר פשוט להצמיד את כל השבר בשורה אחת!"
    },
    "unit_circle_inv": {
      name: "טריק מעגל היחידה ($|z|=1 \\implies \\frac{1}{z}=\\bar{z}$)",
      plainName: "טריק מעגל היחידה (\u2066|z| = 1\u2069)",
      type: "complex_poly",
      subtype: "c_conj_real_imag",
      when: "כשנתון $|z| = 1$ או $|w_i| = r$ ויש $1/z$ או $z$ במכנה.",
      how: "מ-$|z|^2 = z\\bar{z}$ מקבלים $\\frac{1}{z} = \\frac{\\bar{z}}{|z|^2}$. בפרט עבור $|z|=1$ מתקיים $1/z = \\bar{z}$, ולכן $|\\sum 1/z_i| = |\\sum \\bar{z}_i| = |\\overline{\\sum z_i}| = |\\sum z_i|$.",
      pitfall: "לזכור להשתמש ב-$|\\bar{u}| = |u|$ בסוף המעבר."
    },
    "mod_sq_identity": {
      name: "זהות $|z|^2 = z\\bar{z}$ והכפלה בצמוד",
      plainName: "זהות מודול בריבוע והכפלה בצמוד",
      type: "complex_poly",
      subtype: "c_conj_real_imag",
      when: "בביטויים עם ערך מוחלט בריבוע, חלק ממשי/מדומה של מנה, או אי-שוויונות כמו $\\operatorname{Re}(w) \\ge 0$.",
      how: "כותבים $|z-a|^2 = (z-a)(\\bar{z}-\\bar{a})$, או מכפילים מונה ומכנה בצמוד המכנה כדי להפוך את המכנה לממשי חיובי $|v|^2$.",
      pitfall: "להיזהר מסימן מינוס כשמחשבים $\\operatorname{Re}(u\\bar{v}) = \\operatorname{Re}(u)\\operatorname{Re}(v) + \\operatorname{Im}(u)\\operatorname{Im}(v)$."
    },
    "polar_demoivre": {
      name: "הצגה קוטבית ודה-מואבר",
      type: "complex_poly",
      subtype: "c_polar_roots",
      when: "כשמופיעות חזקות גבוהות ($z^{100}, (1+i)^{17}$) או תנאי מינימלי לממשי/מדומה טהור של $w^n$.",
      how: "ממירים ל-$r\\,\\operatorname{cis}\\theta$, מפעילים $(r\\operatorname{cis}\\theta)^n = r^n\\operatorname{cis}(n\\theta)$, ובודקים מתי $n\\theta$ כפולה של $180^\\circ$ (ממשי) או $90^\\circ + 180^\\circ k$ (מדומה טהור).",
      pitfall: "לוודא שהזווית ברביע הנכון! למשל $-1+i$ הוא ב-$135^\\circ$, לא ב-$-45^\\circ$."
    },
    "nth_roots_arg": {
      name: "שורשים $n$-יים, ארגומנטים ומספר ערכים",
      plainName: "שורשים n-יים, ארגומנטים ומספר ערכים",
      type: "complex_poly",
      subtype: "c_polar_roots",
      when: "משוואות מהצורה $z^n = w$ או ביטויים כמו $z_1^{1/3} \\cdot z_2^{1/2}$ ומציאת ארגומנטים ב-$[0^\\circ, 360^\\circ)$.",
      how: "שורשים $n$-יים הם $r^{1/n}\\operatorname{cis}\\left(\\frac{\\theta + 360^\\circ k}{n}\\right)$ עבור $k=0,\\dots,n-1$. במכפלת שורשים מסדרים $m,n$ בודקים את כל צירופי הארגומנטים מודולו $360^\\circ$.",
      pitfall: "ב-$z_1^{1/3}\\cdot z_2^{1/2}$ מקבלים $3\\times 2 = 6$ ערכים שונים (כי $\\gcd(3,2)=1$), אך חשוב לבדוק אם יש חזרות מודולו $360^\\circ$."
    },
    "arg_mult_trick": {
      name: "כפל מספרים לחישוב סכום ארגומנטים",
      type: "complex_poly",
      subtype: "c_polar_roots",
      when: "כשצריך לחשב $\\arg(z_1) + \\arg(z_2) - \\arg(z_3)$ ללא מחשבון.",
      how: "משתמשים ב-$\\arg(z_1)+\\arg(z_2)-\\arg(z_3) \\equiv \\arg\\left(\\frac{z_1 z_2}{z_3}\\right) \\pmod{360^\\circ}$, מכפילים ומחלקים אלגברית ומקבלים זווית מוכרת (כמו $45^\\circ$ או $90^\\circ$).",
      pitfall: "לעקוב אחרי הרביע של כל מספר כדי לא לפספס סיבוב של $360^\\circ$."
    },
    "roots_of_unity": {
      name: "שורשי יחידה ומחזוריות חזקות",
      type: "complex_poly",
      subtype: "c_polar_roots",
      when: "כשמופיעים שורשי $z^n = 1$ בחזקות ענקיות (כמו $w_1^{1991} + w_2^{1991} + w_3^{1991}$).",
      how: "מצמצמים מעריכים מודולו $n$ כי $w^n = 1$. אם $n \\nmid k$ אז $\\sum w_j^k = 0$ (סדרה הנדסית), ואם $n \\mid k$ אז הסכום הוא $n$.",
      pitfall: "לזכור לבדוק שארית חלוקה ב-3 (סכום ספרות!)."
    },
    "geom_factor": {
      name: "פירוק לגורמים / סדרה הנדסית",
      type: "complex_poly",
      subtype: "c_equations",
      when: "במשוואות פולינומיות סימטריות כמו $1 - z + z^2 - z^3 = 0$ או $z^2 - z^3 + z^4 - z^5 = 0$.",
      how: "מוציאים גורם משותף בקבוצות: $(1-z) + z^2(1-z) = (1-z)(1+z^2) = 0$, או כופלים ב-$(1+z)$ לקבלת $1 - z^4 = 0$.",
      pitfall: "אם כופלים בגורם חדש כמו $(1+z)$, חייבים לפסול בסוף את השורש הזר $z=-1$."
    },
    "real_imag_split": {
      name: "הפרדה ל-$z = x + iy$ או הצמדת משוואה",
      plainName: "הפרדה לממשי ומדומה או הצמדת משוואה",
      type: "complex_poly",
      subtype: "c_equations",
      when: "במשוואה שמערבת גם $z$ וגם $\\bar{z}$ או $|z|$ (כמו $z^2 + |z|^2 + 2im = 8n^2$ או $(z+2\\bar{z})^3 = 1$).",
      how: "או שמציבים $z = x+iy$ ומשווים חלק ממשי ומדומה, או שפותרים קודם עבור $w = z+2\\bar{z}$ ואז מצמידים לקבלת מערכת 2×2 ב-$z$ ו-$\\bar{z}$.",
      pitfall: "במשוואה עם $|z|^2$, לשים לב ש-$x,y$ חייבים להיות ממשיים (לכן $x^2 \\ge 0$)."
    },
    "poly_conj_vieta": {
      name: "פולינומים: שורשים צמודים, וייטה וריבוי",
      type: "complex_poly",
      subtype: "c_polynomials",
      when: "שאלות על שורשים של פולינום (ממשי או מרוכב), קיום שורש ממשי, או ריבוי שורש.",
      how: "אם המקדמים ממשיים — שורשים לא ממשיים באים בזוגות צמודים $z,\\bar{z}$ ומכפלתם $|z|^2 > 0$ (משתלב עם וייטה!). אם יש מקדם לא ממשי ($+i$) — הצמוד **אינו** בהכרח שורש! ריבוי $k$: $x_0$ שורש של $f, f', \\dots, f^{(k-1)}$.",
      pitfall: "בדיקה ראשונה: האם כל המקדמים ממשיים? אם לא, משפט השורשים הצמודים לא חל!"
    },

    // --- 2. מטריצות ---
    "trace_tricks": {
      name: "טריקים עם עקבה ($\\operatorname{tr}(AB)=\\operatorname{tr}(BA)$, $\\operatorname{tr}(AA^T)=0$)",
      plainName: "טריקים עם עקבה (ציקליות ו-\u2066AAᵀ = 0\u2069)",
      type: "matrices",
      subtype: "m_trace_sym",
      when: "בשאלות עם עקבה, $AB - BA$, או $AA^T = 0$ / $\\operatorname{tr}(AA^T) = 0$.",
      how: "משתמשים ב-$\\operatorname{tr}(AB) = \\operatorname{tr}(BA)$, ובזהות המפתח $\\operatorname{tr}(AA^T) = \\sum_{i,j} a_{ij}^2$. מעל $\\mathbb{R}$ סכום ריבועים הוא 0 $\\iff A = 0$.",
      pitfall: "מעל $\\mathbb{C}$ זה **לא נכון**! דוגמה נגדית: $A = \\begin{pmatrix}1 & i\\\\0 & 0\\end{pmatrix}$ מקיימת $AA^T = 0$."
    },
    "trace_2x2_scalar": {
      name: "מטריצה $2\\times 2$ עם עקבה $0$ גוררת $A^2$ סקלרית",
      plainName: "מטריצה \u20662×2\u2069 עם עקבה 0 גוררת \u2066A²\u2069 סקלרית",
      type: "matrices",
      subtype: "m_trace_sym",
      when: "מטריצה $2\\times 2$ עם $a+d=0$ (או $AB-BA$ שהיא תמיד בעלת עקבה 0).",
      how: "כותבים $A = \\begin{pmatrix}a & b\\\\c & -a\\end{pmatrix}$ ומכפילים: $A^2 = (a^2+bc)I_2$. מטריצה סקלרית מתחלפת עם כל מטריצה $C$!",
      pitfall: "נכון רק לסדר $2\\times 2$ (בעצם מקרה פרטי של קיילי-המילטון)."
    },
    "transpose_sym": {
      name: "חוקי שחלוף $(AB)^T = B^T A^T$ וסימטריות",
      plainName: "חוקי שחלוף וסימטריות / אנטי-סימטריות",
      type: "matrices",
      subtype: "m_trace_sym",
      when: "הוכחה שמטריצה היא סימטרית ($C^T = C$) או אנטי-סימטרית ($C^T = -C$).",
      how: "מחשבים $C^T$ באמצעות $(AB)^T = B^T A^T$ ו-$(A\\pm B)^T = A^T \\pm B^T$, ומציבים את נתוני הסימטריות/התחלפות.",
      pitfall: "מכפלת שתי מטריצות (אנטי-)סימטריות היא סימטרית **רק אם הן מתחלפות** ($AB = BA$)."
    },
    "matrix_alg_mult": {
      name: "כפל משמאל/מימין במשוואה מטריצית",
      type: "matrices",
      subtype: "m_mult_counter",
      when: "משוואות בין מטריצות כמו $AB = 2A, BA = B$ או $A \\cdot M = 0$ עם אנטי-סימטרית.",
      how: "כופלים משמאל/מימין במטריצה מתאימה ומשתמשים באסוציאטיביות: $B(AB) = B(2A) \\Rightarrow (BA)B = 2(BA) \\Rightarrow B^2 = 2B$.",
      pitfall: "כפל מטריצות אינו קומוטטיבי ואסור לצמצם מטריצה שאינה הפיכה!"
    },
    "row_col_zero_mult": {
      name: "מבנה שורות ועמודות בכפל $AB$",
      plainName: "מבנה שורות ועמודות בכפל מטריצות",
      type: "matrices",
      subtype: "m_mult_counter",
      when: "נתון על שורת אפסים / עמודת אפסים / שורות זהות ב-$A$ או $B$ ושואלים על $AB$ או $BA$.",
      how: "שורה $i$ של $AB$ היא (שורה $i$ של $A$)$\\cdot B$. לכן שורת אפסים (או שורות זהות) ב-$A$ נשמרת ב-$AB$ (ולא בהכרח ב-$BA$!). עמודה $j$ של $AB$ היא $A\\cdot$(עמודה $j$ של $B$).",
      pitfall: "לא להתבלבל בין $AB$ ל-$BA$ ובין שורות לעמודות!"
    },
    "matrix_counterexamples": {
      name: "ארסנל דוגמאות נגדיות במטריצות",
      type: "matrices",
      subtype: "m_mult_counter",
      when: "שאלות נכון/לא נכון על $A^2 = B^2$, צמצום $AB = AC$, $\\operatorname{rank}(A^2)$, מכפלת משולשות.",
      how: "מחזיקים בכיס: נילפוטנטית $N=\\begin{pmatrix}0&1\\\\0&0\\end{pmatrix}$ ($N^2=0$ אבל $N\\neq 0$), מחלקי אפס $\\begin{pmatrix}1&0\\\\0&0\\end{pmatrix}\\begin{pmatrix}0&0\\\\0&1\\end{pmatrix}=0$, והתחלפות חלקית.",
      pitfall: "תמיד לבדוק שכל תנאי השאלה מתקיימים בדוגמה הנגדית (למשל שכל המטריצות שונות מ-0)."
    },

    // --- 3. מערכות משוואות ---
    "gauss_param_cases": {
      name: "דירוג גאוס פרמטרי וניתוח מקרי קצה",
      type: "linear_systems",
      subtype: "s_parametric",
      when: "מערכת משוואות עם פרמטרים ($k, m, a, b, \\alpha, \\beta$) שבה מבקשים מתי יש פתרון יחיד / אינסוף / אין פתרון.",
      how: "מדרגים מטריצה מורחבת **בלי לחלק בביטוי שיכול להתאפס**. מאתרים את כל הערכים שמאפסים איברים מובילים ומציבים כל ערך קצה בנפרד במטריצה!",
      pitfall: "אסור לחלק ב-$(k-1)$ בלי לפצל מקרה $k=1$!"
    },
    "rouche_capelli_dof": {
      name: "רושה-קפלי, דרגות חופש ופתרון כללי",
      type: "linear_systems",
      subtype: "s_parametric",
      when: "קביעת קיום פתרון, מספר דרגות חופש, כתיבת פתרון כללי, או תנאי נוסף (כמו $y=2$ או $x=1$).",
      how: "אין פתרון $\\iff r(A) < r(A|b)$. פתרון יחיד $\\iff r(A)=r(A|b)=n$. אינסוף פתרונות $\\iff r(A)=r(A|b) < n$, ומספר דרגות החופש הוא $n - r(A)$. (ולעולם אין \"בדיוק שני פתרונות\" מעל $\\mathbb{R}$!).",
      pitfall: "אם $m < n$ (פחות משוואות מנעלמים) — לעולם אין פתרון יחיד!"
    },
    "rank_m_n_theory": {
      name: "יחסי $m, n, r$ במערכות $Ax = b$",
      plainName: "יחסי m, n, r במערכות משוואות",
      type: "linear_systems",
      subtype: "s_theory_rank",
      when: "שאלות תאורטיות: \"לכל $b \\in \\mathbb{R}^m$ יש פתרון\", \"אין פתרון ל-$b_1$ ואינסוף ל-$b_2$\".",
      how: "קיום פתרון לכל $b\\in\\mathbb{R}^m \\iff r(A) = m$. פתרון יחיד להומוגנית $\\iff r(A) = n$. אין פתרון ל-$b_1 \\Rightarrow r < m$; אינסוף ל-$b_2 \\Rightarrow r < n$.",
      pitfall: "לא להניח ש-$A$ ריבועית אלא אם כתוב במפורש $n\\times n$!"
    },
    "affine_col_combo": {
      name: "צירוף אפיני של פתרונות / קריאת עמודות $A$",
      plainName: "צירוף אפיני של פתרונות / קריאת עמודות",
      type: "linear_systems",
      subtype: "s_theory_rank",
      when: "צירוף ליניארי של פתרונות של $Ax=b$ (כמו $3v_1-4v_2+2v_3$), או מערכת שבה $b$ הוא הפרש עמודות של $A$.",
      how: "אם $Av_i = b$ אז $A(\\sum \\alpha_i v_i) = (\\sum \\alpha_i)b$, ולכן זה פתרון $\\iff \\sum \\alpha_i = 1$. אם $b = C_2 - C_n$, אז $x = e_2 - e_n$ הוא פתרון מיידי!",
      pitfall: "לא לשכוח לבדוק שסכום המקדמים הוא בדיוק 1 (ולא 0)."
    },

    // --- 4. מרחבים וקטוריים ---
    "zero_vec_check": {
      name: "בדיקת וקטור האפס (פוסל מהיר לתת-מרחב)",
      type: "vector_spaces",
      subtype: "v_subspace_check",
      when: "הבדיקה הראשונה בכל שאלת \"האם $U$ תת-מרחב?\".",
      how: "מציבים את איבר האפס של המרחב ($0, (0,0,0), O_{n\\times n}, p(x)\\equiv 0$). אם הוא לא מקיים את התנאי (למשל $a+b=2c+1$, $AB-A=I$, $f(2)<f(3)$, $\\operatorname{rank}=4$) — נפסל מיד!",
      pitfall: "אם $0 \\in U$ זה **לא** מספיק — חייבים להמשיך לבדוק סגירות לחיבור ולכפל בסקלר."
    },
    "sum_of_squares_trick": {
      name: "סכום ריבועים שווה $0$ מעל $\\mathbb{R}$ (מערכת הומוגנית)",
      plainName: "סכום ריבועים שווה 0 מעל R (מערכת הומוגנית)",
      type: "vector_spaces",
      subtype: "v_subspace_check",
      when: "תנאי תת-מרחב שנראה ריבועי כמו $(a+b)^2 + (c+d)^2 + (b+c)^2 = 0$ מעל $\\mathbb{R}$.",
      how: "מעל $\\mathbb{R}$, סכום ריבועים שווה 0 אם ורק אם **כל בסיס שווה 0 בנפרד**! זה הופך למערכת ליניארית הומוגנית ולכן תמיד תת-מרחב!",
      pitfall: "טריק קלאסי להפיל סטודנטים שחושבים \"יש ריבוע אז לא ליניארי\"."
    },
    "subspace_closure": {
      name: "הוכחת סגירות (חיבור + כפל בסקלר)",
      type: "vector_spaces",
      subtype: "v_subspace_check",
      when: "תנאים ליניאריים הומוגניים: $AX = XB$, $p(3)=p(7)$, $f''=f$, $g(x)=g(x+2)$, אוסף $b$ שעבורם יש פתרון.",
      how: "מראים 3 תכונות: (1) $0 \\in U$, (2) אם $u,v\\in U$ אז $u+v\\in U$, (3) אם $u\\in U, \\alpha\\in\\mathbb{R}$ אז $\\alpha u\\in U$.",
      pitfall: "לכתוב את ההוכחה עבור שני איברים **כלליים** $u,v \\in U$, לא בדוגמה מספרית."
    },
    "subspace_counterexample": {
      name: "הפרכת תת-מרחב (חיבור / כפל בסקלר)",
      type: "vector_spaces",
      subtype: "v_subspace_check",
      when: "תנאים לא-ליניאריים שבהם $0 \\in U$: ערך מוחלט $|a+b|$, $\\sin x$, $A^2=0$, $\\operatorname{rank}(X)\\le 2$, מטריצות מדורגות, $ab=ac$, פולינומים עם שורש ממשי.",
      how: "מוצאים שני איברים $u,v \\in U$ כך ש-$u+v \\notin U$ (למשל $E_{11}+E_{22}$ לדרגה/נילפוטנטיות, או $x+1$ ו-$x^2$ לשורש ממשי), או סקלר $\\alpha$ כך ש-$\\alpha u \\notin U$ (למשל $\\alpha=-1$ לערך מוחלט).",
      pitfall: "בדוגמה נגדית חייבים להראות בפירוש ש-$u\\in U$, ש-$v\\in U$, וש-$u+v \\notin U$."
    },
    "polarization_trick": {
      name: "טריק פולריזציה: $(A+B)^2 = 0 \\implies AB = -BA$",
      plainName: "טריק פולריזציה: \u2066(A+B)² = 0\u2069 גורר \u2066AB = -BA\u2069",
      type: "vector_spaces",
      subtype: "v_special_ops",
      when: "נתון תת-מרחב $V$ של מטריצות כך שלכל $A \\in V$ מתקיים $A^2 = 0$.",
      how: "מסגירות לחיבור $A+B \\in V$, לכן $0 = (A+B)^2 = A^2 + AB + BA + B^2 = AB + BA \\Rightarrow AB = -BA$.",
      pitfall: "זכרו ש-$(A+B)^2 = A^2 + AB + BA + B^2$ (ולא $2AB$!)."
    },
    "custom_ops_axioms": {
      name: "בדיקת 8 אקסיומות בפעולות חדשות ($\\oplus, \\odot$)",
      plainName: "בדיקת 8 אקסיומות בפעולות חדשות",
      type: "vector_spaces",
      subtype: "v_special_ops",
      when: "מגדירים על $\\mathbb{R}^2$ פעולות חיבור וכפל בסקלר לא סטנדרטיות.",
      how: "בודקים את כל האקסיומות (בפרט מציאת איבר האפס החדש $\\vec{0}_V$, נגדי, ושני חוקי הפילוג $\\alpha(u\\oplus v)$ ו-$(\\alpha+\\beta)u$). לרוב מחפשים אם יש הזזה $(x,y) \\mapsto (x+1, y)$.",
      pitfall: "איבר האפס החדש אינו חייב להיות $(0,0)$! במקרה $(x+x'+1, y+y')$ איבר האפס הוא $(-1, 0)$."
    },
    "subspace_sum_inter": {
      name: "חיתוך, סכום וסכום ישר של תתי-מרחבים",
      type: "vector_spaces",
      subtype: "v_special_ops",
      when: "מציאת $U\\cap W$, או הוכחה/הפרכה של $V_1\\cap(V_2+V_3)=\\{0\\}$, $U_1+U_2=\\mathbb{R}^3$, $V=U\\oplus W$, משלים של $U\\cap W$.",
      how: "לחיתוך פותרים את שתי המשוואות יחד. להפרכות על סכום/חיתוך — משתמשים ב-3 ישרים שונים במישור ($\\operatorname{Sp}\\{(1,0)\\}, \\operatorname{Sp}\\{(0,1)\\}, \\operatorname{Sp}\\{(1,1)\\}$)!",
      pitfall: "איחוד או משלים של תתי-מרחבים כמעט אף פעם אינו תת-מרחב (רק אם אחד מוכל בשני)."
    },

    // --- 5. פרישה, תלות ומרחב שורה ---
    "row_equiv_rref": {
      name: "שקילות שורה $\\iff$ אותו מרחב שורה $\\iff$ אותה RREF",
      plainName: "שקילות שורה, מרחב שורה וצורה קנונית (RREF)",
      type: "span_dep_row",
      subtype: "r_row_equiv",
      when: "שואלים האם שתי מטריצות שקולות שורה (או לאילו פרמטרים $a,b,c,t$ הן שקולות שורה).",
      how: "מדרגים את שתי המטריצות לצורה קנונית (RREF) ומשווים! שתי מטריצות מאותו סדר שקולות שורה $\\iff$ יש להן אותה צורה קנונית $\\iff$ יש להן אותו מרחב שורה.",
      pitfall: "אותה דרגה **לא** מספיקה לשקילות שורה! (דוגמה: $\\begin{pmatrix}1&0\\\\0&0\\end{pmatrix}$ ו-$\\begin{pmatrix}0&1\\\\0&0\\end{pmatrix}$)."
    },
    "rref_classification": {
      name: "מיון צורות קנוניות (RREF) לפי מיקום מובילים",
      type: "span_dep_row",
      subtype: "r_row_equiv",
      when: "\"מצא את כל המטריצות $3\\times 3$ בצורתן הקנונית\".",
      how: "ממיינים לפי דרגה $r \\in \\{0,1,2,3\\}$ ולפי בחירת $r$ עמודות מובילות מתוך 3 ($\\binom{3}{0}+\\binom{3}{1}+\\binom{3}{2}+\\binom{3}{3} = 8$ תבניות!).",
      pitfall: "לזכור שבעמודה של מוביל כל שאר האיברים הם 0, ושמאלה מהמוביל הכל 0."
    },
    "lin_dep_def_span": {
      name: "הגדרת תלות ליניארית, פרישה והעברת אגפים",
      type: "span_dep_row",
      subtype: "r_span_dep",
      when: "בדיקת $v \\in \\operatorname{Sp}\\{v_1,v_2\\}$, שאלות על $\\operatorname{Sp}\\{u,v\\}=\\operatorname{Sp}\\{u+w,v+w\\}$, תלות של $v_1+v_2, v_1+v_3, v_2+v_3$, או הוספת וקטור מחוץ ל-span.",
      how: "כותבים $\\sum \\alpha_i v_i = 0$ ומנתחים את מערכת המקדמים (או מעבירים אגפים ב-$u+w = \\alpha u + \\beta v$). להפרכות: זכרו ש-3 וקטורים במישור תמיד תלויים גם אם כל זוג בלתי תלוי!",
      pitfall: "תלות של $\\{v_1,\\dots,v_n\\}$ אומרת שקיים וקטור שהוא צירוף של **הקודמים** לו (או של השאר), לא בהכרח של **הבאים אחריו** (אלא אם כולם שונים מאפס? עדיין לא — מה אם $v_1, v_2$ תלויים ו-$v_3$ בלתי תלוי? ב-$\\{v_1,v_2,v_3\\}$ דווקא $v_1$ הוא צירוף של $v_2$, אבל מה אם $v_n$ הוא היחיד שתלוי בקודמים? אז אף אחד אינו צירוף של הבאים אחריו!)."
    },
    "a_at_dep_trick": {
      name: "טריק תלות בין $A$ ל-$A^T$ (גורר $\\lambda^2 = 1$)",
      plainName: "טריק תלות בין A ל-\u2066Aᵀ\u2069 (סימטרית או אנטי-סימטרית)",
      type: "span_dep_row",
      subtype: "r_span_dep",
      when: "נתון ש-$A$ ו-$A^T$ תלויות ליניארית מעל $\\mathbb{R}$.",
      how: "אם $A=0$ אז היא גם סימטרית וגם אנטי-סימטרית. אחרת $A^T = \\lambda A$, משחלפים שוב: $A = (A^T)^T = \\lambda A^T = \\lambda^2 A \\Rightarrow \\lambda^2 = 1 \\Rightarrow \\lambda = \\pm 1$.",
      pitfall: "לא לשכוח לטפל בנפרד במקרה $A = 0$!"
    },
    "block_matrix_rank": {
      name: "דרגת מטריצות בלוקים ופעולות על בלוקים",
      type: "span_dep_row",
      subtype: "r_block_rank",
      when: "חישוב $\\operatorname{rank}$ של מטריצת בלוקים עם $A, A^T, O, I_4$.",
      how: "מבצעים פעולות שורה/עמודה על בלוקים שלמים (למשל $R_3 \\leftarrow R_3 - R_1$) כדי לאפס בלוקים. לבלוק אלכסוני $\\operatorname{diag}(B_1, B_2)$: הדרגה היא סכום הדרגות! ובפרט $\\operatorname{rank}(A^T) = \\operatorname{rank}(A)$.",
      pitfall: "במטריצה $\\begin{pmatrix}I_4 & A\\\\A^T & O\\end{pmatrix}$, מאפסים את $A^T$ בעזרת $I_4$ ומקבלים $\\operatorname{rank} = 4 + \\operatorname{rank}(-A^T A)$, ומעל $\\mathbb{R}$ מתקיים $\\operatorname{rank}(A^T A) = \\operatorname{rank}(A)$!"
    },

    // --- 6. מתקדם (מחוץ לאמצע) ---
    "linear_map_diag": {
      name: "גרעין, תמונה, ערכים עצמיים ולכסינות",
      type: "advanced_bonus",
      subtype: "a_linear_maps",
      when: "שאלות המשך מחומר סוף הקורס: העתקה ליניארית $T$, פולינום אופייני ולכסון $P^{-1}AP=D$.",
      how: "לגרעין פותרים $T(v)=0$, לתמונה מדרגים את מטריצת המקדמים. ללכסון מוצאים שורשי $\\det(A-\\lambda I)=0$ ומשווים ריבוי אלגברי לגיאומטרי.",
      pitfall: "מוסתר אוטומטית כשמתג 'חומר אמצע בלבד' פעיל."
    }
  }
};
