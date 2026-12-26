# Installation and local source inspection

Use Node.js 22+ and npm. The existing root package is private, without a dependency list, and supplies build scripts. Clone the authorized public source, preserving exact attribution. Do not execute unknown dependency lifecycle scripts.

```bash
git clone https://github.com/brajesh31-dev/braj-studio-ui.git
cd braj-studio-ui
npm run verify:partial
npm run build:pages -- --partial
```

The first command runs offline dry-run package verification. It does not download package dependencies or install every archive, and no network registry audit is performed. Each manifest-required file should exist and be included in reported pack content for a complete folder. Partial mode skips absent files; a failure for a complete package is still a failure. The second command copies source/assets into _site, transforms routes and prefixes, and performs syntax/path checks. It publishes nothing. Strict mode without partial is expected to fail during the 116 missing standalone packages.

## Serve the source and build

For a ready standalone demo, run a local static file server in the checkout root, e.g. Python's static server:

```bash
python -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/kits/ink/ink-surge/index.html. Stop server after review. Avoid file:// because browser origin rules can interfere with modules or assets. The full mounted Pages build requires a path alias /braj-studio-ui. A static server with a directory named braj-studio-ui pointing to the generated _site can provide this mount: for an isolated review folder, copy _site into a new braj-studio-ui subfolder, serve its parent, and open http://127.0.0.1:8000/braj-studio-ui/. Do not copy stale output over a current build.

## Actual local package paths

From root, pack only an existing complete package. For example:

```bash
npm pack ./kits/ink/ink-surge --offline --ignore-scripts
```

This creates a local archive, not a registry publication. Inspect the archive entries before an installation into a disposable authorized consumer. Use an absolute archive path from the previous command:

```bash
npm install --offline --ignore-scripts /absolute/path/to/archive.tgz
```

The per-package private flag does not establish permission to redistribute; review notices and rights. For reconstruction packages with UNLICENSED metadata, keep source inspection separate from distribution. No public npm or GitHub Packages release is asserted. The [kit inventory](../kits/README.md) links only existing complete folders. For preview-only records do not run catalog planned install strings, because their required files are missing.

## Troubleshooting

- Missing folder: check exact branch/commit and manifest; preview-only is not an install failure to work around.
- Blank art: review the static mount path and browser console for missing assets; use the standalone demo route.
- Syntax error: run npm run check inside the ready component; report source path and commit.
- Repeated tag error: use isolated demo documents, not multiple conflicting registrations.
- Accessibility or motion issue: reproduce in normal and reduced motion, then consult [accessibility](accessibility.md).
- Installation success does not prove browser behavior, completeness of upstream licenses, or remote publication.

For safe embedding see [integration](integration.md), and for rights boundaries see [provenance](provenance.md).
