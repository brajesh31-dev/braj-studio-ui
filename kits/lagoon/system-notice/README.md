# System notice

**Sunset OS · button**

A responsive action with visual anticipation, impact and confirmation.

## Preview

Serve the portfolio from its root, then open `kits/lagoon/system-notice/index.html`. Each component operates independently. Visual feedback is silent and never sends real requests.

## Local npm installation

After cloning or downloading the source repository, run from its root:

```bash
npm install ./kits/lagoon/system-notice
```

This command installs the local component. No public npm registry publication is claimed.

## Use the element

```html
<script src="./component.js"></script>
<paradise-cascade-button label="Continue">Activate</paradise-cascade-button>
```

## Attribution

This visual implementation is based on the original MIT-licensed paradise-os-ui component by Justin Finkelman, at commit f7313fae02fd3b85b599a27470e3a58c0ab0c203. The exact upstream copyright and permission notice is in LICENSE-UPSTREAM.txt. The portfolio uses a new display name; the upstream custom element tag remains intact to preserve behavior. Original audio payloads are omitted and playback disabled.

Source: https://github.com/finktheartist/paradise-os-ui/blob/f7313fae02fd3b85b599a27470e3a58c0ab0c203/src/elements/button.js

## Verification

Run `npm run check` inside this component folder for JavaScript syntax validation. Browser and assistive technology behavior should be verified in a consuming application.
