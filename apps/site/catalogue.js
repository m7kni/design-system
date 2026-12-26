const input = document.querySelector('input[type="search"]');
const filters = document.querySelector("#filters");
const rows = Array.from(document.querySelectorAll("[data-group]"));
const results = document.querySelector("#results");
const reset = document.querySelector("#reset");
const theme = document.querySelector("#theme");
const root = document.documentElement;
const THEME_KEY = "m7kni-theme";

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

function setTheme(value, { persist = false } = {}) {
  const next = value === "dark" ? "dark" : "light";
  root.dataset.theme = next;
  root.style.colorScheme = next;
  theme.textContent = next === "dark" ? "Light mode" : "Dark mode";
  if (persist) saveTheme(next);
}

setTheme(resolveInitialTheme());
theme.addEventListener("click", () =>
  setTheme(root.dataset.theme === "dark" ? "light" : "dark", { persist: true }),
);

function filter(selected = filters.querySelector('[aria-pressed="true"]')) {
  const query = input.value.trim().toLowerCase();
  for (const button of filters.children)
    button.setAttribute("aria-pressed", String(button === selected));
  const group = selected.textContent;
  let count = 0;
  for (const row of rows) {
    row.hidden =
      (group !== "All" && group !== row.dataset.group) ||
      !row.textContent.toLowerCase().includes(query);
    if (!row.hidden) count++;
  }
  results.textContent = count
    ? `${count} ${count === 1 ? "result" : "results"}`
    : "Nothing matches these filters.";
  reset.hidden = count > 0;
}

input.addEventListener("input", () => filter());
for (const button of filters.children) button.addEventListener("click", () => filter(button));
reset.addEventListener("click", () => {
  input.value = "";
  filter(filters.firstElementChild);
  input.focus();
});
document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    input.focus();
    input.select();
  }
});
filter();
for (const element of [input, filters, theme]) element.hidden = false;
