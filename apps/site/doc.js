const theme = document.querySelector("#theme");
const root = document.documentElement;
const status = document.querySelector("#copy-status");

function setTheme(value) {
  root.dataset.theme = value;
  root.style.colorScheme = value;
  if (theme) {
    theme.textContent = value === "dark" ? "Light mode" : "Dark mode";
  }
}

if (theme) {
  setTheme(root.dataset.theme);
  theme.addEventListener("click", () => setTheme(root.dataset.theme === "dark" ? "light" : "dark"));
  theme.hidden = false;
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
