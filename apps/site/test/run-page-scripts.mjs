import { readFileSync } from "node:fs";
import vm from "node:vm";

export function runPageScripts(page, context) {
  const site = new URL("../", import.meta.url);
  const html = readFileSync(new URL(page, site), "utf8");
  const sandbox = vm.createContext(context);
  for (const [, file] of html.matchAll(/<script defer src="\/([^"]+)"><\/script>/g)) {
    vm.runInContext(readFileSync(new URL(file, site), "utf8"), sandbox, { filename: file });
  }
}
