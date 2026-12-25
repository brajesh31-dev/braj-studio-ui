# BRAJ Studio UI

**An independent creative-technology portfolio and visual component library by Brajesh Kumar.**

[Visit the live GitHub Pages portfolio](https://brajesh31-dev.github.io/braj-studio-ui/) · [Browse controls](https://brajesh31-dev.github.io/braj-studio-ui/components) · [Reference and interaction audit](docs/reference-audit.md)

![Original BRAJ illustrated homepage](assets/braj-hero.png)

## Table of contents

- [Overview](#overview)
- [Portfolio routes](#portfolio-routes)
- [The component catalog](#the-component-catalog)
- [Local setup](#local-setup)
- [Independent packages](#independent-packages)
- [Interaction and accessibility](#interaction-and-accessibility)
- [Testing and deployment](#testing-and-deployment)
- [Attribution and licenses](#attribution-and-licenses)
- [Privacy and safety](#privacy-and-safety)

## Overview

BRAJ Studio groups interactive experiments by four portfolio rooms: Interfaces, Worlds, Tech Demos and Games. The homepage uses original letter artwork, staged entry, per-letter hover markers and direct room navigation. Each room has an illustrated overview, hover/focus selection, a fully native scrolling project reel, progressive reveals, scroll-dependent parallax and a visible reading-progress indicator. Project pages combine an introductory visual stage, narrative chapters, a progress-aware bottom rail and relevant controls. The portfolio also includes a guided five-project route, index, methodology, about and contact pages.

The local component inventory comprises 253 independently structured controls in 21 themed kits. GitHub Pages is published incrementally as each package's actual files arrive and pass the build gate; incomplete public packages are explicitly labelled preview-only. The local inventory count is not the current public package count.

## Portfolio routes

- [Interfaces](https://brajesh31-dev.github.io/braj-studio-ui/interfaces/) – themed visual systems and component sets.
- [Worlds](https://brajesh31-dev.github.io/braj-studio-ui/worlds/) – illustrated environments and layered experiments.
- [Tech Demos](https://brajesh31-dev.github.io/braj-studio-ui/tech-demos/) – standalone functional mechanisms and tools.
- [Games](https://brajesh31-dev.github.io/braj-studio-ui/games/) – interactive visual studies.
- [See five](https://brajesh31-dev.github.io/braj-studio-ui/project/ink?five) – guided preview.
- [Components](https://brajesh31-dev.github.io/braj-studio-ui/components/) – all themed, categorized and searchable component records.
- [Index](https://brajesh31-dev.github.io/braj-studio-ui/#index), [How I Work](https://brajesh31-dev.github.io/braj-studio-ui/how-i-work/), [About](https://brajesh31-dev.github.io/braj-studio-ui/about/) and [Contact](https://brajesh31-dev.github.io/braj-studio-ui/contact/).

## The component catalog

Each kit has its own directory and local installation commands. The counts describe the full intended inventory. See the live gallery for whether a specific independent source package is currently uploaded.

| Kit | Component count | Visual direction |
| --- | ---: | --- |
| [Rumble Press](kits/loud/README.md) | 24 | Bold ink, halftone and print impacts |
| [Kinetic Ink](kits/ink/README.md) | 30 | Spring-driven manga motion |
| [Ink Parade](kits/jazz/README.md) | 11 | Playful hand-drawn mechanical cartoons |
| [Token Arcade](kits/capsule/README.md) | 6 | Translucent tokens and playful capsule mechanisms |
| [Prism Duel](kits/prism/README.md) | 12 | Split energy fields and color collisions |
| [Zine Frequency](kits/zine/README.md) | 12 | Cut paper, rough tape and analog signal objects |
| [Bit Borough](kits/bit/README.md) | 6 | Pixel art rooms and little living sprites |
| [Tideglass](kits/aqua/README.md) | 9 | Glass, moving water and miniature aquatic scenes |
| [Coinrail](kits/arcade/README.md) | 7 | Arcade rails, bumpers and lacquered hardware |
| [Neon Titan](kits/titan/README.md) | 16 | Cinematic night-time city indicators |
| [Sunset OS](kits/lagoon/README.md) | 7 | Retro computing and sunlit optical textures |
| [Sand Ritual](kits/sand/README.md) | 4 | Tactile grain, ripples and smooth stone forms |
| [Grove Studio](kits/grove/README.md) | 4 | Fruit hues, playful tactile produce and produce labels |
| [Threadline](kits/thread/README.md) | 8 | Fashion hardware, stitching, and woven straps |
| [Pulse Motion](kits/pulse/README.md) | 14 | Animated signal effects and unconventional states |
| [Spectral Glass](kits/glass/README.md) | 12 | Clear plastic, shimmering foil and acrylic edges |
| [Orbit Loom](kits/orbit/README.md) | 14 | Luminous particles, botanical orbits and celestial patterns |
| [Orbital Console](kits/pilot/README.md) | 11 | Retro flight instruments, switches and mechanical feedback |
| [Relic Realm](kits/relic/README.md) | 28 | Hand-made fantasy archive objects |
| [Close Focus](kits/lens/README.md) | 11 | Wide-angle optical distortion and playful chunky controls |
| [Object Atelier](kits/object/README.md) | 7 | Tactile everyday devices, warm material surfaces |

## Local setup

Clone the public repository and navigate to its root.

```bash
git clone https://github.com/brajesh31-dev/braj-studio-ui.git
cd braj-studio-ui
npm run build:pages -- --partial
```

Use the partial flag until all source folders and assets have been fully uploaded. The strict build without the flag is the final-release gate. For local review, serve the generated `_site` directory at the configured project path or serve the repository root for a standalone package. For example, open the live Pages URL for the complete routed experience. The browser components do not require React, a framework runtime or an application server.

## Independent packages

Each component uses a standalone directory, a component-specific JavaScript module or script, an HTML preview, a README and package metadata. Original reconstructions also include a separate style sheet; attributed upstream packages retain the visual styles and art through their original component file, plus licensing and font notices where needed.

```text
kits/
  <kit>/
    README.md
    <component>/
      README.md
      component.js
      index.html
      package.json
      style.css           # original reconstructions
      LICENSE-UPSTREAM.txt # where an upstream license applies
```

Example local installs, from the repository root:

```bash
npm install ./kits/ink/ink-surge
npm install ./kits/orbit/petal-orbit
npm install ./kits/object/pocket-recorder
```

These commands install local folders, not a public npm registry package. Read the specific component README before embedding the custom element: each defines its own tag and may have a distinct input or property API.

## Interaction and accessibility

The gallery is not just a collection of pictures. Each ready package implements actual local input state, such as selection, progress, confirmation, ranking, search, sorting or disclosure. Keyboard-friendly controls, live areas and ARIA state are used where supported by the visual runtime. Some GPU-dependent legacy components have documented fallbacks; some motion-only interactions still require closer pointer or animation comparison. Reduced-motion preferences are honored by original components and should be respected by consuming applications.

The [detailed reference audit](docs/reference-audit.md) records individual provenance and observed behavior for all 253 components. It distinguishes an observed state change from an attempted interaction, notes remaining limitations and does not claim pixel-perfect parity.

## Testing and deployment

Each independent package exposes JavaScript syntax checks. The GitHub Pages build verifies the expected inventory, every nested required package file, syntax and generated route paths. The full-release workflow also runs offline npm pack validation for all 253 packages. The current local verification found all 253 pack content lists complete. GitHub Actions deploys the verified source snapshot; a release marker triggers staged deployments. This keeps the public homepage available while the remaining source files are uploaded.

The main branch is the repository's integration branch. Actual changes are committed one file at a time. No registry release is claimed unless independently verified.

## Attribution and licenses

The public reference portfolio is [Fink the Artist](https://finktheartist.tech/), by Justin Finkelman. This project is independent and not endorsed or operated by the reference artist. The code sourcing and visual recreation decisions are recorded in the catalog and audit.

- Upstream visual implementations are retained only where the MIT license was verified. Each imported package has the relevant copyright and license notice and source attribution. No upstream author credit is replaced by Brajesh Kumar's name.
- Original visual reconstructions use original code and recreated geometric or illustrative surfaces where the original source, art or font is unavailable. They are not identical upstream files.
- Original BRAJ identity and portfolio artwork are distinct from the original FINK brand and artwork.
- Audio is intentionally excluded. No media recordings, protected songs, voice files or microphone access are provided.

## Privacy and safety

Demonstrations use local sample data. A control labelled Send, Buy, Delete, Transfer, Deploy or Publish changes only simulated browser state; it does not perform a real transaction or send an external request. The contact page opens the user's own email composer only when asked. 
