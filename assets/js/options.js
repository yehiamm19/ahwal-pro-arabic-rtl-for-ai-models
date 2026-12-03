(function () {
  const DEFAULTS = {
    fontScale: 100,
    liteMode: false,
    nightMode: false,
    letterSpacing: 0,
    theme: "dark",
    customFont: "default",
    textJustify: false,
    arabicNumerals: false,
    smartCache: true,
    mathProtect: true
  };

  const SITE_OPTIONS = [
    { id: "chatgpt.com", label: "ChatGPT" },
    { id: "claude.ai", label: "Claude" },
    { id: "copilot.microsoft.com", label: "Copilot" },
    { id: "gemini.google.com", label: "Gemini" },
    { id: "perplexity.ai", label: "Perplexity" },
    { id: "aistudio.google.com", label: "AI Studio" },
    { id: "poe.com", label: "Poe" },
    { id: "grok.com", label: "Grok" },
    { id: "z.ai", label: "Z.ai" },
    { id: "notebooklm.google.com", label: "NotebookLM" },
    { id: "chat.deepseek.com", label: "DeepSeek" },
    { id: "qwen.ai", label: "Qwen" },
    { id: "manus.im", label: "Manus" },
    { id: "bing.com", label: "Bing" },
    { id: "mistral.ai", label: "Mistral" },
    { id: "huggingface.co", label: "Hugging Face" },
    { id: "cohere.com", label: "Cohere" },
    { id: "muse.ai", label: "Muse AI (Meta)" },
  ];

  const DEFAULT_PINNED_SITES = [
    "chatgpt.com",
    "claude.ai",
    "gemini.google.com",
    "perplexity.ai",
  ];

  const MODE_LABELS = {
    full: "📝 كامل (خط + اتجاه)",
    font_only: "🔤 الخط فقط",
    rtl_only: "↔️ الاتجاه فقط",
  };

  const STORAGE_KEYS = ["siteSettings", "siteModes", "siteTypography", "fontScale", "liteMode", "nightMode", "letterSpacing", "theme", "lastChangelogVersion", "pinnedSites", "customFont", "textJustify", "arabicNumerals", "smartCache", "mathProtect"];

  function getStorage() {
    return new Promise((resolve) => {
      if (!chrome?.storage?.local) {
        resolve({});
        return;
      }
      chrome.storage.local.get(STORAGE_KEYS, (r) => {
        resolve(chrome.runtime?.lastError ? {} : r);
      });
    });
  }

  function setStorage(obj) {
    return new Promise((resolve) => {
      if (!chrome?.storage?.local) {
        resolve();
        return;
      }
      chrome.storage.local.set(obj, () => resolve());
    });
  }

  function loadUI() {
    getStorage().then((st) => {
      const fontScale = document.getElementById("fontScale");
      const fontScaleValue = document.getElementById("fontScaleValue");
      const liteMode = document.getElementById("liteMode");
      const nightMode = document.getElementById("nightMode");
      const customFont = document.getElementById("customFont");
      const textJustify = document.getElementById("textJustify");
      const arabicNumerals = document.getElementById("arabicNumerals");
      const smartCache = document.getElementById("smartCache");
      const mathProtect = document.getElementById("mathProtect");

      if (fontScale) {
        fontScale.value = st.fontScale ?? DEFAULTS.fontScale;
        if (fontScaleValue) fontScaleValue.textContent = (st.fontScale ?? DEFAULTS.fontScale) + "%";
      }
      if (liteMode) liteMode.checked = !!st.liteMode;
      if (nightMode) nightMode.checked = !!st.nightMode;
      
      if (customFont) customFont.value = st.customFont ?? DEFAULTS.customFont;
      if (textJustify) textJustify.checked = st.textJustify ?? DEFAULTS.textJustify;
      if (arabicNumerals) arabicNumerals.checked = st.arabicNumerals ?? DEFAULTS.arabicNumerals;
      if (smartCache) smartCache.checked = st.smartCache ?? DEFAULTS.smartCache;
      if (mathProtect) mathProtect.checked = st.mathProtect ?? DEFAULTS.mathProtect;
    });
  }

  function saveFromUI() {
    const fontScale = Number(document.getElementById("fontScale")?.value) || DEFAULTS.fontScale;
    const liteMode = !!document.getElementById("liteMode")?.checked;
    const nightMode = !!document.getElementById("nightMode")?.checked;
    
    const customFont = document.getElementById("customFont")?.value || DEFAULTS.customFont;
    const textJustify = !!document.getElementById("textJustify")?.checked;
    const arabicNumerals = !!document.getElementById("arabicNumerals")?.checked;
    const smartCache = !!document.getElementById("smartCache")?.checked;
    const mathProtect = !!document.getElementById("mathProtect")?.checked;

    const siteModes = {};
    const siteTypography = {};
    SITE_OPTIONS.forEach((site) => {
      const sel = document.querySelector(`[data-site-mode="${site.id}"]`);
      if (sel && sel.value) siteModes[site.id] = sel.value;

      const fontSel = document.querySelector(`[data-site-font="${site.id}"]`)?.value || "";
      const sizeSel = document.querySelector(`[data-site-size="${site.id}"]`)?.value || "";
      const lhSel = document.querySelector(`[data-site-lh="${site.id}"]`)?.value || "";
      if (fontSel || sizeSel || lhSel) {
        siteTypography[site.id] = {};
        if (fontSel) siteTypography[site.id].customFont = fontSel;
        if (sizeSel) siteTypography[site.id].fontScale = Number(sizeSel);
        if (lhSel) siteTypography[site.id].lineHeight = Number(lhSel);
      }
    });

    const pinnedSites = {};
    document.querySelectorAll("[data-popup-pin]").forEach((input) => {
      const siteId = input.getAttribute("data-popup-pin");
      if (!siteId) return;
      pinnedSites[siteId] = input.checked;
    });

    setStorage({
      fontScale,
      liteMode,
      nightMode,
      customFont,
      textJustify,
      arabicNumerals,
      smartCache,
      mathProtect,
      theme: "dark",
      siteModes: Object.keys(siteModes).length ? siteModes : undefined,
      siteTypography,
      pinnedSites: Object.keys(pinnedSites).length ? pinnedSites : undefined,
    }).then(() => {
      const status = document.createElement("span");
      status.textContent = " ✓ تم الحفظ";
      status.style.color = "#10b981";
      status.style.marginRight = "8px";
      status.style.fontSize = "0.9rem";
      document.querySelector(".options-page h1")?.appendChild(status);
      setTimeout(() => status.remove(), 2000);
    });
  }

  function renderPerSiteList() {
    const container = document.getElementById("perSiteList");
    if (!container) return;
    getStorage().then((st) => {
      const siteModes = st.siteModes || {};
      const siteTypography = st.siteTypography || {};
      const LOGO_MAP = {
        "chatgpt.com": "assets/image/logo/chatgpt.svg",
        "claude.ai": "assets/image/logo/claude.svg",
        "copilot.microsoft.com": "assets/image/logo/copilot.svg",
        "gemini.google.com": "assets/image/logo/gemini.svg",
        "perplexity.ai": "assets/image/logo/perplexity.svg",
        "aistudio.google.com": "assets/image/logo/aistudio.svg",
        "poe.com": "assets/image/logo/poe.svg",
        "grok.com": "assets/image/logo/grok.svg",
        "z.ai": "assets/image/logo/zai.svg",
        "notebooklm.google.com": "assets/image/logo/notebooklm.svg",
        "chat.deepseek.com": "assets/image/logo/deepseek-color.svg",
        "qwen.ai": "assets/image/logo/qwen-color.svg",
        "manus.im": "assets/image/logo/manus.svg",
      };

      container.innerHTML = SITE_OPTIONS.map((site) => {
        const logo = LOGO_MAP[site.id];
        const iconHtml = logo
          ? `<img src="${logo}" class="per-site-icon" alt="${site.label}">`
          : `<span class="per-site-icon per-site-icon--initial">${site.label.charAt(0)}</span>`;
        return `
        <div class="per-site-row">
          <div class="per-site-header">
            <div class="per-site-title">
              ${iconHtml}
              <span class="form-label" style="margin:0;">${site.label}</span>
            </div>
          </div>
          <div class="per-site-controls">
            <div class="per-site-field">
              <label>الوضع</label>
              <select data-site-mode="${site.id}">
                <option value="full">${MODE_LABELS.full}</option>
                <option value="font_only">${MODE_LABELS.font_only}</option>
                <option value="rtl_only">${MODE_LABELS.rtl_only}</option>
              </select>
            </div>
            <div class="per-site-field">
              <label>نوع الخط</label>
              <select data-site-font="${site.id}">
                <option value="">افتراضي (العام)</option>
                <option value="default">Estedad</option>
                <option value="Tajawal">Tajawal</option>
                <option value="Cairo">Cairo</option>
                <option value="Almarai">Almarai</option>
                <option value="system-ui">System</option>
              </select>
            </div>
            <div class="per-site-field">
              <label>حجم النص (Output)</label>
              <select data-site-size="${site.id}">
                <option value="">افتراضي (العام)</option>
                <option value="85">85%</option>
                <option value="90">90%</option>
                <option value="95">95%</option>
                <option value="100">100%</option>
                <option value="105">105%</option>
                <option value="110">110%</option>
                <option value="115">115%</option>
                <option value="120">120%</option>
                <option value="130">130%</option>
                <option value="140">140%</option>
              </select>
            </div>
            <div class="per-site-field">
              <label>تباعد الأسطر</label>
              <select data-site-lh="${site.id}">
                <option value="">افتراضي (1.68)</option>
                <option value="1.45">مضغوط (1.45)</option>
                <option value="1.65">مريح (1.65)</option>
                <option value="1.85">واسع (1.85)</option>
                <option value="2.05">واسع جداً (2.05)</option>
              </select>
            </div>
          </div>
        </div>`;
      }).join("");
      SITE_OPTIONS.forEach((site) => {
        const typo = siteTypography[site.id] || {};
        const sel = container.querySelector(`[data-site-mode="${site.id}"]`);
        if (sel) sel.value = siteModes[site.id] || "full";
        const fontSel = container.querySelector(`[data-site-font="${site.id}"]`);
        if (fontSel) fontSel.value = typo.customFont || "";
        const sizeSel = container.querySelector(`[data-site-size="${site.id}"]`);
        if (sizeSel) sizeSel.value = typo.fontScale ? String(typo.fontScale) : "";
        const lhSel = container.querySelector(`[data-site-lh="${site.id}"]`);
        if (lhSel) lhSel.value = typo.lineHeight ? String(typo.lineHeight) : "";
      });
      container.querySelectorAll("select").forEach((sel) => {
        sel.addEventListener("change", saveFromUI);
      });
    });
  }

  function renderPopupPinnedList() {
    const container = document.getElementById("popupPinnedList");
    if (!container) return;

    getStorage().then((st) => {
      const pinnedSites = st.pinnedSites || {};

      container.innerHTML = SITE_OPTIONS.map((site) => {
        const isPinned =
          typeof pinnedSites[site.id] === "boolean"
            ? pinnedSites[site.id]
            : DEFAULT_PINNED_SITES.includes(site.id);
        const checkboxId = `popup-pin-${site.id.replace(/[^a-z0-9]/gi, "-")}`;
        const itemClasses = [
          "popup-pinned-item",
          isPinned ? "popup-pinned-item--active" : "",
        ]
          .filter(Boolean)
          .join(" ");

        return `
        <label class="${itemClasses}" for="${checkboxId}">
          <input type="checkbox" id="${checkboxId}" data-popup-pin="${site.id}" ${
          isPinned ? "checked" : ""
        }>
          <span>${site.label}</span>
        </label>`;
      }).join("");

      container.querySelectorAll("input[data-popup-pin]").forEach((input) => {
        input.addEventListener("change", () => {
          const label = input.closest(".popup-pinned-item");
          if (label) {
            label.classList.toggle(
              "popup-pinned-item--active",
              input.checked
            );
          }
          saveFromUI();
        });
      });
    });
  }

  function setupListeners() {
    const fontScale = document.getElementById("fontScale");
    const fontScaleValue = document.getElementById("fontScaleValue");
    if (fontScale && fontScaleValue) {
      fontScale.addEventListener("input", () => {
        fontScaleValue.textContent = fontScale.value + "%";
        saveFromUI();
      });
    }

    document.getElementById("liteMode")?.addEventListener("change", saveFromUI);
    document.getElementById("nightMode")?.addEventListener("change", saveFromUI);
    
    document.getElementById("customFont")?.addEventListener("change", saveFromUI);
    document.getElementById("textJustify")?.addEventListener("change", saveFromUI);
    document.getElementById("arabicNumerals")?.addEventListener("change", saveFromUI);
    document.getElementById("smartCache")?.addEventListener("change", saveFromUI);
    document.getElementById("mathProtect")?.addEventListener("change", saveFromUI);

    const letterSpacing = document.getElementById("letterSpacing");
    const letterSpacingValue = document.getElementById("letterSpacingValue");
    if (letterSpacing && letterSpacingValue) {
      letterSpacing.addEventListener("input", () => {
        const val = parseFloat(letterSpacing.value);
        letterSpacingValue.textContent = val === 0 ? "عادي" : (val > 0 ? "متسع" : "ضيق");
        saveFromUI();
      });
    }

    document.getElementById("resetSettings")?.addEventListener("click", () => {
      if (confirm("هل تريد إعادة تعيين جميع الإعدادات إلى الافتراضية؟")) {
        setStorage({
          fontScale: DEFAULTS.fontScale,
          liteMode: DEFAULTS.liteMode,
          nightMode: DEFAULTS.nightMode,
          customFont: DEFAULTS.customFont,
          textJustify: DEFAULTS.textJustify,
          arabicNumerals: DEFAULTS.arabicNumerals,
          smartCache: DEFAULTS.smartCache,
          mathProtect: DEFAULTS.mathProtect,
          letterSpacing: DEFAULTS.letterSpacing,
          theme: DEFAULTS.theme,
          siteModes: undefined,
          siteTypography: {},
          pinnedSites: undefined,
        }).then(() => {
          location.reload();
        });
      }
    });

    document.getElementById("applyToAll")?.addEventListener("click", () => {
      const fontScale = Number(document.getElementById("fontScale")?.value) || DEFAULTS.fontScale;
      const liteMode = !!document.getElementById("liteMode")?.checked;
      const nightMode = !!document.getElementById("nightMode")?.checked;
      const customFont = document.getElementById("customFont")?.value || DEFAULTS.customFont;
      const textJustify = !!document.getElementById("textJustify")?.checked;
      const arabicNumerals = !!document.getElementById("arabicNumerals")?.checked;
      const smartCache = !!document.getElementById("smartCache")?.checked;
      const mathProtect = !!document.getElementById("mathProtect")?.checked;
      const letterSpacing = Number(document.getElementById("letterSpacing")?.value) || DEFAULTS.letterSpacing;
      
      const siteModes = {};
      SITE_OPTIONS.forEach((site) => {
        siteModes[site.id] = "full";
      });
      setStorage({ fontScale, liteMode, nightMode, customFont, textJustify, arabicNumerals, smartCache, mathProtect, letterSpacing, theme: "dark", siteModes }).then(() => {
        const status = document.createElement("span");
        status.textContent = " ✓ تم التطبيق على جميع المواقع";
        status.style.color = "#10b981";
        status.style.marginRight = "8px";
        status.style.fontSize = "0.9rem";
        document.querySelector(".options-page h1")?.appendChild(status);
        setTimeout(() => status.remove(), 3000);
      });
    });
  }

  function showChangelog() {
    const manifest = chrome.runtime.getManifest?.();
    const version = manifest?.version || "1.0";
    const changelog = document.getElementById("changelogContent");
    if (!changelog) return;

    const entries = [
      { v: "1.2.4", text: "🎨 تعريب كامل الإضافة، إضافة الوضع الليلي، تباعد الأحرف، زر تطبيق على جميع المواقع، تنظيف الواجهة من العناصر غير الضرورية." },
      { v: "1.2.3", text: "⚙️ تنظيم جداگانه برای هر سایت (فونت/راست‌چین/کامل)، دکمه اعمال روی این صفحه، تم تیره/روشن، لینک گزارش باگ و درخواست فیچر." },
      { v: "1.2.2", text: "📱 افزایش پلتفرم‌ها، تنظیمات فونت و سایز، حالت سبک، منوی راست‌کلیک، میانبر، کپی با حفظ جهت." },
      { v: "1.2.1", text: "⚡ بهینه‌سازی عملکرد، رفع تاخیر در Gemini، رفع layout در Z.ai و DeepSeek." },
    ];

    getStorage().then((st) => {
      const lastSeen = st.lastChangelogVersion;
      if (lastSeen !== version) setStorage({ lastChangelogVersion: version });
      let html = "<p><strong>🆕 الإصدار الحالي: " + version + "</strong></p><ul style='margin:0;padding-right:1.25rem;'>";
      entries.forEach((e) => {
        html += "<li><strong>" + e.v + "</strong>: " + e.text + "</li>";
      });
      html += "</ul>";
      changelog.innerHTML = html;
    });
  }

  document.getElementById("faqLink")?.addEventListener("click", (e) => {
    e.preventDefault();
    const faq = "❓ الأسئلة الشائعة:\n\n• 🔤 كيف أغير الخط؟\nمن إعدادات احول (هذه الصفحة) اختر حجم الخط المناسب.\n\n• 🎨 ما الوضع الخفيف؟\nتطبيق تصحيح الاتجاه فقط بدون تغيير الخط.\n\n• ⭐ كيف أختار الأدوات المفضلة؟\nفي قسم \"الأدوات المفضلة\" اختر الأدوات التي تظهر في الصف الأول.\n\n• 🌙 ما الوضع الليلي؟\nخطوط فاتحة تناسب الخلفيات الداكنة.\n\n• 📍 كيف أطبق الإعدادات على جميع المواقع؟\nاستخدم زر \"تطبيق على جميع المواقع\" في قسم الأدوات السريعة.";
    alert(faq);
  });

  function setupTabs() {
    const tabGeneral = document.getElementById('tab-general');
    const tabSites = document.getElementById('tab-sites');
    const panelGeneral = document.getElementById('panel-general');
    const panelSites = document.getElementById('panel-sites');

    if (tabGeneral && tabSites && panelGeneral && panelSites) {
      tabGeneral.addEventListener('click', () => {
        tabGeneral.classList.add('is-active');
        tabSites.classList.remove('is-active');
        panelGeneral.classList.remove('hidden');
        panelSites.classList.add('hidden');
      });
      tabSites.addEventListener('click', () => {
        tabSites.classList.add('is-active');
        tabGeneral.classList.remove('is-active');
        panelSites.classList.remove('hidden');
        panelGeneral.classList.add('hidden');
      });
    }
  }

  loadUI();
  setupListeners();
  renderPerSiteList();
  renderPopupPinnedList();
  showChangelog();
  setupTabs();
})();
