# Architecture and source boundaries

The portfolio is a static browser application, built without a framework runtime. It separates page routing, catalog information, visual implementation mapping, common preview controls, art and package folders.

| Path | Responsibility |
| --- | --- |
| [index.html](../index.html) | Shell and script/style entry |
| [app.js](../app.js) | Portfolio/room/project rendering, navigation, component index and overlays |
| [catalog.js](../catalog.js) | Projects, rooms and component catalog definitions |
| [licensed-map.js](../licensed-map.js) | Mapping of record IDs to source/provenance metadata |
| [controls.js](../controls.js) | Shared visual fallback control implementations |
| [styles.css](../styles.css) | Portfolio layout, interaction and responsive styling |
| [kits/manifest.json](../kits/manifest.json) | Planned inventory and required standalone source paths |
| [tools/build-pages.cjs](../tools/build-pages.cjs) | Static output, partial readiness, mount rewriting, routes |
| [tools/verify-packages.cjs](../tools/verify-packages.cjs) | Offline dry-run pack list validation |

## Catalog versus ready source

Manifest record count is 253, but real standalone availability depends on requiredFiles, preview, source, README, package manifest and package file list physically present. Partial build marks absent records published:false, clears standalone source/thumbnail/preview pointers in its generated manifest, and uses Source upload pending instead of an installation claim. A valid full catalog is not a complete source distribution. Current source audit finds 137 complete and 116 preview-only. A reconstruction flag describes approach to a visual study, not verified publication rights.

## Routing and interaction

Room routes and projects are rendered by app.js. Route-bound listeners use AbortController and are replaced when navigating, while global navigation handles same-origin links/history. The index and component item overlay are application state, with direct route restore handled separately. Gallery frames may be embedded for ready demos; incomplete records are preview prototypes. Review focus recovery, keyboard Escape, route changes and scroll in actual browser rather than relying on static code. Do not change the visual choreography in documentation-only maintenance.

## Pages build

The builder validates fixed catalog size, checks source assets and each complete package, then copies allowed source folders to the output. Partial mode permits missing packages and rewrites source map availability. It prefixes project paths, applies script cache keys derived from contents, creates direct entry pages for rooms/projects/utility routes and a 404 fallback, then checks generated scripts. The prepared route HTML is shell entry, not pre-rendered per-page independent content. Current workflow uses a marker-triggered or manually requested build; no publication claim until exact run and public site are verified.

See [testing](testing.md) for checks and their limitations and [installation](installation.md) for mount preview.
