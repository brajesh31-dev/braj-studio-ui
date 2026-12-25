# Tavern fill

**Bit Borough · load**

Start, pause and reset an explicit local progress demonstration.

## Preview

Serve the portfolio from its root, then open `kits/bit/tavern-fill/index.html`. Each component operates independently. Visual feedback is silent and never sends real requests.

## Local npm installation

After cloning or downloading the source repository, run from its root:

```bash
npm install ./kits/bit/tavern-fill
```

This command installs the local component. No public npm registry publication is claimed.

## Use the element

```html
<script src="./component.js"></script>
<round-bar value="0" label="Loading"></round-bar>
```

## Attribution

This visual implementation is based on the original MIT-licensed pixel-worlds component by Justin Finkelman, at commit 0c3da8446f8a4fb1182bebc0eab72b0114605ed5. The exact upstream copyright and permission notice is in LICENSE-UPSTREAM.txt. The portfolio uses a new display name; the upstream custom element tag remains intact to preserve behavior. Original audio payloads are omitted and playback disabled.

Source: https://github.com/finktheartist/pixel-worlds/blob/0c3da8446f8a4fb1182bebc0eab72b0114605ed5/round/round.js

## Verification

Run `npm run check` inside this component folder for JavaScript syntax validation. Browser and assistive technology behavior should be verified in a consuming application.
