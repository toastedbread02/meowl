(() => {
  "use strict";

  const STORAGE_KEY = "meowlConsent";
  const VERSION = 1;
  const UMAMI_SRC = "https://cloud.umami.is/script.js";
  const UMAMI_WEBSITE_ID = "a170e7cc-cf0a-484f-a5db-dd786746b95e";

  const banner = document.getElementById("meowl-consent-banner");
  const title = document.getElementById("meowl-consent-title");
  const analyticsInput = document.getElementById("meowl-consent-analytics");
  const friendsInput = document.getElementById("meowl-consent-friends");
  const acceptAllButton = document.getElementById("meowl-consent-accept");
  const rejectOptionalButton = document.getElementById("meowl-consent-reject");
  const saveButton = document.getElementById("meowl-consent-save");
  const settingsManageButton = document.getElementById("meowl-settings-privacy");
  const settingsPanel = document.getElementById("meowl-settings-panel");
  const settingsBackdrop = document.getElementById("meowl-settings-backdrop");

  // Nothing optional is on until the visitor saves a choice.
  const state = {
    decided: false,
    analytics: false,
    friends: false
  };

  function readStored() {
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (!value || typeof value !== "object") return null;
      return {
        decided: value.decided === true,
        analytics: value.decided === true && value.analytics === true,
        friends: value.decided === true && value.friends === true
      };
    } catch {
      return null;
    }
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: VERSION,
        decided: state.decided,
        analytics: state.analytics,
        friends: state.friends,
        updatedAt: Date.now()
      }));
    } catch {
      // Storage is optional; the choice still applies for this page session.
    }
  }

  function ensureAnalytics() {
    if (document.querySelector("script[data-meowl-analytics]")) return;
    const script = document.createElement("script");
    script.src = UMAMI_SRC;
    script.defer = true;
    script.dataset.websiteId = UMAMI_WEBSITE_ID;
    script.dataset.meowlAnalytics = "true";
    document.head.append(script);
  }

  function removeAnalytics() {
    for (const script of document.querySelectorAll("script[data-meowl-analytics]")) script.remove();
    try {
      delete window.umami;
    } catch {
      window.umami = undefined;
    }
  }

  function apply() {
    if (state.decided && state.analytics) ensureAnalytics();
    else removeAnalytics();
    document.dispatchEvent(new CustomEvent("meowl-consent-changed", {
      detail: { decided: state.decided, analytics: state.analytics, friends: state.friends }
    }));
  }

  function showBanner() {
    if (!banner) return;
    if (analyticsInput) analyticsInput.checked = state.analytics;
    if (friendsInput) friendsInput.checked = state.friends;
    banner.hidden = false;
    if (title) title.focus();
  }

  function hideBanner() {
    if (banner) banner.hidden = true;
  }

  function saveChoice(analytics, friends) {
    state.decided = true;
    state.analytics = Boolean(analytics);
    state.friends = Boolean(friends);
    persist();
    hideBanner();
    apply();
  }

  if (banner) {
    if (acceptAllButton) acceptAllButton.addEventListener("click", () => saveChoice(true, true));
    if (rejectOptionalButton) rejectOptionalButton.addEventListener("click", () => saveChoice(false, false));
    if (saveButton) saveButton.addEventListener("click", () => saveChoice(analyticsInput.checked, friendsInput.checked));
    document.addEventListener("keydown", (event) => {
      // Once a choice exists the banner can be closed without changing it.
      if (event.key === "Escape" && !banner.hidden && state.decided) hideBanner();
    });
  }

  if (settingsManageButton) {
    settingsManageButton.addEventListener("click", () => {
      if (settingsPanel) settingsPanel.hidden = true;
      if (settingsBackdrop) settingsBackdrop.hidden = true;
      showBanner();
    });
  }

  const stored = readStored();
  if (stored) {
    state.decided = stored.decided;
    state.analytics = stored.analytics;
    state.friends = stored.friends;
  }

  window.meowlConsent = {
    version: VERSION,
    get: () => ({ decided: state.decided, analytics: state.analytics, friends: state.friends }),
    has: (category) => {
      if (category === "necessary") return true;
      if (category === "analytics") return state.decided && state.analytics;
      if (category === "friends") return state.decided && state.friends;
      return false;
    },
    open: showBanner
  };

  apply();
  if (!state.decided) showBanner();
})();
