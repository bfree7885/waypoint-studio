# Proposed public-pages allowlist

Status: implemented in `.github/workflows/pages.yml`. The workflow copies the list below into a clean `_pages` directory and uploads that directory. It does not upload the repository and then delete directories.

Do not treat `robots.txt` as access control. A disallow rule does not stop a request.

## Why

The current Pages artifact is the repository minus two directories. Engineering notes, application source, reports, and any file committed outside `private/` and `audits/` can be requested by URL.

Private investigative workspaces and original evidence stay outside this public repository. They are not added to this allowlist and they are not stored in this tree. `investigations/wsi-005/index.html` is a public overview. It does not include evidence registers, original evidence, research notes, defendant information, or preliminary findings.

## Pages

- `index.html`
- `investigations/index.html`
- `investigations/wsi-005/index.html`
- `research/index.html`
- `intelligence/index.html`
- `case-updates/index.html`
- `tools/index.html`
- `methodology/index.html`
- `about.html`
- `support.html`
- `contact.html`
- `privacy.html`
- `terms.html`
- `404.html`

## Site files

- `favicon.svg`
- `site.webmanifest`
- `robots.txt`
- `sitemap.xml`
- `CNAME`
- `.nojekyll`

`sitemap.xml` lists only the pages above. It does not list portfolio, articles, Deep Forest Dispatch, Dashboard, Scenes, Deck, or other legacy applications.

## Stylesheets

Research pages load `design-system/css/wds.css` and `design-system/css/wds-research.css`.

`wds.css` imports these files, so the artifact needs every one of them:

- `design-system/css/wds-tokens.css`
- `design-system/css/wds-aurora-bridge.css`
- `design-system/css/wds-base.css`
- `design-system/css/wds-components.css`
- `design-system/css/wds-education.css`
- `design-system/css/wds-patterns.css`
- `design-system/css/wds-guide-experience.css`
- `design-system/css/wds-worth-noticing.css`
- `design-system/css/wds-evidence-card.css`
- `design-system/css/wds-field-guide.css`
- `design-system/css/wds-home-sections.css`
- `design-system/css/wds-outdoor-ethics.css`
- `design-system/css/wds-provenance.css`
- `design-system/css/wds-research-integrity.css`
- `design-system/css/wds-content-engine.css`
- `design-system/css/wds-weather.css`
- `design-system/css/wds-outdoor-weather.css`
- `design-system/css/wds-sky-dashboard.css`
- `design-system/css/wds-wildlife-dashboard.css`
- `design-system/css/wds-trail-dashboard.css`
- `design-system/css/wds-water-dashboard.css`
- `design-system/css/wds-flora-dashboard.css`
- `design-system/css/wds-safety-dashboard.css`
- `design-system/css/wds-species-spotlight.css`
- `design-system/css/wds-wskb.css`
- `design-system/css/wds-dashboard-widgets.css`
- `design-system/css/wds-platform-foundation.css`
- `design-system/css/wds-app-shell.css`
- `design-system/css/wds-platform-ui.css`
- `design-system/css/wds-platform-integration.css`
- `design-system/css/wds-platform-boot.css`
- `design-system/css/wds-experience-v2.css`
- `design-system/css/wds-knowledge.css`
- `design-system/css/wds-research.css`

Support, Contact, Privacy, and Terms also load:

- `design-system/css/wds-contact.css`

Those stylesheets do not reference separate image files. `wds-base.css` embeds one noise texture as a data URI.

The homepage has no graphic. Original photography can be added later as its own allowlist entry.

Fonts are loaded from Google Fonts (`fonts.googleapis.com` and `fonts.gstatic.com`). They are not files in this repository.

## Scripts

Research pages:

- `design-system/js/platform/wds-app-nav-config.js`
- `design-system/js/platform/wds-app-nav.js`
- `design-system/js/platform/wds-app-shell.js`

Support, Contact, Privacy, and Terms also load:

- `design-system/js/platform/wds-platform-resilience.js`
- `design-system/js/platform/wds-platform-ui.js`

Contact also loads:

- `design-system/js/platform/wds-contact.js`

`wds-app-nav-config.js` still contains the route table for existing applications. The research navigation does not show those routes. Publishing this one script exposes route names. It does not publish the application directories. Replacing it with a research-only config is a separate change and is not part of this proposal.

## Shed Hunting

Shed Hunting’s public host is `shedhunting.org`, built by `.github/workflows/shedhunting-host.yml`. That workflow should keep copying the field app. It should not publish this research homepage as the Shed Hunting front door.

Do not add `apps/shed-hunting/`, `sheds/`, or `dist/shedhunting/` to the Waypoint Studio Pages artifact.

## Not in the public artifact

- `private/` and any future investigative case files
- `apps/`, `sheds/`, `dashboard/`, `terrainbound/`, `side-trails/`, `articles/`, `deep-forest-dispatch/`, `portfolio/`, and `incubator/`
- `docs/`, `ops/`, `automation/`, `scripts/`, `reports/`, `audits/`, `data/`, `feeds/`, `knowledge-graph/`
- Environment files and GitHub Actions secrets
- Original evidence, field notes, and unpublished investigation plans

Support, Contact, Privacy, and Terms use the research navigation and do not promote the previous studio catalog. Contact still posts through FormSubmit. Privacy and Terms keep the provisions that apply to the contact form and to Shed Hunting. None of those pages reference `assets/images/hero.jpg`.

## Article-refresh workflow

`.github/workflows/articles-refresh.yml` no longer has a schedule. The workflow source and the existing article data stay in Git. Manual dispatch is the only remaining trigger, and it is not part of publication. The allowlist does not copy `articles/`, `data/articles/`, or `feeds/`.

Generated at deploy time, inside `_pages` only:

- `data/build-info.json`
- `design-system/js/wds-build.js`

Restricting the Pages artifact does not make this public GitHub repository private. Unpublished investigative materials stay outside the repository.
