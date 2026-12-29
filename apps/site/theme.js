globalThis.initSiteTheme = (onThemeChange) => {
  const button = document.querySelector("#theme");
  const root = document.documentElement;
  const storageKey = "m7kni-theme";

  function resolveInitialTheme() {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved === "dark" || saved === "light") return saved;
    } catch {}
    if (root.dataset.theme === "dark" || root.dataset.theme === "light") {
      return root.dataset.theme;
    }
    return typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  function setTheme(next, persist = false) {
    root.dataset.theme = next;
    root.style.colorScheme = next;
    if (button) button.textContent = next === "dark" ? "Light mode" : "Dark mode";
    if (persist) {
      try {
        localStorage.setItem(storageKey, next);
      } catch {}
    }
    onThemeChange?.(next);
  }

  setTheme(resolveInitialTheme());
  if (button) {
    button.addEventListener("click", () => {
      setTheme(root.dataset.theme === "dark" ? "light" : "dark", true);
    });
    button.hidden = false;
  }
};
