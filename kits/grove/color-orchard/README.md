# Color orchard

**Grove Studio · choice**

Choose an option, with native keyboard semantics and visual feedback.

## Preview

Serve the portfolio from its root, then open `kits/grove/color-orchard/index.html`. Each component operates independently. Visual feedback is silent and never sends real requests.

## Local npm installation

After cloning or downloading the source repository, run from its root:

```bash
npm install ./kits/grove/color-orchard
```

This command installs the local component. No public npm registry publication is claimed.

## Use the element

```html
<script src="./component.js"></script>
<fruit-matrix name="flavors"></fruit-matrix>
```

## Attribution

This visual implementation is based on the original MIT-licensed fruit-studio-ui component by Justin Finkelman, at commit 0ed9b8a4acdf79dc5d6d96377ed549441d042854. The exact upstream copyright and permission notice is in LICENSE-UPSTREAM.txt. The portfolio uses a new display name; the upstream custom element tag remains intact to preserve behavior. Original audio payloads are omitted and playback disabled.

Source: https://github.com/finktheartist/fruit-studio-ui/blob/0ed9b8a4acdf79dc5d6d96377ed549441d042854/matrix/matrix.js

## Verification

Run `npm run check` inside this component folder for JavaScript syntax validation. Browser and assistive technology behavior should be verified in a consuming application.
