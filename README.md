<div align="center">

<img src="assets/image/hamdast/icon-128.png" alt="أحول - Ahwal RTL AI" width="110" height="110" />

# أحول (Ahwal) — RTL AI Models Pro

**المحرّك الأذكى والأسرع لتنسيق اللغة العربية وتصحيح اتجاه النصوص المختلطة (RTL/LTR) في جميع منصات الذكاء الاصطناعي**

*The smartest, zero-lag Bidirectional (RTL/LTR) & Arabic Typography engine for AI chat platforms*

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-0ea5e9?style=for-the-badge&logo=googlechrome&logoColor=white)](manifest.json)
[![Version](https://img.shields.io/badge/Version-1.3.0-10b981?style=for-the-badge)](manifest.json)
[![Bidi Engine](https://img.shields.io/badge/Bidi_Engine-v6.0_AI-8b5cf6?style=for-the-badge)](assets/js/bidi-engine.js)
[![AI Platforms](https://img.shields.io/badge/Supported_Models-20%2B-f59e0b?style=for-the-badge)](#المنصات-المدعومة--supported-platforms)

[🇸🇦 الشرح بالعربية](#العربية) • [🇬🇧 English Documentation](#english) • [⚡ التثبيت السريع](#التثبيت-في-المتصفح--installation)

<div>
  <h1>حمل الاضافة الان</h1>
  <a href="https://github.com/yehiamm19/ahwal-pro-arabic-rtl-for-ai-models/releases/download/v3/-.RTL.ai.models.-.by.yehia.zip" target="_blank"><img src="https://img.magnific.com/premium-psd/red-glossy-download-button-web-interface_156937-1960.jpg?semt=ais_hybrid&w=740&q=80"></img></a>
</div>
</div>

---

<a id="العربية"></a>

<div dir="rtl">

## لماذا «أحول»؟

إذا كنت تستخدم **ChatGPT** أو **Gemini** أو **Claude** أو **Muse AI** أو **DeepSeek** باللغة العربية، فبالتأكيد واجهت فوضى تداخل النصوص العربية مع المصطلحات الإنجليزية والأكواد والمعادلات الرياضية، أو انقلاب علامات الترقيم والأرقام في القوائم.

**أحول (Ahwal)** ليست مجرد إضافة تضيف `dir="rtl"` بشكل عشوائي؛ بل تعمل بمحرك **Hamdast Bidi Engine v6.0** الذي يحلّل كل فقرة، عنصر قائمة، جدول، ومربع كتابة بذكاء، فيضع العربي يميناً والإنجليزي والأكواد يساراً — **بسرعة فائقة (60fps)** وبدون أي تبطيء للمتصفح أو تشويه للأيقونات والقوائم الجانبية.

---

### المميزات الخارقة

- **محرك ذكاء لغوي (Bidi Engine v6.0):**
  - مصنّف متعدد الإشارات يميّز بدقة بين الجمل العربية التي تبدأ بمصطلح إنجليزي (مثل `React هي مكتبة...` أو `1. قاعدة 15/15 (15/15 Rule): ...`) وبين الجمل الإنجليزية الصريحة (مثل اختيارات `A) HMAC-SHA-256`).
  - يتجاهل الروابط، الأكواد المضمنة، متغيرات الرياضيات (`c`, `n`, `x`), الإيموجي، وعلامات الماركداون أثناء تحديد الاتجاه.
  - مسار فائق السرعة (Zero-Regex Fast Path) يعالج 5,000+ نص في أجزاء من الثانية.
- **تخصيص كامل لكل منصة على حدة (Per-Model Typography):**
  - تحكم مستقل في **نوع الخط** (`Estedad`, `Tajawal`, `Cairo`, `Almarai`, `System`)، **حجم النص (85% – 140%)**، و**تباعد الأسطر** لكل منصة ذكاء اصطناعي لوحدها!
- **حماية تامة للأيقونات والقوائم الجانبية:**
  - يحافظ على القوائم الجانبية وأيقونات المنصات (مثل Material / Google / Luminous Symbols في Gemini و SVG في Claude/ChatGPT) دون أي تشويه أو انقلاب.
- **حماية الأكواد والمعادلات (Code & Math Protect):**
  - عزل تام لكتل البرمجة (`pre`, `code`)، أوامر التيرمينال، JSON، SQL، رسائل الأخطاء، ومعادلات KaTeX/MathJax لتبقى `LTR` دائماً.
- **نسخ ذكي يحفظ الاتجاه:**
  - عند نسخ أي نص مختلط من المحادثة ولصقه في WhatsApp أو Word أو Notion، يتم حقن محارف العزل القياسية (`RLI`/`LRI`/`PDI`) تلقائياً ليظهر النص منسقاً بلا أي تداخل.
- **أداء خفيف جداً (Zero-Lag Virtualization):**
  - معالجة تعتمد على `IntersectionObserver` و `requestAnimationFrame` بميزانية 12ms للإطار الواحد فقط — لا استهلاك للبطارية ولا تجميد للصفحات الطويلة.

---

<a id="المنصات-المدعومة--supported-platforms"></a>

### المنصات المدعومة (20+ منصة ونموذج)

| المنصة | الشعار | النطاق | الدعم |
| :--- | :---: | :--- | :---: |
| **ChatGPT** | <img src="assets/image/logo/chatgpt.svg" width="24" alt="ChatGPT" /> | `chatgpt.com` / `chat.openai.com` | ✅ كامل |
| **Claude** | <img src="assets/image/logo/claude.svg" width="24" alt="Claude" /> | `claude.ai` | ✅ كامل |
| **Gemini** | <img src="assets/image/logo/gemini.svg" width="24" alt="Gemini" /> | `gemini.google.com` | ✅ كامل |
| **Meta Muse AI** | `μ` | `muse.ai` / `meta.ai` | ✅ كامل |
| **DeepSeek** | <img src="assets/image/logo/deepseek-color.svg" width="24" alt="DeepSeek" /> | `chat.deepseek.com` | ✅ كامل |
| **Perplexity** | <img src="assets/image/logo/perplexity.svg" width="24" alt="Perplexity" /> | `perplexity.ai` | ✅ كامل |
| **Copilot** | <img src="assets/image/logo/copilot.svg" width="24" alt="Copilot" /> | `copilot.microsoft.com` | ✅ كامل |
| **Qwen** | <img src="assets/image/logo/qwen-color.svg" width="24" alt="Qwen" /> | `qwen.ai` / `chat.qwen.ai` | ✅ كامل |
| **Manus** | <img src="assets/image/logo/manus.svg" width="24" alt="Manus" /> | `manus.im` / `manus.is` | ✅ كامل |
| **Google AI Studio** | <img src="assets/image/logo/aistudio.svg" width="24" alt="AI Studio" /> | `aistudio.google.com` | ✅ كامل |
| **Grok** | <img src="assets/image/logo/grok.svg" width="24" alt="Grok" /> | `grok.com` | ✅ كامل |
| **Poe** | <img src="assets/image/logo/poe.svg" width="24" alt="Poe" /> | `poe.com` | ✅ كامل |
| **Z.ai** | <img src="assets/image/logo/zai.svg" width="24" alt="Z.ai" /> | `z.ai` / `chat.z.ai` | ✅ كامل |
| **NotebookLM** | <img src="assets/image/logo/notebooklm.svg" width="24" alt="NotebookLM" /> | `notebooklm.google.com` | ✅ كامل |
| **Mistral / HuggingFace / Cohere / Bing** | — | `mistral.ai` / `huggingface.co` / `cohere.com` / `bing.com` | ✅ كامل |

---

<a id="التثبيت-في-المتصفح--installation"></a>

### التثبيت في المتصفح (Chrome / Edge / Brave)

1. قم بتحميل المشروع أو استنساخه:
   ```bash
   git clone https://github.com/yehiamm19/ahwal-pro-arabic-rtl-for-ai-models.git
   ```
2. افتح صفحة الإضافات في المتصفح: `chrome://extensions`
3. فعّل **وضع المطور (Developer mode)** من الزاوية العلوية.
4. اضغط **تحميل إضافة غير مضغوطة (Load unpacked)** واختر مجلد المشروع.

### الاختصارات السريعة
- `Ctrl + Shift + H` (أو `Cmd + Shift + H` على Mac): تفعيل أو إيقاف الإضافة للموقع الحالي فوراً.

</div>

---

<a id="english"></a>

<div dir="ltr">

## English Documentation

**Ahwal (أحول)** is a high-performance Chrome Extension (Manifest V3) built for Arabic & mixed-language (Arabic/English) users across modern AI chat platforms. It automatically detects per-block text direction, isolates code/math/URLs, preserves native UI icons & sidebars, and gives you per-model typography controls.

### Key Features

- **Hamdast Bidi Engine v6.0:** Multi-signal direction classifier with a zero-regex fast path for pure Arabic/English, smart handling of mixed technical headings (`React vs Vue: ...`), quiz/list options (`A) ...` vs `D) ...`), CLI/SQL/JSON/stack-trace detection, and LaTeX/math variable protection.
- **Per-Model Typography:** Independently configure font family (`Estedad`, `Tajawal`, `Cairo`, `Almarai`, `System`), output font scale (`85%`–`140%`), and line height per AI platform via the Options page.
- **Zero-Lag Virtualized Processing:** Uses `IntersectionObserver` + time-sliced `requestAnimationFrame` queues (12ms budget) and avoids layout-thrashing `getComputedStyle` calls.
- **Native UI & Icon Safety:** Protects Material/Google/Luminous icon ligatures, SVGs, and native RTL/LTR sidebars/overlays (including Gemini, ChatGPT, Claude, and Meta Muse AI).
- **Direction-Preserving Copy:** Wraps mixed clipboard selections with Unicode Bidi Isolate characters (`RLI`/`LRI`/`PDI`) without truncating long text.

### Project Structure

```text
├── manifest.json               # Chrome Extension Manifest V3 config
├── popup.html                  # Quick site toggles & popup UI
├── options.html                # Advanced settings & per-model typography
├── assets/
│   ├── css/output.css          # Per-platform RTL/LTR & protection styles
│   ├── font/                   # Bundled Arabic fonts (Estedad, Vazir, ...)
│   ├── image/                  # Extension icons & AI platform SVG logos
│   └── js/
│       ├── bidi-engine.js      # Hamdast Bidi Engine v6.0
│       ├── content.js          # Virtualized DOM observer & live settings
│       ├── background.js       # Context menu & keyboard shortcut handler
│       ├── popup.js            # Popup state & site toggles
│       └── options.js          # Options & per-site typography persistence
└── scripts/
    └── verify-extension.mjs    # Syntax & engine sanity verification
```

### Verification

```bash
node scripts/verify-extension.mjs
```

---

</div>
