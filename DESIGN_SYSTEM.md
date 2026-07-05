# Toonora AI Design System Plan

## Direction
Toonora AI should use a cinematic AI studio look: dark base, glass cards, purple/violet creative accents, gold credit indicators, and smooth hover animations.

## Current State
The project already has CSS variables in `frontend/src/index.css` and a Radix/shadcn-style UI folder in `frontend/src/components/ui/`.

## Decision
Do not create a separate `components/toonora` folder. Improve and reuse the existing UI components.

## Token Categories Needed
- Colors
- Typography
- Spacing
- Radius
- Shadows
- Animations
- Breakpoints

## Recommended Primary Tokens
```css
--toonora-bg: #09090b;
--toonora-surface: #111114;
--toonora-card: rgba(24, 24, 27, 0.72);
--toonora-border: rgba(255, 255, 255, 0.10);
--toonora-text: #ffffff;
--toonora-muted: #a1a1aa;
--toonora-primary: #7c3aed;
--toonora-primary-2: #a855f7;
--toonora-accent: #06b6d4;
--toonora-gold: #fbbf24;
```

## Component Strategy
Base UI remains in:

```text
frontend/src/components/ui/
```

Feature-specific components should go in:

```text
frontend/src/components/studio/
frontend/src/components/storyboard/
frontend/src/components/characters/
frontend/src/components/projects/
frontend/src/components/billing/
frontend/src/components/admin/
```

## Next Sprint
Sprint 1.2 should add a formal theme token layer without breaking existing UI.
