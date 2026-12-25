# Slide whistle

**Ink Parade · slider**

A direct-manipulation value control with live feedback and a bounded range.

## Preview

Serve the portfolio from its root, then open `kits/jazz/slide-whistle/index.html`. Each component operates independently. Visual feedback is silent and never sends real requests.

## Local npm installation

After cloning or downloading the source repository, run from its root:

```bash
npm install ./kits/jazz/slide-whistle
```

This command installs the local component. No public npm registry publication is claimed.

## Use the element

```html
<script src="./component.js"></script>
<hose-slider value="35" label="Volume"></hose-slider>
```

## Attribution

This visual implementation is based on the original MIT-licensed rubber-hose-ui component by Justin Finkelman, at commit e1f52997ceb4752449deb145b35fa62d5cdd4caa. The exact upstream copyright and permission notice is in LICENSE-UPSTREAM.txt. The portfolio uses a new display name; the upstream custom element tag remains intact to preserve behavior. Original audio payloads are omitted and playback disabled.

Source: https://github.com/finktheartist/rubber-hose-ui/blob/e1f52997ceb4752449deb145b35fa62d5cdd4caa/slider/slider.js

## Verification

Run `npm run check` inside this component folder for JavaScript syntax validation. Browser and assistive technology behavior should be verified in a consuming application.
