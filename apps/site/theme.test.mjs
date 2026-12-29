import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import vm from "node:vm";
import { runPageScripts } from "./test/run-page-scripts.mjs";

const repoRoot = join(import.meta.dirname, "..", "..");

function extractInlineHeadScript(htmlFile) {
  const html = readFileSync(join(repoRoot, "apps/site", htmlFile), "utf8");
  const match = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(match, `expected inline head script in ${htmlFile}`);
  return match[1];
}

function makeStorage(initialEntries = {}) {
  const store = new Map(Object.entries(initialEntries));
  return {
    store,
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
  };
}

function makeBlockedStorage() {
  return {
    getItem() {
      throw new Error("SecurityError: storage blocked");
    },
    setItem() {
      throw new Error("SecurityError: storage blocked");
    },
  };
}

function runHeadScript(htmlFile, { prefersDark = false, storage } = {}) {
  const script = extractInlineHeadScript(htmlFile);
  const rootEl = { dataset: {}, style: {} };
  const context = {
    document: { documentElement: rootEl },
    matchMedia: (query) => ({
      matches: prefersDark && query.includes("prefers-color-scheme: dark"),
      media: query,
    }),
    localStorage: storage,
  };
  vm.runInNewContext(script, context);
  return rootEl.dataset.theme;
}

function makeButton(attrs = {}) {
  const map = new Map(Object.entries(attrs));
  const listeners = {};
  return {
    hidden: true,
    textContent: "",
    dataset: {},
    style: {},
    getAttribute(name) {
      return map.get(name) ?? null;
    },
    setAttribute(name, value) {
      map.set(name, String(value));
    },
    removeAttribute(name) {
      map.delete(name);
    },
    addEventListener(event, fn) {
      listeners[event] = fn;
    },
    click(event = { preventDefault() {} }) {
      listeners.click?.(event);
    },
  };
}

function mountCatalogue({ prefersDark = false, storage, initialTheme } = {}) {
  const rootEl = { dataset: initialTheme ? { theme: initialTheme } : {}, style: {} };
  const themeBtn = makeButton();
  const allFilterBtn = makeButton({ "aria-pressed": "true" });
  allFilterBtn.textContent = "All";
  const filtersEl = {
    hidden: true,
    children: [allFilterBtn],
    firstElementChild: allFilterBtn,
    querySelector(sel) {
      return sel === '[aria-pressed="true"]' ? allFilterBtn : null;
    },
  };
  const inputEl = {
    hidden: true,
    value: "",
    addEventListener() {},
    focus() {},
    select() {},
  };
  const resultsEl = { textContent: "" };
  const resetEl = { hidden: true, addEventListener() {} };

  const context = {
    document: {
      documentElement: rootEl,
      addEventListener() {},
      querySelector(sel) {
        if (sel === 'input[type="search"]') return inputEl;
        if (sel === "#filters") return filtersEl;
        if (sel === "#results") return resultsEl;
        if (sel === "#reset") return resetEl;
        if (sel === "#theme") return themeBtn;
        return null;
      },
      querySelectorAll() {
        return [];
      },
    },
    matchMedia: (query) => ({
      matches: prefersDark && query.includes("prefers-color-scheme: dark"),
      media: query,
    }),
    localStorage: storage,
  };

  runPageScripts("index.html", context);
  return { rootEl, themeBtn };
}

function mountDoc({ prefersDark = false, storage, initialTheme, hasThemeButton = true } = {}) {
  const rootEl = { dataset: initialTheme ? { theme: initialTheme } : {}, style: {} };
  const themeBtn = hasThemeButton ? makeButton() : null;
  const previewFrame = makeButton({
    src: "/storybook/iframe.html?id=ui-button--default&viewMode=story&globals=theme:light",
  });
  previewFrame.dataset.storyId = "ui-button--default";

  const context = {
    URL,
    document: {
      documentElement: rootEl,
      querySelector(sel) {
        if (sel === "#theme") return themeBtn;
        if (sel === ".item-preview-frame") return previewFrame;
        return null;
      },
      querySelectorAll() {
        return [];
      },
    },
    matchMedia: (query) => ({
      matches: prefersDark && query.includes("prefers-color-scheme: dark"),
      media: query,
    }),
    localStorage: storage,
    navigator: {},
    WeakMap,
    setTimeout,
    clearTimeout,
  };

  runPageScripts("doc.html", context);
  return { rootEl, themeBtn, previewFrame };
}

