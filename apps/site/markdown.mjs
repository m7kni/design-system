// Zero-dependency Markdown-to-HTML renderer for Orbit documentation pages.
// Supports headings with stable ids, paragraphs, fenced code blocks with
// progressive-enhancement copy buttons, lists, blockquotes, GFM tables,
// horizontal rules, optional YAML frontmatter, and link rewriting.

export function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function stripInlineMarkdown(text) {
  return text
    .replaceAll(/`([^`]*)`/g, "$1")
    .replaceAll(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replaceAll(/\*\*([^*]+)\*\*/g, "$1")
    .replaceAll(/\*([^*]+)\*/g, "$1");
}

function slugify(text, seen) {
  const base = stripInlineMarkdown(text)
    .toLowerCase()
    .trim()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-+|-+$/g, "");
  const key = base || "section";
  const count = seen.get(key) ?? 0;
  seen.set(key, count + 1);
  return count === 0 ? key : `${key}-${count + 1}`;
}

export function splitFrontmatter(markdown) {
  const normalized = markdown.replaceAll("\r\n", "\n");
  if (!normalized.startsWith("---\n")) {
    return { frontmatterRaw: null, body: normalized };
  }
  const end = normalized.indexOf("\n---\n", 4);
  if (end !== -1) {
    return {
      frontmatterRaw: normalized.slice(4, end),
      body: normalized.slice(end + 5),
    };
  }
  if (normalized.endsWith("\n---")) {
    return {
      frontmatterRaw: normalized.slice(4, normalized.length - 4),
      body: "",
    };
  }
  return { frontmatterRaw: null, body: normalized };
}

function findClosingBracket(text, openIndex) {
  let depth = 1;
  let i = openIndex + 1;
  while (i < text.length) {
    if (text[i] === "`") {
      let ticks = 1;
      while (text[i + ticks] === "`") ticks++;
      const closeTicks = text.indexOf("`".repeat(ticks), i + ticks);
      if (closeTicks !== -1) {
        i = closeTicks + ticks;
        continue;
      }
    }
    if (text[i] === "[") depth++;
    else if (text[i] === "]") {
      depth--;
      if (depth === 0) return i;
    }
    i++;
  }
  return -1;
}

function findClosingParen(text, openIndex) {
  let depth = 1;
  let i = openIndex + 1;
  while (i < text.length) {
    if (text[i] === "\\") {
      i += 2;
      continue;
    }
    if (text[i] === "(") depth++;
    else if (text[i] === ")") {
      depth--;
      if (depth === 0) return i;
    }
    i++;
  }
  return -1;
}

