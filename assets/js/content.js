// Hamdast Content Script (v6) - Ultra-fast, priority queue, loading badge
// Version 6.0 - Pre-warm engine, time-sliced processing, professional UX
const DEBUG = false;
const log = (...args) => DEBUG && console.debug("[Hamdast]", ...args);

// ===== ICON LIGATURE PROTECTION =====
// Handled entirely via CSS (assets/css/output.css) for zero JS overhead.
// No MutationObserver / querySelectorAll here to keep the page fast.

// ----- Early domain gate -----
const TARGET_DOMAINS = [
  "chat.openai.com",
  "chatgpt.com",
  "claude.ai",
  "copilot.microsoft.com",
  "gemini.google.com",
  "perplexity.ai",
  "aistudio.google.com",
  "poe.com",
  "grok.com",
  "chat.z.ai",
  "z.ai",
  "notebooklm.google.com",
  "chat.deepseek.com",
  "qwen.ai",
  "chat.qwen.ai",
  "manus.im",
  "manus.is",
  "bing.com",
  "mistral.ai",
  "huggingface.co",
  "cohere.com",
  "muse.ai",
  "platform.muse.ai",
  "meta.ai",
];

const CANONICAL = {
  "www.chat.openai.com": "chat.openai.com",
  "www.copilot.microsoft.com": "copilot.microsoft.com",
  "www.gemini.google.com": "gemini.google.com",
  "www.qwen.ai": "qwen.ai",
  "chat.qwen.ai": "qwen.ai",
  "www.manus.im": "manus.im",
  "manus.is": "manus.im",
  "www.manus.is": "manus.im",
  "chat.z.ai": "z.ai",
  "www.bing.com": "bing.com",
  "www.muse.ai": "muse.ai",
  "platform.muse.ai": "muse.ai",
  "www.meta.ai": "meta.ai",
};

const hostname = location.hostname;
const siteKey = TARGET_DOMAINS.find((d) => hostname.includes(d));
const canonicalSite = siteKey ? CANONICAL[siteKey] || siteKey : null;

// ── PRE-WARM: kick off engine init NOW before bootstrap runs ──────────────
// This avoids the cold-start delay when the first message appears
if (siteKey && globalThis.HamdastBidi) {
  // Engine already loaded — trigger a no-op analyze to warm up JIT
  try { globalThis.HamdastBidi.analyze("مرحبا Hello"); } catch (_) {}
} else if (siteKey) {
  // Engine not yet loaded — attach a listener to warm up when ready
  const _warmOnReady = setInterval(() => {
    if (!globalThis.HamdastBidi) return;
    clearInterval(_warmOnReady);
    try { globalThis.HamdastBidi.analyze("مرحبا Hello"); } catch (_) {}
  }, 50);
  // Stop trying after 3s
  setTimeout(() => clearInterval(_warmOnReady), 3000);
}

if (!siteKey) {
  log("Non-target domain, exiting content script");
} else if (window.__HAMDAST_CONTENT_V4__) {
  log("Already initialized, skipping");
} else {
  window.__HAMDAST_CONTENT_V4__ = true;
  bootstrap();
}

// ---------- Config ----------
// فونت ثابت: استداد لكل المواقع
const FONT_FAMILIES = {
  estedad: "'Estedad', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  default: "'Estedad', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
};
let SETTINGS = {
  fontScale: 100,
  lineHeight: 1.68,
  liteMode: false,
  nightMode: false,
  letterSpacing: 0,
  siteModes: {},
  siteTypography: {},
  theme: "system",
  customFont: "default",
  textJustify: false,
  arabicNumerals: false,
  smartCache: true,
  mathProtect: true
};

function getSiteTypography() {
  const typo = SETTINGS.siteTypography?.[canonicalSite] || {};
  return {
    customFont: typo.customFont || SETTINGS.customFont || "default",
    fontScale: Number(typo.fontScale) || Number(SETTINGS.fontScale) || 100,
    lineHeight: Number(typo.lineHeight) || Number(SETTINGS.lineHeight) || 1.68,
    hasCustomLineHeight: !!typo.lineHeight,
    hasCustomFontScale: !!(typo.fontScale || (SETTINGS.fontScale && SETTINGS.fontScale !== 100)),
  };
}

let _cachedFontSettings = null;
let _cachedFontFamily = null;
function getPreferredFontFamily() {
  const typo = getSiteTypography();
  const key = typo.customFont + "|" + typo.fontScale;
  if (_cachedFontSettings === key) return _cachedFontFamily;
  _cachedFontSettings = key;
  let r;
  if (typo.customFont && typo.customFont !== "default") {
    if (typo.customFont === "Tajawal") r = "'Tajawal', 'Estedad', sans-serif";
    else if (typo.customFont === "Cairo") r = "'Cairo', 'Estedad', sans-serif";
    else if (typo.customFont === "Almarai") r = "'Almarai', 'Estedad', sans-serif";
    else if (typo.customFont === "system-ui") r = "system-ui, -apple-system, sans-serif";
    else r = `'${typo.customFont}', 'Estedad', sans-serif`;
  } else {
    r = FONT_FAMILIES.estedad;
  }
  _cachedFontFamily = r;
  return r;
}

function loadSettings() {
  return new Promise((resolve) => {
    if (!chrome?.storage?.local) {
      resolve();
      return;
    }
    chrome.storage.local.get(
      ["fontScale", "liteMode", "nightMode", "letterSpacing", "siteModes", "siteTypography", "theme", "customFont", "textJustify", "arabicNumerals", "smartCache", "mathProtect"],
      (r) => {
        if (!chrome.runtime?.lastError && r) {
          if (r.fontScale !== undefined) SETTINGS.fontScale = Number(r.fontScale) || 100;
          if (r.liteMode !== undefined) SETTINGS.liteMode = !!r.liteMode;
          if (r.nightMode !== undefined) SETTINGS.nightMode = !!r.nightMode;
          if (r.letterSpacing !== undefined) SETTINGS.letterSpacing = Number(r.letterSpacing) || 0;
          if (r.siteModes && typeof r.siteModes === "object") SETTINGS.siteModes = r.siteModes;
          if (r.siteTypography && typeof r.siteTypography === "object") SETTINGS.siteTypography = r.siteTypography;
          if (r.theme !== undefined) SETTINGS.theme = r.theme;
          if (r.customFont !== undefined) SETTINGS.customFont = r.customFont;
          if (r.textJustify !== undefined) SETTINGS.textJustify = !!r.textJustify;
          if (r.arabicNumerals !== undefined) SETTINGS.arabicNumerals = !!r.arabicNumerals;
          if (r.smartCache !== undefined) SETTINGS.smartCache = !!r.smartCache;
          if (r.mathProtect !== undefined) SETTINGS.mathProtect = !!r.mathProtect;
        }
        _cachedFontSettings = null;
        applyGlobalFontScale();
        
        // Pass SETTINGS to bidi-engine if needed
        if (globalThis.HamdastBidi && typeof globalThis.HamdastBidi.updateConfig === "function") {
           globalThis.HamdastBidi.updateConfig(SETTINGS);
        }
        resolve();
      }
    );
  });
}

function getEffectiveMode() {
  const perSite = SETTINGS.siteModes?.[canonicalSite];
  if (perSite === "font_only" || perSite === "rtl_only" || perSite === "full") return perSite;
  return SETTINGS.liteMode ? "rtl_only" : "full";
}

function applyGlobalFontScale() {
  try {
    const root = document && document.documentElement ? document.documentElement : null;
    if (!root) return;

    const typo = getSiteTypography();
    root.style.setProperty("--hamdast-font-scale", String(typo.fontScale));
    root.style.setProperty("--hamdast-line-height", String(typo.lineHeight));

    const fontFamily = getPreferredFontFamily();
    root.style.setProperty("--hamdast-font-family", fontFamily);
    root.style.setProperty("--hamdast-letter-spacing", `${SETTINGS.letterSpacing || 0}px`);
    
    // Inject or toggle justify class
    root.classList.toggle("hamdast-night-mode", !!SETTINGS.nightMode);
    
    // Manage Text Justify
    if (SETTINGS.textJustify) {
       root.classList.add("hamdast-justify-enabled");
       if (!document.getElementById("hamdast-justify-style")) {
         const style = document.createElement("style");
         style.id = "hamdast-justify-style";
         style.textContent = `
           .hamdast-rtl, [data-hamdast-dir="rtl"] {
             text-align: justify !important;
           }
         `;
         document.head.appendChild(style);
       }
    } else {
       root.classList.remove("hamdast-justify-enabled");
       document.getElementById("hamdast-justify-style")?.remove();
    }
  } catch (e) {
    log("applyGlobalFontScale error", e);
  }
}

