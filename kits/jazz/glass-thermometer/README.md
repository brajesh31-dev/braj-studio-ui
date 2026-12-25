# Glass thermometer

**Ink Parade · load**

Start, pause and reset an explicit local progress demonstration.

## Preview

Serve the portfolio from its root, then open `kits/jazz/glass-thermometer/index.html`. Each component operates independently. Visual feedback is silent and never sends real requests.

## Local npm installation

After cloning or downloading the source repository, run from its root:

```bash
npm install ./kits/jazz/glass-thermometer
```

This command installs the local component. No public npm registry publication is claimed.

## Use the element

```html
<script src="./component.js"></script>
<hose-progress label="Loading"></hose-progress>
```

## Attribution

This visual implementation is based on the original MIT-licensed rubber-hose-ui component by Justin Finkelman, at commit e1f52997ceb4752449deb145b35fa62d5cdd4caa. The exact upstream copyright and permission notice is in LICENSE-UPSTREAM.txt. The portfolio uses a new display name; the upstream custom element tag remains intact to preserve behavior. Original audio payloads are omitted and playback disabled.

Source: https://github.com/finktheartist/rubber-hose-ui/blob/e1f52997ceb4752449deb145b35fa62d5cdd4caa/progress/progress.js

## Verification

Run `npm run check` inside this component folder for JavaScript syntax validation. Browser and assistive technology behavior should be verified in a consuming application.
