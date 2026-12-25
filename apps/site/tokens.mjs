import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { escapeHtml } from "./markdown.mjs";

const COLOR_GROUP_ORDER = ["bg", "fg", "border", "status", "diff", "accent"];

const COLOR_GROUP_META = {
  bg: { id: "surfaces", title: "Surfaces" },
  fg: { id: "foregrounds", title: "Foregrounds" },
  border: { id: "borders", title: "Borders" },
  status: { id: "status", title: "Status" },
  diff: { id: "diff", title: "Diff" },
  accent: { id: "accent", title: "Accent" },
};

const ROLE_PAIRS = [
  {
    name: "Workspace text",
    sample: "Default text",
    fg: "--color-fg-default",
    bg: "--color-bg-canvas",
  },
  {
    name: "Soft text",
    sample: "Secondary text",
    fg: "--color-fg-soft",
    bg: "--color-bg-canvas",
  },
  {
    name: "Muted text",
    sample: "Caption or placeholder",
    fg: "--color-fg-muted",
    bg: "--color-bg-canvas",
  },
  {
    name: "Surface card",
    sample: "Panel content",
    fg: "--color-fg-default",
    bg: "--color-bg-surface",
  },
  {
    name: "Selected row",
    sample: "Selected item",
    fg: "--color-fg-default",
    bg: "--color-bg-selected",
  },
  {
    name: "Primary action",
    sample: "Save changes",
    fg: "--color-fg-on-action",
    bg: "--color-bg-action",
    border: "--color-border-action",
  },
  {
    name: "Destructive action",
    sample: "Remove device",
    fg: "--color-fg-on-action-destructive",
    bg: "--color-bg-action-destructive",
    border: "--color-border-action-destructive",
  },
  {
    name: "Accent",
    sample: "Active badge",
    fg: "--color-fg-on-accent",
    bg: "--color-bg-accent",
  },
  {
    name: "Inverse",
    sample: "Inverse surface",
    fg: "--color-fg-on-inverse",
    bg: "--color-bg-inverse",
  },
  {
    name: "Navigation",
    sample: "Section item",
    fg: "--color-fg-on-nav",
    bg: "--color-bg-nav",
  },
  {
    name: "Navigation link",
    sample: "Nav action",
    fg: "--color-fg-on-nav-link",
    bg: "--color-bg-nav",
  },
  {
    name: "Navigation muted",
    sample: "Nav group",
    fg: "--color-fg-on-nav-muted",
    bg: "--color-bg-nav",
  },
  {
    name: "Selected navigation",
    sample: "Current section",
    fg: "--color-fg-on-nav-selected",
    bg: "--color-bg-nav-selected",
  },
  {
    name: "Diff added",
    sample: "Added line",
    fg: "--color-fg-default",
    bg: "--color-diff-added",
  },
  {
    name: "Diff removed",
    sample: "Removed line",
    fg: "--color-fg-default",
    bg: "--color-diff-removed",
  },
];

const SCALE_GROUPS = [
  { key: "space", title: "Spacing" },
  { key: "radius", title: "Radii" },
  { key: "row", title: "Row heights" },
  { key: "font", title: "Typography" },
  { key: "duration", title: "Duration" },
  { key: "tracking", title: "Tracking" },
  { key: "ease", title: "Easing" },
];

function toKebabSegment(segment) {
  return segment
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .replaceAll("_", "-")
    .toLowerCase();
}

export function tokenPathToCssVar(pathParts) {
  return `--${pathParts.map(toKebabSegment).join("-")}`;
}

function flattenTokens(node, prefix = [], inheritedType = undefined) {
  if (!node || typeof node !== "object" || Array.isArray(node)) {
    return [];
  }

  const currentType = node.$type ?? node.type ?? inheritedType;
  if ("$value" in node || "value" in node) {
    return [
      {
        path: prefix,
        dotPath: prefix.join("."),
        cssVar: tokenPathToCssVar(prefix),
        type: currentType,
        rawValue: node.$value ?? node.value,
        description: node.$description ?? "",
      },
    ];
  }

  const entries = [];
  for (const [key, child] of Object.entries(node)) {
    if (key.startsWith("$")) continue;
    entries.push(...flattenTokens(child, [...prefix, key], currentType));
  }
  return entries;
}

function formatLeafValue(value, type) {
  if (Array.isArray(value)) {
    if (type === "cubicBezier") {
      return `cubic-bezier(${value.join(", ")})`;
    }
    if (type === "fontFamily") {
      return value.map((item) => (/\s/.test(item) ? `'${item}'` : item)).join(", ");
    }
    return value.join(", ");
  }
  if (typeof value === "string" && /^#[0-9a-fA-F]{3,8}$/.test(value.trim())) {
    return value.trim().toLowerCase();
  }
  return String(value);
}

