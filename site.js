"use strict";

(() => {
  const root = document.documentElement;
  const themeKey = "byebyefunds-theme";
  try {
    if (localStorage.getItem(themeKey) === "light") root.dataset.theme = "light";
  } catch { /* The default theme works without storage. */ }

  function init() {
    const themeButtons = document.querySelectorAll("[data-theme-choice]");
    const themeColor = document.querySelector('meta[name="theme-color"]');
    const yearLabels = document.querySelectorAll("[data-copyright-year]");

    function applyTheme(theme) {
      root.dataset.theme = theme;
      for (const button of themeButtons) {
        button.setAttribute("aria-pressed", String(button.dataset.themeChoice === theme));
      }
      themeColor.content = getComputedStyle(root).getPropertyValue("--bg").trim();
      window.dispatchEvent(new Event("byebyefunds-theme"));
    }
    for (const button of themeButtons) {
      button.addEventListener("click", () => {
        const theme = button.dataset.themeChoice;
        applyTheme(theme);
        try { localStorage.setItem(themeKey, theme); } catch { /* Storage is optional. */ }
      });
    }
    function updateCopyright() {
      const year = String(new Date().getFullYear());
      for (const label of yearLabels) {
        label.dateTime = year;
        label.textContent = year;
      }
    }
    updateCopyright();
    setInterval(updateCopyright, 60_000);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) updateCopyright();
    });
    applyTheme(root.dataset.theme === "light" ? "light" : "dark");
  }
  document.addEventListener("DOMContentLoaded", init, { once: true });
})();
