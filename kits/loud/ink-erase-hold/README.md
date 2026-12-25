# Ink erase hold

**Rumble Press · hold**

Hold to confirm. Release early to cancel without changing the value.

## Preview

Serve the portfolio from its root, then open `kits/loud/ink-erase-hold/index.html`. Each component operates independently. Visual feedback is silent and never sends real requests.

## Local npm installation

After cloning or downloading the source repository, run from its root:

```bash
npm install ./kits/loud/ink-erase-hold
```

This command installs the local component. No public npm registry publication is claimed.

## Use the element

```html
<script src="./component.js"></script>
<loud-delete name="Summer photos" detail="248 files">Hold to confirm</loud-delete>
```

## Attribution

This visual implementation is based on the original MIT-licensed loud-ui component by Justin Finkelman, at commit c73c05441e15af83542458f3d46ad6f6dfddc2f5. The exact upstream copyright and permission notice is in LICENSE-UPSTREAM.txt. The portfolio uses a new display name; the upstream custom element tag remains intact to preserve behavior. Original audio payloads are omitted and playback disabled.

Source: https://github.com/finktheartist/loud-ui/blob/c73c05441e15af83542458f3d46ad6f6dfddc2f5/delete/delete.js

## Verification

Run `npm run check` inside this component folder for JavaScript syntax validation. Browser and assistive technology behavior should be verified in a consuming application.
