// מחולל שאלות אלגברה חדשות מבוסס טריקים (בנייה מהסוף להתחלה + פתרון מלא מחושב אוטומטית)
window.ALGEBRA_GENERATOR = (function () {
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }
  function gcd(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { const t = b; b = a % b; a = t; }
    return a;
  }
  function fmtLin(coeff, varName, isFirst) {
    if (coeff === 0) return "";
    const abs = Math.abs(coeff);
    const sign = coeff < 0 ? (isFirst ? "-" : " - ") : (isFirst ? "" : " + ");
    const num = abs === 1 && varName ? "" : String(abs);
    return `${sign}${num}${varName}`;
  }
  function fmtExpr(a, b, c, vars) {
    let parts = [];
    const vals = [a, b, c];
    for (let i = 0; i < vals.length; i++) {
      if (vals[i] !== 0) parts.push(fmtLin(vals[i], vars[i], parts.length === 0));
    }
    return parts.length ? parts.join("") : "0";
  }

  const templates = [
    // 1. מעגל היחידה / רדיוס קבוע
    {
      id: "gen_unit_circle",
      title: "סכום הופכיים על מעגל ברדיוס קבוע",
      type: "complex_poly",
      subtype: "c_conj_real_imag",
      tricks: ["unit_circle_inv"],
      generate() {
        const n = pick([5, 6, 7, 8, 10]);
        const r = pick([2, 3, 4, 5]);
        const k = randInt(1, 5);
        const S = k * r * r;
        const ans = k;
        return {
          title: `סכום הופכיים על מעגל (רדיוס ${r})`,
          type: this.type,
          subtype: this.subtype,
          tricks: this.tricks,
          question: `יהיו $w_1, w_2, \\dots, w_{${n}}$ מספרים מרוכבים המקיימים $|w_i| = ${r}$ לכל $1\\le i\\le ${n}$. נתון גם כי $|w_1 + w_2 + \\dots + w_{${n}}| = ${S}$.\nחשב את ערך הביטוי:\n$$\\left|\\frac{1}{w_1} + \\frac{1}{w_2} + \\dots + \\frac{1}{w_{${n}}}\\right|$$`,
          hint: `לכל $i$ מתקיים $|w_i|^2 = ${r*r}$, ולכן $\\frac{1}{w_i} = \\frac{\\bar{w}_i}{${r*r}}$.`,
          solution: `מאחר ש-$|w_i| = ${r}$, מתקיים $w_i \\bar{w}_i = |w_i|^2 = ${r*r}$, ומכאן $\\frac{1}{w_i} = \\frac{\\bar{w}_i}{${r*r}}$.\nנציב בביטוי:\n$$\\left|\\sum_{i=1}^{${n}} \\frac{1}{w_i}\\right| = \\frac{1}{${r*r}}\\left|\\sum_{i=1}^{${n}} \\bar{w}_i\\right| = \\frac{1}{${r*r}}\\left|\\overline{\\sum_{i=1}^{${n}} w_i}\\right| = \\frac{1}{${r*r}}\\left|\\sum_{i=1}^{${n}} w_i\\right| = \\frac{${S}}{${r*r}} = ${ans}$$`
        };
      }
    },

    // 2. דה-מואבר: חזקה מינימלית לממשי ומדומה טהור
    {
      id: "gen_demoivre_min",
      title: "חזקה מינימלית לממשי ולמדומה טהור",
      type: "complex_poly",
      subtype: "c_polar_roots",
      tricks: ["polar_demoivre"],
      generate() {
        const cases = [
          { expr: "\\sqrt{3}+i", deg: 30, nReal: 6, nImag: 3 },
          { expr: "1+i", deg: 45, nReal: 4, nImag: 2 },
          { expr: "1+\\sqrt{3}i", deg: 60, nReal: 3, nImag: null },
          { expr: "-1+\\sqrt{3}i", deg: 120, nReal: 3, nImag: null },
          { expr: "-1+i", deg: 135, nReal: 4, nImag: 2 },
          { expr: "-\\sqrt{3}+i", deg: 150, nReal: 6, nImag: 3 }
        ];
        const c = pick(cases);
        const p = randInt(5, 14);
        const imagText = c.nImag
          ? `מכיוון ש-$${c.deg}^\\circ \\cdot ${c.nImag} = ${c.deg * c.nImag}^\\circ \\equiv ${(c.deg * c.nImag) % 360}^\\circ$ (ציר מדומה), השלם המינימלי הוא **$m = ${c.nImag}$**.`
          : `מאחר ש-$${c.deg}^\\circ m$ תמיד כפולה של $60^\\circ$ (כלומר לעולם אינה $90^\\circ + 180^\\circ k$), **לא קיים** שלם חיובי $m$ כזה!`;
        return {
          title: `דה-מואבר — חזקות מינימליות`,
          type: this.type,
          subtype: this.subtype,
          tricks: this.tricks,
          question: `יהי $w = 2^{${p}}(${c.expr})$.\nא. מהו השלם החיובי המינימלי $n$ עבורו $w^n$ הוא מספר ממשי?\nב. האם קיים שלם חיובי $m$ עבורו $w^m$ מדומה טהור? אם כן מצא את המינימלי, ואם לא נמק.`,
          hint: `מצא את הארגומנט של $(${c.expr})$ (שהוא $${c.deg}^\\circ$) והפעל דה-מואבר: $\\arg(w^k) = ${c.deg}^\\circ k$.`,
          solution: `הארגומנט של $(${c.expr})$ הוא $\\theta = ${c.deg}^\\circ$, ולכן $\\arg(w^k) = ${c.deg}^\\circ k$.\nא. $w^n$ ממשי אם ורק אם $180^\\circ \\mid ${c.deg}^\\circ n$. המספר החיובי המינימלי הוא **$n = ${c.nReal}$** (אז הזווית היא $${c.deg * c.nReal}^\\circ$).\nב. $w^m$ מדומה טהור אם ורק אם הזווית $${c.deg}^\\circ m$ שקולה ל־$90^\\circ$ או ל־$270^\\circ$ מודולו $360^\\circ$. ${imagText}`
        };
      }
    },

    // 3. מכפלת שורשים וארגומנטים
    {
      id: "gen_nth_roots",
      title: "ארגומנטים ומודול של מכפלת שורשים",
      type: "complex_poly",
      subtype: "c_polar_roots",
      tricks: ["nth_roots_arg"],
      generate() {
        const r1 = pick([8, 27, 64]);
        const r1Root = Math.round(Math.cbrt(r1));
        const r2 = pick([4, 9, 16, 25]);
        const r2Root = Math.round(Math.sqrt(r2));
        const a1 = pick([30, 60, 90, 120, 150]);
        const a2 = pick([20, 40, 50, 70, 80]);
        const args1 = [0, 1, 2].map(k => (a1 + 360 * k) / 3);
        const args2 = [0, 1].map(m => (a2 + 360 * m) / 2);
        const combined = [];
        args1.forEach(x => args2.forEach(y => combined.push(((x + y) % 360 + 360) % 360)));
        combined.sort((a, b) => a - b);
        const unique = [...new Set(combined)];
        return {
          title: `מכפלת שורשים $z_1^{1/3} \\cdot z_2^{1/2}$`,
          type: this.type,
          subtype: this.subtype,
          tricks: this.tricks,
          question: `נתונים $z_1 = ${r1}\\operatorname{cis}(${a1}^\\circ)$ ו-$z_2 = ${r2}\\operatorname{cis}(${a2}^\\circ)$.\nא. חשב את $|z_1^{1/3} \\cdot z_2^{1/2}|$.\nב. מצא את כל הארגומנטים השונים של $z_1^{1/3} \\cdot z_2^{1/2}$ בין $0^\\circ$ ל-$360^\\circ$.\nג. כמה ערכים שונים יש לביטוי?`,
          hint: `מצא את 3 הארגומנטים של $z_1^{1/3}$ ואת 2 הארגומנטים של $z_2^{1/2}$, וחבר את כל 6 הזוגות מודולו $360^\\circ$.`,
          solution: `א. $|z_1^{1/3}\\cdot z_2^{1/2}| = ${r1}^{1/3}\\cdot ${r2}^{1/2} = ${r1Root}\\cdot ${r2Root} = ${r1Root * r2Root}$.\nב. ארגומנטים של $z_1^{1/3}$: $${args1.map(x => x + "^\\circ").join(", ")}$.\nארגומנטים של $z_2^{1/2}$: $${args2.map(x => x + "^\\circ").join(", ")}$.\nחיבור כל הזוגות (מודולו $360^\\circ$) בסדר עולה:\n$$${unique.map(x => x + "^\\circ").join(",\\ ")}$$\nג. יש בדיוק **${unique.length} ערכים שונים**.`
        };
      }
    },

    // 4. שורשי יחידה בחזקה גדולה
    {
      id: "gen_roots_unity",
      title: "סכום חזקות גבוהות של שורשי יחידה",
      type: "complex_poly",
      subtype: "c_polar_roots",
      tricks: ["roots_of_unity"],
      generate() {
        const n = pick([3, 4, 5]);
        const K = randInt(2024, 2045);
        const rem = K % n;
        const ans = rem === 0 ? n : 0;
        const sumExpr = Array.from({ length: n }, (_, i) => `w_{${i+1}}^{${K}}`).join(" + ");
        return {
          title: `שורשי יחידה מסדר ${n} בחזקה ${K}`,
          type: this.type,
          subtype: this.subtype,
          tricks: this.tricks,
          question: `יהיו $w_1, \\dots, w_{${n}}$ כל השורשים השונים של המשוואה $z^{${n}} = 1$. חשב את הסכום:\n$$${sumExpr}$$`,
          hint: `השתמש ב-$w_j^{${n}} = 1$ כדי לצמצם את המעריך ${K} מודולו ${n}.`,
          solution: `נחלק ${K} ב-${n}: מתקיים $${K} = ${n}\\cdot ${Math.floor(K/n)} + ${rem}$.\nמאחר ש-$w_j^{${n}} = 1$, נקבל $w_j^{${K}} = w_j^{${rem}}$.\n` +
            (rem === 0
              ? `לכן כל מחובר שווה ל-$w_j^0 = 1$, וסכום ${n} אחדות הוא **${ans}**.`
              : `מאחר ש-$${n} \\nmid ${K}$, השורשים $w_j^{${rem}}$ מהווים סדרה הנדסית שסכומה $\\frac{1 - (w^{${rem}})^{${n}}}{1 - w^{${rem}}} = 0$. לכן הסכום הוא **0**.`)
        };
      }
    },

    // 5. פולינום עם מקדם מרוכב vs וייטה
    {
      id: "gen_poly_vieta",
      title: "פולינום — שורש ממשי (וייטה) או מלכודת צמוד",
      type: "complex_poly",
      subtype: "c_polynomials",
      tricks: ["poly_conj_vieta"],
      generate() {
        const mode = pick(["vieta", "complex_coeff"]);
        if (mode === "vieta") {
          const a4 = randInt(2, 9);
          const a3 = randInt(-15, 15) || 3;
          const a1 = randInt(-9, 9) || -2;
          const a0 = -randInt(3, 19);
          return {
            title: "קיום שורש ממשי לפולינום ממעלה 4",
            type: this.type,
            subtype: this.subtype,
            tricks: this.tricks,
            question: `הוכח כי לפולינום $p(x) = ${a4}x^4 ${a3 >= 0 ? "+" : ""}${a3}x^3 ${a1 >= 0 ? "+" : ""}${a1}x ${a0}$ יש לפחות שורש ממשי אחד.`,
            hint: "הנח בשלילה שכל 4 השורשים אינם ממשיים (2 זוגות צמודים) ובדוק את מכפלת השורשים לפי וייטה!",
            solution: `נניח בשלילה שאין ל-$p(x)$ שורשים ממשיים. מאחר שכל מקדמיו ממשיים, השורשים באים בזוגות צמודים: $z_1, \\bar{z}_1, z_2, \\bar{z}_2$.\nלפי נוסחת וייטה, מכפלת כל 4 השורשים היא:\n$$|z_1|^2 |z_2|^2 = (-1)^4 \\cdot \\frac{${a0}}{${a4}} = \\frac{${a0}}{${a4}} < 0$$\nאבל אגף שמאל אי-שלילי — סתירה! לכן יש לפחות שורש ממשי אחד.`
          };
        } else {
          const c = randInt(2, 7);
          const k = randInt(2, 6);
          return {
            title: "מלכודת שורש צמוד עם מקדם מרוכב",
            type: this.type,
            subtype: this.subtype,
            tricks: this.tricks,
            question: `יהי $z_0\\in\\mathbb{C}$ פתרון של המשוואה $z^5 + ${c}z^3 + z + ${k}i = 0$. קבע והוכח האם $\\bar{z}_0$ הוא פתרון של המשוואה.`,
            hint: `הצמד את המשוואה כולה. מה קורה לאיבר $+${k}i$?`,
            solution: `**לא! $\\bar{z}_0$ בוודאות אינו פתרון.**\nנצמיד את המשוואה $z_0^5 + ${c}z_0^3 + z_0 + ${k}i = 0$ ונקבל:\n$$\\bar{z}_0^5 + ${c}\\bar{z}_0^3 + \\bar{z}_0 - ${k}i = 0 \\implies \\bar{z}_0^5 + ${c}\\bar{z}_0^3 + \\bar{z}_0 + ${k}i = ${2*k}i \\neq 0$$\nלכן $\\bar{z}_0$ אינו פתרון של המשוואה.`
          };
        }
      }
    },

    // 6. משוואה מטריצית AB = pA, BA = qB
    {
      id: "gen_matrix_alg",
      title: "משוואה מטריצית AB = pA, BA = qB",
      type: "matrices",
      subtype: "m_mult_counter",
      tricks: ["matrix_alg_mult"],
      generate() {
        const p = randInt(2, 6);
        const q = randInt(2, 6);
        return {
          title: `משוואה מטריצית $AB=${p}A,\\ BA=${q}B$`,
          type: this.type,
          subtype: this.subtype,
          tricks: this.tricks,
          question: `יהיו $A, B \\in \\mathbb{R}^{n\\times n}$ מטריצות שונות מ-0 המקיימות $AB = ${p}A$ ו-$BA = ${q}B$.\nמצא סקלרים $\\alpha, \\beta \\in \\mathbb{R}$ כך ש-$A^2 = \\alpha A$ ו-$B^2 = \\beta B$, וחשב את $\\alpha + \\beta$.`,
          hint: "כפול את המשוואה הראשונה ב-$B$ משמאל, ואת השנייה ב-$A$ משמאל (או מימין)!",
          solution: `• נכפול את $AB = ${p}A$ ב-$B$ משמאל: $BAB = ${p}BA$. נציב $BA = ${q}B$:\n  $${q}B^2 = ${p * q}B \\implies B^2 = ${p}B \\implies \\beta = ${p}$.\n• נכפול את $BA = ${q}B$ ב-$A$ משמאל: $ABA = ${q}AB$. נציב $AB = ${p}A$:\n  $${p}A^2 = ${p * q}A \\implies A^2 = ${q}A \\implies \\alpha = ${q}$.\nמכאן **$\\alpha + \\beta = ${q} + ${p} = ${p + q}$**.`
        };
      }
    },

    // 7. מטריצה 2x2 עם עקבה 0
    {
      id: "gen_trace_2x2",
      title: "מטריצה 2×2 עם עקבה 0 ⇒ A² סקלרית",
      type: "matrices",
      subtype: "m_trace_sym",
      tricks: ["trace_2x2_scalar"],
      generate() {
        const a = randInt(-4, 4) || 2;
        const b = randInt(-5, 5) || 3;
        const c = randInt(-5, 5) || -1;
        const lam = a * a + b * c;
        return {
          title: "ריבוע של מטריצה 2×2 עם עקבה 0",
          type: this.type,
          subtype: this.subtype,
          tricks: this.tricks,
          question: `נתונה המטריצה $A = \\begin{pmatrix}${a} & ${b}\\\\ ${c} & ${-a}\\end{pmatrix}$.\nא. ללא חישוב מלא של כל האיברים, מדוע $A^2$ חייבת להיות מטריצה סקלרית?\nב. חשב את הסקלר $\\lambda$ כך ש-$A^2 = \\lambda I_2$, ומצא את $A^{4}$.`,
          hint: "שים לב ש-$\\operatorname{tr}(A) = 0$. לכל מטריצה $2\\times 2$ עם עקבה 0 מתקיים $A^2 = (a^2 + bc)I_2$!",
          solution: `א. סכום אברי האלכסון הראשי הוא $\\operatorname{tr}(A) = ${a} + (${-a}) = 0$. לכל מטריצה $2\\times 2$ עם עקבה 0 מתקיים $A^2 = (a^2+bc)I_2$, שהיא סקלרית.\nב. $\\lambda = (${a})^2 + (${b})(${c}) = ${a*a} + (${b*c}) = ${lam}$, לכן $A^2 = ${lam}I_2$.\nומכאן $A^4 = (A^2)^2 = (${lam})^2 I_2 = ${lam*lam}I_2$.`
        };
      }
    },

    // 8. מערכת משוואות פרמטרית 3x3 (בנייה מהסוף להתחלה!)
    {
      id: "gen_param_system",
      title: "מערכת 3×3 עם שני פרמטרים a, b (בנייה הפוכה)",
      type: "linear_systems",
      subtype: "s_parametric",
      tricks: ["gauss_param_cases", "rouche_capelli_dof"],
      generate() {
        const a0 = pick([-2, -1, 1, 2, 3]);
        const b0 = pick([-3, -2, -1, 1, 2]);
        const m2 = pick([1, 2, -1]);
        const m3 = pick([2, 3, -2]);
        // מטריצה מדורגת יעד:
        // [ 1,     1,       1   |  1   ]
        // [ 0,  a-a0,    a-a0   | b-b0 ]
        // [ 0,     0,    b-b0   | b-b0 ]
        // נבנה שורה 2 = R2_target + m2*R1, שורה 3 = R3_target + m3*R1
        const r2c2 = `a${m2 - a0 >= 0 ? "+" : ""}${m2 - a0}`;
        const r2c3 = `a${m2 - a0 >= 0 ? "+" : ""}${m2 - a0}`;
        const r2rhs = `b${m2 - b0 >= 0 ? "+" : ""}${m2 - b0}`;
        const r3c3 = `b${m3 - b0 >= 0 ? "+" : ""}${m3 - b0}`;
        const r3rhs = `b${m3 - b0 >= 0 ? "+" : ""}${m3 - b0}`;
        const aTerm = a0 >= 0 ? `a - ${a0}` : `a + ${-a0}`;
        const bTerm = b0 >= 0 ? `b - ${b0}` : `b + ${-b0}`;
        return {
          title: `מערכת פרמטרית $3\\times 3$ (ערכי קצה $a=${a0}, b=${b0}$)`,
          type: this.type,
          subtype: this.subtype,
          tricks: this.tricks,
          question: `נתונה המערכת בנעלמים $x,y,z$ עם פרמטרים ממשיים $a,b$:\n$$\\left(\\begin{array}{ccc|c} 1 & 1 & 1 & 1 \\\\ ${m2} & ${r2c2} & ${r2c3} & ${r2rhs} \\\\ ${m3} & ${m3} & ${r3c3} & ${r3rhs} \\end{array}\\right)$$\nא. לאילו ערכי $a,b$ יש פתרון יחיד?\nב. לאילו ערכי $a,b$ אין פתרון?\nג. לאילו ערכי $a,b$ יש אינסוף פתרונות, ומה מספר דרגות החופש בכל מקרה?\nד. רשום את הפתרון הכללי כאשר יש דרגת חופש אחת.`,
          hint: `בצע $R_2 \\leftarrow R_2 - (${m2})R_1$ ו-$R_3 \\leftarrow R_3 - (${m3})R_1$ — המטריצה תתדרג מיד לצורה משולשית!`,
          solution: `נדרג ע\"י $R_2 \\leftarrow R_2 - (${m2})R_1$ ו-$R_3 \\leftarrow R_3 - (${m3})R_1$:\n$$\\left(\\begin{array}{ccc|c} 1 & 1 & 1 & 1 \\\\ 0 & ${aTerm} & ${aTerm} & ${bTerm} \\\\ 0 & 0 & ${bTerm} & ${bTerm} \\end{array}\\right)$$\nא. **פתרון יחיד**: כל המובילים שונים מ-0, כלומר $a \\neq ${a0}$ וגם $b \\neq ${b0}$.\nב. **אין פתרון**: כאשר $a = ${a0}$ וגם $b \\neq ${b0}$ (שורה 2 היא $0 = ${bTerm} \\neq 0$).\nג. **אינסוף פתרונות**: כאשר $b = ${b0}$ (לכל $a\\in\\mathbb{R}$):\n• אם $a = ${a0}$ ו-$b = ${b0}$: שורות 2 ו-3 מתאפסות ולכן יש **2 דרגות חופש**.\n• אם $a \\neq ${a0}$ ו-$b = ${b0}$: רק שורה 3 מתאפסת ולכן יש **1 דרגת חופש**.\nד. עבור $b=${b0}, a\\neq ${a0}$: שורה 2 נותנת $y+z=0 \\implies y=-z$, שורה 1 נותנת $x = 1 - (-z) - z = 1$. הפתרון הכללי: **$(1, -t, t),\\ t\\in\\mathbb{R}$**!`
        };
      }
    },

    // 9. צירוף אפיני של פתרונות
    {
      id: "gen_affine_combo",
      title: "צירוף ליניארי של פתרונות של Ax = b",
      type: "linear_systems",
      subtype: "s_theory_rank",
      tricks: ["affine_col_combo"],
      generate() {
        const isValid = pick([true, false]);
        const c1 = randInt(-4, 5) || 2;
        const c2 = randInt(-4, 5) || -3;
        const c3 = isValid ? (1 - c1 - c2) : (1 - c1 - c2 + pick([-2, -1, 1, 2]));
        const sum = c1 + c2 + c3;
        const expr = fmtExpr(c1, c2, c3, ["v_1", "v_2", "v_3"]);
        return {
          title: "האם צירוף של פתרונות הוא פתרון?",
          type: this.type,
          subtype: this.subtype,
          tricks: this.tricks,
          question: `תהי $Ax = b$ מערכת ליניארית אי-הומוגנית ($b \\neq 0$) ויהיו $v_1, v_2, v_3$ פתרונות שלה. קבע האם הווקטור $w = ${expr}$ הוא בהכרח פתרון של המערכת $Ax = b$.`,
          hint: "חשב $Aw = A(\\alpha v_1 + \\beta v_2 + \\gamma v_3) = (\\alpha + \\beta + \\gamma)b$ ובדוק אם סכום המקדמים הוא 1!",
          solution: `נחשב את $Aw$ לפי ליניאריות כפל מטריצות:\n$$Aw = (${c1})Av_1 + (${c2})Av_2 + (${c3})Av_3 = (${c1} + ${c2} + ${c3})b = ${sum}b$$\n` +
            (isValid
              ? `מאחר שסכום המקדמים הוא **1**, מתקיים $Aw = b$, ולכן **כן — $w$ הוא בהכרח פתרון!**`
              : `מאחר שסכום המקדמים הוא **${sum} $\\neq 1$** ו-$b\\neq 0$, מתקיים $Aw = ${sum}b \\neq b$, ולכן **לא — $w$ אינו פתרון!**`)
        };
      }
    },

    // 10. בדיקת תת-מרחב (מוגרל בין סכום ריבועים / אפס / ערך מוחלט)
    {
      id: "gen_subspace_mix",
      title: "בדיקת תת-מרחב (הוכחה מול הפרכה)",
      type: "vector_spaces",
      subtype: "v_subspace_check",
      tricks: ["sum_of_squares_trick", "subspace_closure", "zero_vec_check", "subspace_counterexample"],
      generate(selectedTrickIds = []) {
        const modeCandidates = [];
        if (selectedTrickIds.includes("sum_of_squares_trick") || selectedTrickIds.includes("subspace_closure")) {
          modeCandidates.push("squares");
        }
        if (selectedTrickIds.includes("zero_vec_check")) {
          modeCandidates.push("non_homog");
        }
        if (selectedTrickIds.includes("subspace_counterexample")) {
          modeCandidates.push("abs_val");
        }
        const mode = pick(modeCandidates.length ? modeCandidates : ["squares", "non_homog", "abs_val"]);
        if (mode === "squares") {
          const k = randInt(2, 5);
          return {
            title: "בדיקת תת-מרחב עם תנאי ריבועי",
            type: this.type,
            subtype: this.subtype,
            tricks: ["sum_of_squares_trick", "subspace_closure"],
            question: `קבע (הוכח או הפרך) האם הקבוצה הבאה מהווה תת-מרחב של $\\mathbb{R}^4$:\n$$U = \\{(x,y,z,w)\\in\\mathbb{R}^4 : (x - ${k}y + z)^2 + (y + ${k}w)^2 = 0\\}$$`,
            hint: "מעל $\\mathbb{R}$, מתי סכום של שני ריבועים שווה 0?",
            solution: `**כן, זהו תת-מרחב!**\nמעל $\\mathbb{R}$, סכום ריבועים שווה 0 אם ורק אם כל אחד מהם שווה 0:\n$$\\begin{cases}x - ${k}y + z = 0 \\\\ y + ${k}w = 0\\end{cases}$$\nזוהי קבוצת הפתרונות של מערכת משוואות ליניארית הומוגנית ב-4 נעלמים, ולכן $U$ תת-מרחב של $\\mathbb{R}^4$.`
          };
        } else if (mode === "non_homog") {
          const k = randInt(1, 5);
          return {
            title: "בדיקת תת-מרחב — מבחן וקטור האפס",
            type: this.type,
            subtype: this.subtype,
            tricks: ["zero_vec_check"],
            question: `קבע (הוכח או הפרך) האם הקבוצה הבאה מהווה תת-מרחב של $P_3[x]$:\n$$U = \\{p(x) \\in P_3[x] : p(1) - p'(0) = ${k}\\}$$`,
            hint: "הבדיקה הכי מהירה: האם פולינום האפס שייך ל-$U$?",
            solution: `**לא!** פולינום האפס $p(x)\\equiv 0$ מקיים $p(1) - p'(0) = 0 - 0 = 0 \\neq ${k}$, ולכן $0 \\notin U$. מכאן ש-$U$ אינה תת-מרחב.`
          };
        } else {
          const k = randInt(2, 4);
          return {
            title: "בדיקת תת-מרחב עם ערך מוחלט",
            type: this.type,
            subtype: this.subtype,
            tricks: ["subspace_counterexample"],
            question: `קבע (הוכח או הפרך) האם הקבוצה הבאה מהווה תת-מרחב של $\\mathbb{R}^{2\\times 2}$:\n$$U = \\left\\{\\begin{pmatrix}a & |a - ${k}b|\\\\ b & a\\end{pmatrix} : a, b \\in \\mathbb{R}\\right\\}$$`,
            hint: "שים לב לערך המוחלט בכניסה $(1,2)$ — מה קורה כשכופלים בסקלר $-1$?",
            solution: `**לא!** אין סגירות לכפל בסקלר שלילי.\nניקח $a=1, b=0$: המטריצה $A = \\begin{pmatrix}1 & 1\\\\0 & 1\\end{pmatrix} \\in U$.\nנכפול ב-$-1$: $-A = \\begin{pmatrix}-1 & -1\\\\0 & -1\\end{pmatrix} \\notin U$, כי בכל מטריצה ב-$U$ הכניסה $(1,2)$ אי-שלילית ($|a-${k}b| \\ge 0$), ואילו כאן היא $-1 < 0$.`
          };
        }
      }
    },

    // 11. שייכות ל-span עם פרמטר
    {
      id: "gen_span_param",
      title: "מציאת פרמטר a כך ש-v ∈ Sp{v₁, v₂}",
      type: "span_dep_row",
      subtype: "r_span_dep",
      tricks: ["lin_dep_def_span"],
      generate() {
        const v1 = [1, randInt(1, 3), randInt(-2, 2) || 1];
        const v2 = [0, 1, randInt(-2, 2) || -1];
        const al = randInt(-3, 3) || 2;
        const be = randInt(-3, 3) || -1;
        const v = [al * v1[0] + be * v2[0], al * v1[1] + be * v2[1], al * v1[2] + be * v2[2]];
        return {
          title: "בדיקת שייכות למרחב פרישה (Span)",
          type: this.type,
          subtype: this.subtype,
          tricks: this.tricks,
          question: `יהי $W = \\operatorname{Sp}\\{(${v1.join(",")}),\\ (${v2.join(",")})\\}$, ויהי $v = (${v[0]},\\ ${v[1]},\\ a)$.\nעבור איזה ערך של $a$ מתקיים $v \\in W$?`,
          hint: `כתוב $(${v[0]}, ${v[1]}, a) = \\alpha(${v1.join(",")}) + \\beta(${v2.join(",")})$, מצא $\\alpha, \\beta$ משני הרכיבים הראשונים והצב בשלישי.`,
          solution: `$v \\in W$ אם ורק אם קיימים $\\alpha, \\beta \\in \\mathbb{R}$ כך ש:\n1. $\\alpha = ${v[0]} \\implies \\alpha = ${al}$.\n2. $${v1[1]}\\alpha + \\beta = ${v[1]} \\implies \\beta = ${v[1]} - ${v1[1]}(${al}) = ${be}$.\nנציב ברכיב השלישי:\n$$a = (${v1[2]})\\alpha + (${v2[2]})\\beta = (${v1[2]})(${al}) + (${v2[2]})(${be}) = ${v[2]}$$\nלכן **$a = ${v[2]}$**.`
        };
      }
    },

    // 12. שקילות שורה פרמטרית (2x2 מדרגה 1)
    {
      id: "gen_row_equiv",
      title: "לאילו ערכי t שתי מטריצות 2×2 שקולות שורה?",
      type: "span_dep_row",
      subtype: "r_row_equiv",
      tricks: ["row_equiv_rref"],
      generate() {
        const t1 = pick([1, 2, -1]);
        let t2 = pick([3, 4, 2, -2]);
        if (t2 === t1) t2 = t1 + 2;
        const s = t1 + t2;
        const p = t1 * t2;
        const rhsExpr = `${s}t ${-p >= 0 ? "+" : ""}${-p}`;
        const rhsTop = `${s}t^2 ${-p >= 0 ? "+" : ""}${-p}t`;
        return {
          title: "שקילות שורה של מטריצות פרמטריות",
          type: this.type,
          subtype: this.subtype,
          tricks: this.tricks,
          question: `עבור אילו ערכים של $t \\neq 0$ יהיו המטריצות הבאות שקולות שורה?\n$$A = \\begin{pmatrix}t^{-1} & t\\\\ t & t^3\\end{pmatrix}$$\n$$B = \\begin{pmatrix}t & ${rhsTop}\\\\ 1 & ${rhsExpr}\\end{pmatrix}$$`,
          hint: "שתיהן מדרגה 1! מצא את הצורה הקנונית (RREF) של כל אחת והשווה את הכניסה $(1,2)$.",
          solution: `ב-$A$: $R_2 = t^2 R_1$, וכשכופלים $R_1$ ב-$t$ מקבלים צורה קנונית $\\begin{pmatrix}1 & t^2\\\\0 & 0\\end{pmatrix}$.\nב-$B$: $R_1 = t \\cdot R_2$, לכן הצורה הקנונית היא $\\begin{pmatrix}1 & ${rhsExpr}\\\\0 & 0\\end{pmatrix}$.\nהן שקולות שורה אם ורק אם $t^2 = ${rhsExpr} \\iff t^2 - ${s}t + ${p} = 0 \\iff (t - (${t1}))(t - (${t2})) = 0$.\nלכן **$t = ${t1}$ או $t = ${t2}$**.`
        };
      }
    },

    // 13. דרגת מטריצת בלוקים
    {
      id: "gen_block_rank",
      title: "חישוב דרגת מטריצת בלוקים",
      type: "span_dep_row",
      subtype: "r_block_rank",
      tricks: ["block_matrix_rank"],
      generate() {
        const r = randInt(2, 5);
        const variant = pick([1, 2, 3]);
        if (variant === 1) {
          return {
            title: `דרגת מטריצת בלוקים $3\\times 3$ (עבור $\\operatorname{rank}A = ${r}$)`,
            type: this.type,
            subtype: this.subtype,
            tricks: this.tricks,
            question: `תהא $A$ מטריצה מסדר $5\\times 6$ המקיימת $\\operatorname{rank}(A) = ${r}$. חשב את הדרגה של מטריצת הבלוקים:\n$$M = \\begin{pmatrix}A & O & 2A\\\\ O & -A & O\\\\ 2A & O & 4A\\end{pmatrix}$$`,
            hint: "בצע $R_3 \\leftarrow R_3 - 2R_1$ ו-$C_3 \\leftarrow C_3 - 2C_1$!",
            solution: `נבצע $R_3 \\leftarrow R_3 - 2R_1$ ונקבל שורת בלוקים שלישית של אפסים. כעת $C_3 \\leftarrow C_3 - 2C_1$ מאפס את הבלוק $(1,3)$, ומקבלים $\\operatorname{diag}(A, -A, O)$.\nלכן $\\operatorname{rank}(M) = \\operatorname{rank}(A) + \\operatorname{rank}(-A) = ${r} + ${r} =$ **${2 * r}**.`
          };
        } else if (variant === 2) {
          return {
            title: `דרגת מטריצת בלוקים משולשית (עבור $\\operatorname{rank}A = ${r}$)`,
            type: this.type,
            subtype: this.subtype,
            tricks: this.tricks,
            question: `תהא $A$ מטריצה מסדר $5\\times 6$ המקיימת $\\operatorname{rank}(A) = ${r}$. חשב את הדרגה של:\n$$M = \\begin{pmatrix}A & O & A\\\\ O & A & 3A\\\\ A & O & -2A\\end{pmatrix}$$`,
            hint: "בצע $R_3 \\leftarrow R_3 - R_1$ כדי לקבל בלוק $-3A$ בפינה הימנית-תחתונה!",
            solution: `נבצע $R_3 \\leftarrow R_3 - R_1$ ונקבל $\\begin{pmatrix}A & O & A\\\\ O & A & 3A\\\\ O & O & -3A\\end{pmatrix}$. בעזרת שורת הבלוקים השלישית מאפסים את $A, 3A$ מעליה ומקבלים $\\operatorname{diag}(A, A, -3A)$.\nלכן $\\operatorname{rank}(M) = 3\\cdot\\operatorname{rank}(A) =$ **${3 * r}**.`
          };
        } else {
          const m = r + 1;
          return {
            title: `דרגת $\\begin{pmatrix}I_{${m}} & A\\\\ A^T & O\\end{pmatrix}$ מעל $\\mathbb{R}$`,
            type: this.type,
            subtype: this.subtype,
            tricks: this.tricks,
            question: `תהא $A$ מטריצה ממשית מסדר $${m}\\times ${m+2}$ עם $\\operatorname{rank}(A) = ${r}$. מהי הדרגה של המטריצה:\n$$M = \\begin{pmatrix}I_{${m}} & A\\\\ A^T & O\\end{pmatrix}$$`,
            hint: "אפס את $A^T$ בעזרת $I_{" + m + "}$: $R_2 \\leftarrow R_2 - A^T R_1$, והשתמש בכך שמעל $\\mathbb{R}$ מתקיים $\\operatorname{rank}(A^T A) = \\operatorname{rank}(A)$!",
            solution: `נבצע פעולת שורה על בלוקים $R_2 \\leftarrow R_2 - A^T R_1$:\n$$\\begin{pmatrix}I_{${m}} & A\\\\ O & -A^T A\\end{pmatrix}$$\nלכן $\\operatorname{rank}(M) = ${m} + \\operatorname{rank}(-A^T A)$. מאחר ש-$A$ ממשית, $\\operatorname{rank}(A^T A) = \\operatorname{rank}(A) = ${r}$, ולכן $\\operatorname{rank}(M) = ${m} + ${r} =$ **${m + r}**.`
          };
        }
      }
    }
  ];

  const supportedTrickIds = new Set(templates.flatMap(t => t.tricks));

  function hasTemplate(trickId) {
    return supportedTrickIds.has(trickId);
  }

  function generateByTricks(selectedTrickIds) {
    let pool = templates;
    let fallbackTricks = null;
    if (selectedTrickIds && selectedTrickIds.length > 0) {
      pool = templates.filter(t => t.tricks.some(tr => selectedTrickIds.includes(tr)));
      if (pool.length === 0) {
        // אם נבחר טריק שאין לו תבנית ייעודית, נסנן לפי סוג הטריק ונסמן fallback
        fallbackTricks = [...selectedTrickIds];
        const types = new Set(
          selectedTrickIds
            .map(id => window.ALGEBRA_TAXONOMY.tricks[id]?.type)
            .filter(Boolean)
        );
        pool = templates.filter(t => types.has(t.type));
      }
      if (pool.length === 0) pool = templates;
    }
    const chosen = pick(pool);
    const result = chosen.generate(selectedTrickIds || []);
    result.id = "gen-" + Date.now() + "-" + Math.floor(Math.random() * 1000);
    result.source = "שאלה מיוצרת • מחולל טריקים";
    result.isGenerated = true;
    if (fallbackTricks) result.fallbackTricks = fallbackTricks;
    return result;
  }

  function generateComboExam(selectedTrickIds, count = 3) {
    const picked = [];
    const usedIds = new Set();
    let pool = templates;
    let fallbackTricks = null;
    if (selectedTrickIds && selectedTrickIds.length > 0) {
      const exact = templates.filter(t => t.tricks.some(tr => selectedTrickIds.includes(tr)));
      if (exact.length > 0) {
        pool = exact;
      } else {
        fallbackTricks = [...selectedTrickIds];
      }
    }
    for (let i = 0; i < count; i++) {
      let candidates = pool.filter(t => !usedIds.has(t.id));
      if (candidates.length === 0) candidates = templates.filter(t => !usedIds.has(t.id));
      if (candidates.length === 0) break;
      const t = pick(candidates);
      usedIds.add(t.id);
      const q = t.generate(selectedTrickIds || []);
      q.id = "gen-" + Date.now() + "-" + i;
      q.source = `שאלה מיוצרת ${i + 1}/${count}`;
      q.isGenerated = true;
      if (i === 0 && fallbackTricks) q.fallbackTricks = fallbackTricks;
      picked.push(q);
    }
    return picked;
  }

  function buildAiPrompt(selectedTrickIds) {
    const tax = window.ALGEBRA_TAXONOMY;
    const trickNames = (selectedTrickIds && selectedTrickIds.length > 0)
      ? selectedTrickIds.map(id => tax.tricks[id]?.plainName || tax.tricks[id]?.name).filter(Boolean)
      : ["מגוון טריקים ממבחן אמצע באלגברה 1/מ (עד מרחב שורה, לא כולל בסיס וממד)"];
    return `אתה מרצה לאלגברה ליניארית (אלגברה 1/מ בטכניון).
כתוב לי 2 שאלות מבחן אמצע חדשות ומאתגרות בעברית (ברמת מבחן אמיתי, עד נושא פרישה, תלות ליניארית ומרחב שורה — לא כולל בסיס וממד) שמשתמשות בטריקים הבאים:
${trickNames.map((n, i) => `${i + 1}. ${n}`).join("\n")}

דרישות:
- ללא שדות סופיים. בשאלות על שדות יש לבחור דוגמאות מעל הממשיים, המרוכבים או הרציונליים.
- שאלה אחת מסוג "הוכח או הפרך ע"י דוגמה נגדית" ושאלה אחת חישובית/פרמטרית.
- כתוב את הטקסט בעברית וכל נוסחה משמאל לימין. הקף נוסחה קצרה ב-$...$ ונוסחה בשורה נפרדת ב-$$...$$.
- כשטענה כוללת עברית כתוב "אם … אז …" או "אם ורק אם" לפי המשמעות. השתמש בחץ רק כששני הצדדים שלו באותה נוסחה. שמור גם על סימן השוויון והתוצאה יחד.
- כתוב כל סעיף או אפשרות תשובה בשורה נפרדת עם תווית כמו א. או ב. בדירוג מטריצות פרט את פעולות השורה לפי הסדר והצג את המטריצה שמתקבלת מתחת לכל שלב.
- הצג תחילה רק את השאלות בלי תשובות, ומתחת להן בנפרד הוסף "רמז (הטריק)" ו"פתרון מלא שלב-אחר-שלב" ב-LaTeX.`;
  }

  return {
    templates,
    supportedTrickIds,
    hasTemplate,
    generateByTricks,
    generateComboExam,
    buildAiPrompt
  };
})();
