// Assembles apps/site/dist from the repo's canonical files. Run via `just site-build`.
// llms.txt links are rewritten from repo layout to the hosted layout below.
import { createHash } from "node:crypto";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  assertRegistryDescriptions,
  isCataloguedItem,
  itemRoute,
  loadStorybookIndex,
  renderItemPageHtml,
  storiesForRegistryItem,
} from "./items.mjs";
import { escapeHtml, extractDocSummary, renderMarkdown } from "./markdown.mjs";
import { loadTokenReferenceData, renderTokenReferenceHtml } from "./tokens.mjs";

const defaultRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

const PATTERN_ORDER = [
  "app-shell.md",
  "list-page.md",
  "detail-page.md",
  "settings.md",
  "confirm-destructive.md",
  "states.md",
];

function sortedPatternFiles(root) {
  const files = readdirSync(join(root, "docs/patterns")).filter((f) => f.endsWith(".md"));
  return files.sort((a, b) => {
    const ia = PATTERN_ORDER.indexOf(a);
    const ib = PATTERN_ORDER.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b);
  });
}

export function resolveDocHref(rawHref, hostedMdPath, renderedRoutes) {
  if (!rawHref || rawHref.startsWith("#") || /^(?:mailto|tel|data):/i.test(rawHref)) {
    return rawHref;
  }

  if (/^https?:\/\//i.test(rawHref)) {
    const url = new URL(rawHref);
    if (url.origin === "https://design.m7kni.io") {
      const key = url.pathname.replace(/^\/+/, "");
      const htmlRoute = renderedRoutes.get(key);
      if (htmlRoute) {
        return `${htmlRoute}${url.search}${url.hash}`;
      }
      return `/${key}${url.search}${url.hash}`;
    }
    return rawHref;
  }

  const resolved = new URL(rawHref, `https://design.m7kni.io/${hostedMdPath}`);
  const key = decodeURIComponent(resolved.pathname).replace(/^\/+/, "");
  const htmlRoute = renderedRoutes.get(key);
  if (htmlRoute) {
    return `${htmlRoute}${resolved.search}${resolved.hash}`;
  }
  return `/${key}${resolved.search}${resolved.hash}`;
}

function walkFiles(dir, prefix = "") {
  const entries = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      entries.push(...walkFiles(join(dir, entry.name), rel));
    } else {
      entries.push(rel);
    }
  }
  return entries;
}

function collectElementIds(html) {
  const ids = new Set();
  for (const match of html.matchAll(/\bid="([^"]+)"/g)) {
    ids.add(match[1]);
  }
  return ids;
}

export function verifyDistLinks(dist) {
  const allFiles = walkFiles(dist);
  const htmlFiles = allFiles.filter((f) => f.endsWith(".html") && !f.startsWith("storybook/"));
  const htmlCache = new Map();
  const idCache = new Map();
  const broken = [];

  const readTargetHtml = (relFile) => {
    if (!htmlCache.has(relFile)) {
      const content = readFileSync(join(dist, relFile), "utf8");
      htmlCache.set(relFile, content);
      idCache.set(relFile, collectElementIds(content));
    }
    return idCache.get(relFile);
  };

  for (const relFile of htmlFiles) {
    const html = readFileSync(join(dist, relFile), "utf8");
    htmlCache.set(relFile, html);
    idCache.set(relFile, collectElementIds(html));
    const servedPath = relFile.endsWith("/index.html")
      ? `/${relFile.slice(0, -"index.html".length)}`
      : relFile === "index.html"
        ? "/"
        : `/${relFile}`;

    for (const match of html.matchAll(/\b(?:href|src)="([^"]*)"/g)) {
      const target = match[1];
      if (!target || /^(?:https?:|mailto:|tel:|data:|javascript:)/i.test(target)) {
        continue;
      }

      const url = new URL(target, `https://design.m7kni.io${servedPath}`);
      if (url.origin !== "https://design.m7kni.io") continue;

      const relTarget = decodeURIComponent(url.pathname).replace(/^\/+/, "");
      let resolvedFile = null;
      if (relTarget === "") {
        if (existsSync(join(dist, "index.html"))) resolvedFile = "index.html";
      } else {
        const direct = join(dist, relTarget);
        const dirIndex = join(dist, relTarget, "index.html");
        if (existsSync(direct) && statSync(direct).isFile()) {
          resolvedFile = relTarget;
        } else if (existsSync(dirIndex) && statSync(dirIndex).isFile()) {
          resolvedFile = `${relTarget.replace(/\/+$/, "")}/index.html`;
        }
      }

      if (!resolvedFile) {
        broken.push(`${relFile}: broken target "${target}" (missing ${url.pathname})`);
        continue;
      }

      if (url.hash && resolvedFile.endsWith(".html")) {
        const fragment = decodeURIComponent(url.hash.slice(1));
        const targetIds = readTargetHtml(resolvedFile);
        if (!targetIds.has(fragment)) {
          broken.push(`${relFile}: missing anchor "#${fragment}" in ${resolvedFile}`);
        }
      }
    }
  }

  const llms = readFileSync(join(dist, "llms.txt"), "utf8");
  for (const match of llms.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
    const link = match[1];
    if (/^https?:\/\//i.test(link)) continue;
    const targetPath = join(dist, link.replace(/^\/+/, ""));
    if (!existsSync(targetPath) || !statSync(targetPath).isFile()) {
      broken.push(`llms.txt: missing target "${link}"`);
    }
  }

  if (broken.length > 0) {
    throw new Error(`Broken internal links in site dist:\n${broken.join("\n")}`);
  }
}

