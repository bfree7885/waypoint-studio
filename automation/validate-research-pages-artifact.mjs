#!/usr/bin/env node
/**
 * Validate a staged research-site artifact independently of the repository root.
 *
 *   node automation/validate-research-pages-artifact.mjs --root _pages
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ALLOWLIST, GENERATED } from "../scripts/stage-research-pages.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const FORBIDDEN = [
  "apps",
  "sheds",
  "private",
  "docs",
  "automation",
  "scripts",
  "reports",
  "audits",
  "articles",
  "feeds",
  "portfolio",
  "deep-forest-dispatch",
  "side-trails",
  "dashboard",
  "terrainbound",
  "incubator",
  "ops",
  "knowledge-graph",
  ".git",
  ".github",
  "data/articles"
];

const EXCLUDED_REQUESTS = [
  "apps/dashboard/index.html",
  "apps/shed-hunting/index.html",
  "private/README.md",
  "articles/index.html",
  "docs/PRODUCT_STANDARDS.md",
  "portfolio/index.html",
  "feeds/waypoint-articles.xml",
  "data/articles/articles.json",
  "automation/test-research-site.mjs"
];

const SKIP = ["http://", "https://", "mailto:", "tel:", "data:", "javascript:", "#", "//"];

function argValue(flag) {
  const i = process.argv.indexOf(flag);
  return i >= 0 ? process.argv[i + 1] : null;
}

function fail(errors, message) {
  errors.push(message);
}

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

function strip(ref) {
  return ref.split("#")[0].split("?")[0].replace(/&amp;/g, "&").trim();
}

function isExternal(ref) {
  return SKIP.some((p) => ref.startsWith(p));
}

function existsTarget(abs) {
  if (fs.existsSync(abs) && fs.statSync(abs).isFile()) return true;
  if (fs.existsSync(abs + ".html")) return true;
  if (fs.existsSync(path.join(abs, "index.html"))) return true;
  return false;
}

function attrs(text, name) {
  const re = new RegExp(name + "\\s*=\\s*[\"']([^\"']+)[\"']", "gi");
  const out = [];
  let m;
  while ((m = re.exec(text))) out.push(m[1]);
  return out;
}

function main() {
  const root = path.resolve(REPO, argValue("--root") || "_pages");
  const errors = [];
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
    console.error("Artifact directory missing: " + root);
    process.exit(1);
  }
  if (root === REPO) {
    console.error("Refusing to validate the repository root as the publication artifact.");
    process.exit(1);
  }

  const files = walk(root).map((abs) => path.relative(root, abs).split(path.sep).join("/")).sort();
  const allowed = new Set(ALLOWLIST.concat(GENERATED));
  for (const rel of ALLOWLIST) {
    if (!files.includes(rel)) fail(errors, "required file missing from artifact: " + rel);
  }
  for (const rel of GENERATED) {
    if (!files.includes(rel)) fail(errors, "generated metadata missing from artifact: " + rel);
  }
  for (const rel of files) {
    if (!allowed.has(rel)) fail(errors, "file is not on the allowlist: " + rel);
  }
  for (const rel of FORBIDDEN) {
    if (fs.existsSync(path.join(root, rel))) fail(errors, "forbidden path present: " + rel);
  }
  for (const rel of EXCLUDED_REQUESTS) {
    if (fs.existsSync(path.join(root, rel))) fail(errors, "excluded file can be requested: " + rel);
  }

  for (const rel of files.filter((f) => f.endsWith(".html") || f.endsWith(".css"))) {
    const text = fs.readFileSync(path.join(root, rel), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/<!--[\s\S]*?-->/g, "");
    const refs = attrs(text, "href").concat(attrs(text, "src"), attrs(text, "data-wcs-config"));
    const imports = [...text.matchAll(/@import\s+url\(["']?([^"')]+)["']?\)/g)].map((m) => m[1]);
    for (const ref of refs.concat(imports)) {
      const cleaned = strip(ref);
      if (!cleaned || isExternal(cleaned)) continue;
      const abs = cleaned.startsWith("/")
        ? path.join(root, cleaned.replace(/^\//, ""))
        : path.normalize(path.join(root, path.dirname(rel), cleaned));
      if (!abs.startsWith(root + path.sep) && abs !== root) {
        fail(errors, rel + " escapes the artifact: " + ref);
        continue;
      }
      if (!existsTarget(abs)) fail(errors, rel + " missing dependency: " + ref);
    }
    if (/terrain-schematic|assets\/images\/hero\.jpg/.test(text)) {
      fail(errors, rel + " contains a removed graphic or missing hero image");
    }
    const identifiers = text.match(/WSI-\d+/g) || [];
    const identifierPages = new Set(["investigations/index.html", "investigations/wsi-005/index.html"]);
    if (identifiers.some((id) => id !== "WSI-005")) {
      fail(errors, rel + " publishes an investigation other than WSI-005");
    }
    if (identifiers.length && !identifierPages.has(rel)) {
      fail(errors, rel + " publishes an investigation identifier");
    }
    if (/WaypointResearch|EVIDENCE_REGISTER|guilty plea|Lacey Act|\$[0-9]/.test(text)) {
      fail(errors, rel + " publishes restricted research material");
    }
    if (/BEGIN (RSA |OPENSSH )?PRIVATE KEY|AKIA[0-9A-Z]{16}|xox[baprs]-/.test(text)) {
      fail(errors, rel + " contains a credential pattern");
    }
  }

  const home = fs.readFileSync(path.join(root, "index.html"), "utf8");
  if (/<svg[\s>]/.test(home)) fail(errors, "homepage still contains an SVG graphic");
  if (!/Environmental &amp; Wildlife Investigations/.test(home)) fail(errors, "homepage headline missing");

  const infoPath = path.join(root, "data/build-info.json");
  const info = JSON.parse(fs.readFileSync(infoPath, "utf8"));
  const expected = (process.env.GITHUB_SHA || "").trim();
  if (expected) {
    const short = expected.slice(0, 7);
    if (info.commit !== expected) fail(errors, "build-info commit mismatch");
    if (info.shortCommit !== short) fail(errors, "build-info shortCommit mismatch");
    if (info.source !== "github-pages") fail(errors, "build-info source mismatch");
    if (!home.includes('name="waypoint-build" content="' + short + '"')) {
      fail(errors, "homepage build marker mismatch");
    }
  } else if (!info.commit || !info.shortCommit) {
    fail(errors, "build-info is incomplete");
  }

  const sheds = fs.readFileSync(path.join(REPO, ".github/workflows/shedhunting-host.yml"), "utf8");
  if (!/prepare-shed-hunting-host\.mjs/.test(sheds) || !/bfree7885\/sheds-site/.test(sheds)) {
    fail(errors, "Shed Hunting host workflow no longer publishes the dedicated host");
  }
  if (/stage-research-pages/.test(sheds)) {
    fail(errors, "Shed Hunting host workflow references the research allowlist");
  }

  if (errors.length) {
    for (const message of errors) console.error("FAIL", message);
    console.error("ARTIFACT: FAIL (" + errors.length + ")");
    process.exit(1);
  }
  console.log("ARTIFACT: PASS (" + files.length + " files)");
  for (const rel of files) console.log(rel);
}

main();
