# tldraw Board Sync Notes

- **Board Name:** `Sys Design`
- **URL:** https://www.tldraw.com/f/BGtTkxjvn7t2CHXpugLGk
- **Current Baseline (2026-12-30):**
  - Single page (`Page 1` / `page:page`), 1 cluster (`cluster:1pffxbc`)
  - **`703` shapes** (bounds `x:100, y:55, w:11231, h:17545`)
  - Admin/Mentor tree on the left (`x: 100..7940`) + Student/Learner Portal side-by-side on the right (`x: 8071..11331`)
  - Includes user-added **`masquarde leraner`** box inside `Student Profile Screen` connected directly to `Student Dashboard Screen`.
  - Earlier red legacy-LMS additions (`332` shapes) were removed; board reflects **only our v2 design**.

## Visual Conventions
- Left-to-right hierarchical tree; Title Case screen label ~45px above each frame.
- Non-overlapping 90°-bent orthogonal arrows with arrowheads in dedicated gutters.
- Flow arrow colors:
  - `blue`: ratings / performance / lectures / study material
  - `green`: batches / students / progress / profile
  - `violet`: attendance / counts / assignments / logbooks
  - `orange`: CRUD / inbox / broadcasts / announcements

## When to Update tldraw vs Git Diagrams
- **Every PR (strict):** Update `docs/architecture/` text diagrams (`.md`, `.mmd`, `.d2`).
- **Milestones / UX reviews:** Sync layout/wireframe changes back onto the tldraw canvas so designers & stakeholders stay aligned without causing `.tldr` JSON merge conflicts in Git.
- **Note:** Do not commit giant `.tldr` JSON exports into PRs as the enforced architecture diff.
