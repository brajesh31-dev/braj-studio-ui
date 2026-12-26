# Standalone integration

Braj Studio contains distinct implementations, not one stable unified component API. Imported visual packages retain upstream custom-element tag names, while reconstructed elements often use braj-prefixed tags. Use the actual component README and HTML to discover the entry and tag; never infer it from the display name.

## Choose a ready component

1. Find the component in [kit inventory](../kits/README.md). Confirm its source folder has every required file in [manifest](../kits/manifest.json).
2. Read its manifest, README and applicable upstream notices. A private package with UNLICENSED metadata is not redistribution-authorized by documentation.
3. Serve and exercise the existing HTML in a local isolated static document. A complete source package is not proof every interaction, browser or device has passed.
4. Only then consider embedding the same exact script and necessary CSS/assets as its standalone HTML. Do not strip the silent audio shim where legacy visual initialization expects it.

For example, the [Ink Volume README](../kits/loud/ink-volume/README.md) uses a specific existing upstream tag:

```html
<script src="./component.js"></script>
<loud-slider label="Volume" value="40"></loud-slider>
```

This is contextual markup for that component directory; do not paste into the repository root or assume there is a global setter/event specification. Inspect actual source for exposed API and preserve paths and notices. The [Push To Speak README](../kits/loud/push-to-speak/README.md) uses a different reconstructed tag and separate style.css, with entirely local visual state and no microphone. Neither sample authorizes redistribution.

## Isolated lifecycle and conflicts

Custom element registrations apply per document. If two packages define the same tag, loading both in one global registry can fail or silently retain the first implementation. Use standalone same-origin documents for review, with explicit dimensions, scroll policy, and focus behavior. Do not use arbitrary external URLs as trusted frames. The gallery has its own frame styling and navigation lifecycle; a standalone component should not depend on gallery route state. A fresh reload is often the reliable reset for legacy demos if no public reset method is documented.

## Interaction contracts

A demo may show an input, switch, progress animation, hold, menu, dialog, tooltip, editor or silent player. Establish actual initial state, event/property contract and post-activation behavior from that implementation. Preserve native keyboard/ARIA semantics and reduced-motion support. Distinguish a cosmetic animation from state commit. Read-only fixtures and fictional actions never constitute authentication, transactions, deletion, remote task execution or actual hardware control. Do not expose a real side effect by wiring demo buttons directly into production services.

## Assets and sound

Some visual packages rely on embedded SVG/CSS/font data or neighboring files. Let the original relative paths resolve; do not fetch missing private reference source, artwork or audio. The supplied standalone HTML has Content Security Policy restrictions and, in some attributed demos, a silent compatibility shim. Keep all sound excluded. Review [provenance](provenance.md), [accessibility](accessibility.md), and [testing](testing.md) before integrating.
