#!/usr/bin/env node
/**
 * Public environmental-research site.
 * Checks the new pages, the Shed Hunting feature, and the refusal to invent cases.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pages = [
  "index.html",
  "about.html",
  "investigations/index.html",
  "investigations/wsi-005/index.html",
  "research/index.html",
  "intelligence/index.html",
  "case-updates/index.html",
  "tools/index.html",
  "methodology/index.html"
];
const navLabels = ["Home", "Investigations", "Research", "Intelligence", "Case Updates", "Tools", "Methodology", "About"];
let failed = 0;

function fail(message) {
  failed += 1;
  console.error("FAIL", message);
}
function pass(message) {
  console.log("PASS", message);
}
function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

for (const rel of pages) {
  if (!fs.existsSync(path.join(ROOT, rel))) fail("missing " + rel);
  else pass("exists " + rel);
}

const home = read("index.html");
if (!/data-research-site="true"/.test(home)) fail("home missing research marker");
else pass("home research marker");
if (!/Environmental &amp; Wildlife Investigations/.test(home)) fail("home headline");
else pass("home headline");
if (!/Explore Investigations/.test(home) || !/href="investigations\/"/.test(home)) fail("home investigations action");
else pass("home investigations action");
if (!/Research Methodology/.test(home) || !/href="methodology\/"/.test(home)) fail("home methodology action");
else pass("home methodology action");
if (/data-rs-visual=|<svg[\s>]|terrain-schematic/.test(home)) fail("homepage graphic still present");
else pass("homepage graphic removed");
if (!/American Eel Trafficking/.test(home) || !/href="investigations\/wsi-005\/"/.test(home)) fail("home featured investigation");
else pass("home featured investigation");
if (/No investigation has been published/.test(home)) fail("home still says nothing is published");
else pass("home no longer claims an empty investigation list");
if (!/Public sources\. Transparent methodology\. Evidence-based research\./.test(home)) fail("home methodology statement");
else pass("home methodology statement");
if (!/https:\/\/shedhunting\.org\//.test(home)) fail("home missing Shed Hunting");
else pass("home Shed Hunting");
if (/apps\/dashboard\/|apps\/scenes\/|side-trails\/waypoint-deck\/|radio\.waypointstudio\.org|terrainbound\.org/.test(home)) {
  fail("home still promotes an unrelated product");
} else pass("home omits unrelated products");
if (/WSI-\d/.test(home)) fail("home publishes an investigation identifier");
else pass("home omits investigation identifiers");

const tools = read("tools/index.html");
if (!/GeoAI is a planned research tool/.test(tools) || !/has not been built/.test(tools)) fail("GeoAI availability is unclear");
else pass("GeoAI marked unbuilt");
if (/GeoAI is available|Open GeoAI|Launch GeoAI/.test(tools)) fail("GeoAI presented as available");
else pass("GeoAI not presented as available");

const method = read("methodology/index.html");
for (const heading of [
  "Public-source research",
  "Scientific literature",
  "Regulatory and historical records",
  "Geospatial analysis",
  "Evidence provenance",
  "Source verification",
  "Uncertainty and limitations",
  "Ethical research",
  "Responsible wildlife information",
  "Corrections and transparency",
  "Documented fact",
  "Analytical interpretation",
  "Allegation",
  "Unresolved question"
]) {
  if (!method.includes(heading)) fail("methodology missing " + heading);
  else pass("methodology " + heading);
}

const about = read("about.html");
for (const fact of [
  "Bryan Freeman",
  "Castleton State College, 2010",
  "East Stroudsburg University, 2013",
  "Southern New Hampshire University, 2024",
  "thirteen years",
  "not a law enforcement agency"
]) {
  if (!about.includes(fact)) fail("about missing " + fact);
  else pass("about " + fact);
}

const sandbox = { globalThis: {} };
sandbox.global = sandbox;
sandbox.window = sandbox;
vm.runInNewContext(read("design-system/js/platform/wds-app-nav-config.js"), sandbox);
const researchNav = sandbox.WDS.APP_NAV_CONFIG.researchPrimaryNav || [];
const studioNav = sandbox.WDS.APP_NAV_CONFIG.studioPrimaryNav || [];
if (researchNav.map((item) => item.label).join("|") !== navLabels.join("|")) {
  fail("research nav labels " + researchNav.map((item) => item.label).join("|"));
} else pass("research nav labels");
if (studioNav.map((item) => item.label).join("|") !== "Portfolio|Dashboard|Shed Hunting|Deck|Articles|Support|About") {
  fail("studio nav changed");
} else pass("existing app nav preserved");
if (!studioNav.some((item) => item.id === "sheds" && item.href === "https://shedhunting.org/")) {
  fail("Shed Hunting host link changed");
} else pass("Shed Hunting host link preserved");

const publicPages = pages.concat(["support.html", "contact.html", "privacy.html", "terms.html"]);
const identifierPages = new Set(["investigations/index.html", "investigations/wsi-005/index.html"]);
for (const rel of publicPages) {
  const html = read(rel);
  const identifiers = html.match(/WSI-\d+/g) || [];
  if (identifiers.some((id) => id !== "WSI-005")) fail(rel + " publishes an unpublished investigation identifier");
  else if (identifiers.length && !identifierPages.has(rel)) fail(rel + " publishes an investigation identifier");
  else if (identifierPages.has(rel) && !identifiers.includes("WSI-005")) fail(rel + " missing WSI-005");
}
const investigation = read("investigations/wsi-005/index.html");
for (const fact of [
  "American Eel Trafficking",
  "Wildlife Crime and Conservation",
  "Active Investigation",
  "December 2026",
  "Operation Broken Glass",
  "No final investigative conclusions have been published."
]) {
  if (!investigation.includes(fact)) fail("investigation page missing " + fact);
  else pass("investigation page " + fact);
}
if (/WaypointResearch|EVIDENCE_REGISTER|guilty plea|Lacey Act|\$[0-9]/.test(investigation)) {
  fail("investigation page publishes restricted research material");
} else pass("investigation page omits restricted research material");
const aboutHits = publicPages.filter((rel) => /not a law enforcement agency/i.test(read(rel)));
if (aboutHits.length !== 1 || aboutHits[0] !== "about.html") {
  fail("law-enforcement disclaimer appears on " + aboutHits.join(","));
} else pass("disclaimer only on about");

const sitemap = read("sitemap.xml");
for (const loc of ["/investigations/", "/investigations/wsi-005/", "/research/", "/intelligence/", "/case-updates/", "/tools/", "/methodology/", "/about.html"]) {
  if (!sitemap.includes("https://waypointstudio.org" + loc)) fail("sitemap missing " + loc);
  else pass("sitemap " + loc);
}
if (/portfolio\/|deep-forest-dispatch\/|waypoint-deck|\/apps\/dashboard\/|\/apps\/scenes\/|\/articles\//.test(sitemap)) {
  fail("sitemap still promotes a legacy application");
} else pass("sitemap omits legacy applications");

for (const rel of ["support.html", "contact.html", "privacy.html", "terms.html"]) {
  const html = read(rel);
  if (!/data-research-site="true"/.test(html)) fail(rel + " missing research navigation");
  else pass(rel + " uses research navigation");
  if (/hero\.jpg|apps\/dashboard\/|side-trails\/|portfolio\/|Global Watch|articles\//.test(html)) {
    fail(rel + " still promotes a legacy product or missing image");
  } else pass(rel + " omits legacy promotion");
}
if (!/https:\/\/shedhunting\.org\//.test(read("support.html"))) fail("support missing Shed Hunting");
else pass("support keeps Shed Hunting");
if (!/id="wcs-contact-form"/.test(read("contact.html")) || !/wds-contact\.js/.test(read("contact.html"))) {
  fail("contact form was removed");
} else pass("contact form preserved");

const workflow = read(".github/workflows/pages.yml");
if (!/stage-research-pages\.mjs/.test(workflow) || !/path: _pages/.test(workflow) || !/upload-pages-artifact/.test(workflow)) {
  fail("pages workflow does not publish the staged allowlist");
} else pass("pages workflow publishes the staged allowlist");
if (/path: \./.test(workflow) || /rm -rf private/.test(workflow)) fail("pages workflow still uploads the repository");
else pass("pages workflow does not upload the repository root");
const articlesWorkflow = read(".github/workflows/articles-refresh.yml");
if (!/chore\(articles\): refresh curated feed artifacts/.test(articlesWorkflow)) fail("article refresh source missing");
else pass("article refresh source preserved");
if (/schedule:|cron:/.test(articlesWorkflow)) fail("article refresh schedule still enabled");
else pass("article refresh schedule disabled");
if (!/workflow_dispatch:/.test(articlesWorkflow)) fail("article refresh workflow has no remaining trigger");
else pass("article refresh manual dispatch preserved");

if (failed) {
  console.error("\nRESEARCH SITE: FAIL (" + failed + ")");
  process.exit(1);
}
console.log("\nRESEARCH SITE: PASS");
