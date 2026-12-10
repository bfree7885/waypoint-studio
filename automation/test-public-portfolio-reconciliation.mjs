#!/usr/bin/env node
/**
 * Public portfolio reconciliation — five active efforts only.
 * Run: node automation/test-public-portfolio-reconciliation.mjs
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let passed = 0;
const failures = [];

function assert(name, cond, detail) {
  if (cond) {
    passed += 1;
    console.log("PASS", name);
  } else {
    failures.push(name + (detail ? ": " + detail : ""));
    console.error("FAIL", name, detail || "");
  }
}

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

function walkHtml(dir, files = []) {
  if (!fs.existsSync(dir)) return files;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walkHtml(p, files);
    else if (ent.name.endsWith(".html")) files.push(p);
  }
  return files;
}

function isSilentRedirect(html) {
  return (
    /noindex/i.test(html) &&
    /location\.replace/.test(html) &&
    /http-equiv="refresh"/i.test(html) &&
    !/OpenRoad|SignalTerrain|Global Signals|Fieldry|ForageCast|Steepleaf|Savant Sommelier|Landscape Interpretation/.test(html)
  );
}

const REQUIRED_NAV = ["Portfolio", "Dashboard", "Shed Hunting", "Deck", "Articles", "Support", "About"];
const DISCONTINUED = [
  "OpenRoad",
  "Civic Trails",
  "SignalTerrain",
  "Global Signals",
  "Fieldry",
  "ForageCast",
  "Steepleaf",
  "Savant Sommelier",
  "Landscape Interpretation"
];

const publicFiles = [
  "index.html",
  "about.html",
  "support.html",
  "404.html",
  "settings.html",
  "knowledge.html",
  "sitemap.xml",
  "robots.txt",
  "js/studio-home.js",
  "design-system/js/platform/wds-app-nav-config.js",
  "design-system/js/platform/wds-platform-catalog.js",
  "side-trails/waypoint-deck/index.html",
  "articles/samples/reading-todays-conditions.html"
];

const nav = JSON.parse(read("design-system/ecosystem/nav-registry.json"));
const labels = (nav.studioPrimaryNav || []).map((i) => i.label);
assert("primary nav exact set", labels.join("|") === REQUIRED_NAV.join("|"), labels.join("|"));
assert("Deck href is waypoint-deck", nav.studioPrimaryNav.some((i) => i.id === "deck" && /waypoint-deck/.test(i.href)));
assert("public apps are studio + sheds + deck", JSON.stringify(nav.publicAppIds) === JSON.stringify(["dashboard", "sheds", "waypoint-deck"]));
assert("Scenes is not a publicAppId", !nav.publicAppIds.includes("scenes"));
assert("Shed Hunting href is dedicated-host overview", nav.studioPrimaryNav.some((i) => i.id === "sheds" && i.href === "https://shedhunting.org/"));
assert(
  "Portfolio href is /portfolio/",
  nav.studioPrimaryNav.some((i) => i.id === "portfolio" && i.label === "Portfolio" && i.href === "/portfolio/")
);
assert("professional portfolio page exists", fs.existsSync(path.join(ROOT, "portfolio/index.html")));
assert("portfolio page still exists off the research front door", fs.existsSync(path.join(ROOT, "portfolio/index.html")) && !/href="portfolio\/"/.test(read("index.html")));

for (const file of publicFiles) {
  const html = read(file);
  for (const name of DISCONTINUED) {
    assert(file + " omits " + name, !html.includes(name));
  }
}

assert("homepage states the research mission", /Environmental &amp; Wildlife Investigations/.test(read("index.html")));
assert("homepage features Shed Hunting and not the old gallery", /https:\/\/shedhunting\.org\//.test(read("index.html")) && !/Waypoint Deck|apps\/scenes\//.test(read("index.html")));
assert("homepage features the published investigation", /American Eel Trafficking/.test(read("index.html")) && /href="investigations\/wsi-005\/"/.test(read("index.html")));
assert("homepage does not claim the investigation list is empty", !/No investigation has been published/.test(read("index.html")));
assert("studio projects catalog exists", fs.existsSync(path.join(ROOT, "data/studio-projects.json")));
assert("about keeps the educator biography", /Castleton State College/.test(read("about.html")) && /East Stroudsburg University/.test(read("about.html")) && /not a law enforcement agency/i.test(read("about.html")));
assert("about does not list Scenes as an active product heading", !/<strong>Scenes<\/strong>/.test(read("about.html")));
assert("support does not promote Dashboard", !/href="apps\/dashboard\/"/.test(read("support.html")));
assert("DFD preserved", fs.existsSync(path.join(ROOT, "deep-forest-dispatch/index.html")));
assert("Deck honest status", /In development/.test(read("side-trails/waypoint-deck/index.html")));
assert("Deck omits genealogy", !/Global Signals|archived Cyber|derived from/.test(read("side-trails/waypoint-deck/index.html")));

const sideTrailsPage = read("side-trails/index.html");
assert(
  "side-trails index is the catalog, not a Deck redirect",
  !isSilentRedirect(sideTrailsPage) &&
    /wds-side-trails\.js/.test(sideTrailsPage) &&
    /id="wst-grid-active"/.test(sideTrailsPage) &&
    /noindex/i.test(sideTrailsPage)
);
const sideCatalog = JSON.parse(read("data/side-trails/catalog.json"));
assert(
  "side-trails catalog lists Deck and Global Watch",
  Array.isArray(sideCatalog.projects) &&
    sideCatalog.projects.some((p) => p.id === "waypoint-deck" && /waypoint-deck/.test(p.url || "")) &&
    sideCatalog.projects.some((p) => p.id === "global-watch" && /global-watch/.test(p.url || ""))
);
assert(
  "reconcile redirects leave the Side Trails catalog in place",
  !/silentRedirectHtml\(DECK\)/.test(read("scripts/reconcile-public-portfolio.mjs")) &&
    !/writeFileSync\(sideTrailsIndex/.test(read("scripts/reconcile-public-portfolio.mjs"))
);
assert("incubator is silent redirect", isSilentRedirect(read("incubator/index.html")));

const trees = [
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
  "apps/terrainbound"
];
for (const rel of trees) {
  const files = walkHtml(path.join(ROOT, rel));
  assert(rel + " has html", files.length > 0);
  for (const file of files) {
    const html = fs.readFileSync(file, "utf8");
    assert(path.relative(ROOT, file) + " silent redirect", isSilentRedirect(html));
  }
}

const sitemap = read("sitemap.xml");
assert("sitemap lists investigations", /waypointstudio\.org\/investigations\//.test(sitemap));
assert("sitemap omits legacy promotions", !/deep-forest-dispatch\/|waypoint-deck|\/apps\/scenes\/|\/portfolio\/|\/articles\//.test(sitemap));
assert("sitemap omits legacy Studio shed-hunting", !/\/apps\/shed-hunting\//.test(sitemap));
assert("sitemap omits scenes tool surfaces", !/\/apps\/scenes\/photo-coach\/|\/apps\/photo-coach\//.test(sitemap));
assert("sitemap omits discontinued urls", !/openroad-pa|\/incubator\/|\/apps\/fieldry\/|\/apps\/foragecast\/|\/apps\/signalterrain\//.test(sitemap));

const robots = read("robots.txt");
assert("robots disallows incubator", /Disallow: \/incubator\//.test(robots));
assert("robots disallows fieldry", /Disallow: \/apps\/fieldry\//.test(robots));
assert("robots allows scenes hub", /Allow: \/apps\/scenes\/\$/.test(robots) || /Allow: \/apps\/scenes\/index\.html/.test(robots));
assert("robots disallows scenes tool surfaces", /Disallow: \/apps\/scenes\/photo-coach\//.test(robots) && /Disallow: \/apps\/scenes\/living-scenes\//.test(robots));
assert("scenes URLs still exist", fs.existsSync(path.join(ROOT, "apps/scenes/index.html")) && fs.existsSync(path.join(ROOT, "apps/photo-coach/index.html")));

const shell = read("design-system/js/platform/wds-app-shell.js");
assert("shell has mobile nav toggle", /was-nav-toggle/.test(shell) && /bindPrimaryNav/.test(shell));
const css = read("design-system/css/wds-app-shell.css");
assert("shared mobile menu CSS", /was-nav-toggle/.test(css) && /is-nav-open/.test(css));
assert("mobile menu is full-viewport overlay", /position:\s*fixed/.test(css) && /inset:\s*0/.test(css));
assert("aurora no longer wraps nav onto second sticky row", !/flex:\s*1 1 100%/.test(read("design-system/css/wds-aurora-bridge.css")));
assert("dashboard phone chrome no longer wraps primary nav", !/\.was-global--quiet \.was-primary-nav \{[\s\S]*?flex:\s*1 1 auto/.test(css));
assert(
  "quiet chrome overlay stacks nav from the top",
  /@media \(max-width: 900px\)[\s\S]*\.was-global--quiet \.was-primary-nav[\s\S]*?justify-content:\s*flex-start/.test(css)
);
assert(
  "open overlay drops header backdrop-filter so fixed nav can cover the viewport",
  /was-nav-open[\s\S]*?backdrop-filter:\s*none/.test(css)
);
const articlesCss = read("design-system/css/wds-articles-feed.css");
assert("articles view chips wrap on a bounded row", /\.waf-views \{[\s\S]*?flex-wrap:\s*wrap[\s\S]*?min-width:\s*0/.test(articlesCss));
const contactCss = read("design-system/css/wds-contact.css");
assert(
  "studio pages fill the shell instead of growing to chip min-content",
  /\.wcs-page \{[\s\S]*?width:\s*100%[\s\S]*?min-width:\s*0/.test(contactCss)
);
assert("robots disallows global-signals", /Disallow: \/side-trails\/global-signals\//.test(robots));

assert("fieldry JS preserved internally", fs.existsSync(path.join(ROOT, "apps/fieldry/js/fieldry-life-list.js")));
assert("foragecast JS preserved internally", fs.existsSync(path.join(ROOT, "apps/foragecast/js/foragecast-today.js")));
assert("signalterrain JS preserved internally", fs.existsSync(path.join(ROOT, "apps/signalterrain/js/signalterrain-models.js")));
assert("public workflows omit discontinued names", !/Fieldry|ForageCast|SignalTerrain|Volunteer/.test(read("design-system/js/platform/wds-platform-workflows.js")));

const caseStudies = [
  "global-watch",
  "civic-trails",
  "openpa",
  "shed-hunting",
  "dashboard",
  "signalterrain",
  "waypoint-importer",
  "radio-lab",
  "terrainbound",
  "deep-forest-dispatch"
];
for (const slug of caseStudies) {
  assert("case study exists " + slug, fs.existsSync(path.join(ROOT, "portfolio/case-studies/" + slug + ".html")));
}
const openPaHrefs = [...read("portfolio/case-studies/openpa.html").matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
assert(
  "OpenPA case study has no public demonstration link",
  openPaHrefs.every((href) => !/^https?:/.test(href) || /fonts\.(googleapis|gstatic)\.com/.test(href))
);
assert("SignalTerrain case study does not publish the unlisted host", !/github\.io/.test(read("portfolio/case-studies/signalterrain.html")));
assert("Importer case study does not link the private repository", !/github\.com\/bfree7885\/waypoint-importer/.test(read("portfolio/case-studies/waypoint-importer.html")));

const appsBefore = JSON.parse(read("design-system/ecosystem/nav-registry.json")).apps.length;
const reconcile = spawnSync(process.execPath, ["scripts/reconcile-public-portfolio.mjs", "nav"], {
  cwd: ROOT,
  encoding: "utf8"
});
assert("reconcile nav exits 0", reconcile.status === 0, reconcile.stderr || reconcile.stdout);
const afterNav = JSON.parse(read("design-system/ecosystem/nav-registry.json"));
assert("reconcile does not rewrite the registry app list", afterNav.apps.length === appsBefore, String(afterNav.apps.length));
assert(
  "reconcile keeps Portfolio in the registry",
  afterNav.studioPrimaryNav[0] && afterNav.studioPrimaryNav[0].id === "portfolio" && afterNav.studioPrimaryNav[0].href === "/portfolio/"
);
assert(
  "reconcile keeps the Shed Hunting host",
  afterNav.studioPrimaryNav.some((i) => i.id === "sheds" && i.href === "https://shedhunting.org/")
);
const embedded = read("design-system/js/platform/wds-app-nav-config.js");
assert("embedded nav still contains Portfolio", /"id": "portfolio"/.test(embedded) && /\/portfolio\//.test(embedded));
assert("embedded nav still points Shed Hunting at the dedicated host", /https:\/\/shedhunting\.org\//.test(embedded));
assert("reconcile did not put Scenes back in primary nav", !/"label": "Scenes"/.test(embedded.slice(0, embedded.indexOf('"apps"'))));

if (failures.length) {
  console.error("\n" + failures.length + " failure(s).");
  process.exit(1);
}
console.log("\nPublic portfolio reconciliation checks passed (" + passed + ").");
