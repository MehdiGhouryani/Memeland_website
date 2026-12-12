import { readdir, readFile } from "node:fs/promises";
import { verifyWorkspaceMatrix } from "./lib/responsive-smoke.mjs";

const pages = await readdir("src/app/admin", { recursive: true });
const routes = pages
  .map((file) => file.replaceAll("\\", "/"))
  .filter((file) => (file === "page.tsx" || file.endsWith("/page.tsx")) && file !== "login/page.tsx")
  .map((file) => "/admin" + (file === "page.tsx" ? "" : "/" + file.slice(0, -"/page.tsx".length)));
const report = await readFile("artifacts/workspace-a11y.jsonl", "utf8");
const samples = report.trim().split("\n").map((line) => JSON.parse(line));
verifyWorkspaceMatrix(samples, routes);
console.log(`Checked ${samples.length} accessibility scans across ${routes.length} authenticated Admin routes.`);
