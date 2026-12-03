// Hamdast Bidi Engine v3 — Ultra-Smart AR/EN/Mixed direction + lists + punctuation
// Version 3.0 - Enhanced intelligence for accurate text direction detection
(function (global) {
  "use strict";

  // ── Unicode ranges ──────────────────────────────────────────────────────────
  const AR = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\u0590-\u05FF]/u;
  const EN = /[A-Za-z]/;
  const EN_FIRST = /^[\s\u200e\u200f\u202a-\u202e]*[A-Za-z]/u;
  const EN_LABEL = /^[\s]*[A-Za-z][\w.\-]*\s*[\(\[:\-]/u;
  const AR_FIRST = /^[\s\u200e\u200f\u202a-\u202e]*[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/u;
  const LEADING_NOISE = /^[\s\u200e\u200f\u202a-\u202e\d.\-\):*•◦▪▫✅❌🔹🔸📌⚡⚠️💡🚀🎯🔥✨"'`«»\(\[\{【】]+|^(?:\p{Emoji_Presentation}|\p{Extended_Pictographic})\s*/gu;
  const NUM_LTR = /^[\s\u200e\u202a-\u202e]*\d+[.\-\):][\s]+[A-Za-z]/u;
  const NUM_RTL = /^[\s\u200f\u202b\u202e]*\d+[.\-\):][\s]*[\u0600-\u06FF]/u;

  // Strong English patterns — these should ALWAYS be LTR
  const STRONG_EN_PATTERNS = [
    /^[A-Z][a-z]+(?:\s+[A-Z]?[a-z]+){2,}\s*[:?!.]?\s*$/u, // Multi-word English sentence/heading
    /^(?:https?|ftp):\/\//u,                              // URLs
    /^[A-Za-z][A-Za-z0-9_.\-]*@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/u, // emails
    /^(?:def|function|class|import|export|const|let|var|if|else|for|while|return|async|await|SELECT|INSERT|UPDATE|DELETE|CREATE|FROM|WHERE|npm|npx|yarn|pnpm|git|docker|pip|pip3|python|node|curl|sudo|apt)\s/u, // code/CLI/SQL
    /^(?:\$|#|>)\s*(?:npm|npx|git|docker|python|node|curl|sudo|pip|cd|ls|mkdir)\b/u, // shell prompt commands
    /^(?:TypeError|SyntaxError|ReferenceError|RangeError|Error|Uncaught\s+\w+Error|Exception):/u, // stack traces
    /^(?:Content-Type|Authorization|User-Agent|Accept|Cache-Control):/i, // HTTP headers
    /^(?:\{|\[)\s*"[^"]+"\s*:/u,                          // JSON
    /^(?:[A-Za-z]:\\|\/(?:usr|etc|var|home|src|app)\/)/u, // File paths
    /^<\/?[A-Za-z][A-Za-z0-9\-]*(?:\s|>)/u,              // HTML/JSX tags
  ];

  // Strong Arabic patterns
  const STRONG_AR_PATTERNS = [
    /^[\u0600-\u06FF]/u,                                  // Starts with Arabic char
    /[\u0600-\u06FF]{3,}/u,                               // 3+ consecutive Arabic chars
  ];

  const BLOCK_TAGS = new Set([
    "P", "LI", "H1", "H2", "H3", "H4", "H5", "H6",
    "BLOCKQUOTE", "TABLE", "TD", "TH", "DT", "DD", "FIGCAPTION",
  ]);
  const LIST_TAGS = new Set(["LI", "OL", "UL"]);

  // Unicode bidi control chars
  const PDI = "\u2069";
  const LRI = "\u2066";
  const RLI = "\u2067";
  const LRM = "\u200e";
  const RLM = "\u200f";

  // ── Engine Configuration ─────────────────────────────────────────────────────
  let currentConfig = {
    smartCache: true,
    mathProtect: true,
    arabicNumerals: false
  };

  function updateConfig(cfg) {
    if (cfg) {
      if (cfg.smartCache !== undefined) currentConfig.smartCache = cfg.smartCache;
      if (cfg.mathProtect !== undefined) currentConfig.mathProtect = cfg.mathProtect;
      if (cfg.arabicNumerals !== undefined) currentConfig.arabicNumerals = cfg.arabicNumerals;
    }
  }

  // ── In-memory LRU Cache (zero localStorage I/O lag) ──────────────────────────
  const CACHE_MAX = 1000;
  let cache = new Map();

  function hashKey(text) {
    let h = 0;
    const len = Math.min(text.length, 320);
    for (let i = 0; i < len; i++) h = ((h << 5) - h + text.charCodeAt(i)) | 0;
    return h + ":" + text.length;
  }

  function cacheGet(key) {
    if (!currentConfig.smartCache) return null;
    const v = cache.get(key);
    if (!v) return null;
    cache.delete(key);
    cache.set(key, v);
    return v;
  }

  function cacheSet(key, val) {
    if (!currentConfig.smartCache) return;
    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
    cache.set(key, val);
  }

  // ── Text scanner ────────────────────────────────────────────────────────────
  function scanText(text) {
    let rtl = 0, ltr = 0, firstStrong = "";
    let rtlWords = 0, ltrWords = 0;
    let wRtl = 0, wLtr = 0;

    // High-performance single-pass scan using charCode (avoids RegExp and .split)
    // Instantly processes huge documents without truncating, keeping 100% intelligence
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);

      // Space or punctuation boundaries
      if (code === 32 || code === 10 || code === 13 || code === 9) {
        if (wRtl > wLtr) rtlWords++;
        else if (wLtr > wRtl) ltrWords++;
        wRtl = 0;
        wLtr = 0;
        continue;
      }

      // English: A-Z (65-90), a-z (97-122)
      if ((code >= 65 && code <= 90) || (code >= 97 && code <= 122)) {
        ltr++; wLtr++;
        if (!firstStrong) firstStrong = "ltr";
      }
      // Arabic/Persian/Hebrew ranges
      else if (
        (code >= 0x0600 && code <= 0x06FF) ||
        (code >= 0x0750 && code <= 0x077F) ||
        (code >= 0x08A0 && code <= 0x08FF) ||
        (code >= 0xFB50 && code <= 0xFDFF) ||
        (code >= 0xFE70 && code <= 0xFEFF) ||
        (code >= 0x0590 && code <= 0x05FF)
      ) {
        rtl++; wRtl++;
        if (!firstStrong) firstStrong = "rtl";
      }
    }

    // Count the last word
    if (wRtl > wLtr) rtlWords++;
    else if (wLtr > wRtl) ltrWords++;

    const total = rtl + ltr;
    return {
      rtl, ltr, total,
      rtlWords, ltrWords,
      rtlRatio: total ? rtl / total : 0,
      ltrRatio: total ? ltr / total : 0,
      firstStrong,
      isMixed: rtl > 0 && ltr > 0,
    };
  }

  // ── Segment runs for mixed text (zero truncation) ───────────────────────────
  function segmentRuns(text) {
    const runs = [];
    let buf = "", cur = null;
    const max = 200;

    const flush = () => {
      if (!buf) return;
      if (runs.length >= max) {
        runs[runs.length - 1].text += buf;
      } else {
        runs.push({ dir: cur || "neutral", text: buf });
      }
      buf = "";
    };

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      let dir = "neutral";
      if (AR.test(ch)) dir = "rtl";
      else if (EN.test(ch)) dir = "ltr";

      if (dir === "neutral") {
        const isConnector =
          ch === " " || ch === "\t" ||
          (cur === "ltr" && /[.,!?;:()\[\]{}'"\-_/+*#@=]/.test(ch)) ||
          (cur === "rtl" && /[.,!?;:،؛…()\[\]{}'"\-]/.test(ch));
        if (isConnector && cur) buf += ch;
        else { flush(); buf += ch; cur = null; }
        continue;
      }

      if (cur !== dir) { flush(); buf = ch; cur = dir; }
      else buf += ch;
    }
    flush();
    return runs;
  }

  // ── Check for strong English indicators ─────────────────────────────────────
  function hasStrongEnglishSignal(text) {
    for (const pattern of STRONG_EN_PATTERNS) {
      if (pattern.test(text)) return true;
    }
    return false;
  }

  // ── Main direction analyzer ─────────────────────────────────────────────────
  function analyze(text) {
    const trimmed = (text || "").trim();
    if (!trimmed) return { dir: "none", isMixed: false, confidence: 0, layout: "none" };

    // [ICON LIGATURE GUARD] الكلمات المعروفة لأيقونات Material/Google لا يتم تحليلها كاتجاه أو نص
    const ICON_LIGATURES = new Set(['search', 'settings', 'history', 'chat', 'menu', 'delete', 'edit', 'add', 'close', 'arrow', 'spark', 'help', 'library', 'library_books', 'book', 'description', 'extension', 'reusable_components', 'home', 'info', 'refresh', 'more_vert', 'more_horiz', 'favorite', 'star', 'share', 'send', 'done', 'check', 'clear', 'cancel', 'warning', 'error', 'visibility', 'visibility_off', 'lock', 'open_in_new', 'launch', 'code', 'copy', 'download', 'upload', 'filter', 'sort', 'format_bold', 'format_italic', 'format_list_bulleted']);
    if (ICON_LIGATURES.has(trimmed.toLowerCase())) {
      return { dir: "none", isMixed: false, confidence: 0, layout: "icon-ligature" };
    }

    const key = hashKey(trimmed);
    const cached = cacheGet(key);
    if (cached) return cached;

    // Ultra-fast single-pass path when no URL/code/math/HTML markers exist
    let textForAnalysis = trimmed;
    const hasSpecial =
      trimmed.indexOf("http") !== -1 ||
      trimmed.indexOf("`") !== -1 ||
      trimmed.indexOf("$") !== -1 ||
      trimmed.indexOf("<") !== -1;

    if (hasSpecial) {
      if (trimmed.indexOf("http") !== -1) textForAnalysis = textForAnalysis.replace(/https?:\/\/[^\s]+/g, "");
      if (trimmed.indexOf("`") !== -1) textForAnalysis = textForAnalysis.replace(/`[^`]+`/g, "");
      if (trimmed.indexOf("$") !== -1) textForAnalysis = textForAnalysis.replace(/\$[^$]+\$/g, "");
      if (trimmed.indexOf("<") !== -1) textForAnalysis = textForAnalysis.replace(/<[^>]+>/g, "");
    }

    // Strip isolated single-letter math variables (e.g. " c ", " n ", " x ") when Arabic is present
    if (AR.test(textForAnalysis)) {
      textForAnalysis = textForAnalysis.replace(/(?:^|\s)[a-zA-Z](?=\s|[.,،؛?!:]|$)/g, " ");
    }

    const s = scanText(textForAnalysis || trimmed);
    if (!s.total) {
      const r = { dir: "none", isMixed: false, confidence: 0, layout: "none" };
      cacheSet(key, r); return r;
    }

    let dir = "ltr", layout = "simple", confidence = 0.85;

    if (!s.isMixed) {
      // Pure text - instant
      dir = s.rtl ? "rtl" : "ltr";
      confidence = 0.99;
      layout = s.rtl ? "pure-rtl" : "pure-ltr";
    } else {
      // Check for pure numbered lists only when mixed check didn't trigger Arabic
      if (NUM_LTR.test(trimmed) && !AR.test(trimmed)) {
        const r = { dir: "ltr", isMixed: false, confidence: 0.99, layout: "num-ltr" };
        cacheSet(key, r); return r;
      }
      if (NUM_RTL.test(trimmed) && !EN.test(trimmed)) {
        const r = { dir: "rtl", isMixed: false, confidence: 0.99, layout: "num-rtl" };
        cacheSet(key, r); return r;
      }
      // ── AI-GRADE WEIGHTED MULTI-SIGNAL CLASSIFIER ──────────────────────────
      // Strip leading bullets/numbers/quotes/markdown/emojis to inspect real start
      const cleanStart = trimmed.replace(LEADING_NOISE, "").replace(/^[*_~>#\s]+/, "").replace(LEADING_NOISE, "");
      const startsAr = AR_FIRST.test(cleanStart);
      const startsEn = EN_FIRST.test(cleanStart) || EN_LABEL.test(cleanStart);

      // Hard override: obvious code / CLI / SQL / JSON / URLs / stack traces when English dominates
      if (hasStrongEnglishSignal(cleanStart) && s.ltrWords >= s.rtlWords && s.ltrRatio >= 0.35) {
        dir = "ltr";
        layout = "strong-en";
        confidence = 0.97;
      }
      // Hard override: text explicitly starts with Arabic (e.g. "7. قاعدة 15/15 (15/15 Rule): Consuming...")
      else if (startsAr) {
        dir = "rtl";
        layout = "ar-led";
        confidence = 0.96;
      }
      // Hard override: single Arabic quoted word inside a long English sentence
      else if (s.rtlWords === 1 && s.ltrWords >= 5 && s.ltrRatio > 0.75) {
        dir = "ltr";
        layout = "en-dominant-ar-quote";
        confidence = 0.90;
      }
      else {
        // Weighted scoring (> 0 => RTL, < 0 => LTR)
        let score = 0;

        // Signal 1: First real character
        if (startsEn) score -= 2.2;

        // Signal 2: Word balance (Arabic words vs English words)
        const totalWords = s.rtlWords + s.ltrWords || 1;
        score += ((s.rtlWords - s.ltrWords) / totalWords) * 4.0;

        // Signal 3: Character ratio balance
        score += (s.rtlRatio - s.ltrRatio) * 2.5;

        // Signal 4: English tech term / title / label followed by Arabic (e.g. "React vs Vue: أيهما أفضل؟", "D) فك التشفير...")
        if (startsEn) {
          const firstWordEnd = cleanStart.search(/\s/);
          const rest = firstWordEnd > 0 ? cleanStart.slice(firstWordEnd).trim() : "";
          const secondWordEnd = rest ? rest.search(/\s/) : -1;
          const afterTwo = secondWordEnd > 0 ? rest.slice(secondWordEnd).trim() : "";
          const colonIdx = cleanStart.indexOf(":");
          const afterColon = colonIdx > 0 && colonIdx < 48 ? cleanStart.slice(colonIdx + 1).trim() : "";
          if (
            (rest && AR_FIRST.test(rest)) ||
            (afterTwo && AR_FIRST.test(afterTwo)) ||
            (afterColon && AR_FIRST.test(afterColon) && s.rtlWords >= 2)
          ) {
            score += 3.5; // Strong boost: English term/title introducing Arabic explanation
          }
        }

        dir = score >= 0 ? "rtl" : "ltr";
        const mag = Math.min(0.98, 0.72 + Math.abs(score) * 0.04);
        confidence = Number(mag.toFixed(2));
        layout = score >= 0 ? "ai-score-rtl" : "ai-score-ltr";
      }
    }

    const result = {
      dir, isMixed: s.isMixed, confidence, layout,
      rtlRatio: s.rtlRatio, ltrRatio: s.ltrRatio,
      rtlWords: s.rtlWords, ltrWords: s.ltrWords,
    };
    cacheSet(key, result);
    return result;
  }

  // ── Multi-line direction detection ──────────────────────────────────────────
  function detectDirection(text) {
    const lines = (text || "")
      .split(/\r?\n+/)
      .map((l) => l.trim())
      .filter((l) => l && (AR.test(l) || EN.test(l)));

    if (lines.length > 1) {
      let rtl = 0, ltr = 0;
      // Weight by line length for better accuracy
      let rtlWeight = 0, ltrWeight = 0;
      for (const line of lines) {
        const d = analyze(line);
        if (d.dir === "rtl") { rtl++; rtlWeight += line.length * d.confidence; }
        if (d.dir === "ltr") { ltr++; ltrWeight += line.length * d.confidence; }
      }
      if (rtl && !ltr) return "rtl";
      if (ltr && !rtl) return "ltr";
      // Weighted decision
      if (rtlWeight > ltrWeight * 1.2) return "rtl";
      if (ltrWeight > rtlWeight * 1.2) return "ltr";
      return analyze(lines[0]).dir;
    }
    return analyze(text).dir;
  }

  // ── Bidi text wrapping ──────────────────────────────────────────────────────
  function wrapRun(dir, text) {
    if (!text) return "";
    return (dir === "rtl" ? RLI : LRI) + text + PDI;
  }

  function buildIsolatedPlainText(text) {
    const trimmed = (text || "").trim();
    if (!trimmed) return text;
    const a = analyze(trimmed);
    if (!a.isMixed) {
      if (a.dir === "ltr") return LRM + trimmed;
      if (a.dir === "rtl") return RLM + trimmed;
      return text;
    }
    const runs = segmentRuns(trimmed);
    if (runs.length < 2) return text;
    return runs
      .map((r) => {
        if (r.dir === "rtl" || r.dir === "ltr") return wrapRun(r.dir, r.text);
        return r.text;
      })
      .join("");
  }

  // ── DOM helpers ─────────────────────────────────────────────────────────────
  function isListEl(el) {
    const t = el?.tagName;
    return t === "LI" || t === "OL" || t === "UL";
  }

  function isIcon(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.__hamdast_engine_is_icon !== undefined) return el.__hamdast_engine_is_icon;
    const tag = el.tagName.toLowerCase();
    let r = false;
    if (["svg", "img", "picture", "canvas", "video", "i", "path", "circle", "rect", "polygon", "g", "mat-icon", "gmat-icon", "google-symbols", "material-symbols", "gds-icon"].includes(tag)) {
      r = true;
    } else {
      const cls = (el.className || "").toString();
      if (/\b(icon|material-icons|fa-|bi-|ri-|lucide|glyph|anticon|svg|MuiSvgIcon|google-symbols|material-symbols|gds-icon|lumi-symbols|luminous-symbols)\b/i.test(cls) || 
          cls.includes("google-symbols") || cls.includes("material-symbols") || cls.includes("mat-icon") || cls.includes("gmat-icon") || cls.includes("gds-icon") || cls.includes("lumi")) {
        r = true;
      } else if (el.dataset.icon !== undefined || el.dataset.matIconName !== undefined || el.hasAttribute("fonticon") || el.getAttribute("role") === "img") {
        r = true;
      }
    }
    el.__hamdast_engine_is_icon = r;
    return r;
  }

  function isSidebarConversationTitle(el) {
    if (!el) return false;
    const cls = el.className || "";
    if (typeof cls === "string") {
      if (cls.includes("conversation-title") || cls.includes("chat-title") || cls.includes("history-title") || cls.includes("history-item-title")) {
        return true;
      }
    }
    const sidebar = el.closest("aside, nav, .sidebar, .side-bar, [role='navigation']");
    if (!sidebar) return false;

    const tag = el.tagName;
    if (tag === "SPAN" || tag === "DIV" || tag === "A") {
      if (el.querySelector("svg, button, img, input, mat-icon, gmat-icon, [class*='icon'], [class*='Icon'], [class*='symbol'], [class*='Symbol']")) {
        return false;
      }
      const isHistoryItem = el.closest("[class*='history'], [class*='History'], [class*='conversation'], [class*='Conversation'], [class*='chat-list']");
      if (isHistoryItem) {
        const text = (el.textContent || "").trim();
        const lowerText = text.toLowerCase();
        if (lowerText.includes("new chat") || lowerText.includes("recent") || lowerText.includes("محادثة جديدة") || lowerText.includes("الأحدث") || lowerText.includes("البحث") || lowerText.includes("المكتبة") || lowerText.includes("دفتر")) {
          return false;
        }
        return true;
      }
    }
    return false;
  }

  /** Only leaf-ish blocks — avoids flipping whole chat containers */
  function isBlockTarget(el) {
    if (!el || el.nodeType !== 1) return false;
    if (isIcon(el)) return false;

    // Skip obvious UI controls
    const role = el.getAttribute("role");
    if (role === "button" || role === "tab" || role === "menuitem" || role === "checkbox" || role === "switch") return false;
    const tag = el.tagName;
    if (tag === "BUTTON" || tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return false;
    const cls = (el.className || "").toString().toLowerCase();
    if (/\b(button|btn|chip|badge|tag|label|tab|menuitem)\b/.test(cls)) return false;

    const inSidebar = el.closest("aside, nav, header, [role='navigation'], [role='menubar'], [role='menu'], [role='banner'], .sidebar, .side-bar, .navigation, .nav, .menu, .toolbar");
    if (inSidebar) {
      if (!isSidebarConversationTitle(el)) return false;
    }

    // 🧠 AI Intelligence: Skip coding, math, and specific UI elements so it "knows each text's job"
    if (currentConfig.mathProtect) {
      if (el.closest?.("code, pre, kbd, samp, svg, math, .math, .mjx-container, .katex-display, .katex, mjx-math")) return false;
    } else {
      if (el.closest?.("code, pre, kbd, samp, svg")) return false;
    }

    if (LIST_TAGS.has(tag) || BLOCK_TAGS.has(tag)) return true;
    if (tag === "SPAN" || tag === "DIV") {
      // Don't target layout/block wrappers; only leaf text blocks (even long messages up to 12k chars)
      if (el.querySelector?.("p, li, ul, ol, h1, h2, h3, h4, h5, h6, table, pre, blockquote, math, article, section, div")) {
        return false;
      }
      const t = (el.textContent || "").trim();
      return t.length >= 2 && t.length <= 12000;
    }
    return false;
  }

  // ── Table analysis ──────────────────────────────────────────────────────────
  function analyzeTableContainer(tableEl) {
    const cells = tableEl?.querySelectorAll?.("th, td") || [];
    if (!cells.length) return analyze((tableEl?.textContent || "").trim());
    let rtl = 0, ltr = 0;
    const limit = Math.min(cells.length, 16);
    for (let i = 0; i < limit; i++) {
      const d = analyze((cells[i].textContent || "").trim()).dir;
      if (d === "rtl") rtl++;
      else if (d === "ltr") ltr++;
    }
    if (rtl === 0 && ltr === 0) return { dir: "none", isMixed: false, confidence: 0, layout: "table-none" };
    return rtl >= ltr
      ? { dir: "rtl", isMixed: ltr > 0, confidence: 0.92, layout: "table-rtl" }
      : { dir: "ltr", isMixed: rtl > 0, confidence: 0.92, layout: "table-ltr" };
  }

  // ── List analysis ───────────────────────────────────────────────────────────
  function analyzeListContainer(listEl) {
    const items = listEl?.querySelectorAll?.(":scope > li") || [];
    if (!items.length) return analyze((listEl?.textContent || "").trim());
    let rtl = 0, ltr = 0;
    items.forEach((li) => {
      const d = analyze((li.textContent || "").trim()).dir;
      if (d === "rtl") rtl++;
      if (d === "ltr") ltr++;
    });
    if (ltr && !rtl) return { dir: "ltr", isMixed: false, confidence: 0.97, layout: "list-ltr" };
    if (rtl && !ltr) return { dir: "rtl", isMixed: false, confidence: 0.97, layout: "list-rtl" };
    return ltr >= rtl
      ? { dir: "ltr", isMixed: true, confidence: 0.85, layout: "list-mixed" }
      : { dir: "rtl", isMixed: true, confidence: 0.85, layout: "list-mixed" };
  }

  // ── Style application ────────────────────────────────────────────────────────
  function applyListSpacing(el, dir) {
    const tag = el.tagName;
    el.classList.add(tag === "LI" ? "hamdast-li" : "hamdast-list");
    el.classList.toggle("hamdast-ltr", dir === "ltr");
    el.classList.toggle("hamdast-rtl", dir === "rtl");
  }

  function protectChildIcons(el) {
    if (!el) return;
    const hostname = globalThis.location?.hostname || "";
    if (hostname.includes("gemini.google.com")) return;
    const targetElements = [];
    if (isIcon(el)) {
      targetElements.push(el);
    }
    if (typeof el.querySelectorAll === "function") {
      const icons = el.querySelectorAll(
        "svg, svg *, img, i, mat-icon, gmat-icon, google-symbols, material-symbols, gds-icon, " +
        "[class*='icon' i], [class*='symbol' i], [class*='logo' i], [role='img']"
      );
      icons.forEach((icon) => targetElements.push(icon));
    }
    
    targetElements.forEach((icon) => {
      icon.style.setProperty("direction", "ltr", "important");
      icon.style.setProperty("unicode-bidi", "normal", "important");
      icon.style.setProperty("text-align", "left", "important");
      
      const tag = icon.tagName.toLowerCase();
      const cls = (icon.className || "").toString();
      if (
        ["gds-icon", "mat-icon", "gmat-icon", "google-symbols", "material-symbols"].includes(tag) ||
        /\b(material-icons|google-symbols|material-symbols|gds-icon)\b/i.test(cls) ||
        cls.includes("google-symbols") || cls.includes("material-symbols") ||
        cls.includes("mat-icon") || cls.includes("gds-icon")
      ) {
        icon.style.setProperty(
          "font-family",
          "'Google Symbols', 'Material Symbols Outlined', 'Material Symbols Rounded', 'Material Symbols Sharp', 'Material Icons'",
          "important"
        );
      }
    });
  }

  function applyBlockStyles(el, a) {
    const dir = a.dir;
    el.setAttribute("dir", dir);
    el.dataset.hamdastDir = dir;
    el.dataset.hamdastMixed = a.isMixed ? "1" : "0";
    // Direction/text-align/unicode-bidi/font handled by CSS attribute selectors (perf)

    // Preserve original layout dimensions (no extra line-height/margins)

    el.classList.toggle("hamdast-mixed", !!a.isMixed);
    el.classList.toggle("hamdast-ltr", dir === "ltr");
    el.classList.toggle("hamdast-rtl", dir === "rtl");
    if (isListEl(el)) applyListSpacing(el, dir);
  }

  function clearWrongContainerDir(el) {
    if (!el?.parentElement) return;
    let p = el.parentElement;
    for (let i = 0; i < 4 && p; i++) {
      const tag = p.tagName;
      if (tag === "ARTICLE" || tag === "MAIN" || tag === "BODY" || tag === "HTML") break;
      if (BLOCK_TAGS.has(tag) || LIST_TAGS.has(tag)) break;
      if (p.dataset?.hamdastDir && p.querySelector?.("p, li, ul, ol, h1, h2, h3")) {
        p.removeAttribute("dir");
        p.style.removeProperty("direction");
        p.style.removeProperty("text-align");
        p.style.removeProperty("unicode-bidi");
        delete p.dataset.hamdastDir;
        delete p.dataset.hamdastProcessed;
        delete p.dataset.hamdastText;
      }
      p = p.parentElement;
    }
  }

  const ARABIC_NUMERALS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  function convertToEasternNumerals(node) {
    // [ICON GUARD FINAL] الفحص الصارم لمنع لمس أي نص يخص الأيقونات
    if (node.nodeType === Node.TEXT_NODE && node.parentElement && (
        node.parentElement.closest('svg, mat-icon, gmat-icon, gds-icon, .material-symbols-outlined, .material-icons, .google-symbols, [class*="material-symbols-"], [class*="lumi-symbols"], [class*="luminous-symbols"]')
    )) {
        return; // تخطي كامل ومنع القص أو التغيير
    }
    if (node.nodeType === 3) {
      if (/[0-9]/.test(node.nodeValue)) {
        node.nodeValue = node.nodeValue.replace(/[0-9]/g, w => ARABIC_NUMERALS[w]);
      }
    } else if (node.nodeType === 1) {
      const tag = node.tagName;
      if (tag === "CODE" || tag === "PRE" || tag === "KBD" || tag === "SAMP") return;
      if (currentConfig.mathProtect && node.closest && node.closest("math, .math, .mjx-container, .katex-display, .katex, mjx-math")) return;
      for (let child = node.firstChild; child; child = child.nextSibling) {
        convertToEasternNumerals(child);
      }
    }
  }

  // ── Apply to DOM element ─────────────────────────────────────────────────────
  function applyToElement(el, opts = {}) {
    if (!el || el.nodeType !== 1) return false;
    if (!opts.skipTargetCheck && !isBlockTarget(el) && !isListEl(el)) return false;

    // [ICON GUARD] Skip element if it IS an icon or lives inside one
    if (el.closest?.('svg, mat-icon, gmat-icon, gds-icon, .material-symbols-outlined, .material-icons, [class*="material-symbols-"], .google-symbols, [class*="lumi-symbols"], [class*="luminous-symbols"]')) return false;

    const tag = el.tagName;
    const text = (tag === "TEXTAREA" || tag === "INPUT")
      ? (typeof el.value === "string" ? el.value : "")
      : (typeof el.textContent === "string" ? el.textContent : "");
    const normalized = text.trim();
    if (!normalized) return false;
    const a = tag === "OL" || tag === "UL"
      ? analyzeListContainer(el)
      : tag === "TABLE"
        ? analyzeTableContainer(el)
        : analyze(normalized);
    if (a.dir === "none") return false;

    if (
      el.dataset.hamdastText === normalized &&
      el.dataset.hamdastDir === a.dir &&
      el.dataset.hamdastMixed === (a.isMixed ? "1" : "0")
    ) {
      return false;
    }

    el.dataset.hamdastText = normalized;
    if (opts.applyStyle !== false) {
      applyBlockStyles(el, a);
      clearWrongContainerDir(el);

      // PRO Feature: Smart Numerals (convert 123 -> ١٢٣ in RTL blocks only)
      if (currentConfig.arabicNumerals && a.dir === "rtl") {
        convertToEasternNumerals(el);
      }
    }

    // Apply per-item direction for lists
    if ((tag === "OL" || tag === "UL") && el.querySelectorAll) {
      el.querySelectorAll(":scope > li").forEach((li) => {
        const liText = (li.textContent || "").trim();
        if (!liText) return;
        const liA = analyze(liText);
        if (liA.dir === "none") return;
        li.dataset.hamdastText = liText;
        li.dataset.hamdastProcessed = "1";
        if (opts.applyStyle !== false) applyBlockStyles(li, liA);
      });
    }

    return true;
  }

  // ── Process full chat message (block by block) ───────────────────────────────
  function applyChatBlocks(root, opts = {}) {
    if (!root || root.nodeType !== 1) return 0;
    let n = 0;
    const max = opts.max || 150;
    const sel = "p, li, ol, ul, h1, h2, h3, h4, h5, h6, blockquote, td, th, dt, dd, span, div";
    root.querySelectorAll(sel).forEach((el) => {
      if (n >= max) return;
      if (!isBlockTarget(el) && !isListEl(el)) return;
      if (applyToElement(el, opts)) n++;
    });
    return n;
  }

  // ── Clear element ────────────────────────────────────────────────────────────
  function clearElement(el) {
    if (!el) return;
    el.classList.remove("hamdast-mixed", "hamdast-ltr", "hamdast-rtl", "hamdast-li", "hamdast-list");
    [
      "direction", "text-align", "unicode-bidi",
      "padding-inline-start", "padding-inline-end",
      "margin-inline-start", "margin-inline-end", "list-style-position",
    ].forEach((p) => el.style.removeProperty(p));
    el.removeAttribute("data-hamdast-mixed");
    el.removeAttribute("data-hamdast-bidi-wrapped");
    el.querySelectorAll?.(".hamdast-bidi-run").forEach((node) => {
      const p = node.parentNode;
      if (p) p.replaceChild(document.createTextNode(node.textContent || ""), node);
    });
  }

  // ── Export ───────────────────────────────────────────────────────────────────
  global.HamdastBidi = {
    analyze,
    detectDirection,
    scanText,
    segmentRuns,
    buildIsolatedPlainText,
    applyToElement,
    applyChatBlocks,
    applyListSpacing,
    analyzeListContainer,
    clearElement,
    isBlockTarget,
    isListEl,
    hasStrongEnglishSignal,
    updateConfig,
    currentConfig,
    AR, EN,
    clearCache: () => cache.clear(),
    version: "6.0",
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
