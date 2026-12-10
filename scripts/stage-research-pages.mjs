#!/usr/bin/env node
/**
 * Copy the public research website into a clean directory.
 * Only the paths in ALLOWLIST are copied. Nothing is published by deleting
 * directories out of a full repository checkout.
 *
 *   node scripts/stage-research-pages.mjs --out _pages
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const ALLOWLIST = [
  "index.html",
  "about.html",
  "support.html",
  "contact.html",
  "privacy.html",
  "terms.html",
  "404.html",
  "investigations/index.html",
  "investigations/wsi-005/index.html",
  "research/index.html",
  "intelligence/index.html",
  "case-updates/index.html",
  "tools/index.html",
  "methodology/index.html",
  "favicon.svg",
  "site.webmanifest",
  "robots.txt",
  "sitemap.xml",
  "CNAME",
  ".nojekyll",
  "design-system/css/wds.css",
  "design-system/css/wds-tokens.css",
  "design-system/css/wds-aurora-bridge.css",
  "design-system/css/wds-base.css",
  "design-system/css/wds-components.css",
  "design-system/css/wds-education.css",
  "design-system/css/wds-patterns.css",
  "design-system/css/wds-guide-experience.css",
  "design-system/css/wds-worth-noticing.css",
  "design-system/css/wds-evidence-card.css",
  "design-system/css/wds-field-guide.css",
  "design-system/css/wds-home-sections.css",
  "design-system/css/wds-outdoor-ethics.css",
  "design-system/css/wds-provenance.css",
  "design-system/css/wds-research-integrity.css",
  "design-system/css/wds-content-engine.css",
  "design-system/css/wds-weather.css",
  "design-system/css/wds-outdoor-weather.css",
  "design-system/css/wds-sky-dashboard.css",
  "design-system/css/wds-wildlife-dashboard.css",
  "design-system/css/wds-trail-dashboard.css",
  "design-system/css/wds-water-dashboard.css",
  "design-system/css/wds-flora-dashboard.css",
  "design-system/css/wds-safety-dashboard.css",
  "design-system/css/wds-species-spotlight.css",
  "design-system/css/wds-wskb.css",
  "design-system/css/wds-dashboard-widgets.css",
  "design-system/css/wds-platform-foundation.css",
  "design-system/css/wds-app-shell.css",
  "design-system/css/wds-platform-ui.css",
  "design-system/css/wds-platform-integration.css",
  "design-system/css/wds-platform-boot.css",
  "design-system/css/wds-experience-v2.css",
  "design-system/css/wds-knowledge.css",
  "design-system/css/wds-research.css",
  "design-system/css/wds-contact.css",
  "design-system/js/platform/wds-app-nav-config.js",
  "design-system/js/platform/wds-app-nav.js",
  "design-system/js/platform/wds-app-shell.js",
  "design-system/js/platform/wds-platform-resilience.js",
  "design-system/js/platform/wds-platform-ui.js",
  "design-system/js/platform/wds-contact.js",
  "design-system/ecosystem/contact-config.json"
];

export const GENERATED = [
  "data/build-info.json",
  "design-system/js/wds-build.js"
];

function argValue(flag) {
  const i = process.argv.indexOf(flag);
  return i >= 0 ? process.argv[i + 1] : null;
}

export function stageResearchPages(outDir) {
  const out = path.resolve(outDir);
  if (out === ROOT || !out.startsWith(ROOT + path.sep)) {
    throw new Error("Refusing to stage outside the repository: " + out);
  }
  if (path.relative(ROOT, out).split(path.sep)[0] !== "_pages") {
    throw new Error("Staging directory must be _pages: " + out);
  }
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const seen = new Set();
  for (const rel of ALLOWLIST) {
    if (seen.has(rel)) throw new Error("Duplicate allowlist entry: " + rel);
    seen.add(rel);
    const src = path.join(ROOT, rel);
    if (!fs.existsSync(src) || !fs.statSync(src).isFile()) {
      throw new Error("Allowlist source missing: " + rel);
    }
    const dest = path.join(out, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
  return { out, count: ALLOWLIST.length, files: ALLOWLIST.slice() };
}

function main() {
  const out = argValue("--out") || "_pages";
  const result = stageResearchPages(path.resolve(ROOT, out));
  console.log("Staged " + result.count + " allowlisted files into " + result.out);
  for (const rel of result.files) console.log(rel);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
