# FSS Control Center: Visual Refresh Design

## Intent

Make the seven existing pages feel like one cohesive workspace. Bring the sidebar and top bar closer to the reference images, retain FSS orange, and give every standalone card a subtle spotlight and tilt.

## Reference direction

- [`theme_reference.jpeg`](../../../fe/src/assets/theme_reference.jpeg): use its warm neutral canvas, compact spacing, rounded panels, and restrained shadows.
- [`theme_referance2.webp`](../../../fe/src/assets/theme_referance2.webp): use its inset light sidebar, pill-shaped navigation, balanced header, accent gradients, and card depth.
- Combine the two: keep the first reference's calmer work surfaces and use the second reference's accent treatment for navigation and featured cards. Copying the second palette outright would replace the FSS identity; a CSS-only hover lift would miss the requested pointer-following tilt and spotlight.

## Layout and motion

- **Sidebar:** inset light panel with rounded corners, brand block at the top, aligned icons and labels, orange active pill with a visible marker, and backend status and version at the bottom. Compact screens keep the existing icon rail and sidebar toggle, with accessible labels for icon-only items.
- **Top bar:** inset rounded strip aligned with the page content. Group the sidebar toggle and current breadcrumb on the left; place the existing backend status in a compact text pill on the right. Keep the title readable at narrow widths. Search and profile controls are outside scope.
- **Pages:** warm neutral canvas, white cards, shared radius and spacing, an orange-accent welcome banner, and restrained indigo accents. Keep success, warning, and error colors distinguishable from the brand accent.
- **Cards:** use a soft radial spotlight following the pointer, with tilt capped at 3° per axis. Only the innermost eligible card responds when surfaces are nested. The effect resets when the pointer leaves or cancels. Upload, form, and data-dense cards tilt their decorative surface so controls and text stay steady. Tables, rows, badges, standalone controls, and outer layout containers are not separate cards.
- **Accessibility:** keep content visible without hover. Touch and reduced motion use the static design. Preserve visible keyboard focus, semantic controls, and drag-and-drop.

## Constraints

- Orange stays the primary FSS color; indigo is a secondary accent only.
- Changes are limited to frontend presentation; keep navigation, task state, API requests, upload and download, validation, and workbook behavior intact.
- Use existing React, CSS, system fonts, logo assets, and icons. Add no runtime dependencies or external assets.
- Keep all work local and uncommitted in the current workspace.

## Acceptance

The sidebar and top bar visibly use the references' inset, rounded surfaces. All seven pages share the same theme. Cards show both effects on mouse hover; touch, keyboard, and reduced-motion users can still operate every control. The existing frontend suite, build, and lint pass.