export function renderInline(text, resolveHref = (href) => href) {
  let out = "";
  let i = 0;

  while (i < text.length) {
    if (text[i] === "\\") {
      const next = text[i + 1];
      if (next && /[\\`*_{}[\]()#+\-.!|]/.test(next)) {
        out += escapeHtml(next);
        i += 2;
        continue;
      }
    }

    if (text[i] === "`") {
      let ticks = 1;
      while (text[i + ticks] === "`") ticks++;
      const close = text.indexOf("`".repeat(ticks), i + ticks);
      if (close !== -1) {
        let code = text.slice(i + ticks, close);
        if (code.length >= 2 && code.startsWith(" ") && code.endsWith(" ") && code.trim() !== "") {
          code = code.slice(1, -1);
        }
        out += `<code>${escapeHtml(code)}</code>`;
        i = close + ticks;
        continue;
      }
    }

    if (text[i] === "[") {
      const closeBracket = findClosingBracket(text, i);
      if (closeBracket !== -1 && text[closeBracket + 1] === "(") {
        const closeParen = findClosingParen(text, closeBracket + 1);
        if (closeParen !== -1) {
          const label = text.slice(i + 1, closeBracket);
          const rawTarget = text.slice(closeBracket + 2, closeParen).trim();
          const titleMatch = rawTarget.match(/^(\S+)\s+"([^"]*)"$/);
          const rawHref = titleMatch ? titleMatch[1] : rawTarget;
          const href = resolveHref(rawHref);
          const titleAttr = titleMatch ? ` title="${escapeHtml(titleMatch[2])}"` : "";
          out += `<a href="${escapeHtml(href)}"${titleAttr}>${renderInline(label, resolveHref)}</a>`;
          i = closeParen + 1;
          continue;
        }
      }
    }

    if (text.startsWith("**", i) && text[i + 2] && !/\s/.test(text[i + 2])) {
      const close = text.indexOf("**", i + 2);
      if (close !== -1 && close > i + 2 && !/\s/.test(text[close - 1])) {
        out += `<strong>${renderInline(text.slice(i + 2, close), resolveHref)}</strong>`;
        i = close + 2;
        continue;
      }
    }

    if (text[i] === "*" && text[i + 1] !== "*" && text[i + 1] && !/\s/.test(text[i + 1])) {
      let close = i + 1;
      while (close < text.length) {
        if (text[close] === "*" && !text.startsWith("**", close) && !/\s/.test(text[close - 1])) {
          break;
        }
        close++;
      }
      if (close < text.length && close > i + 1) {
        out += `<em>${renderInline(text.slice(i + 1, close), resolveHref)}</em>`;
        i = close + 1;
        continue;
      }
    }

    if (
      text[i] === "_" &&
      (i === 0 || /[\s(["']/.test(text[i - 1])) &&
      text[i + 1] !== "_" &&
      text[i + 1] &&
      !/\s/.test(text[i + 1])
    ) {
      let close = i + 1;
      while (close < text.length) {
        if (
          text[close] === "_" &&
          !text.startsWith("__", close) &&
          !/\s/.test(text[close - 1]) &&
          (close + 1 === text.length || /[\s.,;:!?)"']/.test(text[close + 1]))
        ) {
          break;
        }
        close++;
      }
      if (close < text.length && close > i + 1) {
        out += `<em>${renderInline(text.slice(i + 1, close), resolveHref)}</em>`;
        i = close + 1;
        continue;
      }
    }

    out += escapeHtml(text[i]);
    i++;
  }

  return out;
}

export function renderCodeBlock(code, langOrOptions = "") {
  const options =
    typeof langOrOptions === "object" && langOrOptions !== null
      ? langOrOptions
      : { lang: langOrOptions };
  const cleanLang = (options.lang ?? "").trim();
  const customLabel = (options.label ?? "").trim();
  const label = customLabel || cleanLang || "code";
  const ariaLabel =
    (options.ariaLabel ?? "").trim() ||
    (cleanLang
      ? `${cleanLang} code snippet`
      : customLabel
        ? `${label} code snippet`
        : "Code snippet");
  const langClass = cleanLang ? ` class="language-${escapeHtml(cleanLang)}"` : "";
  return [
    `<div class="code-block">`,
    `<div class="code-header"><span class="code-lang">${escapeHtml(label)}</span><button type="button" class="copy-button" hidden>Copy</button></div>`,
    `<pre tabindex="0" aria-label="${escapeHtml(ariaLabel)}"><code${langClass}>${escapeHtml(code)}</code></pre>`,
    `</div>`,
  ].join("\n");
}

function splitTableRow(line) {
  let trimmed = line.trim();
  if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
  if (trimmed.endsWith("|")) trimmed = trimmed.slice(0, -1);
  const cells = [];
  let current = "";
  for (let i = 0; i < trimmed.length; i++) {
    if (trimmed[i] === "\\" && trimmed[i + 1] === "|") {
      current += "|";
      i++;
    } else if (trimmed[i] === "|") {
      cells.push(current.trim());
      current = "";
    } else {
      current += trimmed[i];
    }
  }
  cells.push(current.trim());
  return cells;
}

const TABLE_SEP_RE = /^\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)*\|?\s*$/;
const FENCE_RE = /^(`{3,}|~{3,})\s*([^\s`]*)\s*$/;
const HEADING_RE = /^(#{1,6})\s+(.+?)\s*#*$/;
const HR_RE = /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/;
const LIST_ITEM_RE = /^(\s*)([-*+]|\d+\.)\s+(.*)$/;

function isBlockStart(lines, index) {
  const line = lines[index] ?? "";
  if (line.trim() === "") return true;
  if (FENCE_RE.test(line)) return true;
  if (HEADING_RE.test(line)) return true;
  if (HR_RE.test(line)) return true;
  if (/^>\s?/.test(line)) return true;
  if (LIST_ITEM_RE.test(line)) return true;
  if (line.includes("|") && index + 1 < lines.length && TABLE_SEP_RE.test(lines[index + 1])) {
    return true;
  }
  return false;
}

function parseList(lines, startIndex, ctx) {
  const firstMatch = lines[startIndex].match(LIST_ITEM_RE);
  const baseIndent = firstMatch[1].length;
  const ordered = /^\d+\.$/.test(firstMatch[2]);
  const tag = ordered ? "ol" : "ul";
  const items = [];
  let i = startIndex;

  while (i < lines.length) {
    const match = lines[i].match(LIST_ITEM_RE);
    if (!match) break;
    const indent = match[1].length;
    const isOrdered = /^\d+\.$/.test(match[2]);
    if (indent < baseIndent || (indent === baseIndent && isOrdered !== ordered)) break;
    if (indent > baseIndent) {
      break;
    }

    const itemTextParts = [match[3]];
    const nestedBlocks = [];
    i++;

    while (i < lines.length) {
      const next = lines[i];
      if (next.trim() === "") {
        let peek = i + 1;
        while (peek < lines.length && lines[peek].trim() === "") peek++;
        if (peek < lines.length) {
          const nextMatch = lines[peek].match(LIST_ITEM_RE);
          if (nextMatch && nextMatch[1].length > baseIndent) {
            i = peek;
            continue;
          }
          if (!nextMatch && /^\s{2,}\S/.test(lines[peek])) {
            i = peek;
            continue;
          }
        }
        break;
      }

      const subMatch = next.match(LIST_ITEM_RE);
      if (subMatch) {
        if (subMatch[1].length > baseIndent) {
          const sub = parseList(lines, i, ctx);
          nestedBlocks.push(sub.html);
          i = sub.nextIndex;
          continue;
        }
        break;
      }

      if (/^\s+/.test(next) || !isBlockStart(lines, i)) {
        itemTextParts.push(next.trim());
        i++;
        continue;
      }
      break;
    }

    const content = renderInline(itemTextParts.join(" "), ctx.resolveHref);
    const extra = nestedBlocks.length > 0 ? `\n${nestedBlocks.join("\n")}` : "";
    items.push(`<li>${content}${extra}</li>`);
  }

  return {
    html: `<${tag}>\n${items.join("\n")}\n</${tag}>`,
    nextIndex: i,
  };
}

function renderBlocks(lines, ctx) {
  const html = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === "") {
      i++;
      continue;
    }

    const fenceMatch = line.match(FENCE_RE);
    if (fenceMatch) {
      const fence = fenceMatch[1];
      const lang = fenceMatch[2];
      const codeLines = [];
      i++;
      while (i < lines.length) {
        if (
          lines[i].trim().startsWith(fence[0].repeat(fence.length)) &&
          lines[i].trim().length >= fence.length &&
          /^`+$|^~+$/.test(lines[i].trim())
        ) {
          i++;
          break;
        }
        codeLines.push(lines[i]);
        i++;
      }
      html.push(renderCodeBlock(codeLines.join("\n"), lang));
      continue;
    }

    const headingMatch = line.match(HEADING_RE);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const rawText = headingMatch[2].trim();
      const id = slugify(rawText, ctx.headingSlugs);
      if (level === 1 && !ctx.title) {
        ctx.title = stripInlineMarkdown(rawText);
      }
      html.push(
        `<h${level} id="${escapeHtml(id)}">${renderInline(rawText, ctx.resolveHref)}</h${level}>`,
      );
      i++;
      continue;
    }

    if (HR_RE.test(line)) {
      html.push("<hr>");
      i++;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quoteLines = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^>\s?/, ""));
        i++;
      }
      const inner = renderBlocks(quoteLines, ctx);
      html.push(`<blockquote>\n${inner}\n</blockquote>`);
      continue;
    }

    if (line.includes("|") && i + 1 < lines.length && TABLE_SEP_RE.test(lines[i + 1])) {
      const headers = splitTableRow(line);
      i += 2;
      const bodyRows = [];
      while (i < lines.length && lines[i].trim() !== "" && lines[i].includes("|")) {
        bodyRows.push(splitTableRow(lines[i]));
        i++;
      }
      const ths = headers.map((cell) => `<th>${renderInline(cell, ctx.resolveHref)}</th>`).join("");
      const trs = bodyRows
        .map((row) => {
          const padded = headers.map((_, idx) => row[idx] ?? "");
          const tds = padded
            .map((cell) => `<td>${renderInline(cell, ctx.resolveHref)}</td>`)
            .join("");
          return `<tr>${tds}</tr>`;
        })
        .join("\n");
      html.push(
        `<div class="table-wrap" tabindex="0" role="region" aria-label="Data table">\n<table>\n<thead><tr>${ths}</tr></thead>\n<tbody>\n${trs}\n</tbody>\n</table>\n</div>`,
      );
      continue;
    }

    if (LIST_ITEM_RE.test(line)) {
      const list = parseList(lines, i, ctx);
      html.push(list.html);
      i = list.nextIndex;
      continue;
    }

    const paraLines = [line.trim()];
    i++;
    while (i < lines.length && lines[i].trim() !== "" && !isBlockStart(lines, i)) {
      paraLines.push(lines[i].trim());
      i++;
    }
    html.push(`<p>${renderInline(paraLines.join(" "), ctx.resolveHref)}</p>`);
  }

  return html.join("\n");
}

export function renderMarkdown(
  markdown,
  { resolveHref = (href) => href, titleFallback = "" } = {},
) {
  const { frontmatterRaw, body } = splitFrontmatter(markdown);
  const ctx = {
    resolveHref,
    headingSlugs: new Map(),
    title: "",
  };

  const parts = [];
  if (frontmatterRaw !== null && frontmatterRaw.trim() !== "") {
    const lineCount = frontmatterRaw.split("\n").length;
    const openAttr = lineCount > 5 ? " open" : "";
    const summaryLabel =
      lineCount > 5 ? "Generated token metadata (YAML)" : "Document metadata (YAML)";
    parts.push(
      `<details class="frontmatter"${openAttr}>\n<summary>${summaryLabel}</summary>\n${renderCodeBlock(frontmatterRaw.trimEnd(), "yaml")}\n</details>`,
    );
  }

  const bodyHtml = renderBlocks(body.split("\n"), ctx);
  if (bodyHtml) parts.push(bodyHtml);

  return {
    title: ctx.title || titleFallback,
    html: parts.join("\n"),
  };
}

export function extractDocSummary(markdown) {
  const { body } = splitFrontmatter(markdown);
  const lines = body.split("\n");
  let title = "";
  let i = 0;

  while (i < lines.length) {
    const heading = lines[i].match(/^#\s+(.+?)\s*#*$/);
    if (heading) {
      title = stripInlineMarkdown(heading[1].trim());
      i++;
      break;
    }
    i++;
  }

  while (i < lines.length && lines[i].trim() === "") i++;
  const para = [];
  while (i < lines.length && lines[i].trim() !== "" && !isBlockStart(lines, i)) {
    para.push(lines[i].trim());
    i++;
  }

  const fullText = stripInlineMarkdown(para.join(" "));
  const firstSentenceMatch = fullText.match(/^(.+?\.)(?:\s|$)/);
  const sentence = (firstSentenceMatch ? firstSentenceMatch[1] : fullText).replace(/\.$/, "");
  return { title, description: sentence };
}