function resolveTokenValue(rawValue, type, lookupMap, seen = new Set()) {
  if (typeof rawValue !== "string") {
    return formatLeafValue(rawValue, type);
  }

  const trimmed = rawValue.trim();
  const exactRef = trimmed.match(/^\{([^}]+)\}$/);
  if (exactRef) {
    const refPath = exactRef[1];
    if (seen.has(refPath)) {
      throw new Error(`Circular token reference: ${refPath}`);
    }
    const target = lookupMap.get(refPath);
    if (!target) {
      throw new Error(`Unresolved token reference: ${refPath}`);
    }
    const nextSeen = new Set(seen);
    nextSeen.add(refPath);
    return resolveTokenValue(target.rawValue, target.type ?? type, lookupMap, nextSeen);
  }

  if (trimmed.includes("{")) {
    return trimmed.replace(/\{([^}]+)\}/g, (_, refPath) => {
      if (seen.has(refPath)) {
        throw new Error(`Circular token reference: ${refPath}`);
      }
      const target = lookupMap.get(refPath);
      if (!target) {
        throw new Error(`Unresolved token reference: ${refPath}`);
      }
      const nextSeen = new Set(seen);
      nextSeen.add(refPath);
      return resolveTokenValue(target.rawValue, target.type ?? type, lookupMap, nextSeen);
    });
  }

  return formatLeafValue(trimmed, type);
}

function readJsonTokens(filePath) {
  return flattenTokens(JSON.parse(readFileSync(filePath, "utf8")));
}

export function loadTokenReferenceData(root) {
  const primitiveDir = join(root, "packages", "tokens", "src", "primitive");
  const primitiveEntries = existsSync(primitiveDir)
    ? readdirSync(primitiveDir)
        .filter((f) => f.endsWith(".tokens.json"))
        .sort()
        .flatMap((f) => readJsonTokens(join(primitiveDir, f)))
    : [];

  const lightPath = join(root, "packages", "tokens", "src", "semantic", "light.tokens.json");
  const darkPath = join(root, "packages", "tokens", "src", "semantic", "dark.tokens.json");
  const lightEntries = readJsonTokens(lightPath);
  const darkEntries = readJsonTokens(darkPath);

  const lightLookup = new Map([...primitiveEntries, ...lightEntries].map((t) => [t.dotPath, t]));
  const darkLookup = new Map([...primitiveEntries, ...darkEntries].map((t) => [t.dotPath, t]));

  const lightMap = new Map(lightEntries.map((t) => [t.dotPath, t]));
  const darkMap = new Map(darkEntries.map((t) => [t.dotPath, t]));

  const orderedPaths = [...lightEntries.map((t) => t.dotPath)];
  for (const entry of darkEntries) {
    if (!lightMap.has(entry.dotPath)) {
      orderedPaths.push(entry.dotPath);
    }
  }

  const colorTokens = orderedPaths.map((dotPath) => {
    const lightEntry = lightMap.get(dotPath);
    const darkEntry = darkMap.get(dotPath);
    const base = lightEntry ?? darkEntry;
    const group = base.path[0] === "color" ? (base.path[1] ?? "other") : base.path[0];
    return {
      dotPath,
      path: base.path,
      cssVar: base.cssVar,
      group,
      name: base.path.slice(2).join(".") || base.path[base.path.length - 1],
      light: lightEntry
        ? resolveTokenValue(lightEntry.rawValue, lightEntry.type, lightLookup)
        : null,
      dark: darkEntry ? resolveTokenValue(darkEntry.rawValue, darkEntry.type, darkLookup) : null,
      description: lightEntry?.description || darkEntry?.description || "",
    };
  });

  const byCssVar = new Map(colorTokens.map((t) => [t.cssVar, t]));
  const byDotPath = new Map(colorTokens.map((t) => [t.dotPath, t]));

  const statusPairs = [];
  for (const token of colorTokens) {
    if (token.group !== "status" || token.name.endsWith("Bg")) continue;
    const bgToken = byDotPath.get(`color.status.${token.name}Bg`);
    if (!bgToken) continue;
    statusPairs.push({
      name: token.name,
      fg: token,
      bg: bgToken,
    });
  }

  const rolePairs = ROLE_PAIRS.flatMap((pair) => {
    const fg = byCssVar.get(pair.fg);
    const bg = byCssVar.get(pair.bg);
    if (!fg || !bg) return [];
    const border = pair.border ? byCssVar.get(pair.border) : null;
    return [{ ...pair, fg, bg, border }];
  });

  const scalePath = join(root, "packages", "tokens", "src", "scale.tokens.json");
  const scaleEntries = existsSync(scalePath) ? readJsonTokens(scalePath) : [];
  const scaleLookup = new Map(scaleEntries.map((t) => [t.dotPath, t]));
  const scaleTokens = scaleEntries.map((entry) => ({
    dotPath: entry.dotPath,
    cssVar: entry.cssVar,
    group: entry.path[0],
    value: resolveTokenValue(entry.rawValue, entry.type, scaleLookup),
    description: entry.description,
  }));

  return {
    colorTokens,
    statusPairs,
    rolePairs,
    scaleTokens,
    canvas: byCssVar.get("--color-bg-canvas") ?? { light: "#ffffff", dark: "#07191c" },
    border: byCssVar.get("--color-border-strong") ?? { light: "#667f79", dark: "#7b9993" },
  };
}

