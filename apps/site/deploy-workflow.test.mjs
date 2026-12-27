import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const repoRoot = join(import.meta.dirname, "..", "..");

function stripInlineComment(line) {
  let quote = null;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quote) {
      if (ch === "\\" && quote === '"') {
        i += 1;
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
    } else if (ch === "#" && (i === 0 || /\s/.test(line[i - 1]))) {
      return line.slice(0, i).trimEnd();
    }
  }
  return line.trimEnd();
}

function unquote(value) {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function parseNeedsValue(raw) {
  const trimmed = raw.trim();
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    return trimmed
      .slice(1, -1)
      .split(",")
      .map((item) => unquote(item))
      .filter(Boolean);
  }
  return trimmed ? [unquote(trimmed)] : [];
}

function parseWorkflow(relPath) {
  const text = readFileSync(join(repoRoot, relPath), "utf8");
  const lines = text.split(/\r?\n/);

  let section = null;
  let inPullRequest = false;
  let pullRequestHasPaths = false;
  const jobs = new Map();

  let currentJob = null;
  let currentSubSection = null;
  let currentStep = null;
  let blockKey = null;
  let blockIndent = 0;
  let blockLines = [];

  const flushBlock = () => {
    if (!blockKey || !currentStep) return;
    currentStep[blockKey] = blockLines.join("\n");
    blockKey = null;
    blockIndent = 0;
    blockLines = [];
  };

  for (const rawLine of lines) {
    if (blockKey) {
      if (rawLine.trim() === "") {
        blockLines.push("");
        continue;
      }
      const indent = rawLine.match(/^\s*/)[0].length;
      if (indent >= blockIndent) {
        blockLines.push(rawLine.slice(blockIndent));
        continue;
      }
      flushBlock();
    }

    const cleaned = stripInlineComment(rawLine);
    if (!cleaned.trim()) continue;
    const indent = rawLine.match(/^\s*/)[0].length;
    const trimmed = cleaned.trim();

    if (indent === 0) {
      inPullRequest = false;
      currentJob = null;
      currentSubSection = null;
      currentStep = null;
      if (trimmed === "on:") {
        section = "on";
      } else if (trimmed === "jobs:") {
        section = "jobs";
      } else {
        section = null;
      }
      continue;
    }

    if (section === "on") {
      if (indent === 2) {
        inPullRequest = /^pull_request\s*:/.test(trimmed);
      } else if (inPullRequest && indent === 4 && /^paths(?:-ignore)?\s*:/.test(trimmed)) {
        pullRequestHasPaths = true;
      }
      continue;
    }

    if (section !== "jobs") continue;

    if (indent === 2 && trimmed.endsWith(":")) {
      const id = trimmed.slice(0, -1).trim();
      currentJob = {
        id,
        if: "",
        needs: [],
        permissions: {},
        steps: [],
      };
      jobs.set(id, currentJob);
      currentSubSection = null;
      currentStep = null;
      continue;
    }

    if (!currentJob) continue;

    if (indent === 4) {
      currentStep = null;
      const match = trimmed.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
      if (!match) continue;
      const [, key, rest] = match;
      if (key === "steps") {
        currentSubSection = "steps";
      } else if (key === "permissions") {
        currentSubSection = rest ? null : "permissions";
        if (rest) currentJob.permissionsInline = rest;
      } else if (key === "needs") {
        currentSubSection = rest ? null : "needs";
        if (rest) currentJob.needs.push(...parseNeedsValue(rest));
      } else if (key === "if") {
        currentSubSection = null;
        currentJob.if = unquote(rest);
      } else {
        currentSubSection = null;
      }
      continue;
    }

    if (currentSubSection === "permissions" && indent === 6) {
      const match = trimmed.match(/^([a-zA-Z0-9_-]+):\s*(.+)$/);
      if (match) currentJob.permissions[match[1]] = unquote(match[2]);
      continue;
    }

    if (currentSubSection === "needs" && indent === 6 && trimmed.startsWith("- ")) {
      currentJob.needs.push(unquote(trimmed.slice(2)));
      continue;
    }

    if (currentSubSection === "steps") {
      if (indent === 6 && trimmed.startsWith("- ")) {
        currentStep = {
          name: "",
          uses: "",
          run: "",
          workingDirectory: "",
          env: {},
        };
        currentJob.steps.push(currentStep);
        const firstField = trimmed.slice(2).trim();
        const match = firstField.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
        if (match) {
          const [, key, rest] = match;
          if (key === "run" && (rest === "|" || rest === ">-" || rest === "|-" || rest === ">")) {
            blockKey = "run";
            blockIndent = 10;
            blockLines = [];
          } else if (key === "working-directory") {
            currentStep.workingDirectory = unquote(rest);
          } else if (key in currentStep) {
            currentStep[key] = unquote(rest);
          }
        }
        continue;
      }

      if (!currentStep) continue;

      if (indent === 8) {
        const match = trimmed.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
        if (!match) continue;
        const [, key, rest] = match;
        if (key === "run" && (rest === "|" || rest === ">-" || rest === "|-" || rest === ">")) {
          blockKey = "run";
          blockIndent = 10;
          blockLines = [];
        } else if (key === "working-directory") {
          currentStep.workingDirectory = unquote(rest);
        } else if (key === "env") {
          currentStep._inEnv = true;
        } else {
          currentStep._inEnv = false;
          if (key in currentStep) currentStep[key] = unquote(rest);
        }
      } else if (indent === 10 && currentStep._inEnv) {
        const match = trimmed.match(/^([A-Za-z0-9_]+):\s*(.+)$/);
        if (match) currentStep.env[match[1]] = unquote(match[2]);
      }
    }
  }

  flushBlock();
  return { pullRequestHasPaths, jobs };
}

