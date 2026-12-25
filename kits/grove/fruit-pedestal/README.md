# Fruit pedestal

**Grove Studio · hold**

Hold to confirm. Release early to cancel without changing the value.

## Preview

Serve the portfolio from its root, then open `kits/grove/fruit-pedestal/index.html`. Each component operates independently. Visual feedback is silent and never sends real requests.

## Local npm installation

After cloning or downloading the source repository, run from its root:

```bash
npm install ./kits/grove/fruit-pedestal
```

This command installs the local component. No public npm registry publication is claimed.

## Use the element

```html
<script src="./component.js"></script>
<fruit-button label="Confirm publish">Hold to confirm</fruit-button>
```

## Attribution

This visual implementation is based on the original MIT-licensed fruit-studio-ui component by Justin Finkelman, at commit 0ed9b8a4acdf79dc5d6d96377ed549441d042854. The exact upstream copyright and permission notice is in LICENSE-UPSTREAM.txt. The portfolio uses a new display name; the upstream custom element tag remains intact to preserve behavior. Original audio payloads are omitted and playback disabled.

Source: https://github.com/finktheartist/fruit-studio-ui/blob/0ed9b8a4acdf79dc5d6d96377ed549441d042854/button/button.js

## Verification

Run `npm run check` inside this component folder for JavaScript syntax validation. Browser and assistive technology behavior should be verified in a consuming application.