function renderCopyButton(cssVar) {
  const escaped = escapeHtml(cssVar);
  return `<button type="button" class="copy-button token-copy" data-copy="${escaped}" aria-label="Copy ${escaped}" hidden>Copy</button>`;
}

function renderVarWithCopy(cssVar) {
  return `<span class="token-var-pair"><code>${escapeHtml(cssVar)}</code>${renderCopyButton(cssVar)}</span>`;
}

function renderSwatchCell(value) {
  if (!value) {
    return "<span>—</span>";
  }
  const safe = escapeHtml(value);
  return `<span class="token-swatch-cell"><span class="token-swatch" style="background-color: ${safe}"></span><code>${safe}</code></span>`;
}

function renderPairSample(themeName, sampleText, fgValue, bgValue, borderValue, canvas, border) {
  const frameBg = escapeHtml(canvas[themeName] ?? (themeName === "dark" ? "#07191c" : "#ffffff"));
  const frameBorder = escapeHtml(
    border[themeName] ?? (themeName === "dark" ? "#7b9993" : "#667f79"),
  );
  const fg = escapeHtml(fgValue ?? "");
  const bg = escapeHtml(bgValue ?? "");
  const borderStyle = borderValue ? `; border-color: ${escapeHtml(borderValue)}` : "";
  return [
    `<span class="token-pair-preview" data-preview-theme="${themeName}" style="background-color: ${frameBg}; border-color: ${frameBorder}">`,
    `<span class="token-pair-chip" style="color: ${fg}; background-color: ${bg}${borderStyle}">${escapeHtml(sampleText)}</span>`,
    `</span>`,
  ].join("");
}

function renderPairTable(id, heading, intro, pairs, canvas, border, labelHeading) {
  const rows = pairs
    .map((pair) => {
      const lightSample = renderPairSample(
        "light",
        pair.sample ?? pair.name,
        pair.fg.light,
        pair.bg.light,
        pair.border?.light,
        canvas,
        border,
      );
      const darkSample = renderPairSample(
        "dark",
        pair.sample ?? pair.name,
        pair.fg.dark,
        pair.bg.dark,
        pair.border?.dark,
        canvas,
        border,
      );
      const borderCell = pair.border
        ? `<div class="token-note">${renderVarWithCopy(pair.border.cssVar)}</div>`
        : "";
      return [
        "<tr>",
        `<td><strong>${escapeHtml(pair.name)}</strong></td>`,
        `<td>${lightSample}</td>`,
        `<td>${darkSample}</td>`,
        `<td>${renderVarWithCopy(pair.fg.cssVar)}</td>`,
        `<td>${renderVarWithCopy(pair.bg.cssVar)}${borderCell}</td>`,
        "</tr>",
      ].join("");
    })
    .join("\n");

  return [
    `<h2 id="${escapeHtml(id)}">${escapeHtml(heading)}</h2>`,
    `<p>${escapeHtml(intro)}</p>`,
    `<div class="table-wrap" tabindex="0" role="region" aria-label="${escapeHtml(heading)}">`,
    `<table>`,
    `<thead><tr><th>${escapeHtml(labelHeading)}</th><th>Light</th><th>Dark</th><th>Foreground</th><th>Background</th></tr></thead>`,
    `<tbody>\n${rows}\n</tbody>`,
    `</table>`,
    `</div>`,
  ].join("\n");
}