function inlineHashes(files, tag) {
  const pattern = new RegExp(`<${tag}\\b(?![^>]*\\ssrc=)[^>]*>([\\s\\S]*?)</${tag}>`, "g");
  const hashes = new Set();
  for (const file of files) {
    // Browsers hash the text after newline normalisation.
    const html = readFileSync(file, "utf8").replace(/\r\n?/g, "\n");
    for (const [, body] of html.matchAll(pattern)) {
      hashes.add(`'sha256-${createHash("sha256").update(body).digest("base64")}'`);
    }
  }
  return [...hashes].join(" ");
}

// Writes Cloudflare's `_headers` file. Inline scripts are allowed by the hash of
// their built text, so editing one needs no change here. The
// cloudflareinsights.com script is Cloudflare Web Analytics, which the edge adds.
function writeHeaders(dist, root) {
  const templates = ["index.html", "doc.html", "404.html"].map((f) => join(root, "apps/site", f));
  const policy = (scriptHashes, styleSources) =>
    [
      "default-src 'self'",
      `script-src 'self' https://static.cloudflareinsights.com ${scriptHashes}`,
      `style-src 'self' ${styleSources}`,
      "img-src 'self' data:",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self'",
    ].join("; ");

  const lines = [
    "/*",
    `  Content-Security-Policy: ${policy(inlineHashes(templates, "script"), inlineHashes(templates, "style"))}; style-src-attr 'unsafe-inline'`,
    "  Strict-Transport-Security: max-age=15552000; includeSubDomains; preload",
    "  X-Content-Type-Options: nosniff",
    "  X-Frame-Options: SAMEORIGIN",
    "  Referrer-Policy: strict-origin-when-cross-origin",
    "  Permissions-Policy: camera=(), geolocation=(), microphone=(), payment=(), usb=()",
  ];

  const storybook = join(dist, "storybook");
  if (existsSync(storybook)) {
    const pages = readdirSync(storybook)
      .filter((f) => f.endsWith(".html"))
      .map((f) => join(storybook, f));
    // Storybook adds <style> elements at run time, so its styles cannot be listed
    // by hash. Detach first: Cloudflare would otherwise send both policies.
    lines.push(
      "",
      "/storybook/*",
      "  ! Content-Security-Policy",
      `  Content-Security-Policy: ${policy(inlineHashes(pages, "script"), "'unsafe-inline'")}`,
    );
  }

  // Cloudflare ignores longer lines.
  const long = lines.find((line) => line.length > 2000);
  if (long) throw new Error(`_headers line is over 2000 characters: ${long.slice(0, 80)}`);
  writeFileSync(join(dist, "_headers"), `${lines.join("\n")}\n`);
}

