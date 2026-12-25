# Courier raven

**Bit Borough · button**

A responsive action with visual anticipation, impact and confirmation.

## Preview

Serve the portfolio from its root, then open `kits/bit/courier-raven/index.html`. Each component operates independently. Visual feedback is silent and never sends real requests.

## Local npm installation

After cloning or downloading the source repository, run from its root:

```bash
npm install ./kits/bit/courier-raven
```

This command installs the local component. No public npm registry publication is claimed.

## Use the element

```html
<script src="./component.js"></script>
<raven-send>Activate</raven-send>
```

## Attribution

This visual implementation is based on the original MIT-licensed pixel-worlds component by Justin Finkelman, at commit 0c3da8446f8a4fb1182bebc0eab72b0114605ed5. The exact upstream copyright and permission notice is in LICENSE-UPSTREAM.txt. The portfolio uses a new display name; the upstream custom element tag remains intact to preserve behavior. Original audio payloads are omitted and playback disabled.

Source: https://github.com/finktheartist/pixel-worlds/blob/0c3da8446f8a4fb1182bebc0eab72b0114605ed5/raven/raven.js

## Verification

Run `npm run check` inside this component folder for JavaScript syntax validation. Browser and assistive technology behavior should be verified in a consuming application.