function renderColorGroupTable(id, title, tokens) {
  const rows = tokens
    .map((token) => {
      const note = token.description
        ? `<p class="token-note">${escapeHtml(token.description)}</p>`
        : "";
      return [
        "<tr>",
        `<td><code>${escapeHtml(token.cssVar)}</code>${note}</td>`,
        `<td>${renderSwatchCell(token.light)}</td>`,
        `<td>${renderSwatchCell(token.dark)}</td>`,
        `<td>${renderCopyButton(token.cssVar)}</td>`,
        "</tr>",
      ].join("");
    })
    .join("\n");

  return [
    `<h2 id="${escapeHtml(id)}">${escapeHtml(title)}</h2>`,
    `<div class="table-wrap" tabindex="0" role="region" aria-label="${escapeHtml(title)}">`,
    `<table>`,
    `<thead><tr><th>Token</th><th>Light</th><th>Dark</th><th>Copy</th></tr></thead>`,
    `<tbody>\n${rows}\n</tbody>`,
    `</table>`,
    `</div>`,
  ].join("\n");
}

function renderScalesSection(scaleTokens) {
  if (scaleTokens.length === 0) return "";
  const grouped = new Map();
  for (const token of scaleTokens) {
    if (!grouped.has(token.group)) grouped.set(token.group, []);
    grouped.get(token.group).push(token);
  }

  const parts = ['<h2 id="scales">Scales</h2>'];
  for (const { key, title } of SCALE_GROUPS) {
    const tokens = grouped.get(key);
    if (!tokens || tokens.length === 0) continue;
    const rows = tokens
      .map(
        (t) =>
          `<tr><td><code>${escapeHtml(t.cssVar)}</code></td><td><code>${escapeHtml(t.value)}</code></td><td>${renderCopyButton(t.cssVar)}</td></tr>`,
      )
      .join("\n");
    parts.push(
      `<h3>${escapeHtml(title)}</h3>`,
      `<div class="table-wrap" tabindex="0" role="region" aria-label="${escapeHtml(title)}">`,
      `<table>`,
      `<thead><tr><th>Token</th><th>Value</th><th>Copy</th></tr></thead>`,
      `<tbody>\n${rows}\n</tbody>`,
      `</table>`,
      `</div>`,
    );
  }
  return parts.join("\n");
}

export function renderTokenReferenceHtml(data) {
  const tokensByGroup = new Map();
  for (const token of data.colorTokens) {
    if (!tokensByGroup.has(token.group)) tokensByGroup.set(token.group, []);
    tokensByGroup.get(token.group).push(token);
  }

  const orderedGroups = [
    ...COLOR_GROUP_ORDER.filter((g) => tokensByGroup.has(g)),
    ...[...tokensByGroup.keys()].filter((g) => !COLOR_GROUP_ORDER.includes(g)),
  ];

  const jumpLinks = [];
  if (data.statusPairs.length > 0) jumpLinks.push({ id: "status-pairs", label: "Status pairs" });
  if (data.rolePairs.length > 0) jumpLinks.push({ id: "role-pairs", label: "Role pairs" });
  for (const group of orderedGroups) {
    const meta = COLOR_GROUP_META[group] ?? {
      id: `group-${toKebabSegment(group)}`,
      title: group.charAt(0).toUpperCase() + group.slice(1),
    };
    jumpLinks.push({ id: meta.id, label: meta.title });
  }
  if (data.scaleTokens.length > 0) jumpLinks.push({ id: "scales", label: "Scales" });

  const jumpNav = [
    `<nav class="token-jump" aria-label="Token groups">`,
    jumpLinks
      .map(
        (l) => `<a class="token-jump-link" href="#${escapeHtml(l.id)}">${escapeHtml(l.label)}</a>`,
      )
      .join("\n"),
    `</nav>`,
  ].join("\n");

  const sections = [
    `<h1 id="token-reference">Token reference</h1>`,
    `<p class="token-intro">Semantic colour pairs and scale tokens generated from the canonical Orbit sources in light and dark themes.</p>`,
    jumpNav,
  ];

  if (data.statusPairs.length > 0) {
    sections.push(
      renderPairTable(
        "status-pairs",
        "Status pairs",
        "Pair each status ink token with its matching status background over artwork or busy surfaces.",
        data.statusPairs,
        data.canvas,
        data.border,
        "Status",
      ),
    );
  }

  if (data.rolePairs.length > 0) {
    sections.push(
      renderPairTable(
        "role-pairs",
        "Role pairs",
        "Approved foreground and surface combinations across workspace, actions, navigation and diffs.",
        data.rolePairs,
        data.canvas,
        data.border,
        "Role",
      ),
    );
  }

  for (const group of orderedGroups) {
    const meta = COLOR_GROUP_META[group] ?? {
      id: `group-${toKebabSegment(group)}`,
      title: group.charAt(0).toUpperCase() + group.slice(1),
    };
    sections.push(renderColorGroupTable(meta.id, meta.title, tokensByGroup.get(group)));
  }

  if (data.scaleTokens.length > 0) {
    sections.push(renderScalesSection(data.scaleTokens));
  }

  return sections.join("\n");
}
