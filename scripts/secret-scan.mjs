#!/usr/bin/env node
/**
 * Scans tracked files (or the working tree if git has no commits yet)
 * for credential-shaped strings. Exits 1 on a hit. Prints file and line, never a longer secret.
 */
import { execSync } from "node:child_process";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const patterns = [
  { name: "stripe-live", re: /sk_live_[A-Za-z0-9]{6,}/ },
  { name: "stripe-test-key", re: /sk_test_[A-Za-z0-9]{16,}/ },
  { name: "stripe-publishable-live", re: /pk_live_[A-Za-z0-9]{6,}/ },
  { name: "webhook-secret", re: /whsec_[A-Za-z0-9]{8,}/ },
  { name: "private-key", re: /-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----/ },
  { name: "aws-access-key", re: /AKIA[0-9A-Z]{16}/ },
  { name: "github-token", re: /ghp_[A-Za-z0-9]{20,}/ },
  { name: "slack-token", re: /xox[baprs]-[A-Za-z0-9-]{10,}/ },
];

const skipDir = new Set([".git", "node_modules", ".next", ".data", "coverage", "playwright-report", "test-results"]);

function gitFiles() {
  try {
    const out = execSync("git ls-files", { encoding: "utf8" }).trim();
    if (!out) return null;
    return out.split("\n").filter(Boolean);
  } catch {
    return null;
  }
}

function walk(dir, acc) {
  for (const name of readdirSync(dir)) {
    if (skipDir.has(name)) continue;
    const full = path.join(dir, name);
    const stat = statSync(full);
    if (stat.isDirectory()) walk(full, acc);
    else if (stat.size < 1_000_000) acc.push(full);
  }
}

const root = process.cwd();
const listed = gitFiles();
const files = listed ?? [];
if (!listed) walk(root, files);

let hits = 0;
for (const file of files) {
  if (file.endsWith(".png") || file.endsWith(".jpg") || file.endsWith(".mp4") || file.endsWith(".mp3") || file.endsWith(".woff2")) {
    continue;
  }
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    continue;
  }
  const lines = text.split("\n");
  lines.forEach((line, index) => {
    for (const pattern of patterns) {
      if (pattern.re.test(line)) {
        hits += 1;
        console.error(`${pattern.name} ${file}:${index + 1}`);
      }
    }
  });
}

if (hits > 0) {
  console.error(`secret scan failed (${hits} hit${hits === 1 ? "" : "s"})`);
  process.exit(1);
}
console.log(`secret scan ok (${files.length} files)`);
