---
title: Repository conventions
type: reference
status: current
updated: 2026-12-23
---

<!-- markdownlint-disable MD025 -->

# Repository conventions reference

This reference records the tracked design-system conventions for product UI. The source files are [workspace styles](../apps/web/app/workspace-styles/workspace-styles.ts) and [design tokens](../apps/web/app/workspace-styles/tokens-light.css).

## Product UI

| Area | Convention |
| --- | --- |
| Components | Use the `workspace-*` primitives and styles in `apps/web/app/workspace-styles/` as the standard UI layer. Avoid adding parallel shadcn wrappers for the same UI. |
| Color and surfaces | Use the existing `--surface`, `--text-*`, and `--border` tokens. Portal dialogs use `--workspace-portal-*` tokens. |
| Shape, type, and spacing | Use `--r-*` radius tokens, `--fs-*` and `--lh-*` type tokens, and `--s-*` spacing tokens. |
| Breakpoints | Use the `--bp-*` token names as references for media-query widths; CSS custom properties cannot be used in media query conditions. |
| Theme values | Keep dark-theme token values in `.dark` rules, as in `tokens-light.css`. |
| Reduced motion | Follow the existing reduced-motion rules, including those in [reduced-motion.css](../apps/web/app/workspace-styles/reduced-motion.css). |

## Mobile UI

The Expo app in `apps/mobile` has its own look, shared with the owner's other phone apps: rounded groups on a grey background, one indigo accent, a floating tab bar and springs that do not bounce.

| Area | Convention |
| --- | --- |
| Color, radius, spacing | Import `theme`, `radii`, `spacing` and `layout` from [native-theme.ts](../apps/mobile/src/theme/native-theme.ts). It overrides `tokens.generated.ts`, which is generated from the web CSS and must not be edited. |
| Type | Use `typeStyle` from [type-scale.ts](../apps/mobile/src/theme/type-scale.ts); no raw font sizes. |
| Screens | Every route renders `WorkspaceScreen` or `WorkspaceListScreen`, including its error and empty states. They own the safe area, the large title, the back button and the space under the tab bar. |
| Rows | Build lists from `WorkspaceListGroup` and `WorkspaceListRow`. Query-backed lists return `ListRow` data and `DomainRow` draws it. |
| Motion | Use the springs in [motion.ts](../apps/mobile/src/theme/motion.ts) and the helpers in `workspace-motion.tsx`. They run on React Native `Animated` and respect reduced motion. Only the check mark may bounce. |
| Touch targets | At least 48pt, counting `hitSlop`. |
| Text from the server | Show it through `sentenceCase`, `dayLabel`, `dueLabel` or `timeAgo`; never print a raw enum or ISO date. |
