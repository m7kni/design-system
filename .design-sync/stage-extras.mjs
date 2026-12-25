// Stages the hand-authored Claude Design extras (files the converter does not emit) from their repo
// sources into .design-sync/.cache/extras/, laid out at their project paths. Run from the repo root
// after `node apps/site/build.mjs` (llms.txt comes from the site build). Brand cards, brand.css,
// marks.js, thumbnail.html and the app-generated _ds_manifest.json / _adherence.oxlintrc.json have no
// repo source and are deliberately left alone in the project.
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const out = ".design-sync/.cache/extras";
rmSync(out, { recursive: true, force: true });

const put = (dest, content) => {
  mkdirSync(dirname(join(out, dest)), { recursive: true });
  writeFileSync(join(out, dest), content);
};
const copy = (src, dest) => put(dest, readFileSync(src));

copy("AGENTS.md", "AGENTS.md");
copy("DESIGN.md", "DESIGN.md");
copy("FOUNDATIONS.md", "FOUNDATIONS.md");
copy(".claude/skills/design-system/SKILL.md", "SKILL.md");
copy("apps/site/dist/llms.txt", "llms.txt");

// Seed cards load brand fonts from Google Fonts; in the project they load the self-hosted faces
// through the root styles.css instead. Only the first (brand) font link is swapped: the
// reference-device-list card's later links load comparison fonts on purpose.
for (const f of readdirSync("claude-design-seed").filter((n) => n.endsWith(".card.html"))) {
  const html = readFileSync(join("claude-design-seed", f), "utf8").replace(
    /<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com\/[^"]*">/,
    '<link rel="stylesheet" href="../styles.css">',
  );
  put(join("cards", f), html);
}

copy("claude-design-seed/theme.project.css", "styles/theme.css");
put(
  "styles/fonts.css",
  readFileSync("claude-design-seed/fonts.css", "utf8")
    .replaceAll("url('./fonts/", "url('../fonts/")
    .replace("fetched from Google Fonts", "self-hosted from /fonts"),
);
for (const f of readdirSync("claude-design-seed/fonts").filter((n) => n.startsWith("OFL-"))) {
  copy(join("claude-design-seed/fonts", f), join("fonts", f));
}

copy("packages/tokens/dist/tokens.css", "tokens/tokens.css");
cpSync("packages/tokens/src", join(out, "tokens/src"), { recursive: true });

console.log(`staged extras -> ${out}`);
