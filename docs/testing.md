# Verification and release evidence

Current source baseline has 137 complete standalone packages and 116 preview-only catalog entries. The historical Pages deployment was run 51707746091 for commit 84cf07fbf529bdc2eca2af7e87fc8d43a400ad67 (125 ready packages). The current verified deployment is [run 51949873589](https://github.com/brajesh31-dev/braj-studio-ui/actions/runs/51949873589) at `610ee0b491e5508f8618eb3d21713b4b49ba7015`: all 137 complete packages passed offline checks, 116 remained preview-only, 47 canonical route URLs were generated, and desktop/mobile Playwright tests passed for portfolio navigation, search, six standalone registrations and three keyboard state changes. The public manifest matched the exact built artifact bytes. Docs and future source updates must not use past success as current release proof.

## Existing commands

```bash
npm run verify:partial
npm run build:pages -- --partial
```

The offline npm pack dry run validates required file lists in complete package folders, using --offline and --ignore-scripts. It reports verified, skipped and failures. The builder verifies source paths and JS syntax, transforms paths and creates static route entry files. Full npm run verify:packages and strict build without partial are deliberate completeness gates; they should fail until all source files exist. Do not adjust expected 253 count to make full check pass. No dependency advisory or installed package/browser coverage is implied by a pack list.

For an individual complete folder run npm run check inside it. Inspect manifest-declared source files and notices. These are source-level gates, not visual acceptance.

## Browser evidence checklist

| Area | Required evidence |
| --- | --- |
| Homepage | Letter hover/focus, enter route, no clipping/error |
| Rooms | Scroll progress and reveal, project open/return, 4 rooms |
| Component index | Current filters/search, preview-only label, available source/installation route |
| Ready demos | Actual state change, keyboard, pointer, cancellation/reset |
| Detail layers | Dismissal, focus restore, route history and direct refresh |
| Device/motion | 1280,390,320 widths; reduced and normal motion; no horizontal overflow |
| Privacy | No network action for fictional transaction/recording labels; no sound |
| Provenance | Attribution retained; no claim identical or full rights without proof |

Existing historical [reference audit](reference-audit.md) includes observed results and incomplete checks. Do not replace an unresolved interaction with a passing text-only claim. Keep evidence with actual commit, route, width, test and result. Record when browser environment or manual assistive technology unavailable.

## Deployment

Inspect source exact SHA, run partial validation and the Pages workflow, then check its conclusion and real public URLs. Compare generated manifest counts with observed availability, CSS/script loaded, cache-safe home and one direct standalone path. Existing workflow only triggers on pages-ready.txt push or workflow_dispatch; do not assume a docs commit deploys the site. No release or packages publish follows from this test. See [governance](governance.md).
