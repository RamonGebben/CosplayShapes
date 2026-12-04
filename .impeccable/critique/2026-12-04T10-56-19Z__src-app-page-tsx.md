---
target: homepage, mostly new copy
total_score: 26
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:/Users/ramon/Projects/cosplay-shapes/src/app/page.tsx"
target_fingerprint: "sha256:f01ee79fa9f221dec204a2a68e53207c3ec96bbcf1ab8728fd97df5e876fc1c9"
target_path: /Users/ramon/Projects/cosplay-shapes/src/app/page.tsx
timestamp: 2026-12-04T10-56-19Z
slug: src-app-page-tsx
---
Method: dual-agent (A: design + copy review · B: detector, copy metrics, browser evidence)

## Design Health Score: 26/40 (Acceptable)
1 Visibility 3 · 2 Real world 3 (consideration; ellipsoid/paraboloid ungloss'd) · 3 Control 3 · 4 Consistency 2 (cardboard vs "Paper or cardstock"; 2x2 inches vs 2x2 in; FAQ focus 2px ultramarine vs 3px magenta) · 5 Error prevention 3 · 6 Recognition 3 (which-shape list text-only) · 7 Flexibility 2 (no anchors, guide 3.7 screens down on phone) · 8 Minimalist 2 ("free" x4, step 4 = lead, true-scale section = FAQ 3) · 9 Recovery 2 (no "what if the square is wrong") · 10 Help 3

## Specificity
Picker: specific and on-brand. Guide: generic docs block (grey bullets, stock accordion, 32em prose in 784px column with full-width rules/FAQ rows). Detector: 0 CLI findings; overlay low-contrast on picker Field layer (likely false positive), 2 unbalanced headings at 390.

## Priority issues
- [P1] Trust section tautological, no recovery step ("If the measurements are correct, this means the pattern is printed at the correct size").
- [P1] Material naming: app says "Paper or cardstock"; copy says "paper and cardboard"; picker fact says "card".
- [P2] Duplication: guide intro vs lead; "free" x4; step 4 vs lead; true-scale section vs FAQ.
- [P2] Guide visual treatment generic: measure mismatch (rules/FAQ full width, prose 480px), which-shape list without shape icons, off-system focus/hover.
- [P2] Privacy answer overclaims: shared link query reaches the host; verify Vercel Analytics URL handling.

## Persona red flags
Jordan: no fix path for a wrong square; maths names. Casey: guide at 3100px of 5295px; long wraps. Sam: run-on category heading names; off-system focus ring. Vague searcher: keyword heading is the last h2; which-shape bridge far down.

## Questions
Should the keyword sentence be the h1? Should "Which shape do I need?" sit above/alongside the tiles?
