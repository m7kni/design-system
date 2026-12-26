const theme = document.querySelector("#theme");
const root = document.documentElement;
const THEME_KEY = "m7kni-theme";
const status = document.querySelector("#copy-status");
const previewFrame = document.querySelector(".item-preview-frame");
const storybookLinks = Array.from(document.querySelectorAll(".item-storybook-link"));
const storyTabs = Array.from(document.querySelectorAll("[data-story-select]"));

function readSavedTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === "light" || saved === "dark" ? saved : null;
  } catch {
    return null;
  }
}

function saveTheme(value) {
  try {
    localStorage.setItem(THEME_KEY, value);
  } catch {}
}

function resolveInitialTheme() {
  const saved = readSavedTheme();
  if (saved) return saved;
  if (root.dataset.theme === "dark" || root.dataset.theme === "light") {
    return root.dataset.theme;
  }
  return typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function syncPreview(storyId, themeValue) {
  if (!previewFrame) return;
  const nextId = storyId || previewFrame.dataset.storyId;
  if (!nextId) return;
  previewFrame.dataset.storyId = nextId;
  const url = new URL(
    previewFrame.getAttribute("src") || "/storybook/iframe.html",
    "https://design.m7kni.io",
  );
  const nextGlobals = `theme:${themeValue}`;
  if (
    url.searchParams.get("id") !== nextId ||
    url.searchParams.get("viewMode") !== "story" ||
    url.searchParams.get("globals") !== nextGlobals
  ) {
    url.searchParams.set("id", nextId);
    url.searchParams.set("viewMode", "story");
    url.searchParams.set("globals", nextGlobals);
    previewFrame.setAttribute("src", `${url.pathname}${url.search}`);
  }
  for (const link of storybookLinks) {
    link.setAttribute("href", `/storybook/?path=/story/${encodeURIComponent(nextId)}`);
  }
  for (const tab of storyTabs) {
    if (tab.dataset.storySelect === nextId) {
      tab.setAttribute("aria-current", "true");
    } else {
      tab.removeAttribute("aria-current");
    }
  }
}

function setTheme(value, { persist = false } = {}) {
  const next = value === "dark" ? "dark" : "light";
  root.dataset.theme = next;
  root.style.colorScheme = next;
  if (theme) {
    theme.textContent = next === "dark" ? "Light mode" : "Dark mode";
  }
  if (persist) saveTheme(next);
  syncPreview(null, next);
}

setTheme(resolveInitialTheme());
if (theme) {
  theme.addEventListener("click", () =>
    setTheme(root.dataset.theme === "dark" ? "light" : "dark", { persist: true }),
  );
  theme.hidden = false;
}

for (const tab of storyTabs) {
  tab.addEventListener("click", (event) => {
    event.preventDefault();
    syncPreview(tab.dataset.storySelect, root.dataset.theme || "light");
  });
}

const resetTimers = new WeakMap();

function attachCopyButton(button, getText, announcement = "Copied to clipboard.") {
  button.hidden = false;
  button.addEventListener("click", async () => {
    const text = getText();
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard API unavailable");
      }
      await navigator.clipboard.writeText(text);
      button.textContent = "Copied";
      button.dataset.copied = "true";
      if (status) {
        status.textContent = announcement;
      }
      const prev = resetTimers.get(button);
      if (prev) clearTimeout(prev);
      const timer = setTimeout(() => {
        button.textContent = "Copy";
        delete button.dataset.copied;
      }, 2000);
      resetTimers.set(button, timer);
    } catch {
      if (status) {
        status.textContent = "Could not copy automatically. Select the text to copy.";
      }
    }
  });
}

for (const block of document.querySelectorAll(".code-block")) {
  const button = block.querySelector(".copy-button");
  const code = block.querySelector("pre > code");
  if (!button || !code) continue;
  attachCopyButton(button, () => code.textContent ?? "");
}

for (const button of document.querySelectorAll("[data-copy]")) {
  const value = button.dataset.copy ?? "";
  if (!value) continue;
  attachCopyButton(button, () => value, `Copied ${value} to clipboard.`);
}
