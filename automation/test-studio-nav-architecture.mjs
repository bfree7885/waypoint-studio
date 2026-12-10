#!/usr/bin/env node
/**
 * Studio nav architecture alignment — smoke checks.
 * Authority: docs/product/waypoint-studio-nav-architecture-owner-review.md
 *
 * Asserts shared nav config + directory surfaces expose the current
 * public architecture labels (Portfolio, Dashboard, Shed Hunting, Deck,
 * Articles, Support, About). Scenes remains reachable as an experiment
 * in the Studio gallery but is not a primary-nav peer.
 * Dashboard is one Studio project — not the definition of the whole workshop.
 *
 * Run: node automation/test-studio-nav-architecture.mjs
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REQUIRED = ["Portfolio", "Dashboard", "Shed Hunting", "Deck", "Articles", "Support", "About"];
const OLD_PRIMARY_PEERS = ["Volunteer", "SignalTerrain", "Steepleaf", "Savant", "Fieldry", "ForageCast", "Side Trails"];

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

function loadNavSandbox() {
  const sandbox = { globalThis: {} };
  sandbox.global = sandbox;
  sandbox.window = sandbox;
  sandbox.location = { pathname: "/", hash: "" };
  vm.runInNewContext(read("design-system/js/platform/wds-app-nav-config.js"), sandbox, {
    filename: "wds-app-nav-config.js"
  });
  vm.runInNewContext(read("design-system/js/platform/wds-app-nav.js"), sandbox, {
    filename: "wds-app-nav.js"
  });
  return sandbox;
}

const navSandbox = loadNavSandbox();
const cfg = navSandbox.WDS.APP_NAV_CONFIG;

function sandboxDepth(path) {
  navSandbox.location.pathname = path;
  return navSandbox.WDS.appNav.depthFromPath(path);
}

function sandboxResolve(route, depth) {
  return navSandbox.WDS.appNav.resolveRoute(route, depth);
}
const labels = (cfg.studioPrimaryNav || []).map((i) => i.label);
assert(
  "studioPrimaryNav exact architecture set",
  labels.join("|") === REQUIRED.join("|"),
  labels.join("|")
);
assert(
  "architectureNavLabels matches primary",
  Array.isArray(cfg.architectureNavLabels) && cfg.architectureNavLabels.join("|") === REQUIRED.join("|"),
  String(cfg.architectureNavLabels)
);
assert("Deck in primary nav", labels.includes("Deck"));
assert("Side Trails catalog not a primary nav label", !labels.includes("Side Trails"));
assert(
  "old peers absent from primary nav labels",
  !OLD_PRIMARY_PEERS.some((p) => labels.includes(p)),
  labels.join("|")
);

const navReg = JSON.parse(read("design-system/ecosystem/nav-registry.json"));
assert(
  "nav-registry studioPrimaryNav matches",
  (navReg.studioPrimaryNav || []).map((i) => i.label).join("|") === REQUIRED.join("|")
);
assert("nav-registry includes Deck href", /\/side-trails\/waypoint-deck\//.test(JSON.stringify(navReg.studioPrimaryNav)));
assert(
  "Shed Hunting nav is dedicated-host overview",
  navReg.studioPrimaryNav.some((i) => i.id === "sheds" && i.href === "https://shedhunting.org/")
);
assert("Scenes omitted from primary nav", !navReg.studioPrimaryNav.some((i) => i.id === "scenes" || i.label === "Scenes"));
assert(
  "primary nav hrefs are site-root absolute or the dedicated Shed host",
  (cfg.studioPrimaryNav || []).every(function (i) {
    return typeof i.href === "string" && (i.href.charAt(0) === "/" || i.href === "https://shedhunting.org/");
  }),
  (cfg.studioPrimaryNav || []).map(function (i) { return i.href; }).join("|")
);

// Depth-aware resolution: /articles/ and /side-trails/ must not emit peer-relative dead ends.
const depthArticles = sandboxDepth("/articles/");
const depthDeck = sandboxDepth("/side-trails/waypoint-deck/");
const depthScenes = sandboxDepth("/apps/scenes/");
const depthRoot = sandboxDepth("/");
assert("depth /articles/ is 1", depthArticles === 1, String(depthArticles));
assert("depth /side-trails/waypoint-deck/ is 2", depthDeck === 2, String(depthDeck));
assert("depth /apps/scenes/ is 2", depthScenes === 2, String(depthScenes));
assert("depth / is 0", depthRoot === 0, String(depthRoot));
assert(
  "resolve Deck from /articles/ is absolute",
  sandboxResolve("/side-trails/waypoint-deck/", depthArticles) === "/side-trails/waypoint-deck/",
  sandboxResolve("/side-trails/waypoint-deck/", depthArticles)
);
assert(
  "resolve relative articles from /side-trails/waypoint-deck/ uses parent",
  sandboxResolve("articles/", depthDeck) === "../../articles/" ||
    sandboxResolve("/articles/", depthDeck) === "/articles/",
  sandboxResolve("/articles/", depthDeck)
);

const productReg = JSON.parse(read("design-system/ecosystem/product-registry.json"));
assert("product-registry core includes waypoint-deck", productReg.portfolio.core.includes("waypoint-deck"));
assert("product-registry core includes shed-hunting", productReg.portfolio.core.includes("shed-hunting"));
assert("product-registry core omits unpublished scenes", !productReg.portfolio.core.includes("scenes"));
assert(
  "product-registry demotes foragecast from core",
  !productReg.portfolio.core.includes("foragecast")
);
assert(
  "product-registry demotes volunteer from core",
  !productReg.portfolio.core.includes("waypoint-volunteer")
);
assert(
  "product-registry does not list side-trails as core catalog",
  !productReg.portfolio.core.includes("side-trails")
);

const about = read("about.html");
assert("about is the research biography", /Bryan Freeman/.test(about) && /Castleton State College/.test(about));
assert("about does not list Scenes as an active product heading", !/<strong>Scenes<\/strong>/.test(about));
assert("about does not list Volunteer as primary peer heading", !/<strong>Volunteer<\/strong>/.test(about));

const support = read("support.html");
assert("support does not promote legacy studio products", !/apps\/dashboard\/|side-trails\/waypoint-deck\/|portfolio\/|articles\/|Global Watch/.test(support));
assert("support still links Shed Hunting", /https:\/\/shedhunting\.org\//.test(support));
assert("support demotes Coming later from peer cards", !/<strong>Coming later<\/strong>/.test(support));

const notFound = read("404.html");
["Home", "Investigations", "Research", "Intelligence", "Case Updates", "Tools", "Methodology", "About", "Contact"].forEach((label) => {
  assert("404 includes " + label, notFound.includes(">" + label + "<"));
});
assert("404 omits old primary peers", !OLD_PRIMARY_PEERS.some((p) => notFound.includes(">" + p + "<")));

const incubator = read("incubator/index.html");
assert("incubator is a silent redirect", /noindex/i.test(incubator) && /location\.replace/.test(incubator));
assert("incubator does not catalog experiments", !/Steepleaf|Savant|Fieldry|Volunteer/.test(incubator));

const sitemap = read("sitemap.xml");
assert("sitemap lists the research site", /waypointstudio\.org\/investigations\//.test(sitemap) && /waypointstudio\.org\/methodology\//.test(sitemap));
assert("sitemap omits legacy Studio shed-hunting URLs", !/waypointstudio\.org\/apps\/shed-hunting\//.test(sitemap));
assert("sitemap omits legacy product promotions", !/waypoint-deck|\/apps\/scenes\/|deep-forest-dispatch\/|\/portfolio\/|\/articles\//.test(sitemap));
assert("sitemap omits scenes tool surfaces", !/\/apps\/scenes\/photo-coach\//.test(sitemap) && !/\/apps\/photo-coach\//.test(sitemap));
assert("sitemap omits incubator", !/\/incubator\//.test(sitemap));
assert("sitemap omits discontinued apps", !/\/apps\/fieldry\/|\/apps\/foragecast\/|\/side-trails\/openroad-pa\//.test(sitemap));
assert("sitemap includes support", /support\.html/.test(sitemap));

assert("scenes hub still exists", fs.existsSync(path.join(ROOT, "apps/scenes/index.html")));
assert("scenes photo-coach still exists", fs.existsSync(path.join(ROOT, "apps/photo-coach/index.html")));
assert("scenes hub is indexable", /name="robots"\s+content="index,follow"/i.test(read("apps/scenes/index.html")) && !/noindex/i.test(read("apps/scenes/index.html")));
assert("robots allows scenes hub", /Allow: \/apps\/scenes\/\$/.test(read("robots.txt")) || /Allow: \/apps\/scenes\/index\.html/.test(read("robots.txt")));
assert("robots still disallows scenes tool surfaces", /Disallow: \/apps\/scenes\/photo-coach\//.test(read("robots.txt")) && /Disallow: \/apps\/scenes\/living-scenes\//.test(read("robots.txt")));
assert("primary nav Shed Hunting is shedhunting.org", /https?:\/\/shedhunting\.org/.test(JSON.stringify(navReg.studioPrimaryNav)));
assert("origin flag is on", navReg.origins && navReg.origins.shedDedicatedHostEnabled === true);

const catalog = read("design-system/js/platform/wds-platform-catalog.js");
assert("platform catalog includes Deck", /id:\s*"deck"/.test(catalog));
assert("platform catalog omits public ForageCast", !/id:\s*"foragecast"/.test(catalog));
assert("platform catalog omits public SignalTerrain", !/id:\s*"signalterrain"/.test(catalog));

const studioHome = read("js/studio-home.js");
assert("studio-home lists Deck", /side-trails\/waypoint-deck\//.test(studioHome));
assert("studio-home omits Volunteer as home peer", !/waypoint-volunteer/.test(studioHome));
assert("studio-home is front door (no dashboard boot)", !/home-boot\.js|wds-dashboard-rebuild/.test(studioHome));
assert("studio-home mounts project gallery", /data-studio-projects|was-project-gallery|studio-projects\.json/.test(studioHome + fs.readFileSync(path.join(ROOT, "js/studio-home.js"), "utf8")));
assert("index is front door HTML", /was-home-hero/.test(read("index.html")) && !/home-boot\.js/.test(read("index.html")));


const shell = read("design-system/js/platform/wds-app-shell.js");
assert("shell marks Portfolio active", /portfolio/.test(shell));
assert("shell marks Deck active", /waypoint-deck/.test(shell));
assert("shell marks Support active", /support\\.html/.test(shell));
assert(
  "quiet chrome still renders primary nav",
  !/var primary = quiet\s*\n\s*\?/.test(shell) && /studioPrimaryNav/.test(shell)
);
assert("quiet chrome hides Explore only", /hideExplore/.test(shell));

const stLanding = read("side-trails/signalterrain/index.html");
assert("SignalTerrain landing is a silent redirect", /noindex/i.test(stLanding) && /location\.replace/.test(stLanding));
assert("SignalTerrain landing does not keep product identity", !/SignalTerrain/.test(stLanding));
const gsLanding = read("side-trails/global-signals/index.html");
assert("Global Signals landing is a silent redirect", /noindex/i.test(gsLanding) && /location\.replace/.test(gsLanding));
assert("Global Signals landing does not keep product identity", !/Global Signals/.test(gsLanding));

const quietCss = read("design-system/css/wds-app-shell.css");
assert("quiet chrome styles primary nav", /\.was-global--quiet \.was-primary-nav/.test(quietCss));

if (failures.length) {
  console.error("\n" + failures.length + " failure(s).");
  process.exit(1);
}
console.log("\nStudio nav architecture checks passed (" + passed + ").");
