import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { escapeHtml } from "./markdown.mjs";

export const GENERIC_DESCRIPTION_RE = /^m7kni design system .+ (component|block)\.$/i;

export function isCataloguedItem(item) {
  return item.type === "registry:block" || item.type === "registry:ui";
}

export function itemRoute(name) {
  return `/items/${encodeURIComponent(name)}/`;
}

export function assertRegistryDescriptions(items) {
  const invalid = [];
  for (const item of items) {
    const desc = typeof item.description === "string" ? item.description.trim() : "";
    if (!desc || GENERIC_DESCRIPTION_RE.test(desc)) {
      invalid.push(item.name);
    }
  }
  if (invalid.length > 0) {
    throw new Error(`Registry items missing bespoke descriptions: ${invalid.join(", ")}`);
  }
}

function normalizeImportPath(importPath) {
  return importPath.replace(/^\.\//, "");
}

export function loadStorybookIndex(storybookDir) {
  if (!storybookDir || !existsSync(storybookDir)) {
    return { available: false, byImportPath: new Map() };
  }
  const indexPath = join(storybookDir, "index.json");
  const iframePath = join(storybookDir, "iframe.html");
  const htmlPath = join(storybookDir, "index.html");
  if (
    !existsSync(indexPath) ||
    !existsSync(iframePath) ||
    !existsSync(htmlPath) ||
    !statSync(indexPath).isFile() ||
    !statSync(iframePath).isFile() ||
    !statSync(htmlPath).isFile()
  ) {
    return { available: false, byImportPath: new Map() };
  }

  const indexData = JSON.parse(readFileSync(indexPath, "utf8"));
  const entries = Object.values(indexData.entries ?? {});
  const byImportPath = new Map();
  for (const entry of entries) {
    if (entry.type !== "story" || typeof entry.importPath !== "string") continue;
    const key = normalizeImportPath(entry.importPath);
    const list = byImportPath.get(key) ?? [];
    list.push({
      id: entry.id,
      title: entry.title,
      name: entry.name,
      importPath: key,
    });
    byImportPath.set(key, list);
  }
  return { available: true, byImportPath };
}

export function storiesForRegistryItem(item, storybookIndex) {
  if (!storybookIndex.available || !isCataloguedItem(item)) {
    return { stories: [], primaryStory: null };
  }
  const dir = item.type === "registry:block" ? "blocks" : "ui";
  const expectedPath = `src/components/${dir}/${item.name}.stories.tsx`;
  const stories = storybookIndex.byImportPath.get(expectedPath) ?? [];
  const primaryStory = stories.find((story) => story.name === "Open") ?? stories[0] ?? null;
  return { stories, primaryStory };
}

export function resolveRegistryDependency(depUrl, itemByName) {
  let depName = depUrl;
  try {
    const url = new URL(depUrl, "https://design.m7kni.io");
    const base = url.pathname.split("/").filter(Boolean).at(-1) ?? depUrl;
    depName = base.replace(/\.json$/i, "");
  } catch {
    depName = depUrl.replace(/\.json$/i, "");
  }

  const targetItem = itemByName.get(depName);
  if (targetItem && isCataloguedItem(targetItem)) {
    return {
      name: depName,
      title: targetItem.title,
      href: itemRoute(depName),
      rawUrl: depUrl,
    };
  }
  return {
    name: depName,
    title: targetItem?.title ?? depName,
    href: `/r/${encodeURIComponent(depName)}.json`,
    rawUrl: depUrl,
  };
}

function renderCodeBlock(label, code) {
  return [
    '<div class="code-block">',
    '<div class="code-header">',
    `<span class="code-lang">${escapeHtml(label)}</span>`,
    '<button type="button" class="copy-button" hidden>Copy</button>',
    "</div>",
    `<pre><code>${escapeHtml(code)}</code></pre>`,
    "</div>",
  ].join("\n");
}

export function renderItemPageHtml({
  item,
  itemDetail,
  itemByName,
  stories,
  primaryStory,
  storybookAvailable,
}) {
  const kindLabel = item.type === "registry:block" ? "Block" : "Component";
  const kindNoun = item.type === "registry:block" ? "block" : "component";
  const installUrl = `https://design.m7kni.io/r/${item.name}.json`;
  const installCommand = `npx shadcn add ${installUrl}`;

  let previewBody;
  if (storybookAvailable && primaryStory) {
    const storyTabs =
      stories.length > 1
        ? [
            '<div class="item-story-tabs" role="navigation" aria-label="Stories">',
            ...stories.map((story) => {
              const current = story.id === primaryStory.id ? ' aria-current="true"' : "";
              return `<a class="item-story-tab" href="/storybook/?path=/story/${encodeURIComponent(story.id)}" data-story-select="${escapeHtml(story.id)}"${current}>${escapeHtml(story.name)}</a>`;
            }),
            "</div>",
          ].join("\n")
        : "";

    const frameClass =
      item.type === "registry:block"
        ? "item-preview-frame item-preview-frame--block"
        : "item-preview-frame";
    const iframeSrc = `/storybook/iframe.html?id=${encodeURIComponent(primaryStory.id)}&viewMode=story&globals=theme:light`;
    const storybookHref = `/storybook/?path=/story/${encodeURIComponent(primaryStory.id)}`;

    previewBody = [
      storyTabs,
      '<div class="item-preview">',
      `<iframe class="${frameClass}" title="${escapeHtml(item.title)} preview" src="${escapeHtml(iframeSrc)}" data-story-id="${escapeHtml(primaryStory.id)}" loading="lazy"></iframe>`,
      "</div>",
      `<p class="item-preview-note">Interactive preview rendered by Storybook. <a class="item-storybook-link" href="${escapeHtml(storybookHref)}">Open in Storybook</a>.</p>`,
    ]
      .filter(Boolean)
      .join("\n");
  } else {
    previewBody = [
      '<div class="item-preview-empty">',
      `<p>Rendered previews are included when Storybook is built before the site. Open <a href="/r/${encodeURIComponent(item.name)}.json">the raw registry JSON</a> or read <a href="/docs/adoption/">the installation guide</a>.</p>`,
      "</div>",
    ].join("\n");
  }

  const registryDeps = (itemDetail?.registryDependencies ?? item.registryDependencies ?? []).map(
    (depUrl) => resolveRegistryDependency(depUrl, itemByName),
  );
  const npmDeps = itemDetail?.dependencies ?? item.dependencies ?? [];

  const registryDepsHtml =
    registryDeps.length > 0
      ? [
          '<ul class="item-deps">',
          ...registryDeps.map(
            (dep) =>
              `<li><a href="${escapeHtml(dep.href)}">${escapeHtml(dep.title)}</a> <code>${escapeHtml(dep.rawUrl)}</code></li>`,
          ),
          "</ul>",
        ].join("\n")
      : "<p>None.</p>";

  const npmDepsHtml =
    npmDeps.length > 0
      ? [
          '<ul class="item-deps">',
          ...npmDeps.map((pkg) => `<li><code>${escapeHtml(pkg)}</code></li>`),
          "</ul>",
        ].join("\n")
      : "<p>None.</p>";

  const files = itemDetail?.files ?? [];
  const sourceHtml =
    files.length > 0
      ? files
          .map((file) => renderCodeBlock(file.target || file.path, file.content ?? ""))
          .join("\n")
      : "<p>No source files listed.</p>";

  return [
    `<p class="item-eyebrow">${kindLabel}</p>`,
    `<h1>${escapeHtml(item.title)}</h1>`,
    `<p class="item-lead">${escapeHtml(item.description)}</p>`,
    '<section aria-labelledby="preview">',
    '<h2 id="preview">Preview</h2>',
    previewBody,
    "</section>",
    '<section aria-labelledby="install">',
    '<h2 id="install">Install</h2>',
    `<p>Add this ${kindNoun} to a shadcn Base UI project with its full registry URL. Install <a href="/r/theme.json">the Orbit theme</a> first if you have not configured it yet, or read <a href="/docs/adoption/">the installation guide</a>.</p>`,
    renderCodeBlock("sh", installCommand),
    "</section>",
    '<section aria-labelledby="dependencies">',
    '<h2 id="dependencies">Dependencies</h2>',
    "<h3>Registry dependencies</h3>",
    registryDepsHtml,
    "<h3>npm packages</h3>",
    npmDepsHtml,
    "</section>",
    '<section aria-labelledby="source">',
    '<h2 id="source">Source</h2>',
    sourceHtml,
    "</section>",
  ].join("\n");
}
