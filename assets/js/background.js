// Context menu: toggle Hamdast for this site
const HOST_TO_SITE = {
  "chat.openai.com": "chat.openai.com",
  "www.chat.openai.com": "chat.openai.com",
  "chatgpt.com": "chatgpt.com",
  "claude.ai": "claude.ai",
  "copilot.microsoft.com": "copilot.microsoft.com",
  "www.copilot.microsoft.com": "copilot.microsoft.com",
  "gemini.google.com": "gemini.google.com",
  "www.gemini.google.com": "gemini.google.com",
  "perplexity.ai": "perplexity.ai",
  "www.perplexity.ai": "perplexity.ai",
  "poe.com": "poe.com",
  "aistudio.google.com": "aistudio.google.com",
  "notebooklm.google.com": "notebooklm.google.com",
  "grok.com": "grok.com",
  "chat.z.ai": "chat.z.ai",
  "z.ai": "z.ai",
  "chat.deepseek.com": "chat.deepseek.com",
  "qwen.ai": "qwen.ai",
  "www.qwen.ai": "qwen.ai",
  "chat.qwen.ai": "chat.qwen.ai",
  "www.bing.com": "bing.com",
  "bing.com": "bing.com",
  "mistral.ai": "mistral.ai",
  "huggingface.co": "huggingface.co",
  "cohere.com": "cohere.com",
  "muse.ai": "muse.ai",
  "www.muse.ai": "muse.ai",
  "platform.muse.ai": "muse.ai",
  "meta.ai": "meta.ai",
  "www.meta.ai": "meta.ai",
};

function getSiteFromUrl(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase();
    if (HOST_TO_SITE[host]) return HOST_TO_SITE[host];
    for (const h of Object.keys(HOST_TO_SITE)) {
      if (host === h || host.endsWith("." + h)) return HOST_TO_SITE[h];
    }
    return null;
  } catch (_) {
    return null;
  }
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "hamdast-toggle",
    title: "همدست: فعال/غیرفعال برای این سایت",
    contexts: ["page", "action"],
  });
});

const SITE_ALIASES = {
  "chat.openai.com": ["chatgpt.com"],
  "muse.ai": ["platform.muse.ai"],
};

function applyToggleToSettings(settings, site, value) {
  settings[site] = value;
  const aliases = SITE_ALIASES[site];
  if (aliases) aliases.forEach((a) => (settings[a] = value));
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== "hamdast-toggle" || !tab?.id) return;
  const site = getSiteFromUrl(tab.url);
  if (!site) return;
  chrome.storage.local.get(["siteSettings"], (res) => {
    const settings = res.siteSettings || {};
    const next = settings[site] === false;
    applyToggleToSettings(settings, site, next);
    chrome.storage.local.set({ siteSettings: settings }, () => {
      chrome.tabs.reload(tab.id);
    });
  });
});

chrome.commands?.onCommand?.addListener((command, tab) => {
  if (command === "toggle_site" && tab?.id) {
    const site = getSiteFromUrl(tab.url);
    if (!site) return;
    chrome.storage.local.get(["siteSettings"], (res) => {
      const settings = res.siteSettings || {};
      const next = settings[site] === false;
      applyToggleToSettings(settings, site, next);
      chrome.storage.local.set({ siteSettings: settings }, () => {
        chrome.tabs.reload(tab.id);
      });
    });
  }
});

// Handle messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === "toggleSiteStatus") {
      try {
        const { site, status } = message;
        
        chrome.storage.local.get(['siteSettings'], function(result) {
          try {
            const settings = result.siteSettings || {};
            settings[site] = status;
    
            chrome.storage.local.set({ siteSettings: settings }, function() {
              if (chrome.runtime.lastError) {
                console.error('Hamdast: Storage error:', chrome.runtime.lastError);
                sendResponse({ success: false, error: chrome.runtime.lastError.message });
                return;
              }
              
              // Find and reload matching tabs
              chrome.tabs.query({ url: `*://*.${site}/*` }, function(tabs) {
                if (chrome.runtime.lastError) {
                  console.error('Hamdast: Query tabs error:', chrome.runtime.lastError);
                  sendResponse({ success: false, error: chrome.runtime.lastError.message });
                  return;
                }
                
                tabs.forEach(tab => {
                  chrome.tabs.reload(tab.id, function() {
                    if (chrome.runtime.lastError) {
                      console.error('Hamdast: Reload tab error:', chrome.runtime.lastError);
                    }
                  });
                });
                
                sendResponse({ success: true, reloadedTabs: tabs.length });
              });
            });
          } catch (error) {
            console.error('Hamdast: Error updating settings:', error);
            sendResponse({ success: false, error: error.message });
          }
        });
      } catch (error) {
        console.error('Hamdast: Error handling message:', error);
        sendResponse({ success: false, error: error.message });
      }
      
      return true; // Keep the message channel open for async response
    }
  });