function parseJustfile() {
  const text = readFileSync(join(repoRoot, "justfile"), "utf8");
  const lines = text.split(/\r?\n/);
  const recipes = new Map();
  let current = null;

  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    if (/^\s+/.test(line)) {
      if (current) current.commands.push(line.trim());
      continue;
    }
    if (line.startsWith("[") || line.startsWith("set ")) {
      current = null;
      continue;
    }
    const match = line.match(/^([a-zA-Z0-9_-]+)(?:\s+[^:]*)?:\s*(.*)$/);
    if (!match) {
      current = null;
      continue;
    }
    const [, name, depsRaw] = match;
    const deps = depsRaw
      .replace(/^&&\s*/, "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    current = { name, deps, commands: [] };
    recipes.set(name, current);
  }

  return recipes;
}

function expandJustCommands(recipes, names, seen = new Set()) {
  const out = [];
  for (const name of names) {
    if (seen.has(name)) continue;
    seen.add(name);
    const recipe = recipes.get(name);
    if (!recipe) continue;
    out.push(...expandJustCommands(recipes, recipe.deps, seen));
    for (const cmd of recipe.commands) {
      out.push(cmd);
      for (const m of cmd.matchAll(/\bjust\s+([a-zA-Z0-9_-]+(?:\s+[a-zA-Z0-9_-]+)*)/g)) {
        out.push(...expandJustCommands(recipes, m[1].split(/\s+/), seen));
      }
    }
  }
  return out;
}

function jobCommands(job, recipes) {
  const commands = [];
  const invokedJustRecipes = [];

  for (const step of job.steps) {
    if (!step.run) continue;
    for (const line of step.run.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const prefix = step.workingDirectory ? `[cwd=${step.workingDirectory}] ` : "";
      commands.push(`${prefix}${trimmed}`);
      const justMatch = trimmed.match(/^just\s+(.+)$/);
      if (justMatch) {
        const names = justMatch[1]
          .split(/\s+/)
          .filter((tok) => tok && !tok.startsWith("-") && !tok.startsWith("<"));
        invokedJustRecipes.push(...names);
        commands.push(...expandJustCommands(recipes, names));
      }
    }
  }

  return { commands, invokedJustRecipes };
}

function stepInstallsAppSite(commands) {
  return commands.some(
    (cmd) =>
      /npm\s+ci\b.*--prefix\s+apps\/site\b/.test(cmd) ||
      /\[cwd=apps\/site\]\s+npm\s+ci\b/.test(cmd) ||
      (/\bapps\/site\b/.test(cmd) && /\bnpm\s+ci\b/.test(cmd)),
  );
}

function stepBuildsStorybook(commands) {
  return commands.some(
    (cmd) =>
      (/\bpackages\/ui\b/.test(cmd) || /\[cwd=packages\/ui\]/.test(cmd)) &&
      /\bstorybook\s+build\b/.test(cmd),
  );
}

