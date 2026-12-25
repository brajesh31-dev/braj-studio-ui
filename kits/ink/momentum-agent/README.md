# Momentum agent

**Kinetic Ink · agent**

Select a simulated state; the visual scene reacts to it.

## Preview

Serve the portfolio from its root, then open `kits/ink/momentum-agent/index.html`. Each component operates independently. Visual feedback is silent and never sends real requests.

## Local npm installation

After cloning or downloading the source repository, run from its root:

```bash
npm install ./kits/ink/momentum-agent
```

This command installs the local component. No public npm registry publication is claimed.

## Use the element

```html
<script src="./component.js"></script>
<sakuga-agent-status></sakuga-agent-status>
```

## Attribution

This visual implementation is based on the original MIT-licensed sakuga-vfx component by Justin Finkelman, at commit e9a3346b58ac572221c8e4f30808b835997005c5. The exact upstream copyright and permission notice is in LICENSE-UPSTREAM.txt. The portfolio uses a new display name; the upstream custom element tag remains intact to preserve behavior. Original audio payloads are omitted and playback disabled.

Source: https://github.com/finktheartist/sakuga-vfx/blob/e9a3346b58ac572221c8e4f30808b835997005c5/agent-status/agent-status.js

## Verification

Run `npm run check` inside this component folder for JavaScript syntax validation. Browser and assistive technology behavior should be verified in a consuming application.