const CONFIG = {
  OBSERVER_CONFIG: { childList: true, subtree: true },
  SITES: {
    "chat.openai.com": {
      inputs: [
        "#prompt-textarea",
        "[data-testid='text-input']",
        "[contenteditable='true'][id='prompt-textarea']",
        "textarea[data-id]",
        "textarea",
        "[contenteditable='true']",
      ],
      responses: [
        "[data-message-author-role='assistant'] .markdown",
        "[data-message-author-role='assistant']",
        "article[data-message-author-role='assistant']",
        "[data-message-author-role='user'] > div > div",
        ".markdown.prose",
        ".markdown",
        "[class*='prose']",
      ],
    },
    "chatgpt.com": {
      inputs: [
        "#prompt-textarea",
        "[data-testid='text-input']",
        "[contenteditable='true'][id='prompt-textarea']",
        "textarea[data-id]",
        "textarea",
        "[contenteditable='true']",
      ],
      responses: [
        "[data-message-author-role='assistant'] .markdown",
        "[data-message-author-role='assistant']",
        "article[data-message-author-role='assistant']",
        "[data-message-author-role='user'] > div > div",
        ".markdown.prose",
        ".markdown",
        "[class*='prose']",
      ],
    },
    "claude.ai": {
      inputs: [".ProseMirror.break-words", "[contenteditable='true']", "textarea"],
      responses: [
        ".font-claude-message",
        "[data-testid='message-content']",
        ".ProseMirror",
        "[data-testid*='message']",
        "article",
        "[role='article']",
        "main article",
        ".message",
      ],
    },
    "copilot.microsoft.com": {
      inputs: ["#userInput", "textarea", "[contenteditable='true']"],
      responses: ["[data-content='ai-message']", ".ai-message-content"],
    },
    "gemini.google.com": {
      inputs: [
        ".ql-editor.textarea",
        "[contenteditable='true']",
        "textarea",
        "[contenteditable]",
        ".ql-editor",
        "[role='textbox']",
        "div[contenteditable='true']",
      ],
      responses: [
        ".message-content",
        "[data-message-content]",
        ".markdown",
        "main article",
        "[data-qa*='message']",
        "[role='article']",
        "[data-md]",
        "[data-text]",
        ".prose",
        "article",
        ".message",
        "[data-message]",
        "[data-role='assistant']",
        "[data-role='user']",
        "div[data-message]",
        "div[role='article']",
        "main div[role='article']",
        "main > div > div",
        "[class*='message']",
        "[class*='Message']",
        "[class*='response']",
        "[class*='Response']",
      ],
    },
    "perplexity.ai": {
      inputs: [".w-full.font-sans.caret-superDuper", "textarea", "[contenteditable='true']"],
      responses: [
        ".prose",
        "[data-prose]",
        "[data-testid*='message']",
        "article",
        "[role='article']",
        "main article",
        ".message",
      ],
    },
    "aistudio.google.com": {
      inputs: ["textarea", "[contenteditable='true']"],
      responses: [".ms-text-chunk", ".chat-turn-container", "main [role='article']"],
    },
    "poe.com": {
      inputs: ["textarea", "[contenteditable='true']", "[class*='GrowingTextArea'] textarea"],
      responses: [
        "[class*='ChatMessage_chatMessage']",
        "[class*='Message_content']",
        "[class*='MarkdownAnswer']",
      ],
    },
    "grok.com": {
      inputs: ["textarea", "[contenteditable='true']"],
      responses: ["[role='main'] article", "[data-message-author-role='assistant']", "main"],
    },
    "chat.z.ai": {
      inputs: ["textarea", "[contenteditable='true']"],
      responses: [
        "article",
        "[role='article']",
        ".message",
        "[class*='message']",
        "[class*='Message']",
        "[data-message]",
        "[data-role]",
        "[class*='bubble']",
        "[class*='Bubble']",
        "[class*='chat-message']",
        "[class*='ChatMessage']",
      ],
    },
    "z.ai": {
      inputs: ["textarea", "[contenteditable='true']"],
      responses: [
        "article",
        "[role='article']",
        ".message",
        "[class*='message']",
        "[class*='Message']",
        "[data-message]",
        "[data-role]",
        "[class*='bubble']",
        "[class*='Bubble']",
        "[class*='chat-message']",
        "[class*='ChatMessage']",
      ],
    },
    "notebooklm.google.com": {
      inputs: ["textarea", "[contenteditable='true']"],
      responses: [
        ".conversation",
        ".message",
        "main [data-message]",
        "[data-testid*='chat-message']",
        "[data-message-role]",
        "main article",
        "[data-qa*='message']",
        "[data-testid*='message']",
        ".lm-message",
        ".lm-chat-message",
      ],
    },
    "chat.deepseek.com": {
      inputs: ["textarea", "[contenteditable='true']"],
      responses: [
        "[role='main'] article",
        "[data-message-author-role='assistant']",
        ".message",
        "article",
        "[role='article']",
        "main article",
        "[data-testid*='message']",
        "[data-message]",
      ],
    },
    "qwen.ai": {
      inputs: ["textarea", "[contenteditable='true']"],
      responses: [
        "[role='main']",
        "article",
        ".message",
        "[data-testid*='message']",
        ".markdown",
        "[data-role*='message']",
        ".chat-message",
        ".assistant",
        ".message-item",
        "[aria-label*='assistant']",
      ],
    },
    "manus.im": {
      inputs: [
        "textarea",
        "[contenteditable='true']",
        "[role='textbox']",
        "input[type='text']",
        "[data-slate-editor]",
      ],
      responses: [
        ".previewer-markdown",
        "[data-slate-node='text']",
        ".markdown-loading",
        "[role='region']",
      ],
    },
    "manus.is": {
      inputs: [
        "textarea",
        "[contenteditable='true']",
        "[role='textbox']",
        "input[type='text']",
        "[data-slate-editor]",
      ],
      responses: [
        ".previewer-markdown",
        "[data-slate-node='text']",
        ".markdown-loading",
        "[role='region']",
      ],
    },
    "bing.com": {
      inputs: ["textarea", "[contenteditable='true']", "[role='textbox']"],
      responses: ["article", "[role='article']", ".message", "[data-message]", "main [role='main']", "[class*='message']", "[class*='response']"],
    },
    "mistral.ai": {
      inputs: ["textarea", "[contenteditable='true']"],
      responses: ["article", "[role='article']", ".message", "[data-message]", "main", "[class*='message']", "[class*='Message']", "[class*='response']"],
    },
    "huggingface.co": {
      inputs: ["textarea", "[contenteditable='true']"],
      responses: ["article", "[role='article']", ".message", "[data-message]", "main", "[class*='message']", "[class*='chat']"],
    },
    "cohere.com": {
      inputs: ["textarea", "[contenteditable='true']"],
      responses: ["article", "[role='article']", ".message", "[data-message]", "main", "[class*='message']", "[class*='response']"],
    },
    "muse.ai": {
      inputs: ["textarea", "[contenteditable='true']", "[role='textbox']"],
      responses: ["article", "[role='article']", ".markdown", "[class*='prose']", "[class*='message']", "[class*='Message']", "[class*='chat' i]", "[class*='bubble' i]", "[class*='whitespace-pre-wrap']", "[data-message]", "main", "[role='main']"],
    },
    "platform.muse.ai": {
      inputs: ["textarea", "[contenteditable='true']", "[role='textbox']"],
      responses: ["article", "[role='article']", ".markdown", "[class*='prose']", "[class*='message']", "[class*='Message']", "[class*='chat' i]", "[class*='bubble' i]", "[class*='whitespace-pre-wrap']", "[data-message]", "main", "[role='main']"],
    },
    "meta.ai": {
      inputs: ["textarea", "[contenteditable='true']", "[role='textbox']"],
      responses: ["article", "[role='article']", ".markdown", "[class*='prose']", "[class*='message']", "[class*='Message']", "[class*='chat' i]", "[class*='bubble' i]", "[class*='whitespace-pre-wrap']", "[data-message]", "main", "[role='main']"],
    },
  },
};

// ---------- Bidi engine (v5 - ultra-smart AR/EN intelligence) ----------
const Bidi = () => globalThis.HamdastBidi;
const AR_FA_WORD = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\u0590-\u05FF]/u;
const HAS_EN = /[A-Za-z]/;
const RLE = "\u202B";

