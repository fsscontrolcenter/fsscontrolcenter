# FSS Premium Shell and Compact Navigation Design

## Intent

Make the workspace canvas, sidebar, and top bar feel more cohesive while keeping existing cards and workflows intact. Let users compact the sidebar without losing navigation or status icons.

## Current state

The canvas (`#e8e8e4`) and shell (`#34312e`) now have too much contrast. The sidebar also disappears when its toggle is used, hiding its logo, navigation icons, and backend status icon.

## Goals

- Use a medium warm-gray shell and a muted stone canvas.
- Keep shell text readable in warm ivory and secondary text accessible.
- Keep FSS orange as the primary accent and indigo secondary.
- Keep existing card surfaces, effects, and content unchanged.
- Keep a compact sidebar rail visible with its logo, navigation icons, and backend status icon.
- Preserve keyboard access and accessible names when labels are visually hidden.

## Non-goals

- Redesign cards, page layouts, or card motion.
- Add metallic effects, external assets, or dependencies.
- Change page destinations, task state, APIs, uploads, downloads, or validation.

## Approaches

- **Mid-tone greige (selected):** muted stone canvas, warm graphite shell, ivory text, and the existing orange active marker. Reduces the current contrast while retaining clear navigation and status states.
- **Light warm shell:** use a light greige shell with dark text. Softest separation, but requires reversing shell text and active-state styling.
- **Ink + ivory:** retain a charcoal shell with light surfaces. Strongest separation, but repeats the contrast the user rejected.

## Proposed direction

- Canvas: `#d8d5cf`.
- Sidebar and top bar: warm graphite `#514d48`.
- Shell border: `#716b64`.
- Primary shell text: `#f6f1eb`; secondary text: `#ded8d0`.
- Subtle shell fill: `rgba(255, 255, 255, 0.08)` for hover and status surfaces.
- Active menu: `rgba(0, 0, 0, 0.08)` surface, ivory text, and the existing FSS orange indicator.
- Existing cards and their visual effects stay unchanged.

Use current CSS tokens and existing components. The compact state keeps the Welding logo, all seven navigation icons, and the backend status icon visible. Hide text visually, retain accessible names, and show tooltips for compact icons. Keep focus indicators, backend status, responsive behavior, and reduced-motion behavior intact.

## Approval

The user requested a softer shell contrast and a persistent icon-only sidebar on 2026-12-23. Exact palette values are the implementation choice.