function stepRunsStrictSiteBuild(commands) {
  return commands.some(
    (cmd) => /\bnode\s+apps\/site\/build\.mjs\b/.test(cmd) && /--require-previews\b/.test(cmd),
  );
}

function stepRunsWranglerDryRun(commands, sitePkg) {
  const hasDryRunScript = /\bwrangler\s+deploy\s+--dry-run\b/.test(sitePkg.scripts?.check ?? "");
  if (!hasDryRunScript) return false;
  return commands.some(
    (cmd) =>
      (/\bapps\/site\b/.test(cmd) || /\[cwd=apps\/site\]/.test(cmd)) &&
      (/\bnpm\s+run\s+check\b/.test(cmd) || /\bwrangler\s+deploy\s+--dry-run\b/.test(cmd)),
  );
}

test("ci-success gates pull requests on strict preview site assembly and Wrangler dry-run", () => {
  const ci = parseWorkflow(".github/workflows/ci.yml");
  const deploySite = parseWorkflow(".github/workflows/deploy-site.yml");
  const recipes = parseJustfile();
  const sitePkg = JSON.parse(readFileSync(join(repoRoot, "apps/site/package.json"), "utf8"));

  assert.equal(ci.pullRequestHasPaths, false, "ci.yml must run on every pull request");

  const ciSuccess = ci.jobs.get("ci-success");
  assert.ok(ciSuccess, "ci.yml must define ci-success");
  assert.equal(ciSuccess.if, "always()", "ci-success must run with if: always()");
  assert.ok(ciSuccess.needs.length > 0, "ci-success must declare needs");
  for (const requiredJob of ["check", "actionlint", "zizmor", "privacy-sweep"]) {
    assert.ok(ciSuccess.needs.includes(requiredJob), `ci-success must gate on ${requiredJob}`);
  }

  for (const neededJob of ciSuccess.needs) {
    const resultRe = new RegExp(`needs\\.${neededJob}\\.result`);
    const checked = ciSuccess.steps.some((step) => {
      if (resultRe.test(step.run)) return true;
      return Object.entries(step.env).some(
        ([envName, envVal]) =>
          resultRe.test(envVal) && new RegExp(`\\$(?:\\{)?${envName}\\b`).test(step.run),
      );
    });
    assert.ok(checked, `ci-success must check needs.${neededJob}.result`);
  }

  const gatedJobs = ciSuccess.needs.map((id) => ci.jobs.get(id)).filter(Boolean);
  assert.equal(gatedJobs.length, ciSuccess.needs.length, "all ci-success needs must exist");

  const allGatedCommands = [];
  const allGatedRecipes = new Set();

  for (const job of gatedJobs) {
    assert.notEqual(
      job.permissions["id-token"],
      "write",
      `PR-gated job ${job.id} must not request id-token: write`,
    );
    const usesList = job.steps.map((s) => s.uses).filter(Boolean);
    assert.ok(
      !usesList.some((u) => u.includes("bao-secret") || u.includes("wrangler-action")),
      `PR-gated job ${job.id} must not use deploy credentials or wrangler-action`,
    );
    const { commands, invokedJustRecipes } = jobCommands(job, recipes);
    allGatedCommands.push(...commands);
    for (const r of invokedJustRecipes) allGatedRecipes.add(r);
  }

  assert.ok(
    stepInstallsAppSite(allGatedCommands),
    "ci-success-gated job must install apps/site dependencies",
  );
  assert.ok(
    stepBuildsStorybook(allGatedCommands),
    "ci-success-gated job must build Storybook previews",
  );
  assert.ok(
    stepRunsStrictSiteBuild(allGatedCommands),
    "ci-success-gated job must run apps/site/build.mjs --require-previews",
  );
  assert.ok(
    stepRunsWranglerDryRun(allGatedCommands, sitePkg),
    "ci-success-gated job must run Wrangler dry-run verification in apps/site",
  );

  // Align ci.yml and deploy-site.yml verify on the shared just site-verify recipe.
  const deployVerify = deploySite.jobs.get("verify");
  assert.ok(deployVerify, "deploy-site.yml must define verify");
  const deployVerifyInfo = jobCommands(deployVerify, recipes);
  assert.ok(
    allGatedRecipes.has("site-verify"),
    "ci.yml must invoke shared `just site-verify` recipe",
  );
  assert.ok(
    deployVerifyInfo.invokedJustRecipes.includes("site-verify"),
    "deploy-site.yml verify must invoke shared `just site-verify` recipe",
  );
});
