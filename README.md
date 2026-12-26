# BRAJ Studio UI

**An independent creative-technology portfolio and visual component library by Brajesh Kumar.**

[Visit the portfolio](https://brajesh31-dev.github.io/braj-studio-ui/) · [Component index](https://brajesh31-dev.github.io/braj-studio-ui/components/) · [Reference audit](docs/reference-audit.md) · [Source inventory](kits/README.md)

![Original BRAJ illustrated homepage](assets/braj-hero.png)

## Contents

- [Overview and source status](#overview-and-source-status)
- [Portfolio routes](#portfolio-routes)
- [Themed component catalog](#themed-component-catalog)
- [Getting started](#getting-started)
- [Using standalone components](#using-standalone-components)
- [Architecture and accessibility](#architecture-and-accessibility)
- [Testing and deployment](#testing-and-deployment)
- [Provenance and distribution](#provenance-and-distribution)
- [Privacy and security](#privacy-and-security)
- [Maintaining the project](#maintaining-the-project)

## Overview and source status

Braj Studio groups interactive visual experiments by four portfolio rooms. Original letter illustrations, per-letter hover, staged room entry, native scrolling, page reveals and project rails create an illustrated creative-technology experience. It is an independent reference-inspired portfolio, not an exact source copy of another artist's site. Its component index groups real controls and preview prototypes by category and theme.

| Measure | Audited status |
| --- | ---: |
| Catalog records | 253 |
| Theme kits | 21 |
| Complete standalone source folders at public baseline 96e24e8 | 137 |
| Preview-only / absent complete standalone source | 116 |
| Complete attributed upstream visual packages | 82 |
| Complete separate visual reconstruction packages | 55 |
| Public registry releases asserted | 0 |

The previous recorded Pages baseline was 125 complete packages (commit 84cf07fbf529bdc2eca2af7e87fc8d43a400ad67, [run 51707746091](https://github.com/brajesh31-dev/braj-studio-ui/actions/runs/51707746091)). Current verified Pages deployment at commit `610ee0b491e5508f8618eb3d21713b4b49ba7015` ([run 51949873589](https://github.com/brajesh31-dev/braj-studio-ui/actions/runs/51949873589)) serves all 137 complete standalone source packages, with the deployed public manifest independently compared byte-for-byte to the built artifact. The 116 other catalog entries remain preview-only. Current source counts are independently based on complete manifest-required files; a Pages deployment may lag source. An inventory entry, historic observation, preview card or package name does **not** establish public standalone availability. The remaining 116 entries are deliberately treated as preview-only here.

## Portfolio routes

![Illustrated room overview](assets/rooms.png)

| Route | Purpose |
| --- | --- |
| [Interfaces](https://brajesh31-dev.github.io/braj-studio-ui/interfaces/) | Visual systems, controls and themed collections |
| [Worlds](https://brajesh31-dev.github.io/braj-studio-ui/worlds/) | Illustrated layered environments |
| [Tech Demos](https://brajesh31-dev.github.io/braj-studio-ui/tech-demos/) | Functional mechanisms and experiments |
| [Games](https://brajesh31-dev.github.io/braj-studio-ui/games/) | Local interactive studies |
| [Guided five](https://brajesh31-dev.github.io/braj-studio-ui/project/ink?five) | Five-project preview route |
| [Components](https://brajesh31-dev.github.io/braj-studio-ui/components/) | Searchable catalog and available source links |
| [Index](https://brajesh31-dev.github.io/braj-studio-ui/#index) | Rooms and project index |
| [How I Work](https://brajesh31-dev.github.io/braj-studio-ui/how-i-work/) | Methodology and sample trace |
| [About](https://brajesh31-dev.github.io/braj-studio-ui/about/) / [Contact](https://brajesh31-dev.github.io/braj-studio-ui/contact/) | Portfolio and explicit contact composition |

## Themed component catalog

Counts come from actual required files at the source baseline, not total records or visual thumbnails. The kit directories contain independently attributed or reconstructed visuals. No new components were added by these documentation changes.

| Kit | Catalog | Complete | Preview | Attributed | Reconstruction | Visual direction |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| [Rumble Press](kits/loud/README.md) | 24 | 13 | 11 | 12 | 1 | Bold ink, halftone and print impacts |
| [Kinetic Ink](kits/ink/README.md) | 30 | 30 | 0 | 30 | 0 | Spring-driven manga motion |
| [Ink Parade](kits/jazz/README.md) | 11 | 11 | 0 | 11 | 0 | Playful hand-drawn mechanical cartoons |
| [Token Arcade](kits/capsule/README.md) | 6 | 0 | 6 | 0 | 0 | Translucent tokens and playful capsule mechanisms |
| [Prism Duel](kits/prism/README.md) | 12 | 0 | 12 | 0 | 0 | Split energy fields and color collisions |
| [Zine Frequency](kits/zine/README.md) | 12 | 5 | 7 | 0 | 5 | Cut paper, rough tape and analog signal objects |
| [Tideglass](kits/aqua/README.md) | 9 | 0 | 9 | 0 | 0 | Glass, moving water and miniature aquatic scenes |
| [Coinrail](kits/arcade/README.md) | 7 | 0 | 7 | 0 | 0 | Arcade rails, bumpers and lacquered hardware |
| [Neon Titan](kits/titan/README.md) | 16 | 1 | 15 | 0 | 1 | Cinematic night-time city indicators |
| [Sunset OS](kits/lagoon/README.md) | 7 | 7 | 0 | 7 | 0 | Retro computing and sunlit optical textures |
| [Sand Ritual](kits/sand/README.md) | 4 | 4 | 0 | 4 | 0 | Tactile grain, ripples and smooth stone forms |
| [Grove Studio](kits/grove/README.md) | 4 | 4 | 0 | 4 | 0 | Fruit hues, playful tactile produce and produce labels |
| [Threadline](kits/thread/README.md) | 8 | 8 | 0 | 8 | 0 | Fashion hardware, stitching, and woven straps |
| [Pulse Motion](kits/pulse/README.md) | 14 | 0 | 14 | 0 | 0 | Animated signal effects and unconventional states |
| [Orbital Console](kits/pilot/README.md) | 11 | 0 | 11 | 0 | 0 | Retro flight instruments, switches and mechanical feedback |
| [Relic Realm](kits/relic/README.md) | 28 | 4 | 24 | 0 | 4 | Hand-made fantasy archive objects |
| [Orbit Loom](kits/orbit/README.md) | 14 | 14 | 0 | 0 | 14 | Luminous particles, botanical orbits and celestial patterns |
| [Close Focus](kits/lens/README.md) | 11 | 11 | 0 | 0 | 11 | Eleven silent visual controls with optical distortion and tactile feedback. |
| [Spectral Glass](kits/glass/README.md) | 12 | 12 | 0 | 0 | 12 | Clear plastic, shimmering foil and acrylic edges |
| [Bit Borough](kits/bit/README.md) | 6 | 6 | 0 | 6 | 0 | Pixel art rooms and little living sprites |
| [Object Atelier](kits/object/README.md) | 7 | 7 | 0 | 0 | 7 | Seven independent, completely silent interactive physical-object studies. |

![Original material studies](assets/control-materials.png)

## Getting started

Use Node.js 22 or newer and npm. The root package is private and has no dependency installation step for the static build.

```bash
git clone https://github.com/brajesh31-dev/braj-studio-ui.git
cd braj-studio-ui
npm run verify:partial
npm run build:pages -- --partial
```

The partial verifier checks actual offline npm pack contents for complete packages and reports skipped records. The build produces _site and rewrites the project base path to /braj-studio-ui. Serve the **repository root** to view standalone HTML directly. To preview _site with its project mount path, consult the [installation guide](docs/installation.md); the generated root is not an ordinary site-root URL. Never run strict full validation as if 253 source folders had arrived: it must fail while required files are missing.

## Using standalone components

The unit of reuse is an existing complete directory. Its README provides actual element tag and sample markup, the package manifest specifies files and script entrypoint, and relevant upstream notices remain intact. Local paths install for inspection in an authorized checkout; private manifests are not public package coordinates or a blanket license. Existing upstream scripts and reconstructed elements can differ in attributes, CSS and registration behavior. Read [integration](docs/integration.md) before embedding rather than treating all controls as a single framework API.

```text
kits/
  manifest.json
  <theme>/
    README.md
    <complete-component>/
      README.md
      component.js
      index.html
      package.json
      style.css             # where applicable
      LICENSE-UPSTREAM.txt  # where applicable
```

Examples of complete source paths: [Ink Surge](kits/ink/ink-surge/README.md), [Petal Orbit](kits/orbit/petal-orbit/README.md), [Pocket Recorder](kits/object/pocket-recorder/README.md). The latter two reconstructions remain UNLICENSED in their manifests; available for review is not permission to redistribute.

## Architecture and accessibility

![Project previews](assets/project-previews.png)

The gallery combines a classic-script catalog, manifest-backed source mapping, shared fallback controls, static CSS and a route-rendering application. Available demos may appear in an isolated same-origin iframe; unresolved records use preview-only behavior. The Pages builder rewrites paths and supplies static route entry pages for direct navigation/refresh. This documentation does not alter the runtime, art, gallery styling or package files.

Accessibility is behavior, not a declaration. Real keyboard focus, labels, motion preferences, responsive overflow, selected states and cancellation should be tested per control. Historical results in the [audit](docs/reference-audit.md) distinguish observed changes and unresolved gestures; neither attribution nor syntax tests prove full fidelity or screen reader conformance. See [architecture](docs/architecture.md) and [accessibility](docs/accessibility.md).

## Testing and deployment

Run the available partial checks; inspect verified and skipped counts. Full validation is gated until all required files exist. GitHub Pages now verifies all complete source packages offline and runs desktop/mobile browser tests before deploying on main pushes or manual dispatch. The deployed site includes route-specific canonical and social metadata, 47 sitemap URLs and a noindex fallback. Historical success does not automatically transfer to a newer commit. Record commit/run URLs and verify actual deployed results before claiming live. See [testing](docs/testing.md) for exact current gates and gaps. The [security hardening record](docs/security-hardening.md) documents the minimal UUID generator fixes and build cleanup. No pipeline publishes packages or release artifacts merely because documentation is changed.

## Provenance and distribution

The visual reference is [Fink the Artist](https://finktheartist.tech/) by Justin Finkelman. This project is independent and not endorsed by the reference artist. Attributed upstream code retains original copyright, source revision and applicable MIT notice; original BRAJ branding and other authored visuals are separate. Independent visual reconstructions are not identical upstream files and are not promoted to verified redistributable originals solely by this label. Current complete reconstruction manifests are UNLICENSED. The portfolio as a whole has no blanket license grant. Review per-file provenance and rights before any distribution.

The original audio payloads are excluded and the demo audio pathways intentionally silenced. Do not restore protected music, sound recordings or unavailable art. The source provenance and distribution checklist is in [provenance](docs/provenance.md).

## Privacy and security

The controls are demonstrations of local sample state. Labels such as Send, Buy, Delete, Deploy, record, voice or Publish do not indicate actual transactions, recording, remote tasks or account access. Do not enter secrets or private data in examples. The contact route may open an email composer through explicit user action. The browser and hosting platform still have their own security constraints. Report suspected vulnerabilities using [SECURITY](SECURITY.md); do not disclose private details in issues.

## Maintaining the project

- [Contribution guide](CONTRIBUTING.md) — meaningful one-path commits, actual behavior verification and provenance.
- [Support](SUPPORT.md) — distinguish source, preview, deployment and rights questions.
- [Community conduct](CODE_OF_CONDUCT.md) — respectful, constructive collaboration.
- [Changelog](CHANGELOG.md) — documentation and actual source scope changes without fictional releases.
- [Repository documentation map](docs/README.md) — installation, architecture, accessibility, testing, provenance and governance.

## Original-control distribution

The independently reviewed 44-control code-only subset has a distinct release boundary: 82 attributed complete implementations, 11 uncertain visual studies, 116 preview-only entries, and all gallery assets are excluded from new package archives. The private mixed-source manifests and original notices are preserved. The umbrella and 44 individual v0.1.0 preview packages are now public on GitHub Packages, with 45 named prereleases, 135 verified release attachment checksums and 44 exact jsDelivr runtime files. The 90 npm-ready archives have not been submitted. Public npm staging remains deferred. [Release workflow](https://github.com/brajesh31-dev/braj-studio-ui/actions/runs/51955955664) · [Releases](https://github.com/brajesh31-dev/braj-studio-ui/releases) · [Durable staging inventory](docs/STAGING-INVENTORY.md). Read the [distribution guide](docs/DISTRIBUTION.md) for exact entry points, offline verification and staged-ready preparation.
