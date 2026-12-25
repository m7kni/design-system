// Assembles apps/site/dist from the repo's canonical files. Run via `just site-build`.
// llms.txt links are rewritten from repo layout to the hosted layout below.
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const dist = join(root, "apps", "site", "dist");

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
for (const f of readdirSync(join(root, "docs/patterns"))) {
  copies.push([`docs/patterns/${f}`, `docs/patterns/${f}`]);
}
for (const f of readdirSync(join(root, "claude-design-seed/fonts"))) {
  copies.push([`claude-design-seed/fonts/${f}`, `fonts/${f}`]);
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

// Keep the catalogue usable without JavaScript and in sync with the registry.
const registry = JSON.parse(readFileSync(join(dist, "r/registry.json"), "utf8"));
const escapeHtml = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const links = registry.items.map(({ name, type, title, description }) => {
  const group =
    type === "registry:block" ? "Blocks" : type === "registry:ui" ? "Components" : "Assets";
  return `<li data-group="${group}"><a href="/r/${encodeURIComponent(name)}.json">${escapeHtml(title)}</a> ${escapeHtml(description)}</li>`;
});
const template = readFileSync(join(root, "apps/site/index.html"), "utf8");
writeFileSync(
  join(dist, "index.html"),
  template.replace("<!-- Registry items -->", links.join("\n")),
);
for (const file of ["catalogue.css", "catalogue.js"])
  cpSync(join(root, "apps/site", file), join(dist, file));
cpSync(join(root, "apps/site/404.html"), join(dist, "404.html"));
// robots.txt carries the estate's AI crawler policy. This site is a public
// registry and agent docs surface, so the posture is the same permissive one
// every other m7kni site ships: allow, plus a per-group Content-Signal.
cpSync(join(root, "apps/site/robots.txt"), join(dist, "robots.txt"));

const count = readdirSync(dist, { recursive: true }).length;
console.log(`site: ${count} entries in dist/`);
