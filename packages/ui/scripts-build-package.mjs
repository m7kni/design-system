// Builds the publishable @m7kni/ui package: tsc emit, then rewrite "@/x"
// specifiers to relative paths (tsc never rewrites path aliases in emitted
// output, so a published file would carry an alias only this repo can
// resolve), then bundle the stylesheets alongside the JS.
import { execSync } from "node:child_process";
import { cpSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";

execSync("npx tsc -p tsconfig.build.json", { stdio: "inherit" });

const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

// Node ESM requires explicit extensions on relative specifiers; tsc emits
// none (moduleResolution bundler). Rewrite aliases AND bare relative imports.
import { existsSync } from "node:fs";

for (const file of walk("dist").filter((f) => /\.(js|d\.ts)$/.test(f))) {
  const here = dirname(file).replaceAll("\\", "/");
  const src = readFileSync(file, "utf8");
  // Only rewrite module specifiers (from "..." / import("...")), never
  // arbitrary string literals that happen to look like paths.
  const out = src.replace(
    /(from |import\()(["'])(@\/|\.\.?\/)([^"']*)\2/g,
    (_whole, kw, q, prefix, rest) => {
      let rel = prefix === "@/" ? posix.relative(here, `dist/${rest}`) : posix.join(prefix, rest);
      if (!rel.startsWith(".")) rel = `./${rel}`;
      if (existsSync(posix.join(here, `${rel}.js`))) rel += ".js";
      else if (existsSync(posix.join(here, rel, "index.js"))) rel += "/index.js";
      return `${kw}${q}${rel}${q}`;
    },
  );
  if (out !== src) writeFileSync(file, out);
}

// Stylesheets: theme.css must import tokens as a sibling, which is what the
// registry-src variant already does.
const theme = readFileSync("registry-src/theme.css", "utf8");
writeFileSync("dist/theme.css", `@import "./fonts.css";\n${theme}\n@source "./components";\n`);
cpSync("src/fonts.css", "dist/fonts.css");
cpSync("src/fonts", "dist/fonts", { recursive: true });
cpSync("../tokens/dist/tokens.css", "dist/tokens.css");
console.log("package build: dist ready");
