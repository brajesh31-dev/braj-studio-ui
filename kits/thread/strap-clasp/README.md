# Strap clasp

**Threadline · toggle**

A two-state mechanism. Toggle it and watch the physical scene respond.

## Preview

Serve the portfolio from its root, then open `kits/thread/strap-clasp/index.html`. Each component operates independently. Visual feedback is silent and never sends real requests.

## Local npm installation

After cloning or downloading the source repository, run from its root:

```bash
npm install ./kits/thread/strap-clasp
```

This command installs the local component. No public npm registry publication is claimed.

## Use the element

```html
<script src="./component.js"></script>
<hangtag-toggle label="Lights"></hangtag-toggle>
```

## Attribution

This visual implementation is based on the original MIT-licensed hangtag-ui component by Justin Finkelman, at commit 6a390dd3f4f2e82357276abc3edfe18054a55b24. The exact upstream copyright and permission notice is in LICENSE-UPSTREAM.txt. The portfolio uses a new display name; the upstream custom element tag remains intact to preserve behavior. Original audio payloads are omitted and playback disabled.

Source: https://github.com/finktheartist/hangtag-ui/blob/6a390dd3f4f2e82357276abc3edfe18054a55b24/toggle/toggle.js

## Verification

Run `npm run check` inside this component folder for JavaScript syntax validation. Browser and assistive technology behavior should be verified in a consuming application.
