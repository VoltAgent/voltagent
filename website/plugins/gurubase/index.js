module.exports = (_context) => ({
  name: "docusaurus-plugin-gurubase-widget",
  injectHtmlTags() {
    return {
      postBodyTags: [
        {
          tagName: "script",
          innerHTML: `
                (function() {
                  // Configuration options: https://github.com/Gurubase/gurubase-widget
                  // Only activate on docs endpoint
                  var widgetInitialized = false;

                  function initWidget() {
                    if (widgetInitialized) return;
                    if (!window.location.pathname.startsWith('/docs/')) return;

                    var existingScript = document.getElementById('guru-widget-id');
                    if (existingScript) return;

                    var script = document.createElement('script');
                    script.src = "https://widget.gurubase.io/widget.latest.min.js";
                    script.setAttribute("data-widget-id", "nOtwLZ6c3y2LJH7SGQ3YzrXBr40WJzTU-GghkMBr84Q");
                    script.setAttribute("data-text", "Ask AI");
                    // DESIGN.md: the button is black, the same as button-dark
                    script.setAttribute("data-bg-color", "#000000");
                    script.setAttribute("data-margins", '{"bottom": "20px", "right": "20px"}');
                    script.setAttribute("data-light-mode", "auto");
                    script.setAttribute("data-overlap-content", "true");
                    script.setAttribute("defer", "true");
                    script.id = "guru-widget-id";
                    document.body.appendChild(script);
                    widgetInitialized = true;
                    styleWidgetButton(0);
                  }

                  // The widget draws inside a shadow root, so the site stylesheet
                  // cannot reach it. Once it exists, give the launcher the site's
                  // button shape: black fill, white label, green icon, square
                  // corners, no shadow.
                  function styleWidgetButton(attempt) {
                    var host = document.getElementById('gurubase-chat-widget-container');
                    var root = host && host.shadowRoot;
                    if (!root || !root.querySelector('.chat-button')) {
                      if (attempt < 60) {
                        setTimeout(function() { styleWidgetButton(attempt + 1); }, 250);
                      }
                      return;
                    }
                    if (root.getElementById('va-widget-style')) return;
                    var style = document.createElement('style');
                    style.id = 'va-widget-style';
                    style.textContent =
                      '.chat-widget .chat-button.chat-button{--chat-button-bg:#000000 !important;--chat-button-ink:#ffffff !important;' +
                      '--gurubase-chat-button-hover-bg:#1a1a1a !important;--gurubase-chat-button-active-bg:#1a1a1a !important;' +
                      'background:#000000 !important;color:#ffffff !important;border:0 !important;' +
                      'border-radius:0 !important;box-shadow:none !important;filter:none !important;' +
                      'font-family:"Host Grotesk","Inter",system-ui,sans-serif !important;font-weight:400 !important;' +
                      'font-size:14px !important;letter-spacing:0.04em !important;text-transform:uppercase !important}' +
                      '.chat-widget .chat-button.chat-button:hover{background:#1a1a1a !important;box-shadow:none !important}' +
                      '.chat-button .sparkle{color:#0aeb9d !important}';
                    root.appendChild(style);
                  }

                  function destroyWidget() {
                    if (!widgetInitialized) return;

                    // Use widget's destroy method if available (future-proof)
                    if (window.chatWidget && typeof window.chatWidget.destroy === 'function') {
                      window.chatWidget.destroy();
                    }

                    // Remove the script tag
                    var script = document.getElementById('guru-widget-id');
                    if (script) script.remove();

                    // Remove widget instance
                    if (window.chatWidget) {
                      delete window.chatWidget;
                    }
                    if (window.ChatWidget) {
                      delete window.ChatWidget;
                    }

                    // Remove all widget-related DOM elements
                    // The widget creates elements with these patterns
                    var selectors = [
                      '#guru-widget-id',                    // The script tag
                      '#gurubase-chat-widget-container'     // The widget container
                    ];
                    
                    selectors.forEach(function(selector) {
                      try {
                        document.querySelectorAll(selector).forEach(function(el) {
                          el.remove();
                        });
                      } catch (e) {}
                    });

                    widgetInitialized = false;
                  }

                  function handleRouteChange() {
                    if (window.location.pathname.startsWith('/docs/')) {
                      initWidget();
                    } else {
                      destroyWidget();
                    }
                  }

                  // Check on initial page load
                  handleRouteChange();

                  // Hook into History API for SPA client-side navigation
                  var originalPushState = history.pushState;
                  history.pushState = function() {
                    originalPushState.apply(this, arguments);
                    setTimeout(handleRouteChange, 0);
                  };

                  var originalReplaceState = history.replaceState;
                  history.replaceState = function() {
                    originalReplaceState.apply(this, arguments);
                    setTimeout(handleRouteChange, 0);
                  };

                  // Handle browser back/forward buttons
                  window.addEventListener('popstate', function() {
                    setTimeout(handleRouteChange, 0);
                  });
                })();
              `,
        },
      ],
    };
  },
});