// Patterns that are ALWAYS LTR regardless of mixed content
const FORCE_LTR_PATTERNS = [
  /^\s*```/,                                    // code blocks
  /^[A-Z][a-z]+(\s+[A-Z]?[a-z]+)+\s*[.?!]?$/, // Normal English sentences
  /^[a-z]+\s+[a-z]+/,                          // lowercase English words
  /^\d+[.)\s]+[A-Za-z]/,                       // Numbered lists EN
  /^#{1,6}\s+[A-Za-z]/,                        // Markdown headings EN
];

function isForceEnglish(text) {
  const t = text.trim();
  for (const p of FORCE_LTR_PATTERNS) {
    if (p.test(t)) return true;
  }
  return false;
}

function detectDirection(text = "") {
  const engine = Bidi();
  if (!engine) return "none";
  if (!text || !text.trim()) return "none";

  // Fast path: pure Arabic
  if (AR_FA_WORD.test(text) && !HAS_EN.test(text)) return "rtl";
  // Fast path: pure English (no Arabic at all)
  if (!AR_FA_WORD.test(text) && HAS_EN.test(text)) return "ltr";

  const lines = text
    .split(/\r?\n+/)
    .map((l) => l.trim())
    .filter((l) => l && (AR_FA_WORD.test(l) || HAS_EN.test(l)));

  if (lines.length > 1) {
    let rtl = 0, ltr = 0;
    let rtlWeight = 0, ltrWeight = 0;
    for (const line of lines) {
      const d = engine.detectDirection(line);
      if (d === "rtl") { rtl++; rtlWeight += line.length; }
      if (d === "ltr") { ltr++; ltrWeight += line.length; }
    }
    if (rtl && !ltr) return "rtl";
    if (ltr && !rtl) return "ltr";
    // Weighted decision
    if (rtlWeight > ltrWeight * 1.3) return "rtl";
    if (ltrWeight > rtlWeight * 1.3) return "ltr";
    return engine.detectDirection(lines[0]);
  }

  return engine.detectDirection(text);
}

// ══════════════════════════════════════════════════════════════════════════════
// LOADING BADGE — Professional processing indicator
// ══════════════════════════════════════════════════════════════════════════════
const LoadingBadge = (() => {
  let _el = null;
  let _hideTimer = null;
  let _active = false;

  function _create() {
    if (_el && document.body?.contains(_el)) return _el;
    const badge = document.createElement("div");
    badge.id = "hamdast-loading-badge";
    badge.innerHTML =
      `<span class="hbadge-icon">🤖</span>` +
      `<span class="hbadge-text">جاري التنسيق</span>` +
      `<div class="hbadge-spinner"></div>`;
    document.body?.appendChild(badge);
    _el = badge;
    return badge;
  }

  function show() {
    if (!document.body) return;
    _active = true;
    clearTimeout(_hideTimer);
    const badge = _create();
    badge.classList.remove("hamdast-badge-hiding");
  }

  function hide(delay = 600) {
    _active = false;
    clearTimeout(_hideTimer);
    _hideTimer = setTimeout(() => {
      if (_active) return;
      if (!_el) return;
      _el.classList.add("hamdast-badge-hiding");
      setTimeout(() => {
        if (_el && !_active) {
          _el.remove();
          _el = null;
        }
      }, 400);
    }, delay);
  }

  return { show, hide };
})();

// ══════════════════════════════════════════════════════════════════════════════
// PRIORITY TIME-SLICED QUEUE — Virtualized Viewport-First Processing
// ══════════════════════════════════════════════════════════════════════════════
const _qHigh = [];  // Elements in viewport — processed immediately
let _qScheduled = false;
let _qActive = false;
const FRAME_BUDGET_MS = 12;    // Max ms to spend per frame (ultra smooth 60fps)

// IntersectionObserver to classify elements as viewport vs off-screen
let _viewportSet = null; // We'll use a WeakSet for O(1) lookup
try {
  _viewportSet = new WeakSet();
  const _io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        _viewportSet.add(e.target);
        // If element enters the viewport buffer and hasn't been processed, queue it instantly
        if (!e.target.dataset.hamdastProcessed) {
          enqueueProcess(e.target);
        }
      } else {
        _viewportSet.delete(e.target);
      }
    }
  }, { rootMargin: "1500px" }); // Massive 1500px lookahead for seamless scrolling
  window.__hamdast_io = _io; // keep reference
} catch (_) { _viewportSet = null; }

const ICON_ANCESTOR_SEL = 'svg, mat-icon, gmat-icon, gds-icon, .material-symbols-outlined, .material-icons, .google-symbols, [class*="material-symbols-"], [class*="lumi-symbols"], [class*="luminous-symbols"]';

function getElementText(el) {
  if (!el) return "";
  const tag = el.tagName;
  if (tag === "TEXTAREA" || tag === "INPUT") {
    return typeof el.value === "string" ? el.value : "";
  }
  return typeof el.textContent === "string" ? el.textContent : "";
}

function enqueueProcess(el) {
  if (!el || el.nodeType !== 1) return;
  const txt = getElementText(el).trim();
  if (el.dataset.hamdastProcessed === "1" && el.dataset.hamdastText === txt) return; // Already processed!
  if (el.__hamdast_enqueued) return; // Prevent duplicate queuing

  // [ICON GUARD] Skip element if it IS an icon or lives inside one — no processing, no text modification, no direction/font changes
  if (isIcon(el) || el.closest?.(ICON_ANCESTOR_SEL)) {
    el.dataset.hamdastSkipped = "1";
    return;
  }

  const inView = _viewportSet ? _viewportSet.has(el) : true;
  
  if (inView) {
    el.__hamdast_enqueued = true;
    _qHigh.push(el);
    if (!_qScheduled) {
      _qScheduled = true;
      requestAnimationFrame(_flushQueue);
    }
  } else {
    // True Virtualization: Do NOT queue off-screen elements. 
    // They will be queued automatically by the IntersectionObserver when the user scrolls near them.
    if (window.__hamdast_io) {
      try { window.__hamdast_io.observe(el); } catch (_) {}
    }
  }
}

function _flushQueue() {
  _qScheduled = false;
  _qActive = true;
  const t0 = performance.now();
  let processed = 0;

  // Process high-priority (viewport) elements first, time-sliced
  while (_qHigh.length > 0 && (performance.now() - t0) < FRAME_BUDGET_MS) {
    const el = _qHigh.shift();
    if (el) {
      el.__hamdast_enqueued = false; // Reset queue state
      try { applyDirectionAndFont(el); } catch (_) {}
      processed++;
    }
  }

  if (_qHigh.length > 0) {
    _qScheduled = true;
    if (_qHigh.length > 40) LoadingBadge.show();
    requestAnimationFrame(_flushQueue);
  } else {
    _qActive = false;
    LoadingBadge.hide(400);
  }
}

/** Back-compat alias */
const processQueue = { size: 0 };


/** Apply bidi per block inside chat messages (not whole containers) */
function processChatBidi(scope) {
  const engine = Bidi();
  if (!engine) return;
  if (getEffectiveMode() === "font_only") return;

  let roots = scope
    ? [scope]
    : Array.from(
        document.querySelectorAll(
          "article, [role='article'], [data-message-author-role], .markdown, .message-content, [data-message], [class*='Message'], .prose, " +
          ".previewer-markdown, [data-slate-node='text'], [role='log']"
        )
      );
  // Fallback for React/Tailwind chat apps (e.g. Muse AI) that don't use article/.markdown wrappers
  if (!roots.length) {
    roots = Array.from(document.querySelectorAll("main, [role='main']"));
    if (!roots.length && document.body) roots = [document.body];
  }
  const isMuse = siteKey === "muse.ai" || siteKey === "platform.muse.ai" || siteKey === "meta.ai";
  roots.forEach((root) => {
    if (!root || isInSidebarOrMenu(root)) return;
    try {
      const sel = siteKey === "gemini.google.com"
        ? "p, li, ol, ul, h1, h2, h3, h4, h5, h6, blockquote, table, td, th, dt, dd"
        : isMuse
          ? "p, li, ol, ul, h1, h2, h3, h4, h5, h6, blockquote, table, td, th, dt, dd, div"
          : "p, li, ol, ul, h1, h2, h3, h4, h5, h6, blockquote, table, td, th, dt, dd, span, div";
      root.querySelectorAll(sel).forEach((el) => {
        if (isIcon(el) || isInSidebarOrMenu(el)) return;
        if (el.tagName === "DIV" && !engine.isBlockTarget(el)) return;
        if (_viewportSet && window.__hamdast_io) {
          try { window.__hamdast_io.observe(el); } catch (_) {}
        }
        enqueueProcess(el);
      });
    } catch (_) {}
  });
}

function isIcon(el) {
  if (!el || el.nodeType !== 1) return true;
  if (el.__hamdast_is_icon !== undefined) return el.__hamdast_is_icon;

  const tag = el.tagName.toLowerCase();
  if (["svg", "img", "picture", "canvas", "video", "i", "path", "circle", "rect", "polygon", "g", "mat-icon", "gmat-icon", "google-symbols", "material-symbols", "gds-icon"].includes(tag)) {
    el.__hamdast_is_icon = true;
    return true;
  }
  
  // Claude / Google icon attributes
  if (
    el.getAttribute("data-cds") === "Icon" ||
    el.dataset.cds === "Icon" ||
    el.dataset.icon !== undefined ||
    el.dataset.matIconName !== undefined ||
    el.hasAttribute("fonticon") ||
    el.getAttribute("role") === "img"
  ) {
    el.__hamdast_is_icon = true;
    return true;
  }

  const cls = (el.className || "").toString();
  if (
    /\b(icon|material-icons|fa-|bi-|ri-|lucide|glyph|anticon|svg|MuiSvgIcon|google-symbols|material-symbols|gds-icon|lumi-symbols|luminous-symbols)\b/i.test(cls) ||
    cls.includes("google-symbols") ||
    cls.includes("material-symbols") ||
    cls.includes("mat-icon") ||
    cls.includes("gmat-icon") ||
    cls.includes("gds-icon") ||
    cls.includes("lumi-symbols") ||
    cls.includes("luminous-symbols")
  ) {
    el.__hamdast_is_icon = true;
    return true;
  }
  
  // Inline style check for Anthropicons
  const styleAttr = el.getAttribute("style") || "";
  if (styleAttr.toLowerCase().includes("anthropicons")) {
    el.__hamdast_is_icon = true;
    return true;
  }

  el.__hamdast_is_icon = false;
  return false;
}

const PRIMARY_SIDEBAR_SEL = "nav, aside, header, [role='navigation'], [role='menu'], [role='menubar'], [role='complementary'], [role='banner'], [role='toolbar'], .toolbar, .mdc-top-app-bar";
const SECONDARY_SIDEBAR_SEL = ".sidebar, .side-bar, [data-testid*='sidebar'], [aria-label*='navigation' i], [aria-label*='sidebar' i], [class*='sidebar' i], .session-item";
const CHAT_ANCESTOR_SEL = "article, [role='article'], [data-message-author-role], .markdown, [data-message], [data-testid*='message'], [data-qa*='message'], .previewer-markdown, [data-slate-node='text']";

function isInSidebarOrMenu(el) {
  if (!el) return false;
  if (el.__hamdast_in_menu !== undefined) return el.__hamdast_in_menu;

  // Perplexity: keep sidebar LTR but allow Arabic history items to be RTL
  if (siteKey === "perplexity.ai" && el.closest?.("[class*='group/sidebar']")) {
    const item = el.closest("a, button");
    if (!item) { el.__hamdast_in_menu = true; return true; }
    const itemText = (item.textContent || "").trim();
    if (!itemText) { el.__hamdast_in_menu = true; return true; }
    const res = !AR_FA_WORD.test(itemText);
    el.__hamdast_in_menu = res;
    return res;
  }

  // Fast combined closest() checks (2-3 traversals instead of 30+)
  const primaryAncestor = el.closest?.(PRIMARY_SIDEBAR_SEL);
  if (primaryAncestor) {
    const inChat = primaryAncestor.closest?.(CHAT_ANCESTOR_SEL);
    if (!inChat) {
      el.__hamdast_in_menu = true;
      return true;
    }
  }

  if (el.closest?.(CHAT_ANCESTOR_SEL)) {
    el.__hamdast_in_menu = false;
    return false;
  }

  if (el.closest?.(SECONDARY_SIDEBAR_SEL)) {
    el.__hamdast_in_menu = true;
    return true;
  }

  el.__hamdast_in_menu = false;
  return false;
}

function shouldSkipFont(el) {
  if (!el) return true;
  if (el.__hamdast_skip_font !== undefined) return el.__hamdast_skip_font;

  if (isIcon(el)) {
    el.__hamdast_skip_font = true;
    return true;
  }
  if (siteKey === "notebooklm.google.com") {
    if (el.closest("header, [role='toolbar'], .toolbar, .mdc-top-app-bar")) {
      el.__hamdast_skip_font = true;
      return true;
    }
  }
  el.__hamdast_skip_font = false;
  return false;
}

function protectChildIcons(el) {
  if (!el) return;
  if (siteKey === "gemini.google.com") return;
  const targetElements = [];
  if (isIcon(el)) {
    targetElements.push(el);
  }
  if (typeof el.querySelectorAll === "function") {
    const icons = el.querySelectorAll(
      "svg, svg *, img, i, mat-icon, gmat-icon, google-symbols, material-symbols, gds-icon, " +
      "[class*='icon' i], [class*='symbol' i], [class*='logo' i], [role='img'], [data-cds='Icon'], [style*='anthropicons' i]"
    );
    icons.forEach((icon) => targetElements.push(icon));
  }
  
  targetElements.forEach((icon) => {
    icon.style.setProperty("direction", "ltr", "important");
    icon.style.setProperty("unicode-bidi", "normal", "important");
    icon.style.setProperty("text-align", "left", "important");
    
    // If it's a Google/Material symbol or custom icon tag, force the correct font family inline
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

function applyDirectionAndFont(el) {
  try {
    if (!el || !el.nodeType || el.nodeType !== 1) return;
    if (el.dataset.hamdastSkipped === "1") return;

    // [GUARD] Skip if element IS an icon or lives inside one — لا تعديل للنصوص أو الاتجاهات
    if (isIcon(el) || el.closest?.(ICON_ANCESTOR_SEL)) {
      el.dataset.hamdastSkipped = "1";
      return;
    }

    if (el.__hamdast_in_code !== undefined) {
      if (el.__hamdast_in_code) return;
    } else {
      const inCode = !!(el.tagName === "CODE" || el.tagName === "PRE" || el.closest?.("code, pre"));
      el.__hamdast_in_code = inCode;
      if (inCode) return;
    }

    if (el.tagName === "SCRIPT" || el.tagName === "STYLE") return;

    // ── Fast pre-checks ─────────────────────────────────────────────────────
    // Perplexity: never set direction on sidebar wrapper
    if (siteKey === "perplexity.ai" && typeof el.querySelector === "function") {
      if (el.querySelector("[class*='group/sidebar']")) return;
    }
    // DeepSeek/Z.ai: never flip layout containers
    if (siteKey === "chat.deepseek.com" || siteKey === "chat.z.ai" || siteKey === "z.ai") {
      if (el === document.body || el === document.documentElement) return;
      if (typeof el.querySelector === "function") {
        const hasSidebarLike = !!el.querySelector(
          "nav, aside, [role='navigation'], [role='menu'], [class*='sidebar' i], [class*='Sidebar' i], [class*='menu' i]"
        );
        const hasChatLike = !!el.querySelector(
          "article, [role='article'], [data-message], [data-testid*='message'], textarea, [contenteditable='true'], main, [role='main'], .ds-message"
        );
        if (hasSidebarLike && hasChatLike) return;
        if (hasSidebarLike) return;
        // [ICON SLICE GUARD] منع قص نصوص الأيقونات (class-based only for perf)
        if (el && el.closest?.('.material-symbols-outlined, .material-icons, mat-icon, .google-symbols, [class*="material-symbols-"]')) return;
        const text = (el.textContent || el.textContent || "").slice(0, 500);
        const hasNewChat = /new\s*chat/i.test(text) || /چت\s*جدید/i.test(text);
        const hasDeepSeekLayout = hasNewChat && (el.querySelector("textarea, .ds-message, [class*='ds-scroll-area']") || el.childElementCount >= 2);
        if (hasDeepSeekLayout) return;
      }
    }
    // ChatGPT: never flip main layout
    if (siteKey === "chat.openai.com" || siteKey === "chatgpt.com") {
      if (el === document.body || el === document.documentElement) return;
      if (typeof el.querySelector === "function") {
        const hasSidebarLike = !!el.querySelector("nav, aside, [role='navigation']");
        const hasChatLike = !!el.querySelector("main, [role='main'], article");
        if (hasSidebarLike && hasChatLike) return;
      }
    }

    // ── Sidebar/menu check ───────────────────────────────────────────────────
    const inMenu = isInSidebarOrMenu(el);
    const typo = getSiteTypography();
    const fontFamily = getPreferredFontFamily();
    const applyFontOnly = (target) => {
      if (shouldSkipFont(target)) return;
      target.style.setProperty("font-family", fontFamily, "important");
      if (typo.fontScale !== 100) {
        target.style.setProperty("font-size", "calc(1em * var(--hamdast-font-scale) / 100)", "important");
      } else {
        target.style.removeProperty("font-size");
      }
      if (typo.hasCustomLineHeight) {
        target.style.setProperty("line-height", "var(--hamdast-line-height)", "important");
      }
      if (SETTINGS.letterSpacing) target.style.setProperty("letter-spacing", "var(--hamdast-letter-spacing)", "important");
    };
    if (inMenu) { applyFontOnly(el); return; }

    // NotebookLM: only process within Chat section
    if (siteKey === "notebooklm.google.com") {
      const nlSelectors = [
        '[aria-label*="Chat" i]', '[data-testid*="chat" i]',
        '.conversation', '[data-testid*="chat-message"]',
        '.lm-chat-message', '.message'
      ];
      let chatContainer = null;
      for (const sel of nlSelectors) {
        try {
          const found = document.querySelector(sel);
          if (found) {
            chatContainer = found.closest('section, [role="region"]');
            if (!chatContainer) chatContainer = found.closest('main > div, main > div > div');
            if (chatContainer) break;
          }
        } catch (e) { continue; }
      }
      if (chatContainer && !chatContainer.contains(el)) {
        const isInput = el.tagName === "TEXTAREA" || el.getAttribute("contenteditable") === "true";
        if (!isInput) return;
        if (chatContainer && !chatContainer.contains(el)) return;
      }
    }

    const effectiveMode = getEffectiveMode();
    const rawText = getElementText(el);
    if (!rawText || !rawText.trim()) return;
    const normalized = rawText.trim();
    // Skip non-text / symbol-only content (icons, numbers, code-ish)
    if (!AR_FA_WORD.test(normalized) && !HAS_EN.test(normalized)) return;

    const isInput = el.tagName === "TEXTAREA" || el.tagName === "INPUT" || el.isContentEditable || el.getAttribute("contenteditable") === "true" || el.getAttribute("role") === "textbox";

    // ── ULTRA FAST PATH: skip analysis for pure-language text ───────────────
    // Pure Arabic: no English letters at all
    if (!HAS_EN.test(normalized) && AR_FA_WORD.test(normalized)) {
      const alreadyRTL = el.dataset.hamdastDir === "rtl" && el.dataset.hamdastText === normalized;
      if (alreadyRTL) return;
      if (effectiveMode === "full" || effectiveMode === "rtl_only") {
        const engine = Bidi();
        if (!isInput && (engine?.isBlockTarget?.(el) || engine?.isListEl?.(el))) {
          engine.applyToElement(el, { applyStyle: true, skipTargetCheck: true });
        } else if (isInput || el.tagName === "P" || el.tagName === "LI") {
          el.setAttribute("dir", "rtl");
          el.dataset.hamdastDir = "rtl";
          el.dataset.hamdastText = normalized;
        }
      }
      if (effectiveMode === "full" || effectiveMode === "font_only") applyFontOnly(el);
      el.dataset.hamdastProcessed = "1";
      return;
    }
    // Pure English: no Arabic at all
    if (!AR_FA_WORD.test(normalized) && HAS_EN.test(normalized)) {
      const alreadyLTR = el.dataset.hamdastDir === "ltr" && el.dataset.hamdastText === normalized;
      if (alreadyLTR) return;
      if (effectiveMode === "full" || effectiveMode === "rtl_only") {
        const engine = Bidi();
        if (!isInput && (engine?.isBlockTarget?.(el) || engine?.isListEl?.(el))) {
          engine.applyToElement(el, { applyStyle: true, skipTargetCheck: true });
        } else if (isInput || el.tagName === "P" || el.tagName === "LI") {
          el.setAttribute("dir", "ltr");
          el.dataset.hamdastDir = "ltr";
          el.dataset.hamdastText = normalized;
        }
      }
      if (effectiveMode === "full" || effectiveMode === "font_only") applyFontOnly(el);
      el.dataset.hamdastProcessed = "1";
      return;
    }

    // ── Mixed text: full analysis ────────────────────────────────────────────
    const alreadyDir = el.dataset.hamdastDir;
    const alreadyText = el.dataset.hamdastText === normalized;
    const engine = Bidi();
    const analysis = engine ? engine.analyze(normalized) : { dir: detectDirection(normalized), isMixed: false };
    const dir = analysis.dir;
    if (dir === "none") return;

    // Smart cache skip
    if (
      alreadyText &&
      alreadyDir === dir &&
      (!analysis.isMixed || el.dataset.hamdastMixed === "1")
    ) {
      return;
    }

    const applyDir = effectiveMode === "full" || effectiveMode === "rtl_only";
    if (applyDir && isInput) {
      el.setAttribute("dir", dir);
      el.dataset.hamdastDir = dir;
      el.dataset.hamdastMixed = analysis.isMixed ? "1" : "0";
      el.dataset.hamdastText = normalized;
    } else if (applyDir && engine) {
      if (!engine.isBlockTarget?.(el) && !engine.isListEl?.(el)) {
        const big = ["DIV", "ARTICLE", "SECTION", "MAIN"].includes(el.tagName);
        if (big) el.dataset.hamdastSkipped = "1";
        if (effectiveMode === "full" || effectiveMode === "font_only") applyFontOnly(el);
        return;
      }
      engine.applyToElement(el, { applyStyle: true, skipTargetCheck: true });
    } else if (applyDir) {
      el.setAttribute("dir", dir);
      el.dataset.hamdastDir = dir;
      el.dataset.hamdastText = normalized;
    }

    if (effectiveMode === "full" || effectiveMode === "font_only") applyFontOnly(el);
 
    el.dataset.hamdastProcessed = "1";
    if (!el.dataset.hamdastText) el.dataset.hamdastText = normalized;
    if (applyDir && !el.dataset.hamdastDir) el.dataset.hamdastDir = dir;
  } catch (e) {
    log("applyDirectionAndFont error", e);
  }
}

// ---------- Targeted node processing (fast path for mutations) ----------
function enqueueTree(root) {
  if (!root || root.nodeType !== 1) return;
  try {
    if (isIcon(root) || isInSidebarOrMenu(root)) return;
    if (root.dataset?.hamdastSkipped === "1") return;
    if (_viewportSet && window.__hamdast_io) {
      try { window.__hamdast_io.observe(root); } catch (_) {}
    }
    // Only process root if it's a leaf-ish text element, not a layout container
    const hasBlockChildren = !!root.querySelector?.("p, li, ol, ul, h1, h2, h3, h4, article");
    if (!hasBlockChildren) enqueueProcess(root);
    const nodes = root.querySelectorAll
      ? root.querySelectorAll("p, li, ol, ul, h1, h2, h3, h4, h5, h6, blockquote, table, td, th, div")
      : [];
    let n = 0;
    const engine = Bidi();
    for (const el of nodes) {
      if (n++ > 200) break;
      if (isIcon(el) || isInSidebarOrMenu(el)) continue;
      if (el.tagName === "DIV" && engine && !engine.isBlockTarget(el)) continue;
      if (el.closest?.("code, pre")) continue;
      if (_viewportSet && window.__hamdast_io) {
        try { window.__hamdast_io.observe(el); } catch (_) {}
      }
      enqueueProcess(el);
    }
  } catch (_) {}
}

// ---------- Core ----------
function injectEstedadFont() {
  try {
    const base = chrome.runtime.getURL("assets/font/");
    const regular = base + "estedad-regular.ttf";
    const bold = base + "estedad-bold.ttf";
    const style = document.createElement("style");
    style.id = "hamdast-font-face";
    style.textContent = `
@font-face {
  font-family: "Estedad";
  src: url("${regular}") format("truetype");
  font-weight: normal;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Estedad";
  src: url("${bold}") format("truetype");
  font-weight: bold;
  font-style: normal;
  font-display: swap;
}`;
    (document.head || document.documentElement).appendChild(style);
  } catch (_) {}
}

async function bootstrap() {
  injectEstedadFont();
  applyGlobalFontScale();
  const settingsPromise = loadSettings();
  if (chrome?.storage?.onChanged?.addListener) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      ["fontScale", "liteMode", "nightMode", "letterSpacing", "siteModes", "siteTypography", "customFont", "textJustify", "theme"].forEach((k) => {
        if (changes[k]) {
          if (k === "fontScale") SETTINGS.fontScale = Number(changes[k].newValue) || 100;
          if (k === "liteMode") SETTINGS.liteMode = !!changes[k].newValue;
          if (k === "nightMode") SETTINGS.nightMode = !!changes[k].newValue;
          if (k === "letterSpacing") SETTINGS.letterSpacing = Number(changes[k].newValue) || 0;
          if (k === "siteModes" && changes[k].newValue) SETTINGS.siteModes = changes[k].newValue;
          if (k === "siteTypography") SETTINGS.siteTypography = changes[k].newValue || {};
          if (k === "customFont") SETTINGS.customFont = changes[k].newValue || "default";
          if (k === "textJustify") SETTINGS.textJustify = !!changes[k].newValue;
          if (k === "theme") SETTINGS.theme = changes[k].newValue;
          if (["fontScale", "nightMode", "letterSpacing", "siteTypography", "customFont", "textJustify"].includes(k)) {
            _cachedFontSettings = null;
            applyGlobalFontScale();
          }
        }
      });
    });
  }
  await settingsPromise;
  const enabled = await isSiteEnabled(canonicalSite);
  if (!enabled) {
    log("Site disabled via settings, exiting");
    return;
  }
  initHamdast();
}

function initHamdast() {
  log("Init for", siteKey);
  const siteCfg = CONFIG.SITES[siteKey];
  if (!siteCfg) return;

  setupBodyClass();
  runImmediateBidiPass(siteCfg);
  removePromotionalUI(); // پاپ‌آپ حمایت برای بار اول در این سایت
  setupMenuProtection(); // Protect menus from direction changes
  setupCopyDirectionPreservation();
  setupInputs(siteCfg);
  setupResponses(siteCfg);
}

function runImmediateBidiPass(cfg) {
  const sels = [...(cfg.responses || []), ...(cfg.inputs || [])].slice(0, 8);
  const run = () => {
    try {
      sels.forEach((sel) => {
        document.querySelectorAll(sel).forEach((el) => {
          if (!isInSidebarOrMenu(el)) enqueueProcess(el);
        });
      });
      
      const allEls = Array.from(document.querySelectorAll("p, li, ol, ul"));
      // Optimization: limit immediate startup scan to the last 150 elements for huge threads
      const targetEls = allEls.length > 150 ? allEls.slice(-150) : allEls;
      targetEls.forEach((el) => {
        if (isInSidebarOrMenu(el)) return;
        const t = (el.textContent || "").trim();
        if (t.length < 2) return;
        if (el.tagName === "OL" || el.tagName === "UL" || AR_FA_WORD.test(t) || HAS_EN.test(t)) {
          enqueueProcess(el);
        }
      });
    } catch (_) {}
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run, { once: true });
  }
  run();
  requestAnimationFrame(run);
  requestAnimationFrame(() => processChatBidi());
}

function setupCopyDirectionPreservation() {
  document.addEventListener(
    "copy",
    (e) => {
      try {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed) return;
        const anchor = sel.anchorNode;
        if (!anchor) return;
        const el = anchor.nodeType === 1 ? anchor : anchor.parentElement;
        const rtlEl = el?.closest?.("[dir='rtl'], [data-hamdast-dir='rtl']");
        if (!rtlEl) return;
        const text = sel.toString();
        if (!text) return;
        const engine = Bidi();
        const fixed =
          engine && engine.analyze(text).isMixed
            ? engine.buildIsolatedPlainText(text)
            : RLE + text;
        if (e.clipboardData) {
          e.clipboardData.setData("text/plain", fixed);
          e.preventDefault();
        }
      } catch (_) {}
    },
    true
  );
}

// --- Menu Protection ---
function setupMenuProtection() {
  // Never alter native menus/sidebars on Gemini or sites already running in native RTL
  if (siteKey === "gemini.google.com") return;
  if (document.documentElement?.dir === "rtl" || document.body?.dir === "rtl") return;

  // Flag to prevent infinite loops
  let isProtecting = false;
  let protectedElements = new WeakSet();
  
  // Function to remove direction from menu elements (debounced and optimized)
  const protectMenus = debounce(() => {
    if (isProtecting) return; // Prevent re-entrance
    isProtecting = true;
    
    try {
      // DeepSeek/Z.ai: keep body and layout LTR so sidebar stays on left
      if (siteKey === "chat.deepseek.com" || siteKey === "chat.z.ai" || siteKey === "z.ai") {
        [document.body, document.body?.firstElementChild, document.body?.firstElementChild?.firstElementChild].forEach((el) => {
          if (!el) return;
          el.setAttribute("dir", "ltr");
        });
      }
      
      // Only check a limited set of selectors to avoid performance issues
      const menuSelectors = [
        "nav",
        "aside",
        "[role='navigation']",
        "[role='menu']",
        "[role='complementary']",
        ".sidebar",
        ".side-bar"
      ];
      
      let processedCount = 0;
      const maxProcess = 50; // Limit processing to avoid lag
      
      menuSelectors.forEach((selector) => {
        if (processedCount >= maxProcess) return;
        
        try {
          const elements = document.querySelectorAll(selector);
          elements.forEach((el) => {
            if (processedCount >= maxProcess) return;
            if (isInSidebarOrMenu(el) && !protectedElements.has(el)) {
              protectedElements.add(el);
              // Force LTR on sidebar — never leave direction undefined
              el.setAttribute("dir", "ltr");
              el.style.removeProperty("text-align");   // let CSS handle text-align
              el.style.removeProperty("unicode-bidi");
              processedCount++;
            }
          });
        } catch (e) {}
      });
    } catch (e) {
      log("protectMenus error", e);
    } finally {
      isProtecting = false;
    }
  }, 500);

  
  // Run immediately once
  protectMenus();
  
  // Run after a short delay to catch any late-applied styles (only once)
  setTimeout(protectMenus, 1000);
  
  // Set up MutationObserver to watch for direction changes on menus (debounced)
  let observerActive = false;
  const menuObserver = new MutationObserver(
    debounce((mutations) => {
      if (observerActive) return;
      observerActive = true;
      try {
        let processed = 0;
        mutations.forEach((mutation) => {
          if (processed >= 20) return;
          if (mutation.type === "attributes" && mutation.attributeName === "dir") {
            const target = mutation.target;
            if (isInSidebarOrMenu(target) && target.getAttribute("dir") === "rtl") {
              requestAnimationFrame(() => {
                target.setAttribute("dir", "ltr"); // Force LTR, don't just remove
                target.style.setProperty("direction", "ltr", "important");
              });
              processed++;
            }
          }
        });
      } catch (e) {
      } finally {
        observerActive = false;
      }
    }, 300)
  );

  
  // Observe the document for attribute changes (only dir attribute to reduce overhead)
  if (document.body) {
    menuObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ["dir"], // Only watch dir, not style (style changes too frequently)
      subtree: true
    });
  }

  // DeepSeek/Z.ai: prevent dir="rtl" on layout - when Persian chat appears, revert immediately
  if (siteKey === "chat.deepseek.com" || siteKey === "chat.z.ai" || siteKey === "z.ai") {
    const forceLayoutLTR = () => {
      const isLayoutContainer = (el) => {
        if (!el || el.nodeType !== 1) return false;
        if (el === document.body || el === document.documentElement) return true;
        const hasNavSidebar = el.querySelector?.("aside, nav, [class*='sidebar' i]");
        const hasChatArea = el.querySelector?.("main, [role='main'], article, [role='article'], textarea, .ds-message");
        if (hasNavSidebar && hasChatArea) return true;
        // [ICON SLICE GUARD] منع قص نصوص الأيقونات (class-based only for perf)
        if (el && el.closest?.('.material-symbols-outlined, .material-icons, mat-icon, .google-symbols, [class*="material-symbols-"]')) return false;
        const txt = (el.textContent || el.textContent || "").slice(0, 400);
        if (/new\s*chat/i.test(txt) && hasChatArea && el.childElementCount >= 2) return true;
        return false;
      };
      const targets = [
        document.body,
        document.documentElement,
        ...Array.from(document.querySelectorAll("body > div, body > div > div, body > div > div > div"))
      ];
      targets.forEach((el) => {
        if (!el) return;
        if (isLayoutContainer(el) && (el.getAttribute("dir") === "rtl" || getComputedStyle(el).direction === "rtl")) {
          el.setAttribute("dir", "ltr");
        }
      });
    };
    const layoutObserver = new MutationObserver((mutations) => {
      mutations.forEach((m) => {
        const el = m.target;
        if (el?.nodeType === 1 && el.getAttribute("dir") === "rtl") {
          // [ICON SLICE GUARD] منع قص نصوص الأيقونات
          if (el && el.closest?.('.material-symbols-outlined, .material-icons, mat-icon, .google-symbols, [class*="material-symbols-"]')) return;
          const txt = (el.textContent || el.textContent || "").slice(0, 400);
          const hasChatArea = el.querySelector?.("textarea, .ds-message, main, article");
          if (/new\s*chat/i.test(txt) && hasChatArea && el.childElementCount >= 2) {
            el.setAttribute("dir", "ltr");
          }
        }
      });
      forceLayoutLTR();
    });
    layoutObserver.observe(document.body, { attributes: true, attributeFilter: ["dir"], subtree: true });
    forceLayoutLTR();
    const layoutIv = setInterval(forceLayoutLTR, 12000);
    setTimeout(() => clearInterval(layoutIv), 120000);
  }

  setTimeout(protectMenus, 15000);
}

// --- Body class ---
function setupBodyClass() {
  const classMap = {
    "chat.openai.com": "hamdast-chatgpt",
    "chatgpt.com": "hamdast-chatgpt",
    "claude.ai": "hamdast-claude",
    "copilot.microsoft.com": "hamdast-copilot",
    "gemini.google.com": "hamdast-gemini",
    "perplexity.ai": "hamdast-perplexity",
    "aistudio.google.com": "hamdast-aistudio",
    "poe.com": "hamdast-poe",
    "grok.com": "hamdast-grok",
    "chat.z.ai": "hamdast-zai",
    "z.ai": "hamdast-zai",
    "notebooklm.google.com": "hamdast-notebooklm",
    "chat.deepseek.com": "hamdast-deepseek",
    "qwen.ai": "hamdast-qwen",
    "manus.im": "hamdast-manus",
    "manus.is": "hamdast-manus",
    "muse.ai": "hamdast-muse",
    "platform.muse.ai": "hamdast-muse",
    "meta.ai": "hamdast-muse",
  };
  
  const className = classMap[canonicalSite] || classMap[siteKey];
  if (!className) return;
  
  const applyClass = () => {
    if (document.body) {
      document.body.classList.add(className);
    }
    if (document.documentElement) {
      document.documentElement.classList.add(className);
    }
  };
  
  if (document.body) {
    applyClass();
  } else {
    document.addEventListener("DOMContentLoaded", applyClass, { once: true });
  }
  
  // Also apply on navigation
  window.addEventListener("hamdast:navigation", () => {
    setTimeout(applyClass, 50);
    removePromotionalUI();
  });
}

function removePromotionalUI() {
  try {
    document.getElementById("hamdast-bar-root")?.remove();
    document.getElementById("hamdast-support-modal-root")?.remove();
    document.querySelectorAll(".hamdast-topbar, .hamdast-support-modal-overlay").forEach((el) => el.remove());
    document.documentElement.style.removeProperty("--hamdast-bar-height");
  } catch (_) {}
}

// --- Inputs ---
async function setupInputs(cfg) {
  const attachInput = (targetEl) => {
    if (!targetEl || targetEl.dataset?.hamdastListenersAdded) return;
    if (isIcon(targetEl) || isInSidebarOrMenu(targetEl)) return;
    targetEl.dataset.hamdastListenersAdded = "1";
    applyDirectionAndFont(targetEl);

    const debouncedHandler = debounce((t) => {
      applyDirectionAndFont(t);
      // Also update per-paragraph direction inside rich editors (e.g. ChatGPT #prompt-textarea, Gemini .ql-editor)
      if (t.isContentEditable || t.getAttribute?.("contenteditable") === "true") {
        t.querySelectorAll?.("p, li").forEach((p) => applyDirectionAndFont(p));
      }
    }, 30);

    const handler = (ev) => debouncedHandler(ev?.currentTarget || targetEl);
    ["input", "paste", "compositionend", "change"].forEach((evt) =>
      targetEl.addEventListener(evt, handler, { passive: true, capture: true })
    );
    if (targetEl.isContentEditable || targetEl.getAttribute?.("contenteditable") === "true") {
      targetEl.addEventListener("blur", () => applyDirectionAndFont(targetEl), { passive: true, capture: true });
    }
  };

  // Zero-overhead event delegation: attach automatically when user focuses any input
  document.addEventListener(
    "focusin",
    (e) => {
      const t = e.target;
      if (!t || t.nodeType !== 1) return;
      if (t.tagName === "TEXTAREA" || t.isContentEditable || t.getAttribute?.("contenteditable") === "true" || t.getAttribute?.("role") === "textbox") {
        attachInput(t);
      }
    },
    { passive: true, capture: true }
  );

  const el = await waitForSelectors(cfg.inputs);
  if (el) attachInput(el);
}

// --- Responses ---
function setupResponses(cfg) {
  const selectors = cfg.responses || [];
  if (!selectors.length) return;
  const fallback = ["[role='log']", "[data-testid*='message']", ".messages", ".chat", "main article"];

  // For NotebookLM, only process elements within Chat section
  const isNotebookLM = siteKey === "notebooklm.google.com";
  const isGemini = siteKey === "gemini.google.com";
  const getChatContainer = () => {
    if (!isNotebookLM) return null;
    // Try multiple selectors to find Chat section in NotebookLM
    const selectors = [
      '[aria-label*="Chat" i]',
      '[data-testid*="chat" i]',
      '.conversation',
      '[data-testid*="chat-message"]',
      '.lm-chat-message',
      '.message'
    ];
    for (const sel of selectors) {
      try {
        const el = document.querySelector(sel);
        if (el) {
          // Find the parent container that likely contains the Chat section
          // Look for section, main > div, or a container with specific structure
          let container = el.closest('section, [role="region"]');
          if (!container) {
            // Try to find a parent div that contains chat-related elements
            container = el.closest('main > div, main > div > div');
          }
          if (container) return container;
        }
      } catch (e) {
        continue;
      }
    }
    return null;
  };

  let responseProcessCount = 0;
  const process = () => {
    responseProcessCount++;
    if (DEBUG && responseProcessCount % 50 === 0) log("response process", responseProcessCount);
    
    try {
      const chatContainer = getChatContainer();
      const isManus = siteKey === "manus.im" || siteKey === "manus.is";
      const mainEl = chatContainer || document.querySelector("main, [role='main']") || 
        (isManus ? document.querySelector("[role='region'][aria-label*='scrollable']") : null);
      processChatBidi(mainEl);

      [...selectors, ...fallback].forEach((sel) => {
        const elements = chatContainer 
          ? Array.from(chatContainer.querySelectorAll(sel))
          : Array.from(document.querySelectorAll(sel));
        
        elements.forEach((el) => {
          // Skip sidebar, navigation, and menu areas
          if (isInSidebarOrMenu(el)) return;
          
          // For NotebookLM, only process if inside Chat section
          if (isNotebookLM && chatContainer && !chatContainer.contains(el)) return;
          
          // For Manus, skip session-item sidebar entries
          if (isManus && el.closest('.session-item')) return;
          
          enqueueProcess(el);
          el.querySelectorAll("p, li, ol, ul, span").forEach((childEl) => {
            if (!isInSidebarOrMenu(childEl)) enqueueProcess(childEl);
          });
        });
      });
      
      // Heuristic: catch unprocessed text blocks with FA chars
      const heuristicRoots = isNotebookLM && chatContainer
        ? [chatContainer]
        : isManus
          ? Array.from(document.querySelectorAll("[role='region'], .previewer-markdown"))
          : Array.from(document.querySelectorAll("main, article, [role='main'], [role='article']"));
        
      heuristicRoots.forEach((root) => {
        // For NotebookLM, only process if inside Chat section
        if (isNotebookLM && chatContainer && !chatContainer.contains(root)) return;
        
        const candidates = root.querySelectorAll("p, li, ol, ul, span, div, h1, h2, h3, h4, h5, h6");
        let scanned = 0;
        candidates.forEach((node) => {
          if (scanned > 200) return;  // Raised from 80 to 200 for long chats
          if (node.dataset?.hamdastProcessed) return;
          if (isInSidebarOrMenu(node)) return;
          if (isNotebookLM && chatContainer && !chatContainer.contains(node)) return;
          
          const txt = node.textContent || node.textContent || "";
          if (!txt || txt.length < 2) return;
          
          const isList = node.tagName === "OL" || node.tagName === "UL" || node.tagName === "LI";
          if (isList || AR_FA_WORD.test(txt) || HAS_EN.test(txt)) {
            // Register with IntersectionObserver for priority classification
            if (_viewportSet && window.__hamdast_io) {
              try { window.__hamdast_io.observe(node); } catch (_) {}
            }
            enqueueProcess(node);
            scanned++;
          }
        });

      });
      
      // Additional processing for Claude, ChatGPT, DeepSeek, Z.ai, and Perplexity
      const extraSites = ["claude.ai", "chat.deepseek.com", "chat.z.ai", "z.ai",
                         "perplexity.ai", "chat.openai.com", "chatgpt.com",
                         "manus.im", "manus.is"];
      if (extraSites.includes(siteKey)) {
        document.querySelectorAll("p, li, ol, ul, span, article").forEach((el) => {
          if (isInSidebarOrMenu(el) || el.dataset.hamdastProcessed) return;
          if (el.closest("code, pre")) return;
          const txt = (el.textContent || "").trim();
          const isList = el.tagName === "OL" || el.tagName === "UL" || el.tagName === "LI";
          if (txt.length >= 2 && txt.length < 1200 && (isList || AR_FA_WORD.test(txt) || HAS_EN.test(txt))) {
            enqueueProcess(el);
          }
        });
      }
    } catch (e) {
      log("process responses error", e);
    }
  };

  process();
  
  const streamingSites = ["claude.ai", "chat.deepseek.com", "chat.z.ai", "z.ai", "perplexity.ai", "manus.im", "manus.is", "muse.ai", "platform.muse.ai", "meta.ai"];

  if (siteKey === "chat.openai.com" || siteKey === "chatgpt.com") {
    // Extra runs for ChatGPT (SPA, stream-based responses)
    const chatContentSelectors = [
      "[data-message-author-role='assistant']",
      "[data-message-author-role='user']",
      ".markdown", "[class*='prose']",
    ];

    const runChatGPT = () => {
      processChatBidi(); // Apply direction to all chat blocks
      process();         // Full sweep for missed elements
    };

    // Initial runs at staggered intervals for page load + first response
    setTimeout(runChatGPT, 150);
    setTimeout(runChatGPT, 500);
    setTimeout(runChatGPT, 1500);

    // Smart observer: only fire when chat message elements are added/changed
    let chatgptRunCount = 0;
    const debouncedChatGPT = debounce(() => {
      if (chatgptRunCount++ > 500) return;
      runChatGPT();
    }, 180); // Faster debounce for snappier response

    const chatgptObserver = new MutationObserver((mutations) => {
      // Fast path: enqueue added nodes immediately for instant conversion
      for (const m of mutations) {
        for (const node of (m.addedNodes || [])) {
          if (node.nodeType === 1) enqueueTree(node);
        }
      }
      // Only process if an actual chat message node was added
      let hasNewContent = false;
      for (const m of mutations) {
        if (!m.addedNodes?.length) continue;
        for (const node of m.addedNodes) {
          if (node.nodeType !== 1) continue;
          const el = /** @type {Element} */ (node);
          const isChatNode = chatContentSelectors.some((sel) => {
            try { return el.matches?.(sel) || el.querySelector?.(sel); }
            catch (_) { return false; }
          });
          if (isChatNode) { hasNewContent = true; break; }
          if (el.closest?.(".markdown, [class*='prose'], [data-message-author-role]")) {
            hasNewContent = true; break;
          }
        }
        if (hasNewContent) break;
      }
      if (hasNewContent) debouncedChatGPT();
    });
    chatgptObserver.observe(document.body || document.documentElement, {
      childList: true, subtree: true,
    });
    // Scroll handler for lazy-loaded old messages
    window.addEventListener("scroll", throttle(runChatGPT, 1000), { passive: true });
    window.addEventListener("hamdast:navigation", () => setTimeout(runChatGPT, 100));
  } else if (streamingSites.includes(siteKey)) {
    // Also process on specific events for Claude, DeepSeek, Z.ai, Perplexity, and Manus
    const isManus = siteKey === "manus.im" || siteKey === "manus.is";
    const zaiMessageSelectors = isManus
      ? [".previewer-markdown", "[data-slate-node='text']", ".markdown-loading", "[role='region']"]
      : ["article", "[role='article']", "[class*='message']", "[class*='Message']", "[data-message]"];
    const processNewNodes = (nodes) => {
      nodes.forEach((node) => {
        if (node.nodeType !== 1) return;
        const el = node;
        const isMessage = zaiMessageSelectors.some((sel) => {
          try { return el.matches && el.matches(sel); } catch (_) { return false; }
        });
        const hasMessage = zaiMessageSelectors.some((sel) => {
          try { return el.querySelector && el.querySelector(sel); } catch (_) { return false; }
        });
        if (isMessage && !isInSidebarOrMenu(el)) {
          enqueueProcess(el);
          (el.querySelectorAll?.("p, li, ol, ul, span") || []).forEach(enqueueProcess);
        }
        if (hasMessage) {
          (el.querySelectorAll?.(zaiMessageSelectors.join(", ")) || []).forEach((msg) => {
            if (!isInSidebarOrMenu(msg)) {
              enqueueProcess(msg);
              (msg.querySelectorAll?.("p, li, ol, ul, span") || []).forEach(enqueueProcess);
            }
          });
        }
      });
    };
    const processOnMutation = debounce(() => process(), 700);
    const contentObserver = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const node of (m.addedNodes || [])) {
          if (node.nodeType === 1) enqueueTree(node);
        }
      }
      if (["chat.z.ai", "z.ai", "chat.deepseek.com", "manus.im", "manus.is"].includes(siteKey)) {
        mutations.forEach((m) => {
          if (m.addedNodes?.length) processNewNodes(Array.from(m.addedNodes));
        });
      }
      processOnMutation();
    });
    contentObserver.observe(document.body || document.documentElement, {
      childList: true,
      subtree: true,
    });
    
    // Also process on scroll (content might load dynamically)
    window.addEventListener("scroll", debounce(process, 200), { passive: true });
    window.addEventListener("hamdast:navigation", () => setTimeout(process, 100));
    
    // Process immediately when DOM is ready
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => {
        setTimeout(process, 100);
      });
    } else {
      setTimeout(process, 100);
    }
  } else {
    // Ultra-lightweight mutation observer for Gemini & other SPA sites
    // Avoids full-DOM querySelectorAll sweeps during streaming; processes only mutated subtrees
    const _debouncedBidi = debounce(() => processChatBidi(), 600);
    const mo = new MutationObserver((mutations) => {
      let needsBidiSweep = false;
      for (const m of mutations) {
        if (m.target && m.target.nodeType === 1) {
          const tag = m.target.tagName;
          if (tag === "P" || tag === "LI" || tag === "H1" || tag === "H2" || tag === "H3" || tag === "BLOCKQUOTE") {
            enqueueProcess(m.target);
          }
        }
        for (const node of (m.addedNodes || [])) {
          if (node.nodeType === 1) {
            enqueueTree(node);
            if (!needsBidiSweep && node.querySelector?.("p, li, article, .markdown, .message-content")) {
              needsBidiSweep = true;
            }
          }
        }
      }
      if (needsBidiSweep) _debouncedBidi();
    });
    mo.observe(document.body || document.documentElement, CONFIG.OBSERVER_CONFIG);
    window.addEventListener("scroll", throttle(() => processChatBidi(), 1000), { passive: true });
    window.addEventListener("hamdast:navigation", () => setTimeout(process, 150));
  }
}

// ---------- Helpers ----------
function throttle(fn, wait) {
  let inFlight = false;
  return (...args) => {
    if (inFlight) return;
    inFlight = true;
    fn(...args);
    setTimeout(() => (inFlight = false), wait);
  };
}
function debounce(fn, wait) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
}

function waitForSelectors(selectors = []) {
  return new Promise((resolve) => {
    const found = selectors.map((s) => document.querySelector(s)).find(Boolean);
    if (found) return resolve(found);

    const obs = new MutationObserver(() => {
      const el = selectors.map((s) => document.querySelector(s)).find(Boolean);
      if (el) {
        obs.disconnect();
        resolve(el);
      }
    });
    obs.observe(document.documentElement, CONFIG.OBSERVER_CONFIG);
    setTimeout(() => {
      obs.disconnect();
      resolve(null);
    }, 5000);
  });
}

async function isSiteEnabled(domain) {
  if (!domain) return false;
  if (!(chrome?.storage?.local)) return true;
  const aliasMap = {
    "chat.openai.com": "chatgpt.com",
    "manus.is": "manus.im",
  };
  return new Promise((resolve) => {
    chrome.storage.local.get(["siteSettings"], (res) => {
      if (chrome.runtime?.lastError) {
        log("storage error", chrome.runtime.lastError);
        resolve(true);
        return;
      }
      const settings = res.siteSettings || {};
      let allowed = settings[domain] !== false;
      if (allowed && aliasMap[domain]) {
        allowed = settings[aliasMap[domain]] !== false;
      }
      resolve(allowed);
    });
  });
}

// ---------- Reapply (from popup "اعمال روی این صفحه") ----------
function reapplyHamdast() {
  if (!siteKey || !CONFIG.SITES[siteKey]) return;
  Bidi()?.clearCache?.();
  document.querySelectorAll("[data-hamdast-processed]").forEach((el) => {
    Bidi()?.clearElement?.(el);
    el.removeAttribute("data-hamdast-processed");
    el.removeAttribute("data-hamdast-dir");
    el.removeAttribute("data-hamdast-text");
    el.removeAttribute("data-hamdast-mixed");
    el.removeAttribute("dir");
    el.classList.remove("hamdast-mixed");
    el.style.removeProperty("direction");
    el.style.removeProperty("text-align");
    el.style.removeProperty("unicode-bidi");
    el.style.removeProperty("font-family");
    el.style.removeProperty("font-size");
  });
  const cfg = CONFIG.SITES[siteKey];
  cfg.inputs.forEach((sel) => {
    try {
      document.querySelectorAll(sel).forEach(applyDirectionAndFont);
    } catch (e) {}
  });
  processChatBidi();
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.action === "reapply") {
    reapplyHamdast();
    sendResponse({ ok: true });
  }
  return true;
});

// ---------- Navigation hook ----------
(function patchHistory() {
  const fire = () => window.dispatchEvent(new Event("hamdast:navigation"));
  ["pushState", "replaceState"].forEach((name) => {
    const orig = history[name];
    if (typeof orig === "function") {
      history[name] = function (...args) {
        const res = orig.apply(this, args);
        fire();
        return res;
      };
    }
  });
  window.addEventListener("popstate", fire);
  window.addEventListener("hashchange", fire);
})();

// Icon protection is handled cleanly via CSS without overriding native icon fonts.