test("theme choice saved on toggle persists across index, doc, and 404 head scripts and doc preview", () => {
  const storage = makeStorage();

  // User starts on catalogue with OS light mode and toggles to dark
  const initial = runHeadScript("index.html", { prefersDark: false, storage });
  assert.equal(initial, "light");
  const catalogue = mountCatalogue({ prefersDark: false, storage, initialTheme: initial });
  assert.equal(catalogue.themeBtn.hidden, false);
  catalogue.themeBtn.click();
  assert.equal(catalogue.rootEl.dataset.theme, "dark");
  assert.equal(catalogue.rootEl.style.colorScheme, "dark");
  assert.equal(catalogue.themeBtn.textContent, "Light mode");
  assert.equal(storage.store.get("m7kni-theme"), "dark");

  // Navigating to a doc page applies dark before first paint and syncs Storybook iframe
  const docTheme = runHeadScript("doc.html", { prefersDark: false, storage });
  assert.equal(docTheme, "dark");
  const doc = mountDoc({ prefersDark: false, storage, initialTheme: docTheme });
  assert.equal(doc.rootEl.dataset.theme, "dark");
  assert.equal(doc.themeBtn.hidden, false);
  assert.equal(doc.themeBtn.textContent, "Light mode");
  assert.match(doc.previewFrame.getAttribute("src"), /globals=theme%3Adark/);

  // Navigating to 404 also applies dark before first paint
  assert.equal(runHeadScript("404.html", { prefersDark: false, storage }), "dark");

  // Toggling back to light on doc page overrides OS dark mode on reload across all pages
  doc.themeBtn.click();
  assert.equal(doc.rootEl.dataset.theme, "light");
  assert.equal(doc.rootEl.style.colorScheme, "light");
  assert.equal(doc.themeBtn.textContent, "Dark mode");
  assert.match(doc.previewFrame.getAttribute("src"), /globals=theme%3Alight/);

  for (const file of ["index.html", "doc.html", "404.html"]) {
    assert.equal(
      runHeadScript(file, { prefersDark: true, storage }),
      "light",
      `expected ${file} head script to restore saved light theme over OS dark preference`,
    );
  }
});

test("head scripts and page scripts fall back to OS preference when storage is empty or invalid", () => {
  const empty = makeStorage();
  for (const file of ["index.html", "doc.html", "404.html"]) {
    assert.equal(runHeadScript(file, { prefersDark: false, storage: empty }), "light");
    assert.equal(runHeadScript(file, { prefersDark: true, storage: empty }), "dark");
  }

  const invalid = makeStorage({ "m7kni-theme": "sepia" });

  for (const file of ["index.html", "doc.html", "404.html"]) {
    assert.equal(runHeadScript(file, { prefersDark: false, storage: invalid }), "light");
    assert.equal(runHeadScript(file, { prefersDark: true, storage: invalid }), "dark");
  }

  const doc = mountDoc({ prefersDark: true, storage: invalid });
  assert.equal(doc.rootEl.dataset.theme, "dark");
  assert.match(doc.previewFrame.getAttribute("src"), /globals=theme%3Adark/);
});

test("doc page initialises its theme and preview without a theme button", () => {
  const doc = mountDoc({ prefersDark: true, hasThemeButton: false });
  assert.equal(doc.rootEl.dataset.theme, "dark");
  assert.equal(doc.rootEl.style.colorScheme, "dark");
  assert.match(doc.previewFrame.getAttribute("src"), /globals=theme%3Adark/);
});

test("blocked storage falls back to OS preference and allows in-page toggle without throwing", () => {
  const blocked = makeBlockedStorage();

  for (const file of ["index.html", "doc.html", "404.html"]) {
    assert.equal(runHeadScript(file, { prefersDark: true, storage: blocked }), "dark");
    assert.equal(runHeadScript(file, { prefersDark: false, storage: blocked }), "light");
  }

  const catalogue = mountCatalogue({ prefersDark: false, storage: blocked, initialTheme: "light" });
  catalogue.themeBtn.click();
  assert.equal(catalogue.rootEl.dataset.theme, "dark");
  assert.equal(catalogue.themeBtn.textContent, "Light mode");

  const doc = mountDoc({ prefersDark: true, storage: blocked, initialTheme: "dark" });
  assert.match(doc.previewFrame.getAttribute("src"), /globals=theme%3Adark/);
  doc.themeBtn.click();
  assert.equal(doc.rootEl.dataset.theme, "light");
  assert.match(doc.previewFrame.getAttribute("src"), /globals=theme%3Alight/);
});
