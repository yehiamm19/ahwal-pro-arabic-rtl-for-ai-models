import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(process.argv[2] || ".");
const files = ["assets/js/content.js", "assets/js/bidi-engine.js"];
for (const f of files) {
  execFileSync(process.execPath, ["--check", resolve(root, f)], { stdio: "inherit" });
}
const bidi = readFileSync(resolve(root, "assets/js/bidi-engine.js"), "utf8");
if (!bidi.includes("function isBlockTarget")) throw new Error("isBlockTarget missing");
const content = readFileSync(resolve(root, "assets/js/content.js"), "utf8");
if (content.includes("processGemini();")) throw new Error("processGemini still called");
console.log("extension verification passed");