export function buildSite(
  root = defaultRoot,
  {
    dist = join(root, "apps", "site", "dist"),
    storybookDir = join(root, "packages", "ui", "storybook-static"),
    requirePreviews = false,
  } = {},
) {
  rmSync(dist, { recursive: true, force: true });
  mkdirSync(join(dist, "r"), { recursive: true });

  // Registry: every installable item plus the index.
  for (const f of readdirSync(join(root, "packages/ui/public/r"))) {
    cpSync(join(root, "packages/ui/public/r", f), join(dist, "r", f));
  }
  cpSync(join(root, "packages/ui/registry.json"), join(dist, "r", "registry.json"));

  // Agent docs, tokens, theme, fonts.
  const copies = [
    ["FOUNDATIONS.md", "FOUNDATIONS.md"],
    ["DESIGN.md", "DESIGN.md"],
    [".claude/skills/design-system/SKILL.md", "SKILL.md"],
    ["docs/voice.md", "docs/voice.md"],
    ["docs/adoption.md", "docs/adoption.md"],
    ["packages/tokens/dist/tokens.css", "tokens.css"],
    ["packages/ui/registry-src/theme.css", "theme.css"],
    ["packages/ui/src/fonts.css", "fonts.css"],
    ["packages/ui/src/fonts", "fonts"],
  ];

  const patternFiles = sortedPatternFiles(root);
  for (const f of patternFiles) {
    copies.push([`docs/patterns/${f}`, `docs/patterns/${f}`]);
  }
  for (const f of readdirSync(join(root, "apps/site/fonts"))) {
    copies.push([`apps/site/fonts/${f}`, `fonts/${f}`]);
  }
  // Brand marks: canonical SVGs + construction spec, served under /brand/.
  copies.push(["brand/construction.md", "brand/construction.md"]);
  for (const dir of readdirSync(join(root, "brand"), { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    for (const f of readdirSync(join(root, "brand", dir.name))) {
      copies.push([`brand/${dir.name}/${f}`, `brand/${dir.name}/${f}`]);
    }
  }
  for (const [src, dest] of copies) {
    mkdirSync(join(dist, dirname(dest)), { recursive: true });
    cpSync(join(root, src), join(dist, dest), { recursive: true });
  }

  // llms.txt: rewrite repo paths to hosted paths.
  const rewrites = [
    [".claude/skills/design-system/SKILL.md", "SKILL.md"],
    ["packages/tokens/dist/tokens.css", "tokens.css"],
    ["packages/ui/src/theme.css", "theme.css"],
    ["packages/ui/src/fonts.css", "fonts.css"],
    ["packages/ui/registry.json", "r/registry.json"],
  ];
  let llms = readFileSync(join(root, "llms.txt"), "utf8");
  for (const [from, to] of rewrites) llms = llms.replaceAll(from, to);
  writeFileSync(join(dist, "llms.txt"), llms);

  // Documentation pages rendered from canonical Markdown.
  const guideDocs = [
    { src: "FOUNDATIONS.md", hostedMd: "FOUNDATIONS.md", navTitle: "Foundations" },
    { src: "docs/adoption.md", hostedMd: "docs/adoption.md", navTitle: "Installation" },
    { src: "docs/voice.md", hostedMd: "docs/voice.md", navTitle: "Voice" },
    { src: "brand/construction.md", hostedMd: "brand/construction.md", navTitle: "Signal" },
    { src: "DESIGN.md", hostedMd: "DESIGN.md", navTitle: "Design summary" },
    { src: ".claude/skills/design-system/SKILL.md", hostedMd: "SKILL.md", navTitle: "Agent skill" },
  ];

  const patternDocs = patternFiles.map((file) => {
    const src = `docs/patterns/${file}`;
    const raw = readFileSync(join(root, src), "utf8");
    const summary = extractDocSummary(raw);
    return {
      src,
      hostedMd: `docs/patterns/${file}`,
      navTitle: summary.title || file.replace(/\.md$/, ""),
      description: summary.description,
    };
  });

  const allDocs = [
    ...guideDocs.map((d) => ({ ...d, group: "Guides" })),
    ...patternDocs.map((d) => ({ ...d, group: "Patterns" })),
  ].map((doc) => ({
    ...doc,
    route: `/${doc.hostedMd.replace(/\.md$/, "")}/`,
    rawHref: `/${doc.hostedMd}`,
  }));

  const renderedRoutes = new Map(allDocs.map((doc) => [doc.hostedMd, doc.route]));
  const docTemplate = readFileSync(join(root, "apps/site/doc.html"), "utf8");

  const renderNavGroup = (heading, items, currentRoute) => {
    const lis = items
      .map((item) => {
        const current = item.route === currentRoute ? ' aria-current="page"' : "";
        return `<li><a href="${item.route}"${current}>${escapeHtml(item.navTitle)}</a></li>`;
      })
      .join("\n");
    return [
      `<div class="doc-nav-group">`,
      `<h2 class="doc-nav-heading">${escapeHtml(heading)}</h2>`,
      `<ul>\n${lis}\n</ul>`,
      `</div>`,
    ].join("\n");
  };

  const sidebarGuideItems = [];
  for (const doc of allDocs.filter((d) => d.group === "Guides")) {
    sidebarGuideItems.push(doc);
    if (doc.route === "/FOUNDATIONS/") {
      sidebarGuideItems.push({ navTitle: "Tokens", route: "/tokens/" });
    }
  }
  const sidebarPatternItems = allDocs.filter((d) => d.group === "Patterns");

  const renderShellPage = ({
    title,
    currentRoute,
    metaLinksHtml,
    articleClass = "doc-prose",
    contentHtml,
    sidebarNav,
  }) => {
    const topNavLinks = [
      { label: "Tokens", href: "/tokens/" },
      { label: "Installation", href: "/docs/adoption/" },
      { label: "Brand", href: "/brand/construction/" },
    ]
      .map((link) => {
        const current = link.href === currentRoute ? ' aria-current="page"' : "";
        return `<a href="${link.href}"${current}>${link.label}</a>`;
      })
      .join("\n      ");

    const resolvedSidebarNav =
      sidebarNav ??
      [
        renderNavGroup("Guides", sidebarGuideItems, currentRoute),
        renderNavGroup("Patterns", sidebarPatternItems, currentRoute),
      ].join("\n");

    return docTemplate
      .replace("<!-- TITLE -->", escapeHtml(title))
      .replace("<!-- TOP_NAV_LINKS -->", topNavLinks)
      .replace("<!-- SIDEBAR_NAV -->", resolvedSidebarNav)
      .replace("<!-- META_LINKS -->", metaLinksHtml)
      .replace("<!-- ARTICLE_CLASS -->", escapeHtml(articleClass))
      .replace("<!-- CONTENT -->", contentHtml);
  };

  for (const doc of allDocs) {
    const markdown = readFileSync(join(root, doc.src), "utf8");
    const { title, html } = renderMarkdown(markdown, {
      resolveHref: (href) => resolveDocHref(href, doc.hostedMd, renderedRoutes),
      titleFallback: doc.navTitle,
    });

    const page = renderShellPage({
      title,
      currentRoute: doc.route,
      metaLinksHtml: `<a class="raw-link" href="${doc.rawHref}">View raw Markdown</a>`,
      contentHtml: html,
    });

    const outDir = join(dist, doc.route.replace(/^\/+|\/+$/g, ""));
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, "index.html"), page);
  }

  // Visual semantic token reference generated directly from canonical token sources.
  const tokenData = loadTokenReferenceData(root);
  const tokensPage = renderShellPage({
    title: "Token reference",
    currentRoute: "/tokens/",
    metaLinksHtml: [
      '<a class="raw-link" href="/tokens.css">View raw tokens.css</a>',
      '<a class="raw-link" href="/theme.css">View raw theme.css</a>',
    ].join("\n      "),
    articleClass: "doc-prose token-reference",
    contentHtml: renderTokenReferenceHtml(tokenData),
  });
  mkdirSync(join(dist, "tokens"), { recursive: true });
  writeFileSync(join(dist, "tokens", "index.html"), tokensPage);

  // Keep the catalogue usable without JavaScript and in sync with patterns + the registry.
  const patternLinks = patternDocs.map((doc) => {
    const route = renderedRoutes.get(doc.hostedMd);
    return `<li data-group="Patterns"><a href="${route}">${escapeHtml(doc.navTitle)}</a>${escapeHtml(doc.description)}</li>`;
  });

  const registry = JSON.parse(readFileSync(join(dist, "r/registry.json"), "utf8"));
  assertRegistryDescriptions(registry.items);

  const storybookIndex = loadStorybookIndex(storybookDir);
  if (requirePreviews && !storybookIndex.available) {
    throw new Error(
      `Storybook build not found at ${storybookDir}; run \`just storybook\` before \`just site-build\`.`,
    );
  }
  if (storybookIndex.available) {
    cpSync(storybookDir, join(dist, "storybook"), { recursive: true });
  }

  const itemByName = new Map(registry.items.map((item) => [item.name, item]));
  const cataloguedItems = registry.items.filter(isCataloguedItem);
  const blockNavItems = cataloguedItems
    .filter((item) => item.type === "registry:block")
    .map((item) => ({ navTitle: item.title, route: itemRoute(item.name) }));
  const componentNavItems = cataloguedItems
    .filter((item) => item.type === "registry:ui")
    .map((item) => ({ navTitle: item.title, route: itemRoute(item.name) }));
  const referenceNavItems = [
    { navTitle: "Catalogue", route: "/#catalogue" },
    { navTitle: "Token reference", route: "/tokens/" },
    { navTitle: "Installation", route: "/docs/adoption/" },
  ];

  for (const item of cataloguedItems) {
    const route = itemRoute(item.name);
    const itemDetail = JSON.parse(readFileSync(join(dist, "r", `${item.name}.json`), "utf8"));
    const { stories, primaryStory } = storiesForRegistryItem(item, storybookIndex);
    if (requirePreviews && !primaryStory) {
      throw new Error(`Missing Storybook story for registry item "${item.name}".`);
    }

    const metaLinks = [
      `<a class="raw-link" href="/r/${encodeURIComponent(item.name)}.json">View raw JSON</a>`,
    ];
    if (storybookIndex.available && primaryStory) {
      metaLinks.push(
        `<a class="raw-link item-storybook-link" href="/storybook/?path=/story/${encodeURIComponent(primaryStory.id)}">Open in Storybook</a>`,
      );
    }

    const sidebarNav = [
      renderNavGroup("Blocks", blockNavItems, route),
      renderNavGroup("Components", componentNavItems, route),
      renderNavGroup("Reference", referenceNavItems, route),
    ].join("\n");

    const page = renderShellPage({
      title: item.title,
      currentRoute: route,
      metaLinksHtml: metaLinks.join("\n      "),
      articleClass: "doc-prose item-detail",
      sidebarNav,
      contentHtml: renderItemPageHtml({
        item,
        itemDetail,
        itemByName,
        stories,
        primaryStory,
        storybookAvailable: storybookIndex.available,
      }),
    });

    const outDir = join(dist, "items", item.name);
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, "index.html"), page);
  }

  const registryLinks = registry.items.map(({ name, type, title, description }) => {
    const group =
      type === "registry:block" ? "Blocks" : type === "registry:ui" ? "Components" : "Assets";
    const href =
      type === "registry:block" || type === "registry:ui"
        ? itemRoute(name)
        : `/r/${encodeURIComponent(name)}.json`;
    return `<li data-group="${group}"><a href="${href}">${escapeHtml(title)}</a> ${escapeHtml(description)}</li>`;
  });

  const template = readFileSync(join(root, "apps/site/index.html"), "utf8");
  writeFileSync(
    join(dist, "index.html"),
    template
      .replace("<!-- Pattern items -->", patternLinks.join("\n"))
      .replace("<!-- Registry items -->", registryLinks.join("\n")),
  );

  for (const file of ["catalogue.css", "catalogue.js", "doc.css", "doc.js", "theme.js"]) {
    cpSync(join(root, "apps/site", file), join(dist, file));
  }
  cpSync(join(root, "apps/site/404.html"), join(dist, "404.html"));
  // robots.txt carries the estate's AI crawler policy. This site is a public
  // registry and agent docs surface, so the posture is the same permissive one
  // every other m7kni site ships: allow, plus a per-group Content-Signal.
  cpSync(join(root, "apps/site/robots.txt"), join(dist, "robots.txt"));

  writeHeaders(dist, root);
  verifyDistLinks(dist);

  const count = readdirSync(dist, { recursive: true }).length;
  console.log(`site: ${count} entries in dist/`);
  return { dist, count, docs: allDocs, items: cataloguedItems };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const requirePreviews =
    process.argv.includes("--require-previews") || process.env.SITE_REQUIRE_PREVIEWS === "1";
  buildSite(defaultRoot, { requirePreviews });
}
