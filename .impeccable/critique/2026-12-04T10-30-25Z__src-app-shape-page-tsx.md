---
target: guide placement on shape pages
total_score: 26
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:/Users/ramon/Projects/cosplay-shapes/src/app/[shape]/page.tsx"
target_fingerprint: "sha256:f49cf7312ead4e4a52002f9ebc2b581b4069314eeb342fbf621ccb64033f69b6"
target_path: /Users/ramon/Projects/cosplay-shapes/src/app/[shape]/page.tsx
timestamp: 2026-12-04T10-30-25Z
slug: src-app-shape-page-tsx
---
Method: dual-agent (A: design review · B: detector + browser evidence)

## Design Health Score
| # | Heuristic | Score | Key Issue |
|---|---|---|---|
| 1 | Visibility of System Status | 3 | App feedback strong; guide's existence invisible (0px above fold) |
| 2 | Match System / Real World | 4 | Copy speaks maker throughout |
| 3 | User Control and Freedom | 2 | Wheel over stage scrolls the instrument away; no anchor/back-to-pattern |
| 4 | Consistency and Standards | 2 | Intro, how-to-measure and join notes each written twice, differently |
| 5 | Error Prevention | 3 | "Foam bracer too tight?" lives ~1,500px from the thickness toggle |
| 6 | Recognition Rather Than Recall | 2 | Guide and controls never co-visible on desktop |
| 7 | Flexibility and Efficiency | 3 | Experts unhindered, but help out of reach |
| 8 | Aesthetic and Minimalist Design | 2 | Generic narrow column, ~600px dead ground, duplicate copy |
| 9 | Error Recovery | 3 | Inline errors good; troubleshooting not tied to state |
| 10 | Help and Documentation | 2 | Help exists, but after the task where the flow never goes |
| **Total** | | **26/40** | **Acceptable** |

## Design Specificity Verdict
Shape page: generic. Guide is a plain document glued under a 100svh title-card instrument; no field, diagonal or ink framing; Frame ends exactly at the fold (article top = 900px at 1440x900, 0px visible). Home: acceptable, guide continues the scrolling picker column inside <main>.
Deterministic scan: 0 CLI findings. Overlay: line-length ~94-101 chars/line in guide prose (real), stragglers (polish), low-contrast on decorative Field layers (false positive for guide).

## Priority Issues
- [P1] Guide placed after the app: undiscoverable, breaks the full-viewport instrument. Fix: make the guide the tail of the settings column (column scrolls, page does not on desktop). /impeccable layout
- [P1] Duplicated, disconnected content. Fix: guide intro replaces form Intro; MeasureHelp toggletip links to #how-to-measure; Readout join note links to #materials; "PDF saved" status links to #assembly. /impeccable distill
- [P2] Out of the design world and too-long measure (~95-100 chars). Fix: in-column at ~45ch, ink-ruled sections, title-size heads; guide h2 demoted visually. /impeccable typeset
- [P2] Guide outside <main> on /[shape]; phone sticky export bar covers ~2,200px of reading. Fix: guide inside main; release sticky bar once notes heading passes. /impeccable adapt

## Persona Red Flags
- Jordan: "What you can make" is below the fold; toggletip lacks the wrist/elbow/height steps.
- Casey: guide starts at 1,908px; sticky bar overlays the read; no jump link.
- Sam: guide outside landmarks; 36 tab stops before first guide link; no skip link.
- Maker mid-build: must scroll the live pattern out of view to read measuring/assembly help.

## Minor Observations
- FAQ h4s lack rhythm; Related-shape chips duplicate the rail on /[shape].
- Materials section could lead with the selected material.
- Home picker category h3 accessible names run together ("Angled and bent tubesAngled cylinder…").

## Questions to Consider
- If the form column already scrolls on its own, why does the page scroll on desktop?
- Is the guide the form's missing "why" rather than a separate thing?
- What does the maker do after "PDF saved"?
