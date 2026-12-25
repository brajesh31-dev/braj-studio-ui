# Ink thinking orb

**Rumble Press · agent**

Select a simulated state; the visual scene reacts to it.

## Preview

Serve the portfolio from its root, then open `kits/loud/ink-thinking-orb/index.html`. Each component operates independently. Visual feedback is silent and never sends real requests.

## Local npm installation

After cloning or downloading the source repository, run from its root:

```bash
npm install ./kits/loud/ink-thinking-orb
```

This command installs the local component. No public npm registry publication is claimed.

## Use the element

```html
<script src="./component.js"></script>
<loud-orb state="thinking"></loud-orb>
```

## Attribution

This visual implementation is based on the original MIT-licensed loud-ui component by Justin Finkelman, at commit c73c05441e15af83542458f3d46ad6f6dfddc2f5. The exact upstream copyright and permission notice is in LICENSE-UPSTREAM.txt. The portfolio uses a new display name; the upstream custom element tag remains intact to preserve behavior. Original audio payloads are omitted and playback disabled.

Source: https://github.com/finktheartist/loud-ui/blob/c73c05441e15af83542458f3d46ad6f6dfddc2f5/orb/orb.js

## Verification

Run `npm run check` inside this component folder for JavaScript syntax validation. Browser and assistive technology behavior should be verified in a consuming application.
