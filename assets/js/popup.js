document.addEventListener('DOMContentLoaded', function() {
    try {
      // Map of toggle IDs to their corresponding domains
      const siteMap = {
        'chatgpt-toggle': 'chatgpt.com',
        'claude-toggle': 'claude.ai',
        'gemini-toggle': 'gemini.google.com',
        'aistudio-toggle': 'aistudio.google.com',
        'copilot-toggle': 'copilot.microsoft.com',
        'perplexity-toggle': 'perplexity.ai',
        'poe-toggle': 'poe.com',
        'grok-toggle': 'grok.com',
        'zai-toggle': 'z.ai',
        'notebooklm-toggle': 'notebooklm.google.com',
        'deepseek-toggle': 'chat.deepseek.com',
        'qwen-toggle': 'qwen.ai',
        'manus-toggle': 'manus.im',
        'bing-toggle': 'bing.com',
        'mistral-toggle': 'mistral.ai',
        'huggingface-toggle': 'huggingface.co',
        'cohere-toggle': 'cohere.com',
        'muse-toggle': 'muse.ai'
      };

      const TOOL_ORDER = [
        'chatgpt.com',
        'claude.ai',
        'gemini.google.com',
        'perplexity.ai',
        'aistudio.google.com',
        'copilot.microsoft.com',
        'poe.com',
        'grok.com',
        'z.ai',
        'notebooklm.google.com',
        'chat.deepseek.com',
        'qwen.ai',
        'manus.im',
        'bing.com',
        'mistral.ai',
        'huggingface.co',
        'cohere.com',
        'muse.ai'
      ];

      const DEFAULT_PINNED_SITES = [
        'chatgpt.com',
        'claude.ai',
        'gemini.google.com',
        'perplexity.ai'
      ];
      const aliasMap = {
        'chatgpt.com': ['chat.openai.com'],
      };
    
      /**
       * Initialize toggle states from storage
       */
      function initializeToggles() {
        try {
          // Check if chrome.storage is available
          if (!chrome || !chrome.storage || !chrome.storage.local) {
            console.debug('Hamdast: chrome.storage not available in popup');
            // Set all toggles to checked (default)
            Object.entries(siteMap).forEach(([toggleId, domain]) => {
              const toggle = document.getElementById(toggleId);
              if (toggle) {
                toggle.checked = true;
              }
            });
            return;
          }

          chrome.storage.local.get(['siteSettings'], function(result) {
            if (chrome.runtime.lastError) {
              console.debug('Hamdast: Storage error in popup:', chrome.runtime.lastError.message);
              // Set all toggles to checked (default)
              Object.entries(siteMap).forEach(([toggleId, domain]) => {
                const toggle = document.getElementById(toggleId);
                if (toggle) {
                  toggle.checked = true;
                }
              });
              return;
            }

            try {
              const settings = result.siteSettings || {};
    
              Object.entries(siteMap).forEach(([toggleId, domain]) => {
                const toggle = document.getElementById(toggleId);
                if (toggle) {
                  const aliases = aliasMap[domain] || [];
                  const anyDisabled = [domain, ...aliases].some((d) => settings[d] === false);
                  toggle.checked = !anyDisabled; // Default to true if not set
                }
              });
            } catch (error) {
              console.debug('Hamdast: Error loading settings:', error.message || error);
            }
          });
        } catch (error) {
          console.debug('Hamdast: Error in initializeToggles:', error.message || error);
        }
      }
    
      /**
       * Handle toggle change event
       */
      function handleToggleChange(domain, isEnabled) {
        try {
          // Check if chrome.storage is available
          if (!chrome || !chrome.storage || !chrome.storage.local) {
            console.debug('Hamdast: chrome.storage not available in popup');
            return;
          }

          chrome.storage.local.get(['siteSettings'], function(result) {
            if (chrome.runtime.lastError) {
              console.debug('Hamdast: Storage error in popup:', chrome.runtime.lastError.message);
              return;
            }

            try {
              const settings = result.siteSettings || {};
              settings[domain] = isEnabled;
              const aliases = aliasMap[domain] || [];
              aliases.forEach((al) => (settings[al] = isEnabled));

              chrome.storage.local.set({ siteSettings: settings }, function() {
                if (chrome.runtime.lastError) {
                  console.debug('Hamdast: Storage error:', chrome.runtime.lastError.message);
                  return;
                }
                
                // Send message to background script (it will handle tab reload)
                try {
                  if (!chrome.runtime || !chrome.runtime.sendMessage) {
                    console.debug('Hamdast: chrome.runtime not available');
                    return;
                  }

                  chrome.runtime.sendMessage({
                    action: 'toggleSiteStatus',
                    site: domain,
                    status: isEnabled
                  }, function(response) {
                    if (chrome.runtime.lastError) {
                      console.debug('Hamdast: Message error:', chrome.runtime.lastError.message);
                    }
                  });
                } catch (msgError) {
                  console.debug('Hamdast: Error sending message:', msgError.message || msgError);
                }
              });
            } catch (error) {
              console.debug('Hamdast: Error updating settings:', error.message || error);
            }
          });
        } catch (error) {
          console.debug('Hamdast: Error in handleToggleChange:', error.message || error);
        }
      }
    
      /**
       * Setup event listeners for all toggles
       */
      function setupToggleListeners() {
        Object.entries(siteMap).forEach(([toggleId, domain]) => {
          const toggle = document.getElementById(toggleId);
          if (toggle) {
            toggle.addEventListener('change', function(e) {
              try {
                handleToggleChange(domain, e.target.checked);
              } catch (error) {
                console.error('Hamdast: Error handling toggle change:', error);
              }
            });
          }
        });
      }

      /**
       * Arrange tool cards in popup based on pinned sites
       */
      function applyPinnedLayout(pinnedSites) {
        try {
          const topGrid = document.querySelector('.tools-grid');
          const moreGrid = document.querySelector('.tools-more__grid');
          if (!topGrid || !moreGrid) return;

          // Map domains to their tool-card elements (via toggle inputs)
          const cardsByDomain = {};
          Object.entries(siteMap).forEach(([toggleId, domain]) => {
            const input = document.getElementById(toggleId);
            if (!input) return;
            const card = input.closest('.tool-card');
            if (!card) return;
            cardsByDomain[domain] = card;
          });

          // Append cards to the appropriate container in a stable order
          TOOL_ORDER.forEach((domain) => {
            const card = cardsByDomain[domain];
            if (!card) return;
            const stored = pinnedSites && typeof pinnedSites[domain] === 'boolean'
              ? pinnedSites[domain]
              : undefined;
            const isPinned = stored !== undefined
              ? stored
              : DEFAULT_PINNED_SITES.includes(domain);

            if (isPinned) {
              topGrid.appendChild(card);
            } else {
              moreGrid.appendChild(card);
            }
          });
        } catch (error) {
          console.debug('Hamdast: Error in applyPinnedLayout:', error.message || error);
        }
      }

      function initializePinnedLayout() {
        try {
          if (!chrome || !chrome.storage || !chrome.storage.local) {
            applyPinnedLayout({});
            return;
          }
          chrome.storage.local.get(['pinnedSites'], function(result) {
            if (chrome.runtime.lastError) {
              console.debug('Hamdast: Storage error while loading pinned sites:', chrome.runtime.lastError.message);
              applyPinnedLayout({});
              return;
            }
            const pinnedSites = result.pinnedSites || {};
            applyPinnedLayout(pinnedSites);
          });
        } catch (error) {
          console.debug('Hamdast: Error in initializePinnedLayout:', error.message || error);
          applyPinnedLayout({});
        }
      }
    
      // Initialize toggles, layout and setup listeners
      initializeToggles();
      setupToggleListeners();
      initializePinnedLayout();

      // Open options page
      document.getElementById('open-options')?.addEventListener('click', function(e) {
        e.preventDefault();
        if (chrome?.runtime?.openOptionsPage) {
          chrome.runtime.openOptionsPage();
        } else {
          window.open(chrome.runtime.getURL('options.html'), '_blank');
        }
      });

      // Quick settings: lite mode only
      function loadQuickSettings() {
        if (!chrome?.storage?.local) return;
        chrome.storage.local.get(['liteMode', 'nightMode'], function(r) {
          const lite = document.getElementById('popup-lite');
          if (lite) lite.checked = !!r.liteMode;
          const night = document.getElementById('popup-night');
          if (night) night.checked = !!r.nightMode;
        });
      }
      function saveQuickSetting(key, value) {
        if (!chrome?.storage?.local) return;
        chrome.storage.local.set({ [key]: value });
      }
      loadQuickSettings();
      document.getElementById("popup-lite")?.addEventListener("change", function(e) {
        saveQuickSetting("liteMode", e.target.checked);
      });
      document.getElementById("popup-night")?.addEventListener("change", function(e) {
        saveQuickSetting("nightMode", e.target.checked);
      });
      
    } catch (error) {
      console.error('Hamdast: Initialization error:', error);
    }
  });
