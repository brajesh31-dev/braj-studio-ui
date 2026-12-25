# Raked stone

**Sand Ritual · agent**

Select a simulated state; the visual scene reacts to it.

## Preview

Serve the portfolio from its root, then open `kits/sand/raked-stone/index.html`. Each component operates independently. Visual feedback is silent and never sends real requests.

## Local npm installation

After cloning or downloading the source repository, run from its root:

```bash
npm install ./kits/sand/raked-stone
```

This command installs the local component. No public npm registry publication is claimed.

## Use the element

```html
<script src="./component.js"></script>
<sand-thinking state="thinking"></sand-thinking>
```

## Attribution

This visual implementation is based on the original MIT-licensed zen-sand-ui component by Justin Finkelman, at commit 214b9f0888b167f2e746e551aee67cfaf85b92ab. The exact upstream copyright and permission notice is in LICENSE-UPSTREAM.txt. The portfolio uses a new display name; the upstream custom element tag remains intact to preserve behavior. Original audio payloads are omitted and playback disabled.

Source: https://github.com/finktheartist/zen-sand-ui/blob/214b9f0888b167f2e746e551aee67cfaf85b92ab/thinking/thinking.js

## Verification

Run `npm run check` inside this component folder for JavaScript syntax validation. Browser and assistive technology behavior should be verified in a consuming application.
