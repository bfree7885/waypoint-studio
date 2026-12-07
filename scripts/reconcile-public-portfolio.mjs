#!/usr/bin/env node
/**
 * Public portfolio reconciliation helpers.
 *
 * design-system/ecosystem/nav-registry.json is the source of truth.
 * The "nav" command only embeds that file into wds-app-nav-config.js.
 * It does not rewrite studioPrimaryNav, app entries, or publicAppIds.
 * Portfolio, the dedicated Shed Hunting host, and the other current
 * primary items must already be in the registry or the command fails.
 *
 * The "redirects" command still replaces discontinued public HTML with
 * silent redirects. It does not touch portfolio/ or the Side Trails catalog.
 * side-trails/index.html is the public catalog. It is not a Deck redirect.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function walkHtml(dir, files = []) {
  if (!fs.existsSync(dir)) return files;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walkHtml(p, files);
    else if (ent.name.endsWith(".html")) files.push(p);
  }
  return files;
}

function silentRedirectHtml(canonical) {
  const destination = canonical === "https://waypointstudio.org/" ? "/" : canonical;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex, follow">
  <link rel="canonical" href="${canonical}">
  <meta http-equiv="refresh" content="0;url=${destination}">
  <title>Waypoint Studio</title>
  <script>location.replace(${JSON.stringify(destination)});</script>
</head>
<body>
  <p><a href="${destination}">Continue to Waypoint Studio</a></p>
</body>
</html>
`;
}

const HOME = "https://waypointstudio.org/";

const DISCONTINUED_TREES = [
  "incubator",
  "volunteer",
  "side-trails/openroad-pa",
  "side-trails/signalterrain",
  "side-trails/global-signals",
  "apps/signalterrain",
  "apps/fieldry",
  "apps/foragecast",
  "apps/steepleaf",
  "apps/savant-sommelier",
  "apps/waypoint-volunteer",
  "apps/landscape-interpretation",
  "apps/terrainbound",
  "apps/cyber"
];

const PRIMARY_CONTRACT = [
  { id: "portfolio", label: "Portfolio", href: "/portfolio/" },
  { id: "dashboard", label: "Dashboard", href: "/apps/dashboard/" },
  { id: "sheds", label: "Shed Hunting", href: "https://shedhunting.org/" },
  { id: "deck", label: "Deck", href: "/side-trails/waypoint-deck/" },
  { id: "articles", label: "Articles", href: "/articles/" },
  { id: "support", label: "Support", href: "/support.html" },
  { id: "about", label: "About", href: "/about.html" }
];

function assertNavContract(nav) {
  const primary = nav.studioPrimaryNav || [];
  const labels = primary.map((item) => item.label);
  const expected = PRIMARY_CONTRACT.map((item) => item.label);
  if (labels.join("|") !== expected.join("|")) {
    throw new Error("studioPrimaryNav is not the current public contract: " + labels.join("|"));
  }
  for (const required of PRIMARY_CONTRACT) {
    const item = primary.find((entry) => entry.id === required.id);
    if (!item || item.href !== required.href) {
      throw new Error("Primary nav item drifted: " + required.id);
    }
  }
  if (primary.some((item) => item.id === "scenes" || item.label === "Scenes")) {
    throw new Error("Scenes must stay out of primary navigation");
  }
  const labelsField = (nav.architectureNavLabels || []).join("|");
  if (labelsField !== expected.join("|")) {
    throw new Error("architectureNavLabels drifted from studioPrimaryNav");
  }
  if (!fs.existsSync(path.join(ROOT, "portfolio/index.html"))) {
    throw new Error("portfolio/index.html is missing");
  }
}

const command = process.argv[2] || "all";

if (command === "nav" || command === "all") {
  const navPath = path.join(ROOT, "design-system/ecosystem/nav-registry.json");
  const nav = JSON.parse(fs.readFileSync(navPath, "utf8"));
  assertNavContract(nav);

  const configJs = `/**
 * Waypoint Studio — App navigation config (embedded from nav-registry.json)
 * Edit design-system/ecosystem/nav-registry.json, then regenerate or keep in sync.
 */
(function (global) {
  "use strict";
  global.WDS = global.WDS || {};
  global.WDS.APP_NAV_CONFIG = ${JSON.stringify(nav, null, 2)};
})(typeof window !== "undefined" ? window : globalThis);
`;
  fs.writeFileSync(path.join(ROOT, "design-system/js/platform/wds-app-nav-config.js"), configJs);
  console.log("Embedded nav-registry.json into wds-app-nav-config.js without rewriting the registry");
}

if (command === "redirects" || command === "all") {
  let count = 0;
  for (const rel of DISCONTINUED_TREES) {
    const abs = path.join(ROOT, rel);
    for (const file of walkHtml(abs)) {
      fs.writeFileSync(file, silentRedirectHtml(HOME));
      count += 1;
    }
  }
  console.log("Wrote silent redirects for", count, "discontinued HTML files");
  console.log("Left side-trails/index.html as the Side Trails catalog");
}
