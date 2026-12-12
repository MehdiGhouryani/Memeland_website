import { readFile } from "node:fs/promises";
import { publicScenarios } from "./lib/public-accessibility.mjs";
import { verifyWorkspaceMatrix } from "./lib/responsive-smoke.mjs";

const report = await readFile("artifacts/public-a11y.jsonl", "utf8");
const samples = report.trim().split("\n").map((line) => JSON.parse(line));
verifyWorkspaceMatrix(samples, publicScenarios);
console.log(`Checked ${samples.length} accessibility scans across ${publicScenarios.length} public and member scenarios.`);
