# Accessibility and motion review

The portfolio uses visual metaphor and animation to present actual local controls; decoration must not be the only way to perceive or operate state. These are acceptance criteria, not a claim of WCAG certification. Upstream visual runtime behavior differs by component.

## Keyboard and focus

Navigate from homepage letters through rooms, project cards, index, component search and details using Tab and Shift+Tab. Focus must be visible independent of hover. Check Enter/Space on native actions, arrows/Home/End for applicable value or selection, Escape to dismiss overlays/cancel where implementation promises it. Verify modal or popover boundaries, return focus to invoking control when closing, no hidden focus in offscreen or replaced route content. A pointer-only creative effect does not satisfy interaction parity.

For individual controls identify native button/input/select semantics or equivalent role and actual state. Verify disabled and selected state, appropriate accessible names, current values, and no extraneous decorative nodes in accessibility tree. A lone icon is insufficient if the action is not described.

## Motion and responsive behavior

Test both normal and prefers-reduced-motion:reduce. Confirm state change remains legible when nonessential motion is stopped; remove flashing/seizure risks and continuous decoration when not needed. Check all four rooms scroll natively, project rails and reveals don't lock the document, and embedded previews do not trap page scrolling. At 1280/390/320 verify no horizontal overflow, clipped controls or inaccessible close/reset controls. Text zoom and 200% browser zoom can change layout; test rather than infer.

The actual state, keyboard interaction and text labels should be independent of color/animation alone. Some historic reference interactions were only attempted or have visual comparison outstanding; [reference audit](reference-audit.md) keeps that uncertainty explicit.

## Assistive technology

Check screen reader label, role and state, live status timing and duplicate announcements; ensure meaningful image descriptions and decorative imagery excluded where appropriate. Automated accessibility tools are useful but not sufficient. Report browser, assistive technology version, viewport, motion preference, exact route, component ID, expected and observed state. Avoid capturing private data.

No sound or media permission is needed or desired. Playback UI is silent local state. See [testing](testing.md) for reproducible evidence and [SUPPORT](../SUPPORT.md) to report gaps.
