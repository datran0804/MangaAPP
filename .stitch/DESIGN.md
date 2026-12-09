# Design System: MangaApp — Modern Comic Reading Platform

## 1. Visual Theme & Atmosphere
A bright, modern, clean, and airy commercial comic and manga reading platform. Balanced spacing, minimal visual clutter, and artwork-first hierarchy. Light frosted-glass surfaces are used selectively only on floating navigation bars and toolbars, while the Comic Reader uses strictly solid, opaque backgrounds behind artwork so panels remain sharp and unobstructed. Designed for Expo / React Native (iOS primary) and Expo Web.

## 2. Color Palette & Roles
### Primary & Accents
- **Soft Cyan** (#22B8CF) — Primary buttons, active bottom-tab icons, reading progress bars, interactive controls
- **Deep Cyan** (#0891B2) — Pressed/active states, primary link emphasis
- **Soft Sky** (#7DD3FC) — Subtle secondary highlights, badge accents
- **Light Mint** (#99F6E4) — Soft status accents, subtle decorative highlights

### Light Mode Surfaces & Text
- **Warm White** (#F8FAFC) — Main application background
- **Pure White** (#FFFFFF) — Card surfaces, elevated containers, sheets
- **Soft Blue-Gray** (#F1F5F9) — Secondary surfaces, search inputs, inactive chips
- **Dark Navy-Gray** (#1E293B) — Primary headings and body text
- **Muted Slate** (#64748B) — Metadata, chapter dates, secondary labels
- **Light Gray** (#E2E8F0) — Hairline borders and dividers

### Dark Mode Surfaces & Text
- **Deep Navy** (#0F172A) — Main dark background
- **Slate Navy** (#1E293B) — Dark card and container surfaces
- **Slate Border** (#334155) — Dark mode dividers and borders
- **Soft Light** (#F1F5F9) — Primary dark mode text
- **Muted Slate Light** (#94A3B8) — Secondary dark mode text

### Reader Solid Backgrounds
- **Pure Paper** (#FFFFFF) — Crisp light reading background
- **Soft Warm** (#F8FAFC) — Gentle warm-white reading background
- **Charcoal** (#121620) — Comfortable dark reading background
- **True Dark** (#0B0E14) — Low-glare night reading background

## 3. Typography Rules
- **Font Family:** Plus Jakarta Sans for all display titles, section headings, body text, and metadata labels.
- **Hierarchy:** Clear weight-driven contrast (SemiBold/Bold for comic titles and section headers, Regular/Medium for synopses and chapter metadata). No decorative fonts.

## 4. Component Stylings & Expo / React Native Notes
- **Buttons:** Moderately rounded corners (8–10px), solid Soft Cyan fill for primary CTAs, Soft Blue-Gray or outline for secondary actions. Minimum 44px touch targets.
- **Cards:** Moderately rounded corners (12px), subtle diffused shadows, clean spacing around vertical comic covers.
- **Chips & Pills:** Pill-shaped genre and status tags.
- **Layout:** Standard Flexbox layouts, iOS safe area insets for notches and home indicators, `expo-blur` only for floating chrome with solid fallback.

## 5. Anti-Patterns (Banned)
- No oversaturated cyan fills across large areas.
- No glassmorphism or transparency behind comic panels in the Reader.
- No repeated placeholder covers across cards.
- No decorative overlays, badges, or clutter covering comic artwork.
