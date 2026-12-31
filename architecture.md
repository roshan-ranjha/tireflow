# TireFlow Operations — Architecture & Design

## Chosen direction
**Quiet industrial premium**: a low-noise operations cockpit with editorial spacing, soft neutral surfaces, and one ownable green accent that feels like a trusted shop-floor signal rather than a generic SaaS blue.

## Design movement
The interface blends Swiss editorial restraint with contemporary B2B operations software: strong alignment, compact data density where it matters, and generous breathing room around high-value decisions.

## Core principles
1. Put operational truth first: stock risk, order status, and cash flow are visually prioritized.
2. Use one accent color for actions and positive signals; status colors are reserved for meaning.
3. Make every surface feel tactile but lightweight with thin borders, quiet shadows, and purposeful motion.
4. Keep the desktop command center dense and make mobile a focused, touch-friendly queue.

## Color philosophy
Soft stone backgrounds keep long sessions comfortable. Near-black type makes tables and KPI values authoritative. The signature `#b8e986` green is used like a lane marker: it points to action, health, and the TireFlow identity without turning the whole product neon.

## Layout paradigm
A persistent left rail anchors the workspace. The content area uses an asymmetric operational canvas: a wide sales chart and recent orders form the main narrative, while narrow signal panels surface status distribution, low stock, and activity.

## Signature elements
- Lime signal line: slim green rules and chart strokes connect the product to tire tread and workshop inspection marks.
- Tire ring mark: the brand icon is a simple outlined wheel with a centered hub.
- Status dots: small, consistently colored dots make scanning queues fast without overloading badges.

## Interaction philosophy
Motion confirms change. Cards lift slightly when hovered, the active navigation pill glides, counts animate in on load, drawers originate from their trigger, and destructive actions collapse rather than vanish abruptly. `prefers-reduced-motion` disables non-essential motion.

## Typography
Use Inter/system sans with tight tracking on labels and generous weight contrast in headings. KPI numbers use a compact display feel through tabular numerals; body and table text stay at 13–14px for a calm enterprise rhythm.

## Brand essence
TireFlow is the calm operations layer for modern tire retailers: clear, fast, grounded. Personality: precise, composed, dependable.

## Brand voice
Headlines are direct and contextual. CTAs name the outcome, not the mechanism. Example lines: “Good afternoon, Alex. Here’s the pulse.” and “Review the six items that need a decision.”

## Wordmark & logo
The wordmark pairs a bold `Tire` with a lighter `Flow`, preceded by the tire-ring mark. The mark doubles as the favicon and sidebar identity anchor.

## Signature brand color
Tread Lime `#B8E986`.

## Technical architecture
React + TypeScript + Tailwind CSS with Lucide icons, Recharts for the sales visualization, and Framer Motion for restrained transitions. The frontend is organized around `Home.tsx` as a self-contained operational shell for this milestone. The managed Express/tRPC/Drizzle backend remains intact and ready for the next persistence phase; the UI seed data is centralized and all summary metrics are computed from the same records used by the tables.
